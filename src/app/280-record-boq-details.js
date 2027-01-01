  function renderAttach() {
    if (!ed) return; ed.boq = ed.boq || {}; edRefreshSoon(); // v2.42.17
    const pole = (ed.element || 'Pole') === 'Pole', on = !ed.acc && pole, b = ed.boq, ro = ed.lock === 'closed';
    $('napBox').hidden = !(pole && ed.nap); $('cloBox').hidden = !(pole && ed.closure); // (PAT, cleanup, FAT: the IDs only)
    $('napBox').querySelector('.attsel').hidden = !on; $('cloBox').querySelector('.attsel').hidden = !on; if (!on) { $('napIdSug').hidden = true; $('napHint').hidden = true; }
    const fill = (id, list, v, none) => { const sel = $(id); sel.innerHTML = ''; if (none) sel.add(new Option(none, '')); list.concat(v && !list.includes(v) ? [v] : []).forEach((x) => sel.add(new Option(x === 'Dummy NAP' ? 'Dummy NAP (12C light cable)' : x === 'NAP 1x8' ? 'NAP (1x8)' : x, x))); sel.value = v || ''; sel.disabled = ro; };
    if (on && ed.nap) {
      if (!b.napType) b.napType = 'NAP 1x8';
      if (!b.napSt) b.napSt = 'New';
      fill('napTypeSel', POLE_NAP_TYPES, b.napType); $('napStSel').value = b.napSt; $('napStSel').disabled = ro;
      boxOldRow($('napOldHint'), 'napType'); $('napArea').hidden = !isOdn(ed.project || S.project) || ed.mode === 'new' || !arNaps().some((z) => z.rec.id === ed.id); edOpmSync();
      const dn = isDummy(); $('napSzSel').hidden = !dn;
      if (dn) { if (!b.napSz) b.napSz = '12C'; fill('napSzSel', boqList('clo') || BOQ_OPT.clo, b.napSz, '— size —'); } else delete b.napSz;
      $('napId').placeholder = dn ? 'Dummy NAP ID, e.g. MIN123_C01_D01' : 'NAP ID, e.g. DVO_003_L913_N01';
      const sug = dn ? dummyNapId() : ''; $('napIdSug').hidden = !sug || ro || $('napId').value.trim().toUpperCase() === sug; $('napIdSug').textContent = sug ? `Use ${sug}` : '';
      const cab = dn ? cableAt(ed.id) : '';
      const t8 = edTwo(1); $('napHint').hidden = !t8 && !(dn && cab && !isLight(cab)); $('napHint').textContent = dn && cab && !isLight(cab) ? `A dummy NAP is for the 12C light cable: this pole is on ${(CAB[cab] || {}).short || cab}.` : t8;
    }
    { const pr = points.find((x) => x.id === ed.id); $('cloCefHint').hidden = !(pr && pr.cefClo && ed.closure); } // ((beta 7.61, E) a riser closure from the CEF plan
    { const w = cloAppOf(points.find((x) => x.id === ed.id)); $('cloAppHint').hidden = !(w.clo && ed.closure); $('napAppHint').hidden = !(w.n1 && ed.nap); $('nap2AppHint').hidden = !(w.n2 && ed.nap && ed.nap2); } // ((beta 7.59) Added by the app (Plan style › Automatic closures))
    if (on && ed.closure) { if (!b.cloSt) b.cloSt = 'New'; if (!ro) cloPre(b); fill('cloSzSel', boqList('clo') || BOQ_OPT.clo, b.clo || '', '— size —'); cloMark('cloSzSel', b); $('cloStSel').value = b.cloSt; $('cloStSel').disabled = ro; const dc = !!b.cloDn || (edDnCan() && ed.nap && ed.nap2 && dnAt(ed.id)); $('cloBoxSel').hidden = !dc; $('cloBoxLbl').hidden = dc; $('cloBoxSel').value = b.cloDn ? '1' : ''; $('cloBoxSel').disabled = ro; $('closureId').placeholder = b.cloDn ? 'Dummy NAP ID, e.g. MIN123_C01_D01' : 'Closure ID'; } // (v2.42.24: a new closure's size is its largest cable's until chosen)
    // v2.42: a second box on the pole (e.g. an LCP 1:4 with a NAP 1:16): the other kind is offered first
    $('nap2Add').hidden = !(on && ed.nap && !ed.nap2) || ro; $('nap2Row').hidden = !(pole && ed.nap && ed.nap2); $('nap2Row').querySelector('.attsel').hidden = !on;
    if (!on) $('nap2IdSug').hidden = true;
    if (on && ed.nap && ed.nap2) {
      if (!b.nap2Type) b.nap2Type = /LCP/i.test(b.napType || '') ? 'NAP 1x16' : 'LCP 1x4';
      if (!b.nap2St) b.nap2St = 'New';
      fill('nap2TypeSel', POLE_NAP_TYPES, b.nap2Type); $('nap2StSel').value = b.nap2St; $('nap2StSel').disabled = ro; $('nap2Del').disabled = ro;
      boxOldRow($('nap2OldHint'), 'nap2Type'); { const t8 = edTwo(2); $('nap2Hint').hidden = !t8; $('nap2Hint').textContent = t8; }
      const dn2 = b.nap2Type === 'Dummy NAP'; $('nap2SzSel').hidden = !dn2;
      if (dn2) { if (!b.nap2Sz) b.nap2Sz = '12C'; fill('nap2SzSel', boqList('clo') || BOQ_OPT.clo, b.nap2Sz, '— size —'); } else delete b.nap2Sz;
      $('nap2Id').placeholder = dn2 ? 'Dummy NAP ID, e.g. MIN123_C01_D02' : /LCP/i.test(b.nap2Type) ? '2nd box ID (the LCP)' : '2nd box ID, e.g. DVO_003_L913_N02';
      const sug2 = dn2 ? dummyNapId(true) : ''; $('nap2IdSug').hidden = !sug2 || ro || $('nap2Id').value.trim().toUpperCase() === sug2; $('nap2IdSug').textContent = sug2 ? `Use ${sug2}` : '';
    }
  }
  /** (beta 7.72, ODN) A box of a kind no longer offered: what it is, and its one-tap change (in the form: kept with Save). k 'napType' or 'nap2Type'. */
  /** (beta 7.83, the owner, photos 5 to 8: the pole, the plan and the splicing say the same) A NAP 1x16 set on two 1:8s: said on its pole's record. */
  function edTwo(slot) { const b = (ed && ed.boq) || {}, t = slot === 2 ? b.nap2Type : b.napType; return ed && ed.id && ed.mode !== 'new' && isOdn(ed.project || S.project) && /NAP 1x16$/.test(t || '') && ODN.splitsOf(pmeta(ed.project || S.project), `${ed.id}:${slot}`, 16) > 1 ? '2 × 1:8 in this box, as set on its splicing (else one 1:16).' : ''; }
  function boxOldRow(host, k) {
    if (!host) return; host.innerHTML = ''; const was = ed && ed.boq ? ed.boq[k] : '', o = boxOld(was); host.hidden = !o; if (!o) return;
    const appr = !!(pmeta(ed.project || S.project) || {}).approval, t = document.createElement('span'); t.textContent = `${was} is no longer offered for a new box. This one stays as it is and counts as before.${o.to && appr ? ' Saving the change ends the approval.' : ''} `; host.appendChild(t);
    if (!o.to || ed.lock === 'closed') return;
    const c = document.createElement('button'); c.type = 'button'; c.className = 'btn small'; c.dataset.box = k; c.textContent = `Change to ${o.to}`; host.appendChild(c);
    c.addEventListener('click', () => { if (!ed) return; ed.boq[k] = o.to; ed.boqTouched = true; renderAttach(); renderEdSym(); renderBoq(); toast(`${o.to} now: Save keeps it`, 2600); });
  }
  /** The cable of the spans at a pole (the first one), or ''. */
  function cableAt(id) { const R = routeModel(), s = R.spans.find((x) => x.ia === id || x.ib === id); return s ? s.cable || '' : ''; }
  /** v2.41: a dummy NAP's ID: PLA ID_Cxx_Dyy: xx the 12C light cable leg the pole is on (its run of the route, counted from the homing),
      yy the next number on that leg. */
  /** (beta 7.59) A dummy NAP's ID for a pole, with or without its form open: PLA ID_Cxx_Dyy (xx: the light cable leg the pole is on, from the homing;
      yy: the next number on that leg). extra: IDs given already (the pole's other box, the ones Add them gives before it). */
  function dummyNapIdFor(id, extra, R) {
    const pla = String(site3(S.project).plaId).replace(/\s+/g, '').toUpperCase() || 'PLA';
    if (isOdn()) return dnNext(id, S.project, extra); // ((beta 7.84) an ODN plan: the sub-feeder's number, with all its branches)
    R = R || routeModel(); const legs = C.routeChains(R.spans).filter((ch) => isLight(ch.cable));
    let leg = legs.findIndex((ch) => ch.spans.some((sp) => sp.ia === id || sp.ib === id)) + 1; if (leg < 1) leg = 1;
    const tag = `${pla}_C${String(leg).padStart(2, '0')}_D`, ids = projPoints().filter((p) => p.id !== id).flatMap((p) => [p.napId, p.nap2Id]).concat(extra || []).filter((x) => x && String(x).startsWith(tag));
    const used = ids.map((x) => parseInt(String(x).slice(tag.length), 10) || 0);
    return `${tag}${String((used.length ? Math.max(...used) : 0) + 1).padStart(2, '0')}`;
  }
  function dummyNapId(second) { return ed ? dummyNapIdFor(ed.id, second ? [$('napId').value.trim().toUpperCase()] : []) : ''; } // (v2.42: the second box after the first)
  $('napTypeSel').addEventListener('change', () => { if (!ed) return; ed.boq.napType = $('napTypeSel').value; ed.boqTouched = true; const dn = isDummy(); renderAttach(); if (dn && !$('napId').value.trim()) $('napId').value = dummyNapId(); renderAttach(); renderEdSym(); renderBoq(); });
  $('napSzSel').addEventListener('change', () => { if (!ed) return; if ($('napSzSel').value) ed.boq.napSz = $('napSzSel').value; else delete ed.boq.napSz; ed.boqTouched = true; });
  $('napStSel').addEventListener('change', () => { if (!ed) return; ed.boq.napSt = $('napStSel').value; ed.boqTouched = true; });
  $('cloSzSel').addEventListener('change', () => { if (!ed) return; if ($('cloSzSel').value) ed.boq.clo = $('cloSzSel').value; else delete ed.boq.clo; delete ed.boq.cloAuto; delete ed.boq.cloCef; ed.boqTouched = true; }); // (v2.42.24: chosen by hand: it stays)
  $('cloStSel').addEventListener('change', () => { if (!ed) return; ed.boq.cloSt = $('cloStSel').value; delete ed.boq.cloCef; ed.boqTouched = true; }); // ((beta 7.63, G3-1) chosen by hand: no longer the CEF plan's
  $('napIdSug').addEventListener('click', () => { if (!ed) return; $('napId').value = dummyNapId(); renderAttach(); });
  // v2.42: the second box
  $('nap2Add').addEventListener('click', () => { if (!ed) return; ed.nap2 = true; ed.boqTouched = true; renderAttach(); renderBoq(); if (ed.boq.nap2Type === 'Dummy NAP' && !$('nap2Id').value.trim()) $('nap2Id').value = dummyNapId(true); else $('nap2Id').focus(); renderAttach(); });
  $('nap2Del').addEventListener('click', () => { if (!ed) return; ed.nap2 = false; ['nap2Type', 'nap2Sz', 'nap2St'].forEach((k) => delete ed.boq[k]); $('nap2Id').value = ''; ed.boqTouched = true; renderAttach(); renderBoq(); });
  $('nap2TypeSel').addEventListener('change', () => { if (!ed) return; ed.boq.nap2Type = $('nap2TypeSel').value; ed.boqTouched = true; renderAttach(); if (ed.boq.nap2Type === 'Dummy NAP' && !$('nap2Id').value.trim()) $('nap2Id').value = dummyNapId(true); renderAttach(); renderBoq(); });
  $('nap2SzSel').addEventListener('change', () => { if (!ed) return; if ($('nap2SzSel').value) ed.boq.nap2Sz = $('nap2SzSel').value; else delete ed.boq.nap2Sz; ed.boqTouched = true; });
  $('nap2StSel').addEventListener('change', () => { if (!ed) return; ed.boq.nap2St = $('nap2StSel').value; ed.boqTouched = true; });
  $('nap2IdSug').addEventListener('click', () => { if (!ed) return; $('nap2Id').value = dummyNapId(true); renderAttach(); });
  $('nap2Id').addEventListener('input', () => { if (ed && ed.boq.nap2Type === 'Dummy NAP') $('nap2IdSug').hidden = $('nap2Id').value.trim().toUpperCase() === dummyNapId(true); });
  $('napId').addEventListener('input', () => { if (ed && isDummy()) $('napIdSug').hidden = $('napId').value.trim().toUpperCase() === dummyNapId(); });
  /** v2.26: the BOQ sizes of the element in the record: one row of chips per field (tap again to clear). */
  const edBoqKeys = () => { const K = ed && !ed.acc && boqOn() ? boqKeys(ed.element || 'Pole', ed.status, !!ed.closure, ed.boq) : []; return K.length && (ed.riserDet || {}).post && (ed.boq.riser || riserAuto({ id: ed.id })) ? K.filter((k) => !['height', 'cls', 'owner', 'ownerName'].includes(k)) : K; }; // v2.42.17: a box's closure has its switch ((beta 7.22, entrance post) a post: no new pole's size or class, no pole owner)
  /** (stage 11, riser detail) The open riser pole's detail on the plan: where it goes (Own sheet, On the plan, None; the default shown as chosen) and its sizes
      (blank: the standard's, shown as the field's hint), kept as the form's (ed.riserDet) until it is saved. */
  function riserDetUi(row, ro) {
    if (ed.riserDet === undefined) { const p0 = points.find((x) => x.id === ed.id); ed.riserDet = riserOk(p0 && p0.riserDet); }
    const cur = riserShow({ status: ed.status || svDefaultStatus(ed.element || 'Pole') }, ed.riserDet || null), set = (o) => { ed.riserDet = riserOk({ ...(ed.riserDet || {}), ...o }); ed.riserDetSet = true; ed.boqTouched = true; };
    const box = document.createElement('div'); box.className = 'riserdet'; box.dataset.k = 'riserDet';
    // ((beta 7.22, entrance post) what the riser is on: a pole (the standard), or a concrete service entrance post with its entrance conduits built in, or with G.I.
    // pipe(s) on its face, how many side by side (built-in: none chosen, as many as the conduit's runs); shown whatever the detail (the plan's symbol and counts follow it)
    const onNow = (ed.riserDet || {}).post || '', row2 = (lbl, k, list, now) => { const t2 = document.createElement('span'); t2.className = 'lbl'; t2.textContent = lbl; box.appendChild(t2); const c2 = document.createElement('div'); c2.className = 'chips'; c2.dataset.k = k;
      list.forEach(([v, nm, tip]) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.dataset.v = String(v); c.textContent = nm; if (tip) c.title = tip; c.setAttribute('aria-pressed', String(now === v)); c.disabled = ro; c.addEventListener('click', () => { set(k === 'post' && !v ? { post: '', pipes: '', postW: '', postH: '' } : { [k]: v }); renderBoq(); foldSum(); }); c2.appendChild(c); }); box.appendChild(c2); };
    const t = document.createElement('span'); t.className = 'lbl'; t.textContent = 'RISER DETAIL ON THE PLAN'; box.appendChild(t);
    const ch = document.createElement('div'); ch.className = 'chips';
    RISER_SHOW.forEach(([v, nm, tip]) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.dataset.v = v; c.textContent = nm; c.title = tip; c.setAttribute('aria-pressed', String(cur === v)); c.disabled = ro;
      c.addEventListener('click', () => { set({ show: v }); renderBoq(); foldSum(); }); ch.appendChild(c); });
    box.appendChild(ch);
    row2('RISER ON', 'post', RISER_ON, onNow); // ((beta 7.22, entrance post))
    if (onNow) row2(onNow === 'pipe' ? 'G.I. PIPES SIDE BY SIDE' : 'BUILT-IN CONDUITS (none chosen: as the conduit\u2019s runs)', 'pipes', [1, 2, 3, 4, 5, 6].map((n) => [n, String(n), '']), (ed.riserDet || {}).pipes || (onNow === 'pipe' ? 1 : 0));
    if (cur !== 'none') {
      const dt = document.createElement('details'), sm = document.createElement('summary'), g = document.createElement('div'); sm.textContent = 'Sizes (blank: the standard\u2019s; the conduit: the plan\u2019s)'; dt.appendChild(sm); dt.open = !!ed.riserSzOpen; dt.addEventListener('toggle', () => { ed.riserSzOpen = dt.open; }); g.className = 'riserszs';
      const SZ = !onNow ? RISER_SZ : [...POST_SZ, ['pipeD', onNow === 'pipe' ? 'G.I. pipe \u00d8, mm' : 'Built-in conduit \u00d8, mm', onNow === 'pipe' ? '50' : ''], ...(onNow === 'pipe' ? [['pipeL', 'G.I. pipe, m', '3']] : []), ...RISER_SZ.filter(([k]) => /^cd/.test(k))]; // ((beta 7.22, entrance post) a post's sizes: no U-guard, no encasement
      for (const [k, nm, def] of SZ) { const L = document.createElement('label'), i = document.createElement('input'); L.textContent = nm; i.type = 'number'; i.inputMode = 'decimal'; i.min = '0'; i.step = k === 'cdR' ? '1' : 'any'; if (k === 'cdR') i.max = '4'; i.dataset.k = k; i.placeholder = def || (k === 'cdL' ? 'the plan\u2019s' : 'the span\u2019s'); i.value = ed.riserDet && ed.riserDet[k] != null ? String(ed.riserDet[k]) : ''; i.disabled = ro;
        i.addEventListener('change', () => set({ [k]: i.value })); L.appendChild(i); g.appendChild(L); }
      dt.appendChild(g); box.appendChild(dt);
      // ((beta 7.20, riser detail) the riser proposed or existing; its closures above and below (the default shown chosen: as the records have them); its labels
      const chipRow = (lbl, list, now, k) => { const t2 = document.createElement('span'); t2.className = 'lbl'; t2.textContent = lbl; box.appendChild(t2); const c2 = document.createElement('div'); c2.className = 'chips'; c2.dataset.k = k;
        list.forEach(([v, nm, tip]) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.dataset.v = v; c.textContent = nm; c.title = tip; c.setAttribute('aria-pressed', String(now === v)); c.disabled = ro; c.addEventListener('click', () => { set({ [k]: v }); renderBoq(); foldSum(); }); c2.appendChild(c); }); box.appendChild(c2); };
      if (ed.riserNx === undefined) ed.riserNx = riserNext(ed.id); // (the route worked out once while the form is open)
      const rd = ed.riserDet || {}, nx = ed.riserNx, pit = nx && UG_BOXES.has(elemOf(nx)), cloRec = (on, st) => (on ? (st === 'Existing' ? 'existing' : 'new') : 'none');
      chipRow('RISER', RISER_KIND, riserKindOf(rd, ed.status || svDefaultStatus(ed.element || 'Pole')), 'kind'); // ((beta 7.22, entrance post) a post's built-in conduits: as the post, unless set
      const upNow = rd.cloUp || cloRec(!!(ed.closure || ($('svClosureId') && $('svClosureId').value.trim())), (ed.boq || {}).cloSt); chipRow('CLOSURE ON THE RISER', RISER_CLO, upNow, 'cloUp');
      if (pit) chipRow(`CLOSURE INSIDE ${nx.poleId || elemOf(nx).toUpperCase()} BELOW`, RISER_CLO, rd.cloDn || cloRec(boxClo(nx), (nx.boq || {}).cloSt), 'cloDn');
      riserLblUi(box, ro, { up: upNow !== 'none', dn: !!pit && (rd.cloDn || cloRec(boxClo(nx), (nx.boq || {}).cloSt)) !== 'none', ex: riserKindOf(rd, ed.status || svDefaultStatus(ed.element || 'Pole')) === 'existing', to: !!nx, post: onNow });
    }
    row.appendChild(box);
  }
  /** (beta 7.20, riser detail) The next underground point of a riser pole (the other end of its first underground span, as the plan takes it): its record, or null. */
  const riserNext = (id) => { try { const SP = routeModel().spans; for (const s0 of SP) { if (!isUG(s0.cable)) continue; if (s0.a && s0.a.id === id) return s0.b || null; if (s0.b && s0.b.id === id) return s0.a || null; }
    // ((beta 7.51, riser detail) as the plan's builder finds it for a riser with no underground cable of its own: the handhole, manhole or service box a cable at the pole
    // goes to (whatever the cable), else the nearest of those within 30 m of the pole
    for (const s0 of SP) { const o = s0.a && s0.a.id === id ? s0.b : s0.b && s0.b.id === id ? s0.a : null; if (o && UG_BOXES.has(elemOf(o))) return o; }
    const p0 = points.find((x) => x.id === id); let best = null, bd = 30;
    if (p0 && Number.isFinite(+p0.lat) && Number.isFinite(+p0.lon)) for (const x of projPoints()) { if (!UG_BOXES.has(elemOf(x)) || !Number.isFinite(+x.lat) || !Number.isFinite(+x.lon)) continue; const dd = C.distM(p0, x); if (dd < bd) { bd = dd; best = x; } }
    return best; } catch (e) { /* no route */ } return null; };
  /* (beta 7.20, riser detail) The owner: "Riser details, allow it to be edited as well the information inside as if it is a part of the plan drawing". On the plan
     each label of the detail is an item of the Drawing (rdl:<pointId>:<key>: its text, place, style, hiding, as the plan's other labels); for a detail on its own
     sheet (which the Drawing does not show) the form writes its labels' words and hides the same way, kept per project as the Drawing keeps them (mvText,
     mvHide): blank, the plan's own words. The plan's own words shown as the hint once a plan was made with it (RISER_TXT). */
  const RISER_LBLS = [['title', 'Title'], ['pole', 'Pole'], ['guard', 'U-guard'], ['pipe', 'Riser pipe'], ['enc', 'Encasement'], ['cd', 'Conduit'], ['to', 'End point'], ['clo', 'Closure on the riser'], ['loop', 'Loop on the riser'], ['fib', 'The new fiber'], ['cloDn', 'Closure below'], ['loopDn', 'Loop below'], ['gl', 'Ground line'], ['nts', 'Not to scale']];
  const RISER_TXT = new Map();
  /** Its labels' words (one line a line; blank: the plan's own) and Hide, kept as the form's (ed.riserLbl) until it is saved. on: which there are. */
  function riserLblUi(box, ro, on) {
    const proj = (points.find((x) => x.id === ed.id) || {}).project || S.project, m0 = pmeta(proj), id = (k) => `rdl:${ed.id}:${k}`;
    if (!ed.riserLbl) ed.riserLbl = Object.fromEntries(RISER_LBLS.map(([k]) => { const t = (m0.mvText || {})[id(k)]; return [k, { t: Array.isArray(t) ? t.join('\n') : '', hide: !!(m0.mvHide || {})[id(k)] }]; }));
    const has = (k) => (k === 'clo' ? on.up : k === 'cloDn' || k === 'loopDn' ? on.dn : k === 'fib' ? on.ex : k === 'to' ? on.to : on.post && (k === 'guard' || k === 'enc') ? false : true), auto = RISER_TXT.get(String(ed.id)) || {}; // ((beta 7.22, entrance post) a post: no U-guard, no encasement
    const dt = document.createElement('details'), sm = document.createElement('summary'), g = document.createElement('div'); sm.textContent = 'Labels (blank: the plan\u2019s own words; on the plan: the Drawing edits them too)'; dt.appendChild(sm); dt.open = !!ed.riserLblOpen; dt.addEventListener('toggle', () => { ed.riserLblOpen = dt.open; }); g.className = 'riserlbls';
    for (const [k, nm] of RISER_LBLS) { if (!has(k)) continue; const x = ed.riserLbl[k], L = document.createElement('label'), i = document.createElement('textarea'), hb = document.createElement('label'), cb = document.createElement('input');
      L.textContent = on.post && k === 'pole' ? 'Post' : on.post && k === 'pipe' ? (on.post === 'pipe' ? 'G.I. pipe' : 'Built-in conduits') : nm; i.rows = 2; i.dataset.k = k; i.placeholder = auto[k] ? String(auto[k]).replace(/%%c/gi, '\u00d8').replace(/%%[uUoO]/g, '') : 'the plan\u2019s own words'; i.value = x.t; i.disabled = ro;
      i.addEventListener('change', () => { x.t = i.value; ed.riserLblSet = true; ed.boqTouched = true; }); cb.type = 'checkbox'; cb.checked = x.hide; cb.disabled = ro; cb.dataset.k = k; cb.addEventListener('change', () => { x.hide = cb.checked; ed.riserLblSet = true; ed.boqTouched = true; });
      hb.className = 'hidechk'; hb.appendChild(cb); hb.appendChild(document.createTextNode(' Hide')); L.appendChild(i); L.appendChild(hb); g.appendChild(L); }
    dt.appendChild(g); box.appendChild(dt);
  }
  /** The form's labels of a riser's detail kept for its project, as the Drawing keeps its items' (mvText: their lines; mvHide). */
  function riserLblKeep(proj, pid, L) {
    const m0 = pmeta(proj), T = { ...(m0.mvText || {}) }, H = { ...(m0.mvHide || {}) };
    for (const [k] of RISER_LBLS) { const x = L[k]; if (!x) continue; const id = `rdl:${pid}:${k}`, lines = String(x.t || '').replace(/\r/g, '').split('\n').map((v) => v.replace(/\s+$/, '')); while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
      if (lines.length) T[id] = lines; else delete T[id]; if (x.hide) H[id] = true; else delete H[id]; }
    const nm = { ...m0, mvText: T, mvHide: H }; if (!Object.keys(T).length) delete nm.mvText; if (!Object.keys(H).length) delete nm.mvHide;
    S.meta = S.meta || {}; S.meta[proj] = nm; LOG.info('riser.labels', { n: Object.keys(L).length });
  }
  function renderBoq() {
    const box = $('boqBox'), rows = $('boqRows'); if (!ed) return;
    setTimeout(renderEdSym, 0); // v2.37: an owner, a NAP kind or a double LCP changes the symbol
    // v2.42.17: in a survey record's tabs, the accessories go to Accessories and the riser to AE to UG; a box's closure is in its own block
    const keys = edBoqKeys(), tabs = edTabsOn(), boxC = UG_BOXES.has(ed.element || 'Pole');
    if (ed.own0 === undefined) ed.own0 = ed.mode === 'new' ? null : String((ed.boq && ed.boq.owner) || ''); // beta 4.3: the owner the record was opened with (null: a pole being made)
    // v2.42.17: an existing GT pole is Globe's: its owner is Globe (set by itself; another type takes it away again)
    if (keys.includes('owner') && typePrefix(ed.type) === 'GT' && !ed.boq.owner && (ed.mode !== 'new' || ed.typeSet)) { ed.boq.owner = 'Globe'; ed.ownerAuto = true; } // (beta 4.1: a new record starts with no owner)
    else if (ed.ownerAuto && ed.boq.owner === 'Globe' && (typePrefix(ed.type) !== 'GT' || !keys.includes('owner'))) { delete ed.boq.owner; ed.ownerAuto = false; }
    // beta 4.3 (MarkT): with one owner in the list a new pole starts with it (a tap takes it off again, and it stays off); with more, the user chooses
    if (keys.includes('owner') && ed.mode === 'new' && !ed.ownerOne) { ed.ownerOne = true; if (!ed.boq.owner) { const L = ownerChoices(); if (L.length === 1) { ed.boq.owner = L[0]; ed.ownerOnly = true; } } }
    if (isOdn() && ed.element === 'ODF' && ed.mode === 'new' && !ed.odnApc) { ed.odnApc = true; if (!ed.boq.conn) ed.boq.conn = 'APC'; } // ((beta 7.72, the owner: the ODN ODF uses APC) a new ODF record starts with it
    const own = edLoopOwn(), hwNow = edHw(); // v2.42.18: the cable hardware from the route (12C, telco arm)
    const hwRow = (h) => { const r = document.createElement('div'); r.className = 'boqrow'; r.dataset.k = 'hw'; const t = document.createElement('span'); t.className = 'lbl'; t.textContent = hasTelcoArm(edLoopRec()) ? `HARDWARE FOR THE CABLE · ${armName(edLoopRec()).toUpperCase()}` : 'HARDWARE FOR THE CABLE · FROM THE ROUTE'; r.appendChild(t);
      const ch = document.createElement('div'); ch.className = 'chips'; h.items.forEach(([i, q, sz]) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = `${sz.split(' · ')[0]}: ${i} ×${q}`; c.setAttribute('aria-pressed', 'true'); c.disabled = true; ch.appendChild(c); }); r.appendChild(ch);
      const n = document.createElement('p'); n.className = 'hint'; n.style.margin = '4px 0 0'; n.textContent = hasTelcoArm(edLoopRec()) ? `${armName(edLoopRec()).replace(/^./, (c) => c.toUpperCase())} on the pole: no pole clamps for the cable, also at an end or a corner; the guys\u2019 clamps are the pole owner\u2019s. Counted in the BOQ and the quantities.` : 'Light cable 12C on this pole: 2 retractors and 2 span clamps (1 + 1 at its end); no pole clamps for the 12C, its guys or its arm. Counted in the BOQ and the quantities.'; r.appendChild(n); return r; };
    const shown = keys.filter((k) => !(boxC && (k === 'clo' || k === 'cloSt'))), host = (k) => (!tabs ? rows : ACC_KEYS.has(k) ? $('boqRowsAcc') : UG_KEYS.has(k) ? $('boqRowsUg') : rows);
    box.hidden = !shown.filter((k) => host(k) === rows).length; rows.innerHTML = ''; $('boqRowsAcc').innerHTML = ''; $('boqRowsUg').innerHTML = '';
    ed.boq = ed.boq || {};
    const ro = ed.lock === 'closed';
    shown.forEach((k) => {
      const rows = host(k);
      const row = document.createElement('div'); row.className = 'boqrow'; row.dataset.k = k;
      const l = document.createElement('span'); l.className = 'lbl'; l.textContent = BOQ_LABEL[k]; row.appendChild(l);
      const chips = document.createElement('div'); chips.className = 'chips'; chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', BOQ_LABEL[k]); chips.dataset.k = k;
      const opts = ((k === 'owner' ? ownerChoices() : boqList(k)) || []).slice(); // (v2.37: the pole-to-pole guy's pole has no list; v2.43.0: owners in the user's order)
      if (ed.boq[k] && !opts.includes(ed.boq[k]) && !BOQ_MULTI.has(k)) opts.push(ed.boq[k]); // a value from another phone's list (v2.41: not the joined value of a multiple choice, e.g. "GCA + DEG")
      const other = async () => {
        let v = await promptText('Pole owner', `Whose pole is it? It is kept on this ${DEV} for the next poles (your admin can add owners for everyone).`, 'e.g. SKYCABLE');
        v = String(v || '').trim().replace(/\s+/g, ' ').slice(0, 30); if (!v) { renderBoq(); return; }
        if (!boqOwners().some((x) => x.toLowerCase() === v.toLowerCase())) { S.myOwners = (S.myOwners || []).concat(v).slice(-20); persist(); }
        ed.boq.owner = boqOwners().find((x) => x.toLowerCase() === v.toLowerCase()) || v; ed.boqTouched = true; renderBoq(); foldSum();
      };
      if (BOQ_MULTI.has(k)) { // v2.29: several at once (guying): each chip on or off
        const cur = new Set(String(ed.boq[k] || '').split(' + ').filter(Boolean));
        cur.forEach((v) => { if (!opts.includes(v)) opts.push(v); });
        opts.forEach((v) => {
          const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = v; c.setAttribute('aria-pressed', String(cur.has(v))); c.disabled = ro;
          c.addEventListener('click', () => { if (cur.has(v)) cur.delete(v); else cur.add(v); ed.boq[k] = opts.filter((x) => cur.has(x)).join(' + '); if (!ed.boq[k]) delete ed.boq[k]; if (k === 'guy' && !/pole.?to.?pole/i.test(ed.boq.guy || '')) delete ed.boq.p2p; ed.boqTouched = true; renderBoq(); foldSum(); });
          chips.appendChild(c);
        });
        row.appendChild(chips); rows.appendChild(row); return;
      }
      if (k === 'p2p') { // v2.37: the pole the pole-to-pole guy goes to (a head guy is drawn there too): the nearest poles first
        const here = pinMap ? (() => { const c = pinMap.getCenter(); return { lat: c.lat, lon: c.lng }; })() : null;
        const list = projPoints().filter((q) => q.id !== ed.id && elemOf(q) === 'Pole').map((q) => ({ q, d: here ? haversine(here, q) : 0 })).sort((a, b) => a.d - b.d).slice(0, 12);
        const sel = document.createElement('select'); sel.className = 'boqsel'; sel.dataset.k = k; sel.setAttribute('aria-label', BOQ_LABEL[k]); sel.disabled = ro;
        sel.add(new Option('— choose the pole —', '', false, !ed.boq.p2p)); list.forEach(({ q, d }) => sel.add(new Option(`${q.poleId || '(no ID)'} · ${Math.round(d)} m`, q.id, false, ed.boq.p2p === q.id)));
        if (ed.boq.p2p && !list.some(({ q }) => q.id === ed.boq.p2p)) { const t = points.find((x) => x.id === ed.boq.p2p); sel.add(new Option(t ? t.poleId || '(no ID)' : '(deleted pole)', ed.boq.p2p, false, true)); }
        sel.addEventListener('change', () => { if (sel.value) ed.boq.p2p = sel.value; else delete ed.boq.p2p; ed.boqTouched = true; renderBoq(); foldSum(); });
        row.appendChild(sel); rows.appendChild(row); return;
      }
      if (k === 'mloopM') return; // v2.42.18: the loop's length is in the loop's row
      if (k === 'ownerName') { // v2.42.18: the owner's name: the coop of an electric pole; another owner's own name, filled in
        const o = String(ed.boq.owner || '').trim(), elec = isElecOwner(o); if (!o) return;
        if (elec && !ro) coopOnly(); // beta 4.3: one coop offered for this pole: it is set to start with
        l.textContent = elec ? 'OWNER NAME · THE COOP OR POWER COMPANY' : 'OWNER NAME';
        const inp = document.createElement('input'); inp.type = 'text'; inp.className = 'boqsel'; inp.dataset.k = k; inp.maxLength = 40; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'characters'); inp.setAttribute('aria-label', 'Owner name');
        inp.placeholder = elec ? 'e.g. DLPC' : o; inp.value = ed.boq.ownerName || (elec ? '' : o); inp.disabled = ro;
        inp.addEventListener('input', () => { const v = inp.value.trim().replace(/\s+/g, ' ').toUpperCase().slice(0, 40); if (v && v !== o) ed.boq.ownerName = v; else delete ed.boq.ownerName; ed.boqTouched = true; foldSum(); edRefreshSoon(); if (elec) fillCoopChips(); }); // (beta 3.8: typing finds any coop)
        inp.addEventListener('change', () => renderBoq());
        row.appendChild(inp);
        if (elec) { // beta 3.8: the town the list is for (and Get the road pack), the town's coops, More coops; no text under them
          const pl = document.createElement('div'); pl.className = 'coopplace'; row.appendChild(pl);
          chips.classList.add('coopchips'); chips.dataset.ro = ro ? '1' : ''; row.appendChild(chips);
          rows.appendChild(row); fillCoopChips(); return;
        }
        rows.appendChild(row); return;
      }
      if (k === 'clamp' && hwNow && hwNow.noClamp) { // (2.44.9: also when a clamp type was given) // v2.42.18: no pole clamp on this pole: no size
        const n = document.createElement('p'); n.className = 'hint'; n.style.margin = '2px 0 0'; n.textContent = hasTelcoArm(edLoopRec()) ? `Not needed: no pole clamp for the cable on the ${armName(edLoopRec())}.` : 'Not needed: no pole clamp on this pole (Light cable 12C only).';
        row.appendChild(n); rows.appendChild(row); return;
      }
      if (k === 'mloop') { // v2.42.18: the loop and its length: 10, 12, 15 or 20 m (by default the cable's)
        const def = edLoopDef(), cab = edLoopCab(), cur = +ed.boq.mloopM || 0, asb = svPurpose() === 'As-built', cabNm = CAB[cab] ? CAB[cab].short : 'pole loop';
        let autoHere = false;
        if (!own && (!ed.boq.mloop || ed.boq.mloop === 'No') && svPurpose() === 'As-plan') autoHere = autoLoops(projPoints().map((q) => (q.id === ed.id ? { ...q, boq: {} } : q)), routeModel()).has(ed.id);
        ed.autoLoop = autoHere;
        const has = !!own || loopYes(ed.boq) || (autoHere && ed.boq.mloop !== 'No'), len = cur || def;
        l.textContent = own ? `${BOQ_LABEL[k]} · WITH THE ${own === 'entrance' ? 'ENTRANCE' : own.toUpperCase()}` : asb ? `${BOQ_LABEL[k]} · REQUIRED` : autoHere ? `${BOQ_LABEL[k]} · ADDED BY THE APP` : BOQ_LABEL[k];
        if (asb && !own) row.classList.toggle('need', !ed.boq.mloop);
        LOOP_LENS.forEach((v) => {
          const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = `${v} m`; c.setAttribute('aria-pressed', String(has && len === v && ed.boq.mloop !== 'No')); c.disabled = ro;
          c.addEventListener('click', () => {
            if (c.getAttribute('aria-pressed') === 'true' && !own && !(autoHere && !ed.boq.mloop)) { delete ed.boq.mloop; delete ed.boq.mloopM; } // tapped again: no loop here
            else { if (!own) ed.boq.mloop = 'Yes'; if (v === def) delete ed.boq.mloopM; else ed.boq.mloopM = String(v); }
            ed.boqTouched = true; renderBoq(); foldSum();
          });
          chips.appendChild(c);
        });
        if (!own) { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = 'No loop'; /* (v2.42.26: in an As-Plan too) */ c.setAttribute('aria-pressed', String(ed.boq.mloop === 'No')); c.disabled = ro;
          c.addEventListener('click', () => { if (ed.boq.mloop === 'No') delete ed.boq.mloop; else { ed.boq.mloop = 'No'; delete ed.boq.mloopM; } ed.boqTouched = true; renderBoq(); foldSum(); }); chips.appendChild(c); }
        row.appendChild(chips);
        const n = document.createElement('p'); n.className = 'hint'; n.style.margin = '4px 0 0';
        n.textContent = own ? `A pole with a${/^[aeiou]/i.test(own) ? 'n' : ''} ${own} has its own loop: counted in the BOQ, the quantities and the PMI, and drawn on the plan. ${def} m here by default (${cabNm}); tap another length if it is longer.`
          : autoHere && ed.boq.mloop === 'No' ? `No loop marked here. The plan still puts one on this pole for the cable's spacing (${loopRule}), ${def} m (${cabNm}).`
          : autoHere ? `No loop set here: the plan puts one on this pole (${loopRule}), ${def} m (${cabNm}). Tap a length to set the loop yourself.`
          : asb ? `Required in an As-Built: the loop's length, or No loop. ${def} m by default here (${cabNm}).` : `${def} m by default here (${cabNm}). Tap a length to put a loop on this pole, or No loop.`;
        row.appendChild(n); rows.appendChild(row);
        if (hwNow && hwNow.items.length) rows.appendChild(hwRow(hwNow));
        return;
      }
      if (k === 'mloop' && own) { // v2.42.17: a hybrid closure, a dummy NAP or a riser on the pole: it has its loop (nothing to tap)
        l.textContent = `${BOQ_LABEL[k]} · WITH THE ${own.toUpperCase()}`;
        const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = `MLoop ${mloopLen()} m`; c.setAttribute('aria-pressed', 'true'); c.disabled = true; chips.appendChild(c); row.appendChild(chips);
        const n = document.createElement('p'); n.className = 'hint'; n.style.margin = '4px 0 0'; n.textContent = `A pole with a hybrid closure, a dummy NAP or a riser has its own loop (${mloopLen()} m, aerial): counted in the BOQ, the quantities and the PMI, and drawn on the plan. Nothing to tap.`; row.appendChild(n);
        rows.appendChild(row); return;
      }
      if (k === 'mloop' && svPurpose() === 'As-built') { // v2.42.16: required in an As-Built: MLoop or No loop (tap the chosen one again to clear)
        l.textContent = `${BOQ_LABEL[k]} · REQUIRED`; row.classList.toggle('need', !ed.boq.mloop);
        [['Yes', `MLoop ${mloopLen()} m`], ['No', 'No loop']].forEach(([v, t]) => {
          const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = t; c.setAttribute('aria-pressed', String(v === 'Yes' ? loopYes(ed.boq) : ed.boq.mloop === 'No')); c.disabled = ro;
          c.addEventListener('click', () => { if (c.getAttribute('aria-pressed') === 'true') delete ed.boq.mloop; else ed.boq.mloop = v; ed.boqTouched = true; renderBoq(); foldSum(); });
          chips.appendChild(c);
        });
        row.appendChild(chips); rows.appendChild(row); return;
      }
      if (k === 'mloop' && !ed.boq.mloop && svPurpose() === 'As-plan') { // v2.42.16: where the plan gets a loop from the app, say so
        const LA = autoLoops(projPoints().map((q) => (q.id === ed.id ? { ...q, boq: {} } : q)), routeModel());
        ed.autoLoop = LA.has(ed.id);
        if (LA.has(ed.id)) { l.textContent = `${BOQ_LABEL[k]} · ADDED BY THE APP`; const n = document.createElement('p'); n.className = 'hint'; n.style.margin = '4px 0 0'; n.textContent = 'No loop set here: the plan puts one on this pole (72C every 250–300 m, 12C every 450–500 m). Tap MLoop to set it yourself.'; setTimeout(() => row.appendChild(n), 0); }
      } else if (k === 'mloop') ed.autoLoop = false;
      if (k === 'ground') { // v2.42.26: grounding answered Yes or No (tap the chosen one again to clear)
        [['Yes', 'Grounding'], ['No', 'No grounding']].forEach(([v, t]) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = t; c.setAttribute('aria-pressed', String(ed.boq.ground === v)); c.disabled = ro;
          c.addEventListener('click', () => { if (ed.boq.ground === v) delete ed.boq.ground; else ed.boq.ground = v; ed.boqTouched = true; renderBoq(); foldSum(); }); chips.appendChild(c); });
        row.appendChild(chips);
        /* ((stage 36, item 135) where the plan grounds this pole by itself (Plan style › Automatic grounding, an As-Plan), said: as the loop the app adds) */
        if (!groundYes(ed.boq) && svPurpose() === 'As-plan' && plStyle().gnd.auto) { let here = false; try { here = gndAuto(projPoints().map((q) => (q.id === ed.id ? { ...q, boq: { ...(q.boq || {}), ground: '' } } : q)), routeModel()).has(ed.id); } catch (e) { here = false; }
          if (here) { if (ed.boq.ground !== 'No') l.textContent = `${BOQ_LABEL[k]} · ADDED BY THE APP`; const n = document.createElement('p'); n.className = 'hint'; n.style.margin = '4px 0 0';
            n.textContent = ed.boq.ground === 'No' ? `No grounding here: the plan grounds another pole for the cable's spacing (${gndRule()}).` : `No grounding set here: the plan puts one on this pole (${gndRule()}; Plan style › Automatic grounding). Tap Grounding to set it yourself, or No grounding to keep it off this pole.`; row.appendChild(n); } }
        rows.appendChild(row); return;
      }
      if (k === 'mloop' || k === 'ground' || k === 'riser') { // v2.29: one chip, on or off (v2.37: grounding and riser too)
        const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = k === 'mloop' ? `MLoop ${mloopLen()} m` : k === 'ground' ? 'Grounding' : 'Riser'; c.setAttribute('aria-pressed', String(k === 'mloop' ? loopYes(ed.boq) : !!ed.boq[k])); c.disabled = ro;
        c.addEventListener('click', () => { if (k === 'mloop' ? loopYes(ed.boq) : ed.boq[k]) delete ed.boq[k]; else ed.boq[k] = 'Yes'; ed.boqTouched = true; renderBoq(); foldSum(); });
        chips.appendChild(c); row.appendChild(chips); if (k === 'riser' && (ed.boq.riser || riserAuto({ id: ed.id }))) riserDetUi(row, ro); rows.appendChild(row); return; // ((stage 11, riser detail) a riser pole: its detail on the plan)
      }
      if (opts.length > 4) { // v2.28: a long list is a dropdown
        // v2.41: the clamp sizes this user picks most come first (a chip each, and at the top of the list), learnt on this phone
        const often = k === 'clamp' ? Object.entries(S.clampUse || {}).filter(([v, n]) => n > 0 && opts.includes(v)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([v]) => v) : [];
        const sel = document.createElement('select'); sel.className = 'boqsel'; sel.dataset.k = k; sel.setAttribute('aria-label', BOQ_LABEL[k]); sel.disabled = ro;
        sel.add(new Option('— none —', '', false, !ed.boq[k]));
        if (often.length) { const g1 = document.createElement('optgroup'), g2 = document.createElement('optgroup'); g1.label = 'Your most used'; g2.label = 'All sizes'; often.forEach((v) => g1.appendChild(new Option(v, v))); opts.forEach((v) => g2.appendChild(new Option(v, v))); sel.append(g1, g2); sel.value = ed.boq[k] || ''; }
        else opts.forEach((v) => sel.add(new Option(v, v, false, ed.boq[k] === v)));
        if (k === 'owner' && !ro) sel.add(new Option('+ Other…', '__other'));
        const pick = (v) => { ed.boq[k] = v; ed.boqTouched = true; if (k === 'clo') { delete ed.boq.cloAuto; delete ed.boq.cloCef; } /* (v2.42.24: chosen by hand) */ if (k === 'clamp' && v) { S.clampUse = { ...(S.clampUse || {}) }; S.clampUse[v] = (S.clampUse[v] || 0) + 1; persist(); } renderBoq(); foldSum(); };
        sel.addEventListener('change', () => { if (sel.value === '__other') { other(); return; } pick(sel.value); });
        if (often.length && !ro) { const qc = document.createElement('div'); qc.className = 'chips often'; often.forEach((v) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = v; c.setAttribute('aria-pressed', String(ed.boq[k] === v)); c.title = 'One of your most used sizes'; c.addEventListener('click', () => pick(ed.boq[k] === v ? '' : v)); qc.appendChild(c); }); row.appendChild(qc); }
        row.appendChild(sel); rows.appendChild(row); return;
      }
      opts.forEach((v) => {
        const c = document.createElement('button'); c.type = 'button'; c.className = 'chip small'; c.textContent = v; c.setAttribute('aria-pressed', String(ed.boq[k] === v)); c.disabled = ro || (k === 'odf' && !!ed.cefOdf); // ((beta 7.61, D) set in the site's CEF plan
        c.addEventListener('click', () => { ed.boq[k] = ed.boq[k] === v ? '' : v; if (k === 'owner' && !isElecOwner(ed.boq.owner)) delete ed.boq.ownerName; if (k === 'clo') { delete ed.boq.cloAuto; delete ed.boq.cloCef; } ed.boqTouched = true; renderBoq(); foldSum(); }); // (v2.42.18: an owner other than electric names itself)
        chips.appendChild(c);
      });
      if (k === 'owner' && !ro) {
        const o = document.createElement('button'); o.type = 'button'; o.className = 'chip small'; o.textContent = '+ Other';
        o.addEventListener('click', other);
        chips.appendChild(o);
      }
      row.appendChild(chips); rows.appendChild(row);
    });
    { const row = shown.includes('napType') ? host('napType').querySelector('[data-k="napType"].boqrow') : null; if (row) { const h = document.createElement('p'); h.className = 'hint oldbox'; row.appendChild(h); boxOldRow(h, 'napType'); } } // ((beta 7.72, ODN) a NAP pin of a kind no longer offered)
    renderPlanLine(keys, ro);
    edRefreshSoon(); // v2.42.17: the tabs' ✓ and counts, the line of what is set
  }
  /* v2.26.1: the As-Built follows the As-Plan. With the As-Plan KMZ as the project's reference, the record shows the planned
     element (same ID, else the nearest of its kind within 15 m) and a new record starts with its planned sizes and status. */
  function renderPlanLine(keys, ro) {
    const pn = $('boqPlan'), pb = $('boqUsePlan'), pl = ed && !ed.acc ? ed.plan : null, m = ed && ed.planHit;
    pn.hidden = !pl || !keys.length; pb.hidden = true; pn.classList.remove('warn');
    if (pn.hidden) return;
    if (m) {
      const plan = boqText({ boq: boqPick(m.r.boq, keys) }), now = boqText({ boq: boqPick(ed.boq, keys) }), differs = plan !== now;
      pn.textContent = `As-Plan ${m.r.poleId || m.r.element}${m.by === 'near' ? ` (${fmtDist(m.d)} from the pin)` : m.d > PLAN_NEAR_M ? ` (same ID, ${fmtDist(m.d)} from the pin)` : ''}: ${boqText(m.r) || 'no size in the plan'}${!differs && ed.boqFromPlan && !ed.boqTouched ? ' · filled in from the plan: change what was built differently' : differs ? ' · built differs from the plan' : ''}`;
      pn.classList.toggle('warn', differs); pb.hidden = !differs || ro || !plan;
    } else if (pl.none) pn.textContent = 'Load the As-Plan KMZ as this project\u2019s reference (Projects \u2192 KMZ on the project\u2019s card): each element then starts with its planned sizes, and the BOQ shows planned against built.';
    else if (!pl.recs.length) pn.textContent = `The reference \u201c${pl.name}\u201d has no G-eSAA sizes: load the As-Plan KMZ exported by G-eSAA (v2.26 or later) as the reference.`;
    else pn.textContent = `Not in the As-Plan: no planned ${(ed.element || 'Pole').toLowerCase()} with this ID or within ${PLAN_NEAR_M} m of the pin.`;
  }
  $('boqUsePlan').addEventListener('click', () => { if (!ed || !ed.planHit) return; ed.boq = { ...ed.boq, ...boqPick(ed.planHit.r.boq, edBoqKeys()) }; edBoqKeys().forEach((k) => { if (!ed.planHit.r.boq[k]) delete ed.boq[k]; }); ed.boqTouched = true; ed.boqFromPlan = true; renderBoq(); foldSum(); });
  /** The planned element of the open As-Built record: same ID (a painted pole ID), else the nearest of its kind within PLAN_NEAR_M. */
  function planMatch() {
    const pl = ed && ed.plan; if (!pl || !pl.recs.length || !pinMap) return null;
    const el = ed.element || 'Pole', id = $('poleId').value.trim().toUpperCase(), same = pl.recs.filter((r) => r.element === el);
    const c = pinMap.getCenter(), here = { lat: c.lat, lon: c.lng };
    const byId = id.length > 4 && !PP_RE.test(id) && !/[-_]$/.test(id) ? same.find((r) => String(r.poleId).toUpperCase() === id) : null;
    if (byId) return { r: byId, d: haversine(here, byId), by: 'id' };
    let best = null;
    same.forEach((r) => { const d = haversine(here, r); if (d <= PLAN_NEAR_M && (!best || d < best.d)) best = { r, d, by: 'near' }; });
    return best;
  }
  function applyPlan() {
    if (!ed || ed.acc || !ed.plan) return;
    const m = planMatch(), was = ed.planHit, moved = (m && m.r) !== (was && was.r);
    ed.planHit = m;
    if (ed.mode === 'new' && !ed.boqTouched && moved) {
      if (m) {
        const want = m.r.status === 'Proposed' || m.r.status === 'New' ? 'New' : 'Existing'; // a proposed element of the plan is a new one in the As-Built
        if (!ed.stTouched && ed.status !== want && svStatuses(ed.element || 'Pole').includes(want)) { ed.status = want; applyElement(); if (want === 'New' && (ed.element || 'Pole') === 'Pole' && ed.type !== globeType()) setPoleType(globeType(), true); }
        { const b = { ...m.r.boq }; delete b.owner; delete b.ownerName; ed.boq = b; } ed.boqFromPlan = true; // (beta 4.1: the owner and its name are not filled in by themselves)
      } else if (ed.boqFromPlan) { ed.boq = {}; ed.boqFromPlan = false; }
      renderAttach(); // v2.42.4: the NAP / closure ticked on the pole get their kind and status again (the plan's sizes dropped them)
    }
    renderBoq(); foldSum();
  }
  $('odfSel').addEventListener('change', (e) => { ed.odf = e.target.value; applyElement(); });
  $('svStatus').addEventListener('change', (e) => {
    if (!ed) return;
    const was = ed.status; ed.status = e.target.value; ed.stTouched = true;
    if (ed.status === 'New' && was !== 'New' && (ed.element || 'Pole') === 'Pole' && ed.type !== globeType()) setPoleType(globeType()); // v2.27: a new pole is a Globe pole (changeable)
    // a new pole switched to / from Proposed: PP-0001 numbering, or back to the type prefix (an ID read from the pole stays)
    if (ed.mode === 'new' && ed.element === 'Pole' && (was === 'Proposed') !== (ed.status === 'Proposed')) {
      const id = $('poleId').value.trim().toUpperCase();
      if (!ed.idTouched || !id || PP_RE.test(id) || ed.status === 'Proposed') { $('poleId').value = suggestId('Pole', ed.type); ed.idTouched = false; }
    }
    applyElement(); checkDup(); checkFormat();
    if (ed.status === 'Proposed' && was !== 'Proposed' && !(ed.marks || []).some((m) => m.k === 'pole')) toast('Tap the photo, then ⊥ Pole model, to show where the new pole goes', 4500);
  });
  /* pole details list */
  function renderDetails() {
    const box = $('svDetails'); if (!ed) return; box.innerHTML = '';
    const ro = ed.lock === 'closed'; // a completed PAT: the details are shown, not changed
    (ed.details || []).forEach((d, i) => {
      const row = document.createElement('div'); row.className = 'pdrow';
      const t = document.createElement('span'); t.className = 't'; t.textContent = d.item;
      const mk = (txt, lbl, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = txt; b.setAttribute('aria-label', lbl); b.addEventListener('click', fn); return b; };
      const q = document.createElement('b'); q.textContent = String(d.qty); q.setAttribute('aria-label', `${d.qty} pc${d.qty === 1 ? '' : 's'}`); // compact chip (v2.15): Transformer − 1 + ×
      // at 1 pc the minus removes the item (×), so each chip needs only two buttons
      if (ro) row.append(t, q);
      else row.append(t, mk(d.qty > 1 ? '−' : '×', d.qty > 1 ? `One ${d.item} less` : `Remove ${d.item}`, () => { const arm = !!armOnPole({ details: [d] }); if (d.qty > 1) d.qty -= 1; else ed.details.splice(i, 1); renderDetails(); if (arm && !ed.acc) renderBoq(); }), q, // (beta 6.3: an arm taken off: the hardware again)
        mk('+', `One ${d.item} more`, () => { d.qty = Math.min(99, d.qty + 1); renderDetails(); }));
      box.appendChild(row);
    });
    const sel = $('svDetailAdd'), have = new Set((ed.details || []).map((d) => d.item));
    sel.innerHTML = '<option value="">+ Add detail</option>';
    const elec = (ed.element || 'Pole') === 'Pole' && ELEC_TYPES.has(typePrefix(ed.type)); // v2.42.1: an electric pole: Transformer and Telco arm only
    [...new Set([...(elec ? ELEC_DETAIL_ITEMS : detailItems()), ...EXIST_ARM_ITEMS, ...(elec ? [] : S.myDetails || [])])].filter((x) => !have.has(x)).forEach((x) => sel.add(new Option(x, x))); // (beta 6.3: + the existing arms)
    if (!elec) sel.add(new Option('Other…', '__other'));
    sel.hidden = elec && sel.options.length < 2; // both added: nothing left to add
  }
  $('svDetailAdd').addEventListener('change', async (e) => {
    if (!ed) return;
    let v = e.target.value; e.target.value = ''; if (!v) return;
    if (v === '__other') {
      v = await promptText('Pole detail', 'What else is on the pole? It is added with a count of 1; tap + for more.', 'e.g. Cable TV amplifier');
      if (!v) return; v = v.trim().slice(0, 40);
      if (!detailItems().includes(v) && !(S.myDetails || []).includes(v)) { S.myDetails = (S.myDetails || []).concat(v).slice(-20); persist(); }
    }
    ed.details = ed.details || [];
    const have = ed.details.find((d) => d.item.toLowerCase() === v.toLowerCase());
    if (have) have.qty = Math.min(99, have.qty + 1); else ed.details.push({ item: v, qty: 1 });
    renderDetails(); if (!ed.acc && armOnPole({ details: [{ item: v }] })) renderBoq(); // (beta 6.3: an arm on the pole: no pole clamps, its hardware)
  });

  function nextPhotoLabel() {
    if (!ed.photos.length) return 'Overview';
    const used = new Set(ed.photos.map((p) => p.label));
    const cands = ed.element === 'Pole' ? ['Pole tag', ed.mloop && 'MLoop', ed.nap && 'NAP', ed.closure && 'Closure'] : [ed.element];
    for (const c of cands) if (c && !used.has(c)) return c;
    return 'Detail';
  }
  async function renderAccPhotos() {
    const box = $('accPhotos'); box.innerHTML = '';
    box.closest('.group').hidden = !ed.photos.length; // v2.13: only records from older versions have element photos
    ed.photos.forEach((p, i) => {
      const cell = document.createElement('div'); cell.className = 'ph';
      const img = document.createElement('img'); img.alt = p.label;
      thumbUrl(p.pid).then((u) => { img.src = u; });
      img.addEventListener('click', () => showPhoto(p.pid, `${$('poleId').value || ''} · ${p.label || ''}`));
      const sel = document.createElement('select'); sel.setAttribute('aria-label', 'Photo label');
      const labels = PHOTO_LABELS.includes(p.label) ? PHOTO_LABELS : PHOTO_LABELS.concat(p.label);
      sel.innerHTML = labels.map((l) => `<option${l === p.label ? ' selected' : ''}>${C.xmlEsc(l)}</option>`).join('');
      sel.addEventListener('change', () => { p.label = sel.value; }); sel.disabled = ed.lock === 'closed';
      const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Remove photo');
      x.hidden = ed.lock === 'closed' || (ed.lock === 'carried' && !ed.pending[p.pid]); // v2.16: recorded photos stay
      x.addEventListener('click', () => {
        ed.photos.splice(i, 1);
        if (ed.pending[p.pid]) delete ed.pending[p.pid]; else ed.removed.push(p.pid);
        renderAccPhotos();
      });
      cell.append(img, x, sel); box.appendChild(cell);
    });
    const add = document.createElement('button'); add.type = 'button'; add.className = 'ph add'; add.textContent = '+ Add photo';
    add.addEventListener('click', () => openCamera('add'));
    if (ed.lock !== 'closed') box.appendChild(add);
  }
  function addEdPhoto(blob, meta) {
    if (!ed.acc) { // beta 3.5: one more photo of the pin
      const pid = uid(), has = new Set((ed.photos || []).map((x) => x.label));
      ed.photos.push({ pid, label: (ed.element || 'Pole') === 'Pole' && !has.has('Pole tag') ? 'Pole tag' : 'Detail', ...meta }); ed.pending[pid] = blob;
      // beta 5.9: from the camera (still open for the next one): prepared when the phone is idle, and the record's photos drawn once it closes
      if (stack[stack.length - 1] === 'camera') { ed.svStale = true; idle(() => { if (ed && ed.pending[pid] === blob) prepImages(blob); }); return pid; }
      prepImages(blob); renderSvPhotos(); toast('Photo added — tap Save to keep it'); return pid;
    }
    const pid = uid(); ed.photos.push({ pid, label: nextPhotoLabel(), ...meta }); ed.pending[pid] = blob; prepImages(blob);
    renderAccPhotos(); toast('Photo added — set its label under the picture');
  }

  /* Deficiency workflow: FOUND at PAT (inspector) → RECTIFIED by the contractor (after photo or Mark rectified)
     → VERIFIED or REJECTED by the inspecting company at FAT. Notes (N) are informational and need no rectification. */
  function renderDefs() {
    const list = $('defList'); list.innerHTML = '';
    const open = openCount({ defs: ed.defs }), total = counting({ defs: ed.defs }).length, ver = counting({ defs: ed.defs }).filter((d) => d.status === 'Verified').length;
    const st = $('defStatus');
    st.textContent = !total ? (ed.defs.length ? 'Notes only' : 'No deficiency') : open ? `${open} open` : ver === total ? 'All verified' : 'All rectified';
    st.className = 'pill ' + (!total ? 'ok' : open ? 'bad' : ver === total ? 'ver' : 'rect');
    const stage = pmeta().stage || 'PAT', insp = canRecord();
    $('addDefBtn').hidden = !insp || !$('defPanel').hidden;
    $('defRoleHint').hidden = insp;
    $('defRoleHint').textContent = `Deficiencies are added and verified by ${pol().owner || 'the admin company'}. You can add after photos and mark items rectified.`;
    ed.defs.forEach((d, i) => {
      const stt = defStatusOf(d);
      const card = document.createElement('div'); card.className = 'defcard' + (stt === 'Rectified' ? ' rect' : stt === 'Verified' ? ' ver' : stt === 'Note' ? ' note' : '');
      const t = document.createElement('span'); t.className = 't'; sevInto(t, d, `${d.cat}: ${d.item}`);
      const s = document.createElement('span'); s.className = 's';
      const bits = [`Found ${d.stage || 'PAT'} ${fmtTime(d.foundAt)}${d.foundBy ? ' by ' + d.foundBy : ''}`];
      if (defDone(d)) bits.push(`Rectified ${d.fixedAt ? fmtTime(d.fixedAt) : ''}${d.fixedBy ? ' by ' + d.fixedBy : ''}${d.afterPid ? '' : ` · no after photo${noPhotoWhy(d) ? ': ' + noPhotoWhy(d) : ''}`}`);
      if (d.status === 'Verified') bits.push(`Verified ${d.verifiedAt ? fmtTime(d.verifiedAt) : ''}${d.verifiedBy ? ' by ' + d.verifiedBy : ''}`);
      if (d.reopened && d.reopened.length) { const r = d.reopened[d.reopened.length - 1]; bits.push(`Rejected ${fmtTime(r.at)}${r.by ? ' by ' + r.by : ''}${r.reason ? ': ' + r.reason : ''}`); }
      if (d.notes) bits.push(d.notes);
      s.textContent = bits.join(' · ');
      const tl = document.createElement('div'); tl.className = 'timeline';
      if (stt === 'Note') tl.innerHTML = '<span class="on">NOTE · no rectification needed</span>';
      else tl.innerHTML = `<span class="bad">1 FOUND</span><span class="${defDone(d) ? 'rect' : ''}">2 RECTIFIED</span><span class="${d.status === 'Verified' ? 'ver' : ''}">3 VERIFIED</span>`;
      card.append(t, s, tl);
      const th = document.createElement('div'); th.className = 'thumbs';
      const nth = (L, lab) => L.map((y, k) => [y.pid, L.length > 1 ? `${lab} ${k + 1}` : lab]); // beta 3.5: each stage's photos
      [...nth(defPh(d, 'found'), 'Defect'), ...(d.reopened || []).filter((q) => q.pid).map((q) => [q.pid, 'Rejected']), ...nth(defPh(d, 'after'), 'Rectified'), ...nth(defPh(d, 'verify'), 'Verified')].forEach(([pid, label]) => {
        if (!pid) return;
        const f = document.createElement('figure'); const im = document.createElement('img'); im.alt = label; thumbUrl(pid).then((u) => { im.src = u; });
        const c = document.createElement('figcaption'); c.textContent = label; f.append(im, c); th.appendChild(f);
        f.addEventListener('click', () => showPhoto(pid, `${$('poleId').value || ''} · ${d.item} · ${label}`));
      });
      if (th.childElementCount) card.appendChild(th);
      { const nf = defPh(d, 'found').length; if (nf > 1) { const n2 = document.createElement('span'); n2.className = 's'; n2.textContent = `As found · ${nf} photos`; card.appendChild(n2); } } // beta 3.5
      const rm = document.createElement('input'); rm.type = 'text'; rm.placeholder = 'Remarks (optional)'; rm.value = d.remarks || ''; rm.disabled = ed.lock === 'closed';
      rm.setAttribute('aria-label', 'Remarks'); rm.addEventListener('input', () => { d.remarks = rm.value; });
      card.appendChild(rm);
      const acts = document.createElement('div'); acts.className = 'acts';
      const mk = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; b.addEventListener('click', fn); acts.appendChild(b); };
      if (stt === 'Open') {
        mk('After photo', () => { ed.afterFor = d.id; ed.afterMore = false; openCamera('after'); }, 'primary');
        mk('Mark rectified', async () => { // B3: without a photo, a reason goes on the record
          const why = await askNoPhoto(d); if (why == null) return;
          d.status = 'Rectified'; d.fixedAt = new Date().toISOString(); d.fixedStage = stage; d.fixedBy = byLine(); d.noPhotoReason = why; renderDefs(); toast('Marked fixed, reason on the record');
        });
      } else if (stt === 'Rectified') {
        mk('Retake after photo', () => { ed.afterFor = d.id; ed.afterMore = false; openCamera('after'); });
        if (d.afterPid && defPh(d, 'after').length < PH_PIN_MAX) mk('+ After photo', () => { ed.afterFor = d.id; ed.afterMore = true; openCamera('after'); }); // beta 3.5: one more
        if (insp && stage === 'FAT') { // v2.42.4: fixes are accepted at the FAT only (in the cleanup a contractor could verify its own fix)
          mk('Verify', () => { d.status = 'Verified'; d.verifiedAt = new Date().toISOString(); d.verifiedBy = byLine(); d.verifyStage = stage; renderDefs(); }, 'primary');
          mk('Verify with photo', () => { ed.verifyFor = d.id; ed.verifyMore = false; openCamera('verify'); });
          mk('Reject', async () => {
            const reason = await promptText('Reject this rectification', `${d.cat}: ${d.item}. The item goes back to Open; say what is still wrong.`, 'e.g. cover still loose');
            if (reason == null) return;
            reopenDef(d, reason, stage); renderDefs();
          }, 'danger');
        } else if (d.fixedBy === byLine() || !d.afterPid) mk('Reopen', () => { defPh(d, 'after').forEach((y) => { if (ed.pending[y.pid]) delete ed.pending[y.pid]; else ed.removed.push(y.pid); }); undoFix(d); renderDefs(); }); // v2.42.4: not a rejection (beta 3.5: its photos)
      } else if (stt === 'Verified' && insp && stage === 'FAT') {
        if (d.verifyPid && defPh(d, 'verify').length < PH_PIN_MAX) mk('+ Verification photo', () => { ed.verifyFor = d.id; ed.verifyMore = true; openCamera('verify'); }); // beta 3.5: one more
        mk('Undo verification', () => { defPh(d, 'verify').forEach((y) => { if (ed.pending[y.pid]) delete ed.pending[y.pid]; else ed.removed.push(y.pid); }); undoAccept(d); renderDefs(); }); // v2.42.4: its photo goes too (beta 3.5: all of them)
      }
      if (insp && (d.stage || 'PAT') === stage) mk('Remove', () => {
        ed.defs.splice(i, 1);
        [d.pid, d.afterPid, d.verifyPid, ...(d.reopened || []).map((q) => q.pid), ...['xpids', 'xafter', 'xverify'].flatMap((k) => (d[k] || []).map((y) => y.pid))].filter(Boolean).forEach((pid) => {
          if (ed.defs.some((o) => o.pid === pid || o.afterPid === pid || o.verifyPid === pid || (o.reopened || []).some((q) => q.pid === pid))) return;
          if (ed.pending[pid]) delete ed.pending[pid]; else ed.removed.push(pid);
        });
        renderDefs();
      }, 'danger');
      if (ed.lock !== 'closed') card.appendChild(acts); // a completed PAT: no fix, verify or remove here (v2.16)
      list.appendChild(card);
    });
    if (ed.lock === 'closed') $('addDefBtn').hidden = true;
  }
  /** Back to Open: the rectified photo and dates move into the log, so the item shows no rectification until a new one is made. */
  /** v2.42.4: the contractor takes back its own fix: back to Open, not counted as a rejection (its photo is dropped). */
  function undoFix(d) { d.status = 'Open'; d.fixedAt = null; d.fixedStage = null; d.fixedBy = ''; d.afterPid = null; d.afterMeta = null; delete d.xafter; delete d.noPhotoReason; }
  /** v2.42.4: an acceptance taken back: back to Rectified, without the verification photo (it was shown as VERIFIED in the reports). */
  function undoAccept(d) { d.status = 'Rectified'; d.verifiedAt = null; d.verifiedBy = ''; d.verifyPid = null; d.verifyMeta = null; d.verifyStage = null; delete d.xverify; }
  function reopenDef(d, reason, stage) {
    (d.reopened = d.reopened || []).push({ at: new Date().toISOString(), by: byLine(), reason, stage, pid: d.afterPid || null, meta: d.afterMeta || null, fixedAt: d.fixedAt || null, fixedBy: d.fixedBy || '', ...(d.noPhotoReason ? { noPhotoReason: d.noPhotoReason } : {}), ...((d.xafter || []).length ? { x: d.xafter } : {}) });
    d.status = 'Open'; d.fixedAt = null; d.fixedStage = null; d.fixedBy = ''; d.afterPid = null; d.afterMeta = null; delete d.xafter; delete d.noPhotoReason;
  }
  function setAfterPhoto(blob, meta) {
    const d = ed.defs.find((x) => x.id === ed.afterFor); if (!d) return;
    if (ed.afterMore && d.afterPid) { ed.afterMore = false; const pid = uid(); ed.pending[pid] = blob; prepImages(blob); d.xafter = (d.xafter || []).concat([{ pid, label: 'Detail', ...meta }]); renderDefs(); toast('After photo added'); return; } // beta 3.5: one more
    if (d.afterPid) { if (ed.pending[d.afterPid]) delete ed.pending[d.afterPid]; else ed.removed.push(d.afterPid); }
    const pid = uid(); ed.pending[pid] = blob; prepImages(blob); d.afterPid = pid; d.afterMeta = meta; delete d.noPhotoReason; // (B3: the photo is there now)
    // The after photo is the evidence, so its capture time is the rectification time.
    if (d.status !== 'Verified') { d.status = 'Rectified'; d.fixedAt = meta.at; d.fixedStage = pmeta().stage || 'PAT'; d.fixedBy = meta.by || byLine(); }
    renderDefs(); toast('After photo added — item marked rectified');
  }
  function setVerifyPhoto(blob, meta) {
    const d = ed.defs.find((x) => x.id === ed.verifyFor); if (!d) return;
    if (ed.verifyMore && d.verifyPid) { ed.verifyMore = false; const pid = uid(); ed.pending[pid] = blob; prepImages(blob); d.xverify = (d.xverify || []).concat([{ pid, label: 'Detail', ...meta }]); renderDefs(); toast('Verification photo added'); return; } // beta 3.5: one more
    if (d.verifyPid) { if (ed.pending[d.verifyPid]) delete ed.pending[d.verifyPid]; else ed.removed.push(d.verifyPid); }
    const pid = uid(); ed.pending[pid] = blob; prepImages(blob); d.verifyPid = pid; d.verifyMeta = meta;
    d.status = 'Verified'; d.verifiedAt = meta.at; d.verifiedBy = meta.by || byLine(); d.verifyStage = pmeta().stage || 'PAT';
    renderDefs(); toast('Verification photo added — item verified');
  }
  /** Small text prompt (reject reason etc.). Resolves to the text, or null on Cancel. */
  function promptText(title, text, placeholder, initial, opt) { // (B3: opt: { ok: the button's word, empty: the error of an empty box, max: characters })
    opt = opt || {};
    $('promptTitle').textContent = title; $('promptText').textContent = text || '';
    const inp = $('promptInput'); inp.value = initial || ''; inp.placeholder = placeholder || '';
    if (opt.max) inp.maxLength = opt.max; else inp.removeAttribute('maxlength');
    const err = $('promptErr'); err.hidden = true; err.textContent = ''; inp.oninput = () => { err.hidden = true; };
    return new Promise((res) => {
      const done = (v) => { $('promptBox').hidden = true; yes.onclick = no.onclick = null; res(v); };
      const yes = $('promptYes'), no = $('promptNo'); yes.textContent = opt.ok || 'OK';
      yes.onclick = () => { const v = inp.value.trim(); if (!v) { if (opt.empty) { err.textContent = opt.empty; err.hidden = false; } inp.focus(); return; } done(opt.max ? v.slice(0, opt.max) : v); };
      no.onclick = () => done(null); inp.onkeydown = opt.enter ? (e) => { if (e.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return; e.preventDefault(); e.stopPropagation(); (e.key === 'Enter' ? yes : no).click(); } : null; // ((beta 7.82) opt.enter: a name of one line: Enter keeps it, Esc leaves)
      $('promptBox').hidden = false; setTimeout(() => inp.focus(), 50);
    });
  }

