  const setPl = (part, k, v) => { const cur = plStyle(); S.plStyle = { ...cur, [part]: { ...cur[part], [k]: v } }; persist(); renderStyle(); };
  const mmOf = (m) => (m / 1.1).toFixed(1);
  function plSummary() { // (2.45.1 / beta 6.9: + the span length allowance)
    const P = plStyle(), N = P.num, I = P.id, V = P.vic, Cl = P.clamp, Cb = P.cab, ct = S.exp.dxfClampType !== false;
    return `Clamp types: ${ct ? `${{ label: 'in the pole label', tag: 'a tag beside the pole', callout: 'a callout (leader line)' }[Cl.place]}${Cl.place !== 'label' ? ` (${Cl.pos === 'auto' ? 'auto place' : { up: 'above', down: 'below', left: 'left', right: 'right' }[Cl.pos]}, ${Cl.h} m${Cl.box ? ', boxed' : ''})` : ''}, ${Cl.color ? colName(Cl.color) : 'by layer'}` : 'off (sizes only)'}; 12C hardware ${Cl.hw ? 'shown' : 'hidden'} · Cable labels: ${Cb.on ? `${Cb.per === 1 ? 'one' : `up to ${Cb.per}`} for each cable in a grid, ${Cb.h ? `${Cb.h} m` : 'height by the poles\u2019 spacing'}, reading ${runLbl(cabWords('F72'), 1) || 'nothing'}` : 'off'} · Pole ID (Tidy): ${{ auto: 'CC over 123456, CC-123456 where it needs room', stack: 'CC over 123456', line: 'CC-123456' }[P.pole.idForm]} · Cables between points: ${Cb.route === 'straight' ? 'straight from point to point' : 'follow the road'} · Span length allowance: ${alTxt((pmeta().links || []).map((q) => ({ al: q[4] })))} · Crowded places: ${P.crowd.auto ? `Auto (labels moved up to ${P.crowd.move} m${P.crowd.leader ? ' with a line' : ''}, then down to ${P.crowd.min} % of their size; street names ${P.crowd.streets === 'fixed' ? 'kept in place' : 'slide along their road'})` : 'off (as before)'}, landmark names ${{ room: 'where there is room', always: 'always', hide: 'hidden' }[P.crowd.marks]} · Tower: its name and ID ${P.site.name === 'on' ? 'on the tower, its lat / long under it' : P.site.name === 'bottom' ? 'under it, its lat / long under the name' : `at its ${P.site.name}, its lat / long under the name`}, ${P.site.move === 'point' ? 'kept at its point' : `moved aside in its sheet when it covers details${P.site.arrow ? `, a curved arrow to its point (${P.site.acol ? (P.site.acol === 7 ? 'white; black on the PDF' : colName(P.site.acol)) : 'as the tower'})` : ''}`} · ODF: ${P.odf.place === 'auto' ? 'beside the tower, the side its cable comes from' : P.odf.place === 'below' ? 'below the tower' : `${P.odf.place} of the tower`}, label ${{ id: 'its ID', size: 'ID + size', conn: 'ID + size + connector' }[P.odf.lbl]} · Numbers: ${N.rta.on ? `by RTA/JPA category (${N.rta.cats.map((x) => `${x.text} ${colName(x.color)}`).join(', ')}), others ` : ''}${colName(N.color)}, ${N.h} m high (${mmOf(N.h)} mm), ${N.d > 0 ? `circle Ø ${N.d} m (${mmOf(N.d)} mm)${N.bcolor ? ` in ${colName(N.bcolor)}` : ''}` : 'no circle'}, ${N.g} m from the point, leader line ${N.leader ? 'on' : 'off'}, ${N.place === 'out' ? 'straight out from the road' : 'beside the pole, toward the homing'} · IDs: ${I.bold ? 'bold' : 'normal'}, ${I.color ? colName(I.color) : 'by layer'}, ${I.h} m · Vicinity map: ${V.area ? `the project area ${colName(V.circle)}, its circle ${V.circleW} m wide, ${V.label.trim() ? `labelled “${V.label.trim()}” ${V.lh} m high` : 'no label'}` : 'no project area'}, route ${V.route ? colName(V.route) : 'by cable (red new, blue existing, green underground)'} ${V.routeW} m wide · Photos: ${phName(P.photo.size)}, ${P.photo.size} m on their long side (about ${phMm(P.photo.size)} on the A3 sheet), the same for every photo; smaller where the poles stand closer than 25 m; ${geoOnPlan() ? 'stamped with the geotag photo stamp (Export \u203a Photos with their locations)' : PH_STAMP[P.photo.stamp]} · Grid: ${P.grid.split ? `your own split 1/${P.grid.split} (Tidy)` : 'Auto split (Tidy: 1/1 to 1/4)'}; the sheets\u2019 names ${{ tr: 'top right', tl: 'top left', br: 'bottom right', bl: 'bottom left' }[P.grid.pos]}, ${P.grid.h ? `${P.grid.h} mm` : 'auto size'}, ${P.grid.color ? colName(P.grid.color) : 'auto colour (Tidy: light grey)'}, under the details; leader lines ${P.grid.leaders === 'allow' ? 'allowed, for fewer sheets' : 'only where there is no other way'}; photos near their pole within ${P.photo.near} mm`;
  }
  /* beta 6.5: Drawing style › Numbers › Colour by RTA/JPA category: on or off, and the categories: each its legend text and colour (the
     proposed red is the legend's, locked), a pole owner's one removed or added (an owner from the list, or typed), the standard four again */
  const rtaSvg = (c) => `<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="11" fill="#fff" stroke="${ACI_INK[c]}" stroke-width="2.4"/><text x="15" y="20.5" text-anchor="middle" font-size="15" font-weight="800" fill="${ACI_INK[c]}" font-family="Arial, sans-serif">1</text></svg>`;
  const rtaSet = (cats, on, extra) => { const R = plStyle().num.rta; setPl('num', 'rta', { ...R, on: on == null ? R.on : on, cats, ...(extra || {}) }); }; // (beta 6.6: off and legend kept)
  const rtaSws = (box, val, pick) => { box.innerHTML = '';
    [1, 2, 3, 4, 5, 6, 7].forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw2'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(val === k)); b.setAttribute('aria-label', `${ACI_NAME[k]} (AutoCAD colour ${k})`); b.title = b.getAttribute('aria-label'); b.style.setProperty('--c', ACI_HEX[k]); b.addEventListener('click', () => pick(k)); box.appendChild(b); });
    const own = isHexCol(val), lb = document.createElement('label'); lb.className = `sw2 own${own ? '' : ' txt'}`; lb.setAttribute('role', 'radio'); lb.setAttribute('aria-checked', String(own)); lb.title = own ? `Your colour ${val} (tap to change)` : 'Your own colour: pick any colour'; if (own) lb.style.setProperty('--c', val);
    const inp = document.createElement('input'); inp.type = 'color'; inp.value = own ? val : '#ff8800'; inp.setAttribute('aria-label', lb.title); inp.addEventListener('change', () => pick(inp.value.toLowerCase())); lb.append(inp, own ? '' : 'Own…'); box.appendChild(lb); };
  let rtaNewCol = '#ff8000';
  /* beta 6.5 (6.6): the categories in force for this project (the user's and one for each other owner found, marked "added for this
     project"), Globe's two fixed rows, + Add category (an owner of the list or a new one typed, kept in the pole form's owners too), where
     the legend goes, and the standard four again */
  function renderRta(P, seg, o) {
    const R = P.num.rta, box = $('stRtaList'); if (!box) return;
    seg('stRtaOn', R.on ? '1' : '0'); seg('stRtaLeg', R.legend); // (beta 6.7, UX step 4: greyed with its reason by plDims)
    o('stRtaHint', R.on ? 'Each pole’s number and its circle in its category’s colour: a proposed or new pole red; an existing pole by its pole owner (the pole form); every other owner of the project gets a category and a colour of its own; Globe’s own poles (GT, Bayantel) red (proposed) or blue (existing), always. Poles with no owner and the other points: the Number colour below. The PMI counts the same poles in its RTA rows, a row added for each other owner.' : 'Off: every number in the Number colour below, as before.');
    const cats = rtaCats(R, typeof projPoints === 'function' ? projPoints() : []);
    box.innerHTML = '';
    cats.forEach((c) => { const i = R.cats.indexOf(c), row = document.createElement('div'); row.className = 'rtacat';
      const keep = (x) => { const cs = plStyle().num.rta.cats; if (c.auto) rtaSet([...cs, { k: 'owner', owner: c.owner, text: x.text || c.text, color: x.color != null ? x.color : c.color }]); else rtaSet(cs.map((y, j) => (j === i ? { ...y, ...x } : y))); }; // (an automatic one changed: kept as the user's)
      const ic = document.createElement('span'); ic.innerHTML = rtaSvg(c.color);
      const t = document.createElement('input'); t.type = 'text'; t.maxLength = 32; t.value = c.text; t.setAttribute('aria-label', `Legend text of ${c.k === 'proposed' ? 'proposed poles' : `the poles of ${c.owner}`}`);
      t.addEventListener('change', () => { const v = t.value.replace(/\s+/g, ' ').trim(); if (!v) { t.value = c.text; return; } keep({ text: v.toUpperCase() }); });
      const rm = document.createElement('button'); rm.type = 'button'; rm.className = 'chip small'; rm.textContent = '✕'; rm.setAttribute('aria-label', `Remove ${c.text}`); rm.title = rm.getAttribute('aria-label');
      rm.addEventListener('click', () => { const R1 = plStyle().num.rta; if (c.auto) rtaSet(R1.cats, null, { off: [...R1.off, c.owner] }); else rtaSet(R1.cats.filter((x, j) => j !== i), null, c.owner ? { off: R1.off.filter((x) => x.toUpperCase() !== c.owner.toUpperCase()).concat(c.owner) } : null); });
      const who = document.createElement('div'); who.className = 'rtaown'; who.textContent = c.k === 'proposed' ? 'Proposed or new poles, any owner' : `Existing poles owned by ${c.owner}${c.auto ? ' · added for this project (change it to keep it)' : ''}`;
      row.append(ic, t, rm, who);
      if (c.k === 'proposed') { const lk = document.createElement('div'); lk.className = 'rtalock hint'; lk.textContent = 'Red, as the legend’s proposed colour 🔒'; row.appendChild(lk); }
      else { const sw = document.createElement('div'); sw.className = 'sws'; sw.setAttribute('role', 'radiogroup'); sw.setAttribute('aria-label', `Colour of ${c.text}`); rtaSws(sw, c.color, (k) => keep({ color: k })); row.appendChild(sw); }
      box.appendChild(row); });
    { const g = document.createElement('div'); g.className = 'rtacat rtafix'; g.innerHTML = `<span>${rtaSvg(5)}</span><div><b>EXISTING POLES</b></div><span></span><div class="rtaown">Globe’s own poles (GT, Bayantel), existing: the legend’s blue; proposed or new ones red. Always (no RTA) 🔒</div>`; box.appendChild(g); }
    if (R.off.length) { const h = document.createElement('p'); h.className = 'hint'; h.style.margin = '0'; h.textContent = `Not coloured: ${R.off.join(', ')} (removed). + Add category brings one back.`; box.appendChild(h); }
    if (!$('stRtaNew').hidden) { const pick = (k) => { rtaNewCol = k; rtaSws($('stRtaNewCol'), rtaNewCol, pick); }; pick(rtaNewCol); }
  }
  const rtaNewOpen = () => { const R = plStyle().num.rta, used = new Set(rtaCats(R, projPoints()).filter((x) => x.owner && !x.auto).map((x) => x.owner.toUpperCase())), opts = [...new Set([...boqOwners(), ...projPoints().filter((p) => elemOf(p) === 'Pole').map((p) => String((p.boq && p.boq.owner) || '').trim()).filter(Boolean)])].filter((x) => !used.has(String(x).toUpperCase()) && !/^\s*globe/i.test(x)); // (the owners' list and the project's own; not Globe: its poles are fixed)
    $('stRtaOwnL').innerHTML = opts.map((x) => `<option value="${C.xmlEsc(x)}"></option>`).join(''); $('stRtaOwn').value = ''; $('stRtaTxt').value = ''; $('stRtaTxt').dataset.auto = '1';
    const usedC = new Set(rtaCats(R, projPoints()).map((x) => String(x.color).toLowerCase())); rtaNewCol = RTA_AUTO_COLS.find((x) => !usedC.has(x)) || '#ff8000'; $('stRtaNew').hidden = false; const pick = (k) => { rtaNewCol = k; rtaSws($('stRtaNewCol'), rtaNewCol, pick); }; pick(rtaNewCol); setTimeout(() => $('stRtaOwn').focus(), 0); };
  const rtaOwnerNow = () => $('stRtaOwn').value.replace(/\s+/g, ' ').trim();
  /* (openStyle, Plan style's way in: beside renderPlanSet; beta 6.7, UX step 4) */
  function renderStyle() {
    const P = plStyle(), N = P.num, I = P.id, V = P.vic;
    const sw = (id, val, zero, part, key) => { const box = $(id); box.innerHTML = '';
      const opts = (zero ? [[0, zero]] : []).concat([1, 2, 3, 4, 5, 6, 7].map((k) => [k, ACI_NAME[k]]));
      opts.forEach(([k, nm]) => { const b = document.createElement('button'); b.type = 'button'; b.className = `sw2${k ? '' : ' txt'}`; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(val === k)); b.setAttribute('aria-label', k ? `${nm} (AutoCAD colour ${k})` : nm); b.title = b.getAttribute('aria-label');
        if (k) b.style.setProperty('--c', ACI_HEX[k]); else b.textContent = nm; b.addEventListener('click', () => setPl(part, key, k)); box.appendChild(b); });
      /* beta 6.0: a colour of the user's own: the phone's or computer's colour picker (kept as #rrggbb; the plan gets the colour itself) */
      const own = isHexCol(val), lb = document.createElement('label'); lb.className = `sw2 own${own ? '' : ' txt'}`; lb.setAttribute('role', 'radio'); lb.setAttribute('aria-checked', String(own));
      lb.title = own ? `Your colour ${val} (tap to change)` : 'Your own colour: pick any colour'; if (own) lb.style.setProperty('--c', val);
      const inp = document.createElement('input'); inp.type = 'color'; inp.value = own ? val : '#ff8800'; inp.setAttribute('aria-label', lb.title);
      inp.addEventListener('change', () => setPl(part, key, inp.value.toLowerCase())); lb.append(inp, own ? '' : 'Own…'); box.appendChild(lb); };
    sw('stClCol', P.clamp.color, 'By layer', 'clamp', 'color'); // v2.42.21
    if ($('stPoleTidy')) $('stPoleTidy').hidden = S.exp.dxfLabels !== 'tidy'; // beta 4.7: Pole labels Tidy: which pole settings apply
    { const Q = P.pole, Z = P.span, hh = (id, v, def, auto) => { if (document.activeElement !== $(id)) $(id).value = String(v || def); $(id + 'Auto').setAttribute('aria-pressed', String(!v)); $(id + 'O').textContent = v ? `${mmOf(v)} mm` : auto; }; // beta 4.3 (beta 6.7, UX step 4: mm on the printed sheet only)
      sw('stPoleIdCol', Q.idColor, 'Auto', 'pole', 'idColor'); sw('stPoleOwnCol', Q.ownColor, 'Auto', 'pole', 'ownColor'); sw('stPoleLlCol', Q.llColor, 'Auto', 'pole', 'llColor'); sw('stSpanCol', Z.color, 'Auto', 'span', 'color');
      hh('stPoleIdH', Q.idH, 2.2, 'auto (2.0 mm)'); hh('stPoleOwnH', Q.ownH, Q.idH || 2.2, 'auto (as the pole ID)'); hh('stPoleLlH', Q.llH, 1.2, 'auto (1.1 mm)'); hh('stSpanH', Z.h, 2, 'auto (1.8 mm)');
      $('stPoleIdColO').textContent = Q.idColor ? colName(Q.idColor) : 'auto (as the template)'; $('stPoleOwnColO').textContent = Q.ownColor ? colName(Q.ownColor) : 'auto (as the pole ID)'; $('stPoleLlColO').textContent = Q.llColor ? colName(Q.llColor) : 'auto (by layer)'; $('stSpanColO').textContent = Z.color ? colName(Z.color) : 'auto (by layer)'; }
    sw('stNumCol', N.color, null, 'num', 'color'); sw('stNumBCol', N.bcolor, 'Same as the number', 'num', 'bcolor'); sw('stIdCol', I.color, 'By layer (as before)', 'id', 'color'); sw('stVicCol', V.circle, null, 'vic', 'circle'); sw('stVicRCol', V.route, 'By cable', 'vic', 'route');
    const o = (id, t) => { $(id).textContent = t; };
    o('stClColO', P.clamp.color ? colName(P.clamp.color) : 'by layer'); // v2.42.21
    o('stNumColO', colName(N.color)); o('stNumBColO', N.bcolor ? colName(N.bcolor) : 'as the number'); o('stIdColO', I.color ? colName(I.color) : 'by layer'); o('stVicColO', colName(V.circle)); o('stVicRColO', V.route ? colName(V.route) : 'by cable');
    [['stNumH', N.h], ['stNumD', N.d], ['stNumG', N.g], ['stIdH', I.h], ['stVicW', V.circleW], ['stVicRW', V.routeW], ['stClH', P.clamp.h]].forEach(([id, v]) => { if (document.activeElement !== $(id)) $(id).value = String(v); });
    o('stNumHO', `${mmOf(N.h)} mm`); o('stNumDO', N.d > 0 ? `${mmOf(N.d)} mm` : 'no circle'); o('stNumGO', `${mmOf(N.g)} mm`); o('stIdHO', `${mmOf(I.h)} mm`); // (beta 6.7, UX step 4: mm on the printed sheet) o('stVicWO', `${V.circleW} m`); o('stVicRWO', `${V.routeW} m`);
    const seg = (id, v) => $(id).querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    renderRta(P, seg, o); // beta 6.5: Numbers › Colour by RTA/JPA category
    seg('stPoleLlForm', P.pole.llForm); // ((beta 7.23, fixes) Lat / long: Lat over long, or Lat, Long)
    seg('stPoleIdForm', P.pole.idForm); o('stPoleIdFormHint', { auto: 'Tidy: its type over its number (CC over 123456, as the Standard labels and earlier versions draw it); on one line, CC-123456, only where the stacked block finds no room.', stack: 'Tidy: always its type over its number (CC over 123456), as the Standard labels.', line: 'Tidy: always on one line, CC-123456 (a proposed pole: PROP.POLE \u00b7 its height).' }[P.pole.idForm] + ' No tag: NPT. Standard labels always stack them.'); // beta 6.2
    { const G = P.grid; // beta 6.0: Drawing style › Grid
      sw('stGridCol', G.color, 'Auto', 'grid', 'color'); o('stGridColO', G.color ? colName(G.color) : S.exp.dxfLabels === 'tidy' ? 'auto: light grey (Tidy)' : 'auto: the template\u2019s layer colour');
      seg('stGridSplit', String(G.split)); seg('stGridPos', G.pos); seg('stGridLead', G.leaders); seg('stGridOrd', G.ord); o('stGridOrdO', G.ord === 'auto' ? `Auto (${shOrd(P) === 'name' ? 'by grid name' : 'along the route'})` : ''); // (beta 6.0)
      o('stGridLeadHint', G.leaders === 'allow' ? 'A pole\u2019s block may stand a little away with a thin line to its pole where that keeps the sheets larger (as before).' : 'A pole\u2019s block sits right beside its pole; a thin line only where every place beside it would cover the plan\u2019s details (Auto takes a finer grid first, to 1/4; those left are listed under Drawing checks). Landmark names make room: smaller, to 1.3 mm.');
      if (document.activeElement !== $('stGridH')) $('stGridH').value = String(G.h || 12); $('stGridHAuto').setAttribute('aria-pressed', String(!G.h)); o('stGridHO', G.h ? `${G.h} mm on the A3 sheet` : 'auto (a tenth of the sheet)');
      o('stGridSplitO', G.split ? `1/${G.split}: your own` : 'Auto (1/1 to 1/4)');
      o('stGridHint', `Tidy: ${G.split ? `every GEO sheet shows 1/${G.split} of the template\u2019s cell (${Math.round(440 / G.split)} m), at ${G.split} times its scale; the plan keeps it even where labels lack room (they are listed under Drawing checks)` : `the plan picks the largest grid, 1/1 to 1/4 of the template\u2019s cell, at which every label has a place, no sheet has more than two pole blocks over a road or two photos away from their pole${G.leaders === 'allow' ? '' : ', and no pole\u2019s block needs a line to its pole'}`}. Standard keeps the template\u2019s cell. The sheet\u2019s name is drawn under the details, which stay readable over it.`); }
    seg('stNumLeader', N.leader ? '1' : '0'); seg('stNumPlace', N.place); seg('stIdBold', I.bold ? '1' : '0');
    seg('stVicZoom', V.zoom ? '1' : '0'); seg('stVicArea', V.area ? '1' : '0'); if (document.activeElement !== $('stVicLbl')) $('stVicLbl').value = V.label; if (document.activeElement !== $('stVicLh')) $('stVicLh').value = String(V.lh); o('stVicLhO', `${V.lh} m`); // beta 3.9
    seg('stCabPer', String(P.cab.per)); seg('stSiteName', P.site.name); seg('stOdfPlace', P.odf.place); seg('stOdfLbl', P.odf.lbl); seg('stJnName', P.jn.name); // v2.42.26 (beta 7.4 / 2.45.6: the pull-off / cross-over name)
    seg('stCrowdAuto', P.crowd.auto ? '1' : '0'); seg('stCrowdLeader', P.crowd.leader ? '1' : '0'); seg('stCrowdStreets', P.crowd.streets); seg('stCrowdMarks', P.crowd.marks); seg('stLmIcons', P.crowd.icons ? '1' : '0'); /* beta 6.7 */ // beta 3.8
    seg('stSiteMove', P.site.move); seg('stSiteArrow', P.site.arrow ? '1' : '0'); sw('stSiteACol', P.site.acol, 'As the tower', 'site', 'acol');
    [['stCrowdMin', P.crowd.min], ['stCrowdMove', P.crowd.move]].forEach(([id, v]) => { if (document.activeElement !== $(id)) $(id).value = String(v); });
    o('stCrowdMinO', `${P.crowd.min} % of the size you set`); o('stCrowdMoveO', `${mmOf(P.crowd.move)} mm`);
    o('stSiteAColO', P.site.acol ? (P.site.acol === 7 ? 'white · black on the PDF' : colName(P.site.acol)) : 'as the tower');
    $('stCabW').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(!!P.cab.w[b.dataset.k])));
    $('stLead').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === 'number' ? !!N.leader : !!P.lead[b.dataset.k]))); seg('stCloStyle', P.clo.style); seg('stNapLw', String(P.nap.lw)); seg('stNapTa', P.nap.ta); /* ((stage 40, item 157)) */ seg('stGndLight', P.gnd.light ? '1' : '0'); /* ((stage 36, item 135)) */ // ((beta 7.11, Drawing tools) Lines to the pole, Closure labels)
    if (document.activeElement !== $('stCabH')) $('stCabH').value = String(P.cab.h || 1.3); $('stCabHAuto').setAttribute('aria-pressed', String(!P.cab.h)); o('stCabHO', P.cab.h ? `${mmOf(P.cab.h)} mm` : 'auto (0.9–1.2 mm, by the poles\u2019 spacing)');
    o('stCabReads', `Reads: ${['F72', 'L12', 'U144'].map((k, i) => runLbl(cabWords(k), i + 1) || '(nothing)').join(' · ')}`);
    seg('stClPlace', P.clamp.place); seg('stClPos', P.clamp.pos); seg('stClBox', P.clamp.box ? '1' : '0'); seg('stClHw', P.clamp.hw ? '1' : '0'); seg('stCabOn', P.cab.on ? '1' : '0'); seg('stCabRoute', P.cab.route); drawRoutePreview(P); // (beta 6.1)
    { const a = allowPct(), u = allowMode(), mt = allowMet(), nOwn = (pmeta().links || []).filter((q) => alNorm(q[4])).length, own = nOwn ? ` · ${nOwn} span${nOwn === 1 ? '' : 's'} with ${nOwn === 1 ? 'its' : 'their'} own` : ''; // ((beta 7.16, Span allowance) in % or metres a span; the spans of this project with their own)
      seg('stAllowUnit', u); $('focUnit').textContent = u === 'm' ? 'm' : '%'; $('focPct').setAttribute('aria-label', u === 'm' ? 'Span length allowance, metres a span' : 'Span length allowance, %');
      if (document.activeElement !== $('focPct')) $('focPct').value = String(u === 'm' ? mt : a); o('focPctO', u === 'm' ? `${mt ? `${mt} m on each span` : '0 m: none'}${own}` : `${a ? `${a} %: a 31 m span gets ${allowM(31, a)} m` : '0 %: none'}${own}`); } // 2.45.1 / beta 6.9: Cables › Span length allowance
    o('stClHO', `${mmOf(P.clamp.h)} mm`); // (beta 6.7, UX step 4: the rows greyed with their reason by plDims: clamp types off, In the pole label)
    { const Z = P.photo.size; // Drawing style › Photos
      $('stPhSize').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === Z)));
      if (document.activeElement !== $('stPhL')) $('stPhL').value = String(Z);
      o('stPhO', `${phTidyMm(Z)} mm on the printed sheet${PH_SIZES.some(([v]) => v === Z) ? '' : ' (your own size)'}`); // (beta 6.4; beta 6.7: Standard too; UX step 4: the readout of Basic › Photos on the plan)
      { const nm = P.photo.near; if (document.activeElement !== $('stPhNear')) $('stPhNear').value = String(nm); o('stPhNearO', `${nm} mm on the A3 sheet: about ${[1, 2, 3, 4].map((k) => `${Math.round(nm / 0.6135 / k)} m at 1/${k}`).join(', ')}`); } // beta 6.0: a photo is near its pole within this (its centre), at the company template's scale
      seg('stPhLead', P.lead.photo ? '1' : '0'); o('stPhLeadO', P.lead.photo ? '' : 'off: no line from any photo'); // ((beta 7.12, Drawing edit) Line to its pole: the photos' (the same as Lines to the pole › Photos))
      seg('stPhStamp', P.photo.stamp); { const mm = phTidyMm(Z), /* (beta 6.7) */ fsMm = Math.min(2.2, mm * 0.75 * 0.93 / 9, mm * 0.1); o('stPhStampO', P.photo.stamp === 'off' || geoOnPlan() ? '' : `text ${fsMm.toFixed(1)} mm high`); $('stPhStampGeo').hidden = !geoOnPlan(); /* (beta 7.6 / 2.45.8: the geotag stamp is used instead) */ } // beta 6.4 (an upright photo: the coordinates across its width; beta 6.7, UX step 4: short, in Basic)
      o('stPhHint', `Every photo on the plan is printed ${phTidyMm(Z)} mm on its long side on the A3 sheet (Small 9, Normal 18, Large 36, Extra large 48 mm; your own size in metres at 1:1100), the same for every pole and point. Where a photo has no free place near its pole it goes where there is room, with a thin line to its pole; only where there is no place at all is that photo drawn smaller, as little as it needs (listed in the README), never left out. The pole comes first, then its details and number, then its photo.${S.exp.dxfLabels === 'tidy' ? ' Pole labels Tidy: at any grid split; bigger photos may make Auto choose a finer grid.' : ` Standard: ${(phTidyMm(Z) * 1.1).toFixed(0)} m on the drawing (1:1100).`}`); } // (beta 6.7: one size for all, a line where needed)
    o('stSum', plSummary());
    DSP.soon(); drawVicPreview(P); // (beta 3.8: the scene the user works on; beta 6.7, UX step 4: drawn after a 150 ms pause)
    renderPlanSet(); plDims(P); plSums(P); // beta 6.7 (UX step 4): the Basic rows, the company standard, the greyed rows' reasons, each section's summary
    xcStyleRender(); // (stage 11, existing cable) Plan style › Cables › Existing cables you drew (this project's)
    exShRender(); // ((stage 29) Plan style › Map sheets › Sheets for the existing cable (this project's))
    rhRender(); // ((beta 7.24, RTA strategy) Plan style › Hard to acquire RTA)
    if (drw && !$('drawing').hidden) { drawDrawing(); renderDrawLegend(); }
  }
  [['stNumH', 'num', 'h'], ['stNumD', 'num', 'd'], ['stNumG', 'num', 'g'], ['stIdH', 'id', 'h'], ['stVicW', 'vic', 'circleW'], ['stVicRW', 'vic', 'routeW'], ['stClH', 'clamp', 'h'], ['stCrowdMin', 'crowd', 'min'], ['stCrowdMove', 'crowd', 'move']].forEach(([id, part, key]) => $(id).addEventListener('input', () => setPl(part, key, +$(id).value)));
  $('stNumLeader').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('num', 'leader', b.dataset.v === '1'); });
  $('stVicArea').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('vic', 'area', b.dataset.v === '1'); }); // beta 3.9: the project area
  $('stVicZoom').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('vic', 'zoom', b.dataset.v === '1'); }); // beta 4.1: the map zoomed to the project area
  $('stVicLbl').addEventListener('input', () => setPl('vic', 'label', $('stVicLbl').value.slice(0, 40)));
  $('stVicLh').addEventListener('input', () => setPl('vic', 'lh', +$('stVicLh').value));
  $('stNumPlace').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('num', 'place', b.dataset.v); });
  $('stRtaOn').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) rtaSet(plStyle().num.rta.cats, b.dataset.v === '1'); }); // beta 6.5
  $('stRtaLeg').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) rtaSet(plStyle().num.rta.cats, null, { legend: b.dataset.v }); }); // beta 6.6: where the RTA/JPA LEGEND goes
  $('stRtaReset').addEventListener('click', () => { $('stRtaNew').hidden = true; rtaSet(RTA_STD.map((x) => ({ ...x })), null, { off: [] }); });
  $('stRtaAdd').addEventListener('click', () => rtaNewOpen());
  $('stRtaCancel').addEventListener('click', () => { $('stRtaNew').hidden = true; });
  $('stRtaOwn').addEventListener('input', () => { if ($('stRtaTxt').dataset.auto) $('stRtaTxt').value = rtaOwnerNow() ? `RTA-${rtaOwnerNow().toUpperCase()}`.slice(0, 32) : ''; });
  $('stRtaTxt').addEventListener('input', () => { delete $('stRtaTxt').dataset.auto; });
  $('stRtaOk').addEventListener('click', () => { const ow = rtaOwnerNow(); if (!ow) { toast('Type the pole owner, or pick one', 2500); return; } const R = plStyle().num.rta; if (R.cats.some((x) => x.owner && x.owner.toUpperCase() === ow.toUpperCase())) { toast(`${ow} has a category already`, 2500); return; }
    const txt = ($('stRtaTxt').value.replace(/\s+/g, ' ').trim() || `RTA-${ow}`).toUpperCase().slice(0, 32); $('stRtaNew').hidden = true;
    if (!boqOwners().some((x) => x.toLowerCase() === ow.toLowerCase())) { S.myOwners = (S.myOwners || []).concat(ow).slice(-20); persist(); toast(`${ow} added to the pole owners too (the pole form)`, 2500); } // (beta 6.6: a new owner: in the pole form's owners as well)
    rtaSet([...R.cats, { k: 'owner', owner: ow, text: txt, color: rtaNewCol }], true, { off: R.off.filter((x) => x.toUpperCase() !== ow.toUpperCase()) }); });
  $('stIdBold').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('id', 'bold', b.dataset.v === '1'); });
  [['stClPlace', 'clamp', 'place', (v) => v], ['stClPos', 'clamp', 'pos', (v) => v], ['stClBox', 'clamp', 'box', (v) => v === '1'], ['stClHw', 'clamp', 'hw', (v) => v === '1'], ['stCabOn', 'cab', 'on', (v) => v === '1'], ['stCabRoute', 'cab', 'route', (v) => v]]
    .forEach(([id, part, key, val]) => $(id).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl(part, key, val(b.dataset.v)); })); // v2.42.21
  [['stCabPer', 'cab', 'per', (v) => +v], ['stOdfPlace', 'odf', 'place', (v) => v], ['stOdfLbl', 'odf', 'lbl', (v) => v], ['stJnName', 'jn', 'name', (v) => v], // v2.42.26 (beta 7.4 / 2.45.6: + the pull-off / cross-over name)
    ['stCrowdAuto', 'crowd', 'auto', (v) => v === '1'], ['stCrowdLeader', 'crowd', 'leader', (v) => v === '1'], ['stCrowdStreets', 'crowd', 'streets', (v) => v], ['stCrowdMarks', 'crowd', 'marks', (v) => v], ['stLmIcons', 'crowd', 'icons', (v) => v === '1'], // beta 3.8 (beta 6.7: the landmarks' icons)
    ['stSiteMove', 'site', 'move', (v) => v], ['stSiteArrow', 'site', 'arrow', (v) => v === '1']]
    .forEach(([id, part, key, val]) => $(id).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl(part, key, val(b.dataset.v)); }));
  $('stPoleIdForm').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('pole', 'idForm', b.dataset.v); }); // beta 6.2: the pole's ID in the Tidy block
  $('stPoleLlForm').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('pole', 'llForm', b.dataset.v === 'one' ? 'one' : 'over'); }); // ((beta 7.23, fixes) the lat / long's default format)
  $('stSiteName').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; const cur = plStyle(); S.plStyle = { ...cur, site: { ...cur.site, name: b.dataset.v, onKeep: b.dataset.v === 'on' } }; persist(); renderStyle(); }); // v2.42.26 (beta 7.4 / 2.45.6: On the tower picked again: kept)
  [['stPoleIdH', 'pole', 'idH'], ['stPoleOwnH', 'pole', 'ownH'], ['stPoleLlH', 'pole', 'llH'], ['stSpanH', 'span', 'h']].forEach(([id, part, key]) => { $(id).addEventListener('input', () => setPl(part, key, +$(id).value)); $(id + 'Auto').addEventListener('click', () => setPl(part, key, 0)); }); // beta 4.3
  $('stCabH').addEventListener('input', () => setPl('cab', 'h', +$('stCabH').value)); $('stCabHAuto').addEventListener('click', () => setPl('cab', 'h', 0));
  $('stCabW').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; if (b.dataset.k === 'type' && isOdn()) { odnPut({ type: !odnSet().type }); return; } const w = { ...plStyle().cab.w, [b.dataset.k]: !plStyle().cab.w[b.dataset.k] }; if (isOdn()) w.type = ((S.plStyle || {}).cab || {}).w ? S.plStyle.cab.w.type !== false : true; setPl('cab', 'w', w); });
  /* (beta 7.11, Drawing tools) Lines to the pole: the photos', the pole details' (job.leaders) and the numbers' (the same setting as Pole numbers › Line from the number
     to its pole); Closure labels: Arrow or Bubble (job.cloStyle). The Drawing's preview made again with them at once (beside it on a computer). */
  $('stLead').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; const k = b.dataset.k, P = plStyle(); if (k === 'number') setPl('num', 'leader', !P.num.leader); else setPl('lead', k, !P.lead[k]); LOG.info('plan.lead', { k, on: k === 'number' ? plStyle().num.leader : plStyle().lead[k] }); if (drw && !$('drawing').hidden) drwPhSoon(); });
  // ((stage 40, item 157) Plan style › NAP boxes: lines (Thin: the template's own; Medium, Thick, Extra thick) and their labels (Along the box, Level)
  $('stNapLw').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; setPl('nap', 'lw', b.dataset.v === 'thin' ? 'thin' : +b.dataset.v); LOG.info('plan.nap', { lw: plStyle().nap.lw }); if (drw && !$('drawing').hidden) drwPhSoon(); });
  $('stNapTa').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; setPl('nap', 'ta', b.dataset.v === 'level' ? 'level' : 'along'); LOG.info('plan.nap', { ta: plStyle().nap.ta }); if (drw && !$('drawing').hidden) drwPhSoon(); });
  $('stCloStyle').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; setPl('clo', 'style', b.dataset.v === 'bubble' ? 'bubble' : 'arrow'); LOG.info('plan.clo', { style: plStyle().clo.style }); if (drw && !$('drawing').hidden) drwPhSoon(); });
  /* beta 6.7 (UX step 4; critic: Reset… and Use company standard did different things with nothing to tell them apart): Reset… puts every
     look choice back, Basic to the company standard (PL_STD) and Advanced to its defaults (PL_DEF), and says so first ((beta 7.8, Plan style cards):
     Reset to recommended, the main choices and the others); never this
     project's pole numbers nor the Plan file section (template, logo, loops in the PMI, roads, kind of drawing, UTM zone). beta 6.7 (UX
     step 6; reviewer): it says the owner colours and their legend texts go back to the standard four (RTA_STD). */
  /** Everything back: what Reset to recommended did until 7.79 ((beta 7.80, interface fix 25) one of the two answers of Back to the company standard…, plStdAsk). */
  function plResetAll() {
    delete S.plStyle; S.exp.dxfLabels = PL_STD.dxfLabels; S.exp.dxfClampType = PL_STD.dxfClampType; S.exp.dxfBoqGrid = PL_STD.dxfBoqGrid; S.exp.focPct = DEF.exp.focPct; /* 2.45.1 / beta 6.9: the span length allowance back to 10 % */ delete S.exp.focMode; delete S.exp.focM; /* ((beta 7.16, Span allowance) in % again) */ persist(); syncExpUi(); renderStyle(); if (drw) renderDrawBar(); toast('Plan style: the company standard and the defaults', 2500);
  }
  /** (beta 7.80, interface fix 25) The other choices that differ from their defaults, by their cards' names: what Everything puts back beside the main ones (plStdDiff). */
  const PL_PART = { num: 'Pole numbers', pole: 'Pole details', span: 'Span lengths', lead: 'Lines to the poles', cab: 'Cable labels', photo: 'Photos', lm: 'Landmarks', vic: 'Location map', grid: 'Map sheets', id: 'Box names', clamp: 'Clamp types', jn: 'Junction names', clo: 'Closures', nap: 'NAP blocks', crowd: 'Crowded places', site: 'Tower site', odf: 'ODF', gnd: 'Grounding', aclo: 'Automatic closures' };
  function plOtherDiff() {
    const now = plStyle(), k0 = S.plStyle; let def; try { delete S.plStyle; def = plStyle(); } finally { if (k0 !== undefined) S.plStyle = k0; }
    const main = (P) => ({ ...P, num: { ...P.num, rta: { ...P.num.rta, on: 1 } }, photo: { ...P.photo, size: 1, stamp: 1 }, cab: { ...P.cab, boxLoops: 1 } }), A = main(now), B = main(def), L = Object.keys(A).filter((k) => JSON.stringify(A[k]) !== JSON.stringify(B[k])).map((k) => PL_PART[k] || 'other choices');
    if (S.exp.focMode === 'm' || +S.exp.focPct !== +DEF.exp.focPct) L.push('Span length allowance'); return [...new Set(L)];
  }
  /** One way back, at the top: Main choices (useStd), Everything (plResetAll) or Cancel; what each changes is listed. */
  async function plStdAsk() {
    const D = plStdDiff(), O = plOtherDiff(), own = plStyle().num.rta.cats.filter((x) => x.k === 'owner' && !RTA_STD.some((q) => q.k === 'owner' && String(q.owner).toUpperCase() === String(x.owner).toUpperCase())).map((x) => x.owner); if (!D.length && !O.length) return;
    const how = await ask('Back to the company standard?', `Main choices: ${D.length ? `${D.map(([k, v]) => `${k} (now ${v})`).join(', ')}. Your other choices stay.` : 'they are the company standard already.'}\n\nEverything: ${D.length ? 'those, and ' : ''}${O.length ? `${O.join(', ')} go back to their defaults` : 'every other choice (they are at their defaults already)'}.${own.length ? ` The owner colours you added are taken off: ${own.join(', ')}.` : ''}\n\nNot changed by either: this project\u2019s pole numbers, and More settings \u203a Plan file.`,
      [{ label: 'Cancel', value: '' }, ...(D.length ? [{ label: 'Main choices', value: 'main', primary: !O.length }] : []), { label: 'Everything', value: 'all', primary: !D.length }]);
    if (how === 'main') useStd(); else if (how === 'all') plResetAll();
  }
  $('stReset').addEventListener('click', () => guard(plStdAsk, 'Not changed'));
  $('stDone').addEventListener('click', () => closeSheet());
  $('stPhSize').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('photo', 'size', +b.dataset.v); }); // Drawing style › Photos: Small, Normal, Large, Extra large
  $('stPhStamp').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('photo', 'stamp', b.dataset.v); }); // beta 6.4: Stamp on the photos: Off, Lat-long, Lat-long + address
  /* (beta 7.12, Drawing edit) Photos › Line to its pole (the owner: "photo1 shows images on the plan that has a line pointing to its pole. i want to remove that if the users
     does not want it"): the same setting as Pole details and span lengths › Lines to the pole › Photos (job.leaders.photo), so the two say the same; the Drawing's preview
     made again with it. */
  $('stPhLead').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; drwPhLines(b.dataset.v === '1'); });
  /** The photos' lines to their pole on or off (Plan style, the Drawing's More): the plan's preview made again. */
  function drwPhLines(on) { if (!!plStyle().lead.photo === !!on) return; setPl('lead', 'photo', !!on); LOG.info('plan.lead', { k: 'photo', on: !!on, from: 'photos' }); if (drw && !$('drawing').hidden) drwPhSoon(); }
  $('stPhL').addEventListener('input', () => { const v = +$('stPhL').value; if (v >= 6 && v <= 40) setPl('photo', 'size', phSize(v)); }); // (your own size, while it is typed: only once it is one)
  $('stGridSplit').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('grid', 'split', +b.dataset.v); }); // beta 6.0: Drawing style › Grid: Auto or the user's own split
  $('stGridOrd').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('grid', 'ord', b.dataset.v); }); // ((beta 7.77) the order of the map sheets
  $('stGridPos').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('grid', 'pos', b.dataset.v); }); // (the corner of the sheet's name)
  $('stGridLead').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) setPl('grid', 'leaders', b.dataset.v); }); // beta 6.0: leader lines
  $('stPhNear').addEventListener('input', () => setPl('photo', 'near', +$('stPhNear').value)); // beta 6.0: a photo's distance from its pole
  $('stGridH').addEventListener('input', () => setPl('grid', 'h', +$('stGridH').value)); $('stGridHAuto').addEventListener('click', () => setPl('grid', 'h', 0)); // (its height, mm on the A3 sheet)
  $('stPhL').addEventListener('change', () => { const v = +$('stPhL').value; if (v > 0) setPl('photo', 'size', phSize(v)); $('stPhL').value = String(plStyle().photo.size); }); // (kept to 6–53 m, beta 6.7)
  /* 2.45.1 / beta 6.9: Cables › Span length allowance (S.exp.focPct, the Simple drawing's old FOC % row moved here: one home, one key):
     0 to 50 %, whole; while it is typed, kept once it is one; left empty, it stays as it was */
  const setAllow = (v) => { if (allowMode() === 'm') S.exp.focM = Math.max(0, Math.min(50, Math.round(v))); else S.exp.focPct = Math.max(0, Math.min(50, Math.round(v))); persist(); renderStyle(); }; // ((beta 7.16, Span allowance) metres a span, 0 to 50, whole, when the unit is m)
  $('focPct').addEventListener('input', () => { const t = $('focPct').value.trim(), v = +t; if (t !== '' && Number.isFinite(v) && v >= 0 && v <= 50) setAllow(v); });
  $('focPct').addEventListener('change', () => { const t = $('focPct').value.trim(), v = +t; if (t !== '' && Number.isFinite(v)) setAllow(v); $('focPct').value = String(allowMode() === 'm' ? allowMet() : allowPct()); });
  /* (beta 7.16, Span allowance) its unit: % of each span's length (as before) or metres a span; each keeps its own value */
  $('stAllowUnit').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b || allowMode() === b.dataset.v) return; if (b.dataset.v === 'm') { S.exp.focMode = 'm'; S.exp.focM = allowMet(); } else delete S.exp.focMode; persist(); renderStyle(); toast(b.dataset.v === 'm' ? `Span length allowance: ${allowMet()} m on each span` : `Span length allowance: ${allowPct()} % of each span`, 2600); });
  /** The vicinity preview: a map 1.5 km across (1 unit = 25 m), the route on its white band and the PROJECT AREA circle. */
  /** beta 6.1: Drawing style › Cables between points: a small picture of a curving road with a pole, two handholes and a service box
      along it, the cable drawn as the setting says (following the road at its side of it, or straight from point to point). */
  function drawRoutePreview(P) {
    const svg = $('stRoutePrev'); if (!svg) return; const NSV = 'http://www.w3.org/2000/svg', road = P.cab.route !== 'straight';
    const el = (tag, a) => { const e = document.createElementNS(NSV, tag); Object.entries(a).forEach(([k, v]) => { if (v != null) e.setAttribute(k, v); }); svg.appendChild(e); return e; };
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    el('rect', { x: 0, y: 0, width: 72, height: 28, fill: '#000' });
    const C = [36, 74], R = 66, A = (a, r) => [C[0] + r * Math.sin(a), C[1] - r * Math.cos(a)], arc = (a0, a1, r) => { const o = []; for (let i = 0; i <= 24; i++) o.push(A(a0 + (a1 - a0) * i / 24, r)); return o; };
    const path = (pts) => pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join(' ');
    [R - 3, R + 3].forEach((r) => el('path', { d: path(arc(-0.62, 0.62, r)), stroke: '#ffffff', 'stroke-width': 0.35, fill: 'none' })); // (the road's edges)
    const at = [-0.5, -0.17, 0.17, 0.5], rc = R + 5.2, Q = at.map((a) => A(a, rc)); // (the points along the road, beside it)
    const line = road ? path(arc(at[0], at[3], rc)) : path(Q);
    el('path', { d: line, stroke: '#ff3b3b', 'stroke-width': 0.6, fill: 'none', 'stroke-dasharray': '2.2 1.1', 'stroke-linejoin': 'round' });
    el('circle', { cx: Q[0][0], cy: Q[0][1], r: 1.3, fill: 'none', stroke: '#ffffff', 'stroke-width': 0.35 }); // (a pole with its riser)
    Q.slice(1).forEach((q, i) => el('rect', { x: q[0] - 1.2, y: q[1] - 1.2, width: 2.4, height: 2.4, fill: 'none', stroke: i === 2 ? '#00ffff' : '#ffff00', 'stroke-width': 0.35, transform: `rotate(${(at[i + 1] * 180 / Math.PI).toFixed(1)} ${q[0].toFixed(2)} ${q[1].toFixed(2)})` }));
    svg.setAttribute('aria-label', road ? 'Preview: the cable follows the curve of the road between the points' : 'Preview: the cable runs straight from point to point');
  }
  function drawVicPreview(P, into) {
    const svg = into || $('stVicPrev'); if (!svg) return; if (into) { svg.setAttribute('viewBox', '0 0 60 40'); svg.style.aspectRatio = '60 / 40'; } /* (beta 3.8: also the main preview's Vicinity map) */ const NSV = 'http://www.w3.org/2000/svg', V = P.vic, k = 1 / 25;
    const el = (tag, a, text) => { const e = document.createElementNS(NSV, tag); Object.entries(a).forEach(([kk, v]) => { if (v != null) e.setAttribute(kk, v); }); if (text != null) e.textContent = text; svg.appendChild(e); return e; };
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    el('rect', { x: 0, y: 0, width: 60, height: 40, fill: '#4b5a46' });
    [['M0 31 L60 22', 1.1], ['M14 0 L19 40', 0.8], ['M38 0 L44 40', 0.7], ['M0 9 L60 14', 0.6]].forEach(([d, w]) => el('path', { d, stroke: '#c9c4b5', 'stroke-width': w, fill: 'none' }));
    const route = 'M9 29 L18 26.5 L30 24.5 L41 19 L49 12', zs = V.zoom === false ? 0.4 : 1, tf = zs === 1 ? null : `translate(${29 * (1 - zs)} ${21 * (1 - zs)}) scale(${zs})`; // (beta 4.1: zoom off: the project small in a wide map)
    if (zs !== 1) [['M0 19 L60 16', 0.35], ['M27 0 L30 40', 0.35], ['M50 0 L53 40', 0.3], ['M6 0 L8 40', 0.3], ['M0 36 L60 34', 0.3]].forEach(([d, w]) => el('path', { d, stroke: '#c9c4b5', 'stroke-width': w, fill: 'none' }));
    if (isOdn()) { // (beta 7.77, the owner: "Project area, can you make it more suitable for ODN plan?") an ODN's: each street once, thin lines, the feeder wider
      const w = V.routeW / 16.5 * k * 1.3, L = [['M30 24.5 L35 33', 0], ['M41 19 L36 10', 0], ['M18 26.5 L21 14', 0], [route, 1]]; L.forEach(([d, f]) => el('path', { d, transform: tf, stroke: '#fff', 'stroke-width': ((f ? 7 : 4.5) + 2.6) * w, fill: 'none', 'stroke-linejoin': 'round' })); L.forEach(([d, f]) => el('path', { d, transform: tf, stroke: colHex(V.route) || (f ? '#ff0000' : '#ff7f00'), 'stroke-width': (f ? 7 : 4.5) * w, fill: 'none', 'stroke-linejoin': 'round' }));
    } else { el('path', { d: route, transform: tf, stroke: '#fff', 'stroke-width': V.routeW * 2 * k, fill: 'none', 'stroke-linejoin': 'round' });
    el('path', { d: route, transform: tf, stroke: colHex(V.route) || '#ff0000', 'stroke-width': V.routeW * k, fill: 'none', 'stroke-dasharray': V.route ? '' : `${26 * k * V.routeW / 16.5 * 2} ${26 * k * V.routeW / 16.5}`, 'stroke-linejoin': 'round' }); }
    if (!V.area) return; // (beta 3.9: no project area)
    el('circle', { cx: 29, cy: 21, r: 15 * zs, fill: 'none', stroke: colHex(V.circle), 'stroke-width': V.circleW * k });
    const lt = V.label.trim(); if (!lt) return; const f = 2.2 * V.lh / 18, hb = 3.4 * V.lh / 18, wb = Math.min(58, lt.length * f * 0.62 + 1.6), yb = Math.max(0.3, 21 - 15 * zs - 0.6 - hb); // (its label above the circle, as tall as set)
    el('rect', { x: 29 - wb / 2, y: yb, width: wb, height: hb, fill: '#333', stroke: ACI_HEX[2], 'stroke-width': 0.15 }); el('text', { x: 29, y: yb + hb * 0.74, fill: '#ffff00', 'font-size': f, 'text-anchor': 'middle', 'font-family': 'Arial, sans-serif', textLength: lt.length * f * 0.62 > 56 ? 56 : null }, lt);
  }
  /* ================= beta 3.8: the Drawing style preview =================
     Four scenes: a street, a crowded corner, the tower site and the vicinity map, drawn at 1:1100 as on the GEO sheets; the preview
     shows the group the user touches. Its labels are placed as the plan places them with Crowded places: Auto (pole numbers, then
     pole labels keep their place; IDs, clamp tags, cable labels, street names and landmark names make room: the nearest free place
     up to Move a label up to, then smaller down to Smallest text); the caption counts the labels that still overlap. On a computer
     the preview is beside the settings and stays while they scroll; on a phone it stays at the top and gets smaller as the settings
     scroll (Bigger keeps it large). */
  const DSP = (() => {
    const NSV = 'http://www.w3.org/2000/svg', ARIAL = 'Arial, Helvetica, sans-serif';
    const mk = (p, tag, a, text) => { const e = document.createElementNS(NSV, tag); for (const k in a) if (a[k] != null && a[k] !== false) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; p.appendChild(e); return e; };
    const PAL = new Proxy({ ...ACI_HEX, bg: '#000000', grey: '#8a909a', road: '#ffffff', photo: '#2c3542', sky: '#3c5a7a', mask: '#000000', clash: '#ff5a5a' }, { get: (t, k) => (isHexCol(k) ? k : t[k]) }); // (beta 6.0: a colour of the user's own is itself)
    const tW = (t, h, b) => String(t).length * h * (b ? 0.66 : 0.58);
    const bx = (cx, cy, w, h) => ({ x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 });
    const ovA = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    const inB = (b, B) => b.x0 >= B.x0 && b.y0 >= B.y0 && b.x1 <= B.x1 && b.y1 <= B.y1;
    const segBoxes = (a, b, r) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 1.2)), out = []; for (let i = 0; i <= n; i++) { const t = i / n; out.push(bx(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, r * 2, r * 2)); } return out; };
    const polyBoxes = (pts, r) => { const out = []; for (let i = 1; i < pts.length; i++) out.push(...segBoxes(pts[i - 1], pts[i], r)); return out; };
    const steps = (min) => { const o = []; for (let k = 1; k >= min - 1e-9; k -= 0.05) o.push(+k.toFixed(2)); return o.length ? o : [1]; };
    const nearOnBox = (b, x, y) => [Math.min(Math.max(x, b.x0), b.x1), Math.min(Math.max(y, b.y0), b.y1)];
    /* labels: size(k) → {w, h}; spots(d, k) → [{cx, cy, d, cost}] (the first: its usual place); draw(g, at, k, pal) */
    function Txt(o) {
      const rot = o.rot || 0, ca = Math.abs(Math.cos(rot * Math.PI / 180)), sa = Math.abs(Math.sin(rot * Math.PI / 180));
      return { ...o, size(k) { const w = tW(o.t, o.h * k, o.bold), h = o.h * k * 1.15; return { w: w * ca + h * sa, h: w * sa + h * ca }; },
        draw(g, at, k, pal) { mk(g, 'text', { x: at.cx, y: at.cy, 'font-size': (o.h * k).toFixed(3), fill: pal[o.c] || o.c, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': o.serif ? '"Times New Roman", Times, serif' : ARIAL, 'font-weight': o.bold ? 800 : null, 'font-style': o.italic ? 'italic' : null, transform: rot ? `rotate(${rot} ${at.cx} ${at.cy})` : null }, o.t); } };
    }
    function Blk(o) { // lines [{t, h, c, italic, serif, bold}], left aligned
      return { ...o, size(k) { let w = 0, h = 0; o.lines.forEach((l) => { w = Math.max(w, tW(l.t, l.h * k, l.bold)); h += l.h * k * 1.22; }); return { w, h }; },
        draw(g, at, k, pal) { const d = this.size(k); let y = at.cy - d.h / 2; const x = at.cx - d.w / 2;
          o.lines.forEach((l) => { const h = l.h * k; mk(g, 'text', { 'data-st': l.st || null, x, y: y + h * 0.92, 'font-size': h.toFixed(3), fill: pal[l.c] || l.c, 'font-family': l.serif ? '"Times New Roman", Times, serif' : ARIAL, 'font-style': l.italic ? 'italic' : null, 'font-weight': l.bold ? 700 : null }, l.t); y += h * 1.22; }); } };
    }
    const ring = (o) => (d, k) => { const def = o.def(d, k), out = [{ cx: def.cx, cy: def.cy, d: 0, cost: 0 }];
      for (const ex of [0, 1, 2.5, 4, 6, 8.5, 11, 14, 18, 23, 29]) for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a), t = Math.min(Math.abs(ux) > 1e-6 ? d.w / 2 / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? d.h / 2 / Math.abs(uy) : 1e9);
        const r = (o.ar || 1) + 0.5 + ex + t, cx = o.ax + ux * r, cy = o.ay + uy * r, disp = Math.hypot(cx - def.cx, cy - def.cy);
        out.push({ cx, cy, d: ex, cost: 0.4 + ex + disp * 0.12 + (o.pref ? o.pref(ux, uy) : 0) });
      }
      return out.sort((p, q) => p.cost - q.cost); };
    const along = (o) => (d) => { const a = o.a, b = o.b, L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, out = [], half = Math.abs(nx) * d.w / 2 + Math.abs(ny) * d.h / 2;
      for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82]) for (const sd of [o.side, -o.side]) for (const far of [0, 1.6]) {
        const off = o.gap + far + half, dd = Math.abs(t - 0.5) * L + far; out.push({ cx: a[0] + (b[0] - a[0]) * t + nx * sd * off, cy: a[1] + (b[1] - a[1]) * t + ny * sd * off, d: dd, cost: dd * 0.5 + (sd !== o.side ? 2.5 : 0) + far });
      }
      return out.sort((p, q) => p.cost - q.cost); };
    const road = (o) => (d) => { const len = o.horiz ? d.w : d.h, out = [{ cx: o.horiz ? o.def : o.c, cy: o.horiz ? o.c : o.def, d: 0, cost: 0 }]; if (o.fixed) return out;
      for (let v = o.lo + len / 2; v <= o.hi - len / 2 + 1e-6; v += 1.5) for (const off of o.offs) { const dd = Math.abs(v - o.def); out.push({ cx: o.horiz ? v : o.c + off, cy: o.horiz ? o.c + off : v, d: dd, cost: dd * 0.25 + Math.abs(off) * 1.2 + 0.1 }); }
      return out.sort((p, q) => p.cost - q.cost); };
    /** The plan's way with Auto: the labels by priority, each at its first free place within Move a label up to (street names
        anywhere along their road), only then smaller; a landmark name with no room is left out (unless Always). Off: where they go. */
    function solve(labels, obst, C, B) {
      const taken = obst.slice(), res = []; let clashes = 0;
      for (const L of labels.filter((x) => !x.off).sort((a, b) => b.pri - a.pri)) {
        let best = null; const auto = C.auto && !L.fixed;
        const plain = () => { const d = L.size(1), c = L.spots(d, 1)[0], b = bx(c.cx, c.cy, d.w, d.h); return { L, k: 1, c, b, ov: taken.reduce((t, x) => t + ovA(b, x), 0) }; };
        if (!auto) best = plain();
        else {
          const pairs = [];
          for (const k of (L.shrink ? steps(C.min) : [1])) { const d = L.size(k); for (const c of L.spots(d, k)) { if (!L.free && c.d > C.move + 0.01) continue; pairs.push({ k, c, d, w: c.cost + (1 - k) * 40 }); } }
          pairs.sort((p, q) => p.w - q.w);
          for (const p of pairs) { const b = bx(p.c.cx, p.c.cy, p.d.w, p.d.h); if (B && !inB(b, B)) continue; let ov = 0; for (const x of taken) { ov += ovA(b, x); if (ov > 1e-6 && best && ov >= best.ov) break; }
            if (ov < 1e-6) { best = { L, k: p.k, c: p.c, b, ov: 0 }; break; } if (!best || ov < best.ov) best = { L, k: p.k, c: p.c, b, ov }; }
          if (!best) best = plain();
        }
        if (auto && best.ov > 1e-6 && L.optional && C.marks === 'room') { res.push({ L, skip: true }); continue; } // (a landmark name: where there is room; Off: as before)
        if (best.ov > 1e-6) clashes++;
        taken.push(best.b); res.push(best);
      }
      return { res, clashes };
    }
    function paint(svg, sc, C) {
      const pal = PAL; while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute('viewBox', sc.vb.join(' ')); svg.style.aspectRatio = `${sc.vb[2]} / ${sc.vb[3]}`;
      mk(svg, 'rect', { x: sc.vb[0] - 1, y: sc.vb[1] - 1, width: sc.vb[2] + 2, height: sc.vb[3] + 2, fill: pal.bg });
      const gU = mk(svg, 'g', {}); sc.under.forEach((f) => f(gU, pal));
      const { res, clashes } = solve(sc.labels, sc.obst, C, sc.bounds), gL = mk(svg, 'g', {});
      res.forEach((r) => { if (r.skip) return; const L = r.L;
        if (L.lead && C.auto && C.leader && r.c.d > (L.leadMin || 3)) { const [qx, qy] = nearOnBox(r.b, L.ax, L.ay), dx = qx - L.ax, dy = qy - L.ay, dd = Math.hypot(dx, dy); if (dd > (L.ar || 1) + 0.6) mk(gL, 'line', { x1: L.ax + dx / dd * ((L.ar || 1) + 0.3), y1: L.ay + dy / dd * ((L.ar || 1) + 0.3), x2: qx, y2: qy, stroke: pal.grey, 'stroke-width': 0.16 }); }
        L.draw(L.st ? mk(gL, 'g', { 'data-st': L.st }) : gL, r.c, r.k, pal); // (beta 4.3: a label says which settings are its own)
        if (C.mark && r.ov > 1e-6) mk(gL, 'rect', { x: r.b.x0 - 0.3, y: r.b.y0 - 0.3, width: r.b.x1 - r.b.x0 + 0.6, height: r.b.y1 - r.b.y0 + 0.6, fill: 'none', stroke: pal.clash, 'stroke-width': 0.3, 'stroke-dasharray': '1 0.6', class: 'dsclash' });
      });
      const gO = mk(svg, 'g', {}); (sc.over || []).forEach((f) => f(gO, pal));
      return { clashes, skipped: res.filter((r) => r.skip).length, ids: res.filter((r) => !r.skip && r.ov > 1e-6).map((r) => r.L.id) };
    }
    /* symbols */
    const line = (g, pts, a) => mk(g, 'polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', ...a });
    const poleSym = (g, pal, x, y) => { const r = 1.1, k = r * 0.7; mk(g, 'circle', { cx: x, cy: y, r, fill: 'none', stroke: pal[7], 'stroke-width': 0.16 }); mk(g, 'path', { d: `M${x - k} ${y - k}L${x + k} ${y + k}M${x - k} ${y + k}L${x + k} ${y - k}`, stroke: pal[7], 'stroke-width': 0.16 }); };
    const napSym = (g, pal, x, y) => { mk(g, 'rect', { x: x - 4.8, y: y - 1.8, width: 9.6, height: 3.6, rx: 1.8, fill: pal.bg, stroke: pal[3], 'stroke-width': 0.22 }); mk(g, 'text', { x, y: y + 0.05, 'font-size': 2.6, fill: pal[7], 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': ARIAL }, 'N'); };
    const cloSym = (g, pal, x, y, R) => { const p = []; for (let i = 0; i < 5; i++) { const t = (-90 + i * 72) * Math.PI / 180; p.push([x + R * Math.cos(t), y + R * Math.sin(t)]); } mk(g, 'polygon', { points: p.map((q) => q.join(',')).join(' '), fill: pal[1] }); };
    const photoSym = (g, pal, x, y, w, h) => { mk(g, 'rect', { x, y, width: w, height: h, fill: pal.photo, stroke: pal.grey, 'stroke-width': 0.2 }); mk(g, 'rect', { x: x + 0.3, y: y + 0.3, width: w - 0.6, height: h * 0.55, fill: pal.sky }); mk(g, 'rect', { x: x + w * 0.46, y: y + h * 0.08, width: w * 0.06, height: h * 0.86, fill: pal.grey }); };
    const scaleBar = (g, pal, y) => { line(g, [[4, y], [14, y]], { stroke: pal[7], 'stroke-width': 0.3 }); [4, 14].forEach((x) => line(g, [[x, y - 1], [x, y + 1]], { stroke: pal[7], 'stroke-width': 0.3 })); mk(g, 'text', { x: 16, y: y + 0.8, 'font-size': 2, fill: pal[7], 'font-family': ARIAL }, '10 m (9.1 mm at 1:1100)'); };
    /** A pole's label block (its prefix, ID, clamp types, owner, coordinates), its number, and its clamp tag or callout. */
    function poleLabels(P, p, opts) {
      const ct = S.exp.dxfClampType !== false, Cl = P.clamp, inL = !ct || Cl.place === 'label', N = P.num, lines = [], out = [];
      const clT = p.hw ? (ct && Cl.hw ? p.hw : '') : p.cl ? (ct ? p.cl : p.cl.replace(/^[A-Z0-9]+ /, '')) : '';
      const PP = P.pole, hI = PP.idH || 2.2; // beta 4.3: the pole's ID, its owner's name and its lat/long in their own height and colour (Auto: as before)
      /* beta 6.7 (UX step 4; critic: the preview shows what Basic changes): Pole labels Tidy: one block off the road, beside its pole with no
         line to it, the ID as set (CC over 123456, or CC-123456), then the clamps, owner and lat/long in smaller text (Tidy sizes them) */
      if (S.exp.dxfLabels === 'tidy' && dxfMode() === 'tpl') {
        const sm = hI * 0.72;
        if (p.pre && PP.idForm === 'line') lines.push({ t: `${p.pre}-${p.id}`, h: hI, c: PP.idColor || 3, st: 'pid' });
        else { if (p.pre) lines.push({ t: p.pre, h: hI, c: PP.idColor || 7, st: 'pid' }); lines.push({ t: p.id, h: hI, c: PP.idColor || 3, st: 'pid' }); }
        if (clT && inL) lines.push({ t: clT, h: sm, c: ct ? Cl.color || 4 : 4, st: 'clamp' });
        if (p.own) lines.push({ t: p.own, h: sm, c: PP.ownColor || PP.idColor || 3, st: 'pown' });
        if (p.ll) lines.push({ t: p.ll, h: sm * 0.8, c: PP.llColor || 7, italic: true, serif: true, st: 'pll' });
        out.push(Blk({ id: `b${p.k}`, pri: 80, lines, shrink: true, lead: false, ax: p.x, ay: p.y, ar: 1.3,
          spots: ring({ ax: p.x, ay: p.y, ar: 1.3, def: (d) => ({ cx: p.x + 1.8 + d.w / 2, cy: p.y - 1.8 - d.h / 2 }), pref: (ux, uy) => (uy > -0.1 ? 6 : 0) + (ux < -0.3 ? 0.8 : 0) }) }));
      } else {
      if (p.pre) lines.push({ t: p.pre, h: hI, c: PP.idColor || 7, st: 'pid' });
      lines.push({ t: p.id, h: hI, c: PP.idColor || 3, st: 'pid' });
      if (clT && inL) lines.push({ t: clT, h: hI, c: ct ? Cl.color || 4 : 4, st: 'clamp' });
      if (p.own) lines.push({ t: p.own, h: PP.ownH || hI, c: PP.ownColor || PP.idColor || 3, st: 'pown' });
      if (p.ll) lines.push({ t: p.ll, h: PP.llH ? PP.llH * 1.1 / 1.2 : 1.1, c: PP.llColor || 7, italic: true, serif: true, st: 'pll' });
      out.push(Blk({ id: `b${p.k}`, pri: 80, lines, shrink: true, lead: true, ax: p.x, ay: p.y, ar: 1.3, leadMin: 2.5,
        spots: ring({ ax: p.x, ay: p.y, ar: 1.3, def: (d) => (opts && opts.left ? { cx: p.x - 2.2 - d.w / 2, cy: p.y + 0.3 - d.h / 2 } : { cx: p.x + 2.2 + d.w / 2, cy: p.y + 0.3 - d.h / 2 }), pref: (ux, uy) => (ux < -0.3 ? 1.2 : 0) + (uy > 0.3 ? 2.5 : 0) }) }));
      }
      const R0 = N.d / 2, half = Math.max(R0, N.h * 0.46, N.h / 2), dir = N.place === 'out' ? (opts && opts.outDir) || [0, -1] : (opts && opts.dir) || [-0.985, -0.17], dist = 1.1 + N.g + half;
      out.push({ id: `n${p.k}`, st: 'num', pri: 90, ax: p.x, ay: p.y, size: () => ({ w: half * 2, h: half * 2 }),
        spots: () => { const o = [{ cx: p.x + dir[0] * dist, cy: p.y + dir[1] * dist, d: 0, cost: 0 }], a0 = Math.atan2(dir[1], dir[0]);
          for (const ex of [0, 1.5, 3, 5, 8, 12, 16, 21]) for (let i = 1; i < 24; i++) { const da = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, a = a0 + da, r = dist + ex; o.push({ cx: p.x + Math.cos(a) * r, cy: p.y + Math.sin(a) * r, d: ex + Math.abs(da) * r * 0.35, cost: ex + Math.abs(da) * 2.2 }); }
          return o.sort((x, y) => x.cost - y.cost); },
        draw(g, at, k, pal) { const rc = N.rta && N.rta.on && N.rta.cats.length ? N.rta.cats[p.k % N.rta.cats.length] : null, col = rc ? pal[rc.color] : pal[N.color] || pal[2], bcol = rc ? col : pal[N.bcolor] || col; // (beta 6.5: the sample poles in the RTA/JPA colours, one each)
          if (N.leader) { const dx = at.cx - p.x, dy = at.cy - p.y, dd = Math.hypot(dx, dy); if (dd > 1.1 + half + 0.3) mk(g, 'line', { x1: p.x + dx / dd * 1.1, y1: p.y + dy / dd * 1.1, x2: at.cx - dx / dd * half, y2: at.cy - dy / dd * half, stroke: bcol, 'stroke-width': 0.2 }); }
          if (N.d > 0) mk(g, 'circle', { cx: at.cx, cy: at.cy, r: R0, fill: 'none', stroke: bcol, 'stroke-width': 0.22 });
          mk(g, 'text', { x: at.cx, y: at.cy + N.h * 0.36, 'font-size': N.h, fill: col, 'text-anchor': 'middle', 'font-family': ARIAL }, String(p.k)); } });
      if (clT && !inL) { // a tag or a callout beside the pole
        const call = Cl.place === 'callout', col = Cl.color || 4, dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, dv = dirs[Cl.pos] || [-0.6, -0.8], far = call ? 9 : 3.2;
        out.push({ id: `c${p.k}`, st: 'clamp', pri: 75, shrink: true, ax: p.x, ay: p.y, ar: 1.3, size: (k) => ({ w: tW(clT, Cl.h * k) + 1, h: Cl.h * k * 1.35 }),
          spots: ring({ ax: p.x, ay: p.y, ar: 1.3 + (call ? 6 : 1), def: (d) => ({ cx: p.x + dv[0] * (far + d.w / 2), cy: p.y + dv[1] * (far + d.h / 2) }), pref: (ux, uy) => (Cl.pos === 'auto' ? 0 : Math.hypot(ux - dv[0], uy - dv[1]) * 2) }),
          draw(g, at, k, pal) { const h = Cl.h * k, d = this.size(k), c = pal[col];
            if (call) { const [qx, qy] = nearOnBox(bx(at.cx, at.cy, d.w, d.h), p.x, p.y), dx = qx - p.x, dy = qy - p.y, dd = Math.hypot(dx, dy) || 1; mk(g, 'line', { x1: p.x + dx / dd * 1.3, y1: p.y + dy / dd * 1.3, x2: qx, y2: qy, stroke: c, 'stroke-width': 0.2 }); }
            if (Cl.box) mk(g, 'rect', { x: at.cx - d.w / 2, y: at.cy - d.h / 2, width: d.w, height: d.h, fill: pal.bg, stroke: c, 'stroke-width': 0.18 });
            mk(g, 'text', { x: at.cx, y: at.cy, 'font-size': h.toFixed(3), fill: c, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-family': ARIAL }, clT); } });
      }
      return out;
    }
    const cabT = (k, n) => runLbl(cabWords(k), n);
    const cabH = (P) => P.cab.h || 1.3;
    const idL = (P, id, t, ax, ay, below) => Txt({ id, st: 'id', pri: 70, t, h: P.id.h, c: P.id.color || 7, bold: P.id.bold, shrink: true, lead: true, ax, ay, ar: 2, spots: ring({ ax, ay, ar: 2, def: (d) => ({ cx: ax, cy: ay + below + d.h / 2 }) }) });
    /* the scenes */
    function scStreet(P, C) {
      const sc = { vb: [0, 0, 120, 70], bounds: { x0: 0.5, y0: 0.5, x1: 119.5, y1: 62 }, under: [], over: [], labels: [], obst: [] }, yTop = 44, yBot = 51, yc = 45.4;
      const poles = [{ k: 1, x: 20, y: 41.5, pre: 'CC', id: '4303175', cl: 'CA 8-9', ll: '7.163334°  125.573313°' }, { k: 2, x: 60, y: 40.3, pre: 'CC', id: '4303168', hw: 'RET×2 SC×4', ll: '7.164334°  125.574313°' }, { k: 3, x: 100, y: 41.5, pre: 'CC', id: '4303161', cl: '2A 10-12', own: 'DLPC', ll: '7.165334°  125.575313°' }]; // (beta 4.3: one pole with its owner's name)
      sc.under.push((g, pal) => { line(g, [[0, yTop], [120, yTop]], { stroke: pal.road, 'stroke-width': 0.15 }); line(g, [[0, yBot], [120, yBot]], { stroke: pal.road, 'stroke-width': 0.15 }); line(g, [[0, yc], [120, yc]], { stroke: pal[1], 'stroke-width': 0.5, 'stroke-dasharray': '3 1.5', 'data-st': 'route' }); napSym(g, pal, 60, yc); poles.forEach((p) => poleSym(g, pal, p.x, p.y)); scaleBar(g, pal, 66); });
      sc.obst.push(...segBoxes([0, yc], [120, yc], 0.3), bx(60, yc, 9.8, 3.8), ...poles.map((p) => bx(p.x, p.y, 2.6, 2.6)));
      poles.forEach((p) => sc.labels.push(...poleLabels(P, p)));
      sc.labels.push(idL(P, 'nap', 'NAP-0001', 60, yc, 2.2));
      if (P.cab.on) [[20, 60], [60, 100]].forEach(([a, b], i) => sc.labels.push(Txt({ id: `cab${i}`, st: 'cab', pri: 50, t: cabT('L12', 1), h: cabH(P), c: 1, shrink: true, spots: along({ a: [a, yc], b: [b, yc], side: 1, gap: 0.9 }) })));
      [[20, 60], [60, 100]].forEach(([a, b], i) => sc.labels.push(Txt({ id: `len${i}`, st: 'span', pri: 60, t: '40m', h: P.span.h || 2, c: P.span.color || 7, shrink: true, spots: along({ a: [a, yc], b: [b, yc], side: -1, gap: 0.7 }) }))); // beta 4.3: the span lengths
      sc.labels.push(Txt({ id: 'st', st: 'street', pri: 40, t: 'RIZAL STREET', h: 2.4, c: 2, shrink: true, free: true, spots: road({ horiz: true, lo: 1, hi: 119, c: 48.8, def: 30, offs: [0, 1.2, -0.6], fixed: C.streets === 'fixed' }) }));
      return sc;
    }
    /* Drawing style › Photos: the street again, each pole's photo past its label (the pole, its ID and details, then the photo) at the size
       set, the poles 40 m apart (the plan draws the photos that size where the poles stand 25 m apart or more); no room there: further out,
       with a thin line to its pole */
    function scPhoto(P, C) {
      const L = phTidyMm(P.photo.size) * 1.1, /* (beta 6.7) */ W = L * 0.75, sc = { vb: [0, 0, 132, 88], bounds: { x0: 0.5, y0: 0.5, x1: 131.5, y1: 80 }, under: [], over: [], labels: [], obst: [] }, yTop = 62, yBot = 69, yc = 63.4;
      const poles = [{ k: 1, x: 20, y: 59.5, pre: 'CC', id: '4303175', cl: 'CA 8-9', ll: '7.163334°  125.573313°' }, { k: 2, x: 60, y: 58.3, pre: 'CC', id: '4303168', hw: 'RET×2 SC×4', ll: '7.164334°  125.574313°' }, { k: 3, x: 100, y: 59.5, pre: 'CC', id: '4303161', cl: '2A 10-12', own: 'DLPC', ll: '7.165334°  125.575313°' }];
      sc.under.push((g, pal) => { line(g, [[0, yTop], [132, yTop]], { stroke: pal.road, 'stroke-width': 0.15 }); line(g, [[0, yBot], [132, yBot]], { stroke: pal.road, 'stroke-width': 0.15 }); line(g, [[0, yc], [132, yc]], { stroke: pal[1], 'stroke-width': 0.5, 'stroke-dasharray': '3 1.5', 'data-st': 'route' }); napSym(g, pal, 60, yc); poles.forEach((p) => poleSym(g, pal, p.x, p.y)); scaleBar(g, pal, 84); });
      sc.obst.push(...segBoxes([0, yc], [132, yc], 0.3), bx(60, yc, 9.8, 3.8), ...poles.map((p) => bx(p.x, p.y, 2.6, 2.6)));
      poles.forEach((p) => {
        sc.labels.push(...poleLabels(P, p).filter((l) => l.st !== 'num')); // (a pole with a photo has no number beside it)
        sc.labels.push({ id: `ph${p.k}`, st: 'photo', pri: 79, free: true, ax: p.x, ay: p.y, size: () => ({ w: W, h: L }),
          spots: ring({ ax: p.x, ay: p.y, ar: 1.3, def: () => ({ cx: p.x + 9, cy: p.y - 13 - L / 2 }), pref: (ux, uy) => (uy > 0.2 ? 10 : 0) }), // (never toward the road)
          draw(g, at, k, pal) {
            if (at.d > 2) { const [qx, qy] = nearOnBox(bx(at.cx, at.cy, W, L), p.x, p.y), dx = qx - p.x, dy = qy - p.y, dd = Math.hypot(dx, dy) || 1; mk(g, 'line', { x1: p.x + dx / dd * 1.3, y1: p.y + dy / dd * 1.3, x2: qx, y2: qy, stroke: pal.grey, 'stroke-width': 0.16 }); }
            photoSym(g, pal, at.cx - W / 2, at.cy - L / 2, W, L);
            if (geoOnPlan()) { // beta 7.6 / 2.45.8: the geotag band instead (Same stamp on the plan's photos), as geoStamp draws it: its fields, made-up values
              const F = S.exp.stampFields || [], fs = W * 0.026, lh = fs * 1.32, pad = fs * 0.7, x = at.cx - W / 2, T = [['id', `CC-${p.id}  ·  Concrete`, 1.25, 700], ['coords', `${p.ll.replace(/°\s+/, ', ').replace(/°/g, '')}   ±4.0 m`, 1, 400], ['addr', 'Main St., Brgy. Centro, Sample City', 1, 400], ['utm', 'UTM 51N   E 785000.00   N 792000.00', 1, 400]].filter((l) => F.includes(l[0]));
              const last = [F.includes('time') ? 'Nov 1, 2026, 08:00' : '', F.includes('by') ? 'Juan Dela Cruz' : '', F.includes('project') ? 'Sample project' : ''].filter(Boolean).join('   ·   '); if (last) T.push(['last', last, 1, 400]);
              if (T.length) { const bh = pad * 2 + lh * T.length + fs * 0.25; let y = at.cy + L / 2 - bh; mk(g, 'rect', { x, y, width: W, height: bh, fill: '#000', 'fill-opacity': 0.6 }); mk(g, 'rect', { x, y, width: Math.max(fs * 0.3, W * 0.01), height: bh, fill: '#4dabf7' }); y += pad;
                T.forEach(([k, t, m, wt], i) => { mk(g, 'text', { x: x + pad * 1.6, y: y + fs * m * 0.85, 'font-size': fs * m, 'font-weight': wt, fill: '#fff', 'font-family': ARIAL }, t); y += i === 0 && k === 'id' ? lh * 1.25 : lh; }); }
            } else if (P.photo.stamp !== 'off') { // beta 6.4: its stamp, as planStamp burns it in (lat, long; the address under it)
              const x = at.cx - W / 2, fs = Math.min(W * 0.93 / 9, L * 0.1), fa = fs * 0.86, T = [[p.ll.replace(/°\s+/, ', ').replace(/°/g, ''), fs, 700]].concat(P.photo.stamp === 'addr' ? [['Main St., Brgy. Centro,', fa, 600], ['Sample City', fa, 600]] : []);
              let y = at.cy + L / 2 - fs * 0.64 - T.reduce((t, l) => t + l[1] * 1.16, 0); mk(g, 'rect', { x, y, width: W, height: at.cy + L / 2 - y, fill: '#000', 'fill-opacity': 0.66 }); y += fs * 0.32;
              T.forEach(([t, h, wt]) => { mk(g, 'text', { x: x + W * 0.035, y: y + h * 0.85, 'font-size': h, 'font-weight': wt, fill: '#fff', 'font-family': ARIAL, ...(wt === 700 ? { textLength: W * 0.93, lengthAdjust: 'spacingAndGlyphs' } : {}) }, t); y += h * 1.16; });
            } } });
      });
      sc.labels.push(idL(P, 'nap', 'NAP-0001', 60, yc, 2.2));
      if (P.cab.on) [[20, 60], [60, 100]].forEach(([a, b], i) => sc.labels.push(Txt({ id: `cab${i}`, st: 'cab', pri: 50, t: cabT('L12', 1), h: cabH(P), c: 1, shrink: true, spots: along({ a: [a, yc], b: [b, yc], side: 1, gap: 0.9 }) })));
      [[20, 60], [60, 100]].forEach(([a, b], i) => sc.labels.push(Txt({ id: `len${i}`, st: 'span', pri: 60, t: '40m', h: P.span.h || 2, c: P.span.color || 7, shrink: true, spots: along({ a: [a, yc], b: [b, yc], side: -1, gap: 0.7 }) })));
      sc.labels.push(Txt({ id: 'st', st: 'street', pri: 40, t: 'RIZAL STREET', h: 2.4, c: 2, shrink: true, free: true, spots: road({ horiz: true, lo: 1, hi: 131, c: 66.8, def: 30, offs: [0, 1.2, -0.6], fixed: C.streets === 'fixed' }) }));
      return sc;
    }
    function scCrowd(P, C) {
      const sc = { vb: [0, 0, 120, 86], bounds: { x0: 0.5, y0: 0.5, x1: 119.5, y1: 85.5 }, under: [], over: [], labels: [], obst: [] }, yc = 55.4, xc = 75.4;
      const poles = [[4, 14, 51.5, '4303201', 'CA 8-9'], [5, 36, 51.5, '4303202', 'CA 8-9'], [6, 56, 51.5, '4303203', 'CA 10-12'], [7, 67, 51.5, '4303204', '2A 10-12'], [8, 72, 34, '4303205', 'CA 8-9'], [9, 72, 14, '4303206', 'CA 8-9'], [10, 98, 51.5, '4303207', 'CA 8-9']]
        .map(([k, x, y, id, cl], i) => ({ k, x, y, pre: 'CC', id, cl, ll: `7.061${21 + i}° 125.604${32 + i * 8}°` }));
      sc.under.push((g, pal) => {
        [[[0, 54], [74, 54]], [[82, 54], [120, 54]], [[0, 62], [120, 62]], [[74, 0], [74, 54]], [[82, 0], [82, 54]]].forEach((p) => line(g, p, { stroke: pal.road, 'stroke-width': 0.15 }));
        line(g, [[0, yc], [xc, yc], [xc, 0]], { stroke: pal[1], 'stroke-width': 0.5, 'stroke-dasharray': '3 1.5', 'data-st': 'route' }); line(g, [[xc, yc], [120, yc]], { stroke: pal[1], 'stroke-width': 0.5, 'stroke-dasharray': '3 1.5', 'data-st': 'route' });
        napSym(g, pal, 56, yc); cloSym(g, pal, 67, yc, 1.8);
        mk(g, 'path', { d: 'M45.4 45.6h3.2v-2.3l-1.6-1.4-1.6 1.4z', fill: 'none', stroke: pal.grey, 'stroke-width': 0.3 }); mk(g, 'path', { d: 'M86 43.6v4.2M84.5 45h3', stroke: pal.grey, 'stroke-width': 0.45 });
        poles.forEach((p) => poleSym(g, pal, p.x, p.y)); });
      sc.obst.push(...polyBoxes([[0, yc], [xc, yc], [xc, 0]], 0.3), ...segBoxes([xc, yc], [120, yc], 0.3), bx(56, yc, 9.8, 3.8), bx(67, yc, 4, 4), bx(47, 44, 4, 4), bx(86, 45.6, 4, 4.6), ...poles.map((p) => bx(p.x, p.y, 2.6, 2.6)));
      poles.forEach((p) => sc.labels.push(...poleLabels(P, p, p.x === 72 ? { left: true, dir: [-0.985, 0.17], outDir: [-1, 0] } : null)));
      sc.labels.push(idL(P, 'nap', 'NAP-0003', 56, yc, 2.2), idL(P, 'clo', 'CLO-0001', 67, yc, 2.2));
      if (P.cab.on) sc.labels.push(Txt({ id: 'cab1', st: 'cab', pri: 50, t: cabT('L12', 1), h: cabH(P), c: 1, shrink: true, spots: along({ a: [14, yc], b: [36, yc], side: 1, gap: 0.9 }) }),
        Txt({ id: 'cab2', st: 'cab', pri: 50, t: cabT('L12', 1), h: cabH(P), c: 1, rot: -90, shrink: true, spots: along({ a: [xc, 34], b: [xc, 14], side: 1, gap: 0.9 }) }),
        Txt({ id: 'cab3', st: 'cab', pri: 50, t: cabT('F24', 2), h: cabH(P), c: 1, shrink: true, spots: along({ a: [67, yc], b: [120, yc], side: 1, gap: 0.9 }) }));
      sc.labels.push(Txt({ id: 'st1', st: 'street', pri: 40, t: 'RIZAL STREET', h: 2.4, c: 2, shrink: true, free: true, spots: road({ horiz: true, lo: 1, hi: 119, c: 59.2, def: 26, offs: [0, 1.2, -0.6], fixed: C.streets === 'fixed' }) }),
        Txt({ id: 'st2', st: 'street', pri: 40, t: 'MABINI STREET', h: 2.4, c: 2, rot: -90, shrink: true, free: true, spots: road({ horiz: false, lo: 1, hi: 53, c: 78.4, def: 22, offs: [0, 1.4, -1], fixed: C.streets === 'fixed' }) }));
      const lm = (id, t, ax, ay) => Txt({ id, st: 'mark', pri: 20, t, h: 2.2, c: 'grey', shrink: true, lead: true, optional: true, off: C.marks === 'hide', ax, ay, ar: 2, spots: ring({ ax, ay, ar: 2, def: (d) => ({ cx: ax + 2.6 + d.w / 2, cy: ay }) }) });
      sc.labels.push(lm('lm1', 'BARANGAY HALL', 47, 44.3), lm('lm2', 'SAN ROQUE CHAPEL', 86, 45.6));
      return sc;
    }
    /* the tower site: its point at TS, the sheet's edge (R-12 / R-13) at y 104 */
    const TS = [50.6, 96], SHEETY = 104, TP = [{ k: 1, x: 30.2, y: 9.5, pre: 'CC', id: '4303122', cl: 'CA 8-9', ll: '7.10358° 125.61750°' }, { k: 2, x: 32.2, y: 50, id: 'GT-0207', cl: 'CA 8-9', ll: '7.10339° 125.61796°' }, { k: 3, x: 34.2, y: 88, pre: 'CC', id: '4303106', cl: 'CA 10-12', own: 'DLPC', ll: '7.10304° 125.61815°' }];
    const TPH = [[6, 20, 14, 17], [8, 56, 14, 17], [10, 82, 14, 17], [88, 74, 14, 17]], TCAB = [[0, 10.5], [30.2, 9.5], [32.2, 50], [34.2, 88], TS];
    const tphOf = (P) => { const f = phTidyMm(P.photo.size) / 18; /* (beta 6.7: as printed, 1 at Normal) */ if (f === 1) return TPH; let y1 = -1e9; // (Photos: at the size set, each on its side of the cable, kept apart)
      return TPH.map(([x, y, w, h], i) => { const W = w * f, H = h * f, left = x < 50, y0 = left && i ? Math.max(y + h / 2 - H / 2, y1 + 1.5) : y + h / 2 - H / 2; if (left) y1 = y0 + H; return [left ? x + w - W : x, y0, W, H]; }); };
    const roadL = (y) => 34 + 0.05 * y, roadR = (y) => 42 + 0.05 * y;
    function placeTower(point, PH) {
      const [sx, sy] = TS; if (point) return { ax: sx, base: sy, k: 1, moved: false };
      const pts = [...TP.map((p) => [p.x, p.y]), [36.5, 89.5]];
      const cost = (ax, base, k) => { const x0 = ax - 12.4 * k - 0.6, x1 = ax + 12.4 * k + 0.6, y0 = base - 48 * k - 0.6, y1 = base + 0.6; if (y1 > SHEETY - 2 || y0 < 2 || x0 < 2 || x1 > 148) return null;
        let c = 0; pts.forEach(([x, y]) => { const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)); if (d < 3) c += 100; else if (d < 8) c += 10; });
        polyBoxes(TCAB, 0.3).forEach((b) => { if (ovA(b, { x0, y0, x1, y1 }) > 0) c += 1.5; });
        PH.forEach(([x, y, w, h]) => { if (ovA({ x0: x, y0: y, x1: x + w, y1: y + h }, { x0, y0, x1, y1 }) > 0) c += 60; });
        for (let y = y0; y <= y1; y += 2) c += Math.max(0, Math.min(x1, roadR(y)) - Math.max(x0, roadL(y))) * 0.02;
        return c; };
      let best = null;
      for (const [k, kc] of [[1, 0], [0.75, 25], [0.5, 60]]) for (const gp of [8, 12, 18, 26]) {
        const w = 12.4 * k, h = 48 * k;
        for (const sd of [1, -1]) for (const by of [0, -h / 2]) { const ax = sx + sd * (w + gp), base = sy - by, c0 = cost(ax, base, k); if (c0 == null) continue; const c = c0 + kc + gp * 0.5 + (by ? 2 : 0); if (!best || c < best.c) best = { ax, base, k, moved: true, c }; }
        const c0 = cost(sx, sy - gp, k); if (c0 != null) { const c = c0 + kc + gp * 0.5 + 3; if (!best || c < best.c) best = { ax: sx, base: sy - gp, k, moved: true, c }; }
      }
      return best || { ax: sx, base: sy, k: 0.5, moved: false };
    }
    function towerG(g, pal, ax, base, k, col) {
      const H = 48 * k, hb = 12.4 * k, ht = 1.6 * k, xl = (f) => ax - (hb * (1 - f) + ht * f), xr = (f) => ax + (hb * (1 - f) + ht * f), y = (f) => base - H * f, c = pal[col];
      const L = (x1, y1, x2, y2) => mk(g, 'line', { x1, y1, x2, y2, stroke: c, 'stroke-width': 0.24 });
      L(xl(0), y(0), xl(1), y(1)); L(xr(0), y(0), xr(1), y(1)); L(ax, y(0), ax, y(1));
      const lv = [0, 0.15, 0.31, 0.47, 0.62, 0.76, 0.89, 1]; lv.forEach((f) => L(xl(f), y(f), xr(f), y(f)));
      for (let i = 1; i < lv.length; i++) { const a = lv[i - 1], b = lv[i]; L(xl(a), y(a), ax, y(b)); L(ax, y(a), xl(b), y(b)); L(xr(a), y(a), ax, y(b)); L(ax, y(a), xr(b), y(b)); }
      [xl(0), ax, xr(0)].forEach((x) => mk(g, 'rect', { x: x - 0.9 * k, y: base - 0.9 * k, width: 1.8 * k, height: 1.8 * k, fill: 'none', stroke: c, 'stroke-width': 0.24 }));
      L(ax, y(1), ax, y(1) - 2.5 * k);
    }
    function maskName(g, pal, cx, cy, nm, id, maxW, col) {
      const h = Math.max(1.5, Math.min(2.6, maxW / (nm.length * 0.66))), hp = h * 0.8, w = Math.max(tW(nm, h, true), tW(id, hp, false)) + 1.2, H = h * 1.25 + hp * 1.25 + 0.8;
      mk(g, 'rect', { x: cx - w / 2, y: cy - H / 2, width: w, height: H, fill: pal.mask });
      mk(g, 'text', { x: cx, y: cy - H / 2 + 0.4 + h * 0.95, 'font-size': h.toFixed(2), 'font-weight': 700, fill: pal[col], 'text-anchor': 'middle', 'font-family': ARIAL }, nm);
      mk(g, 'text', { x: cx, y: cy - H / 2 + 0.4 + h * 1.25 + hp * 0.95, 'font-size': hp.toFixed(2), fill: pal[col], 'text-anchor': 'middle', 'font-family': ARIAL }, id);
    }
    /** The curved planning arrow from A (the tower's side that faces its point) to B (the point): a tapered shaft, a solid head. */
    function curveArrow(A, B, r) {
      const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); let nx = -dy / L, ny = dx / L; if (ny > 0) { nx = -nx; ny = -ny; }
      const Cc = [(A[0] + B[0]) / 2 + nx * L * 0.5, (A[1] + B[1]) / 2 + ny * L * 0.5], Pq = (t) => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * Cc[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * Cc[1] + t * t * B[1]];
      const N = 80, pts = [], cum = [0]; for (let i = 0; i <= N; i++) { pts.push(Pq(i / N)); if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
      const Sl = cum[N], at = (sv) => { let i = 1; while (i < N && cum[i] < sv) i++; const f = (sv - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), tx = pts[i][0] - pts[i - 1][0], ty = pts[i][1] - pts[i - 1][1], tl = Math.hypot(tx, ty) || 1; return { x: pts[i - 1][0] + tx * f, y: pts[i - 1][1] + ty * f, ux: tx / tl, uy: ty / tl }; };
      const hl = Math.min(4, Math.max(2.8, Sl * 0.26)), hw = hl * 0.6, w0 = 0.3, w1 = hl * 0.42, sTip = Sl - (r || 1.1), sBase = sTip - hl, left = [], right = [];
      for (let i = 0; i <= 24; i++) { const q = at(sBase * i / 24), w = (w0 + (w1 - w0) * Math.pow(i / 24, 1.4)) / 2; left.push([q.x - q.uy * w, q.y + q.ux * w]); right.push([q.x + q.uy * w, q.y - q.ux * w]); }
      const b = at(sBase), t = at(sTip);
      return { shaft: left.concat(right.reverse()), head: [[t.x, t.y], [b.x - b.uy * hw, b.y + b.ux * hw], [b.x + b.uy * hw, b.y - b.ux * hw]], mid: pts.filter((p, i) => i % 4 === 0), dir: [b.ux, b.uy] };
    }
    function scTower(P, C) {
      const point = P.site.move === 'point', PH = tphOf(P), T = placeTower(point, PH), [sx, sy] = TS, K = T.k, top = T.base - 48 * K, col = 5, nameMode = P.site.name;
      const sc = { vb: [0, 30, 120, 82], bounds: { x0: 1, y0: 1, x1: 119, y1: SHEETY - 2 }, under: [], over: [], labels: [], obst: [] };
      sc.under.push((g, pal) => {
        line(g, [0, 160].map((y) => [roadL(y), y]), { stroke: pal.road, 'stroke-width': 0.15 }); line(g, [0, 160].map((y) => [roadR(y), y]), { stroke: pal.road, 'stroke-width': 0.15 });
        line(g, TCAB, { stroke: pal[1], 'stroke-width': 0.55, 'stroke-dasharray': '3 1.5', 'data-st': 'route' });
        PH.forEach(([x, y, w, h]) => photoSym(g, pal, x, y, w, h));
        cloSym(g, pal, 36.5, 89.8, 2.1); TP.forEach((p) => poleSym(g, pal, p.x, p.y));
        mk(g, 'line', { x1: 0, y1: SHEETY, x2: 150, y2: SHEETY, stroke: pal[6], 'stroke-width': 0.35, 'stroke-dasharray': '2.4 1.4' });
        mk(g, 'text', { x: 118, y: SHEETY - 1.2, 'font-size': 2.4, fill: pal[6], 'text-anchor': 'end', 'font-family': ARIAL }, 'R-12'); mk(g, 'text', { x: 118, y: SHEETY + 3.2, 'font-size': 2.4, fill: pal[6], 'text-anchor': 'end', 'font-family': ARIAL }, 'R-13'); });
      sc.obst.push(...polyBoxes(TCAB, 0.3), ...PH.map(([x, y, w, h]) => ({ x0: x, y0: y, x1: x + w, y1: y + h })), bx(36.5, 89.8, 4.4, 4.4), ...TP.map((p) => bx(p.x, p.y, 2.6, 2.6)), bx(sx, sy, 2.4, 2.4));
      if (!point) sc.obst.push({ x0: T.ax - 12.4 * K - 0.4, y0: top - 0.4, x1: T.ax + 12.4 * K + 0.4, y1: T.base + 0.4 });
      let AG = null;
      if (T.moved && P.site.arrow) { const f = 0.1, side = sx < T.ax ? -1 : 1, beside = Math.abs(sx - T.ax) > 12.4 * K;
        const A = beside ? [T.ax + side * (12.4 * K * (1 - f) + 1.6 * K * f + 0.8), T.base - 48 * K * f] : sy > T.base ? [T.ax, T.base + 0.8] : [T.ax, top - 0.8];
        AG = curveArrow(A, [sx, sy], 1.1); sc.obst.push(...polyBoxes(AG.mid, 1.1)); }
      TP.forEach((p) => sc.labels.push(...poleLabels(P, p)));
      [[[30.2, 9.5], [32.2, 50], '41m'], [[32.2, 50], [34.2, 88], '38m'], [[34.2, 88], TS, '18m']].forEach(([a, b, t], i) => { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, rot = ang > 90 ? ang - 180 : ang < -90 ? ang + 180 : ang; sc.labels.push(Txt({ id: `sp${i}`, pri: 30, t, h: 2.2, c: 7, rot, shrink: true, spots: along({ a, b, side: 1, gap: 0.8 }) })); });
      sc.labels.push(Blk({ id: 'clo', pri: 60, lines: [{ t: 'PROPOSED', h: 2.2, c: 7 }, { t: 'CLOSURE', h: 2.2, c: 7 }], shrink: true, lead: true, ax: 36.5, ay: 89.8, ar: 2.2, spots: ring({ ax: 36.5, ay: 89.8, ar: 2.2, def: (d) => ({ cx: 36.5 - 2.6 - d.w / 2, cy: 89.8 + 2.4 + d.h / 2 }) }) }));
      const NM = 'DEMO SITE MATINA', ID = 'DVO-0042';
      if (nameMode !== 'on') { const X = 12.4 * K, cands = (d) => { const out = [], f = (cx, cy, c) => out.push({ cx, cy, d: 0, cost: c });
          if (nameMode === 'top') { f(T.ax, top - 3.2 - d.h / 2, 0); f(T.ax + X * 0.5, top - 3.2 - d.h / 2, 1); f(T.ax - X * 0.5, top - 3.2 - d.h / 2, 1); }
          else if (nameMode === 'bottom') { f(T.ax, T.base + 1.4 + d.h / 2, 0); f(T.ax + X * 0.4, T.base + 1.4 + d.h / 2, 1); }
          for (const dy of [0.62, 0.45, 0.8, 0.3]) { f(T.ax + X + 1.4 + d.w / 2, T.base - 48 * K * dy, 2 + dy); f(T.ax - X - 1.4 - d.w / 2, T.base - 48 * K * dy, 2.2 + dy); }
          return out.sort((a, b) => a.cost - b.cost); };
        sc.labels.push(Blk({ id: 'site', pri: 85, lines: [{ t: NM, h: 2.4, c: col, bold: true }, { t: ID, h: 1.9, c: col }], shrink: true, spots: cands })); }
      sc.over.push((g, pal) => {
        towerG(g, pal, T.ax, T.base, K, col);
        if (nameMode === 'on') maskName(g, pal, T.ax, T.base - 48 * K * 0.27, NM, ID, 24.8 * K * 0.95, col);
        mk(g, 'circle', { cx: sx, cy: sy, r: 0.9, fill: pal[col] });
        if (AG) { const c = pal[P.site.acol || col], w = mk(g, 'g', { class: 'arw-nudge', style: `--dx:${(AG.dir[0] * 0.8).toFixed(2)}px;--dy:${(AG.dir[1] * 0.8).toFixed(2)}px` }), pl = (p) => p.map((q) => `${q[0].toFixed(2)},${q[1].toFixed(2)}`).join(' ');
          mk(w, 'polygon', { points: pl(AG.shaft), fill: c, class: 'dsarrow' }); mk(w, 'polygon', { points: pl(AG.head), fill: c }); }
        else if (T.moved) mk(g, 'line', { x1: sx, y1: sy, x2: T.ax - 12.4 * K, y2: T.base, stroke: pal.grey, 'stroke-width': 0.2 }); });
      sc.tower = T;
      return sc;
    }
    /** beta 6.0: Drawing style › Grid: a GEO sheet's cell and its neighbours, its name in the corner chosen at the height and colour chosen
        (Auto: a tenth of the sheet, the template's layer colour), drawn first: the details (road, cable, poles, their labels) over it. */
    function gridPrev(P, svg) {
      while (svg.firstChild) svg.removeChild(svg.firstChild); svg.setAttribute('viewBox', '0 0 120 70'); svg.style.aspectRatio = '120 / 70';
      const G = P.grid, g = mk(svg, 'g', {}), x0 = 28, y0 = 3, C = 64, mx = C * 0.04, my = C * 0.03, h = G.h ? C * 0.1 * G.h / 27 : C * 0.1, col = G.color ? PAL[G.color] : S.exp.dxfLabels === 'tidy' ? '#c8c8c8' : PAL[2]; // (beta 6.0: Tidy's Auto: light grey)
      mk(g, 'rect', { x: 0, y: 0, width: 120, height: 70, fill: PAL.bg });
      const [sx, sy] = { tr: [1, 1], tl: [-1, 1], br: [1, -1], bl: [-1, -1] }[G.pos], tx = sx > 0 ? x0 + C - mx : x0 + mx, ty = sy > 0 ? y0 + my + h * 0.8 : y0 + C - my;
      mk(g, 'text', { x: tx, y: ty, 'font-size': h.toFixed(2), fill: col, 'text-anchor': sx > 0 ? 'end' : 'start', 'font-family': ARIAL }, 'B-2');
      mk(g, 'path', { d: 'M0 44 L120 30 M0 52 L120 38', stroke: PAL.road, 'stroke-width': 0.35, fill: 'none' }); mk(g, 'path', { d: 'M0 47 L120 33', stroke: PAL[1], 'stroke-width': 0.6, fill: 'none' });
      [[8, 46.1], [40, 42.3], [72, 38.6], [104, 34.8]].forEach(([x, y], i) => { mk(g, 'circle', { cx: x, cy: y - 2.6, r: 1.1, fill: 'none', stroke: PAL[7], 'stroke-width': 0.3 }); mk(g, 'text', { x: x + 1.8, y: y - 6, 'font-size': 2.6, fill: PAL[7], 'font-family': ARIAL }, `CC-01${i + 4}0`); mk(g, 'text', { x: x + 1.8, y: y - 3.4, 'font-size': 1.6, fill: PAL[7], 'font-family': ARIAL }, 'CONC · 9M'); });
      if (G.pos === 'tr' || G.pos === 'tl') mk(g, 'text', { x: sx > 0 ? x0 + C - 9 : x0 + 4, y: y0 + my + h * 0.55, 'font-size': 2.6, fill: PAL[7], 'font-family': ARIAL }, 'CC-0199'); // (a label over the name: it stays readable)
      [x0, x0 + C].forEach((x) => mk(g, 'line', { x1: x, y1: 0, x2: x, y2: 70, stroke: PAL[6], 'stroke-width': 0.3 })); [y0, y0 + C].forEach((y) => mk(g, 'line', { x1: 0, y1: y, x2: 120, y2: y, stroke: PAL[6], 'stroke-width': 0.3 }));
    }
    /* state and layout */
    let scene = 'street', compact = false, big = false, wired = false, last = null, shrink = 220, soonT = 0, pickAt = 0; // (shrink: how much shorter the preview gets; the settings stay put)
    const NAMES = { street: 'Street', photo: 'Photos', crowd: 'Crowded corner', tower: 'Tower site', vic: 'Location map', grid: 'Map sheets' };
    const body = () => $('drwStyle').querySelector('.dsbody'), col = () => $('dsPrevCol');
    /* beta 6.7 (UX step 4): no part chips: the scene is the one of the Advanced section opened (Basic: the street, or the photos while a
       photo row is changed); only that scene is drawn, after a 150 ms pause while settings change (slow phones) */
    function render(P) {
      wire(); clearTimeout(soonT); soonT = 0; P = P || plStyle(); const svg = $('stPrev'); if (!svg) return;
      const C = { auto: P.crowd.auto, min: P.crowd.min / 100, move: P.crowd.move, leader: P.crowd.leader, streets: P.crowd.streets, marks: P.crowd.marks, mark: $('dsMark').checked };
      let r = null;
      if (scene === 'vic') { while (svg.firstChild) svg.removeChild(svg.firstChild); drawVicPreview(P, svg); }
      else if (scene === 'grid') gridPrev(P, svg); // beta 6.0
      else r = paint(svg, scene === 'crowd' ? scCrowd(P, C) : scene === 'tower' ? scTower(P, C) : scene === 'photo' ? scPhoto(P, C) : scStreet(P, C), C);
      svg.setAttribute('preserveAspectRatio', compact ? 'xMidYMid slice' : 'xMidYMid meet');
      const cap = $('dsCap'); cap.textContent = '';
      const a = document.createElement('span'); a.textContent = `${NAMES[scene]} · ${r && dxfMode() === 'tpl' ? `${S.exp.dxfLabels === 'tidy' ? 'Tidy' : 'Standard'} labels · ` : ''}`; const b = document.createElement('span'); // (beta 6.7, UX step 4: Basic's Pole labels, said)
      if (!r) b.textContent = scene === 'grid' ? `the sheet’s name ${{ tr: 'top right', tl: 'top left', br: 'bottom right', bl: 'bottom left' }[P.grid.pos]}, the details over it` : 'the route and the project area';
      else { b.className = `ov ${r.clashes ? 'bad' : 'good'}`; b.textContent = r.clashes ? `${r.clashes} label${r.clashes > 1 ? 's' : ''} overlap` : 'nothing overlaps'; }
      cap.append(a, b); if (scene === 'photo') cap.append(` · ${phTidyMm(P.photo.size)} mm photos`); if (r && r.skipped) cap.append(` · ${r.skipped} landmark name${r.skipped > 1 ? 's' : ''} left out (no room)`);
      svg.setAttribute('aria-label', `Preview: ${NAMES[scene]}. ${b.textContent}.`);
      last = { scene, clashes: r ? r.clashes : 0, skipped: r ? r.skipped : 0, ids: r ? r.ids : [] };
      markPicked();
    }
    function soon() { if (soonT) return; soonT = setTimeout(() => { soonT = 0; if (!$('drwStyle').hidden) render(); }, 150); }
    /* beta 4.3 (MarkT): a label of the preview is tapped: the settings that are its own come into view and are marked, and the label is framed.
       ST: the label's kind -> its rows. beta 6.7 (UX step 4; critic): the rows' one home: Basic (the photos: size and stamp) or the Advanced
       section (opened, with its Colours and sizes); Clamp types on/off is Basic's switch, the rest of the clamp boxes Advanced's. */
    const ST = { num: ['stNumCol', 'stNumBCol', 'stNumH', 'stNumD', 'stNumG', 'stNumLeader', 'stNumPlace'], pid: ['stPoleIdForm', 'stPoleIdH', 'stPoleIdCol'], pown: ['stPoleOwnH', 'stPoleOwnCol'], pll: ['stPoleLlForm', 'stPoleLlH', 'stPoleLlCol'], span: ['stSpanH', 'stSpanCol'], clamp: ['stClPlace', 'stClPos', 'stClCol', 'stClH', 'stClBox', 'stClHw'], id: ['stIdBold', 'stIdCol', 'stIdH'],
      cab: ['stCabOn', 'stCabW', 'stCabPer', 'stCabH'], street: ['stCrowdStreets'], mark: ['stLmIcons', 'stCrowdMarks'], photo: ['stPhSize', 'stPhStamp', 'stPhLead'], route: ['stCabRoute', 'stCabOn', 'stCabW', 'stCabPer', 'stCabH'] }; // (beta 6.7: route, the cable itself)
    const ST_NAME = { num: 'the numbers beside the points', pid: 'the pole ID', pown: 'the owner’s name', pll: 'the lat/long', span: 'the span lengths', clamp: 'the clamp types', id: 'the box names (NAPs, closures, boxes)', cab: 'the cable names', street: 'the street names', mark: 'the landmarks', photo: 'the photos', route: 'the fiber cable: how it runs between points, and its name' };
    let picked = null, pickT = 0;
    const rowsOf = (key) => (ST[key] || []).map((id) => { const el = $(id); return el ? (el.classList.contains('stgrp') ? el : el.closest('.strow, .psrow, .swrow')) : null; }).filter(Boolean); // (beta 6.7, UX step 4: a Basic row too)
    function markPicked() {
      const svg = $('stPrev'); if (!svg) return; svg.querySelectorAll('.dspick').forEach((x) => x.remove()); if (!picked) return;
      svg.querySelectorAll(`[data-st="${picked}"]`).forEach((el) => { let b = null; try { b = el.getBBox(); } catch (e) { b = null; } if (!b || !(b.width > 0)) return;
        const tf = el.getAttribute('transform'), r = mk(svg, 'rect', { x: (b.x - 0.5).toFixed(2), y: (b.y - 0.4).toFixed(2), width: (b.width + 1).toFixed(2), height: (b.height + 0.8).toFixed(2), fill: 'none', stroke: '#ffd43b', 'stroke-width': 0.28, 'stroke-dasharray': '1.2 0.7', class: 'dspick', 'pointer-events': 'none' }); if (tf) r.setAttribute('transform', tf); });
    }
    /** Brings a row of Plan style into view under the preview (sticky on a phone). */
    function toRow(top) {
      const bd = body(); if (!bd || !top) return;
      const go = () => { const rb = bd.getBoundingClientRect(), rt = top.getBoundingClientRect(), pc = col(), stick = narrow() && pc ? pc.getBoundingClientRect().bottom - rb.top : 0; bd.scrollTop += rt.top - rb.top - Math.max(12, stick + 10); };
      // beta 6.8 (UX step 6; reviewer): the scroll folds the preview (onScroll, compact): measured again then, so the row sits just under
      // the smaller preview, not where the large one ended (on a small phone with large text: under the Reset / Done footer)
      const c0 = compact; go(); if (!$('drwStyle').hidden) { onScroll(); if (compact !== c0) go(); }
    }
    function pick(key) {
      const rows = rowsOf(key); if (!rows.length) return false;
      // beta 6.7 (UX step 4): its section and its Colours and sizes opened (the scene stays: the label tapped is in it). (beta 7.8, Plan style cards):
      // its card (or More settings and its section), the other cards closed
      pickAt = Date.now(); plOne(rows.map((x) => x.closest('details.stsec')));
      rows.forEach((x) => { for (let d = x.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) if (!d.open) d.open = true; });
      picked = key; render();
      const root = $('drwStyle'); root.querySelectorAll('.sthl').forEach((x) => x.classList.remove('sthl')); rows.forEach((x) => x.classList.add('sthl'));
      toRow(rows[0]);
      const cap = $('dsCap'); if (cap) { const s = document.createElement('span'); s.className = 'dspk'; s.textContent = ` · ${ST_NAME[key] || key}: settings marked below`; cap.append(s); }
      clearTimeout(pickT); pickT = setTimeout(() => { root.querySelectorAll('.sthl').forEach((x) => x.classList.remove('sthl')); }, 9000);
      return true;
    }
    function setScene(sn) { if (sn === scene || !NAMES[sn]) return; scene = sn; picked = null; render(); } // (beta 6.7, UX step 4: the settings stay where they are)
    const picking = () => Date.now() - pickAt < 400; // (a section opened by a tap on the preview keeps the scene tapped)
    const narrow = () => { const bd = body(); return !bd || bd.clientWidth < 720; };
    function setCompact(on) {
      if (on === compact) return; const c = col(), h0 = c.getBoundingClientRect().height, st0 = body().scrollTop; compact = on; c.classList.toggle('compact', on);
      $('stPrev').setAttribute('preserveAspectRatio', on ? 'xMidYMid slice' : 'xMidYMid meet'); const d = c.getBoundingClientRect().height - h0; if (on && d < 0) shrink = -d; body().scrollTop = st0 + d; // (the settings stay where they were; beta 6.7, UX step 4: from where it was, as the end of the list may have moved it already: the last row stayed half under the foot)
    }
    function onScroll() {
      const bd = body(); if (!bd || $('drwStyle').hidden) return; const nb = narrow(); $('dsBig').hidden = !nb;
      if (!nb || big) { if (compact) setCompact(false); return; }
      if (!compact && bd.scrollTop > 150 + shrink) setCompact(true); else if (compact && bd.scrollTop < 20) setCompact(false); // (the gap: no back and forth at the threshold)
    }
    function setBig(on) { big = !!on; const c = col(); if (c) c.classList.toggle('big', big); const b = $('dsBig'); if (b) { b.setAttribute('aria-pressed', String(big)); b.setAttribute('aria-label', big ? 'Make the preview smaller' : 'Enlarge the preview'); b.title = b.getAttribute('aria-label'); } }
    function reset() { picked = null; compact = false; setBig(false); const c = col(); if (c) c.classList.remove('compact', 'kbd'); const bd = body(); if (bd) bd.scrollTop = 0; }
    function wire() {
      if (wired) return; wired = true;
      const root = $('drwStyle');
      // beta 6.7 (UX step 4): a section opened shows its part of the plan (Plan file: the scene stays). (beta 7.8, Plan style cards): a card or a
      // section of More settings; the last one closed: the street again
      root.querySelectorAll('details.stsec').forEach((d) => d.addEventListener('toggle', () => {
        if (picking()) return;
        if (d.open) { if (d.dataset.scene) setScene(d.dataset.scene.split(' ')[0]); return; }
        if (!root.querySelector('details.stsec[open]')) setScene('street');
      }));
      // (beta 7.8, Plan style cards): one card open at a time: a card (or a section of More settings) opened by a tap closes the others, and comes
      // up just under the preview, its rows under it
      root.addEventListener('click', (e) => { const s = e.target.closest('details.stsec > summary'), d = s && s.parentElement; if (!d || d.open) return; plOne([d]); setTimeout(() => { if (d.open) toRow(d); }, 0); });
      // beta 4.3: a tap on the preview: the label under the finger, or the nearest one within reach (the labels are small on a phone); on empty ground the marks go
      $('stPrev').addEventListener('click', (e) => { let best = null; $('stPrev').querySelectorAll('[data-st]').forEach((el) => { const r = el.getBoundingClientRect(); if (!(r.width > 0 || r.height > 0)) return;
          const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), d = Math.hypot(dx, dy), ar = r.width * r.height; if (d <= 14 && (!best || d < best.d || (d === best.d && ar < best.ar))) best = { d, ar, k: el.getAttribute('data-st') }; });
        if (best) pick(best.k); else if (picked) { picked = null; root.querySelectorAll('.sthl').forEach((x) => x.classList.remove('sthl')); render(); } });
      $('dsMark').addEventListener('change', () => render());
      $('dsBig').addEventListener('click', () => { setBig(!big); if (big) setCompact(false); else onScroll(); }); // (beta 6.7, UX step 4: its own button in the preview's corner; a tap on the preview picks a label)
      body().addEventListener('scroll', onScroll, { passive: true });
      // beta 6.7 (UX step 4; critic): a phone's keyboard open for a text or number: the preview folds away, back when it closes
      const typing = (t) => t && t.matches && t.matches('#drwStyle .dsctl input[type=text], #drwStyle .dsctl input[type=number], #drwStyle .dsctl input[type=search], #drwStyle .dsctl input:not([type])'); // (beta 6.7, UX step 5: Find a setting too)
      root.addEventListener('focusin', (e) => { if (typing(e.target) && narrow()) col().classList.add('kbd'); });
      root.addEventListener('focusout', (e) => { if (typing(e.target)) setTimeout(() => { if (!typing(document.activeElement)) col().classList.remove('kbd'); }, 0); });
      window.addEventListener('resize', () => { if (!$('drwStyle').hidden) onScroll(); });
    }
    return { render, soon, setScene, reset, onScroll, pick, toRow, picked: () => picked, scene: () => scene, stats: () => last, compact: () => compact };
  })();
  /* Find: search the project's pins by ID, element, status or defect; tap one to fly to it on the map and open it. */
  function openFind() { $('findQ').value = ''; renderFind(); openSheet('find'); setTimeout(() => $('findQ').focus(), 120); }
  function renderFind() {
    const q = $('findQ').value.trim().toUpperCase(), box = $('findList'); box.innerHTML = '';
    const here = fix ? { lat: fix.lat, lon: fix.lon } : null;
    const hay = (p) => [recName(p), p.poleId, elemOf(p), p.status, p.napId, p.nap2Id, p.closureId, p.remarks, ...(p.defs || []).map((d) => `${d.cat || ''} ${(d.items || []).join(' ')} ${d.notes || ''}`)].join(' ').toUpperCase();
    let pts = projPoints().filter((p) => !q || hay(p).includes(q));
    if (here) pts = pts.map((p) => ({ p, d: haversine(here, p) })).sort((a, b) => a.d - b.d).map((x) => ({ ...x.p, _d: x.d }));
    pts.slice(0, 60).forEach((p) => {
      const b = document.createElement('button'); b.type = 'button';
      const n = document.createElement('b'); n.textContent = recName(p) || '(no ID)';
      const sub = document.createElement('span'); sub.textContent = [isAcc() ? `${elemOf(p)} · ${STATUS_TEXT[recStatus(p)] || ''}${openCount(p) ? ` · ${openCount(p)} open` : ''}` : svDesc(p), p._d != null ? `${fmtDist(p._d)} away` : ''].filter(Boolean).join(' · ');
      b.append(n, sub);
      b.addEventListener('click', () => findPick(p, 'find')); // v2.42.27: the map to it, ringed, then its form
      box.appendChild(b);
    });
    if (!pts.length) { const e = document.createElement('p'); e.className = 'hint'; e.textContent = q ? `Nothing matches “${$('findQ').value.trim()}”.` : 'Nothing recorded in this project yet.'; box.appendChild(e); }
    else if (pts.length > 60) { const e = document.createElement('p'); e.className = 'hint'; e.textContent = `${pts.length - 60} more: type more of the ID.`; box.appendChild(e); }
  }
  $('findQ').addEventListener('input', renderFind);
  $('findAll').addEventListener('click', () => closeSheet().then(() => $('listBtn').click()));
  /* v2.28: map labels (pole IDs and span lengths) moved apart where they would cover each other; a span length that has no
     free place is hidden until the map is zoomed in. */
  let declutterTimer = 0;
  function declutterSoon() { clearTimeout(declutterTimer); declutterTimer = setTimeout(() => requestAnimationFrame(declutterLabels), 60); }
  function declutterLabels() {
    const mapEl = $('map'); if (!mapEl || mapEl.classList.contains('hide-labels')) return;
    const vr = mapEl.getBoundingClientRect();
    const poles = [...mapEl.querySelectorAll('.leaflet-tooltip.pole-label')], spans = [...mapEl.querySelectorAll('.span-label')];
    [...poles, ...spans].forEach((el) => { el.style.marginTop = ''; el.style.marginLeft = ''; el.style.visibility = ''; });
    const pins = [...mapEl.querySelectorAll('.leaflet-marker-icon:not(.span-icon)')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.right > vr.left && r.left < vr.right && r.bottom > vr.top && r.top < vr.bottom);
    const nb = [...mapEl.querySelectorAll('.nbx')]; if (nb.length) nbPlace(nb, vr, pins); // (beta 7.77, ODN) the NAP boxes beside their poles first: the poles' names and the lengths give way
    const placed = [...pins], hit = (r) => placed.some((q) => r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1);
    const place = (el, tries, hideIfStuck) => {
      const r0 = el.getBoundingClientRect(); if (!r0.width || r0.right < vr.left || r0.left > vr.right || r0.bottom < vr.top || r0.top > vr.bottom) return;
      for (const [dx, dy] of tries) {
        const r = { left: r0.left + dx, right: r0.right + dx, top: r0.top + dy, bottom: r0.bottom + dy };
        if (!hit(r)) { if (dx) el.style.marginLeft = `${dx}px`; if (dy) el.style.marginTop = `${dy}px`; placed.push(r); return; }
      }
      if (hideIfStuck) el.style.visibility = 'hidden'; else placed.push(r0);
    };
    poles.forEach((el) => place(el, [[0, 0], [0, -14], [0, 14], [0, -26], [0, 26]], false));
    spans.forEach((el) => place(el, [[0, 0], [0, -16], [0, 16], [16, 0], [-16, 0], [0, -30], [0, 30]], true));
  }
  map.on('zoomend moveend', labelCull); map.on('zoomend moveend', declutterSoon); // (v2.42.26: the labels near the screen first)
  /* ---- map legend (v2.15) ---- */
  function renderLegend() {
    const L2 = $('legend'), dot = (c, t) => `<span class="lg"><span class="sw" style="background:${c}"></span>${C.xmlEsc(t)}</span>`, sq = (c, k, t) => `<span class="lg"><span class="sq" style="background:${c}">${k}</span>${C.xmlEsc(t)}</span>`;
    let h = '';
    if (isAcc()) h = dot(STATUS_COLORS.Open, 'Open defect') + dot(STATUS_COLORS.Rectified, 'Fixed · to check') + dot(STATUS_COLORS.Verified, 'Verified') + dot(STATUS_COLORS.OK, 'No deficiency');
    else {
      const used = [...new Set(projPoints().filter((p) => elemOf(p) === 'Pole').map((p) => p.poleType || ''))].filter(Boolean);
      h = (used.length ? used : [S.lastType || 'Concrete']).map((t) => dot(typeColor(t), `${t} pole`)).join('')
        + '<span class="lg"><span class="sw" style="background:#fff;border:2px dashed #e03131"></span>Proposed pole</span><span class="lg"><span class="sw" style="background:#fff;border:3px solid #17202a"></span>New pole (As-built)</span>'
        + Object.keys(SV_SHORT).map((el) => sq(SV_COLORS[el], SV_SHORT[el], el === 'Closure' ? 'Closure (POI)' : el)).join('')
        + cabEnt().map(([, c]) => `<span class="lg"><span class="ln" style="border-top:4px ${c.method === 'UG' ? 'dotted' : 'solid'} ${c.css}"></span>${C.xmlEsc(c.short)} (${c.method})</span>`).join('') + '<span class="lg"><span class="ln" style="border-top:4px solid #868e96"></span>Cable not set</span>'; // v2.29
    }
    h += '<span class="lg"><span class="sw" style="background:#1c7ed6"></span>You (GPS)</span>' + (isAcc() ? '<span class="lg"><span class="ln"></span>Way to the pin you opened</span>' : '<span class="lg"><span class="ln" style="border-top-style:solid"></span>Linked route, span length</span>');
    L2.innerHTML = h;
  }
  $('legendBtn').addEventListener('click', () => { const on = $('legend').hidden; if (on) renderLegend(); $('legend').hidden = !on; $('legendBtn').setAttribute('aria-expanded', String(on)); });

