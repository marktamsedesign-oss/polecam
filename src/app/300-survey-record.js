  /* ================= v2.42.17: the record form of a survey in tabs =================
     Status, element, type and the ID stay on top, with a line of what is set (a tap goes to it). Below them the tabs: Photo/Model,
     Details, Accessories, On the pole and AE to UG for a pole; Photo/Model and Details for the other records. Next › / ‹ Back
     and a swipe go from tab to tab; a ✓ shows a tab with nothing left to set. PAT, defect cleanup and FAT records keep their
     one-page form. The map gets small while the form is scrolled (a tap on it brings it back); the pin shows the record's ID. */
  const ED_TABS = [['photo', 'Photo/Model', '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'], ['details', 'Details', '<path d="M5 6h14M5 12h14M5 18h9"/>'],
    ['acc', 'Accessories', '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>'], ['onpole', 'On the pole', '<path d="M12 3v18M7 21h10"/><rect x="13.5" y="7" width="6" height="6" rx="1"/>'],
    ['ug', 'AE to UG', '<path d="M4 6h8v12h8"/><path d="m16 10 4 4-4 4"/>']];
  const ACC_KEYS = new Set(['clamp', 'clampType', 'arm', 'guy', 'p2p', 'mloop', 'mloopM', 'ground']), UG_KEYS = new Set(['riser']);
  let edTab = 'details', edRaf = 0;
  const edTabsOn = () => !!ed && !ed.acc;
  // the fields that go on top in a survey record (and back to their places in a PAT, cleanup or FAT record)
  const TOP_MOVES = ['elemTypeRow', 'idRow', 'idPfxMenu', 'idLine', 'idNote', 'dupWarn', 'fmtWarn'], HOME = new Map();
  ['svStatusBox', 'svColorBox', ...TOP_MOVES].forEach((id) => { const n = $(id), a = document.createComment(id); n.parentNode.insertBefore(a, n); HOME.set(id, a); });
  $('napBox').dataset.k = 'nap'; $('cloBox').dataset.k = 'clo';
  function edLayout(on) {
    $('editor').classList.toggle('tabs', on); $('edTop').hidden = !on; $('edTabs').hidden = !on; $('paneNav').hidden = !on;
    if (on) { const top = $('edTop'), sum = $('edSum'); TOP_MOVES.forEach((id) => top.insertBefore($(id), sum)); $('elemTypeRow').prepend($('svStatusBox')); $('photoGroup').appendChild($('svColorBox')); }
    else { HOME.forEach((a, id) => a.after($(id))); $('elemTypeRow').classList.remove('three'); $('accGroup').hidden = true; $('ugGroup').hidden = true; $('edSum').innerHTML = ''; document.querySelectorAll('#editor .edbody>[data-pane]').forEach((g) => g.classList.remove('off')); }
  }
  /** The tabs of the open record: a pole has all five (Accessories and AE to UG with the BOQ of an As-Plan or As-Built). */
  function edTabList() {
    if (!edTabsOn()) return [];
    const pole = (ed.element || 'Pole') === 'Pole', keys = edBoqKeys();
    return ['photo', 'details', pole && keys.some((k) => ACC_KEYS.has(k)) && 'acc', pole && 'onpole', keys.some((k) => UG_KEYS.has(k)) && 'ug'].filter(Boolean);
  }
  /** What the record has not set yet: the As-Built loop is required (Save stops); the rest is asked once at Save (As-Plan, As-Built). */
  function edMissing() {
    const out = []; if (!edTabsOn() || ed.lock === 'closed') return out;
    const el = ed.element || 'Pole', keys = edBoqKeys(), b = ed.boq || {};
    if (svPurpose() === 'As-built' && keys.includes('mloop') && !b.mloop && !edLoopOwn()) out.push({ req: true, tab: 'acc', k: 'mloop', t: 'Maintenance loop', s: 'Required in an As-Built: its length or No loop' });
    if (!boqOn()) return out;
    if (keys.includes('owner') && !b.owner) out.push({ tab: 'details', k: 'owner', t: 'Pole owner' });
    else if (keys.includes('ownerName') && isElecOwner(b.owner) && !b.ownerName) out.push({ tab: 'details', k: 'ownerName', t: 'Owner name (the coop)' }); // v2.42.18
    if (keys.includes('height') && !b.height) out.push({ tab: 'details', k: 'height', t: 'New Globe pole size' });
    if (keys.includes('clamp') && !b.clamp && !(edHw() || {}).noClamp) out.push({ tab: 'acc', k: 'clamp', t: 'Clamp size' }); // v2.42.18: not where no pole clamp goes
    if (el === 'Pole' && ed.closure && !b.clo) out.push({ tab: 'onpole', k: 'clo', t: 'Hybrid closure size' });
    if (UG_BOXES.has(el) && ed.closure && !b.clo) out.push({ tab: 'details', k: 'clo', t: 'Closure size' });
    if (keys.includes('odf') && !b.odf) out.push({ tab: 'details', k: 'odf', t: 'ODF size' });
    return out;
  }
  const edRefreshSoon = () => { if (edRaf) return; edRaf = requestAnimationFrame(() => { edRaf = 0; if (edTabsOn()) renderEdTabs(); else pinLabelUpd(); }); };
  function renderEdTabs() {
    if (!edTabsOn()) return;
    const list = edTabList(), nav = $('edTabs'); if (!list.includes(edTab)) edTab = 'details';
    const miss = edMissing(), keys = edBoqKeys(), b = ed.boq || {};
    const cnt = { acc: keys.filter((k) => ACC_KEYS.has(k) && k !== 'p2p' && b[k] && b[k] !== 'No').length, onpole: (ed.nap ? 1 : 0) + (ed.nap && ed.nap2 ? 1 : 0) + (ed.closure ? 1 : 0), ug: keys.filter((k) => UG_KEYS.has(k) && b[k]).length };
    nav.innerHTML = '';
    ED_TABS.filter((t) => list.includes(t[0])).forEach(([k, t, ico]) => {
      const ok = boqOn() && !miss.some((m) => m.tab === k) && (k === 'details' || (k === 'acc' && !!b.clamp));
      const btn = document.createElement('button'); btn.type = 'button'; btn.dataset.tab = k; btn.setAttribute('role', 'tab'); btn.setAttribute('aria-selected', String(k === edTab));
      btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ico}</svg><span>${t}</span>${ok ? '<span class="ok" title="Nothing left to set">✓</span>' : cnt[k] ? `<span class="n">${cnt[k]}</span>` : ''}${miss.some((m) => m.req && m.tab === k) ? '<i class="need" title="Needs an answer"></i>' : ''}`;
      btn.addEventListener('click', () => setTimeout(() => goEdTab(k), 0)); nav.appendChild(btn); // (after the tap: the bar is drawn again)
    });
    document.querySelectorAll('#editor .edbody>[data-pane]').forEach((g) => g.classList.toggle('off', g.dataset.pane !== edTab));
    $('elemTypeRow').classList.toggle('three', [...$('elemTypeRow').children].filter((c) => !c.hidden).length === 3); // status, element, type
    $('accGroup').hidden = !list.includes('acc'); $('ugGroup').hidden = !list.includes('ug');
    const pn = $('paneNav'), i = list.indexOf(edTab); pn.innerHTML = '';
    if (i > 0) { const bk = document.createElement('button'); bk.type = 'button'; bk.className = 'btn back'; bk.textContent = '‹ Back'; bk.addEventListener('click', () => setTimeout(() => goEdTab(list[i - 1]), 0)); pn.appendChild(bk); }
    if (i < list.length - 1) { const nx = document.createElement('button'); nx.type = 'button'; nx.className = 'btn next'; nx.textContent = `Next: ${ED_TABS.find((x) => x[0] === list[i + 1])[1]} ›`; nx.addEventListener('click', () => setTimeout(() => goEdTab(list[i + 1]), 0)); pn.appendChild(nx); }
    renderEdSum(); pinLabelUpd();
  }
  /** Go to a tab; with a field's key, to that field (it flashes). */
  function goEdTab(k, rowKey) {
    if (!edTabsOn()) return;
    edTab = k; renderEdTabs();
    const body = $('editor').querySelector('.edbody'), top = $('edTabs').offsetTop - 8;
    const pane = rowKey ? document.querySelector(`#editor .edbody>[data-pane="${k}"]`) : null, hit = pane && pane.querySelector(`[data-k="${rowKey}"]`);
    const box = hit && (hit.closest('.boqrow, .field, .frow, .attrow') || hit);
    if (box) { box.scrollIntoView({ block: 'center', behavior: 'smooth' }); box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); setTimeout(() => box.classList.remove('flash'), 1400); }
    else if (body.scrollTop > top) body.scrollTop = top;
  }
  /** v2.42.26: what a pole of an As-Plan or As-Built still needs an answer for (owner or new pole size, clamp size, loop, closure,
      grounding): each a chip with * at the start of the line under the ID; a tap answers it there. */
  function edNeeds() {
    if (!ed || ed.acc || ed.lock === 'closed' || !edTabsOn() || !boqOn() || (ed.element || 'Pole') !== 'Pole') return [];
    const keys = edBoqKeys(), b = ed.boq || {}, out = [], hw = keys.includes('clamp') && !b.clamp && !b.clampType ? edHw() || {} : {}; // (the route model only when it matters)
    if (keys.includes('owner')) { if (!b.owner) out.push({ k: 'owner', t: 'Owner', tab: 'details' }); else if (keys.includes('ownerName') && isElecOwner(b.owner) && !b.ownerName) out.push({ k: 'ownerName', t: 'Owner name', tab: 'details' }); }
    if (keys.includes('height') && !b.height) out.push({ k: 'height', t: 'Pole size', tab: 'details' });
    if (keys.includes('clamp') && !b.clamp && !hw.noClamp) out.push({ k: 'clamp', t: 'Clamp size', tab: 'acc' });
    if (keys.includes('mloop') && !b.mloop && !edLoopOwn()) out.push({ k: 'mloop', t: 'Loop', tab: 'acc' });
    if (!ed.closure && b.cloNo !== 'Yes') out.push({ k: 'clo', t: 'Closure', tab: 'onpole' }); else if (ed.closure && !b.clo) out.push({ k: 'cloSz', t: 'Closure size', tab: 'onpole' });
    if (keys.includes('ground') && !b.ground) out.push({ k: 'ground', t: 'Grounding', tab: 'acc' });
    return out;
  }
  /** v2.42.26: answer one of them right there: its choices in a small sheet over the form (Go to the field for more). */
  function edQuick(k) {
    const TABS = { owner: 'details', ownerName: 'details', height: 'details', clamp: 'acc', mloop: 'acc', clo: 'onpole', cloSz: 'onpole', ground: 'acc' };
    const N = edNeeds().find((x) => x.k === k) || { k, t: k, tab: TABS[k] || 'details' }, b = ed.boq || (ed.boq = {}), box = $('edQuick');
    const done = (msg) => { ed.boqTouched = true; box.hidden = true; markToggles(); renderAttach(); renderBoq(); foldSum(); renderEdTabs(); toast(msg, 1500); };
    let title = N.t, opts = [];
    if (k === 'owner') { title = 'Pole owner'; opts = ownerChoices().map((v) => [v, () => { b.owner = v; if (!isElecOwner(v)) delete b.ownerName; done(`Owner: ${v}`); }]); }
    else if (k === 'ownerName') { title = 'Owner name (the coop)'; opts = coopChoices().slice(0, 12).map((v) => [v, () => { b.ownerName = v; done(`Owner name: ${v}`); }]); }
    else if (k === 'height') { title = 'New Globe pole size'; opts = (boqList('height') || []).map((v) => [v, () => { b.height = v; done(`Pole size: ${v}`); }]); }
    else if (k === 'clamp') { const all = boqList('clamp') || [], often = Object.entries(S.clampUse || {}).filter(([v, n]) => n > 0 && all.includes(v)).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([v]) => v);
      opts = [...often, ...all.filter((v) => !often.includes(v))].map((v) => [v, () => { b.clamp = v; S.clampUse = { ...(S.clampUse || {}) }; S.clampUse[v] = (S.clampUse[v] || 0) + 1; persist(); done(`Clamp size: ${v}`); }]); }
    else if (k === 'mloop') { title = 'Maintenance loop'; opts = [[`Yes · ${edLoopDef()} m`, () => { b.mloop = 'Yes'; delete b.mloopM; done('Loop: yes'); }], ['No loop', () => { b.mloop = 'No'; delete b.mloopM; done('Loop: no'); }]]; }
    else if (k === 'clo') { title = 'Hybrid closure on this pole'; opts = [['Yes', () => { ed.closure = true; delete b.cloNo; ed.boqTouched = true; $('atClosure').checked = true; $('atNoClo').checked = false; markToggles(); renderAttach(); renderBoq(); foldSum(); renderEdTabs(); edQuick('cloSz'); }], ['No closure', () => { ed.closure = false; b.cloNo = 'Yes'; $('atClosure').checked = false; $('atNoClo').checked = true; done('Closure: none'); }]]; }
    else if (k === 'cloSz') { title = 'Closure size'; opts = (boqList('clo') || BOQ_OPT.clo).map((v) => [v, () => { b.clo = v; delete b.cloAuto; delete b.cloCef; done(`Closure: ${v}`); }]); }
    else if (k === 'ground') { title = 'Grounding'; opts = [['Grounding', () => { b.ground = 'Yes'; done('Grounding: yes'); }], ['No grounding', () => { b.ground = 'No'; done('Grounding: none'); }]]; }
    box.innerHTML = `<div class="in" role="dialog" aria-label="${hEsc(title)}"><b>${hEsc(title)}</b><div class="opts"></div><div class="row"><button type="button" class="btn sm" data-q="go">Go to the field</button><button type="button" class="btn sm" data-q="x">Cancel</button></div></div>`;
    const op = box.querySelector('.opts'); opts.forEach(([t, fn]) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'chip'; c.textContent = t; c.addEventListener('click', fn); op.appendChild(c); });
    box.onclick = (e) => { if (e.target === box || (e.target.dataset && e.target.dataset.q === 'x')) { box.hidden = true; return; } if (e.target.dataset && e.target.dataset.q === 'go') { box.hidden = true; if (k === 'clo') goEdTab(N.tab); else goEdTab(N.tab, k === 'cloSz' ? 'clo' : k); } };
    box.hidden = false;
  }
  /** The line of what is set, under the ID: a tap goes to it. v2.42.26: first what still needs an answer (with *), a tap answers it. */
  function renderEdSum() {
    const box = $('edSum'); box.innerHTML = ''; if (!edTabsOn()) return;
    edNeeds().forEach((x) => { const c = document.createElement('button'); c.type = 'button'; c.className = 'need'; c.textContent = `${x.t} *`; c.title = `${x.t}: no answer yet. Tap to answer it`; c.setAttribute('aria-label', `${x.t}: no answer yet`); c.addEventListener('click', () => setTimeout(() => edQuick(x.k), 0)); box.appendChild(c); });
    const el = ed.element || 'Pole', keys = edBoqKeys(), b = boqPick(ed.boq, keys.concat(attKeys())), items = [];
    if (el === 'Pole') {
      if (b.height || b.cls) items.push(['details', 'height', `New pole ${[b.height, b.cls].filter(Boolean).join(' ')}`]); else if (b.owner) items.push(['details', 'owner', b.owner]);
      if ((ed.details || []).length) items.push(['details', 'details', ed.details.map((d) => d.item + (d.qty > 1 ? ` ×${d.qty}` : '')).join(', ')]);
      if (b.clamp || b.clampType) items.push(['acc', 'clamp', `Clamp ${[b.clampType, b.clamp].filter(Boolean).join(' ')}`]);
      if (b.arm) items.push(['acc', 'arm', b.arm]); if (b.guy) items.push(['acc', 'guy', b.guy]);
      if (keys.includes('mloop') && edLoopOwn()) items.push(['acc', 'mloop', `MLoop ${+b.mloopM || edLoopDef()} m (${edLoopOwn()})`]);
      else if (keys.includes('mloop')) { if (loopYes(b)) items.push(['acc', 'mloop', `MLoop ${+b.mloopM || edLoopDef()} m`]); else if (b.mloop === 'No') items.push(['acc', 'mloop', 'No loop']); else if (ed.autoLoop) items.push(['acc', 'mloop', 'MLoop (by the app)']); }
      if (groundYes(b)) items.push(['acc', 'ground', 'Grounding']); else if (b.ground === 'No') items.push(['acc', 'ground', 'No grounding']); // (v2.42.26)
      if (ed.nap) items.push(['onpole', 'nap', [b.napType || 'NAP', ed.nap2 ? b.nap2Type || '2nd box' : ''].filter(Boolean).join(' + ')]);
      if (ed.closure) items.push(['onpole', 'clo', `Closure ${b.clo || ''}`.trim()]); else if ((ed.boq || {}).cloNo === 'Yes') items.push(['onpole', 'clo', 'No closure']); // (v2.42.26)
      if (b.riser) items.push(['ug', 'riser', 'Riser']);
    } else {
      if (el === 'ODF' && (b.odf || b.conn)) items.push(['details', 'odf', `${ed.odf || 'New'} ODF ${[b.odf, b.conn].filter(Boolean).join(' ')}`]);
      if (el === 'Site') items.push(['details', '', ed.siteKind === 'OLT' ? 'OLT' : 'Tower']);
      if (UG_BOXES.has(el)) { if (ed.closure) items.push(['details', 'clo', ['Closure', b.clo, b.cloSt, $('svClosureId').value.trim().toUpperCase()].filter(Boolean).join(' ')]); if (boqOn()) items.push(['details', '', `Loop ${BOX_LOOP_M} m`]); }
    }
    items.forEach(([t, k, txt]) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = txt; x.title = 'Go to it'; x.addEventListener('click', () => setTimeout(() => goEdTab(t, k), 0)); box.appendChild(x); });
  }
  $('editor').addEventListener('input', edRefreshSoon); $('editor').addEventListener('change', edRefreshSoon);
  { // a swipe left or right goes to the next or the previous tab
    const body = $('editor').querySelector('.edbody'); let sx = null, sy = 0;
    body.addEventListener('touchstart', (e) => { if (!edTabsOn() || e.touches.length > 1 || e.target.closest('select, input, textarea, #edSum, #edTabs, .idcands')) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    body.addEventListener('touchend', (e) => {
      if (sx == null || !edTabsOn() || $('editor').classList.contains('kbfield')) { sx = null; return; }
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
      if (Math.abs(dx) < 70 || Math.abs(dy) > 45) return;
      const l = edTabList(), i = l.indexOf(edTab), j = dx < 0 ? i + 1 : i - 1; if (j >= 0 && j < l.length) goEdTab(l[j]);
    });
    // v2.42.27: the map goes small once the form has come to rest scrolled down (not under a finger, not while it still glides), and
    // the form stays still on the screen as it does; it comes back big only on a tap on the map (pinUnmini). v2.42.19 to v2.42.26 also
    // made it big on a scroll back to the top: on an iPhone the form's glide and bounce read as that, so the map went small and big
    // again and the form jumped each time (the stutter). No animation of its height either (the map was resized at each frame).
    const wrap = $('pinMapWrap'), MINI_H = 96, edEl = $('editor'); let touching = 0, restT = 0;
    const off = () => !edTabsOn() || $('editor').classList.contains('kbfield') || deskOn(); // (beta 3.9: on a computer the map stays beside the form)
    const atRest = () => {
      if (off() || touching || wrap.classList.contains('mini')) return;
      const st = body.scrollTop, d = wrap.offsetHeight - MINI_H, room = body.scrollHeight - body.clientHeight; // how far the form scrolls now
      if (d > 0 && st >= d && room - d > 80) { wrap.classList.add('mini'); body.scrollTop = st - d; } // the form where it was (scrolled at least d: it never moves)
    };
    const soon = () => { clearTimeout(restT); restT = setTimeout(atRest, 160); };
    edEl.addEventListener('touchstart', (e) => { touching = e.touches.length; clearTimeout(restT); }, { passive: true }); // anywhere on the form (its map too)
    edEl.addEventListener('touchend', (e) => { touching = e.touches.length; soon(); }, { passive: true });
    edEl.addEventListener('touchcancel', () => { touching = 0; soon(); }, { passive: true });
    body.addEventListener('scroll', soon, { passive: true });
  }
  function pinUnmini() { const w = $('pinMapWrap'); if (!w.classList.contains('mini')) return false; w.classList.remove('mini'); $('editor').querySelector('.edbody').scrollTop = 0; return true; }
  /* The closure in a handhole, manhole or service box: switched on, then its size, New or Existing, and its ID or name */
  function renderSvClosure() {
    if (!ed || ed.acc) return;
    const el = ed.element || 'Pole', box = UG_BOXES.has(el), b = ed.boq = ed.boq || {};
    $('svClosureBox').hidden = !box; $('boxLoopNote').hidden = !box || !boqOn();
    if (!box) return;
    $('svCloLbl').textContent = `CLOSURE IN THIS ${el.toUpperCase()}`;
    $('svCloOn').checked = !!ed.closure; $('svCloOn').closest('.tchip').classList.toggle('on', !!ed.closure); $('svCloRow').hidden = !ed.closure;
    if (ed.closure) {
      if (!b.cloSt) b.cloSt = 'New'; if (!ed.acc) cloPre(b); // (v2.42.24)
      const sel = $('svCloSz'), list = boqList('clo') || BOQ_OPT.clo; sel.innerHTML = ''; sel.add(new Option('— size —', ''));
      list.concat(b.clo && !list.includes(b.clo) ? [b.clo] : []).forEach((x) => sel.add(new Option(x, x))); sel.value = b.clo || ''; cloMark('svCloSz', b); $('svCloSt').value = b.cloSt === 'Existing' ? 'Existing' : 'New';
    }
    $('boxLoopNote').textContent = `A ${el.toLowerCase()} has its own maintenance loop, ${BOX_LOOP_M} m: counted in the cable length (BOQ, survey quantities, PMI), not drawn on the plan. Nothing to tap.`;
  }
  $('svCloOn').addEventListener('change', (e) => { if (!ed) return; ed.closure = e.target.checked; ed.boqTouched = true; if (!ed.closure) { delete ed.boq.clo; delete ed.boq.cloSt; $('svClosureId').value = ''; } renderSvClosure(); renderBoq(); });
  $('svCloSz').addEventListener('change', () => { if (!ed) return; if ($('svCloSz').value) ed.boq.clo = $('svCloSz').value; else delete ed.boq.clo; delete ed.boq.cloAuto; delete ed.boq.cloCef; ed.boqTouched = true; }); // (v2.42.24: chosen by hand)
  $('svCloSt').addEventListener('change', () => { if (!ed) return; ed.boq.cloSt = $('svCloSt').value === 'Existing' ? 'Existing' : 'New'; ed.boqTouched = true; });
  /* The pole ID: its prefix in a button (tap: CC-, WP-, GT-, PP-…) and the number in the box, with the number pad ("abc" for letters).
     The field's value stays the whole ID (CC-0430621) for everything that reads or sets it. */
  const ID_PFX_RE = /^([A-Z]{2,6})-(.*)$/, idEl = $('poleId'), idDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  let idPad = false, idPfx = 'CC';
  const rawGet = () => idDesc.get.call(idEl), rawSet = (v) => idDesc.set.call(idEl, v);
  const padWanted = (id) => edTabsOn() && (ed.element || 'Pole') === 'Pole' && !isNpt(id) && (!id || ID_PFX_RE.test(id));
  function idSetWhole(v) {
    const up = String(v == null ? '' : v).toUpperCase(), m = ID_PFX_RE.exec(up.trim());
    if (padWanted(up.trim())) { idPad = true; idPfx = m ? m[1] : typePrefix(ed.type) || typePrefix(S.lastType) || 'CC'; rawSet(m ? m[2] : up.trim()); }
    else { if (idPad && idEl.placeholder === 'number') idEl.placeholder = 'e.g. CC-0001'; idPad = false; rawSet(v == null ? '' : String(v)); }
    idPadShow(); pinLabelUpd();
  }
  Object.defineProperty(idEl, 'value', { configurable: true, get() { return idPad ? `${idPfx}-${rawGet()}` : rawGet(); }, set(v) { idSetWhole(v); } });
  function idPadShow() {
    $('idPfx').hidden = !idPad; $('idPfx').textContent = `${idPfx}-`; $('idInRow').classList.toggle('pad', idPad); $('idAbc').hidden = !idPad;
    idEl.setAttribute('inputmode', idPad && $('idAbc').getAttribute('aria-pressed') !== 'true' ? 'numeric' : 'text');
    if (idPad) idEl.placeholder = 'number'; else $('idPfxMenu').hidden = true;
  }
  function idPadSync() { const v = idEl.value; idSetWhole(v); }
  // a whole ID typed or pasted in the number box (GT-1234, HH-0001, FDU_100, NPT) is taken as the whole ID
  $('editor').addEventListener('input', (e) => {
    if (e.target !== idEl || !ed) return;
    const raw = rawGet().trim().toUpperCase();
    if (idPad ? /^[A-Z]{2,6}[-_]/.test(raw) || isNpt(raw) : ID_PFX_RE.test(raw) && padWanted(raw)) idSetWhole(raw);
    else pinLabelUpd();
  }, true);
  idEl.addEventListener('change', () => { // a short number for a prefix written with 4 digits (e.g. 12 → 0012)
    if (!ed || !idPad) return; const r = rawGet().trim();
    if (PAD4.includes(idPfx) && /^[0-9]{1,3}$/.test(r)) { rawSet(r.padStart(4, '0')); checkDup(); syncFromId(); checkFormat(); pinLabelUpd(); }
  });
  $('idPfx').addEventListener('click', () => {
    const m = $('idPfxMenu'), open = m.hidden; m.hidden = !open; $('idPfx').setAttribute('aria-expanded', String(open)); if (!open || !ed) return;
    m.innerHTML = '';
    const list = [...new Set(poleTypes().map((t) => t.p).filter(Boolean).concat(svStatuses('Pole').includes('Proposed') || idPfx === 'PP' ? ['PP'] : []))];
    list.forEach((p) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.textContent = `${p}-`; b.setAttribute('aria-pressed', String(p === idPfx));
      b.addEventListener('click', () => {
        m.hidden = true; $('idPfx').setAttribute('aria-expanded', 'false'); if (!ed) return;
        idEl.value = `${p}-${rawGet().trim()}`; ed.idTouched = true;
        idEl.dispatchEvent(new Event('input', { bubbles: true })); idEl.dispatchEvent(new Event('change', { bubbles: true })); idEl.focus();
      });
      m.appendChild(b);
    });
  });
  $('idAbc').addEventListener('click', () => { const on = $('idAbc').getAttribute('aria-pressed') !== 'true'; $('idAbc').setAttribute('aria-pressed', String(on)); idPadShow(); idEl.blur(); setTimeout(() => idEl.focus(), 60); toast(on ? 'Letters on the keyboard' : 'Number pad', 1600); });
  /** The record's own ID beside the pin (updated as it is typed). */
  function pinLabelUpd() {
    const el = $('pinLabel'); if (!ed) { el.textContent = ''; return; }
    const id = idEl.value.trim().toUpperCase(), real = !!id && !/[-_]$/.test(id);
    el.textContent = real ? id : 'no ID yet'; el.classList.toggle('none', !real);
  }
  /** v2.22: a record saved without its element ID (internal reference D-0001) is shown by the numbers of its items. */
  const isRef = (r) => DREF_RE.test((r && r.poleId) || '');
  /** Item numbers per record of a project, as the Deficiency List numbers them (records in capture order, each defect one item). */
  function itemNos(recs) { const out = {}; let no = 0; recs.forEach((r) => { out[r.id] = (r.defs || []).map(() => ++no); }); return out; }
  let itemNoCache = null;
  function recName(r, nos) {
    if (!r || !isRef(r)) return (r && r.poleId) || '';
    let n = nos && nos[r.id];
    if (!n) {
      const pts = points.filter((p) => p.project === r.project), key = `${r.project}|${pts.length}|${pts.reduce((t, p) => t + (p.defs || []).length, 0)}|${pts.reduce((t, p) => (p.updated > t ? p.updated : t), '')}`;
      if (!itemNoCache || itemNoCache.key !== key) itemNoCache = { key, nos: itemNos(pts.sort((a, b) => (a.created < b.created ? -1 : 1))) };
      n = itemNoCache.nos[r.id] || [];
    }
    return !n.length ? 'No ID' : n.length === 1 ? `Item ${n[0]}` : `Items ${n[0]}–${n[n.length - 1]}`;
  }
  function nextDefRef() {
    const n = points.filter((p) => p.project === S.project && DREF_RE.test(p.poleId || '')).reduce((m, p) => Math.max(m, +DREF_RE.exec(p.poleId)[1]), 0);
    return `D-${String(n + 1).padStart(4, '0')}`;
  }
  async function saveAcceptance(poleId, dirty0) { // v2.42.5: dirty0: anything changed
    if (ed.lock === 'closed') { toast('This PAT is complete: nothing in it can be changed', 4500); return; }
    // a defect picked but not yet added is added by Save
    if (defDraft && !$('defPanel').hidden && (defDraft.items.size || $('defNotes').value.trim())) {
      $('defAdd').click();
      if (defDraft && !$('defPanel').hidden) return; // B2: not added (how serious is not chosen): the error shows, the pin is not saved without it
    }
    if (ed.noDef && !canRecord()) { toast('Only the admin company records the PAT on this company list.', 5000); return; }
    if (visitStage() === 'PAT' && ed.mode === 'new' && !ed.defs.length && !ed.noDef) { // v2.23: except the no-defects site photo
      toast('A PAT records only elements with defects: tick the defect and how serious it is (Note, Minor or Major), then Save. Or close without saving.', 6000);
      if (!defDraft) startDefDraft(true); else $('defPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    // v2.13: the capture photo waits in the defect form. Saved without a defect (a FAT may record an element without one),
    // it is kept as the element photo instead of being dropped.
    if (defDraft && defDraft.blob && !$('defPanel').hidden && !defDraft.items.size && !$('defNotes').value.trim()) {
      const pid = uid(); ed.photos.unshift({ pid, label: 'Overview', ...(defDraft.meta || {}) }); ed.pending[pid] = defDraft.blob; defDraft.blob = null;
    }
    const c = pinMap.getCenter(), pos = { lat: c.lat, lon: c.lng };
    const keep = ed.lock === 'carried' ? points.find((x) => x.id === ed.id) : null; // v2.16: the PAT's ID, element, type and place stay
    if (keep) { poleId = keep.poleId; pos.lat = keep.lat; pos.lon = keep.lon; ed.element = elemOf(keep); ed.type = keep.poleType || ed.type; }
    const btn = $('edSave'); btn.disabled = true;
    const t0 = Date.now();
    LOG.step('save.acceptance', { mode: ed.mode, pending: Object.keys(ed.pending).length, mem: memMB(), map: S.base });
    const slow = setTimeout(() => LOG.warn('save.slow', { s: 10, mem: memMB() }), 10000);
    let rec, n = 0;
    try {
      const now = new Date().toISOString();
      const p = points.find((x) => x.id === ed.id);
      const g = ed.gps, el = ed.element;
      rec = Object.assign({}, p || { id: ed.id, project: S.project, created: now, takenAt: ed.takenAt || now, source: ed.source || 'camera' }, {
        kind: 'acceptance', element: el, poleId, poleType: el === 'Pole' ? ed.type || '' : '', lat: pos.lat, lon: pos.lon, updated: now, ...(ed.idRead ? { idRead: ed.idRead } : {}),
        ...(p ? { updatedBy: byLine() } : { by: byLine() }),
        mloop: el === 'Pole' && ed.mloop, nap: el === 'Pole' && ed.nap, closure: el === 'Pole' && ed.closure,
        napId: el === 'Pole' && ed.nap ? $('napId').value.trim().toUpperCase() : '',
        nap2: el === 'Pole' && !!ed.nap && !!ed.nap2, nap2Id: el === 'Pole' && ed.nap && ed.nap2 ? $('nap2Id').value.trim().toUpperCase() : '',
        closureId: el === 'Pole' && ed.closure ? $('closureId').value.trim().toUpperCase() : '',
        odf: el === 'ODF' ? ed.odf : '',
        photos: ed.photos.map((ph) => ({ ...ph })), defs: JSON.parse(JSON.stringify(ed.defs)),
        details: el === 'Pole' ? (ed.details || []).filter((d) => d && d.item) : [],
        boq: boqPick(ed.boq, edBoqKeys().concat(attKeys())), // v2.41: + the NAP's and the closure's kind, size and status
        gpsLat: g ? g.lat : null, gpsLon: g ? g.lon : null,
        accuracy: g && Number.isFinite(g.acc) ? g.acc : null, alt: g && Number.isFinite(g.alt) ? g.alt : null,
        adjusted: g ? haversine(g, pos) > 0.5 : !(p && p.fromPlan && p.adjusted === false && haversine(p, pos) <= 0.5), // ((beta 7.70) an As-Built's pin where its As-Plan has it: as it was
      });
      recTypeP(rec, p); // ((beta 7.57, C5) a custom type's prefix kept with the pole
      if (ed.noDef && !ed.defs.length) rec.noDef = true; else delete rec.noDef; // v2.23: the site photo of a PAT with no defects
      if (!Object.keys(rec.boq || {}).length) delete rec.boq; // v2.26
      const used = new Set(allPids(rec));
      const pend = Object.keys(ed.pending).filter((pid) => used.has(pid));
      const photos = [];
      for (let i = 0; i < pend.length; i++) {
        busy(pend.length > 1 ? `Preparing photo ${i + 1} / ${pend.length}…` : 'Preparing photo…', pend.length > 1 ? i / pend.length : null);
        const tp = Date.now(); photos.push({ id: pend[i], ...await storedImages(ed.pending[pend[i]]) });
        LOG.info('save.imagesReady', { i, waited: Date.now() - tp });
      }
      busy(`Writing to ${DEV} storage…`);
      await saveRecord(rec, photos); // all photos and the record together, or none
      if (dirty0) changedAfterApproval(rec.project, 'record'); // v2.42.5
      if (!p) points.push(rec); else points[points.indexOf(p)] = rec;
      deletePhotosIfUnused(ed.removed.filter((pid) => !used.has(pid)), new Set([rec.id])).catch(() => {}); // cleanup can finish in the background
      if (el === 'Pole' && typeNames().includes(ed.type)) S.lastType = ed.type;
      if (pend.length) notePerf(Date.now() - t0);
      persist(); notePerson(); n = openCount(rec);
      LOG.info('save.done', { ms: Date.now() - t0, photos: pend.length }); LOG.done('save.acceptance');
    } catch (e) {
      clearTimeout(slow); LOG.error('save.fail', { ms: Date.now() - t0, ...errInfo(e) }); LOG.done('save.acceptance');
      showSaveError(e); return;
    }
    clearTimeout(slow);
    busy(false);
    const wasNew = ed.mode === 'new', pos2 = { lat: rec.lat, lon: rec.lon }, noDefDone = !!rec.noDef && taskCat() === 'PAT' && !pmeta().completedAt;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { LOG.error('save.refresh', errInfo(e)); }
    editorSaving = false;
    if (ed) ed.closeOK = true; // saved: the draft goes
    await closeSheet(); savedRedraw(); // beta 5.9: the map and the list are redrawn once the record has closed (the save no longer waits on them)
    if (wasNew) map.setView([pos2.lat, pos2.lon], Math.max(map.getZoom(), 17));
    toast(`${DREF_RE.test(poleId) ? 'Element' : poleId} saved${n ? ` · ${n} open deficienc${n === 1 ? 'y' : 'ies'}` : ' · OK'}`);
    if (noDefDone) setTimeout(() => guard(() => completeNoDefects(), 'PAT not completed'), 350); // v2.23: the site photo is in: complete
  }

  function saveError(e) {
    if (e && e.name === 'QuotaExceededError') return `Not saved: ${DEV} storage is full. Keep this screen open, free space in another app, then tap Save again.`;
    return 'Not saved: ' + ((e && e.message) || e) + ' Your photo is kept on this screen; do not close or reload it. (Details: Settings → App log)';
  }
  function showSaveError(e) {
    const message = saveError(e), el = $('saveIssue');
    el.textContent = message; el.hidden = false; toast(message, 8000);
  }

