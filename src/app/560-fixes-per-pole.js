  /* ================= v2.43 beta 3: fixes per pole, and what changed =================
     A coordinator marks what needs fixing on each pole (one pole or several at once), on a spot with no pole, or from the app's own
     checks of the records. The fix list goes to the field partners through the team mailbox. A field partner follows the numbered
     pins and does each item on the record (the app ticks it when the record shows it), answers what he cannot fix, adds what he
     found, and sends the answers with his update. Every update opened says what changed, before → after; the coordinator marks
     each fix answer OK or Not yet (those go back as the next round), and Accept waits until every answer is OK. */
  const FX_POLE = ['New photo', 'Pole ID', 'Owner', 'Clamp size', 'Pin location', 'Delete it', 'Other'];
  const FX_SPOT = ['Missing pole', 'Check here', 'Other'];
  const FX_FOUND = ['Leaning', 'Damaged', 'No tag', 'Other'];
  const FX_ORDER = FX_POLE.concat(FX_SPOT);
  /* beta 3.4: plain words. The coordinator's tiles; what each asked item says on the field partner's phone (what to do, its button,
     and what the app says when it does not see it yet); the reasons for Can't do. The stored words stay as in beta 3 (older phones). */
  const FX_TILE = { 'Pin location': 'Move pin', Other: 'Other…' };
  const FX_SAY = { 'Pin location': 'Move the pin' };
  const fxWhySay = (W) => (W || []).map((w) => FX_SAY[w] || w).join(' · ');
  const FX_DO = {
    'New photo': ['Take a new photo', 'Take the photo', 'photo', 'The app sees no new photo yet.'],
    'Pole ID': ['Check the pole ID', 'Open the pole', 'open', 'The pole ID has not changed yet.'],
    Owner: ['Set the owner', 'Open the pole', 'open', 'The owner is not set yet.'],
    'Clamp size': ['Set the clamp size', 'Open the pole', 'open', 'The clamp size is not set yet.'],
    'Pin location': ['Move the pin onto the pole', 'Move the pin', 'open', 'The pin has not moved yet.'],
    'Delete it': ['Delete this record', 'Open it', 'open', 'The record is still there.'],
    'Missing pole': ['Capture the missing pole here', 'Capture', 'capture', 'No new pole near the spot yet.'],
    'Check here': ['Look here', 'Show on the map', 'goto', ''],
    Other: ['See the note', 'Open the pole', 'open', ''],
  };
  const FX_CANT = ['No tag on the pole', 'Can’t reach it', 'Pole not there', 'Other'];
  const FX_ICON = {
    'New photo': 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3ZM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'Pole ID': 'M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4ZM7.5 8.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
    'Owner': 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    'Clamp size': 'M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0ZM14.5 12.5l2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2',
    'Pin location': 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    'Delete it': 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
    'Other': 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z',
    'Missing pole': 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 8v8M8 12h8',
    'Check here': 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  };
  const fxSort = (w) => [...new Set(w)].sort((a, b) => FX_ORDER.indexOf(a) - FX_ORDER.indexOf(b));
  const nFix = (n) => (n === 1 ? '1 fix' : `${n} fixes`);
  const fxKey = () => `x${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const fxSvg = (w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${FX_ICON[w] || FX_ICON.Other}"/></svg>`;
  let fx = null, fxLayer = null, chgLayer = null; // fx: the panel { mode: 'co' | 'fp', name, view, ... }

  /* ---- what changed: one record's snapshot, and before → after ---- */
  function chgSnap(p) {
    const b = p.boq || {};
    return { id: p.id, name: recName(p) || '(no ID)', el: elemOf(p), poleId: p.poleId || '', type: p.poleType || '', status: p.status || '', owner: b.owner || '', clamp: b.clamp || '',
      lat: p.lat, lon: p.lon, photo: p.takenAt || '', remarks: p.remarks || '', boq: JSON.stringify(b) };
  }
  const CHG_F = [['poleId', 'Pole ID'], ['type', 'Type'], ['status', 'Status'], ['owner', 'Owner'], ['clamp', 'Clamp size'], ['remarks', 'Remarks']];
  function chgLines(a, b) {
    const L = [];
    CHG_F.forEach(([k, lab]) => { if ((a[k] || '') !== (b[k] || '')) L.push({ label: lab, from: a[k] || 'empty', to: b[k] || 'empty' }); });
    if ((a.photo || '') !== (b.photo || '')) L.push({ label: 'Photo', from: 'old photo', to: `new photo${b.photo ? ` (${tmWhen(b.photo)})` : ''}`, photo: true });
    const m = Number.isFinite(a.lat) && Number.isFinite(b.lat) ? haversine(a, b) : 0;
    if (m > 1) L.push({ label: 'Pin', from: 'old place', to: `moved ${Math.round(m)} m`, moved: Math.round(m) });
    const rest = (s) => { try { const o = JSON.parse(s || '{}'); delete o.owner; delete o.clamp; return JSON.stringify(o); } catch (e) { return s; } };
    if (rest(a.boq) !== rest(b.boq)) L.push({ label: 'Details', from: '', to: 'other details changed' });
    return L;
  }
  const chgSnapAll = (name) => new Map(points.filter((p) => p.project === name).map((p) => [p.id, chgSnap(p)]));
  function chgDiff(before, name) {
    const out = [], now = new Map(points.filter((p) => p.project === name).map((p) => [p.id, p]));
    now.forEach((p, id) => {
      const a = before.get(id), b = chgSnap(p);
      if (!a) out.push({ id, kind: 'new', name: b.name, lat: b.lat, lon: b.lon, lines: [] });
      else { const L = chgLines(a, b); if (L.length) out.push({ id, kind: 'changed', name: b.name, lat: b.lat, lon: b.lon, olat: a.lat, olon: a.lon, lines: L }); }
    });
    before.forEach((a, id) => { if (!now.has(id)) out.push({ id, kind: 'deleted', name: a.name, lat: a.lat, lon: a.lon, lines: [] }); });
    return out;
  }
  const chgHtml = (L) => (L.length ? `<div class="fx-chgs">${L.map((x) => (x.from ? `<span><b>${tmEsc(x.label)}</b> <s>${tmEsc(x.from)}</s> → <mark>${tmEsc(x.to)}</mark></span>` : `<span><b>${tmEsc(x.label)}</b> <mark>${tmEsc(x.to)}</mark></span>`)).join('')}</div>` : '');
  function chgCounts(items) { const c = { new: 0, changed: 0, deleted: 0 }; (items || []).forEach((x) => { c[x.kind] = (c[x.kind] || 0) + 1; }); return c; }
  function chgSay(C) { const c = chgCounts(C.items); return [c.new && `${c.new} new`, c.changed && `${c.changed} changed`, c.deleted && `${c.deleted} deleted`].filter(Boolean).join(' · ') || 'nothing changed'; }
  /** Every update opened keeps what it changed on the project (beta 3: the coordinator and the field partner alike). */
  function chgStore(proj, snap, M, who) {
    const items = chgDiff(snap, proj);
    S.meta[proj] = { ...pmeta(proj), chg: { at: new Date().toISOString(), from: M.from, fromName: who, n: M.n || 0, full: !!M.full, items: items.slice(0, 300), more: Math.max(0, items.length - 300) } };
    LOG.info('chg.store', { n: items.length, ...chgCounts(items) });
    return items.length;
  }
  function chgOpen(name) {
    const C = pmeta(name).chg; if (!C) { toast('No update opened yet.'); return; }
    $('chgSub').textContent = `${C.full ? `The whole project (update ${C.n})` : `Update ${C.n}`} from ${C.fromName} · opened ${tmWhen(C.at)} · ${chgSay(C)}`;
    const K = { new: 'New', changed: 'Changed', deleted: 'Deleted' };
    $('chgList').innerHTML = (C.items || []).map((x, i) => `<div class="chg-row"><div class="chg-h"><span class="chg-k ${x.kind}">${K[x.kind]}</span><b>${tmEsc(x.name)}</b>`
      + `<button class="btn sm" type="button" data-chg="${i}">${x.kind === 'deleted' ? 'Where it was' : 'Show on the map'}</button></div>${chgHtml(x.lines || [])}</div>`).join('')
      + (C.more ? `<p class="hint">${C.more} more not listed.</p>` : '') || '<p class="hint">Nothing changed in this update.</p>';
    openSheet('chgSheet');
  }
  $('chgList').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-chg]'); if (!b) return;
    const C = pmeta(S.project).chg, x = C && C.items[+b.dataset.chg]; if (!x) return;
    chgShow(x.lat, x.lon, x.olat, x.olon, x.kind === 'deleted' ? '' : x.id);
  });
  /** The map goes to a record, rings it, and draws where it was when its pin moved (a dashed ring and line). */
  function chgShow(lat, lon, olat, olon, rid) {
    closeAll().then(() => {
      if (!chgLayer) chgLayer = L.layerGroup().addTo(map);
      chgLayer.clearLayers();
      const moved = Number.isFinite(olat) && Number.isFinite(olon) && haversine({ lat, lon }, { lat: olat, lon: olon }) > 1;
      if (moved || !rid) {
        const o = moved ? [olat, olon] : [lat, lon];
        if (moved) L.polyline([o, [lat, lon]], { color: '#1c7ed6', weight: 3, dashArray: '6 6', interactive: false }).addTo(chgLayer);
        L.circleMarker(o, { radius: 11, color: '#1c7ed6', weight: 3, dashArray: '4 4', fillColor: '#ffffff', fillOpacity: 0.6, interactive: false }).addTo(chgLayer);
        L.marker(o, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'chg-was', html: `<span>${moved ? 'was here' : 'deleted'}</span>`, iconSize: [70, 18], iconAnchor: [35, 32] }) }).addTo(chgLayer);
      }
      if (rid && projPoints().some((p) => p.id === rid)) { hlId = rid; hlFrom = ''; hlDraw(); }
      map.setView([lat, lon], Math.max(map.getZoom(), 19));
    });
  }
  tmHooks.hlClear = () => { if (chgLayer) chgLayer.clearLayers(); };

  /* ---- the coordinator: the fix list (a draft kept on the phone until it is sent) ---- */
  const fxDraft = (name) => ((tmTeam(name) || {}).fixDraft || {}).items || [];
  function fxSetDraft(name, items) { setTeam(name, { ...(tmTeam(name) || {}), fixDraft: items.length ? { items, at: new Date().toISOString() } : null }); persist(); }
  const fxRec = (rid) => (rid ? points.find((p) => p.id === rid) : null);
  const fxNameOf = (it) => (it.kind === 'pole' ? `Pole ${(fxRec(it.rid) && recName(fxRec(it.rid))) || it.name || '(no ID)'}` : it.kind === 'spot' ? 'A spot on the map' : `Found: near ${it.name || 'a pole'}`);
  /** The partners a fix list goes to: those who have the project (downloaded it or sent an update); the others are listed, unticked. */
  function fxPartners(name) {
    const T = tmTeam(name) || {};
    return (T.to || []).filter((e) => !(T.left || {})[e]).map((e) => ({ email: e, name: tmNameOf(e, (T.names || {})[e]), has: mbxHasIt(name, e) }));
  }
  function fxStart(name) {
    const P = fxPartners(name);
    fx = { mode: 'co', name, view: 'list', edit: null, sel: [], spot: false, min: false, note: '', other: null, undo: null, to: P.filter((p) => p.has).map((p) => p.email) };
    closeAll().then(() => { fxShow(); fxFit(); });
    LOG.info('fix.compose', { draft: fxDraft(name).length });
  }
  /** What the app sees in the records itself, grouped: no owner, no clamp size, a photo kept with a camera warning, a pin far from
      where its photo was taken, two pins on the same spot. */
  function fxChecks(name) {
    const all = points.filter((p) => p.project === name), poles = all.filter((p) => elemOf(p) === 'Pole' && p.status !== 'Proposed' && p.status !== 'New');
    const D = fxDraft(name), has = (id, w) => D.some((x) => x.rid === id && x.why.includes(w));
    const G = [
      { why: 'Owner', label: 'No owner', short: 'with no owner', note: '', ids: poles.filter((p) => !(p.boq && p.boq.owner)).map((p) => p.id) },
      { why: 'Clamp size', label: 'No clamp size', short: 'with no clamp size', note: '', ids: poles.filter((p) => !(p.boq && p.boq.clamp)).map((p) => p.id) },
      { why: 'New photo', label: 'Photo kept with a camera warning (blurry or dark)', short: 'with a blurry or dark photo', note: 'The photo looks blurry or dark.', ids: all.filter((p) => p.q && Array.isArray(p.q.flags) && p.q.flags.length).map((p) => p.id) },
      { why: 'Pin location', label: 'Pin over 25 m from where its photo was taken', short: 'pinned far from the photo', note: 'The pin is far from where the photo was taken.', ids: all.filter((p) => Number.isFinite(p.gpsLat) && Number.isFinite(p.gpsLon) && haversine({ lat: p.gpsLat, lon: p.gpsLon }, p) > 25).map((p) => p.id) },
    ];
    const dup = new Set();
    for (let i = 0; i < poles.length; i++) for (let j = i + 1; j < poles.length; j++) if (haversine(poles[i], poles[j]) < 2) { dup.add(poles[i].id); dup.add(poles[j].id); }
    G.push({ why: 'Other', label: 'Two pins on the same spot (under 2 m)', short: 'on the same spot', note: 'Two pins on the same spot: keep one.', ids: [...dup] });
    return G.map((g) => ({ ...g, ids: g.ids.filter((id) => !has(id, g.why)) })).filter((g) => g.ids.length);
  }
  /** Adds the same reasons to each of these poles (a pole already on the list gets them too, and the note). */
  function fxAddPoles(name, rids, why, note) {
    const items = fxDraft(name).map((x) => ({ ...x }));
    rids.forEach((rid) => {
      const p = fxRec(rid); if (!p) return;
      const it = items.find((x) => x.kind === 'pole' && x.rid === rid);
      if (it) { it.why = fxSort(it.why.concat(why)); if (note && !String(it.note || '').includes(note)) it.note = it.note ? `${it.note} · ${note}` : note; }
      else items.push({ k: fxKey(), kind: 'pole', rid, name: recName(p) || '', lat: p.lat, lon: p.lon, why: fxSort(why), note: note || '' });
    });
    fxSetDraft(name, items);
  }
  function fxEditItem(k) {
    const it = fxDraft(fx.name).find((x) => x.k === k); if (!it) return;
    fx.edit = { k, kind: it.kind, rids: it.rid ? [it.rid] : [], lat: it.lat, lon: it.lon, why: it.why.slice(), note: it.note || '' };
    fx.view = 'edit'; fx.min = false; fx.spot = false; fxRender(); fxDraw();
  }
  function fxSaveEdit() {
    const e = fx.edit, name = fx.name; if (!e || (!e.why.length && !e.note.trim())) return;
    const note = e.note.trim().slice(0, 200);
    if (e.k) fxSetDraft(name, fxDraft(name).map((x) => (x.k === e.k ? { ...x, why: fxSort(e.why), note } : x)));
    else if (e.kind === 'spot') fxSetDraft(name, fxDraft(name).concat([{ k: fxKey(), kind: 'spot', rid: '', name: '', lat: e.lat, lon: e.lon, why: fxSort(e.why), note }]));
    else fxAddPoles(name, e.rids, e.why, note);
    LOG.info('fix.item', { n: e.rids.length || 1, why: e.why.join('+') });
    fx.edit = null; fx.sel = []; fx.view = 'list'; fx.undo = null; fxRender(); fxDraw();
  }
  /** beta 3.4: one add on the coordinator's screen, with Undo (the draft as it was). */
  function fxAddUndo(said, fn) { const was = fxDraft(fx.name).map((x) => ({ ...x })); fn(); fx.undo = { items: was, said }; fx.sel = []; fx.other = null; LOG.info('fix.add', { n: fxDraft(fx.name).length }); fxRender(); fxDraw(); }
  const fxNames = (ids) => ids.slice(0, 6).map((id) => recName(fxRec(id)) || '?').join(', ') + (ids.length > 6 ? '…' : '');
  const fxSummary = (items, note) => [note, ...items.map((x, i) => `${x.n || i + 1}. ${fxNameOf(x).replace(/^Pole /, '')}: ${x.why.join(', ') || 'see the note'}${x.note ? ` (“${x.note}”)` : ''}`)].filter(Boolean).join('\n').slice(0, 1500);
  /** Sends the draft (or the not-yet answers again) to the field partners: each item with its number, the pole and what to do. */
  async function fxSendList(name, items, opt) {
    const o = opt || {}, T = tmTeam(name) || {}, to = o.to || fx && fx.to || fxPartners(name).filter((p) => p.has).map((p) => p.email);
    if (!items.length) return false;
    if (!to.length) { toast('Nobody has this project from you yet: send it to a field partner first.', 5000); return false; }
    if (navigator.onLine === false) { toast(`No internet: the fix list stays on this ${DEV}. Send it with signal.`, 5000); return false; }
    if (!mbxOn()) { toast(`The team mailbox is not on this ${DEV} (Settings → Team).`); return false; }
    const O = T.fixOut || { items: [], round: 0 }, round = (O.round || 0) + 1;
    let nMax = O.items.reduce((m, x) => Math.max(m, x.n || 0), 0);
    const now = new Date().toISOString();
    const out = items.map((x) => {
      if (o.again) return { ...x, prev: { status: x.status, round: x.round, review: x.review, againMsg: x.againMsg || '' }, round, status: 'out', review: '', againMsg: `Round ${round}: ${(S.user && S.user.name) || 'the coordinator'} says it is not right yet${o.note ? `: “${o.note}”` : '.'}` };
      const p = fxRec(x.rid);
      return { k: x.k, n: ++nMax, kind: x.kind, rid: x.rid || '', name: p ? recName(p) || '' : x.name || '', lat: p ? p.lat : x.lat, lon: p ? p.lon : x.lon, why: x.why, note: x.note || '', round, status: 'out', review: '', reply: '', before: p ? chgSnap(p) : null, againMsg: '' };
    });
    const body = { kind: 'fixlist', v: 1, round, at: now, items: out.map((x) => ({ k: x.k, n: x.n, kind: x.kind, rid: x.rid, name: x.name, lat: x.lat, lon: x.lon, why: x.why, note: x.note, round: x.round, againMsg: x.againMsg || '' })) };
    const note = fxSummary(out, o.again ? '' : (o.note || '').trim());
    cancelFlag = false; const ok = [];
    try {
      for (const e of to) { await mbxSendSmall('fix', name, e, { note, fixes: out.length, round }, `Sending to ${tmFirst(e)}`, undefined, body); ok.push(e); }
    } finally { busy(false); }
    const T2 = tmTeam(name) || {}, O2 = T2.fixOut || { items: [], round: 0 };
    const merged = O2.items.filter((x) => !out.some((y) => y.k === x.k)).concat(out);
    setTeam(name, { ...T2, accepted: null, fixAsked: { at: now, note }, fixOut: { round, at: now, to: ok, items: merged, prevAt: O2.at || '' }, ...(o.again ? {} : { fixDraft: null }) });
    persist();
    LOG.info('fix.send', { n: out.length, round, to: ok.length, again: !!o.again });
    toast(`${out.length === 1 ? '1 fix' : `${out.length} fixes`} sent to ${ok.map((e) => tmFirst(e)).join(' and ')}.`, 5000);
    return true;
  }

  /** A fix list taken back before anyone downloaded it: its new fixes go back to the draft, the Not yet ones back to Not yet. */
  function fxTakenBack(o) {
    const name = o && o.project, T = tmTeam(name) || {}, O = T.fixOut; if (!O || !O.items.length) return;
    if (o.at && O.at && o.at < O.at) return; // an older round's send
    const to = (O.to || []).filter((e) => e !== o.to);
    if (to.length) { setTeam(name, { ...T, fixOut: { ...O, to } }); persist(); return; }
    const mine = (x) => x.status === 'out' && x.round === O.round;
    const back = O.items.filter((x) => mine(x) && !x.prev).map((x) => ({ k: x.k, kind: x.kind, rid: x.rid, name: x.name, lat: x.lat, lon: x.lon, why: x.why, note: x.note }));
    const items = O.items.filter((x) => !(mine(x) && !x.prev)).map((x) => { if (!(mine(x) && x.prev)) return x; const { prev, ...y } = x; return { ...y, ...prev }; });
    setTeam(name, { ...T, fixOut: items.length ? { ...O, round: Math.max(1, (O.round || 1) - 1), at: O.prevAt || O.at, items } : null, ...(items.length ? {} : { fixAsked: null }) });
    if (back.length) fxSetDraft(name, fxDraft(name).filter((d) => !back.some((b) => b.k === d.k)).concat(back));
    persist();
    LOG.info('fix.takenback', { draft: back.length, again: items.filter((x) => x.review === 'again').length });
  }

  /* ---- the field partner: the fix list on his phone ---- */
  const fxList = (name) => (tmTeam(name) || {}).fixList || null;
  function fxSetList(name, L) { setTeam(name, { ...(tmTeam(name) || {}), fixList: L }); persist(); }
  /** A fix list from the coordinator: new items are added; one sent again opens again, with its round and why. */
  function fxReceive(proj, B, M, who) {
    const T = tmTeam(proj) || {}, L0 = T.fixList && T.fixList.from === M.from ? T.fixList : null, now = new Date().toISOString();
    const items = L0 ? L0.items.slice() : [];
    (B.items || []).forEach((x) => {
      const p = x.rid ? points.find((q) => q.id === x.rid && q.project === proj) : null;
      const it = { k: x.k, n: x.n, kind: x.kind, rid: x.rid || '', name: x.name || '', lat: x.lat, lon: x.lon, why: x.why || [], note: x.note || '', round: x.round || 1, againMsg: x.againMsg || '',
        status: 'open', reply: '', sent: false, base: p ? chgSnap(p) : null, at: now, newRid: '' };
      const i = items.findIndex((q) => q.k === x.k); if (i >= 0) items[i] = it; else items.push(it);
    });
    /* beta 3.4: fixes sent after Accept (a late check): the task stays accepted, and only those poles (and a spot's new pole) open again */
    const late = !!T.accepted, R = (B.items || []), reopen = late ? { at: now, rids: [...new Set([...((T.reopen || {}).rids || []), ...R.filter((x) => x.rid).map((x) => x.rid)])], spot: !!((T.reopen || {}).spot || R.some((x) => x.kind !== 'pole')) } : null;
    setTeam(proj, { ...T, ...(late ? { reopen } : { accepted: null, reopen: null }), fixList: { from: M.from, fromName: who, at: now, round: B.round || 1, items } });
    persist();
    LOG.info('fix.receive', { n: R.length, round: B.round || 1, late });
    return late;
  }
  const fxPos = (it) => { const p = fxRec(it.rid); return p ? { lat: p.lat, lon: p.lon } : it.base && Number.isFinite(it.base.lat) ? { lat: it.base.lat, lon: it.base.lon } : Number.isFinite(it.lat) ? { lat: it.lat, lon: it.lon } : null; };
  /** The pole captured for a "missing pole": the nearest record made after the list came, within 30 m of the spot. */
  function fxNear(it, name) {
    const c = points.filter((q) => q.project === name && String(q.created || '') > String(it.at || '') && haversine(q, it) <= 30).sort((a, b) => haversine(a, it) - haversine(b, it));
    return c[0] || null;
  }
  /** Whether one asked item shows on the record: true / false, or null when only the field partner's word can say it. */
  function fxProof(w, it, name) {
    const p = fxRec(it.rid), b = it.base;
    if (w === 'New photo') return !!p && !!b && (p.takenAt || '') !== b.photo;
    if (w === 'Pole ID') return !!p && !!b && !!p.poleId && p.poleId !== b.poleId;
    if (w === 'Owner' || w === 'Clamp size') { const f = w === 'Owner' ? 'owner' : 'clamp', v = (p && p.boq && p.boq[f]) || ''; return !!p && !!v && (!b || !b[f] || v !== b[f]); }
    if (w === 'Pin location') return !!p && !!b && haversine(p, b) > 1;
    if (w === 'Delete it') return !p && !!b;
    if (w === 'Missing pole') return !!fxNear(it, name);
    return null;
  }
  const fxWhys = (it) => (it.why && it.why.length ? it.why : ['Other']);
  /** beta 3.4: what the record shows for a done item, in a few words. */
  function fxDoneSay(w, it, name) {
    const p = fxRec(it.rid), b = it.base || {};
    if (w === 'Pole ID') return p && p.poleId ? p.poleId : 'Done';
    if (w === 'Owner' || w === 'Clamp size') return (p && p.boq && p.boq[w === 'Owner' ? 'owner' : 'clamp']) || 'Done';
    if (w === 'Pin location') return p && Number.isFinite(b.lat) ? `Moved ${Math.round(haversine(p, b))} m` : 'Moved';
    if (w === 'Delete it') return 'Deleted';
    if (w === 'Missing pole') { const q = fxNear(it, name); return q ? recName(q) || 'Captured' : 'Captured'; }
    return w === 'New photo' ? 'New photo' : 'Done';
  }
  const fxDone = (it, name) => fxWhys(it).every((w) => fxProof(w, it, name) !== false);
  function fxOpenFp(name) {
    const Ls = fxList(name); if (!Ls) return;
    const i = Ls.items.findIndex((x) => x.status === 'open');
    fx = { mode: 'fp', name, view: 'card', cur: i >= 0 ? i : 0, min: false, reply: null, found: null };
    closeAll().then(() => { if (S.project !== name) openTask(name, { keepView: true }); fxShow(); fxGoCur(); });
  }
  /** The map goes to a place and keeps it above the panel (not behind it). */
  function fxPan(lat, lon, z) {
    map.setView([lat, lon], z || Math.max(map.getZoom(), 18), { animate: false });
    const h = $('fixPanel').hidden || $('fixPanel').classList.contains('min') ? 0 : $('fixPanel').offsetHeight;
    if (h) map.panBy([0, Math.round(h / 2)], { animate: false });
  }
  function fxGoCur() { const Ls = fx && fxList(fx.name), it = Ls && Ls.items[fx.cur], pos = it && fxPos(it); if (pos) fxPan(pos.lat, pos.lon); }
  function fxMark(status, reply, more) {
    const Ls = fxList(fx.name); if (!Ls) return;
    const o = more || {}, items = Ls.items.map((x, i) => {
      if (i !== fx.cur) return x;
      const q = x.kind === 'spot' && status === 'fixed' ? fxNear(x, fx.name) : null;
      return { ...x, status, reply: reply || '', unseen: o.unseen || [], cant: o.cant || '', newRid: q ? q.id : '', newName: q ? recName(q) || '' : '', doneAt: new Date().toISOString() };
    });
    fxSetList(fx.name, { ...Ls, items });
    const nx = items.findIndex((x, i) => i > fx.cur && x.status === 'open'), nx0 = items.findIndex((x) => x.status === 'open');
    fx.cur = nx >= 0 ? nx : nx0 >= 0 ? nx0 : fx.cur; fx.reply = null; fx.cant = null; fx.ask = null; fx.view = 'card';
    LOG.info('fix.answer', { status, unseen: (o.unseen || []).length, cant: o.cant || '' });
    fxRender(); fxDraw(); if (nx >= 0 || nx0 >= 0) fxGoCur();
  }
  /** The answers not sent yet: they go with the next update to the coordinator. */
  function fxAnswers(name) {
    const Ls = fxList(name); if (!Ls) return [];
    return Ls.items.filter((x) => x.status !== 'open' && !x.sent).map((x) => ({ k: x.k, n: x.n, kind: x.kind, status: x.status, reply: x.reply || '', why: x.why, note: x.note || '', lat: x.lat, lon: x.lon, rid: x.rid || '', name: x.name || '', newRid: x.newRid || '', newName: x.newName || '', round: x.round || 1, unseen: x.unseen || [], cant: x.cant || '' })); // (beta 3.4: + unseen, cant)
  }
  function fxMarkSent(name, ans) {
    const Ls = fxList(name); if (!Ls || !ans.length) return;
    const ks = new Set(ans.map((a) => a.k)), at = new Date().toISOString();
    fxSetList(name, { ...Ls, items: Ls.items.map((x) => (ks.has(x.k) ? { ...x, sent: true, sentAt: at } : x)) });
    if (fx && fx.name === name) { fxRender(); fxDraw(); }
  }

  /* ---- the coordinator receives the answers with the update ---- */
  function fxApplyAnswers(proj, ans, M, who) {
    const T = tmTeam(proj) || {}, O = T.fixOut || { items: [], round: 1 }, at = new Date().toISOString();
    const items = O.items.map((x) => ({ ...x }));
    ans.forEach((a) => {
      const it = items.find((x) => x.k === a.k);
      if (it) Object.assign(it, { status: a.status === 'reply' ? 'reply' : 'fixed', reply: a.reply || '', unseen: Array.isArray(a.unseen) ? a.unseen : [], cant: a.cant || '', newRid: a.newRid || '', newName: a.newName || '', review: '', dropped: false, answeredAt: at, by: M.from, byName: who });
      else if (a.kind === 'found') items.push({ k: a.k, n: 0, kind: 'found', rid: a.rid || '', name: a.name || '', lat: a.lat, lon: a.lon, why: a.why || [], note: '', reply: a.reply || '', status: 'found', review: '', round: O.round || 1, answeredAt: at, by: M.from, byName: who });
    });
    setTeam(proj, { ...T, fixOut: { ...O, items } });
    LOG.info('fix.answers', { n: ans.length });
  }
  const fxPendingN = (T) => (T && T.fixOut ? T.fixOut.items.filter((x) => x.review !== 'ok').length : 0);
  /** One answer as the coordinator sees it: what was asked, what came back, and what changed on the record. */
  function fxReviewLines(it) {
    if (it.kind === 'found' || it.status === 'out') return [];
    if (it.kind === 'spot') { const q = fxRec(it.newRid); return q ? [{ label: 'New pole', from: 'none', to: recName(q) || '(no ID)' }] : []; }
    const p = fxRec(it.rid);
    if (!p) return it.before ? [{ label: 'Record', from: 'on the map', to: 'deleted' }] : [];
    return it.before ? chgLines(it.before, chgSnap(p)) : [];
  }
  function fxReviewHtml(name) {
    const T = tmTeam(name) || {}, O = T.fixOut; if (!O || !O.items.length) return '';
    const I = O.items, out = I.filter((x) => x.status === 'out' && !x.dropped).length, toCheck = I.filter((x) => x.status !== 'out' && !x.review).length, again = I.filter((x) => x.review === 'again').length, ok = I.filter((x) => x.review === 'ok').length;
    const H = [`<div class="fxrev"><p class="tl"><b>Fixes · round ${O.round || 1}</b> · ${tmEsc([toCheck && `${toCheck} to check`, out && `${out} with ${fxWithWho(T)}`, again && `${again} not yet`, ok && `${ok} OK`].filter(Boolean).join(' · '))}</p>`];
    I.forEach((it) => {
      const L = fxReviewLines(it), st = it.status;
      const res = st === 'out' ? `${it.why.join(' · ') || 'See the note'}${it.round > 1 ? ` · round ${it.round}` : ''}`
        : st === 'found' ? `${tmFirst(it.by, it.byName)} found: ${it.why.join(', ') || 'something'}${it.reply ? ` (“${it.reply}”)` : ''}`
          : st === 'reply' ? `${tmFirst(it.by, it.byName)} could not: “${it.reply || 'no reason given'}”`
            : (it.unseen || []).length ? `${tmFirst(it.by, it.byName)}: Done (the app saw no change: ${fxWhySay(it.unseen).toLowerCase()})`
              : `${tmFirst(it.by, it.byName)} fixed it (${(fxWhySay(it.why) || 'see the note').toLowerCase()})${L.length ? '' : ': nothing on the record changed, he checked it'}`;
      const chip = it.dropped ? ['Not needed', 'ok'] : st === 'out' ? ['With the field partner', 'wait'] : it.review === 'ok' ? ['✓ OK', 'ok'] : it.review === 'again' ? ['Not yet', 'again'] : ['To check', 'check'];
      const pos = fxPos(it) || {}, cls = st === 'out' ? '' : st === 'found' ? 'found' : st === 'reply' ? 'reply' : 'fixed';
      H.push(`<div class="fx-rv ${chip[1]}"><div class="fx-rvh"><span class="fx-num ${cls}${it.kind !== 'pole' ? ' spot' : ''}">${st === 'found' ? '+' : st === 'fixed' ? '✓' : st === 'reply' ? '?' : +it.n || ''}</span>`
        + `<span class="fx-txt"><b>${tmEsc(`${it.n ? `${it.n}. ` : ''}${fxNameOf(it)}`)}</b><small>${tmEsc(res)}</small></span><span class="fx-chip ${chip[1]}">${chip[0]}</span></div>${chgHtml(L)}`
        + `<div class="row fx-rvb">${st !== 'out' && Number.isFinite(pos.lat) ? `<button class="btn sm" type="button" data-fxr="show" data-k="${tmEsc(it.k)}">Show on the map</button>` : ''}`
        + `${st !== 'out' && !it.review ? `<button class="btn sm primary" type="button" data-fxr="ok" data-k="${tmEsc(it.k)}">✓ OK</button><button class="btn sm" type="button" data-fxr="again" data-k="${tmEsc(it.k)}">Not yet</button>` : ''}`
        + `${st === 'out' && !it.review ? `<button class="btn sm" type="button" data-fxr="drop" data-k="${tmEsc(it.k)}">Not needed</button>` : ''}`
        + `${it.review ? `<button class="btn sm" type="button" data-fxr="clear" data-k="${tmEsc(it.k)}">Change</button>` : ''}</div></div>`);
    });
    if (again) H.push(`<label class="field">What is still wrong? (optional, goes with the Not yet ones)<input type="text" id="fxAgainNote" maxlength="200" placeholder="For example: the new photo is still dark"></label><button class="btn primary" type="button" data-fxr="sendagain">Send the ${again} not yet back</button>`);
    H.push('</div>');
    return H.join('');
  }
  const fxWithWho = (T) => ((T.fixOut && T.fixOut.to) || []).map((e) => tmFirst(e, (T.names || {})[e])).join(' and ') || 'the field partner';
  async function fxReview(name, k, v) {
    const T = tmTeam(name) || {}, O = T.fixOut; if (!O) return;
    if (v === 'show') { const it = O.items.find((x) => x.k === k); if (!it) return; const pos = fxPos(it); if (!pos) return; const b = it.before; chgShow(pos.lat, pos.lon, b ? b.lat : NaN, b ? b.lon : NaN, fxRec(it.rid) ? it.rid : fxRec(it.newRid) ? it.newRid : ''); return; }
    if (v === 'sendagain') {
      const note = ((document.getElementById('fxAgainNote') || {}).value || '').trim().slice(0, 200), again = O.items.filter((x) => x.review === 'again');
      if (await fxSendList(name, again, { again: true, note, to: O.to && O.to.length ? O.to : undefined })) renderProjects();
      return;
    }
    if (v === 'drop') {
      const it = O.items.find((x) => x.k === k); if (!it) return;
      if (!(await ask(`Fix ${it.n || ''} not needed?`, `It no longer holds up Accept. ${fxWithWho(T)} may still see it on the fix list.`, [{ label: 'Cancel', value: false }, { label: 'Not needed', value: true, primary: true }]))) return;
      const T2 = tmTeam(name) || {}, O2 = T2.fixOut; if (!O2) return;
      setTeam(name, { ...T2, fixOut: { ...O2, items: O2.items.map((x) => (x.k === k ? { ...x, review: 'ok', dropped: true } : x)) } }); persist();
      LOG.info('fix.review', { v }); renderProjects(); return;
    }
    setTeam(name, { ...T, fixOut: { ...O, items: O.items.map((x) => (x.k === k ? { ...x, review: v === 'clear' ? '' : v, dropped: false } : x)) } }); persist();
    LOG.info('fix.review', { v }); renderProjects();
  }

  /* ---- the panel over the map (both roles) ---- */
  function fxShow() { $('fixPanel').hidden = false; document.body.classList.add('fixing'); fxRender(); fxDraw(); }
  function fxClose() { fx = null; $('fixPanel').hidden = true; document.body.classList.remove('fixing'); if (fxLayer) fxLayer.clearLayers(); }
  function fxFit() {
    const P = fxDraft(fx.name).map(fxPos).filter(Boolean);
    const h = $('fixPanel').hidden || deskOn() ? 0 : $('fixPanel').offsetHeight, rpf = !$('fixPanel').hidden && deskOn() ? $('fixPanel').offsetWidth : 0; // (beta 4.1: on a computer the list is a panel on the right)
    if (P.length > 1) map.fitBounds(L.latLngBounds(P.map((p) => [p.lat, p.lon])), { paddingTopLeft: [40, 90], paddingBottomRight: [40 + rpf, h + 30], maxZoom: 19 });
    else if (P.length === 1) fxPan(P[0].lat, P[0].lon);
  }
  function fxDraw() {
    if (!fxLayer) fxLayer = L.layerGroup().addTo(map);
    fxLayer.clearLayers();
    if (!fx || S.project !== fx.name || $('fixPanel').hidden) return;
    const M = [];
    if (fx.mode === 'co') {
      fxDraft(fx.name).forEach((it, i) => { const pos = fxPos(it); if (pos) M.push({ ...pos, label: String(i + 1), cls: it.kind === 'spot' ? 'spot' : '', tap: () => (it.kind === 'pole' && fxRec(it.rid) ? tmHooks.pinTap(it.rid) : fxEditItem(it.k)) }); });
      fx.sel.forEach((id) => { const p = fxRec(id); if (p) M.push({ lat: p.lat, lon: p.lon, label: '✓', cls: 'sel', tap: () => tmHooks.pinTap(id) }); });
      if (fx.edit && fx.edit.kind === 'spot' && !fx.edit.k) M.push({ lat: fx.edit.lat, lon: fx.edit.lon, label: '', cls: 'spot pend', tap: null });
      if (fx.edit && fx.edit.kind === 'pole' && !fx.edit.k) fx.edit.rids.forEach((id) => { const p = fxRec(id); if (p) M.push({ lat: p.lat, lon: p.lon, label: '', cls: 'sel pend', tap: null }); });
    } else {
      const Ls = fxList(fx.name); if (!Ls) return;
      Ls.items.forEach((it, i) => {
        const pos = fxPos(it); if (!pos) return;
        const cur = i === fx.cur && it.status === 'open';
        M.push({ ...pos, label: it.kind === 'found' ? '+' : it.status === 'fixed' ? '✓' : it.status === 'reply' ? '?' : String(it.n || i + 1), cls: [it.kind !== 'pole' ? 'spot' : '', it.status, cur ? 'cur' : ''].join(' '),
          tap: () => { fx.cur = i; fx.view = 'card'; fx.min = false; fx.reply = null; fxRender(); fxDraw(); } });
      });
    }
    M.forEach((m) => {
      const mk = L.marker([m.lat, m.lon], { keyboard: false, zIndexOffset: 1000, interactive: !!m.tap, icon: L.divIcon({ className: 'fxpin-wrap', html: `<span class="fxpin ${tmEsc(m.cls)}">${tmEsc(m.label)}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }) });
      if (m.tap) mk.on('click', m.tap);
      mk.addTo(fxLayer);
    });
  }
  /** A tap on a pole while the panel is open: the coordinator picks it (or ticks it); the field partner goes to its fix. */
  tmHooks.pinTap = (id) => {
    if (!fx || S.project !== fx.name || $('fixPanel').hidden) return false;
    if (fx.mode === 'co') {
      if (fx.view === 'edit' || fx.spot) return true;
      fx.sel = fx.sel.includes(id) ? fx.sel.filter((x) => x !== id) : fx.sel.concat([id]); fx.other = null; fxRender(); fxDraw(); return true;
    }
    const Ls = fxList(fx.name), i = Ls ? Ls.items.findIndex((x) => x.rid === id) : -1;
    if (i < 0 || (i === fx.cur && fx.view === 'card' && !fx.min)) return false; // another pole, or the one shown: it opens as usual
    fx.cur = i; fx.view = 'card'; fx.min = false; fx.reply = null; fxRender(); fxDraw(); return true;
  };
  map.on('click', (e) => {
    if (!fx || fx.mode !== 'co' || !fx.spot || S.project !== fx.name) return;
    fx.spot = false; fxAddSpot(e.latlng.lat, e.latlng.lng);
  });
  function fxAddSpot(lat, lon) {
    const name = fx.name; fxAddUndo(`Missing pole added at the spot (${fxDraft(name).length + 1})`, () => fxSetDraft(name, fxDraft(name).concat([{ k: fxKey(), kind: 'spot', rid: '', name: '', lat, lon, why: ['Missing pole'], note: '' }])));
  }
  tmHooks.poles = () => { if (fx && (S.project !== fx.name || !tmOn())) fxClose(); else if (fx) { fxRender(); fxDraw(); } }; // (beta 3.2: Team off closes it)
  const fxBtn = (k, label, cls, extra) => `<button class="btn${cls ? ` ${cls}` : ''}" type="button" data-fx="${k}"${extra || ''}>${label}</button>`;
  function fxRender() {
    if (!fx) return;
    const P = $('fixPanel'); P.classList.toggle('min', !!fx.min);
    $('fxMin').textContent = fx.min ? 'Show' : 'Hide'; $('fxMin').setAttribute('aria-expanded', String(!fx.min));
    const H = [];
    if (fx.mode === 'co') {
      const D = fxDraft(fx.name), Pt = fxPartners(fx.name), first = Pt.filter((p) => fx.to.includes(p.email)).map((p) => tmFirst(p.email, p.name)).join(' and ') || 'nobody';
      const sel = fx.sel.filter((id) => fxRec(id));
      $('fxTitle').textContent = `Fixes for ${first} · ${fx.name}`;
      $('fxSub').textContent = D.length ? `${nFix(D.length)} · kept on this ${DEV} until you send` : 'Tap the poles on the map, then tap what is wrong';
      if (fx.view === 'edit' && fx.edit) { // one fix of the list: change what is asked, or its note
        const e = fx.edit, W = e.kind === 'spot' ? FX_SPOT : FX_POLE;
        H.push(`<b class="fx-title">${tmEsc(e.kind === 'spot' ? 'A spot on the map' : `Pole ${recName(fxRec(e.rids[0])) || '(no ID)'}`)}</b><span class="hint" style="margin:0">${e.kind === 'spot' ? 'What should they do here?' : 'Tap what’s wrong (one or more).'}</span>`);
        H.push(`<div class="fx-tiles four" role="group" aria-label="What needs fixing">${W.map((w) => `<button class="fx-tile" type="button" data-fx="why" data-w="${tmEsc(w)}" aria-pressed="${e.why.includes(w)}">${fxSvg(w)}<span>${tmEsc(FX_TILE[w] || w)}</span></button>`).join('')}</div>`);
        H.push(`<label class="field">Note (optional)<input type="text" id="fxItemNote" maxlength="200" value="${tmEsc(e.note)}" placeholder="For example: the photo is too dark"></label>`);
        H.push(`<div class="row">${fxBtn('remove', 'Remove', 'danger')}${fxBtn('cancel', 'Cancel')}${fxBtn('save', 'Save', 'primary grow', e.why.length || e.note.trim() ? '' : ' disabled')}</div>`);
      } else {
        if (fx.spot) H.push(`<div class="fx-tip">Tap the map where the pole is missing</div>`);
        const G = fx.spot ? [] : fxChecks(fx.name);
        if (G.length) H.push(`<div class="fx-found"><span class="lbl">THE APP FOUND · TAP TO ADD</span><div class="fx-chips">${G.map((g, i) => `<button class="chip small fx-sugchip" type="button" data-fx="chk" data-i="${i}" title="${tmEsc(`${g.label}: ${fxNames(g.ids)} → ${FX_SAY[g.why] || g.why}`)}">+ ${g.ids.length} ${tmEsc(g.short)}</button>`).join('')}</div></div>`);
        if (fx.other && sel.length) {
          H.push(`<b class="fx-title">${tmEsc(`Other · ${fxNames(sel)}`)}</b><label class="field">What is wrong? (a few words)<input type="text" id="fxOtherNote" maxlength="200" value="${tmEsc(fx.other.note)}" placeholder="For example: not a pole, a lamp post"></label>`);
          H.push(`<div class="row">${fxBtn('othercancel', 'Cancel')}${fxBtn('otheradd', sel.length > 1 ? `Add to all ${sel.length}` : 'Add', 'primary grow', fx.other.note.trim() ? '' : ' disabled')}</div>`);
        } else {
          H.push(`<div class="fx-selh"><b class="fx-title">${tmEsc(sel.length ? `${sel.length === 1 ? '1 pole' : `${sel.length} poles`} ticked: ${fxNames(sel)}` : 'Tap poles on the map to tick them')}</b>${sel.length ? fxBtn('selclear', 'Clear', 'sm') : ''}</div>`);
          H.push(`<div class="fx-tiles four" role="group" aria-label="What is wrong">${FX_POLE.map((w) => `<button class="fx-tile" type="button" data-fx="add" data-w="${tmEsc(w)}"${sel.length ? '' : ' aria-disabled="true"'}>${fxSvg(w)}<span>${tmEsc(FX_TILE[w] || w)}</span></button>`).join('')}`
            + `<button class="fx-tile spot" type="button" data-fx="spot" aria-pressed="${!!fx.spot}">${fxSvg('Missing pole')}<span>${fx.spot ? 'Cancel' : 'Spot, no pole'}</span></button></div>`);
        }
        if (fx.undo) H.push(`<div class="fx-donecard"><span>${tmEsc(`✓ ${fx.undo.said}`)}</span>${fxBtn('undo', 'Undo', 'sm')}</div>`);
        if (D.length) {
          if (Pt.length > 1 || Pt.some((p) => !p.has)) H.push(`<div class="fx-to"><span class="lbl">TO</span>${Pt.map((p) => `<button class="chip" type="button" data-fx="to" data-e="${tmEsc(p.email)}" aria-pressed="${fx.to.includes(p.email)}">${tmEsc(p.name)}${p.has ? '' : ' (no project yet)'}</button>`).join('')}</div>`);
          H.push(fxBtn('send', `Send ${nFix(D.length)} to ${tmEsc(first)}`, 'primary fx-big', fx.to.length ? '' : ' disabled'));
          H.push(`<div class="fx-list">${D.map((it, i) => `<div class="fx-lrow"><button class="fx-lbtn" type="button" data-fx="item" data-k="${tmEsc(it.k)}" title="Change it"><span class="fx-num${it.kind === 'spot' ? ' spot' : ''}">${i + 1}</span><span class="fx-txt"><b>${tmEsc(fxNameOf(it))}</b><small>${tmEsc(fxWhySay(it.why) || 'See the note')}${it.note ? ` · “${tmEsc(it.note)}”` : ''}</small></span></button><button class="iconbtn fx-x" type="button" data-fx="del" data-k="${tmEsc(it.k)}" aria-label="Remove fix ${i + 1}">×</button></div>`).join('')}</div>`);
          H.push(`<label class="field">Note for everyone (optional)<input type="text" id="fxNote" maxlength="300" value="${tmEsc(fx.note)}" placeholder="For example: please do these by Friday"></label>`);
        } else if (!fx.spot) H.push('<p class="hint" style="margin:0">Each fix gets its own number on their map. They get the list when they Sync.</p>');
      }
    } else {
      const Ls = fxList(fx.name);
      if (!Ls) { fxClose(); return; }
      const I = Ls.items, open = I.filter((x) => x.status === 'open').length, unsent = I.filter((x) => x.status !== 'open' && !x.sent).length, sent = I.filter((x) => x.sent).length;
      const asked = I.filter((x) => x.kind !== 'found').length, who = tmFirst(Ls.from, Ls.fromName);
      $('fxTitle').textContent = `Fixes from ${Ls.fromName || who}`;
      $('fxSub').textContent = `${I.length - open} of ${I.length} done${sent ? ` · ${sent} sent` : ''}`;
      H.push(`<div class="fx-bar" aria-hidden="true"><i style="width:${I.length ? Math.round(((I.length - open) / I.length) * 100) : 0}%"></i></div>`);
      const it = I[fx.cur];
      if (fx.view === 'found') {
        const F = fx.found || { why: [], note: '' };
        H.push(`<b class="fx-title">Found something else?</b><span class="hint" style="margin:0">Tell ${tmEsc(who)} about a problem not on the list. It is marked ${it && it.kind === 'pole' ? `near ${tmEsc(fxNameOf(it).replace(/^Pole /, ''))}` : 'where you are'}.</span>`);
        H.push(`<div class="fx-tiles">${FX_FOUND.map((w) => `<button class="fx-tile" type="button" data-fx="foundwhy" data-w="${tmEsc(w)}" aria-pressed="${F.why.includes(w)}"><span>${tmEsc(w)}</span><span class="fx-ok" aria-hidden="true">${F.why.includes(w) ? '✓' : ''}</span></button>`).join('')}</div>`);
        H.push(`<label class="field">A short note (optional)<input type="text" id="fxFoundNote" maxlength="200" value="${tmEsc(F.note)}" placeholder="For example: leaning toward the road"></label>`);
        H.push(`<div class="row">${fxBtn('foundcancel', 'Cancel')}${fxBtn('foundsave', `Add it for ${tmEsc(who)}`, 'primary grow', F.why.length || F.note.trim() ? '' : ' disabled')}</div>`);
      } else if (fx.view === 'list') {
        H.push(`<b>All fixes from ${tmEsc(who)}</b>`);
        I.forEach((x, i) => { const st = x.sent ? 'Sent' : x.status === 'fixed' ? (x.kind === 'found' ? 'Found' : 'Done') : x.status === 'reply' ? 'Can’t do' : x.status === 'found' ? 'Found' : x.round > 1 ? 'Again' : 'To do';
          H.push(`<button class="fx-row" type="button" data-fx="card" data-i="${i}"><span class="fx-num ${tmEsc(x.status)}${x.kind !== 'pole' ? ' spot' : ''}">${x.kind === 'found' ? '+' : x.status === 'fixed' ? '✓' : x.status === 'reply' ? '?' : +x.n || i + 1}</span><span class="fx-txt"><b>${tmEsc(fxNameOf(x))}</b><small>${tmEsc(fxWhySay(x.why) || 'See the note')}</small></span><span class="fx-st">${st}</span></button>`); });
        H.push(fxBtn('back', 'Back to the fix'));
      } else if (!open) {
        if (unsent) H.push(`<div class="fx-okcard"><b>✓ All ${I.length} done</b><span>${tmEsc(`They go to ${who} when you send the project (the whole project, with the poles you changed).`)}</span></div>${fxBtn('send', `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>Send to ${tmEsc(who)}`, 'primary fx-big fx-sync')}`);
        else H.push(`<div class="fx-sentcard"><b>Sent to ${tmEsc(who)}</b><span>${tmEsc(who)} sees each change and checks it. If one is not right yet, it comes back here as a new round.</span></div>`);
        H.push(`<div class="row">${fxBtn('list', 'See all fixes', 'grow')}${fxBtn('found', '+ Found something else', 'grow')}</div>`);
      } else if (it) {
        const pos = fxPos(it), dist = pos && fix ? Math.round(haversine(fix, pos)) : null;
        H.push(`<div class="fx-cardh"><span class="fx-pill">${it.kind === 'found' ? 'Found' : `${it.n || fx.cur + 1} of ${asked}`}</span><b class="fx-title fx-grow">${tmEsc(fxNameOf(it))}</b>${dist != null ? `<span class="hint" style="margin:0">${dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.max(5, Math.round(dist / 5) * 5)} m`} away</span>` : ''}</div>`);
        if (it.againMsg && it.status === 'open') H.push(`<p class="fx-again">${tmEsc(it.againMsg)}</p>`);
        if (it.note) H.push(`<p class="fx-note">${tmEsc(who)}: “${tmEsc(it.note)}”</p>`);
        if (it.status === 'open' && fx.cant) { // Can't do: a reason to tap, words optional (needed for Other)
          const C = fx.cant;
          H.push(`<b>Why? Tap one</b><div class="fx-chips">${FX_CANT.map((r) => `<button class="chip" type="button" data-fx="cantwhy" data-r="${tmEsc(r)}" aria-pressed="${C.r === r}">${tmEsc(r)}</button>`).join('')}</div>`);
          H.push(`<input type="text" id="fxCantWords" maxlength="200" value="${tmEsc(C.words)}" placeholder="${tmEsc(C.r === 'Other' ? `What is wrong? (for ${who})` : `A few words for ${who} (optional)`)}" aria-label="A few words">`);
          H.push(`<div class="row">${fxBtn('cantback', 'Back', 'grow')}${fxBtn('cantsave', 'Save, next fix', 'primary grow', fxCantOk(C) ? '' : ' disabled')}</div>`);
        } else if (it.status === 'open') {
          const p = fxRec(it.rid), gone = it.kind === 'pole' && !p && !it.base;
          if (gone) H.push(`<p class="fx-again">${tmEsc(`This pole is not on your ${DEV}. Tell ${who} with Can’t do (Pole not there).`)}</p>`);
          fxWhys(it).forEach((w) => {
            const ok = fxProof(w, it, fx.name), d = FX_DO[w] || FX_DO.Other, act = it.kind !== 'pole' && d[2] === 'open' ? 'goto' : d[2];
            const btn = gone || (w === 'Delete it' && ok) ? '' : fxBtn(act, act === 'goto' && it.kind !== 'pole' && w === 'Other' ? 'Show on the map' : ok && act === 'photo' ? 'Take it again' : d[1], ok ? 'sm' : 'sm primary', ` data-w="${tmEsc(w)}"`);
            H.push(`<div class="fx-item${ok ? ' ok' : ok === null ? ' word' : ''}"><div class="fx-ih"><span class="fx-ic" aria-hidden="true">${ok ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4 12 14.01l-3-3"/></svg>' : fxSvg(w)}</span><b>${tmEsc(d[0])}</b>${ok ? `<span class="fx-st">✓ ${tmEsc(fxDoneSay(w, it, fx.name))}</span>` : ''}${ok ? '' : btn}</div>${ok && btn && act === 'photo' ? `<div class="row">${btn}</div>` : ''}</div>`);
          });
          if (fx.ask && fx.ask.k === it.k) { const still = fx.ask.w.filter((w) => fxProof(w, it, fx.name) === false); fx.ask = still.length ? { ...fx.ask, w: still } : null; } // (done since: the question goes)
          if (fx.ask && fx.ask.k === it.k) { // Done, and the app does not see it: asked once
            const w = fx.ask.w[0], d = FX_DO[w] || FX_DO.Other;
            H.push(`<div class="fx-ask"><b>${tmEsc(d[3] || 'The app does not see it yet.')}</b><span>${tmEsc(`${d[0]}, or tell ${who} it is right.`)}</span><div class="row">${fxBtn('asknow', 'Do it now', 'grow', ` data-w="${tmEsc(w)}"`)}${fxBtn('askok', 'Done anyway', 'primary grow')}</div></div>`);
          } else H.push(`<div class="row">${fxBtn('done', '✓ Done', 'primary grow fx-big fx-done')}${fxBtn('cant', 'Can’t do', 'grow fx-big')}</div>`);
        } else {
          const t = it.sent ? '✓ Sent' : it.kind === 'found' ? `You told ${who} about this` : it.status === 'fixed' ? ((it.unseen || []).length ? '✓ Done (the app saw no change)' : '✓ Done') : `Can’t do: “${it.reply}”`;
          H.push(`<div class="fx-donecard ${tmEsc(it.status)}"><span>${tmEsc(t)}</span>${it.sent || it.kind === 'found' ? '' : fxBtn('undo', 'Change', 'sm')}</div>`);
        }
        H.push(`<div class="row fx-nav">${fxBtn('prev', '‹', 'sm', ' aria-label="Previous fix"')}${fxBtn('list', `All ${nFix(I.length)}`, 'sm grow')}${fxBtn('next', '›', 'sm', ' aria-label="Next fix"')}</div>`);
        H.push(`<p class="hint fx-synchint">${tmEsc(`Your answers go to ${who} when you send the project with Send to coordinator: Sync does not send them.`)}</p>`);
        H.push(`<button class="fx-link" type="button" data-fx="found">+ Found something else here</button>`);
      }
    }
    $('fxBody').innerHTML = H.join('');
  }
  const fxCantOk = (C) => !!C && !!C.r && (C.r !== 'Other' || !!C.words.trim());
  /** The field partner's button for one asked item: open the pole, take its photo, capture the missing pole, or show the place. */
  function fxDoIt(act, it, name) {
    if (act === 'goto') { fxGoCur(); return; }
    if (act === 'capture') { fx.min = true; fxRender(); fxGoCur(); guard(() => openCamera('new'), 'Camera not opened'); return; }
    if (!it || !fxRec(it.rid)) { toast(`This pole is not on your ${DEV}.`); return; }
    fx.min = true; fxRender();
    if (act === 'photo') guard(async () => { await openEditorFor(it.rid); if (ed && ed.id === it.rid) openCamera('replace'); }, 'Not opened');
    else guard(() => openEditorFor(it.rid), 'Not opened');
  }
  $('fixPanel').addEventListener('input', (ev) => {
    const t = ev.target; if (!fx) return;
    if (t.id === 'fxNote') fx.note = t.value;
    else if (t.id === 'fxItemNote' && fx.edit) { fx.edit.note = t.value; const b = $('fxBody').querySelector('[data-fx="save"]'); if (b) b.disabled = !(fx.edit.why.length || t.value.trim()); }
    else if (t.id === 'fxOtherNote' && fx.other) { fx.other.note = t.value; const b = $('fxBody').querySelector('[data-fx="otheradd"]'); if (b) b.disabled = !t.value.trim(); }
    else if (t.id === 'fxCantWords' && fx.cant) { fx.cant.words = t.value; const b = $('fxBody').querySelector('[data-fx="cantsave"]'); if (b) b.disabled = !fxCantOk(fx.cant); }
    else if (t.id === 'fxFoundNote' && fx.found) { fx.found.note = t.value; const b = $('fxBody').querySelector('[data-fx="foundsave"]'); if (b) b.disabled = !(fx.found.why.length || t.value.trim()); }
  });
  $('fxMin').addEventListener('click', () => { if (!fx) return; fx.min = !fx.min; fxRender(); });
  $('fxClose').addEventListener('click', () => { const was = fx; fxClose(); if (was && was.mode === 'co' && fxDraft(was.name).length) toast(`The fix list is kept on this ${DEV}: Fixes (the wrench) on the project.`, 4500); });
  $('fixPanel').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-fx]'); if (!b || !fx || b.disabled) return;
    const k = b.dataset.fx, name = fx.name;
    if (fx.mode === 'co') {
      const sel = fx.sel.filter((id) => fxRec(id));
      if (k === 'add') {
        const w = b.dataset.w;
        if (!sel.length) { toast('Tap the poles on the map first, then what is wrong.', 3500); return; }
        if (w === 'Other') { fx.other = { note: '' }; fxRender(); const i = $('fxOtherNote'); if (i) i.focus(); return; }
        fxAddUndo(`${FX_SAY[w] || w}: ${fxNames(sel)}`, () => fxAddPoles(name, sel, [w], ''));
      }
      else if (k === 'otheradd' && fx.other && fx.other.note.trim() && sel.length) { const note = fx.other.note.trim().slice(0, 200); fxAddUndo(`Other: ${fxNames(sel)}`, () => fxAddPoles(name, sel, ['Other'], note)); }
      else if (k === 'othercancel') { fx.other = null; fxRender(); }
      else if (k === 'spot') { fx.spot = !fx.spot; fx.other = null; fx.sel = []; fxRender(); fxDraw(); }
      else if (k === 'selclear') { fx.sel = []; fx.other = null; fxRender(); fxDraw(); }
      else if (k === 'chk') { const g = fxChecks(name)[+b.dataset.i]; if (g) fxAddUndo(`${FX_SAY[g.why] || g.why}: ${pl2(g.ids.length, 'pole')} ${g.short}`, () => fxAddPoles(name, g.ids, [g.why], g.note)); }
      else if (k === 'undo' && fx.undo) { fxSetDraft(name, fx.undo.items); fx.undo = null; LOG.info('fix.undo', {}); fxRender(); fxDraw(); }
      else if (k === 'del') { const D = fxDraft(name), i = D.findIndex((x) => x.k === b.dataset.k); if (i >= 0) fxAddUndo(`Fix ${i + 1} removed (${fxNameOf(D[i])})`, () => fxSetDraft(name, D.filter((x) => x.k !== b.dataset.k))); }
      else if (k === 'why' && fx.edit) { const w = b.dataset.w; fx.edit.why = fx.edit.why.includes(w) ? fx.edit.why.filter((x) => x !== w) : fx.edit.why.concat([w]); fxRender(); }
      else if (k === 'save') fxSaveEdit();
      else if (k === 'cancel') { fx.edit = null; fx.view = 'list'; fxRender(); fxDraw(); }
      else if (k === 'remove' && fx.edit) { const D = fxDraft(name), i = D.findIndex((x) => x.k === fx.edit.k); fx.edit = null; fx.view = 'list'; if (i >= 0) fxAddUndo(`Fix ${i + 1} removed (${fxNameOf(D[i])})`, () => fxSetDraft(name, D.filter((x, j) => j !== i))); else { fxRender(); fxDraw(); } }
      else if (k === 'item') fxEditItem(b.dataset.k);
      else if (k === 'to') { const e = b.dataset.e; fx.to = fx.to.includes(e) ? fx.to.filter((x) => x !== e) : fx.to.concat([e]); fxRender(); }
      else if (k === 'send') guard(async () => { if (await fxSendList(name, fxDraft(name), { note: fx.note, to: fx.to })) { fxClose(); renderProjects(); } }, 'Fixes not sent');
      return;
    }
    const Ls = fxList(name); if (!Ls) return;
    const it = Ls.items[fx.cur];
    if (k === 'prev' || k === 'next') { const n = Ls.items.length; fx.cur = (fx.cur + (k === 'next' ? 1 : -1) + n) % n; fx.reply = null; fx.cant = null; fx.ask = null; fx.view = 'card'; fxRender(); fxDraw(); fxGoCur(); }
    else if (k === 'list') { fx.view = 'list'; fxRender(); }
    else if (k === 'back') { fx.view = 'card'; fxRender(); }
    else if (k === 'card') { fx.cur = +b.dataset.i; fx.view = 'card'; fx.reply = null; fx.cant = null; fx.ask = null; fxRender(); fxDraw(); fxGoCur(); }
    else if (['goto', 'open', 'photo', 'capture'].includes(k)) fxDoIt(k, it, name);
    else if (k === 'done' && it && it.status === 'open') { // Done is always on: when the app does not see an item yet, it asks once
      const W = fxWhys(it).filter((w) => fxProof(w, it, name) === false);
      if (W.length) { fx.ask = { k: it.k, w: W }; LOG.info('fix.ask', { w: W.join('+') }); fxRender(); } else fxMark('fixed');
    }
    else if (k === 'asknow' && it) { const w = b.dataset.w, d = FX_DO[w] || FX_DO.Other; fx.ask = null; fxRender(); fxDoIt(it.kind !== 'pole' && d[2] === 'open' ? 'goto' : d[2], it, name); }
    else if (k === 'askok' && it && fx.ask) fxMark('fixed', '', { unseen: fx.ask.w.slice() });
    else if (k === 'cant') { fx.cant = { r: '', words: '' }; fx.ask = null; fxRender(); }
    else if (k === 'cantwhy' && fx.cant) { fx.cant.r = b.dataset.r; fxRender(); if (fx.cant.r === 'Other') { const i = $('fxCantWords'); if (i) i.focus(); } }
    else if (k === 'cantback') { fx.cant = null; fxRender(); }
    else if (k === 'cantsave' && fx.cant && fxCantOk(fx.cant)) { const C = fx.cant, w = C.words.trim().slice(0, 180); fxMark('reply', C.r === 'Other' ? w : w ? `${C.r}: ${w}` : C.r, { cant: C.r }); }
    else if (k === 'undo' && it && !it.sent) { fxSetList(name, { ...Ls, items: Ls.items.map((x, i) => (i === fx.cur ? { ...x, status: 'open', reply: '', unseen: [], cant: '' } : x)) }); fxRender(); fxDraw(); }
    else if (k === 'found') { fx.found = { why: [], note: '' }; fx.view = 'found'; fxRender(); }
    else if (k === 'foundwhy' && fx.found) { const w = b.dataset.w; fx.found.why = fx.found.why.includes(w) ? fx.found.why.filter((x) => x !== w) : fx.found.why.concat([w]); fxRender(); }
    else if (k === 'foundcancel') { fx.found = null; fx.view = 'card'; fxRender(); }
    else if (k === 'foundsave' && fx.found) {
      const near = it && it.kind === 'pole' ? fxPos(it) : fix ? { lat: fix.lat, lon: fix.lon } : it ? fxPos(it) : null;
      const F = { k: fxKey(), n: 0, kind: 'found', rid: it && it.kind === 'pole' ? it.rid : '', name: it ? (fxRec(it.rid) && recName(fxRec(it.rid))) || it.name || '' : '', lat: near ? near.lat + 0.00004 : NaN, lon: near ? near.lon + 0.00004 : NaN,
        why: FX_FOUND.filter((w) => fx.found.why.includes(w)), note: '', reply: fx.found.note.trim().slice(0, 200), status: 'found', sent: false, round: Ls.round || 1, at: new Date().toISOString() };
      fxSetList(name, { ...Ls, items: Ls.items.concat([F]) }); fx.found = null; fx.view = 'card'; LOG.info('fix.found', { why: F.why.join('+') }); fxRender(); fxDraw();
    }
    else if (k === 'send') { fx.min = true; fxRender(); openMbxSend(name, 'fp'); } // (beta 7.57, no merge) the answers go with the whole project: Sync sends nothing by itself (beta 3.4 to 7.56: Sync did)
  });
  /* for the tests (synthetic records only) */
  const fxTestHooks = {
    state: () => (fx ? { mode: fx.mode, name: fx.name, view: fx.view, sel: fx.sel ? fx.sel.slice() : [], cur: fx.cur, min: !!fx.min, shown: !$('fixPanel').hidden, spot: !!fx.spot, undo: fx.undo ? fx.undo.said : '', ask: fx.ask ? fx.ask.w.slice() : null, cant: fx.cant ? { ...fx.cant } : null } : null),
    tap: (poleId) => { const p = projPoints().find((x) => x.poleId === poleId); return p ? tmHooks.pinTap(p.id) : false; },
    spot: (lat, lon) => { if (!fx) return; fx.spot = false; fxAddSpot(lat, lon); }, // (beta 3.4: a missing pole at once, with Undo)
    draft: (n) => JSON.parse(JSON.stringify(fxDraft(n || S.project))), list: (n) => JSON.parse(JSON.stringify(fxList(n || S.project))),
    out: (n) => JSON.parse(JSON.stringify((tmTeam(n || S.project) || {}).fixOut || null)), chg: (n) => JSON.parse(JSON.stringify(pmeta(n || S.project).chg || null)),
    checks: (n) => fxChecks(n || S.project).map((g) => ({ why: g.why, label: g.label, n: g.ids.length })), pins: () => (fxLayer ? fxLayer.getLayers().length : 0),
    locked: (poleId, what) => { const p = poleId ? projPoints().find((x) => x.poleId === poleId) : null; return tmHooks.locked ? tmHooks.locked(p ? p.id : null, what) : ''; }, // (beta 3.4)
    icons: (n) => fxIconsOf(n || S.project).map((x) => ({ kind: x.kind, n: x.n, ok: !!x.ok, ready: !!x.ready })),
    setRec: async (name, poleId, patch) => {
      const p = points.find((x) => x.project === name && x.poleId === poleId); if (!p) return false;
      const r = { ...p, ...patch, boq: { ...(p.boq || {}), ...((patch && patch.boq) || {}) }, updated: new Date().toISOString() };
      await dbPut('points', r); points[points.indexOf(p)] = r; renderPoles(); return true;
    },
  };
  /* for the tests (synthetic records only) */
  const mbxTestHooks = { fake: (it, b64) => { mbxFake = mbxFake || new Map(); mbxFake.set(it.tid, Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))); mbxIn = [...(mbxIn || []).filter((x) => x.tid !== it.tid), it]; }, open: (tid) => mbxOpenItem(tid, false), autoOpen: (tid) => mbxOpenItem(tid, true), autoOk: (tid) => mbxAutoOk((mbxIn || []).find((x) => x.tid === tid)), /* ((beta 7.57, no merge) tests/regression: an item opened with no mailbox behind it) */
    why: (code) => mbxWhy(code), /* beta 3.3 (QA-10) */ download: async (tid) => { await mbxRefresh(); const it = (mbxIn || []).find((x) => x.tid === tid); if (!it) return { ok: false, why: 'not listed' }; const t0 = Date.now(); let par = 4; try { const d = await mbxDownload(it, (f, g, t, X) => { if (X) par = Math.min(par, X.par); }); return { ok: true, size: d.length, ms: Date.now() - t0, par }; } catch (e) { return { ok: false, why: e.message || String(e), code: e.code || '' }; } },
    refresh: () => mbxRefresh(), inbox: () => JSON.parse(JSON.stringify(mbxIn)), out: () => JSON.parse(JSON.stringify(S.mbxOut || [])), team: (n) => JSON.parse(JSON.stringify(tmTeam(n || S.project))), noDirect: (v) => { mbxNoDirect = !!v; }, noAuto: (v) => { mbxNoAuto = !!v; }, autoBig: (n) => { MBX_AUTO_BIG = n > 0 ? n : 20 * 1048576; }, autoIn: () => mbxAutoIn(), autoSend: () => mbxAutoSend(), startCheck: () => mbxStartCheck(),
    /* beta 3.3 (QA-06): spans and cables by pole ID; the route with who made what; the same pole twice */
    link: (name, pairs, cab) => { if (S.project !== name) S.project = name; const by = (pid) => (points.find((p) => p.project === name && p.poleId === pid) || {}).id, L = links(), have = new Set(L.map((q) => spanKey(q[0], q[1])));
      const add = pairs.map(([a, b]) => [by(a), by(b)]).filter(([a, b]) => a && b && !have.has(spanKey(a, b))); setLinks(L.concat(add.map(([a, b]) => linkWith(a, b, cab || 'L12')))); return add.length; },
    unlink: (name, a, b) => { if (S.project !== name) S.project = name; const by = (pid) => (points.find((p) => p.project === name && p.poleId === pid) || {}).id, k = spanKey(by(a), by(b)), L = links(); setLinks(L.filter((q) => spanKey(q[0], q[1]) !== k)); return L.length - links().length; },
    cable: (name, ids, cab) => { if (S.project !== name) S.project = name; const by = (pid) => (points.find((p) => p.project === name && p.poleId === pid) || {}).id, F = fibers(), n = Math.max(0, ...F.map((f) => f.n)) + 1;
      setRoute(null, F.concat([{ n, cab: cab || 'L12', side: 'auto', ex: false, path: ids.map(by), fromSt: '', toSt: '' }])); return n; },
    route: (name) => { const m = pmeta(name), pid = (id) => (points.find((p) => p.id === id) || {}).poleId || id;
      return { links: (m.links || []).map((q) => [pid(q[0]), pid(q[1]), q[2] || '', ((m.lsrc || {})[spanKey(q[0], q[1])] || {}).o || '']).sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1])),
        fibers: fibers(name).map((f) => ({ n: f.n, cab: f.cab, o: f.o || '', fid: f.fid, path: f.path.map(pid) })).sort((a, b) => a.n - b.n), linksAt: m.linksAt || '' }; },
    seed: async (name, n, o) => {
      const prj = name || S.project, made = [], px = (o && o.px) || 48;
      for (let i = 0; i < n; i++) {
        const cv = document.createElement('canvas'); cv.width = px; cv.height = px; const cx = cv.getContext('2d');
        if (o && o.noise) { const im = cx.createImageData(px, px); for (let a = 0; a < im.data.length; a += 65536) crypto.getRandomValues(im.data.subarray(a, Math.min(im.data.length, a + 65536))); for (let a = 3; a < im.data.length; a += 4) im.data[a] = 255; cx.putImageData(im, 0, 0); }
        else { cx.fillStyle = `hsl(${(i * 47) % 360},70%,50%)`; cx.fillRect(0, 0, px, px); }
        const clean = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.95)), t = new Date().toISOString(), id = uid();
        const rec = { id, project: prj, created: t, takenAt: t, source: 'camera', poleId: `${(o && o.prefix) || 'CC-'}${1001 + i + ((o && o.from) || 0)}`, poleType: '', lat: 7.07 + (i + ((o && o.from) || 0)) * 0.0004, lon: 125.6 + (i + ((o && o.from) || 0)) * 0.0004, updated: t, by: byLine(), element: 'Pole', status: svDefaultStatus('Pole'), details: [], remarks: '', marks: [], boxes: 0 };
        await saveRecord(rec, [{ id, clean, thumb: clean }]); points.push(rec); made.push(rec.poleId);
      }
      renderPoles(); return made;
    },
    edit: async (name, poleId, to) => { const p = points.find((x) => x.project === name && x.poleId === poleId); if (!p) return false; const r = { ...p, poleId: to, updated: new Date().toISOString() }; await dbPut('points', r); points[points.indexOf(p)] = r; renderPoles(); return true; },
    del: async (name, poleId) => { const p = points.find((x) => x.project === name && x.poleId === poleId); if (!p) return false; await dbDel('points', p.id); points = points.filter((x) => x !== p); S.meta[name] = { ...pmeta(name), gone: { ...(pmeta(name).gone || {}), [p.id]: new Date().toISOString() } }; persist(); renderPoles(); return true; },
    photo: async (id) => { const ph = await dbGet('photos', id).catch(() => null); return ph && ph.clean ? ph.clean.size : 0; },
    recs: (name) => points.filter((p) => p.project === (name || S.project)).map((p) => ({ id: p.id, poleId: p.poleId, updated: p.updated, by: p.by || '', photos: photosOf(p).map((x) => ({ pid: x.pid })) })), // (beta 3.3: + by, photos)
    refs: () => JSON.parse(JSON.stringify(S.refs || {})), job: () => (mbxJob ? { ...mbxJob } : null), siteRows: (n) => siteInfoRows(n || S.project), fx: fxTestHooks };
  $('brandVer').textContent = `v${APP_VER}`; // the version beside the name (v2.15)
  /* The beta app says so beside its version (v2.43), on a phone too (beta 8.0: in the one button at the top left; 7.80 had a tag of its own there). */
  const betaTag = (on) => { let e = $('betaTag'); if (on && !e) { e = document.createElement('span'); e.id = 'betaTag'; e.className = 'betatag'; e.textContent = `BETA ${APP_BETA}`; if (TEST) { const t = document.createElement('i'); t.textContent = 'TEST DATA'; e.classList.add('test'); e.append(t); } $('brandVer').after(e); } if (e) e.hidden = !on; }; betaTag(BETA);
  /** (beta 7.85, settings 1.3) To the test data, and back: what is open is kept first, then the app starts again with the other store. Only from a tap. */
  async function testSwitch() {
    if (!BETA) return; if (reloadBlocked()) { toast('Close the photo or the record first', 4000); return; }
    const ok = await ask(TEST ? 'Back to the beta\u2019s own data?' : 'Test with separate data?', TEST ? `The app starts again with the beta\u2019s own projects and company list. The test data stays on this ${DEV}.`
      : `The app starts again empty, for testing. The beta\u2019s own projects, user and company list stay as they are on this ${DEV}. \u201cTEST DATA\u201d stands beside BETA all the time.`, [{ label: 'Cancel', value: false }, { label: TEST ? 'Go back' : 'Test', value: true, primary: true }]); if (!ok) return;
    LOG.info('beta.test', { on: !TEST }); await WIN.on.finish(); LOG.flush(); try { if (TEST) localStorage.removeItem(TEST_KEY); else localStorage.setItem(TEST_KEY, '1'); } catch (e) { throw new Error(`this ${DEV} keeps no settings`); }
    try { window.name = ''; history.replaceState(null, '', location.pathname); } catch (e) { /* as it is */ } location.reload();
  }
  if (BETA) { // v2.43: G-eSAA Beta says so everywhere a tester looks
    document.title = 'G-eSAA Beta'; document.documentElement.classList.add('beta'); if (TEST) document.documentElement.classList.add('testdata'); // ((beta 7.85) TEST DATA before every page's title too)
    /* The beta reads the same spreadsheet through its own web-app address (a second deployment that runs the newer sheet
       script), so testers see the real sites, keys and credits while the users' address stays on the older script. */
    $('betaBox').hidden = false;
    for (const id of ['betaTest', 'pfTest']) $(id).addEventListener('click', () => guard(testSwitch, 'Not switched')); $('pfTestBox').hidden = false;
    { const t = TEST ? 'Back to the beta\u2019s own data' : 'Test with separate data', h = TEST ? `This is test data: its projects, its user and its company list are apart from the beta\u2019s own, which waits unchanged on this ${DEV}. It stays here for the next test.`
      : 'An empty G-eSAA Beta for trying things with a test sheet: its projects, its user and its company list are kept apart. What the beta has now is not touched, and is back when you go back.'; for (const id of ['betaTest', 'pfTest']) $(id).textContent = t; for (const id of ['betaTestSay', 'pfTestSay']) $(id).textContent = h; }
    const betaShow = () => {
      const now = sheetUrl(), d = depOf(now), src = S.team && S.team.src;
      $('betaSheetNow').textContent = !now ? 'No online sheet yet: join your team first (invite QR or link).' : `Now reading: …/s/${d ? `${d.slice(0, 8)}…${d.slice(-6)}` : '?'}/exec${src && src.url0 ? ' (the beta address)' : ''}`;
      $('betaSheetBack').hidden = !(src && src.url0);
    };
    betaShow(); $('settingsBtn').addEventListener('click', betaShow);
    $('betaSheetUse').addEventListener('click', () => guard(async () => {
      const url = /** @type {HTMLInputElement} */ ($('betaSheet')).value.trim();
      if (!depOf(url)) { toast('Paste the beta web app address: it starts with https://script.google.com/macros/s/ and ends with /exec.', 5000); return; }
      const src = S.team && S.team.src;
      if (!src || !src.url) { toast('Join your team first (invite QR or link), then set the beta address.', 5000); return; }
      busy('Checking the beta address…');
      let j = null; try { j = await cloudRequest({ url }, null, { probe: true }); } finally { busy(false); }
      if (!j || !j.ok) throw new Error('That address did not answer as an online sheet');
      if (!src.url0) src.url0 = src.url;
      src.url = url; S.cloud = null; persist(); betaShow(); LOG.info('beta.sheet', { set: true });
      toast('This beta now reads the online sheet through the beta address.');
      cloudSync(true).catch(() => {});
    }, 'Beta address not set'));
    $('betaSheetBack').addEventListener('click', () => {
      const src = S.team && S.team.src; if (!src || !src.url0) return;
      src.url = src.url0; delete src.url0; S.cloud = null; persist(); betaShow(); LOG.info('beta.sheet', { set: false });
      toast("Back to the users' address."); cloudSync(true).catch(() => {});
    });
  }
  /* v2.29: tap G-eSAA (top left) to reload the app and check for a new version. Asked first, and not while a photo, a
     record or the marking screen is open, so a stray tap during capture or editing does nothing. */
  const verNum = (v) => String(v || '').split('.').map((x) => parseInt(x, 10) || 0);
  const verNewer = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  /* (beta 8.0, the owner, 31 Dec 2026: "can you bring back the version and new version capture on the upper left button?") A newer version is marked on the app's name at the top left (New version; a phone: NEW), and one tap there gets it: on the website it is the
     copy that waits (sw.js), in the APK the number on the website. newV: null, or { label }. */
  const verOf = (txt) => { const m = /polecam-(?:beta-)?v(\d+\.\d+\.\d+)(?:-b(\d+(?:\.\d+)*))?/.exec(String(txt || '')); return m ? { v: m[1], b: m[2] || '' } : null; }, verLater = (x) => !!x && (verNewer(x.v, APP_VER) || (BETA && x.v === APP_VER && !!x.b && verNewer(x.b, APP_BETA))), verSay = (x) => (x ? `${x.v}${BETA && x.b ? ` beta ${x.b}` : ''}` : '');
  let newV = null; const brandSay = $('brandBtn').getAttribute('aria-label'), brandTip = $('brandBtn').title;
  function newMark(x) { newV = x; $('brandNew').hidden = !x; const s = x ? `${APP_NAME}: ${x.label ? `version ${x.label}` : 'a new version'} is ${NATIVE ? 'out' : 'ready'}. Tap to get it` : ''; $('brandBtn').setAttribute('aria-label', s || brandSay); $('brandBtn').title = s || brandTip; $('setUpdate').querySelector('span').textContent = x ? `Get the new version${x.label ? ` ${x.label}` : ''}` : 'Check for a new version'; }
  /** The website's copy of a newer version is on the device, whole, and waits: marked, with its number when it can be read. */
  async function newWaits() { newMark(newV || { label: '' }); try { const L = (await caches.keys()).filter((k) => /^polecam-(beta-)?v/.test(k) && /^polecam-beta-/.test(k) === BETA).map(verOf).filter(verLater).sort((a, b) => (verNewer(a.v, b.v) || (a.v === b.v && verNewer(a.b, b.b)) ? -1 : 1)); if (L.length) newMark({ label: verSay(L[0]) }); } catch (e) { /* (marked without its number) */ } }
  /** The APK: the number on the website, asked quietly (as the app starts, and when it is come back to after some hours). */
  let verAt = 0; async function verLook() { if (!NATIVE || navigator.onLine === false || Date.now() - verAt < 6 * 3600000) return; const w = webBase(), base = BETA && w ? w.replace(/\/*(?:beta\/*)?$/, '/beta/') : w; if (!base) return; verAt = Date.now(); /* (the beta APK: the beta's website, whatever the company's list says) */ try { const x = verOf(await withTimeout(fetch(`${base}sw.js?ts=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')), 15000, 'no answer')); if (x) newMark(verLater(x) ? { label: verSay(x) } : null); } catch (e) { verAt = 0; } }
  if (NATIVE) { setTimeout(verLook, 12000); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verLook(); }); }
  /* (beta 7.83, the owner's gap N3) The cover of a window that is not the one at work: WIN. how: 'open' (another one was at work as this one opened), 'taken' (it went on in another one). */
  Object.assign(WIN.on, {
    persist: () => persist(), unsaved: () => !!(ed && !ed.closeOK && edDirty()),
    line: (unsaved) => { const e = $('winMore'); if (e) e.hidden = !unsaved; },
    /** What was being saved, first: a page's own (splicing, CEF plan), a record's draft, writes on their way. */
    finish: async () => {
      for (const f of document.querySelectorAll('iframe')) { try { const w = f.contentWindow; if (w && w.AskPage && w.AskPage.saved) await withTimeout(Promise.resolve(w.AskPage.saved()), 5000, 'slow'); else if (w && w.AskPage && w.AskPage.flush) w.AskPage.flush(); if (w && w.CEF && w.CEF.flush) w.CEF.flush(); } catch (e) { /* (what it can) */ } }
      if (ed) { try { await withTimeout(Promise.resolve(saveDraft()), 5000, 'slow'); } catch (e) { /* as it is */ } } persist(); for (let i = 0; i < 80 && (WIN.writing() || !$('busy').hidden); i++) await new Promise((r) => setTimeout(r, 100));
    },
    cover: (how, unsaved) => {
      if (how === 'open' && OPENED.f) { const f = OPENED.f; OPENED.f = null; openedHere(f); return; } // ((beta 7.85) opened with a file: this window goes on, with no notice)
      if (how === 'open' && /[?&]shared=1/.test(URL0)) { OPENED.off = true; WIN.take(); return; }
      LOG.info('win.cover', { how }); LOG.flush(); const C = $('winCover'); $('winSay').textContent = how === 'taken' ? 'You went on in the other window. What you saved here is there too.' : 'Two windows would write over each other\u2019s work, so only one is used at a time.'; WIN.on.line(how === 'open' && unsaved);
      try { stopGps(); } catch (e) { /* not on */ } document.querySelectorAll('video').forEach((v) => { try { if (v.srcObject) v.srcObject.getTracks().forEach((t) => t.stop()); } catch (e) { /* none */ } }); document.querySelectorAll('dialog[open]').forEach((d) => { try { d.close(); } catch (e) { /* closed */ } }); document.querySelectorAll('iframe').forEach((f) => { try { f.contentWindow.location.replace('about:blank'); } catch (e) { /* gone */ } });
      { const top = +setTimeout(() => {}, 0); for (let i = 1; i <= top; i++) { clearTimeout(i); clearInterval(i); } } window.fetch = () => Promise.reject(winShut()); // (nothing of this window goes on: no timer, nothing sent)
      [...document.body.children].forEach((x) => { if (x !== C) x.inert = true; }); C.hidden = false; $('winHere').disabled = false; $('winHere').focus(); if (how === 'open') setInterval(() => WIN.hello(), 2000);
    },
  });
  $('winHere').addEventListener('click', () => { const b = $('winHere'); b.disabled = true; b.textContent = 'Opening\u2026'; WIN.take(); });
  function reloadBlocked(ownBusy) { // (ownBusy: the busy screen is the caller's own, e.g. the Team mailbox's Check: it does not count)
    const open = (id) => { const e = $(id); return !!e && !e.hidden; };
    return ['camera', 'editor', 'boxer', 'photoView', 'qrScan', ownBusy ? '' : 'busy', 'askBox', 'pinBox', 'promptBox', 'pickBox'].filter(Boolean).some(open) || !!ed;
  }
  /** The app loaded again with the newest version: the website's (downloaded whole, then taken), or the page of the new APK. ((beta 7.57) also from a file
      made with a newer G-eSAA: fileLocked.) */
  async function appUpdate() {
    persist(); LOG.info('app.reload', { native: NATIVE });
    if (NATIVE && BETA) { // v2.43: a newer beta comes as a new G-eSAA Beta APK, from the beta pre-release
      const gh = /^https:\/\/([^.]+)\.github\.io\/([^/]+)\//.exec(webBase() || '');
      if (gh && await ask('Newer beta?', `This is ${APP_NAME} ${VER_LABEL}. Open the beta download page to see whether a newer beta is out (install it over this one; your beta projects stay).`, [{ label: 'Later', value: false }, { label: 'Open the beta page', value: true, primary: true }])) openExternal(`https://github.com/${gh[1]}/${gh[2]}/releases/tag/beta-latest`);
      location.reload(); return;
    }
    if (NATIVE) { // the APK carries its own files: a new version comes as a new APK
      const base = webBase(); let latest = '';
      if (base && navigator.onLine !== false) {
        busy('Checking for a new version…');
        try { const t = await withTimeout(fetch(`${base}sw.js?ts=${Date.now()}`, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')), 10000, 'no answer'); latest = ((/polecam-v(\d+\.\d+\.\d+)/.exec(t) || [])[1]) || ''; } catch (e) { latest = ''; } finally { busy(false); }
      }
      if (latest && verNewer(latest, APP_VER)) {
        const gh = /^https:\/\/([^.]+)\.github\.io\/([^/]+)\//.exec(base || ''), rel = gh ? `https://github.com/${gh[1]}/${gh[2]}/releases/latest` : base;
        if (await ask(`Version ${latest} is out`, `This app is ${APP_VER}. Install the new APK over this one (same app, your data stays): open the download page?`, [{ label: 'Later', value: false }, { label: 'Get the new APK', value: true, primary: true }])) { openExternal(rel); return; }
      }
      location.reload(); return;
    }
    busy('Getting the newest version…');
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) { await withTimeout(reg.update(), 10000, 'slow').catch(() => {}); const w = reg.installing; if (w) await withTimeout(new Promise((res) => { const f = () => { if (w.state === 'installed' || w.state === 'activated' || w.state === 'redundant') res(); }; w.addEventListener('statechange', f); f(); }), 30000, 'slow').catch(() => {}); // ((2.45.45, offline) downloaded whole, or not at all: the version in use stays until a new one is complete)
        if (reg.waiting && reg.active) { LOG.info('app.update', { how: 'reload' }); await swUse(reg); return; } }
    } finally { busy(false); }
    location.reload();
  }
  const askReload = () => guard(async () => { // (the app's name and version in the top bar, and the first row of Settings)
    if (reloadBlocked()) return; // capture or editing in progress: the tap does nothing
    if (newV) { // ((beta 8.0) a newer one is known: got at once)
      const which = newV.label ? `Version ${newV.label}` : 'A new version';
      if (!NATIVE) { if (await ask(`${which} is ready`, `This is ${VER_LABEL}. ${APP_NAME} loads again with the new version. Your projects, photos and settings stay on this ${DEV}.`, [{ label: 'Later', value: false }, { label: 'Load it now', value: true, primary: true }])) await appUpdate(); return; }
      const gh = /^https:\/\/([^.]+)\.github\.io\/([^/]+)\//.exec(webBase() || ''), to = gh ? `https://github.com/${gh[1]}/${gh[2]}/releases/${BETA ? 'tag/beta-latest' : 'latest'}` : webBase();
      if (await ask(`${which} is out`, `This app is ${VER_LABEL}. Install the new APK over this one (same app, your data stays): open the download page?`, [{ label: 'Later', value: false }, { label: 'Get the new APK', value: true, primary: true }])) openExternal(to); return;
    }
    if (!(await ask(`Reload ${APP_NAME}?`, `Version ${VER_LABEL}. The app reloads${NATIVE ? ' and checks the website for a newer version' : ' and takes the newest version from the website'}. Your projects, photos and settings stay on this ${DEV}.`,
      [{ label: 'Cancel', value: false }, { label: 'Reload', value: true, primary: true }]))) return;
    await appUpdate();
  }, 'Not reloaded'); $('brandBtn').addEventListener('click', askReload); $('setUpdate').addEventListener('click', askReload); $('setUpdateVer').textContent = `${APP_NAME} v${VER_LABEL}`;
  // v2.29: no accidental zoom of the whole screen with two fingers (the map, the photo and the drawing keep their own pinch)
  const ownPinch = (t) => !!(t && t.closest && t.closest('#map, #pinMap, #boxWrap, #pvImg, #photoView, #drawWrap, #camStage, .leaflet-container'));
  document.addEventListener('touchmove', (e) => { if (e.touches && e.touches.length > 1 && !ownPinch(e.target)) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'gesturechange'].forEach((k) => document.addEventListener(k, (e) => { if (!ownPinch(e.target)) e.preventDefault(); }, { passive: false })); // iPhone Safari
  $('aboutVer').textContent = `${APP_NAME} v${VER_LABEL}`; // v2.25: Settings → About shows the real version too (v2.43: and the beta)
  (async () => {
    if (!(await WIN.ask())) return; // ((beta 7.83, gap N3) another window is at work: this one is covered)
    if (!(await ovBoot())) return; // ((beta 7.83, gap N4) a safety copy of the settings: the app loads again with it)
    const tl = Date.now();
    try { points = await dbAll('points'); } catch (e) { pointsLost = true; LOG.error('start.loadPoints', errInfo(e)); toast('Storage unavailable: ' + e.message + '. Close and reopen G-eSAA before changing anything.', 9000); } // v2.42.4: pointsLost
    await replResume(); // ((beta 7.83, gap N1) a Replace the app was closed on)
    setTimeout(() => binSweep().catch((e) => LOG.warn('project.bin.sweep', errInfo(e))), 0); // ((beta 7.59) Recently deleted: older than 7 days, removed for good)
    LOG.mark('app.start', { ver: VER_LABEL, beta: BETA, apk: NATIVE, chrome: (/Chrome\/([\d.]+)/.exec(navigator.userAgent) || [])[1], android: (/Android ([\d.]+)/.exec(navigator.userAgent) || [])[1], memoryGB: navigator.deviceMemory, cores: navigator.hardwareConcurrency, opfs: OPFS_OK, records: points.length, loadMs: Date.now() - tl, heapMB: memMB() });
    (async () => {
      const info = {};
      try { const e = await withTimeout(navigator.storage.estimate(), 3000, 'slow'); info.usedMB = Math.round((e.usage || 0) / 1048576); info.quotaMB = Math.round((e.quota || 0) / 1048576); info.persisted = navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (e) { info.estimate = e.message; }
      for (const st of ['photos', 'tiles', 'packs']) { try { info[st] = await withTimeout(dbCount(st), 8000, 'slow'); } catch (e) { info[st] = `error: ${e.message}`; } }
      LOG.info('storage', info);
    })();
    // v2.15: no "Default project". An empty one left by an older version is removed; one with records stays as a normal project.
    if (S.projects.includes('Default project') && !points.some((p) => p.project === 'Default project')) {
      S.projects = S.projects.filter((x) => x !== 'Default project'); if (S.meta) delete S.meta['Default project'];
      if (S.project === 'Default project') S.project = '';
    }
    if (S.project && !S.projects.includes(S.project)) S.projects.push(S.project);
    if (!S.project) S.project = allProjects()[0] || '';
    refAspOnce();
    pfAutoBoot(); // ((beta 7.66, B5.6) the app's folders: on from the start on a phone with no project; moved over as Projects is first drawn on one with projects
    persist();
    renderPoles(); drawAreas();
    if (!S.view) fitProject();
    if (S.base === 'offline' && !shownPacks().length) setBase('street', true);
    goOfflineIfPossible();
    startGps();
    if (S.dropSatTiles) { // v1.7: satellite imagery kept by older versions is removed (Esri allows offline imagery only in ArcGIS apps)
      try { await tx('tiles', 'readwrite', (st) => st.delete(IDBKeyRange.bound('satellite/', 'satellite/\uffff'))); delete S.dropSatTiles; persist(); } catch (e) { /* try again next start */ }
    }
    if (pendingJoin || pendingKey || pendingJq || pendingMv || pendingShort) { await loadOrg(); if ((await linkToApp()) && (await tutWait(2500), document.visibilityState !== 'visible')) { /* the G-eSAA app took the link */ } else await handleInvite(`${pendingJoin ? `#join=${pendingJoin}` : ''}${pendingKey ? `&${pendingKey}` : ''}${pendingJq ? `&jq=${pendingJq}` : ''}${pendingMv ? `&mv=${pendingMv}` : ''}${pendingShort ? `&${pendingShort}` : ''}${pendingTail()}`, true); } else loadOrg(); // a link waits for the organisation check
    if (!profileOk()) { if ($('profile').hidden) openProfile(true); }
    else if (!S.project && !/[?&]shared=1/.test(location.search)) askNewProject(); // photos are taken inside a project
    if (!S.sampleDone) { S.sampleDone = true; persist(); if (!allProjects().length) addSample(false); } // v2.26: the sample project, once, on a new phone (never later, when a user deletes all projects)
    sharedListen(); // v2.19: a file opened with or shared to G-eSAA
    if (profileOk()) setTimeout(() => guard(draftOffer, 'Unsaved record not opened'), 700); // v2.21: a record left unsaved by a reload
    renderSyncBtn();
    cloudSync(false);
    setTimeout(() => { if (S.project && dxfMode() === 'tpl') { psLoad(); rkGet(S.project).catch(() => {}); } }, 400); // ((stage 35, item 123) the plan kept and the roads kept, read ahead: the Drawing opens with them at once
  })();
  window.addEventListener('hashchange', () => { const h = location.hash; if (/[#&](join|ck|ci|jq|mv|j|i|m)=/.test(h)) { history.replaceState(null, '', location.pathname + location.search); handleInvite(h, true); } });
  // Files handed to other apps through Share are temporary: clear them each time the APK starts.
  if (NATIVE) nativeCall('Filesystem', 'rmdir', { path: 'share', directory: 'CACHE', recursive: true }).catch(() => {});
  // The APK already carries every file, so the offline cache is only for the website version.
  if (!NATIVE && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    /* ((beta 7.51, one reload) the owner (11 Dec): "some resolved issue does not reflect on the corrected version unless i chnage a browser tab. does it mean a clear
       cache is required … try to create an app fixes this in one reload only". No cache needs clearing: a newer version came whole and then waited for the next start,
       so the first reload after a release still ran the version before (and a start within a minute of the last, or with a link, left it waiting once more). Now a
       version that has come whole is taken by itself, and the app loads again with it at once, when the app has just started (5 minutes) or has just been come back
       to (2 minutes) and nothing is open or being typed (only the map: nothing to lose). With something open it is said, looked at again every 2 s, and past that time
       left for the next start as before. Coming back to the app also looks for a newer version (once in 5 minutes at most). Another tab of the app that took a newer
       version: this one loads again too, when nothing is open (else said), so no tab goes on with the page of one version over the files of another. */
    const sw = navigator.serviceWorker, hadCtl = !!sw.controller, swT0 = Date.now(); let swBack = 0, swChk = Date.now(), swAct = 0, swSaid = false, swTmr = null, swReg = null;
    ['pointerdown', 'keydown'].forEach((k) => document.addEventListener(k, () => { swAct = Date.now(); }, { capture: true, passive: true }));
    const swTyping = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
    const swIdle = () => !stack.length && $('busy').hidden && !tutCur && !swTyping() && Date.now() - swAct > 1500
      && !document.querySelector('.overlay:not([hidden]), dialog[open], #rtBar:not([hidden]), #rtPop:not([hidden]), #routeBar:not([hidden]), #scanPrompt:not([hidden]), #ppMenu:not([hidden])')
      && !document.body.matches('.routing, .fixing, .visiting, .xcdraw, .xfix, .edopen') && !(window.GeGlobe && window.GeGlobe.busy && (window.GeGlobe.busy() || (window.GeGlobe.tmpN && window.GeGlobe.tmpN() > 0))); // ((beta 7.86) what is in the Globe's Temporary folder is there until the user closes the app: no new version by itself meanwhile)
    const swSoon = () => Date.now() - swT0 < 300000 || (swBack > 0 && Date.now() - swBack < 120000);
    const swLately = () => { try { return Date.now() - (+sessionStorage.getItem('gesaa.swUse') || 0) < 60000; } catch (e) { return false; } }; // (taken a moment ago: not again by itself)
    const told = (soon) => { if (soon ? swSaid : swSaid === 2) return; swSaid = soon ? 1 : 2; // (each said once)
      toast(soon ? `A new version of ${APP_NAME} is ready: it loads by itself once nothing is open (or tap the version at the top left)` : `A new version of ${APP_NAME} is ready: it opens the next time ${APP_NAME} starts (or tap the version at the top left)`, 6000); };
    const take = (reg) => {
      clearTimeout(swTmr); if (!(reg.waiting && reg.active)) return; if (!newV) newWaits(); // ((beta 8.0) marked at the top left until it is taken)
      if (swLately() || !swSoon()) { told(false); return; }
      if (!swIdle()) { told(true); swTmr = setTimeout(() => take(reg), 2000); return; }
      LOG.info('app.update', { how: 'auto' }); try { sessionStorage.setItem('gesaa.swNew', '1'); } catch (e) { /* none */ }
      toast(`A new version of ${APP_NAME} is here: loading it…`, 5000); swUse(reg);
    };
    try { if (sessionStorage.getItem('gesaa.swNew')) { sessionStorage.removeItem('gesaa.swNew'); setTimeout(() => toast(`${APP_NAME} updated: this is v${VER_LABEL}`, 5000), 1800); } } catch (e) { /* none */ }
    sw.addEventListener('controllerchange', () => { // (another tab took a newer version; not the first copy kept, nor this page's own take: that one loads again itself)
      if (!hadCtl || swLately()) return; let n = 0;
      newWaits(); const again = () => { if (swIdle()) { LOG.info('app.update', { how: 'other tab' }); location.reload(); return; } if (!n++) toast(`A newer version of ${APP_NAME} was opened in another tab: this one loads it once nothing is open (or tap the version at the top left)`, 7000); if (n < 150) setTimeout(again, 2000); };
      again();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || !swReg) return; swBack = Date.now();
      if (swReg.waiting && swReg.active) take(swReg); else if (Date.now() - swChk > 300000 && navigator.onLine !== false) { swChk = Date.now(); swReg.update().catch(() => {}); }
    });
    setInterval(() => { if (document.visibilityState === 'visible' && swReg && !swReg.waiting && navigator.onLine !== false && Date.now() - swChk > 1800000) { swChk = Date.now(); swReg.update().catch(() => {}); } }, 300000); // ((beta 8.0) an app left open all day looks too, each half hour)
    sw.register('sw.js').then((reg) => { // ((2.45.45, offline) a newer version comes whole; (beta 7.51) taken at once when the app has just started and nothing is open, else said and taken at the next start)
      swReg = reg;
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') take(reg); }); });
      if (reg.waiting && reg.active) setTimeout(() => take(reg), 1500); // (one left waiting by a start with a link, or within a minute of the last take)
    }).catch(() => {});
  }
  /** ((2.45.45, offline) The whole copy of a newer version, waiting on the phone (sw.js): taken now, and the app loads again with it. */
  function swUse(reg) {
    return new Promise((res) => {
      let done = false; const go = () => { if (done) return; done = true; res(); location.reload(); };
      try { sessionStorage.setItem('gesaa.swUse', String(Date.now())); } catch (e) { /* none */ }
      navigator.serviceWorker.addEventListener('controllerchange', go); try { reg.waiting.postMessage({ type: 'gesaa-activate' }); } catch (e) { go(); } setTimeout(go, 5000);
    });
  }

