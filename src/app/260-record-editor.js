  /* ================= point editor ================= */
  let ed = null, pinMap = null, pinBase = null, pinGpsLayer = null, edPhotoUrl = null;
  function ensurePinMap() {
    if (pinMap) return;
    pinMap = L.map('pinMap', { zoomControl: false, attributionControl: false, maxZoom: 21 });
    pinBase = baseLayer(S.base, 'pin').addTo(pinMap);
    $('pinLayerName').textContent = { street: 'Street', satellite: 'Satellite', offline: 'Offline map' }[S.base] || 'Street'; satPill();
    pinGpsLayer = L.layerGroup().addTo(pinMap);
    pinMap.setView([12.3, 122.6], 6);
    pinMap.on('move', updateCoordBox); pinMap.on('move', () => movePinOwnLines()); // v2.42.19
    pinMap.on('moveend', clampPin);
    pinMap.on('moveend', () => { if (ed) xcPinSay(); }); // (stage 11, existing cable) near an existing cable: said (the pin goes on its line at Save)
    pinMap.on('moveend', () => { if (ed && ed.dragged) scheduleDraft(); }); // v2.21
    pinMap.on('moveend', () => { if (ed && ed.plan) applyPlan(); }); // v2.26.1: the planned element nearest the pin
    pinMap.on('moveend', () => { if (ed && pinOthersBox && !pinOthersBox.contains(pinMap.getBounds())) drawPinOthers(); }); // beta 5.9: the other pins of the part now in view
    pinMap.on('dragstart zoomstart', () => { if (ed) ed.userMoved = true; });
    pinMap.on('dragstart', () => { if (ed) ed.dragged = true; $('edHint').classList.add('gone'); });
    pinMap.on('dragstart zoomstart', () => $('editor').classList.add('pmsolid')); // beta 4.1 (computer): once the record's map is moved it no longer shows the main map through
    if (window.ResizeObserver) new ResizeObserver(() => { const w = $('pinMapWrap'); if (pinLaid && (Math.abs(w.clientWidth - pinLaid.w) > 2 || Math.abs(w.clientHeight - pinLaid.h) > 2)) pinDeskUnlay(); }).observe($('pinMapWrap')); // (the form made wider, the window resized: the usual lay-out, the pin in the middle)
    pinMap.on('click', () => { pinUnmini(); }); // v2.42.17: the map made small while the form was scrolled: a tap brings it back
    /* v2.30: the pin is the centre of the small map. When the map changes size (the keyboard opens or closes, Bigger map,
       the record shown again), the same spot is put back under the pin, so the pin never drifts from where it was set. */
    pinMap.on('moveend', () => { if (!pinResizing && pinMap._loaded) { const c = pinMap.getCenter(); pinSpot = { lat: c.lat, lng: c.lng, z: pinMap.getZoom() }; } });
    const keep = () => {
      const el = $('pinMap'); if (!el.clientWidth || !el.clientHeight || !pinSpot) return; // hidden: nothing to keep yet
      pinResizing = true;
      try { pinMap.invalidateSize({ animate: false, pan: false }); pinMap.setView([pinSpot.lat, pinSpot.lng], pinSpot.z, { reset: true }); } finally { pinResizing = false; }
    };
    if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(keep)).observe($('pinMap'));
    ['touchstart', 'mousedown', 'wheel'].forEach((k) => $('pinMap').addEventListener(k, () => { if (ed) ed.userMoved = true; }, { passive: true })); // a touch on the map: the GPS no longer moves the pin
  }
  let pinSpot = null, pinResizing = false;
  let hintTimer = 0;
  $('pinSizeBtn').addEventListener('click', () => {
    S.pinBig = !S.pinBig; persist();
    const w = $('pinMapWrap'), c = pinMap && pinMap.getCenter();
    w.classList.toggle('big', S.pinBig); $('pinSizeBtn').setAttribute('aria-pressed', String(S.pinBig));
    $('pinSizeBtn').setAttribute('aria-label', S.pinBig ? 'Smaller map' : 'Bigger map');
    setTimeout(() => { if (pinMap) { pinMap.invalidateSize({ animate: false }); if (c) pinMap.setView(c, pinMap.getZoom(), { animate: false }); } }, 230); // keep the pin on the same spot
  });
  function showEdPhoto(blob) {
    if (edPhotoUrl) URL.revokeObjectURL(edPhotoUrl);
    edPhotoUrl = blob ? URL.createObjectURL(blob) : '';
    $('edPhoto').src = edPhotoUrl;
    $('edPhoto').closest('.thumbwrap').hidden = !blob; // v2.36: a pin placed on the map may have no photo
    renderSvPhotos(); // beta 3.5
  }
  /** beta 3.5: a survey record's photos: “Photos · 2 of 2”, the main one first (MAIN, it opens the full view with the marks), each with
      its label, ×, Make main, and + Add photo up to the photos per pin. The grid PAT element photos had before v2.13. */
  function renderSvPhotos() {
    if (!ed || ed.acc) { $('phHead').hidden = true; $('photoStrip').classList.remove('phgrid'); $('idPh2Btn').hidden = true; return; }
    const box = $('accPhotos'), X = ed.photos || [], N = phNOf(ed.element || 'Pole'), main = !!$('edPhoto').getAttribute('src'), on = main && (N >= 2 || X.length > 0), lock = ed.lock === 'closed';
    $('photoStrip').classList.toggle('phgrid', on); box.hidden = !on; $('phHead').hidden = !on;
    const tag = X.find((x) => x.label === 'Pole tag'); $('idPh2Btn').hidden = !tag || lock; if (tag) $('idPh2Btn').textContent = `Read from photo ${X.indexOf(tag) + 2} (Pole tag)`;
    box.innerHTML = ''; if (!on) return;
    const total = 1 + X.length; $('phHeadT').textContent = `Photos · ${total} of ${Math.max(N, total)}`; $('phHeadS').textContent = total < N && !lock ? '' : '';
    const sel = (cur, onCh) => { const s0 = document.createElement('select'); s0.setAttribute('aria-label', 'Photo label'); const L = PHOTO_LABELS.includes(cur) ? PHOTO_LABELS : PHOTO_LABELS.concat(cur);
      s0.innerHTML = L.map((l) => `<option${l === cur ? ' selected' : ''}>${C.xmlEsc(l)}</option>`).join(''); s0.disabled = lock; s0.addEventListener('change', () => { onCh(s0.value); scheduleDraft(); }); return s0; };
    const cell = (src, n, isMain, label, onCh, onX, onOpen, from) => {
      const c = document.createElement('div'); c.className = 'ph'; const w = document.createElement('div'); w.className = 'phwrap';
      const img = document.createElement('img'); img.alt = label || 'Photo'; if (typeof src === 'string') img.src = src; else src.then((u) => { img.src = u; });
      img.addEventListener('click', onOpen); w.appendChild(img);
      if (isMain) w.insertAdjacentHTML('beforeend', '<span class="phmain">MAIN</span>');
      w.insertAdjacentHTML('beforeend', `<span class="phno">${n}</span>`);
      if (from) { const t = document.createElement('span'); t.className = 'phfrom'; t.textContent = from; t.title = `The ${from}’s photo, not copied: a change to it here makes a new photo of this task`; w.appendChild(t); } // ((beta 7.66, B6.2) the owner's point g: an earlier task's photo
      if (onX && !lock) { const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', `Remove photo ${n}`); x.addEventListener('click', onX); w.appendChild(x); }
      c.append(w, sel(label, onCh)); return c;
    };
    box.appendChild(cell($('edPhoto').src, 1, true, ed.mainLabel || 'Overview', (v) => { ed.mainLabel = v; }, X.length ? () => guard(() => svMakeMain(0, true), 'Not removed') : null, () => $('edPhoto').click(), !ed.newBlob && S.phLinks && S.phLinks[ed.id] ? phFromTask(S.phLinks[ed.id]) : ''));
    X.forEach((p, i) => {
      const c = cell(thumbUrl(p.pid), i + 2, false, p.label, (v) => { p.label = v; }, () => { X.splice(i, 1); const nw = ed.pending[p.pid] && !p.marks && !(ed.phMk && ed.phMk[p.pid]); delete ed.pending[p.pid]; if (!nw) ed.removed.push(p.pid); if (p.origPid) ed.removed.push(p.origPid); if (ed.phMk) delete ed.phMk[p.pid]; renderSvPhotos(); renderBoxInfo(); scheduleDraft(); }, // ((beta 7.16, Photo marks) and its unmarked one)
        () => guard(() => svPhotoView(p.pid), 'Photo not opened'), ed.pending[p.pid] ? '' : phFromTask(p.pid)); // ((beta 7.16, Photo marks) the owner: "multiple images cannot draw on other photos inside": each photo opens with its marks, as the main one)
      if (!lock) { const mk = document.createElement('button'); mk.type = 'button'; mk.className = 'btn sm phmk'; mk.textContent = 'Make main'; mk.addEventListener('click', () => guard(() => svMakeMain(i), 'Not changed')); c.appendChild(mk); }
      box.appendChild(c);
    });
    if (!lock && total < N) { const add = document.createElement('button'); add.type = 'button'; add.className = 'ph add'; add.innerHTML = `+ Add photo<small>limit ${N}</small>`; add.addEventListener('click', () => openCamera('add')); box.appendChild(add); }
  }
  /** Photo i (of the others) becomes the main one; the main one goes in its place (drop: and is removed). Not while the main photo has marks. */
  async function svMakeMain(i, drop) {
    const X = ed.photos || [], x = X[i]; if (!x) return;
    if ((ed.marks || []).length || ed.legacyBoxes || (ed.origPid && !ed.dropOrig)) { toast('The main photo has marks or red boxes: remove them first (tap the photo), then make another one main.', 5500); return; }
    if ((x.marks || []).length || x.old) { toast(`Photo ${i + 2} has marks: remove them first (tap the photo), then make it main.`, 5500); return; } // ((beta 7.16, Photo marks) its marks stay its own)
    const getB = async (pid) => { if (ed.pending[pid]) return ed.pending[pid]; const ph = await dbGet('photos', pid).catch(() => null); return ph && (ph.clean || ph.thumb); };
    const xb = await getB(x.pid), mb = ed.newBlob || ed.srcBlob || await getB(ed.id);
    if (!xb || !mb) { toast(`Photo not found on this ${DEV}`); return; }
    if (ed.pending[x.pid]) delete ed.pending[x.pid]; else ed.removed.push(x.pid);
    if (drop) X.splice(i, 1);
    else { const npid = uid(); X[i] = { pid: npid, label: ed.mainLabel || 'Overview', at: ed.photoAt || ed.takenAt || new Date().toISOString(), ...(ed.q ? { q: ed.q } : {}), by: byLine() }; ed.pending[npid] = mb; prepImages(mb); }
    ed.mainLabel = x.label || 'Overview'; ed.newBlob = xb; ed.srcBlob = xb; ed.photoAt = x.at || ed.photoAt; ed.q = x.q || null; ed.keepQ = false; prepImages(xb);
    LOG.info('photo.main', { drop: !!drop });
    showEdPhoto(xb); showQualWarn(ed.q); scheduleDraft();
    toast(drop ? 'Photo 1 removed: the next one is the main photo now — tap Save to keep it' : 'Main photo changed — tap Save to keep it', 3500);
  }
  $('idPh2Btn').addEventListener('click', () => guard(async () => { // beta 3.5: read the ID from photo 2 (tap the ID on it)
    if (!ed) return; const x = (ed.photos || []).find((p) => p.label === 'Pole tag'); if (!x) return;
    let b = ed.pending[x.pid]; if (!b) { const ph = await dbGet('photos', x.pid).catch(() => null); b = ph && ph.clean; }
    if (!b) { toast(`Photo not found on this ${DEV}`); return; }
    pvReadBlob = null; showBlob(b, 'Pole tag'); pvReadBlob = b; setPhotoRead(true);
    toast('Tap the ID on the photo, or draw a box round it', 3500);
  }, 'Not opened'));
  const OTHER_PREFIX = '__other';
  /** Pole type dropdown: the built-in and admin types, this phone's own prefixes, then “+ Other prefix…”. */
  function renderTypeChips(sel) {
    const box = $('typeSel'); box.innerHTML = '';
    const names = typeNames(), types = names.includes(sel) || !sel ? names : names.concat(sel); // an older record keeps its type
    if (!sel) box.add(new Option('Choose the type…', '', true, true));
    const short = !!ed && !ed.acc; // v2.42.17: a survey record shows the prefix beside the ID: the type alone fits its narrow box
    for (const t of types) box.add(new Option(typePrefix(t) && !short ? `${t} (${typePrefix(t)})` : t, t, false, t === sel));
    box.add(new Option('+ Other prefix…', OTHER_PREFIX));
  }
  $('typeSel').addEventListener('change', (e) => {
    const v = e.target.value;
    if (v === OTHER_PREFIX) { renderTypeChips(ed && ed.type); addMyType(); return; }
    if (v) setPoleType(v);
  });
  /** A pole owner prefix not on the list (e.g. PLDT-): kept on this phone; the admin can add it for everyone. */
  async function addMyType() {
    const v = await promptText('Other pole prefix', 'Type the letters painted before the number, then a name if you like. Examples: “PLDT”, “PLDT PLDT pole”, “CV Converge”.', 'PLDT');
    if (v == null) return;
    const m = /^\s*([A-Za-z]{2,6})(?![A-Za-z])[\s,:-]*(.*)$/.exec(v);
    if (!m) { toast('Use 2 to 6 letters for the prefix, e.g. PLDT'); return; }
    const p = m[1].toUpperCase(), n = (m[2] || '').trim().slice(0, 30) || p;
    if (p === 'FDU') { toast('FDU is used for ODFs'); return; }
    const have = poleTypes().find((t) => t.p === p);
    if (have) { setPoleType(have.n); toast(`${p} is already on the list (${have.n})`); return; }
    if (poleTypes().some((t) => t.n.toLowerCase() === n.toLowerCase())) { toast(`“${n}” is already a pole type: use another name`); return; }
    S.myTypes = (S.myTypes || []).concat({ n, p }); persist(); refreshTypes();
    setPoleType(n); toast(`${n} (${p}-) added on this ${DEV}`, 3000);
  }
  /** Choosing a pole type sets the ID prefix: a suggested ID is re-suggested, a typed/scanned one keeps its number. */
  function setPoleType(t, auto) {
    if (!ed) return;
    if (!auto) ed.typeSet = true; // beta 4.1: the type was chosen for this record (auto: set by the app from the plan, which fills in no owner)
    ed.type = t; renderTypeChips(t); renderEdSym(); renderDetails(); if (!ed.acc) renderBoq(); // v2.37 (v2.42.17: an existing GT pole's owner): a telco pole has its own symbol (v2.42.1: an electric pole its two details)
    const id = $('poleId').value.trim().toUpperCase(), pre = typePrefix(t);
    if (!pre || (ed.element && ed.element !== 'Pole') || ed.status === 'Proposed') { checkFormat(); return; } // a proposed pole keeps its PP- number
    const m = polePartRe().exec(id);
    if (!id || !ed.idTouched || (m && !m[2])) $('poleId').value = suggestId('Pole', t);
    else if (m && m[1] !== pre) { const num = PAD4.includes(pre) ? padNum(pre, m[2], m[2].length) : m[2]; $('poleId').value = `${pre}-${num}`; toast(`ID changed to ${pre}-${num} for ${t}`, 2500); }
    checkDup(); checkFormat();
  }
  /** A Pole ID prefix picks the pole type; an FDU_ ID makes a new acceptance element an ODF. */
  function syncFromId() {
    if (!ed) return;
    setTimeout(foldSum, 0); // v2.22: the folded Element details line
    if (ed.plan) setTimeout(applyPlan, 0); // v2.26.1: the planned element with this ID
    const id = $('poleId').value.trim().toUpperCase();
    const m = new RegExp(`^(${prefixAlt()})-`).exec(id);
    if (ed.acc && ed.mode === 'new' && /^FDU_/.test(id) && ed.element !== 'ODF') { ed.element = 'ODF'; renderElemChips(); applyElement(); }
    else if (ed.acc && ed.mode === 'new' && m && ed.element !== 'Pole') { ed.element = 'Pole'; renderElemChips(); applyElement(); }
    else if (!ed.acc && ed.mode === 'new') { // survey: FDU_ → ODF, NAP- → NAP, CL- → closure, HH- → handhole, ODC- → ODC, a pole prefix → pole
      const want = /^FDU_/.test(id) ? 'ODF' : m || /^PP-/.test(id) ? 'Pole' : Object.keys(SV_PREFIX).find((k) => id.startsWith(`${SV_PREFIX[k]}-`)) || null;
      if (want && want !== ed.element) { ed.element = want; ed.status = svDefaultStatus(want); renderElemChips(); applyElement(); }
      if (want === 'Pole' && /^PP-/.test(id) && ed.status !== 'Proposed' && svStatuses('Pole').includes('Proposed')) { ed.status = 'Proposed'; applyElement(); }
      else if (want === 'Pole' && m && ed.status === 'Proposed') { ed.status = svDefaultStatus('Pole'); applyElement(); } // a painted ID: the pole exists
    }
    if (m && (ed.element || 'Pole') === 'Pole' && ed.idTouched && !ed.typeSet) { ed.typeSet = true; if (prefixType(m[1]) === ed.type && !ed.acc) renderBoq(); } // beta 4.1
    if (m && prefixType(m[1]) !== ed.type && (ed.element || 'Pole') === 'Pole') { ed.type = prefixType(m[1]); renderTypeChips(ed.type); if (!ed.acc) renderBoq(); }
    checkFormat();
  }
  function checkFormat() {
    const el = $('fmtWarn'); if (!ed) return;
    const id = $('poleId').value.trim().toUpperCase(), kind = ed.element || 'Pole';
    let msg = '';
    // v2.19: in PAT, cleanup and FAT an empty ID (or only the prefix) is fine: the record is saved as D-0001…
    if (ed.acc && (!id || DREF_RE.test(id) || new RegExp(`^(${prefixAlt()})-?$|^FDU_?$`).test(id))) msg = '';
    else if (ed.noPP && kind === 'Pole' && (!id || new RegExp(`^(${prefixAlt()})-?$`).test(id))) msg = ''; // (beta 7.9, Add Pin) a pole added by hand with no ID yet: the generic number at Save
    else if (id && kind === 'Pole' && poleIdXRe().test(id)) msg = 'X = a character the camera could not read. Type it if you can see it on the tag, or keep the X.';
    // v2.18: the ID after the prefix may mix letters and digits (CC-0123A); only one with no digit at all is flagged
    else if (id && kind === 'Pole' && !isNpt(id) && !poleIdRe().test(id) && !PP_RE.test(id) && !new RegExp(`^(${prefixAlt()})-(?=[A-Z0-9-]*[0-9])[A-Z0-9][A-Z0-9-]*$`).test(id)) { const pm = polePartRe().exec(id); msg = pm && !pm[2] ? `Add the pole number after the prefix, e.g. ${pm[1]}-${PAD4.includes(pm[1]) ? '0001' : '1234'}.` : `Pole IDs are a prefix, a dash and the number: ${poleTypes().map((t) => `${t.p}-`).join(', ')}. For another owner, tap “+ Other prefix”.`; }
    else if (id && kind === 'ODF' && !ODF_ID_RE.test(id)) msg = /^FDU_?$/.test(id) ? 'Add the ODF number after FDU_, e.g. FDU_100.' : 'ODF IDs are written FDU_ and a number, e.g. FDU_100.';
    el.hidden = !msg; el.textContent = msg;
    if (msg && ed.acc) foldOpen('idGroup', true); // v2.22: a warning is not left in a closed section
  }
  function drawEdGps() {
    pinGpsLayer.clearLayers();
    if (!ed.gps) return;
    if (Number.isFinite(ed.gps.acc)) L.circle([ed.gps.lat, ed.gps.lon], { radius: ed.gps.acc, color: '#1c7ed6', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(pinGpsLayer);
    L.circleMarker([ed.gps.lat, ed.gps.lon], { radius: 6, color: '#fff', weight: 2, fillColor: '#1c7ed6', fillOpacity: 1, interactive: false }).addTo(pinGpsLayer);
    L.circle([ed.gps.lat, ed.gps.lon], { radius: PIN_LIMIT_M, color: '#e8590c', weight: 2, dashArray: '8 6', fill: false, interactive: false }).addTo(pinGpsLayer);
  }
  /** Keep the pin within PIN_LIMIT_M of where the photo was taken. */
  function clampPin() {
    if (!ed || !ed.gps || !pinMap || !ed.dragged) return; // only user drags are limited; older records keep their saved pin
    const c = pinMap.getCenter(), d = haversine(ed.gps, { lat: c.lat, lon: c.lng });
    if (d <= PIN_LIMIT_M) return;
    const t = (PIN_LIMIT_M - 5) / d;
    pinMap.panTo([ed.gps.lat + (c.lat - ed.gps.lat) * t, ed.gps.lon + (c.lng - ed.gps.lon) * t]);
    toast(`The pin can move up to ${fmtDist(PIN_LIMIT_M)} from where the photo was taken`, 3000);
  }
  /** The record's line about its fix at the shutter: a record taken in beta 5.9–6.6 with an old fix, or one refined after the shutter,
      says so on its map, for information (beta 6.7: a new photo always has a fix from the last 5 s, so it has no line). */
  function edGpsNote() {
    const el = $('pinGpsNote'); if (!el) return;
    const g = ed && ed.gps, t = !ed || ed.acc || ed.mapPin ? '' : gpsNoteOf(g);
    el.textContent = t; el.hidden = !t; $('coordBox').classList.toggle('gpsnote', !!t);
  }
  function updateCoordBox() {
    if (!ed || !pinMap) return;
    const c = pinMap.getCenter(), u = C.utmForward(c.lat, c.lng, S.zone, c.lat < 0);
    $('pinLL').textContent = `${c.lat.toFixed(7)}, ${c.lng.toFixed(7)}`;
    $('pinUTM').textContent = `E ${u.E.toFixed(1)}  N ${u.N.toFixed(1)}`;
    const d = ed.gps ? haversine(ed.gps, { lat: c.lat, lon: c.lng }) : 0;
    $('pinDelta').textContent = ed.gps ? `${d < 1000 ? d.toFixed(1) + ' m' : fmtDist(d)} from GPS${d > PIN_LIMIT_M ? ` — over ${fmtDist(PIN_LIMIT_M)} limit` : ''}`
      : (ed.acc ? 'Waiting for GPS…' : 'No GPS fix — place pin by hand');
    $('coordBox').classList.toggle('over', d > PIN_LIMIT_M); $('coordBox').classList.toggle('nogps', !ed.gps);
  }
  function checkDup() {
    const id = $('poleId').value.trim().toUpperCase();
    const el = ed && ed.element ? ed.element : null;
    const other = id && !isNpt(id) && points.find((p) => p.project === S.project && p.poleId === id && (!el || elemOf(p) === el) && (!ed || p.id !== ed.id));
    $('dupWarn').hidden = !other;
    if (other) $('dupWarn').textContent = `${id} is already used in this project.`;
    if (other && ed && ed.acc) foldOpen('idGroup', true);
  }
  $('poleId').addEventListener('input', () => { if (ed) ed.idTouched = true; checkDup(); syncFromId(); });
  // a pole painted with a number only (v2.15): typing 123456 gives the type prefix, GT-123456
  $('poleId').addEventListener('change', () => {
    if (!ed || (ed.element && ed.element !== 'Pole') || ed.status === 'Proposed') return;
    const v = $('poleId').value.trim(), pre = typePrefix(ed.type);
    if (pre && /^[0-9]{3,8}$/.test(v)) { $('poleId').value = `${pre}-${PAD4.includes(pre) ? v.padStart(4, '0') : v}`; checkDup(); syncFromId(); checkFormat(); }
  });
  /** No tag on the pole: the ID is NPT (several NPT poles may exist; exports keep their file names apart). */
  const NPT = 'NPT';
  const isNpt = (id) => String(id || '').trim().toUpperCase() === NPT;
  $('nptBtn').addEventListener('click', () => {
    if (!ed) return;
    $('poleId').value = NPT; ed.idTouched = true; ed.idRead = null; checkDup(); checkFormat();
    if (ed.acc && visitStage() !== 'FAT' && canRecord() && !ed.defs.some((d) => /no pole tag|pole id not visible/i.test(d.item))) {
      const item = (defChecklist().Pole || []).find((x) => /no pole tag|pole id not visible/i.test(x));
      if (item) { startDefDraft(false); defDraft.cat = 'Pole'; defDraft.items = new Set([item]); renderDefPanel(); toast('No pole tag: that defect is ticked below. Choose how serious it is, then Save adds it.', 4500); return; }
    }
    toast('Saved as NPT (no pole tag)', 2000);
  });

  /** beta 4.1: on a computer the record's map opens on the very view of the main map, so nothing seems to move. The record's map keeps its rule (the pin is
      its middle), so the map's box is laid so that its middle falls where the point is on the screen, and the pin is drawn there. A point hidden under the
      form or just off the screen: the main map glides to bring it in first. Returns { z, wait } or null (the usual view: the pin in the middle, zoom 19). */
  let pinLaid = null;
  function pinDeskUnlay() { const pm = $('pinMap'), ch = $('crosshair'); if (!pinLaid && !pm.style.width) return; pinLaid = null; pm.style.cssText = ''; ch.style.left = ch.style.top = ''; $('editor').classList.add('pmsolid'); }
  function pinDeskSame(start) {
    const wrap = $('pinMapWrap'), pm = $('pinMap'), ch = $('crosshair'); pinLaid = null; pm.style.cssText = ''; ch.style.left = ch.style.top = '';
    if (!deskOn() || !start || !map || map.getZoom() < 15) return null;
    const mr = $('map').getBoundingClientRect(), wr = wrap.getBoundingClientRect(), p = map.latLngToContainerPoint([start.lat, start.lon]); if (wr.width < 240 || wr.height < 240) return null;
    let px = mr.left + p.x - wr.left, py = mr.top + p.y - wr.top, wait = 0; const M = 64, tx = Math.min(Math.max(px, M), wr.width - M), ty = Math.min(Math.max(py, M + 24), wr.height - M);
    if (tx !== px || ty !== py) { if (Math.abs(px - tx) > mr.width * 0.9 || Math.abs(py - ty) > mr.height * 0.9) return null; map.panBy([px - tx, py - ty], { animate: true, duration: 0.25 }); px = tx; py = ty; wait = 300; } // (not in view beside the form: the main map glides)
    const W = 2 * Math.max(px, wr.width - px), H = 2 * Math.max(py, wr.height - py);
    pm.style.cssText = `inset:auto;left:${Math.round(px - W / 2)}px;top:${Math.round(py - H / 2)}px;width:${Math.round(W)}px;height:${Math.round(H)}px`; ch.style.left = `${Math.round(px)}px`; ch.style.top = `${Math.round(py)}px`;
    pinLaid = { w: wrap.clientWidth, h: wrap.clientHeight };
    return { z: map.getZoom(), wait };
  }
  async function openEditor(o) {
    ensurePinMap();
    const acc = isAcc();
    if (o.blob) idle(() => prepImages(o.blob), 3000); // made while the ID is checked; the camera is closed by now (beta 5.9: once the record is drawn)
    ed = { mode: o.mode, id: o.id || uid(), source: o.source, gps: o.gps || null, newBlob: o.blob || null,
      takenAt: o.takenAt, type: o.type || S.lastType, userMoved: false, acc, boq: JSON.parse(JSON.stringify(o.boq || {})), hadPhoto: !!(o.blob || o.storedBlob) };
    // v2.16: 'closed' = a completed PAT (view only); 'carried' = an element from the PAT in the cleanup or FAT (fixes only)
    ed.lock = !acc ? '' : patClosed() ? 'closed' : o.mode === 'edit' && ['Cleanup', 'FAT'].includes(taskCat()) && (o.patId || (o.defs || []).some((d) => (d.stage || 'PAT') === 'PAT')) ? 'carried' : '';
    { const tl = tmHooks.locked ? tmHooks.locked(o.mode === 'edit' ? o.id : null, o.mode === 'edit' ? 'edit' : 'capture') : ''; if (tl) { ed.lock = 'closed'; ed.lockMsg = tl; } } // beta 3.3 (QA-09): a task the coordinator accepted: view only (beta 3.4: but the poles of later fixes)
    if (acc) {
      Object.assign(ed, { element: o.element || 'Pole', photos: (o.photos || []).map((p) => ({ ...p })), pending: {}, removed: [], details: JSON.parse(JSON.stringify(o.details || [])),
        defs: JSON.parse(JSON.stringify(o.defs || [])).map((d) => (d && !d.id ? { ...d, id: uid() } : d)), /* v2.42.4: an id for items of old versions (a photo went to the wrong one) */ mloop: !!o.mloop, nap: !!o.nap, closure: !!o.closure, odf: o.odf || 'New', newBlob: null });
      // v2.13: in PAT, cleanup and FAT the photo is of the defect itself (no pole / ODF photo): it becomes the as-found photo
      // of the deficiency started below. A phone that may not record deficiencies keeps it as the element photo.
      ed.noDef = !!o.noDef && o.mode === 'new'; // v2.23: the site photo of a PAT where no defect was found
      if (o.blob && (ed.noDef || !(o.mode === 'new' && canRecord()))) { const pid = uid(); ed.photos.unshift({ pid, label: ed.noDef ? 'Site (no defects found)' : 'Overview', ...photoMeta(o.gps, o.takenAt), q: o.q || null }); ed.pending[pid] = o.blob; }
      $('napId').value = o.napId || ''; $('closureId').value = o.closureId || ''; ed.nap2 = !!o.nap2; $('nap2Id').value = o.nap2Id || '';
    } else { // survey point (v2.13): pole, site, ODC, ODF, NAP, closure or handhole
      const mk = Array.isArray(o.marks) ? o.marks : [];
      Object.assign(ed, { element: o.element || 'Pole', status: o.status || (o.mode === 'new' ? svDefaultStatus(o.element || 'Pole') : ''), srcBlob: o.blob || o.storedBlob || null, details: JSON.parse(JSON.stringify(o.details || [])),
        marks: JSON.parse(JSON.stringify(mk)).map(normMark), origPid: o.origPid || '', legacyBoxes: Math.max(0, (o.boxes || 0) - mk.length), legacyPole: !!o.poleModel && !mk.some((m) => m.k === 'pole'), base: null, baseNew: false, dropOrig: false,
        nap: !!o.nap, nap2: !!o.nap2, closure: !!o.closure || (UG_BOXES.has(o.element || 'Pole') && !!o.closureId), // v2.41: the NAP and the hybrid closure on the pole (v2.42: a second box; v2.42.17: the closure in a handhole, manhole or service box)
        noPP: !!o.noPP && o.mode === 'new', pinKind: o.mode === 'new' ? o.pinKind || '' : '' }); // (beta 7.9, Add Pin) its kind; a pole: no PP- number given
      const onPoleRec = (o.element || 'Pole') === 'Pole';
      $('svRemarks').value = o.remarks || ''; $('svClosureId').value = onPoleRec ? '' : o.closureId || '';
      $('napId').value = onPoleRec ? o.napId || '' : ''; $('closureId').value = onPoleRec ? o.closureId || '' : ''; $('nap2Id').value = onPoleRec ? o.nap2Id || '' : '';
      ed.color = MCOL[o.color] ? o.color : ''; ed.mapPin = o.source === 'map' && !o.blob && !o.storedBlob && o.mode === 'new'; // v2.36: a pin placed on the map (photo optional)
      // beta 3.5: the other photos of the pin (the main one is the record's own); photo 2 and the photos after it from the camera
      ed.photos = (o.photos || []).filter((x) => x && x.pid && x.pid !== ed.id).map((x) => ({ ...x, ...(Array.isArray(x.marks) ? { marks: JSON.parse(JSON.stringify(x.marks)).map(normMark) } : {}) })); ed.pending = {}; ed.removed = []; ed.phMk = {}; // ((beta 7.16, Photo marks) each one's marks, its state in this edit)
      ed.mainLabel = ((o.photos || []).find((x) => x && x.pid === ed.id) || {}).label || o.mainLabel || 'Overview';
      if (o.idShot && o.ph2) { const pid = uid(); ed.photos.push({ pid, label: 'Pole tag', at: o.idAt || o.takenAt || new Date().toISOString(), by: byLine() }); ed.pending[pid] = o.idShot; prepImages(o.idShot); }
      (o.more || []).forEach((m) => { if (!m || !m.blob) return; const pid = uid(); ed.photos.push({ pid, label: m.label || 'Detail', at: m.at || new Date().toISOString(), q: qSummary(m.q), by: byLine() }); ed.pending[pid] = m.blob; });
      ed.siteKind = o.siteKind === 'OLT' ? 'OLT' : 'Tower'; // v2.37: a site is a tower or an OLT
    }
    // v2.42.17: a survey record in tabs (status, element, type and ID on top); PAT, cleanup and FAT records on one page as before
    edLayout(!acc); edTab = !acc && o.mode === 'new' && o.blob && !o.restore ? 'photo' : 'details'; // beta 6.7: a photo just taken: the record opens on it (Photo/Model), to add a model or text $('edQuick').hidden = true; /* v2.42.26 */ $('pinMapWrap').classList.remove('mini'); $('idAbc').setAttribute('aria-pressed', 'false'); $('idPfxMenu').hidden = true;
    $('editor').querySelector('.edbody').scrollTop = 0;
    $('svColorBox').hidden = acc; if (!acc) renderPinColors();
    $('editorTitle').textContent = acc ? (o.mode === 'edit' ? 'Edit element' : 'New element') : ed.mapPin ? `New ${mapPinWord(ed.element || 'Pole')} on the map` : (o.mode === 'edit' ? 'Edit pole' : 'New pole');
    $('siteKindBox').hidden = true; // shown for a site (survey)
    $('edHint').textContent = ed.mapPin ? 'Drag the map to place the pin where it goes' : `Drag the map to place the pin on the ${acc ? 'element' : 'pole'}`;
    $('edHint').classList.remove('gone'); clearTimeout(hintTimer); hintTimer = setTimeout(() => $('edHint').classList.add('gone'), 5000);
    $('edHint').hidden = acc; // v2.15: not shown in PAT, cleanup and FAT, where the pin is the element you stand at
    $('pinMapWrap').classList.toggle('big', !!S.pinBig); $('pinSizeBtn').setAttribute('aria-pressed', String(!!S.pinBig));
    ['accPhotos', 'defBox'].forEach((x) => { $(x).hidden = !acc; }); $('accElementBox').hidden = false;
    // v2.19: in PAT, cleanup and FAT the deficiencies are at the top; the element's ID, type, details and what is on the pole are optional
    $('editor').classList.toggle('acc', acc); $('idGroupTitle').textContent = acc ? 'Element details · optional' : 'Identification';
    foldInit(acc); // v2.22: the optional sections start closed
    $('attachTitle').textContent = acc ? 'On this pole · optional' : 'On this pole';
    $('surveyTypeBox').hidden = ed.element !== 'Pole'; $('edPhoto').hidden = acc; $('nptBtn').hidden = ed.element !== 'Pole';
    ['svStatusBox', 'svClosureBox', 'svRemarksBox'].forEach((x) => { $(x).hidden = acc; });
    $('accPhotos').closest('.group').hidden = false; // v2.21 fix: renderAccPhotos hides this group (it holds the survey photo too) for a PAT record without element photos; it stayed hidden for the next survey record
    if (!acc) { $('poleAttach').hidden = true; $('odfBox').hidden = true; }
    $('defPanel').hidden = true; $('addDefBtn').hidden = false;
    $('queueNote').textContent = '';
    $('saveIssue').hidden = true;
    $('edTrash').hidden = o.mode !== 'edit'; // v2.42.17: the red bin at the upper right
    $('edSkip').hidden = true; $('edRetake').hidden = acc;
    $('edRetake').textContent = o.mode === 'edit' ? (o.storedBlob ? 'New photo' : 'Add photo') : ed.mapPin ? 'Add photo' : 'Retake';
    $('edSave').textContent = 'Save';
    $('poleId').value = o.poleId != null ? (acc && DREF_RE.test(o.poleId) ? '' : o.poleId) : suggestId(ed.element || 'Pole', ed.type); // v2.22: no D-0001 in the form
    ed.idTouched = o.poleId != null;
    ed.q = o.q || null; showQualWarn(ed.q); $('idCands').hidden = true; $('idNote').hidden = true;
    renderTypeChips(ed.type);
    renderElemChips(); applyElement(); renderBoxInfo(); jnBoxRender(); // (beta 6.9: a pull-off's or cross-over's poles; hidden for the others)
    if (acc) { renderAccPhotos(); renderDefs(); }
    $('noDefNote').hidden = !(acc && ed.noDef);
    if (acc && o.mode === 'new' && canRecord() && !ed.noDef) { // the defect form is ready, with the photo just taken as its as-found photo
      startDefDraft(false);
      if (o.blob) setDefPhoto(o.blob, { ...photoMeta(o.gps, o.takenAt), q: o.q || null });
      if (defDraft && o.more && o.more.length) { defDraft.more = o.more.filter((m) => m && m.blob).map((m) => ({ blob: m.blob, label: 'Detail', meta: { ...photoMeta(o.gps, m.at), q: qSummary(m.q) } })); renderDefPhotos(); } // beta 3.5
    } else if (acc && o.more && o.more.length) (o.more || []).forEach((m) => { if (!m || !m.blob) return; const pid = uid(); ed.photos.push({ pid, label: 'Detail', ...photoMeta(o.gps, m.at), q: qSummary(m.q) }); ed.pending[pid] = m.blob; }); // (an element photo of a phone that does not record defects)
    $('edTime').textContent = fmtTime(o.takenAt);
    $('edAcc').textContent = ed.gps && Number.isFinite(ed.gps.acc) ? `GPS ±${ed.gps.acc.toFixed(1)} m` : (ed.gps ? 'Location from photo' : 'No location yet');
    edGpsNote(); // beta 5.9: an old or missing fix at the shutter, and whether it was refined
    $('edSrc').textContent = o.note || '';
    showEdPhoto(o.blob || o.storedBlob || null);
    $('editor').classList.remove('pmready', 'pmsolid'); document.body.classList.add('edopen'); // beta 4.1 (computer): the form opens over the same map
    openSheet('editor');
    checkDup();
    const start = o.lat != null ? { lat: o.lat, lon: o.lon } : ed.gps || (fix ? { lat: fix.lat, lon: fix.lon } : null);
    requestAnimationFrame(() => {
      const same = pinDeskSame(start); // beta 4.1: on a computer, on the main map's own view
      pinMap.invalidateSize(same ? { animate: false, pan: false } : undefined);
      setTimeout(() => $('editor').classList.add('pmready'), same && same.wait ? same.wait : 50); if (!same) $('editor').classList.add('pmsolid');
      if (same) pinMap.setView([start.lat, start.lon], same.z, { animate: false });
      else if (start) pinMap.setView([start.lat, start.lon], 19, { animate: false });
      else { const c = map.getCenter(); pinMap.setView(c, Math.max(map.getZoom(), 16), { animate: false }); }
      ed.userMoved = false; drawEdGps(); updateCoordBox(); drawPinRef(); drawPinOthers();
    });
    checkFormat(); applyEdLock();
    ed.boqTouched = !!o.restore; // v2.26.1: a restored record keeps its sizes
    ed.restored = !!o.restore; // v2.42.4: and its photo's GPS fix
    if (!acc && boqOn() && svPurpose() === 'As-built') { const eid = ed.id; planFor().then((pl) => requestAnimationFrame(() => { if (ed && ed.id === eid) { ed.plan = pl || { none: true, name: '', recs: [] }; applyPlan(); } })).catch((e) => LOG.warn('plan.fail', errInfo(e))); }
    foldSum(); // v2.22: after the ID and element are set
    idPadSync(); edRefreshSoon(); // v2.42.17
    draftStart(!!o.restore); // v2.21: kept safe until saved
    const readNow = !!(photoReadNext && o.mode === 'new' && !acc && o.blob);
    if (readNow) { photoReadNext = false; setTimeout(openPhotoRead, 400); } // v2.17: the picture button
    else if (o.live) applyLiveRead(o.live);
    else if (o.crop && o.idShot) readIdShot(o.crop, o.idShot); // v2.19: the ID photo
    else if (o.crop) runOcrFor(o.crop, true);
    else if (o.mode === 'new' && !o.poleId && !acc) setTimeout(() => { const f = $('poleId'); f.classList.add('nudge'); setTimeout(() => f.classList.remove('nudge'), 2600); }, 250); // v2.30: no keyboard over the map: check the pin, then tap the ID
    // beta 6.7 (owner: "capture one then displays that photo to add a model or edit some text"): one photo a pin (the default), the
    // photo just taken opens full size with its tools (model, box, FOC, text); × or Back shows the record, on its Photo/Model tab
    if (o.mode === 'new' && !acc && o.blob && o.source === 'camera' && !o.restore && !readNow && !o.crop && !o.live && !o.idShot && phN() === 1) {
      const e0 = ed;
      setTimeout(() => {
        if (ed !== e0 || pvOpen || editorSaving || stack[stack.length - 1] !== 'editor') return;
        $('edPhoto').click(); if (!pvOpen) return;
        $('pvHint').textContent = 'Add a model, a box or text to the photo, or close it (×) to place the pin and fill in the record';
      }, 350);
    }
  }
