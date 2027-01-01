  $('tplMake').addEventListener('click', () => guard(tprMake, 'Template not made'));
  $('tplSave').addEventListener('click', () => guard(tprSave, 'Template not saved'));
  /** The roads around the plan: OpenStreetMap from the internet (Overpass), else from an offline map pack that covers them. */
  /** The roads and named places around the plan: OpenStreetMap from the internet (Overpass), else from an offline map pack that
      covers them. bb: [south, west, north, east] of the vicinity; nb: the same for the places (round the route only). */
  async function planRoads(bb, nb, quiet, noNet, wantH) { // ((beta 7.8, Drawing photos) quiet: for the Drawing's preview: no busy screen; (beta 7.10, Plan kept) downloaded too, as the export does (noNet: not, after a try that failed); src: where they came from, for planRoadsOf; (beta 7.24, houses and reference) wantH: the houses too (houses, hsrc), as housesFor)
    const U = (la, lo) => { const u = C.utmForward(la, lo, S.zone, la < 0); return [u.E, u.N]; };
    const conv = (list) => list.map((r) => ({ cls: r.cls === 'OSM_ROAD_MAJOR' ? 'major' : r.cls === 'OSM_ROAD_PATH' ? 'path' : 'minor', hw: r.hw || '', lanes: r.lanes || '', width: r.width || '', bridge: !!r.bridge, name: r.name || '', pts: r.coords.map(([la, lo]) => U(la, lo)) }));
    // v2.35: a road pack on the phone first: no internet needed, and the same roads every time
    try {
      const P = await roadsFromRoadPacks(bb, nb, quiet, wantH);
      if (P) {
        const out = { roads: conv(P.roads), pois: P.pois.map((q) => { const [E, N] = U(q.lat, q.lon); return { name: q.name, kind: q.kind, E, N }; }), note: P.note, src: 'pack' };
        if (wantH) { const H = P.houses ? { houses: housesUtm(P.houses), hsrc: 'pack' } : await housesFor(bb, quiet, noNet, true); if (H) Object.assign(out, H); } // ((beta 7.24, houses and reference) a pack made before beta 7.24 has none: OpenStreetMap's)
        return out;
      }
    } catch (e) { LOG.warn('plan.roads.roadpack', errInfo(e)); }
    let tried = false;
    if (!noNet && navigator.onLine !== false) { // ((beta 7.10, Plan kept) the preview too, quietly: the roads it gets are kept for the export)
      tried = true;
      try {
        if (!quiet) busy('Downloading the roads and places from OpenStreetMap…');
        const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 90000), B = bb.map((v) => v.toFixed(6)).join(','), NB = (nb || bb).map((v) => v.toFixed(6)).join(',');
        const kinds = ['building', 'amenity', 'shop', 'office', 'leisure', 'tourism', 'healthcare', 'craft', 'historic'];
        const q = `[out:json][timeout:90];way["highway"](${B});out geom;(${kinds.map((k) => `nwr["name"]["${k}"](${NB});`).join('')});out center tags;${wantH ? `(way["building"](${B});relation["building"]["type"="multipolygon"](${B}););out geom;` : ''}`; // ((beta 7.24, houses and reference) and the houses' outlines, when wanted)
        const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
        clearTimeout(tm);
        if (r.ok) {
          const js = await r.json(), roads = conv(C.roadsFromOverpass(js)), pois = [];
          for (const el of js.elements || []) {
            if (!el.tags || !el.tags.name || el.tags.highway) continue;
            const la = el.lat != null ? el.lat : el.center && el.center.lat, lo = el.lon != null ? el.lon : el.center && el.center.lon; if (la == null || lo == null) continue;
            const [E, N] = U(la, lo); pois.push({ name: el.tags.name, kind: kinds.map((k) => el.tags[k]).find(Boolean) || '', E, N });
          }
          const H = wantH ? housesUtm(C.housesFromOverpass(js)) : null; // ((beta 7.24, houses and reference) a building with a name is a named place too (its middle, above); its outline here)
          return { roads, pois, note: `${roads.length} roads and ${pois.length} named places${H ? ` and ${H.length} houses` : ''} from OpenStreetMap (Overpass)`, src: js.remark && /error|time ?out|timed out/i.test(String(js.remark)) ? 'osm-part' : 'osm', ...(H ? { houses: H, hsrc: 'osm' } : {}) }; // ((beta 7.10, Plan kept) an answer cut short by Overpass itself is used, not kept)
        }
      } catch (e) { LOG.warn('plan.roads.online', errInfo(e)); }
    }
    try { const R = await roadsFromPack(bb, nb, quiet); if (R) return { ...R, src: 'map', tried }; } catch (e) { LOG.warn('plan.roads.pack', errInfo(e)); }
    return { roads: [], pois: [], note: navigator.onLine === false ? 'no roads: offline, and no road pack or offline map pack covers the area' : 'no roads: OpenStreetMap did not answer and no road pack or offline map pack covers the area', src: 'none', tried };
  }
  /** (beta 7.24, houses and reference) Houses' outlines [[lat, lon], …] as the plan draws them: [[E, N], …] in the project's zone, to the centimetre. */
  const housesUtm = (list) => (list || []).map((r) => r.map(([la, lo]) => { const u = C.utmForward(la, lo, S.zone, la < 0); return [Math.round(u.E * 100) / 100, Math.round(u.N * 100) / 100]; }));
  /** (beta 7.24, houses and reference) The houses of the area bb alone (a plan's kept part that has none yet: Houses on the plan turned on after its roads were
      kept; a road pack made before beta 7.24): a road pack's on this phone (packFirst false: none that holds houses covers it), else OpenStreetMap online
      (Overpass), unless noNet. { houses, hsrc: 'pack' | 'osm' }, or null when they did not come (offline, no answer, an answer cut short). */
  async function housesFor(bb, quiet, noNet, packTried) {
    if (!packTried) try { const H = await housesFromRoadPacks(bb); if (H) return { houses: housesUtm(H), hsrc: 'pack' }; } catch (e) { LOG.warn('plan.houses.roadpack', errInfo(e)); }
    if (noNet || navigator.onLine === false) return null;
    try {
      if (!quiet) busy('Downloading the houses from OpenStreetMap…');
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 90000);
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(C.housesQuery(bb)) });
      clearTimeout(tm); if (!r.ok) return null;
      const js = await r.json(); if (js.remark && /error|time ?out|timed out/i.test(String(js.remark))) return null; // (cut short: not kept, asked again next time)
      return { houses: housesUtm(C.housesFromOverpass(js)), hsrc: 'osm' };
    } catch (e) { LOG.warn('plan.houses.online', errInfo(e)); return null; }
  }
  /* (beta 7.10, Plan kept) The roads of each project's plan, one set for the Drawing's preview and every export. The first roads a place of the plan gets (a
     road pack on the phone, else OpenStreetMap downloaded: by an export, or quietly by the preview when the phone is online) are kept with the
     project (IndexedDB, packs store, ~planroads:<id>; pmeta().planRoads { id } names it), and every later plan of that place reads them there:
     the plan no longer changes by itself between sessions (another download, OpenStreetMap edited since or not answering, a road pack added,
     read differently or gone). Kept for the place's area until it grows (a point added outside it): then the larger area's roads are got and
     kept. The fallback (offline, OpenStreetMap not answering, no road pack: the offline map pack, else no roads) is the same for both and not
     kept, so the roads are got next time. The team does not get them (shareMeta). */
  const RK_PRE = '~planroads:', rkMem = new Map(), rkBusy = new Map(), rkFail = new Map();
  const rkBox = (a, b) => !!b && a[0] >= b[0] - 1e-9 && a[1] >= b[1] - 1e-9 && a[2] <= b[2] + 1e-9 && a[3] <= b[3] + 1e-9;
  /** The roads kept with a project { id, parts: [{ bb, nb, zone, src, at, note, roads, pois }] }, or null when it has none. */
  async function rkGet(proj) {
    const id = (pmeta(proj).planRoads || {}).id; if (!id) return null;
    if (rkMem.has(id)) return rkMem.get(id);
    const r = await dbGet('packs', RK_PRE + id).catch(() => null), K = { id, parts: r && Array.isArray(r.parts) ? r.parts : [] };
    if (rkMem.size > 3) rkMem.clear(); rkMem.set(id, K); return K;
  }
  /** Roads for a place of a project's plan (bb, nb as planRoads): the kept ones covering it, else got (planRoads) and kept when they came from a
   *  road pack or OpenStreetMap. One get at a time for the same place (the preview and an export wait for the same); the preview does not try
   *  the internet again for 3 minutes after a try that failed. */
  async function planRoadsOf(proj, bb, nb, quiet, wantH) {
    const nbb = nb || bb, zone = S.zone, K = await rkGet(proj).catch(() => null);
    const hit = K && K.parts.filter((x) => x.zone === zone && rkBox(bb, x.bb) && rkBox(nbb, x.nb)).sort((x, y) => (x.at < y.at ? 1 : -1))[0];
    if (hit && (!wantH || hit.houses)) return { roads: hit.roads, pois: hit.pois, note: hit.note, src: hit.src, keptAt: hit.at, ...(wantH ? { houses: hit.houses } : {}) };
    if (hit) return housesOfKept(proj, hit, quiet); // ((beta 7.24, houses and reference) its roads kept, its houses not yet: got and kept with them)
    const key = `${proj}|${zone}|${JSON.stringify([bb, nbb])}${wantH ? '|h' : ''}`;
    if (rkBusy.has(key)) { if (!quiet) busy('Downloading the roads and places from OpenStreetMap…'); return rkBusy.get(key); } // (the preview's get, under way: the export waits for it, said)
    const job = (async () => {
      const r = await planRoads(bb, nb, quiet, quiet && Date.now() - (rkFail.get(key) || 0) < 180000, wantH);
      if (r.src !== 'pack' && r.src !== 'osm') { if (r.tried) rkFail.set(key, Date.now()); return r; }
      rkFail.delete(key);
      const part = { bb: bb.slice(), nb: nbb.slice(), zone, src: r.src, at: new Date().toISOString(), note: r.note, roads: r.roads, pois: r.pois, ...(r.houses ? { houses: r.houses, hsrc: r.hsrc } : {}) }; // ((beta 7.24, houses and reference) the houses kept with the roads)
      try { const got = await rkPut(proj, part); return { roads: got.roads, pois: got.pois, note: got.note, src: got.src, keptAt: got.at, ...(wantH ? { houses: got.houses || [] } : {}) }; } catch (e) { LOG.warn('plan.roads.keep', errInfo(e)); return r; }
    })().finally(() => rkBusy.delete(key));
    rkBusy.set(key, job); return job;
  }
  /** (beta 7.24, houses and reference) The houses of a kept part that has none yet (Houses on the plan turned on after its roads were kept): got for its own area
      (housesFor: a road pack with houses, else OpenStreetMap) and kept with it, its roads as they are; not got: none this time (the plan without houses), asked
      again next time (the preview: not for 3 minutes after a try that failed). One get at a time for the same part. */
  function housesOfKept(proj, hit, quiet) {
    const key = `h|${proj}|${rkKey(hit)}`, ans = (H) => ({ roads: hit.roads, pois: hit.pois, note: hit.note, src: hit.src, keptAt: hit.at, houses: H || [] });
    if (rkBusy.has(key)) { if (!quiet) busy('Downloading the houses from OpenStreetMap…'); return rkBusy.get(key).then(ans); }
    const job = (async () => {
      const H = await housesFor(hit.bb, quiet, quiet && Date.now() - (rkFail.get(key) || 0) < 180000);
      if (!H) { rkFail.set(key, Date.now()); return null; }
      rkFail.delete(key);
      try { await rkSet(proj, (P) => P.map((x) => (rkKey(x) === rkKey(hit) ? { ...x, houses: H.houses, hsrc: H.hsrc } : x))); LOG.info('plan.houses.kept', { src: H.hsrc, houses: H.houses.length }); } catch (e) { LOG.warn('plan.houses.keep', errInfo(e)); }
      return H.houses;
    })().finally(() => rkBusy.delete(key));
    rkBusy.set(key, job); return job.then(ans);
  }
  /** Keep a place's roads with the project (the parts its area holds go: the larger one has them); kept already by another get: that one. One at a time. */
  let rkChain = Promise.resolve();
  function rkPut(proj, part, over) { const r = rkChain.then(() => rkPut0(proj, part, over)); rkChain = r.catch(() => {}); return r; }
  async function rkPut0(proj, part, over) { // ((beta 7.50, shares shown) over: a shared project's roads: in place of the ones kept here for the same place, got at another time)
    let id = (pmeta(proj).planRoads || {}).id;
    if (!id) { id = uid(); S.meta = S.meta || {}; S.meta[proj] = { ...pmeta(proj), planRoads: { id, at: part.at } }; persist(); }
    const K = (await rkGet(proj)) || { id, parts: [] }, have = K.parts.find((x) => x.zone === part.zone && rkBox(part.bb, x.bb) && rkBox(part.nb, x.nb));
    if (have && !(over && rkBox(have.bb, part.bb) && rkBox(have.nb, part.nb) && String(have.at || '') !== String(part.at || ''))) return have;
    const parts = K.parts.filter((x) => !(x.zone === part.zone && rkBox(x.bb, part.bb) && rkBox(x.nb, part.nb))).concat([part]).slice(-16);
    await dbPut('packs', { k: RK_PRE + id, project: proj, parts }); rkMem.set(id, { id, parts });
    LOG.info('plan.roads.kept', { src: part.src, roads: part.roads.length, pois: part.pois.length, parts: parts.length });
    return part;
  }
  /* (beta 7.14, Roads again) The owner (beta 7.13): "the 'Get the roads again' button for a project's plan." The roads kept with a plan (above) never change
     by themselves (beta 7.10: "There's no 'get the roads again' button"; the owner: "Yes, add it next"). Get the roads again (on the Drawing beside Regenerate
     plan preview; in Export's checks beside the roads kept) asks first: the plan may change once (poles on a road that moved follow it), the changes made by
     hand stay. Then each kept part is got again for its own area, not quietly (the busy screen, as an export's: a road pack on the phone, else
     OpenStreetMap), and the parts are kept in place of the old ones (one write) only when every one came from a road pack or OpenStreetMap; else the roads
     kept stay and why is said (offline, OpenStreetMap did not answer or sent only part). The plan's places with no roads kept yet (none at all: the first
     time) are got as the first preview online gets them. Then the preview is made again and what came is said. One Undo step on the Drawing puts the roads
     before back while the app is open (drwStepApply). One at a time (rkAgainOn): a second press while it runs does nothing. */
  const rkKey = (x) => JSON.stringify([x.zone, x.bb, x.nb, x.at]); // (a kept part: its place and when it was got)
  /** Every kept part of a project's roads changed at once (fn: the parts now → the parts to keep), in turn with rkPut: { was, parts }, or null with none kept. */
  function rkSet(proj, fn) {
    const r = rkChain.then(async () => {
      const id = (pmeta(proj).planRoads || {}).id; if (!id) return null;
      const K = (await rkGet(proj)) || { id, parts: [] }, was = K.parts.slice(), parts = fn(K.parts.slice());
      await dbPut('packs', { k: RK_PRE + id, project: proj, parts }); rkMem.set(id, { id, parts }); return { was, parts };
    });
    rkChain = r.catch(() => {}); return r;
  }
  /** The roads and named places of kept parts as the plan counts them (a road in two places' parts once, as planJob joins them). */
  function rkCount(parts, wantH) {
    const R = new Set(), P = new Set(), H = new Set(), at = (q) => `${Math.round(q[0])},${Math.round(q[1])}`;
    for (const x of parts) {
      for (const r of x.roads || []) if (r.pts && r.pts.length) R.add(`${r.name}|${r.pts.length}|${at(r.pts[0])}|${at(r.pts[r.pts.length - 1])}`);
      for (const q of x.pois || []) P.add(`${q.name}|${Math.round(q.E)},${Math.round(q.N)}`);
      if (wantH) for (const h of x.houses || []) if (h && h.length) H.add(`${at(h[0])}|${h.length}`); // ((beta 7.24, houses and reference) the houses, when the plan has them)
    }
    return { r: R.size, p: P.size, ...(wantH ? { h: H.size } : {}) };
  }
  const rkSay = (n) => `${n.r} road${n.r === 1 ? '' : 's'}${n.p ? ` and ${n.p} named place${n.p === 1 ? '' : 's'}` : ''}${n.h ? ` and ${n.h} house${n.h === 1 ? '' : 's'}` : ''}`;
  const rkFrom = (parts) => { const s = new Set(parts.map((x) => x.src)); return [...(s.has('pack') ? ['a road pack'] : []), ...(s.has('osm') ? ['OpenStreetMap'] : [])].join(' and ') || 'OpenStreetMap'; };
  /** Why the roads did not come (planRoads' answer), in the app's words. */
  const rkWhy = (r) => (r && r.src === 'osm-part' ? 'OpenStreetMap was busy and sent only part of them (try again later)' : navigator.onLine === false ? `this ${DEV} is offline, and no road pack on it covers the area` : `OpenStreetMap did not answer, and no road pack on this ${DEV} covers the area`);
  /** The roads kept with a project's plan as far as known now, without waiting (Export's checks): { n, at: the oldest part's, from }, or null; read for next time. */
  const rkReading = new Set();
  function rkKnown(proj) {
    const id = (pmeta(proj).planRoads || {}).id; if (!id) return null;
    const K = rkMem.get(id);
    if (!K) { if (!rkReading.has(id)) { rkReading.add(id); rkGet(proj).catch(() => null).finally(() => { rkReading.delete(id); if (!$('export').hidden && S.project === proj) xChecksRender(); }); } return null; }
    const P = K.parts.filter((x) => x.zone === S.zone); return P.length ? { n: P.length, at: P.map((x) => x.at).sort()[0], from: rkFrom(P) } : null;
  }
  /** Get the roads again (from: 'drawing' or 'export'), asked first: see above. */
  async function roadsAgain(from) {
    const proj = S.project; if (!proj || rkAgainOn) return; // (a second press while it runs: nothing more)
    if (!$('dxfRoads').checked) { toast('Roads are left off this plan: Plan style › More settings › Plan file › Roads from OpenStreetMap around the poles', 6000); return; }
    const zone = S.zone, K0 = await rkGet(proj).catch(() => null), had = K0 ? K0.parts.filter((x) => x.zone === zone) : [], HO = housesOn(); // ((beta 7.24, houses and reference) HO: the houses got again too)
    const keptNow = had.length ? `\nKept now: ${rkSay(rkCount(had, HO))} from ${rkFrom(had)}, since ${dateOnly(had.map((x) => x.at).sort()[0])}.` : '';
    if (!(await ask(had.length ? 'Get the roads again?' : 'Get the roads?', had.length
      ? `The roads of this project's plan are got again: from a road pack on this ${DEV}, else from OpenStreetMap (internet).${keptNow}\nThe plan may change once: poles on a road that moved follow it. The changes made by hand stay.\nUndo (↶) on the Drawing puts the roads back as they were.`
      : `This project\'s plan has no roads kept yet: they are got now, from a road pack on this ${DEV}, else from OpenStreetMap (internet), and kept with the project.\nThe plan may change once: poles follow their road. The changes made by hand stay.`,
    [{ label: 'Cancel', value: false }, { label: had.length ? 'Get the roads again' : 'Get the roads', value: true, primary: true }]))) return;
    if (S.project !== proj || rkAgainOn) return; // (another project open meanwhile, or under way already)
    rkAgainOn = proj; if (drw) drwPlanUi(); LOG.info('plan.roads.again', { from, parts: had.length });
    let say = '', bad = false, changed = false;
    try {
      busy(had.length ? 'Getting the roads again…' : 'Getting the roads…');
      if (!window.GeDxfTpl) await loadScript('dxftpl.js');
      const areas = S.project === proj ? await xNow(() => planJob(projPoints(), { preview: true, areas: true })) : []; // (the plan's places now, as its preview and export find them)
      // each kept part got again for its own area; kept in place of the old ones only when every one came from a road pack or OpenStreetMap
      const K = await rkGet(proj).catch(() => null), mine = K ? K.parts.filter((x) => x.zone === zone) : [], got = new Map(), at = new Date().toISOString();
      let fail = null;
      for (let k = 0; k < mine.length && !fail; k++) {
        busy(mine.length > 1 ? `Getting the roads again: place ${k + 1} of ${mine.length}…` : 'Getting the roads again…');
        const r = await planRoads(mine[k].bb, mine[k].nb, false, false, HO);
        if (r.src === 'pack' || r.src === 'osm') got.set(rkKey(mine[k]), { ...mine[k], src: r.src, at, note: r.note, roads: r.roads, pois: r.pois, ...(r.houses ? { houses: r.houses, hsrc: r.hsrc } : {}) }); else fail = r; // ((beta 7.24, houses and reference) their houses too (not got: the ones kept stay))
      }
      if (fail) { bad = true; say = `Roads not got again: ${rkWhy(fail)}. The plan keeps the roads it has.`; LOG.warn('plan.roads.again.kept', { src: fail.src, parts: mine.length }); }
      else if (got.size) {
        const hv = (x) => (HO ? [x.roads, x.pois, x.houses || null] : [x.roads, x.pois]), nw = [...got.values()], same = JSON.stringify(mine.map(hv)) === JSON.stringify(nw.map(hv));
        const W = await rkSet(proj, (P) => P.map((x) => got.get(rkKey(x)) || x));
        if (W && !same) { // (one Undo step: the roads as they were; a new change: nothing to redo)
          drwUndoStack.push({ project: proj, what: 'roads got again', pins: drwPinsSnap(pmeta(proj)), roads: W.was }); if (drwUndoStack.length > 60) drwUndoStack.shift();
          for (let k = drwRedoStack.length - 1; k >= 0; k--) if (drwRedoStack[k].project === proj) drwRedoStack.splice(k, 1);
        }
        changed = !same; LOG.info('plan.roads.again.got', { parts: nw.length, same, roads: rkCount(nw).r, was: rkCount(mine).r });
        say = same ? `Roads got again: the same ${rkSay(rkCount(nw, HO))} from ${rkFrom(nw)}: the plan does not change.` : `Roads got again: ${rkSay(rkCount(nw, HO))} from ${rkFrom(nw)} (before: ${rkSay(rkCount(mine, HO))}).`;
      }
      // the plan's places with no roads kept (none at all: the first time): got and kept as the first preview online gets them
      if (!fail) {
        const K2 = await rkGet(proj).catch(() => null), have = K2 ? K2.parts : [], miss = (areas || []).filter(([bb, nb]) => !have.some((x) => x.zone === zone && rkBox(bb, x.bb) && rkBox(nb, x.nb)));
        const firstGot = []; let firstBad = null;
        for (let k = 0; k < miss.length; k++) {
          busy(miss.length > 1 ? `Getting the roads: place ${k + 1} of ${miss.length}…` : 'Getting the roads…');
          const [bb, nb] = miss[k]; rkFail.delete(`${proj}|${zone}|${JSON.stringify([bb, nb])}`); // (the preview's 3 minutes without the internet after a failed try: not for this)
          let r = await planRoadsOf(proj, bb, nb, false, HO);
          if ((r.src === 'map' || r.src === 'none') && !r.tried && navigator.onLine !== false) r = await planRoadsOf(proj, bb, nb, false, HO); // (the preview's quiet get, under way, did not try the internet: tried now)
          if (r.src === 'pack' || r.src === 'osm') firstGot.push({ src: r.src, roads: r.roads || [], pois: r.pois || [], ...(HO ? { houses: r.houses || [] } : {}) }); else firstBad = firstBad || r;
        }
        if (firstGot.length) changed = true;
        if (miss.length && !got.size) { bad = !firstGot.length; say = firstGot.length ? `Roads got: ${rkSay(rkCount(firstGot, HO))} from ${rkFrom(firstGot)}, kept with this project${firstBad ? `; ${miss.length - firstGot.length} of ${miss.length} places not (${rkWhy(firstBad)})` : ''}.` : `Roads not got: ${rkWhy(firstBad)}.`; }
        else if (miss.length) say += ` ${miss.length === 1 ? 'A place' : `${miss.length} places`} of the plan with no roads kept yet: ${firstBad ? `${firstGot.length ? 'some ' : ''}not got (${rkWhy(firstBad)})` : 'got and kept too'}.`;
        else if (!got.size) say = 'No roads to get: the plan has no points with a place yet.';
        LOG.info('plan.roads.again.first', { places: miss.length, got: firstGot.length });
      }
    } finally { rkAgainOn = ''; busy(false); }
    if (changed && drw && drw.project === proj && !$('drawing').hidden && drw.plWant) { clearTimeout(drwPhT); drwPhForce = true; drw.phBusy = true; drw.phLoud = true; drwPlanUi(); drwPhGo(true); } // (the preview made again now with them; one being made stops)
    else if (drw) drwPlanUi();
    if (!$('export').hidden) xChecksRender();
    if (say) toast(S.project !== proj ? `${proj}: ${say}` : say, bad ? 8000 : 6500);
  }
  /** Roads and named places read from the downloaded map packs (Protomaps vector tiles, zoom 14) that cover the area. Each road is
      cut exactly at its tile's edge, so the pieces of neighbouring tiles meet (the plan joins them again). Every pack at once:
      each tile comes from one pack (PackSet), so where two packs overlap no road is there twice. */
  async function roadsFromPack(bb, nb, quiet) {
    if (!window.protomapsL || !window.protomapsL.PmtilesSource) return null;
    const maps = installedPacks().filter((p) => p.bbox && bbHits(p.bbox, bb[0], bb[1], bb[2], bb[3]));
    if (!maps.length) return null;
    const zmin = Math.min(...maps.map((p) => p.maxzoom || 14)), pk = { name: packNames(maps), maxzoom: zmin };
    if (!quiet) busy(`Reading the roads from the offline map ${pk.name}…`);
    const src = new window.protomapsL.PmtilesSource(new PackSet(maps), false), z = Math.min(14, pk.maxzoom || 14), TS = 4096, n = 2 ** z;
    const x0 = lon2tx(bb[1], z), x1 = lon2tx(bb[3], z), y0 = lat2ty(bb[2], z), y1 = lat2ty(bb[0], z), out = [], P = nb || bb;
    let pois = [];
    if ((x1 - x0 + 1) * (y1 - y0 + 1) > 64) return null;
    const toLL = (x, y, px, py) => { const lon = (x + px / TS) / n * 360 - 180, m = Math.PI * (1 - 2 * (y + py / TS) / n); return [Math.atan(Math.sinh(m)) * 180 / Math.PI, lon]; };
    const KIND = { highway: 'trunk', major_road: 'secondary', minor_road: 'residential', path: 'footway', other: 'service' };
    const clip = window.GeDxfTpl && window.GeDxfTpl.clipLine;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const layers = await src.get({ z, x, y }, TS), roads = layers.get('roads') || [];
      for (const f of roads) {
        if (f.geomType !== 2) continue;
        const pr = f.props || {}, k = String(pr.kind || ''), cls = /highway|major/.test(k) ? 'OSM_ROAD_MAJOR' : /path/.test(k) ? 'OSM_ROAD_PATH' : 'OSM_ROAD_MINOR';
        let hw = String(pr.kind_detail || KIND[k] || 'residential'); if (pr.is_link && !/_link$/.test(hw)) hw += '_link';
        for (const line of f.geom) {
          const pts = line.map((q) => [q.x, q.y]);
          const pieces = clip ? clip(pts, [0, 0, TS, TS]) : [pts.filter((q) => q[0] >= 0 && q[0] <= TS && q[1] >= 0 && q[1] <= TS)];
          for (const pc of pieces) if (pc.length > 1) out.push({ cls, hw, bridge: !!pr.is_bridge, name: pr.name || '', coords: pc.map((c) => toLL(x, y, c[0], c[1])) });
        }
      }
      for (const f of layers.get('pois') || []) { // named places (shops, schools, churches…)
        const pr = f.props || {}; if (f.geomType !== 1 || !pr.name) continue;
        for (const line of f.geom) for (const q of line) { const [la, lo] = toLL(x, y, q.x, q.y); if (la >= P[0] && la <= P[2] && lo >= P[1] && lo <= P[3]) { const u = C.utmForward(la, lo, S.zone, la < 0); pois.push({ name: pr.name, kind: pr.kind || '', detail: pr.kind_detail || '', E: u.E, N: u.N }); } }
      }
    }
    if ((pk.maxzoom || 14) >= 15) { // v2.35.5: the landmarks from zoom 15, which holds about 4 times the named places of zoom 14
      const z5 = 15, n5 = 2 ** z5, a0 = lon2tx(P[1], z5), a1 = lon2tx(P[3], z5), b0 = lat2ty(P[2], z5), b1 = lat2ty(P[0], z5), p15 = [], seen = new Set();
      const ll5 = (x, y, px, py) => { const lon = (x + px / TS) / n5 * 360 - 180, m = Math.PI * (1 - 2 * (y + py / TS) / n5); return [Math.atan(Math.sinh(m)) * 180 / Math.PI, lon]; };
      if ((a1 - a0 + 1) * (b1 - b0 + 1) <= 64) {
        try {
          for (let x = a0; x <= a1; x++) for (let y = b0; y <= b1; y++) {
            for (const f of (await src.get({ z: z5, x, y }, TS)).get('pois') || []) {
              const pr = f.props || {}; if (f.geomType !== 1 || !pr.name || POI_SKIP.test(String(pr.kind || '')) && !LM_AREAS.has(String(pr.kind || ''))) continue; // places and area names (subdivisions…)
              for (const line of f.geom) for (const q of line) {
                const [la, lo] = ll5(x, y, q.x, q.y), k = `${pr.name}|${la.toFixed(4)}|${lo.toFixed(4)}`;
                if (la < P[0] || la > P[2] || lo < P[1] || lo > P[3] || seen.has(k)) continue;
                seen.add(k); const u = C.utmForward(la, lo, S.zone, la < 0); p15.push({ name: pr.name, kind: pr.kind || '', detail: pr.kind_detail || '', E: u.E, N: u.N });
              }
            }
          }
          if (p15.length) pois = p15;
        } catch (e) { LOG.warn('pack.pois15', errInfo(e)); }
      }
    }
    const conv = (list) => list.map((r) => ({ cls: r.cls === 'OSM_ROAD_MAJOR' ? 'major' : r.cls === 'OSM_ROAD_PATH' ? 'path' : 'minor', hw: r.hw, bridge: r.bridge, name: r.name || '', pts: r.coords.map(([la, lo]) => { const u = C.utmForward(la, lo, S.zone, la < 0); return [u.E, u.N]; }) }));
    return { roads: conv(out), pois, note: `${out.length} road pieces and ${pois.length} named places from the offline map ${pk.name} (OpenStreetMap)` };
  }
  const CAB_TITLE = Object.fromEntries(Object.entries(CAB).map(([k, c]) => [k, c.fam === 'light' ? `PROPOSED ${c.cores}C LIGHT CABLE` : c.fam === 'fig8' ? `PROPOSED ${c.cores}C FIGURE 8 FOC` : c.fam === 'conv' ? `PROPOSED ${c.cores}C CONVENTIONAL AE FOC` : c.fam === 'convug' ? `PROPOSED ${c.cores}C CONVENTIONAL UG FOC` : `PROPOSED ${c.cores}C AIR-BLOWN UG FOC`])); // (v2.42.24: every type)
  /** The material code of a pole for the drawing (CC / WP / SP …, or NPT when it has no pole tag). */
  function matCode(p) { if (/^NPT/i.test(p.poleId || '')) return 'NPT'; const t = poleTypes().find((x) => x.n === p.poleType); return t ? t.p : ''; }
  /* beta 6.6 (the owner: "for globe, it always uses proposed and existing color since this is the admin company owned poles";
     "drawing style and PMI must should add automatically the poles RTA"): a Globe pole is no RTA: red when proposed or new, the legend's
     existing blue when existing, always. Every other pole owner of the project without a category gets one of its own, RTA-<OWNER>, in a
     colour no other category has (the user may change it, which keeps it, or remove it, which keeps it off). */
  const RTA_GT = { k: 'gt', text: 'EXISTING POLES', color: 5, fixed: true }, RTA_PROP = { k: 'proposed', text: 'PROPOSED POLES', color: 1, fixed: true };
  const RTA_AUTO_COLS = ['#ff8000', '#8000ff', '#008080', '#a0522d', '#808000', '#800000', '#00a86b', '#708090']; // (orange, violet, teal, sienna, olive, maroon, jade, slate: none near the legend's red and blue, the standard green, magenta and cyan, or the yellow of the other numbers)
  /* beta 6.7 (the owner: "treat it like Globe; Bayantel is globe owned"): Globe's own poles: type GT or Bayantel (BT), or owned by Globe or Bayantel */
  const GLOBE_OWN_RE = /^\s*(globe|bayan)/i;
  const isGlobePole = (p) => /^(GT|GLOBE|BT)/i.test(matCode(p)) || /globe|bayan/i.test(p.poleType || '') || GLOBE_OWN_RE.test((p.boq && p.boq.owner) || ''); // (its type, or Globe or Bayantel as its owner)
  /** the categories in force for these points: the user's, then an automatic one for each other owner found, in owner order, each in
      the next colour no category has (an owner removed keeps its turn, so removing one does not change the others' colours) */
  function rtaCats(R, pts) {
    if (!R || !R.on) return []; const cats = R.cats.slice(), has = (ow) => cats.some((x) => x.k === 'owner' && ow.toUpperCase().includes(x.owner.toUpperCase())), off = new Set(R.off.map((x) => x.toUpperCase()));
    const owners = []; for (const p of pts || []) { if (elemOf(p) !== 'Pole' || ['Proposed', 'New'].includes(p.status) || isGlobePole(p)) continue; const ow = String((p.boq && p.boq.owner) || '').trim(); if (ow && !has(ow) && !owners.some((x) => x.toUpperCase() === ow.toUpperCase())) owners.push(ow); }
    const used = new Set(cats.map((x) => String(x.color).toLowerCase())); let ci = 0;
    for (const ow of owners.sort((a, b) => a.toUpperCase().localeCompare(b.toUpperCase()))) { if (has(ow)) continue;
      while (ci < RTA_AUTO_COLS.length - 1 && used.has(RTA_AUTO_COLS[ci])) ci++; const col = RTA_AUTO_COLS[ci % RTA_AUTO_COLS.length]; ci++; if (off.has(ow.toUpperCase())) continue; // (removed: its turn kept)
      used.add(col); cats.push({ k: 'owner', owner: ow, text: `RTA-${ow.toUpperCase()}`.slice(0, 32), color: col, auto: true }); }
    return cats;
  }
  /** beta 6.5 (6.6: Globe, the automatic categories): a pole's RTA/JPA category for its number's colour, or null: the PMI's rule. */
  function rtaCatOf(p, R, cats) { if (!R || !R.on || elemOf(p) !== 'Pole') return null; const C0 = cats || R.cats, nw = ['Proposed', 'New'].includes(p.status);
    if (isGlobePole(p)) return nw ? C0.find((x) => x.k === 'proposed') || RTA_PROP : RTA_GT; if (nw) return C0.find((x) => x.k === 'proposed') || null;
    const ow = String((p.boq && p.boq.owner) || '').toUpperCase(); return ow ? C0.find((x) => x.k === 'owner' && ow.includes(x.owner.toUpperCase())) || null : null; }
  /** v2.32: the picture of the VICINITY MAP sheet: the street map in use (tiles already seen on this phone first) over the vicinity
      square, turned to the UTM grid of the drawing, as a JPEG. Null when offline or when too much of the map does not come. */
  async function vicinityJpeg(cE, cN, size, zone, south, progress, source, zCap, ll0) { // (beta 4.2: ll0, the corners as [lat, lon]: top left, top right, bottom left)
    const say = progress || (() => {});
    if (navigator.onLine === false) return null;
    const PX = 1800, h = size / 2, src = source || streetSource(), sat = src.id === 'sat'; // v2.36: or the satellite imagery (never kept on the phone: Esri terms)
    const ll = ll0 || [[cE - h, cN + h], [cE + h, cN + h], [cE - h, cN - h]].map(([E, N]) => C.utmInverse(E, N, zone, south)); // top left, top right, bottom left
    const merc = (la, lo, z) => { const n = 256 * 2 ** z, s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
    let z = Math.min(zCap || (size < 1200 ? 19 : 17), src.max || 17), m, tx0, tx1, ty0, ty1; // (beta 4.1: more detail for a map zoomed to the project area)
    for (; z >= 11; z--) { // the most detailed map that needs at most 64 tiles
      m = ll.map(([la, lo]) => merc(la, lo, z)); const m4 = [...m, [m[1][0] + m[2][0] - m[0][0], m[1][1] + m[2][1] - m[0][1]]];
      tx0 = Math.floor(Math.min(...m4.map((q) => q[0])) / 256); tx1 = Math.floor(Math.max(...m4.map((q) => q[0])) / 256);
      ty0 = Math.floor(Math.min(...m4.map((q) => q[1])) / 256); ty1 = Math.floor(Math.max(...m4.map((q) => q[1])) / 256);
      if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) <= 64) break;
    }
    if (z < 11) return null;
    const jobs = []; for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) jobs.push({ x, y });
    // the tiles: from this phone's map cache when seen recently, else from the server (not counted as map failures: the map's own
    // server switching is left alone); stops as soon as too many are missing for a usable picture
    const maxMiss = Math.floor(jobs.length * 0.15); let got = 0, miss = 0;
    const one = async (j) => {
      if (sat) { if (miss > maxMiss) return null; try { return await getTileBlob(src.url.replace('{z}', z).replace('{x}', j.x).replace('{y}', j.y), NATIVE); } catch (e) { return null; } }
      const k = `${src.key}/${z}/${j.x}/${j.y}`; let hit = null;
      try { hit = await dbGet('tiles', k); } catch (e) { /* no cache */ }
      if (hit && hit.blob && Date.now() - (hit.t || 0) < TILE_KEEP_MS) return hit.blob;
      if (miss > maxMiss) return null;
      try {
        const blob = await getTileBlob(src.url.replace('{z}', z).replace('{x}', j.x).replace('{y}', j.y), NATIVE && src.id === 'osm');
        dbPut('tiles', { k, blob, t: Date.now() }).catch(() => {}); return blob;
      } catch (e) { return hit ? hit.blob : null; }
    };
    // six at a time, its own queue (the map's tile queue waits while the busy screen shows)
    say(`Getting the vicinity map (${jobs.length} ${sat ? 'satellite' : 'map'} tiles)…`, 0);
    let next = 0;
    const worker = async () => { while (next < jobs.length) { const j = jobs[next++]; j.blob = await one(j).catch(() => null); if (!j.blob || !j.blob.size) miss++; got++; say(`Getting the vicinity map (${got} / ${jobs.length})…`, got / jobs.length); } };
    await Promise.all(Array.from({ length: Math.min(6, jobs.length) }, worker));
    const ok = jobs.filter((j) => j.blob && j.blob.size > 0);
    if (z > 17) { const same = {}; ok.forEach((j) => { same[j.blob.size] = (same[j.blob.size] || 0) + 1; }); // beta 4.1: no pictures this deep here: one level less
      if (ok.length < jobs.length - maxMiss || (sat && ok.length >= 4 && Math.max(...Object.values(same)) >= ok.length * 0.6)) { LOG.info('plan.vicinity.less', { z, ok: ok.length, tiles: jobs.length }); return vicinityJpeg(cE, cN, size, zone, south, progress, source, z - 1, ll0); } }
    if (ok.length < jobs.length - maxMiss) { LOG.warn('plan.vicinity', { tiles: jobs.length, ok: ok.length, z }); return null; }
    const cv = document.createElement('canvas'); cv.width = cv.height = PX; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, PX, PX); g.imageSmoothingQuality = 'high';
    // map pixel (zoom z) → picture pixel: the affine map that puts the three corners in place (the area is small enough to be flat)
    const ux = m[1][0] - m[0][0], uy = m[1][1] - m[0][1], vx = m[2][0] - m[0][0], vy = m[2][1] - m[0][1], det = ux * vy - vx * uy;
    const a = PX * vy / det, c = -PX * vx / det, b = -PX * uy / det, d = PX * ux / det;
    // beta 4.3 (MarkT: white lines over the vicinity map): the tiles are put together first, each at its own size beside the others, and that one picture
    // is laid into place, its place given from its own corner. Laid one by one at their place in the map of the whole world (numbers past a hundred
    // million at zoom 19) they each landed some pixels off, the browser drawing with numbers exact to 7 digits only: a white gap showed beside some
    // tiles, and the map sat up to some pixels away from the route drawn over it.
    const mo = document.createElement('canvas'); mo.width = (tx1 - tx0 + 1) * 256; mo.height = (ty1 - ty0 + 1) * 256; const mg = mo.getContext('2d'); mg.imageSmoothingEnabled = false; mg.fillStyle = '#fff'; mg.fillRect(0, 0, mo.width, mo.height);
    for (const j of ok) {
      try { const im = await loadImage(j.blob); mg.drawImage(im, (j.x - tx0) * 256, (j.y - ty0) * 256, 256, 256); if (im.close) im.close(); } catch (e) { /* a broken tile stays white */ }
    }
    const ox = tx0 * 256 - m[0][0], oy = ty0 * 256 - m[0][1];
    g.setTransform(a, b, c, d, a * ox + c * oy, b * ox + d * oy); g.drawImage(mo, 0, 0); mo.width = mo.height = 0;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const jpg = new Uint8Array(await (await toBlob(cv, 0.85)).arrayBuffer());
    LOG.info('plan.vicinity', { src: src.id, tiles: jobs.length, ok: ok.length, z, kb: Math.round(jpg.length / 1024) });
    return { jpg, px: PX, py: PX, z, sat, credit: sat ? ESRI_CREDIT() : src.attr || '© OpenStreetMap contributors' };
  }
  /** v2.36: Esri's caption for its map pictures in a report for a client (doc.arcgis.com: terms of use for static maps). */
  const ESRI_CREDIT = () => `Map image is the intellectual property of Esri and is used herein under license. Copyright © ${new Date().getFullYear()} Esri and its licensors. All rights reserved.`;
  /** v2.36: the vicinity map from the offline map packs on this phone (no internet): the packs drawn by protomaps for the area's
      square, turned and fitted to UTM like the map tiles. null when no pack covers the area. Every pack at once: each pack over
      its own area (a project on the border of two packs gets both). */
  async function vicinityFromPack(cE, cN, size, zone, south) {
    const all = installedPacks(); if (!all.length || !window.protomapsL || !window.protomapsL.Static) return null;
    const PX = 1800, h = size / 2;
    const ll = [[cE - h, cN + h], [cE + h, cN + h], [cE - h, cN - h]].map(([E, N]) => C.utmInverse(E, N, zone, south));
    const ctr = C.utmInverse(cE, cN, zone, south);
    if (!all.some((p) => !p.bbox || bbHits(p.bbox, ctr[0], ctr[1], ctr[0], ctr[1]))) return null; // no pack covers it
    const merc = (la, lo, z) => { const n = 256 * 2 ** z, s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
    const img = await packPicture(ll, 2400, all); if (!img) return null;
    const m = ll.map(([la, lo]) => merc(la, lo, img.z));
    const cv = document.createElement('canvas'); cv.width = cv.height = PX; const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, PX, PX); g.imageSmoothingQuality = 'high';
    const ux = m[1][0] - m[0][0], uy = m[1][1] - m[0][1], vx = m[2][0] - m[0][0], vy = m[2][1] - m[0][1], det = ux * vy - vx * uy;
    const a = PX * vy / det, c = -PX * vx / det, bb = -PX * uy / det, d = PX * ux / det;
    { const ox = img.x0 - m[0][0], oy = img.y0 - m[0][1]; g.setTransform(a, bb, c, d, a * ox + c * oy, bb * ox + d * oy); } // (beta 4.3: its place from its own corner, in small numbers: see vicinityJpeg)
    g.drawImage(img.canvas, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
    const jpg = new Uint8Array(await (await toBlob(cv, 0.85)).arrayBuffer());
    LOG.info('plan.vicinity', { src: 'pack', z: img.z, kb: Math.round(jpg.length / 1024) });
    return { jpg, px: PX, py: PX, z: img.z, credit: `Offline map ${packNames(img.packs)}: © OpenStreetMap contributors · Protomaps` };
  }
  /** v2.36: the offline map packs of list (every pack at once) drawn (protomaps) over the Web Mercator box round the corners
      ll [[lat, lon], …], at the most detailed zoom whose picture stays within maxPx: { canvas, z, x0, y0, packs } (x0, y0: the
      picture's top left in world pixels; packs: those whose area it touches). null when none of them touches it. */
  async function packPicture(ll, maxPx, list) {
    if (!window.protomapsL || !window.protomapsL.Static) return null;
    const merc = (la, lo, z) => { const n = 256 * 2 ** z, s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
    let z = 19, box = null;
    for (; z >= 8; z--) {
      const m = ll.map(([la, lo]) => merc(la, lo, z)); if (ll.length === 3) m.push([m[1][0] + m[2][0] - m[0][0], m[1][1] + m[2][1] - m[0][1]]);
      box = [Math.min(...m.map((q) => q[0])), Math.min(...m.map((q) => q[1])), Math.max(...m.map((q) => q[0])), Math.max(...m.map((q) => q[1]))];
      if (box[2] - box[0] <= maxPx && box[3] - box[1] <= maxPx) break;
    }
    const W = Math.ceil(box[2] - box[0]), H = Math.ceil(box[3] - box[1]), n = 256 * 2 ** z, cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2;
    const lng = cx / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * cy / n))) * 180 / Math.PI;
    const latOf = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    const packs = (list || []).filter((p) => p && p.done && !isRoadPack(p) && bbHits(p.bbox, latOf(box[3]), box[0] / n * 360 - 180, latOf(box[1]), box[2] / n * 360 - 180));
    if (!packs.length) return null;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); if (!g) return null;
    const set = new PackSet(packs), st = new window.protomapsL.Static({ url: set, flavor: 'light', lang: 'en', maxDataZoom: set.maxzoom }); packSetViews(st, set);
    await withTimeout(st.drawContext(g, W, H, { x: lng, y: lat }, z), 60000, 'the offline map took too long to draw');
    return { canvas: cv, z, x0: cx - W / 2, y0: cy - H / 2, packs };
  }
  /** v2.34: the vicinity map drawn as a street map from the OpenStreetMap roads the export already has (online or from an offline
      map pack), when the map tiles do not come: land, roads with their casing by class, footpaths, street names. Same square and
      size as the tile picture. */
  async function vicinityFromRoads(roads, cE, cN, size) {
    const PX = 1800, k = PX / size, x0 = cE - size / 2, y1 = cN + size / 2, X = (q) => [(q[0] - x0) * k, (y1 - q[1]) * k];
    const cv = document.createElement('canvas'); cv.width = cv.height = PX; const g = cv.getContext('2d');
    g.fillStyle = '#F2EFE9'; g.fillRect(0, 0, PX, PX); g.lineCap = 'round'; g.lineJoin = 'round';
    const W = (r) => { try { return window.GeDxfTpl.roadWidth(r); } catch (e) { return 6; } };
    const major = (r) => /^(motorway|trunk|primary|secondary)/.test(r.hw || '') || r.cls === 'major', mid = (r) => /^tertiary/.test(r.hw || '');
    const path = (r) => { g.beginPath(); r.pts.forEach((q, i) => { const [a, b] = X(q); if (i) g.lineTo(a, b); else g.moveTo(a, b); }); };
    const list = roads.filter((r) => r.pts && r.pts.length > 1), paths = list.filter((r) => r.cls === 'path' || !(W(r) > 0)), streets = list.filter((r) => !paths.includes(r));
    g.setLineDash([4, 3]); g.strokeStyle = '#B3A79A'; g.lineWidth = 1.4; paths.forEach((r) => { path(r); g.stroke(); }); g.setLineDash([]);
    streets.sort((a, b) => W(a) - W(b));
    for (const r of streets) { path(r); g.strokeStyle = major(r) ? '#C9A26A' : '#BDB6AC'; g.lineWidth = Math.max(3, W(r) * k) + 2.4; g.stroke(); }
    for (const r of streets) { path(r); g.strokeStyle = major(r) ? '#FCD6A4' : mid(r) ? '#FDFBD0' : '#FFFFFF'; g.lineWidth = Math.max(3, W(r) * k); g.stroke(); }
    // the names: once per road, on its longest straight piece inside the picture, where no other name is
    const boxes = [], done = new Set(); g.font = '600 15px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const r of streets.slice().sort((a, b) => W(b) - W(a))) {
      if (!r.name || done.has(r.name)) continue;
      let best = null; for (let i = 1; i < r.pts.length; i++) { const a = X(r.pts[i - 1]), b = X(r.pts[i]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (mx > 20 && mx < PX - 20 && my > 20 && my < PX - 20 && (!best || L > best.L)) best = { a, b, L, mx, my }; }
      const tw = g.measureText(r.name).width; if (!best || best.L < tw * 0.9) continue;
      let ang = Math.atan2(best.b[1] - best.a[1], best.b[0] - best.a[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      const hw = Math.abs(Math.cos(ang)) * tw / 2 + 9, hh = Math.abs(Math.sin(ang)) * tw / 2 + 9, bx = [best.mx - hw, best.my - hh, best.mx + hw, best.my + hh];
      if (boxes.some((o) => !(bx[2] < o[0] || bx[0] > o[2] || bx[3] < o[1] || bx[1] > o[3]))) continue;
      boxes.push(bx); done.add(r.name);
      g.save(); g.translate(best.mx, best.my); g.rotate(ang); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.strokeText(r.name, 0, 0); g.fillStyle = '#4A4A4A'; g.fillText(r.name, 0, 0); g.restore();
    }
    g.font = '13px system-ui, sans-serif'; g.textAlign = 'left'; g.fillStyle = '#555'; g.fillText('Roads © OpenStreetMap contributors (drawn by G-eSAA)', 12, PX - 14);
    const jpg = new Uint8Array(await (await toBlob(cv, 0.85)).arrayBuffer());
    LOG.info('plan.vicinity.drawn', { roads: streets.length, names: done.size, kb: Math.round(jpg.length / 1024) });
    return { jpg, px: PX, py: PX, credit: '© OpenStreetMap contributors' };
  }
  /* ---- v2.34: the vendor's logo on the plan drawings: one per company, kept on the phone and shared with the company's users
     through the online sheet (script v2.34: Logos tab) ---- */
  const LOGO_KEY = '~logo';
  async function logoGet() { const r = await dbGet('packs', LOGO_KEY).catch(() => null); const co = normCo((S.user && S.user.company) || ''); return r && r.data && (!r.co || normCo(r.co) === co) ? r : null; }
  async function logoStore(o) { await dbPut('packs', { k: LOGO_KEY, ...o }); S.logoInfo = { co: o.co, at: o.at, px: o.px, py: o.py }; persist(); renderLogo(); }
  /** A picture made small for the title block: at most 600 × 220 px, PNG (or JPEG when that is smaller), under 34 KB. */
  async function logoPrepare(file) {
    const im = await loadImage(file), { w, h } = dims(im);
    for (const max of [[600, 220], [480, 176], [360, 132], [240, 88]]) {
      const sc = Math.min(1, max[0] / w, max[1] / h), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc));
      const g = cv.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
      const png = await new Promise((res) => cv.toBlob(res, 'image/png')), jpg = await toBlob(cv, 0.9);
      const best = png && png.size <= jpg.size * 1.3 ? png : jpg;
      if (best.size <= 34000) { if (im.close) im.close(); const u = new Uint8Array(await best.arrayBuffer()); let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return { type: best.type || 'image/png', data: btoa(b), px: cv.width, py: cv.height }; }
    }
    if (im.close) im.close(); throw new Error('This picture stays too big even when made small. Use a simpler logo (PNG or JPEG).');
  }
  function renderLogo() {
    const i = S.logoInfo, co = (S.user && S.user.company) || '', mine = i && !i.off && normCo(i.co || '') === normCo(co); // (v2.44: off: removed on this phone)
    if (!$('dxfLogoInfo')) return;
    $('dxfLogoInfo').textContent = mine ? `${co} logo on the drawings and the splicing details ✓` : co ? `No ${co} logo yet: the drawings and the splicing details show the company name.` : 'Choose your company in Your details first.'; // ((beta 7.59) the splicing details print it too)
    const fp = !!co && !!cefHooks.canLogo && !cefHooks.canLogo(); // (v2.44) a field partner in a team leaves the company logo to his coordinator
    if (fp) $('dxfLogoInfo').textContent = mine ? `${co} logo on the drawings and the splicing details ✓ · your coordinator sets it.` : `No ${co} logo yet: your coordinator sets it.`;
    $('dxfLogoSet').textContent = mine ? 'Change logo…' : 'Add company logo…'; $('dxfLogoSet').disabled = !co || fp;
    logoGet().then((r) => { const img = $('dxfLogoImg'); if (r) { img.src = `data:${r.type};base64,${r.data}`; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); } }).catch(() => {});
  }
  $('dxfLogoSet').addEventListener('click', () => { if (cefHooks.canLogo && !cefHooks.canLogo()) { toast('Company logo: your coordinator sets it', 5000); return; } $('dxfLogoFile').value = ''; $('dxfLogoFile').click(); });
  // beta 6.7 (UX step 4): Plan style › Plan file › Company logo runs the same code as Settings › Exports and files › Company logo (one logo)
  $('dxfLogoFile').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) guard(() => cefLogoSet(f), 'Logo not saved').then(() => renderLogo()); });
  /* (beta 7.8, Drawing photos) The plan's job, as Export › Plan drawing sends it to the builder (GeDxfTpl.build, dxftpl.js): made here for the
     export and for the Drawing's preview of where the plan puts each photo. pts: the points as an export sees them (projPoints() inside
     xScope or xNow); everything that reads the records and the route is worked out before the first wait, so the preview (in xNow) leaves
     the hidden records out as the export does. o.one: the One PDF's drawing only (the one the Drawing shows). o.preview: that drawing too,
     for the Drawing, made quietly: no busy screen; ((beta 7.10, Plan kept) the roads kept with the project, planRoadsOf, the same as the export's: got
     quietly the first time); no photo files (each photo's size from its file, as the export makes it), vicinity pictures, logo, ROW table or
     addresses, which move nothing on the GEO sheets. (beta 7.10, Plan kept) With photos placed by hand, the grid kept with the plan (job.gridKeep,
     planGridOf). Returns what the export goes on with, and jobOf(st): the job of one drawing of SETS. */
  async function planJob(pts, o) {
    const one = !!(o && o.one), prev = !!(o && o.preview), say = prev ? () => {} : busy; // (beta 4.6: One PDF: only the plan's sheets are made, of the drawing the Drawing shows)
    const TPLK = await tplLookOf(), CELL = TPLK && TPLK.sheet && +TPLK.sheet.cell > 0 ? +TPLK.sheet.cell : 440; // ((beta 7.15, Client templates) a client's plan sheet: its cell at 1:1100 on its paper; (stage 11, templates) the template's look: the testing one's, else the published one's)
    const proj = S.project, m = rhEdMeta(proj, o && o.plan), zone = S.zone, U = (q) => { const u = C.utmForward(q.lat, q.lon, zone, q.lat < 0); return [u.E, u.N]; };
    const EXS = exSheetsOf(proj, true); // ((stage 29) Sheets for the existing cable: this project's (kept at its first plan)
    const LOCK = await planLockOf(proj, m).catch(() => null); // ((beta 7.21, fast edits) the places kept with the plan: the export is the plan the Drawing shows) ((beta 7.24, RTA strategy) the proposed poles' plan laid out by itself: the places kept are the RTA plan's)
    // ((beta 7.24, RTA strategy) o.plan 'b': the proposed poles' plan: plan (b) in place for everything below that reads the records and the route,
    // up to the first wait (planBOut there; queued too, should anything stop it before)
    const PB = o && (o.plan === 'b' || o.plan === 'm') ? planBIn(o.plan) : null; if (PB) { queueMicrotask(() => planBOut(PB)); pts = planBPts(pts); }
    const QC = { loops: [] }, R = routeModel(), Q = surveyQty(pts, QC), q = Object.fromEntries(Q.rows.map((r) => [r[0], r[1]]));
    const LA = autoLoops(pts, R), OWN = loopOwnMap(pts, R); // v2.42.16: the maintenance loops the app adds (As-Plan); v2.42.18: the own ones
    (Q.cefEnt || []).forEach((id) => { if (OWN.get(id) === 'entrance') OWN.delete(id); }); // ((beta 7.63, G3-2) an entrance whose loop the CEF plan's riser loop replaced (as the quantities count it)
    const GA = gndAuto(pts, R, LA); // ((stage 36, item 135) the poles the app grounds: Plan style › Automatic grounding)
    const showCT = S.exp.dxfClampType !== false; // v2.40: the plan's options (v2.41: set on the Drawing screen)
    const PLS = plStyle(); // v2.42.21: where the clamp types go, the 12C hardware, the cable labels
    // v2.41: the drawings of this export: the Drawing's choice, and / or every point with photos, numbers or both, and one pole group
    //        with numbers (an RTA application for each owner); one DXF each, in one ZIP
    const MG0 = markGroups(pts), allNo = new Set();
    const SETS = dxfRows().map((r, i) => { // v2.42.14: each drawing of the export: its points and what goes beside them; the other points nothing
      const MS = rowSel(r, pts), on = MG0.keys.filter((k) => rowHas(r, k));
      return { id: `row${i + 1}`, tag: rowTag(r), mode: r.mode, ids: MS.ids, no: MS.no, what: r.pts.includes('*') ? 'every pole and the other points (handholes, ODC, site…)' : on.length ? `only ${on.map(markName).join(', ')}` : r.pts.length ? `only ${r.pts.map(markName).join(', ')}: none in this project (no photo or number)` : 'no point (no photo or number)' };
    });
    { const seen = new Map(); SETS.forEach((x) => { const n = (seen.get(x.tag) || 0) + 1; seen.set(x.tag, n); if (n > 1) x.tag = `${x.tag}_${n}`; }); } // two alike: _2
    if ((one || prev) && SETS.length > 1) SETS.splice(0, SETS.length, SETS[rowIdx()] || SETS[0]); // (beta 4.6: one drawing in the One PDF; several would repeat the sheets)
    const markSet = new Set(SETS.filter((x) => x.mode !== 'num').flatMap((x) => x.ids)); // the points whose photo some drawing shows
    // v2.31: what the template's pole models show: proposed pole (its ID unless generic) / height / clamp; an existing pole's material
    // and pole tag (electric) or material and ID (telco pole: Globe, Bayantel, or a telco owner); the new arm and guying
    const TELCO_TYPES = new Set(['GT', 'BT']);
    const odnNoLoops = isOdn() && !odnSet().loops;
    const rows = pts.map((p0) => { const p = isOdn() ? dnBoxed(p0) : p0, [E, N] = U(p), el = elemOf(p), b = p.boq || {}, pre = recPre(p), own = String(b.owner || '').trim(), generic = !p.poleId || /^P{1,2}-?\d+$/i.test(p.poleId);
      return { ...(JN[el] ? { att: jnAtt(p).filter((q) => pts.includes(q)).map((q) => q.id) } : {}), /* beta 6.9: a pull-off's or cross-over's poles (on this plan) */ id: p.id, poleId: p.poleId || '', el, status: p.status || '', mat: el === 'Pole' ? (TELCO_TYPES.has(pre) ? '' : pre) : '', tag: el === 'Pole' ? (!p.poleId || /^NPT/i.test(p.poleId) ? 'NPT' : p.poleId) : '',
        telco: el === 'Pole' && (TELCO_TYPES.has(pre) || (!!own && !/electric|coop|power/i.test(own))), gtbt: el === 'Pole' && !['Proposed', 'New'].includes(p.status) && isGlobePole(p), /* (beta 6.7: Bayantel's as Globe's) */ /* beta 6.7: an existing Globe or Bayantel pole: a circle filled blue */ label1: generic ? 'PROP.POLE' : `PROP.POLE ${p.poleId}`, height: b.height || '', clamp: el === 'Pole' && hwOf(p, R).noClamp ? '' : b.clamp || '', /* 2.44.9: the light cable's pole: its retractors and span clamps, no clamp size */
        armType: b.arm || '', guy: b.guy || '', E, N, lat: p.lat, lon: p.lon, telcoArm: el === 'Pole' && hasTelcoArm(p), armText: el === 'Pole' && hasTelcoArm(p) ? armOnPole(p)[2] : '', // v2.42.1: the plan draws it (beta 6.3: with its own name)
        mloop: el === 'Pole' && !!(p.mloop || loopYes(b) || (!odnNoLoops && (LA.has(p.id) || OWN.has(p.id) || (LA.fib && LA.fib.list.has(p.id))))), /* ((beta 7.72, ODN) a loop the app puts is counted and not drawn, unless ODN \u203a Loops is on; one entered on the record is drawn) */ mloopM: el === 'Pole' ? (LA.fib && LA.fib.list.has(p.id) ? LA.fib.list.get(p.id)[0].len : loopLenAt(p, R, LA, OWN.get(p.id))) : 0,
        mloopL: el === 'Pole' && LA.fib && LA.fib.list.has(p.id) ? LA.fib.list.get(p.id).map((x) => x.len) : null, mloopR: el === 'Pole' && LA.fib && LA.fib.list.has(p.id) ? LA.fib.list.get(p.id).map((x) => x.n) : null, /* v2.42.25: each loop's cable (RUN) */ /* v2.42.20: a loop for each fiber there */ /* v2.42.17: + a closure's, a dummy NAP's, a riser's; v2.42.18: every NAP, LCP, pin; its own length */ nap: !!p.nap, napId: p.napId || '', nap2: el === 'Pole' && !!p.nap2, nap2Id: el === 'Pole' && p.nap2 ? p.nap2Id || '' : '', nap2Type: el === 'Pole' && p.nap2 ? b.nap2Type || '' : '', nap2Old: el === 'Pole' && !!p.nap2 && b.nap2St === 'Existing', closure: el === 'Pole' && !!p.closure, /* v2.42.17: (a box's closure is not a pole's: (stage 37, item 142) the plan draws it beside its box, from boxClo below) */ closureId: p.closureId || '', siteName: el === 'Site' ? (p.poleId || m.site || '') : '', plaId: '',
        adjusted: !!p.adjusted, color: p.color || '', // v2.36: a pin set by hand stays where it is on the drawing; a map pin's colour
        // v2.37: the NAP's kind, a double LCP, the site's kind, grounding, a riser, the pole a pole-to-pole guy goes to
        napType: el === 'NAP' || (el === 'Pole' && (p.nap || p.napId)) ? b.napType || '' : '', napOld: el === 'Pole' && b.napSt === 'Existing', closureOld: el === 'Pole' && b.cloSt === 'Existing', ...(el === 'Pole' && hasClo(p) && ODN.isDn(p) ? { cloDn: 1 } : {}), lcp: el === 'ODC' ? b.lcp || '' : '', siteKind: el === 'Site' ? p.siteKind || 'Tower' : '', odfSz: el === 'ODF' ? b.odf || '' : '', odfConn: el === 'ODF' ? b.conn || '' : '', /* v2.42.26 */ ground: groundYes(b) || GA.has(p.id), ...(GA.has(p.id) && !groundYes(b) ? { gndAuto: true } : {}), /* ((stage 36, item 135) by hand, or the app's) */ riser: !!b.riser || riserAuto(p), p2pTo: b.p2p || null,
        clampType: el === 'Pole' && showCT ? clampOf(p, R, pts).join('+') : '', clampAuto: el === 'Pole' && !b.clampType, hw: el === 'Pole' && showCT && PLS.clamp.hw ? hwShort(p, R) : '', /* v2.42.21: a 12C-only pole's hardware */
        ownerName: el === 'Pole' && !['Proposed', 'New'].includes(p.status) && !/^(globe|bayantel)$/i.test(ownerNameOf(p)) ? ownerNameOf(p).toUpperCase() : '', ...riserJobOf(p, el), ...(boxClo(p) ? { boxClo: b.cloSt === 'Existing' ? 'Existing' : 'New' } : {}), ...(p.rtaNoLL ? { noLL: true } : {}) }; /* ((beta 7.26, RTA plans editable) a proposed pole beside another owner's: its lat / long hidden) */ /* ((beta 7.20, riser detail) a handhole's, manhole's or service box's closure, new or existing: the riser detail draws it in the pit below a riser) */ /* (beta 6.7: Bayantel's is Globe's own: no owner's name either) */ }); // v2.42.18: the owner's name beside an existing pole // v2.39: the pole's clamps (picked by the plan when left blank); v2.40: or the size only
    const FX = fibers(); // (beta 6.7: the RUNs, for each UG span's own way)
    const spans = R.spans.map((s) => { const o = { ia: s.ia, ib: s.ib, a: U(s.a), b: U(s.b), len: s.len, lenW: planWs(s), lenC: civWs(s), /* beta 7.5 / 2.45.7: its length as written (with its allowance) and its UG civil length (ALLOW_CIVIL) ((beta 7.16, Span allowance) its own) */ cable: s.cable, long: s.long, more: (s.runs || []).slice(1), cabLbl: PLS.cab.on ? cabLabelOf(s, PLS.cab.word) : null, runLbls: s.lanes && s.lanes.some((f) => !f.ex) ? null : (s.runs || [s.cable]).map((k, i, all) => runLbl((cabLabelOf({ runs: [k] }, 'a')[0] || {}).t || '', all.length > 1 ? i + 1 : 0)) }; // (v2.42.23: each run's own label) // v2.42.18: + the other runs; v2.42.21: its cable label
      { const g = (s.fibers || []).filter((f) => isUG(f.cab)).sort((x, y) => x.n - y.n)[0], k = g ? null : (s.runs || [s.cable]).find((c) => isUG(c)); if (g || k) { const u = (g && ugSpanOf(s.ia, s.ib, FX)) || ugOf(g || { cab: k }); o.ug = { m: u.m, cd: u.cd, cr: u.cr, n: g ? g.n : 0, ...(u.own ? { own: true } : {}) }; } } // beta 6.7: how a UG span is laid (its own way, else its first new UG cable's method and conduit)
      if (s.lanes && s.lanes.length) { // v2.42.20: the other fibers each in its lane (beside the first fiber's line), an existing one dashed blue; the fibers' tags with the length
        const main = s.fibers.slice().sort((x, y) => x.n - y.n)[0] || null, mi = main ? s.lanes.indexOf(main) : (s.lanes.length - 1) / 2, rest = s.lanes.filter((f) => f !== main);
        Object.assign(o, { more: rest.map((f) => f.cab || ''), moreOff: rest.map((f) => s.lanes.indexOf(f) - mi), moreEx: rest.map((f) => !!f.ex), tags: R.fib.list.length > 1 ? s.lanes.slice().sort((x, y) => x.n - y.n).map(fibTag).join('+') : '' }); }
      return o; });
    const exSpans = R.fib ? [...R.fib.hops.values()].filter((h) => !h.s).flatMap((h) => { const xs = h.fs.filter((f) => f.ex); return xs.map((f, i) => ({ ia: h.a, ib: h.b, cab: f.cab || '', off: h.fs.indexOf(f) - (h.fs.length - 1) / 2, ...(i === 0 && PLS.cab.on ? { cabLbl: cabLabelOf({ lanes: xs }, PLS.cab.word) } : {}) })); }) : []; // v2.42.20: existing cables off the new route (v2.42.21: their size)
    const seqOf = Object.fromEntries([...poleNums(projPoints(), R).entries()].map(([id, n]) => [String(id), n])); // v2.42.18: the pole numbers (as in Table · CSV)
    const runs = C.routeChains(R.spans).map((ch) => ({ cable: ch.cable, label: CAB_TITLE[ch.cable] || '', pts: ch.pts.map(U) }));
    // v2.38: the project's places (points more than 1 km apart), each with its own vicinity map (its points with a 500 m margin, at
    // least 1.5 km across); the roads and places only round the route (500 m round each place's points, for its plan sheets), not
    // the whole vicinity area
    const south = rows.some((r) => r.lat < 0), locs = window.GeDxfTpl.locations(rows, spans), nLoc = locs.length;
    const llBox = (b, m) => { const c = [[b[0] - m, b[1] - m], [b[2] + m, b[1] - m], [b[0] - m, b[3] + m], [b[2] + m, b[3] + m]].map(([E, N]) => C.utmInverse(E, N, zone, south)); return [Math.min(...c.map((q) => q[0])), Math.min(...c.map((q) => q[1])), Math.max(...c.map((q) => q[0])), Math.max(...c.map((q) => q[1]))]; };
    const XJ = xcJob(proj, zone), xFar = locs.map((l, k) => (XJ ? xcFarBox(locs, k, XJ) : null)); // ((stage 11, existing cable) the existing cables on this plan (Plan style › Cables): job.xcab; the roads got too where they run far out of a place, apart)
    if (PB && o && o.areas) planBOut(PB); // ((beta 7.24, RTA strategy))
    if (o && o.areas) return locs.map((l) => [llBox(l.box, 500), llBox(l.box, 250)]).concat(xFar.filter(Boolean).map((b) => [llBox(b, 300), llBox(b, 0)])); // ((beta 7.14, Roads again) only the places whose roads the plan gets, as the loop below asks planRoadsOf)
    /* (stage 29, sheets for the existing cable) Off (exSheetsOf): the sheets of the printed plan and of the Drawing cover the new fiber scope only (job.newScope,
       dxftpl.js). Out of it: the points on an existing fiber (its path) or on an existing cable drawn (xcOnIds) that are not on the new route (a span's end, a
       new fiber's point, the poles of a pull-off or cross-over on it); a point on neither, unless proposed or new, goes with the nearest point of either within
       45 m (a site beside the existing cable's ODF); with the existing cables drawn on the plan (Plan style › Cables), their lines too. No new route, or
       nothing to leave out: null (every sheet, as before). */
    const NS = (() => {
      if (EXS !== 'off' || !R.spans.length) return null;
      const sid = (x) => String(x), inS = new Set(), exS = new Set();
      R.spans.forEach((s) => { inS.add(sid(s.ia)); inS.add(sid(s.ib)); });
      if (R.fib) R.fib.list.forEach((f) => { if (f.path.length > 1) f.path.forEach((id) => (f.ex ? exS : inS).add(sid(id))); });
      xcOnIds(proj).forEach((id) => exS.add(sid(id)));
      pts.forEach((p) => { if (JN[elemOf(p)] && inS.has(sid(p.id))) jnAtt(p).forEach((q) => inS.add(sid(q.id))); });
      const out = new Set([...exS].filter((id) => !inS.has(id))), cab = rows.filter((r) => inS.has(sid(r.id)) || out.has(sid(r.id)));
      pts.forEach((p, i) => { const id = sid(p.id), r = rows[i]; if (inS.has(id) || exS.has(id) || ['Proposed', 'New'].includes(p.status) || !r || sid(r.id) !== id) return;
        let best = null, bd = 45; for (const c of cab) { const d = Math.hypot(c.E - r.E, c.N - r.N); if (d < bd) { bd = d; best = c; } } if (best && out.has(sid(best.id))) out.add(id); });
      const ids = rows.map((r) => sid(r.id)).filter((id) => out.has(id));
      return ids.length || XJ ? { out: ids, xcab: !!XJ } : null;
    })();
    const poles = pts.filter((p) => elemOf(p) === 'Pole'), isNew = (p) => ['Proposed', 'New'].includes(p.status), exist = poles.filter((p) => !isNew(p) && !postOf(p)); // ((beta 7.22, entrance post) a post is not a pole: no RTA, no GT pole, not a proposed pole)
    const own = (p) => String((p.boq && p.boq.owner) || '').toUpperCase(), gt = isGlobePole; // (beta 6.6: Globe's own poles, as the numbers' colours: its type, or Globe as owner)
    const m1 = (v) => `${(Math.round(v * 10) / 10).toFixed(1)}m`;
    const pmiL = S.exp.pmiLoops !== false; // v2.42.17: the user's choice (beta 6.7: Plan style › Plan file): loops in the PMI cable lengths or not
    const ml = q.MLOOP_LEN || mloopLen(); // (beta 6.4: the PMI's cable lengths as the plan writes them, PW below)
    /* beta 6.4 (the owner: "the bill of quantities shows 30.6m on BOQ but 31m on the drawing… set to accommodate based on the planned
       drawing"): the plan's PMI and the BOQ table of each GEO sheet count each span as the plan writes its length (whole metres, as its
       span length text: Math.round, as dxftpl writes it) and each loop as its loop text (its own length), so that the written numbers add
       up to the tables and the sheets to the PMI. (beta 6.6: the Excel BOQ's survey quantities and the Route and spans Excel the same:
       spanW, routeW, fibW.) */
    const methOf = (k) => (k && CAB[k] ? CAB[k].method : null), PW = { span: 0, foc: 0, AE: 0, UG: 0, sAE: 0, sUG: 0 };
    /* 2.45.1 / beta 6.9: a span's cable is its length as written + its span length allowance (Plan style › Cables, whole metres, allowM),
       each run, in the PMI's three cable rows and (pmiItems below) each sheet's BOQ table; the loops after, without it. 0 %: as before. */
    const pctA = allowPct(), spC = (sp) => planWs(sp); // (beta 7.5 / 2.45.7: = the span's length as the plan now writes it, span.lenW) ((beta 7.16, Span allowance) with its own allowance)
    R.spans.forEach((sp) => { const L = spC(sp), rs = sp.runs || [sp.cable]; PW.span += L; PW.foc += rs.length * L; rs.forEach((k) => { const m0 = methOf(k); if (m0 === 'AE' || m0 === 'UG') { PW[m0] += L; PW[`s${m0}`] += L; } }); });
    QC.loops.forEach(([, cab, len]) => { PW.foc += +len || 0; const m0 = methOf(cab); if (m0 === 'AE' || m0 === 'UG') PW[m0] += +len || 0; });
    const cabs = [...new Set(R.spans.flatMap((s) => s.runs || [s.cable]).filter(Boolean))]; // (v2.42.18: every run's)
    const e = exporterInfo();
    // v2.34: the site from the online sheet's project details (name, PLA ID, serial number), for the title sheet and every title block
    const SF = siteFieldsOf(); // v2.41: the site's details as kept (and corrected) in Project details
    const { siteName: sName, plaId: sPla, serial: sSerial, gone: sGone } = site3(S.project), known = !!(sName || sPla || sSerial), locTxt = sGone.any ? '' : m.site || ''; // ((beta 7.79, gap 34) emptied by hand: not the older location text either)
    const oltD = isOdn() ? oltFull(S.project, oltPin(S.project)) : null, odnCov = oltD ? [['PLA ID', sPla], ['OLT ID', oltD.id], ['OLT NAME', oltD.name], ['SITE NAME', sName], ['SERIAL NUMBER', sSerial]].filter((x) => x[1]).map(([k, v]) => `${k}: ${v}`) : null; // ((beta 7.78, the owner: "all these info will appear on the Cover page as the project Details") an ODN's cover: under its Project Name, each with its word
    if (!prev) try { cseLeadSync(m); } catch (e) { /* the CSE Lead as kept */ }
    /* beta 6.6 (the owner: "PMI must should add automatically the poles RTA"): an existing pole (not Globe's) counts in RTA CONVERGE
       (owner CONVERGE), RTA LOCAL COOP (an electric company, a coop or power), RTA OTHER (PLDT POLE) (PLDT only; before 6.6 every other
       owner), or a row of its own owner's, RTA <OWNER>, added to the PMI table and to each sheet's BOQ table */
    const rtaRowOf = (p) => { const ow = own(p); if (!ow) return null; if (/CONVERGE/.test(ow)) return 'PMI_RTA_CONVERGE'; if (/ELECTRIC|COOP|POWER/.test(ow)) return 'PMI_RTA_LOCAL_COOP'; if (/PLDT/.test(ow)) return 'PMI_RTA_OTHER_PLDT'; return `PMI_RTA_X_${ow.replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'OWNER'}`; };
    const rtaPmiVals = { PMI_RTA_CONVERGE: 0, PMI_RTA_LOCAL_COOP: 0, PMI_RTA_OTHER_PLDT: 0 }, pmiExtraRows = [];
    exist.filter((p) => !gt(p)).forEach((p) => { const k = rtaRowOf(p); if (!k) return; if (!(k in rtaPmiVals)) { rtaPmiVals[k] = 0; pmiExtraRows.push([`RTA ${own(p)}`.slice(0, 40), k]); } rtaPmiVals[k]++; });
    Object.keys(rtaPmiVals).forEach((k) => { rtaPmiVals[k] = String(rtaPmiVals[k]); });
    { const nPost = poles.filter((p) => postOf(p) && isNew(p)).length; if (nPost) { pmiExtraRows.push(['PROPOSED CONCRETE ENTRANCE POST', 'PMI_ENTRANCE_POST']); rtaPmiVals.PMI_ENTRANCE_POST = String(nPost); } } // ((beta 7.22, entrance post) a proposed post: a row of its own in the PMI and each sheet's BOQ (as the RTA rows are added))
    /* (stage 37, decision 3; the owner: groundings "counted" in the PMI) a row of its own (as the entrance post's): the grounding sets the plan draws, each pole
       once: in an As-Plan the poles marked Grounding and the app's (Plan style › Automatic grounding); in an As-Built the poles it grounds (marked, or with a
       loop); in the PMI table and, where each pole is, each sheet's BOQ table (pmiItems) */
    const gndPts = rows.filter((r) => r.el === 'Pole' && (r.ground || (!gndOwn() && r.mloop)));
    if (gndPts.length) { pmiExtraRows.push([gndOwn() ? 'PROPOSED GROUNDING' : 'GROUNDING', 'PMI_GROUNDING']); rtaPmiVals.PMI_GROUNDING = String(gndPts.length); }
    /* (beta 7.77, the owner: "can you put on this BOQ and Grid BOQ the number of NAP Box, how many 1:4 and how many 1:8 or 1:16 and how many splicings being used? all splicing done to connect
       fibers and splitters") an ODN's own rows, the last of the PMI table and of each sheet's: its new boxes, the splitters in them, and every splice, each at its place */
    const odnQ = isOdn() ? await odnQty(S.project) : null, pmiOdnRows = odnQ ? odnQ.rows.map(([lb, k, n]) => { rtaPmiVals[k] = String(n); return [lb, k]; }) : [];
    const values = {
      EXPORTED_BY: `Exported by ${[e.name, e.mobile, e.email, e.company].filter(Boolean).join(' · ')} · ${e.app} · ${todayIso()}`, // v2.42.4: the phone's date (was UTC: the day before until 8 am)
      TITLE_CABLE: cabs.map((k) => CAB_TITLE[k]).join(' / '), COMPANY_NAME: expCo(m), /* (beta 7.85: who exports) */
      ...(odnCov && odnCov.length > 2 ? { siteLines: 1 } : {}), SITE_NAME: { TITLE: odnCov && odnCov.length ? odnCov : known ? [sName, sPla, sSerial].filter(Boolean) : locTxt }, // the title sheet: site name, PLA ID and serial number, one per line
      LOCATION: { PAGING: known ? [sName, sPla].filter(Boolean).join('_') : locTxt }, SITE_ID: { PAGING: known ? sSerial : '' }, // every title block: SITENAME_PLAID, then the serial number
      PROJECT_CODE: sfGet(SF, /project\s*code|network\s*code/i) || ((m.siteExtra || []).find(([k]) => /project\s*code|network\s*code/i.test(k)) || [])[1] || '',
      ...(sfGet(SF, /project\s*(name|type)/i) ? { PROJECT_TYPE: sfGet(SF, /project\s*(name|type)/i) } : {}), // v2.41: the sheet's Project Name (e.g. KV, FOC RELOC) as the project type
      PMI_TOTAL_CABLE_LENGTH: R.spans.length ? m1(pmiL ? PW.foc : PW.span) : '', PMI_AERIAL_CABLE_LENGTH: R.spans.length ? m1(pmiL ? PW.AE : PW.sAE) : '', PMI_UG_CABLE_LENGTH: R.spans.length ? m1(pmiL ? PW.UG : PW.sUG) : '', // (beta 6.4: as the plan writes them; see PW)
      PMI_PROPOSED_POLE: String(poles.filter((p) => isNew(p) && !postOf(p)).length), PMI_EXISTING_GT_POLE: String(exist.filter(gt).length),
      ...rtaPmiVals, // beta 6.6: the RTA rows by owner (rtaRowOf): CONVERGE, LOCAL COOP, OTHER (PLDT POLE) and one for each other owner
      // v2.42.12: the names above the signature lines of every title block (the CSE Lead from the online sheet's copy on this phone)
      SIG_DESIGN_ENGINEER: S.sig.design || '', SIG_PROJECT_ENGINEER: S.sig.project || '', SIG_HEAD_CABLE_ENGINEERING: S.sig.head || '', SIG_JUNIOR_ENGINEER: '', SIG_CSE_LEAD: S.sig.cse || '',
      PMI_FIBER_TERMINATION: String(q.ODF_NEW_FIBERS || 0), PMI_HYBRID_CLOSURE: String(Object.entries(q).filter(([k]) => /^CLOSURE_NEW_/.test(k)).reduce((t, [, v]) => t + (+v || 0), 0)),
    };
    /* (beta 7.15, Client templates) a client's title block (its fields as the review mapped them, on its sheets): every field filled from what the
       app knows, the same on every sheet (the company template's values by place made plain). The company template: as before. */
    if (TPLK) {
      const sg = cefSign(), T0 = tmTeam(proj), chk = sg.chk || (T0 && T0.accepted ? String(T0.accepted.byName || T0.accepted.by || '') : ''), iss = sfGet(SF, /\b(issue|rev(ision)?)\b/i);
      const pname = values.PROJECT_TYPE || sfGet(SF, /project\s*name/i) || proj, who = e.name || sg.by || '';
      const at = rows.find((r) => r.el === 'Site') || rows.find((r) => r.el === 'Pole') || rows[0], dms = (v, P, N) => { if (!Number.isFinite(+v)) return ''; const h = v < 0 ? N : P; let a = Math.abs(+v), d = Math.floor(a), mm = Math.floor((a - d) * 60), ss = (a - d - mm / 60) * 3600; if (ss >= 59.995) { ss = 0; mm++; } if (mm >= 60) { mm = 0; d++; } return `${d}%%d${String(mm).padStart(2, '0')}'${ss.toFixed(2).padStart(5, '0')}"${h}`; }; // (%%d: AutoCAD's degree sign, read the same by every DXF version)
      const km = Object.fromEntries(['KEYMAP', ...Array.from({ length: 8 }, (_, k) => `KEYMAP (${k + 2})`)].map((n) => [n, '']));
      const vm = Object.fromEntries(['VICINITY MAP', ...Array.from({ length: 8 }, (_, k) => `VICINITY MAP (${k + 2})`)].map((n) => [n, ''])); // ((templates, Digester) a client's vicinity map sheet: its scale the builder's, as the key map's)
      Object.assign(values, { PROJECT_TYPE: pname, LINK: pname, LOCATION: known ? [sName, sPla].filter(Boolean).join('_') : locTxt, SITE_NAME: sName || locTxt, SITE_ID: sPla, SERIAL: sSerial,
        DWG_NO: sfGet(SF, /\bdwg\b|drawing\s*(no|num)/i), ISSUE_NO: iss, REV: iss, PREPARED_BY: who, DRAWN_BY: who, CHECKED_BY: chk, APPROVED_BY: sg.apr || '',
        CLIENT: sfGet(SF, /client|customer/i) || tplClientNow() || '', SHEET_TITLE: { ...Object.fromEntries(Object.keys(km).map((n) => [n, 'KEY MAP'])), '*': 'ROUTE PLAN' }, PLAN_KIND: m.purpose === 'As-built' ? 'AS-BUILT PLAN' : 'AFI PLAN',
        COORDINATES: at ? `${dms(at.lat, 'N', 'S')} ${dms(at.lon, 'E', 'W')}` : '', ...(S.exp.dxfLabels !== 'tidy' ? { SCALE: { ...km, ...vm, '*': '1 : 1,100 METERS' } } : {}) }); // (the key map's scale: dxftpl's; Tidy's finer sheets: dxftpl's)
    }
    if (o && RH_WORD[o.plan]) rhTitles(values, o.plan, !!TPLK); // ((beta 7.24, RTA strategy) the title blocks say which plan)
    /* beta 6.0: the PMI's quantities item by item, each where it is, for the BOQ table of each GEO sheet (dxftpl adds them up by grid
       cell): a span's length where its length is written on the plan (each run when the PMI counts the runs), a loop at its point, a
       pole by its kind, a new ODF's fibers, a new closure; the same rules as the PMI table above, so the sheets add up to it. */
    const pmiItems = (() => {
      const meth = (k) => (k && CAB[k] ? CAB[k].method : null), out = { spans: [], points: [] };
      if (R.spans.length) {
        R.spans.forEach((sp) => { const runs = sp.runs || [sp.cable], L = spC(sp) /* (2.45.1 / beta 6.9: + its allowance) */, ae = runs.filter((k) => meth(k) === 'AE').length * L, ug = runs.filter((k) => meth(k) === 'UG').length * L; // (beta 6.4: as its length is written)
          out.spans.push({ ia: sp.ia, ib: sp.ib, v: { PMI_TOTAL_CABLE_LENGTH: pmiL ? runs.length * L : L, PMI_AERIAL_CABLE_LENGTH: ae, PMI_UG_CABLE_LENGTH: ug } }); });
        if (pmiL) QC.loops.forEach(([id, cab, len]) => out.points.push({ id, v: { PMI_TOTAL_CABLE_LENGTH: len, ...(meth(cab) === 'AE' ? { PMI_AERIAL_CABLE_LENGTH: len } : meth(cab) === 'UG' ? { PMI_UG_CABLE_LENGTH: len } : {}) } }));
      }
      poles.forEach((p) => { const v = {}, ow = own(p); if (postOf(p)) { if (isNew(p)) out.points.push({ id: p.id, v: { PMI_ENTRANCE_POST: 1 } }); return; } /* ((beta 7.22, entrance post) itself, not a pole) */ if (isNew(p)) v.PMI_PROPOSED_POLE = 1; else if (gt(p)) v.PMI_EXISTING_GT_POLE = 1; else { const k = rtaRowOf(p); if (k) v[k] = 1; } /* (beta 6.6: rtaRowOf) */ if (Object.keys(v).length) out.points.push({ id: p.id, v }); }); // (each rule of the PMI on its own, as above)
      pts.filter((p) => elemOf(p) === 'ODF' && isNew(p)).forEach((p) => { const n = parseInt(String((p.boq && p.boq.odf) || ''), 10) || 0; if (n) out.points.push({ id: p.id, v: { PMI_FIBER_TERMINATION: n } }); });
      const stOf = (p, k) => ((p.boq || {})[k] === 'Existing' ? 'Existing' : 'New'), nClo = (p) => String((p.boq && p.boq.clo) || 'size not set').split(' + ').length;
      pts.filter((p) => elemOf(p) === 'Closure' || boxClo(p)).filter((p) => (boxClo(p) && p.boq && p.boq.cloSt ? p.boq.cloSt === 'New' : isNew(p) || (p.boq && p.boq.cloSt === 'New')))
        .concat(poles.filter((p) => (p.closure || p.closureId) && !ODN.isDn(p) && stOf(p, 'cloSt') === 'New')).forEach((p) => out.points.push({ id: p.id, v: { PMI_HYBRID_CLOSURE: nClo(p) } }));
      if (odnQ) odnQ.points.forEach((x) => out.points.push(x));
      gndPts.forEach((r) => out.points.push({ id: r.id, v: { PMI_GROUNDING: 1 } })); // ((stage 37, decision 3) each grounding where its pole is)
      return out;
    })();
    // v2.39.1: a place that no road pack on this phone covers has no city / municipality or barangay in the table: say which pack
    const noPack = locs.map((L, k) => ({ k, b: llBox(L.box, 0) })).filter(({ b }) => !roadPacksFor(b).length)
      .map(({ k, b }) => { const r = REGION_BY[regionAt((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)]; return { k, region: r ? r[2] : '' }; });
    // v2.32: the photo of each pole beside it on the drawing (the JPEGs go next to the DXF), and the street map on the vicinity sheet
    // v2.40: the photos of the points chosen for the plan (poles of the chosen types, handholes and the other points), none for numbers only
    const names = uniqueNames(pts), photos = {}, files = [], withPh = pts.filter((p) => markSet.has(p.id));
    // beta 6.4: Drawing style › Photos on the plan › Stamp on the photos: lat, long and (the road packs') address burned into each photo,
    // sized to its long side on the sheet (the same JPEGs go in the ZIP, the plan PDF and the One PDF)
    // beta 7.6 / 2.45.8: or, with Export › Photos with their locations › Same stamp on the plan's photos, that geotag band (its fields) instead
    const GEO = geoOnPlan(), PST = GEO ? 'off' : PLS.photo.stamp, stampMm = phTidyMm(PLS.photo.size); /* (beta 6.7: Standard prints them at the same steps) */ /* (beta 6.4: Tidy prints the photos at its own steps) */ // (LOC, the addresses: below)
    const PS = plStyle(), name = `${fileBase()}_PLAN_UTM${zone}N`, byPt = new Map(pts.map((p) => [String(p.id), p])), many = SETS.length > 1;
    // beta 6.5: each pole number in its RTA/JPA category's colour (number and circle), and the categories on the plan for its legend
    const rtaC = rtaCats(PS.num.rta, pts), rtaN = new Map(); rows.forEach((r) => { const p = byPt.get(String(r.id)), cat = p ? rtaCatOf(p, PS.num.rta, rtaC) : null; if (!cat) return; /* (beta 6.6: Globe's, the automatic categories) */ r.numCol = jobCols({ c: cat.color }).c; rtaN.set(cat, (rtaN.get(cat) || 0) + 1); });
    // beta 6.6 (the owner: "under drawing style, let the user decide, off by default"): Drawing style › Loops at boxes and ODF entrances › Written: each such loop the PMI counts, for the plan to write beside its point
    const boxLoopN = loopsDrawn() ? (() => { const bl = new Map(); QC.loops.forEach(([id, , len]) => { const p = byPt.get(String(id)); if (p && elemOf(p) !== 'Pole') bl.set(String(id), (bl.get(String(id)) || 0) + (+len || 0)); }); rows.forEach((r) => { if (bl.has(String(r.id))) r.boxLoop = bl.get(String(r.id)); }); return bl.size; })() : 0;
    const rtaLegend = PS.num.rta.on ? [...rtaC.slice(0, 1), RTA_PROP, RTA_GT, ...rtaC.slice(1)].filter((x, i, A) => rtaN.has(x) && A.indexOf(x) === i).map((x) => ({ text: x.text, color: jobCols({ c: x.color }).c, n: rtaN.get(x) })) : null;
    const phPin = mvOk(m.phPin, isEN); // (beta 7.8, Drawing photos) the photos placed by hand on the Drawing: each one's centre from its point as drawn (E, N metres) ((beta 7.16, Fixes) whole ones only)
    const numPin = mvOk(m.numPin, isEN), lblPin = mvOk(m.lblPin, isEN), cabPin = mvOk(m.cabPin, (v) => isObj(v) && isEN(v.at)); // ((beta 7.16, Fixes) whole ones only)
    // ((beta 7.10, Drawing labels) the numbers, pole details and cable labels placed by hand: see GeDxfTpl.build)
    const gridKeep = pinsAny(m) ? planGridOf(m) : null; // ((beta 7.10, Plan kept) the plan edited on the Drawing keeps its grid: its sheets and their names; (beta 7.10, Drawing labels) a photo, label, number or pole's details placed by hand)
    const tools = toolJob(m, PS); // ((beta 7.11, Drawing tools) the items turned, styled, their arrow's tip, the poles moved on the Drawing, Lines to the pole, Closure labels: only those set)
    { const HP = rows.filter((r, i) => pts[i] && pts[i].rtaAt && String(pts[i].id) === String(r.id)); if (HP.length) tools.poleAt = { ...(tools.poleAt || {}), ...Object.fromEntries(HP.map((r) => [String(r.id), [r.E, r.N]])) }; } // ((beta 7.27, proposed pole drag) the owner: "propose poles move but not moving on the spot set by the user correctly": a proposed pole placed by hand drawn exactly there (the builder's handAt), not moved beside the road as a surveyed pin within 6 m of its edge is
    // ((beta 7.11, Drawing tools) a closure's bubble (Plan style › Closure labels: Bubble, or one closure's) says its size as its record has it: PROPOSE 72C (the largest of
    // several); the plan's own guess (its largest cable) without one. Only with a bubble: the job is otherwise as before)
    if (tools.cloStyle === 'bubble' || Object.values(tools.style || {}).some((x) => x && x.callout === 'bubble') || ((tools.styleKind || {}).closurelabel || {}).callout === 'bubble')
      pts.forEach((p, i) => { if (!(p.closure || p.closureId || elemOf(p) === 'Closure' || boxClo(p)) || !rows[i] || String(rows[i].id) !== String(p.id)) return; const c = String((p.boq || {}).clo || '').split('+').map((x) => x.trim().toUpperCase()).filter((x) => /^\d+C$/.test(x)).sort((x, y) => parseInt(y, 10) - parseInt(x, 10))[0]; if (c) rows[i].cloSize = c; });
    // (what follows waits for the phone: the roads, the photos, the vicinity pictures, the logo)
    if (PB) planBOut(PB); // ((beta 7.24, RTA strategy) the project's own records and route back: what follows reads what was worked out above)
    let roads = [], pois = [], roadsNote = 'roads not added (Options: untick to leave them out)'; const keptAt = [];
    const HO = housesOn(), houses = [], seenH = new Set(); // ((beta 7.24, houses and reference) Plan style › Houses on the plan: the houses kept with the roads, each once)
    if ($('dxfRoads').checked) {
      const notes = [], seenR = new Set(), seenP = new Set();
      for (let k = 0; k < nLoc; k++) {
        if (nLoc > 1) say(`Roads and places: place ${k + 1} of ${nLoc}…`);
        const r = await planRoadsOf(proj, llBox(locs[k].box, 500), llBox(locs[k].box, 250), prev, HO); notes.push(r.note); keptAt.push(r.keptAt || ''); // ((beta 7.10, Plan kept) the roads kept with the project: the preview's and the export's the same)
        if (HO) for (const h of r.houses || []) { const kk = `${Math.round(h[0][0] * 10)},${Math.round(h[0][1] * 10)}|${h.length}`; if (!seenH.has(kk)) { seenH.add(kk); houses.push(h); } }
        if (xFar[k]) { const r2 = await planRoadsOf(proj, llBox(xFar[k], 300), llBox(xFar[k], 0), prev); r.roads = (r.roads || []).concat(r2.roads || []); r.pois = (r.pois || []).concat(r2.pois || []); } // ((stage 11, existing cable) and where its existing cables run far out of it: kept apart, so the place's own roads stay as they are)
        for (const x of r.roads || []) { const a = x.pts[0], b = x.pts[x.pts.length - 1], kk = `${x.name}|${x.pts.length}|${Math.round(a[0])},${Math.round(a[1])}|${Math.round(b[0])},${Math.round(b[1])}`; if (!seenR.has(kk)) { seenR.add(kk); roads.push(x); } }
        for (const q of r.pois || []) { const kk = `${q.name}|${Math.round(q.E)},${Math.round(q.N)}`; if (!seenP.has(kk)) { seenP.add(kk); pois.push(q); } }
      }
      roadsNote = nLoc > 1 ? notes.map((n, k) => `place ${k + 1}: ${n}`).join('; ') : notes[0];
    }
    const AR = arPlan(proj, U); // ((beta 7.72, ODN) its NAP boundaries and clusters)
    const RF = await refPlanItems(proj, U).catch((e) => { LOG.warn('plan.refs', errInfo(e)); return null; }); // ((beta 7.24, houses and reference) what is picked of the reference KMZ for the plan; none: null)
    if (RF && !prev && RF.files) for (const f of RF.files) files.push(f); // ((beta 7.24, houses and reference) the pins' icons beside the DXF (REF_ICON_<n>.png), in its ZIP and PDF
    if (pois && pois.length) pois = pois.slice().sort((a, b) => poiRank(a.kind, a.detail) - poiRank(b.kind, b.detail)); // v2.35.5: public services, churches, health… placed first
    let lmBlocks = null; // v2.35.6: the landmarks' icons as AutoCAD blocks
    if (pois && pois.length && LM) { pois = pois.map((q) => ({ ...q, icon: lmIcon(q.kind, q.detail) })); if (pois.some((q) => q.icon >= 0)) lmBlocks = await loadLandmarkBlocks(); }
    // v2.35: the ROW AREA COVERAGE sheet: the cities / municipalities and barangays the route passes (every 20 m of each span and
    // every point), from the boundaries in a road pack on this phone
    let rowNote = `no road pack on this ${DEV} covers the route, so the table is left blank (Maps → Offline map packs → Roads · your region)`;
    if (!prev) try {
      const samp = [];
      for (const s of R.spans) { const n = Math.max(1, Math.ceil((s.len || 0) / 20)); for (let k = 0; k <= n; k++) samp.push({ lat: s.a.lat + (s.b.lat - s.a.lat) * k / n, lon: s.a.lon + (s.b.lon - s.a.lon) * k / n }); }
      pts.forEach((p) => samp.push({ lat: p.lat, lon: p.lon }));
      busy('Finding the barangays along the route…');
      const A = await adminFromRoadPacks(samp);
      if (A) {
        const rc = C.rowCoverage(A.hits), noB = A.hits.filter((h) => !h.brgy).length, noM = A.hits.filter((h) => !h.muni).length;
        Object.assign(values, rc.values);
        rowNote = rc.groups.length ? `${rc.groups.map((g) => `${g.muni || '(city / municipality not in the boundaries)'}: ${g.brgys.join(', ') || 'no barangay boundary'}`).join('; ')}`
          + `${noB ? ` · ${noB} of ${A.hits.length} points along the route are in no barangay boundary of the road pack (OpenStreetMap has only part of the barangays): fill those in CAD` : ''}${noM ? ` · ${noM} points are in no city / municipality boundary` : ''}. Source: ${A.src}`
          : `the route is in no city / municipality or barangay boundary of the road pack (${A.src}): the table is left blank`;
      }
    } catch (e) { LOG.warn('plan.row', errInfo(e)); rowNote = `not filled: ${e.message || e}`; }
    if (noPack.length) rowNote += ` · ${noPack.map(({ k, region }) => `${nLoc > 1 ? `place ${k + 1}` : 'the route'} is in no road pack on this ${DEV}, so its city / municipality and barangays are not in the table: add Maps → Offline map packs → Roads · ${region || 'its region'} and export again`).join(' · ')}`;
    const LOC = !prev && PST === 'addr' && withPh.length ? await poleLocations(withPh, true).catch(() => new Map()) : new Map();
    const phLeft = [], noteLeft = []; // ((beta 7.57, the Dec 14 scan, C11) a photo that could not be made, a note whose photo is not on this phone: left out, and now said (the README, the result, the message))
    const phHad = async (q, pid) => { const ph = await dbGet('photos', pid).catch(() => null); return !!(ph && ph.clean instanceof Blob && ph.clean.size) || !!(Array.isArray(q.photos) && q.photos.length); }; // (a pole with no photo at all, as a pole added on the Globe: none to leave out)
    for (let i = 0; i < withPh.length; i++) {
      if (prev) { const d = await phDims(coverPid(withPh[i]) || withPh[i].id); if (d) photos[withPh[i].id] = { file: `${names[withPh[i].id]}.jpg`, px: d.w, py: d.h }; continue; } // (beta 7.8, Drawing photos) the preview: its size as the export makes it, no file
      busy(`Preparing the photos ${i + 1} / ${withPh.length}`, i / withPh.length);
      const q = withPh[i], band = PST !== 'off' && Number.isFinite(+q.lat) && Number.isFinite(+q.lon) ? { lat: q.lat, lon: q.lon, addr: PST === 'addr' ? LOC.get(q.id) || '' : '', mm: stampMm } : null;
      const geo = GEO && Number.isFinite(+q.lat) && Number.isFinite(+q.lon) ? { p: q, fields: S.exp.stampFields } : null, jpg = await pdfJpeg(coverPid(q) || q.id, band || geo ? 1280 : 800 /* ((beta 8.0, the owner, photo 6) with a stamp: larger, so that its words can be read zoomed in) */, null, null, 0.8, band, geo).catch(() => null); if (!jpg) { if (await phHad(q, coverPid(q) || q.id)) phLeft.push(q.poleId || names[q.id] || q.id); continue; }
      let dim; try { dim = window.PoleReports.jpegInfo(jpg); } catch (e) { phLeft.push(q.poleId || names[q.id] || q.id); continue; }
      const file = `${names[withPh[i].id]}.jpg`; photos[withPh[i].id] = { file, px: dim.w, py: dim.h }; files.push({ name: file, data: jpg });
    }
    // ((beta 7.12, Drawing edit) the photos added on the Drawing (job.notes, kind photo): each one's JPEG made as the poles' photos are (800 px on its long side), beside
    // the DXF as NOTE_<id>.jpg (the name the job gives), in the ZIP, the plan's PDF and the One PDF; its size in the job as made. The preview needs no file.)
    if (!prev && tools.notes) {
      const gone = new Set();
      for (const n of tools.notes) {
        if (n.kind !== 'photo' || !n.photo) continue; const nt = notesOf(m).find((x) => String(x.id) === n.id), pid = nt && nt.photo ? nt.photo.pid : null;
        const jpg = pid ? await pdfJpeg(pid, 800, null, null, 0.8).catch(() => null) : null; if (!jpg) { gone.add(n.id); noteLeft.push(n.id); LOG.warn('plan.note.photo', { id: n.id }); continue; } // (its photo not on this phone: the note left out, not an empty frame)
        try { const dm = window.PoleReports.jpegInfo(jpg); if (dm && dm.w > 0 && dm.h > 0) { n.photo.px = dm.w; n.photo.py = dm.h; } } catch (e) { /* its size as kept */ }
        files.push({ name: n.photo.file, data: jpg });
      }
      if (gone.size) { tools.notes = tools.notes.filter((n) => !gone.has(n.id)); if (!tools.notes.length) delete tools.notes; }
    }
    // v2.38: a vicinity map for each place
    const vics = [], vicSay = [];
    for (let k = 0; k < nLoc; k++) {
      const vz = PLS.vic.zoom !== false, [cE, cN, size] = window.GeDxfTpl.vicArea(locs[k].box, vz), vicC = window.GeDxfTpl.vicCircle(locs[k].idx.map((i) => [rows[i].E, rows[i].N]), size, vz); // (beta 4.1: zoomed to the project area unless turned off)
      // // v2.37: the PROJECT AREA circle
      const file = k ? `VICINITY_MAP_${k + 1}.jpg` : 'VICINITY_MAP.jpg'; let image = null, kind = 'street', drawn = false;
      if (nLoc > 1) say(`Vicinity map ${k + 1} of ${nLoc}…`);
      if (!prev) try { // ((beta 7.8, Drawing photos) the preview: no picture)
        // v2.36: online, the satellite picture (else the street map); offline, the offline map pack; else a street map drawn from the roads
        // v2.41: the satellite picture first, then the offline map pack (before the online street map), then the street map online
        let v = navigator.onLine === false ? null : await vicinityJpeg(cE, cN, size, zone, south, busy, SAT_SOURCE).catch((e) => { LOG.warn('plan.vicinity.sat', errInfo(e)); return null; });
        if (!v) { busy('Drawing the vicinity map from the offline map…'); v = await vicinityFromPack(cE, cN, size, zone, south).catch((e) => { LOG.warn('plan.vicinity.pack', errInfo(e)); return null; }); if (v) kind = 'pack'; }
        if (!v && navigator.onLine !== false) v = await vicinityJpeg(cE, cN, size, zone, south, busy).catch((e) => { LOG.warn('plan.vicinity.street', errInfo(e)); return null; });
        if (!v && $('dxfRoads').checked) { // v2.34: no map tiles: a street map drawn from the roads of the vicinity area (read only for this)
          const vr = await planRoads(llBox([cE - size / 2, cN - size / 2, cE + size / 2, cN + size / 2], 0)).catch(() => null);
          if (vr && vr.roads.length) { v = await vicinityFromRoads(vr.roads, cE, cN, size); drawn = !!v; }
        }
        if (v && PLS.vic.area !== false) v = await vicFocus(v, cE, cN, size, vicC); // v2.37: grey and darker outside the circle (beta 3.9: with the project area shown)
        if (v) { if (v.sat) kind = 'sat'; image = { file, px: v.px, py: v.py, credit: v.credit, sat: !!v.sat }; files.push({ name: file, data: v.jpg }); }
      } catch (e) { LOG.warn('plan.vicinity', errInfo(e)); }
      vics.push({ c: [cE, cN], size, circle: vicC, image });
      vicSay.push(image ? (drawn ? `street map ${file} drawn from the OpenStreetMap roads (the map tiles did not come)` : `${kind === 'sat' ? 'satellite picture' : kind === 'pack' ? 'offline map picture' : 'street map picture'} ${file} (${image.credit})`) + `, ${(size / 1000).toFixed(1)} km across` : 'no picture (no map tiles and no roads): the roads are drawn instead');
    }
    // v2.34: the vendor's logo in every title block (set in Export → AutoCAD · DXF, shared with the company's users through the sheet)
    let logo = null;
    if (!prev) try { const lg = await logoFor(S.project); if (lg) { /* (the exporter's: expCo) */ const ext = lg.type === 'image/png' ? 'png' : 'jpg'; logo = { file: `COMPANY_LOGO.${ext}`, px: lg.px, py: lg.py }; files.push({ name: logo.file, data: b64ToBytes(lg.data) }); } } catch (e) { LOG.warn('plan.logo', errInfo(e)); }
    /** The job of one drawing of the export (st: one of SETS), for GeDxfTpl.build. */
    const jobOf = (st, how) => { // ((stage 29) how 'dxf': the AutoCAD file's (every sheet, on the grid of the new fiber scope's); else the printed plan's and the Drawing's)
      const ph = st.mode === 'num' ? {} : Object.fromEntries(Object.entries(photos).filter(([id]) => st.ids.some((x) => String(x) === String(id))));
      return { pts: rows, spans, exSpans, fibs: planFibs(R), /* v2.42.23 */ ...(XJ ? { xcab: XJ } : {}), /* (stage 11, existing cable) */ ...(NS ? { newScope: how === 'dxf' ? { ...NS, all: true } : NS } : {}), /* ((stage 29) Sheets for the existing cable Off) */ ...(HO && houses.length ? { houses } : {}), ...(RF ? { refs: RF } : {}), ...(AR ? { areas: AR } : {}), /* ((beta 7.24, houses and reference) the houses; the reference KMZ's picks) */ clampStyle: showCT ? jobCols(PLS.clamp) : { place: 'label' }, cabLabels: PLS.cab.on, /* v2.42.21 */ cabPer: PLS.cab.per, cabH: PLS.cab.h, siteName: PLS.site.name, jnName: PLS.jn.name, /* beta 7.4 / 2.45.6 */ odfPlace: PLS.odf.place, odfLbl: PLS.odf.lbl, /* v2.42.26 */ crowd: PLS.crowd.auto ? { min: PLS.crowd.min / 100, move: PLS.crowd.move, leader: PLS.crowd.leader, streets: PLS.crowd.streets } : null, lmMode: PLS.crowd.marks, lmIcons: PLS.crowd.icons /* beta 6.7 */,
        towerPlace: PLS.site.move === 'point' ? 'site' : undefined, towerArrow: PLS.site.arrow, towerArrowColor: jobCols({ c: PLS.site.acol }).c, /* beta 3.8 */ gndSet: gndOwn(), /* ((stage 36, item 135) an As-Plan: the grounding is each point's own, no more at every pole with a loop; an As-Built as before) */ runs, roads, pois: pois || [], lmBlocks, lmRefs: LM ? LM.icons.map((x) => x.ref) : [], roadsNote, values, mloopLen: ml, maxSpan: pol().maxSpan || 200, cell: CELL, viewH: CELL, vicinities: vics, photos: ph, logo, marks: st.ids, seqOf, markMode: st.mode, markNum: st.mode === 'num', /* v2.42.18: the pole numbers */
        ...(shOrd(PS) === 'name' ? { sheetOrder: 'name' } : {}), rtaLegend, rtaLegendAt: PS.num.rta.legend, pmiExtraRows, ...(pmiOdnRows.length ? { pmiOdnRows } : {}), /* beta 6.5; beta 6.6: where the legend goes, the PMI's added RTA rows */ numStyle: { ...jobCols(PS.num), leader: true }, /* ((beta 7.66) the numbers placed as before, each with its line: job.leadOff leaves it off unless turned on) */ idStyle: jobCols(PS.id), vicStyle: jobCols(PS.vic), poleStyle: jobCols((({ llForm, ...o }) => o)(PS.pole)), /* ((beta 7.23, fixes) its lat / long format: job.llForm, toolJob) */ spanStyle: jobCols(PS.span), /* beta 4.3; beta 6.0: a colour of the user's own as the colour itself */ photoStyle: { ...PS.photo, nearMm: PS.photo.near, tidyMm: phTidyMm(PS.photo.size) }, /* beta 6.4: Tidy's printed photo size */ gridStyle: jobCols(PS.grid), cableRoute: PS.cab.route, /* beta 6.1: Drawing style › Cables between points */ /* beta 6.0: Drawing style › Grid */ pmiItems: S.exp.dxfBoqGrid !== false ? pmiItems : null, /* beta 6.0: the BOQ table on each GEO sheet */ /* Drawing style › Photos: their size */ labels: S.exp.dxfLabels === 'tidy' ? 'tidy' : undefined, /* beta 4.7: Labels Standard / Tidy */ planTitle: m.purpose === 'As-built' ? 'AS-BUILT PLAN' : 'AFI PLAN', phPin, /* (beta 7.8, Drawing photos) */ numPin, lblPin, cabPin, /* (beta 7.10, Drawing labels) */  ...(gridKeep ? { gridKeep } : {}), /* (beta 7.10, Plan kept) */ ...tools, /* (beta 7.11, Drawing tools) */ ...(LOCK ? { lock: LOCK } : {}), /* ((beta 7.21, fast edits) the places kept) */ date: new Date() };
    };
    const roadsKept = keptAt.length && keptAt.every(Boolean) ? keptAt.slice().sort()[0] : ''; // ((beta 7.10, Plan kept) the roads kept with the project: since when)
    const housesNote = HO ? `${houses.length} house${houses.length === 1 ? '' : 's'} (OpenStreetMap buildings), kept with the roads` : ''; // ((beta 7.24, houses and reference))
    return { phLeft, noteLeft, EXS, NS, housesNote, RF, m, zone, R, q, LA, OWN, showCT, PLS, SETS, rows, nLoc, roadsNote, roadsKept, gridKeep, rowNote, noPack, known, sName, sPla, sSerial, pmiExtraRows, pctA, files, withPh, GEO, PST, LOC, vicSay, logo, PS, name, byPt, many, rtaC, rtaN, boxLoopN, jobOf, ...(PB ? { rh: PB.B.pairs } : {}) }; // ((beta 7.24, RTA strategy) rh: plan (b)'s proposed poles)
  }
  async function exportPlanDxf(pts, o) {
    const one = !!(o && o.one); // beta 4.6: One PDF (the plan, the CEF plan, the splicing details): only the plan's sheets are made here, of the drawing the Drawing shows
    if (!window.GeDxfTpl) await loadScript('dxftpl.js');
    const seed = await ensureSeed();
    if (!seed) { if (!seedId()) toast('No plan template yet: ask your admin to share it, or load the template file they sent you', 6000); renderDxfTpl(); return; }
    await xcAskPlan(S.project); // (stage 11, existing cable) a project with existing cables drawn: on the plan or not, asked once
    busy('Preparing the plan drawing…');
    drwPhStop(); // (beta 7.8, Drawing photos) a preview of the Drawing's photos still being made stops: the export first
    const RH = rhCfg() ? (['two', 'merged'].includes(S.exp.rtaPlans) ? S.exp.rtaPlans : 'one') : ''; // ((beta 7.24, RTA strategy) both plans: in one PDF (the RTA plan first) or each in its own (Export › Plan drawing › Both plans); or the merged plan only
    const K0 = RH === 'merged' ? 'm' : RH ? 'a' : '', MORE = RH && RH !== 'merged' ? ['b', ...(S.exp.rtaMerge === true ? ['m'] : [])] : []; // (the first plan made; the others: the proposed poles plan, and the merged plan when Also the merged plan)
    const { phLeft = [], noteLeft = [], EXS, NS, housesNote, RF, m, zone, R, q, LA, OWN, showCT, PLS, SETS, rows, nLoc, roadsNote, roadsKept, gridKeep, rowNote, noPack, known, sName, sPla, sSerial, pmiExtraRows, pctA, files, withPh, GEO, PST, LOC, vicSay, logo, PS, name: name0, byPt, many: many0, rtaC, rtaN, boxLoopN, jobOf, rh: rhPairs } = await planJob(pts, { one, ...(K0 ? { plan: K0 } : {}) }), outs = [];
    const name = `${name0}${tplTestTag('geo')}`; // ((stage 11, templates) made on the testing template: _TEST in every file name, so it is never taken for a real plan)
    // ((beta 7.24, RTA strategy) the proposed poles' plan made as the RTA plan is (planJob, plan (b)); its files in a folder of their own (each plan its
    // own PDF), else beside the RTA plan's (a picture of the same name and other bytes renamed, its jobs told))
    const XJ = {}; for (const k of MORE) { busy(`Preparing the ${RH_NAME[k].toLowerCase()}…`); XJ[k] = await planJob(pts, { one, plan: k }); }
    const RHF = {}, RHD = { a: RH === 'two' ? 'RTA_PLAN/' : '', b: RH === 'two' ? 'PROPOSED_POLES_PLAN/' : '', m: RH === 'two' ? 'MERGED_PLAN/' : '' }, TAG = { a: '_RTA_PLAN', b: '_PROPOSED_POLES_PLAN', m: '_MERGED_PLAN' };
    { let have = files; for (const k of MORE) { RHF[k] = RH === 'two' ? { add: XJ[k].files, ren: new Map() } : rhFiles(have, XJ[k].files); if (RH !== 'two') have = have.concat(RHF[k].add); } }
    const JB = XJ.b || null, ADD = MORE.flatMap((k) => RHF[k].add); // (the further plans' pictures)
    const PLANS = [{ k: K0, SETS, jobOf, many: many0, tag: K0 ? TAG[K0] : '' }, ...MORE.map((k) => ({ k, SETS: XJ[k].SETS, jobOf: XJ[k].jobOf, many: XJ[k].many, tag: TAG[k], ren: RHF[k].ren }))];
    for (const PL of PLANS) for (let k = 0; k < PL.SETS.length; k++) { // v2.41: one DXF for each drawing of the export ((beta 7.24, RTA strategy) of each plan)
      const st = PL.SETS[k], mn = PL.many;
      busy(`${PL.k ? `${RH_NAME[PL.k]}: ` : ''}${mn ? `Drawing the plan on the template (${k + 1} of ${PL.SETS.length})…` : 'Drawing the plan on the template…'}`, k / PL.SETS.length);
      await sleep(30);
      const job = PL.jobOf(st, one ? '' : 'dxf'); if (PL.ren && PL.ren.size) rhJobRen(job, PL.ren); // (Drawing photos: the job made by planJob, as the Drawing's preview has it) ((stage 29) the One PDF: the printed plan's sheets; the DXF: every sheet)
      const two = !one && !!S.exp.dxfPdf && !!job.newScope, out = await buildPlan(seed, two ? jobCopy(job) : job);
      /* ((stage 29, sheets for the existing cable) Off, and sheets left to the existing cable: the PDF of the sheets made from the printed plan's own (the new fiber
         scope's, on the same grid); none left: the DXF's) */
      let pout = null; const nsr = out.report.newScope;
      if (two && nsr && nsr.dxf && nsr.scope.length < nsr.sheets) { busy(`${PL.k ? `${RH_NAME[PL.k]}: ` : ''}The printed sheets (the new fiber scope)…`, k / PL.SETS.length); await sleep(30); const j2 = PL.jobOf(st); if (PL.ren && PL.ren.size) rhJobRen(j2, PL.ren); pout = await buildPlan(seed, j2); }
      outs.push({ st, out, ...(pout ? { pout } : {}), file: mn ? `${name}${PL.tag}_${st.tag}.dxf` : `${name}${PL.tag}.dxf`, nPh: Object.keys(job.photos).length, ...(PL.k ? { plan: PL.k, dir: RHD[PL.k] } : {}) });
      for (const x of out.report.riserDetails || []) if (x && x.texts) RISER_TXT.set(String(x.id), x.texts); // ((beta 7.20, riser detail) its labels' own words: the form's hints
      LOG.info('export.plan', { set: st.id, sheets: out.report.sheets.length, roads: out.report.counts.roads, blanks: out.report.blanks.length, mb: +(out.text.length / 1048576).toFixed(2), notes: (out.report.notes || []).length, far: out.report.frame ? out.report.frame.far : null });
    }
    const many = outs.length > 1; // ((beta 7.24, RTA strategy) the DXFs of both plans: as several drawings)
    // v2.42.9: the sheets as a PDF too (drawn by the app from each DXF), when ticked on the DXF card: for printing, or when the DXF
    // does not open as it should
    const pdfFiles = [], pdfMiss = new Set(); // ((beta 7.57, the Dec 14 scan, C10) the pictures a PDF could not use (an empty grey frame there): said, as C11's)
    if (S.exp.dxfPdf || one) {
      try {
        if (!window.GeDxfPdf) await loadScript('dxfpdf.js');
        const imgOf = async (list) => { const images = {}; for (const f of list) { if (/\.jpe?g$/i.test(f.name)) images[f.name] = f.data; else if (/\.png$/i.test(f.name)) { const j = await pngToJpeg(f.data); if (j) images[f.name] = j; } } return images; };
        const images = await imgOf(RH === 'one' ? files.concat(ADD) : files), IMG = { [K0]: images }; for (const k of MORE) IMG[k] = RH === 'two' ? await imgOf(XJ[k].files) : images; // ((beta 7.24, RTA strategy) each plan's pictures)
        const deflate = 'CompressionStream' in window ? async (u) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()) : null;
        for (let k = 0; k < outs.length; k++) {
          busy(many ? `The sheets as a PDF (${k + 1} of ${outs.length})…` : 'The sheets as a PDF…', k / outs.length); await sleep(30);
          const pdf = await window.GeDxfPdf.toPdf((outs[k].pout || outs[k].out).text, { /* ((stage 29) the printed plan's sheets: the new fiber scope's when they differ) */ images: IMG[outs[k].plan || ''] || images, title: outs[k].file.replace(/\.dxf$/i, ''), deflate, colourRuns: S.exp.dxfLabels === 'tidy' }); // (beta 4.7: Tidy labels' two colours)
          pdfFiles.push({ name: `${outs[k].dir || ''}${outs[k].file.replace(/\.dxf$/i, '_SHEETS.pdf')}`, data: pdf, ...(outs[k].plan ? { plan: outs[k].plan, label: `${RH_NAME[outs[k].plan]}${outs[k].st && PLANS.find((x) => x.k === outs[k].plan).many ? ` · ${outs[k].st.tag}` : ''}` } : {}) });
          LOG.info('export.planpdf', { sheets: pdf.report.sheets.length, pictures: pdf.report.pictures, missing: pdf.report.missing.length, mb: +(pdf.length / 1048576).toFixed(2) }); pdf.report.missing.forEach((x) => pdfMiss.add(String(x)));
        }
      } catch (e) { LOG.warn('export.planpdf', errInfo(e)); pdfFiles.length = 0; toast(one ? 'The plan’s sheets could not be made as a PDF: the One PDF has the other plans only' : 'The PDF of the sheets could not be made: the DXF is in the ZIP', 5000); }
    }
    // beta 4.1 (MarkT): also the CEF plans of the project, each in its own folder of the ZIP, when ticked on the DXF card
    const cefFiles = [];
    const cefLock = !permOk('cef') && !!(cefHooks.plansN && cefHooks.plansN(S.project)); // (beta 7.16, Permissions) the CEF plans need CEF plan allowed: left out, and said
    if (cefLock && (S.exp.dxfCef !== false || one)) toast(`The CEF plans are left out: ${permAsk('cef')}`, 5000);
    if (!cefLock && (S.exp.dxfCef !== false || one) && cefHooks.planFiles && cefHooks.plansN && cefHooks.plansN(S.project)) {
      try { busy('The CEF plans…'); (await cefHooks.planFiles(S.project, one ? (n) => /_CEF\.pdf$/i.test(n) : null)).forEach((f) => cefFiles.push(f)); LOG.info('export.plancef', { files: cefFiles.length, one }); } // (the One PDF: each plan's PDF only)
      catch (e) { LOG.warn('export.plancef', errInfo(e)); cefFiles.length = 0; toast(one ? 'The CEF plans could not be made: the One PDF has the other plans only' : 'The CEF plans could not be added: the plan is in the ZIP', 5000); }
    }
    if (one) { if (splHooks.onePdf) { if (RH === 'two') await rhOnePdfTwo(pdfFiles, cefFiles); else await splHooks.onePdf(pdfFiles, cefFiles); } return; } // beta 4.6: the plan's sheets, the CEF plans, the splicing details in one PDF (no DXF, no ZIP) ((beta 7.24, RTA strategy) both plans' sheets, the RTA plan's first; or each plan its own PDF)
    if (RH === 'one' && pdfFiles.length > 1) { // ((beta 7.24, RTA strategy) both plans' sheets in one PDF, the RTA plan's first, a bookmark for each
      try { const { bytes } = await onePdfMerge(pdfFiles.map((f) => ({ kind: 'plan', label: f.label || 'Plan', data: f.data }))); pdfFiles.splice(0, pdfFiles.length, { name: `${name}_SHEETS.pdf`, data: bytes, both: true }); }
      catch (e) { LOG.warn('export.rta.pdf', errInfo(e)); toast('Both plans could not be put in one PDF: each plan has its own in the ZIP', 5000); }
    }
    const rp = outs[0].out.report;
    // v2.40: the numbers on the plan, for the README (and an RTA application): number, ID, pole type, position
    const markLinesOf = (MK, BP) => MK.map(([n, id]) => { const p = (BP || byPt).get(id) || {}; /* ((beta 7.24, RTA strategy) BP: the proposed poles plan's points) */ return `  ${n}  ${p.poleId || '(no ID)'}  ${elemOf(p) === 'Pole' ? p.poleType || 'pole' : elemOf(p)}  ${(+p.lat).toFixed(6)}, ${(+p.lon).toFixed(6)}`; });
    const besideOf = (o) => { const MK = o.out.report.marks || [], n = MK.length; return `${o.st.mode === 'num' ? 'their number only (no photos)' : o.st.mode === 'both' ? `their number beside the point and their photo near it (${o.out.report.marks.filter((x) => x[2] === 'photo+number').length} of ${n} with a photo; a photo with no free place on the plan is left out)` : `their photo (${o.nPh} of ${n}; a point without a photo shows its number)`}${o.st.mode !== 'num' && o.nPh && o.out.report.photoSize ? `; the photos ${o.out.report.photoSize} m on their long side on this plan (${mmOf(o.out.report.photoSize)} mm)${GEO ? `, each stamped at its foot with the geotag photo stamp (Export › Photos with their locations: ${S.exp.stampFields.length ? S.exp.stampFields.map((f) => STAMP_FIELD[f] || f).join(', ') : 'no field picked: no stamp'})` : PST === 'off' ? '' : `, each stamped at its foot with its lat, long${PST === 'addr' ? ` and the road pack's address (road, barangay, city; ${LOC.size ? `found for ${LOC.size} of ${withPh.length}` : 'no road pack covers them: the lat, long only'})` : ''}`}` : ''}, for ${o.st.what}: ${n} numbered ${n ? Math.min(...MK.map((m) => +m[0] || 0)) : 1} to ${n ? Math.max(...MK.map((m) => +m[0] || 0)) : n} along the route${MK.length && Math.max(...MK.map((m) => +m[0] || 0)) - Math.min(...MK.map((m) => +m[0] || 0)) + 1 > n ? ' (a tower or site has no number circle on the GEO sheets: beta 7.3)' : ''}`; };
    const setFirst = files.length ? 'UNZIP EVERYTHING INTO ONE FOLDER, then open the plan by double-clicking the DXF in that folder: the pictures (pole photos, vicinity map) are linked by file name and must stay next to the DXF. Do not drag the DXF into an open drawing (it becomes a block there and its pictures are looked for next to that other drawing).'
        + ' If the photos still show as empty frames (AutoCAD 2021 or 2022): type -IMAGE, press Enter, type R, press Enter, then press Enter again; every picture is loaded from the DXF\'s folder. Save the plan as a DWG (File > Save As) to keep them.'
      : 'Open the DXF in AutoCAD with File > Open (do not drag it into an open drawing).'; // v2.42.8 (beta 4.7: the pictures in older AutoCAD)
    const head = many ? [`${outs.length} plan drawings on your company template (AutoCAD 2018 DXF), UTM ${zone}N metres, the same plan with different numbers or photos beside the points:`,
      ...outs.map((o) => `  ${o.file}: ${besideOf(o)}.`), setFirst]
      : [`${outs[0].file} — the plan on your company template (AutoCAD 2018 DXF), UTM ${zone}N metres.`, setFirst, `Beside the points: ${besideOf(outs[0])} (the list is at the end).`];
    if (pdfFiles.length) head.push(`${pdfFiles.map((f) => f.name).join(', ')}: the sheets as a PDF (A3), drawn by G-eSAA from the DXF for printing (texts in Helvetica, pattern hatches left out; AutoCAD's own plot is the reference).`); // v2.42.9
    { const N = notesOf(m), nt = N.filter((n) => n.kind !== 'photo').length, np = N.length - nt; if (N.length) head.push(`Added on the Drawing: ${[nt ? `${nt} text${nt === 1 ? '' : 's'} (layer G-ESAA NOTES)` : '', np ? `${np} photo${np === 1 ? '' : 's'} (NOTE_….jpg next to the DXF)` : ''].filter(Boolean).join(' and ')}, not from a record.`); } // ((beta 7.12, Drawing edit) the notes)
    if (cefFiles.length) { const D = [...new Set(cefFiles.map((f) => f.name.split('/')[0]))]; head.push(`${D.join(', ')}: the CEF plan of ${D.length === 1 ? 'the tower site' : 'each tower site'} (its sheets as a PDF on A3 and as a DXF, the map DXF, the KML, its photos and its sketch), as the CEF plan's own Export makes ${D.length === 1 ? 'it' : 'them'}.`); } // beta 4.1
    if (RH) head.push(...rhReadme([K0, ...MORE], (JB || XJ.m || { rh: null }).rh || rhPairs, byPt, RH, name)); // ((beta 7.24, RTA strategy) the plans made, and where each proposed pole goes)
    head.splice(0, head.length, ...head.filter(Boolean));
    const wholeSpl = await wholeSplFile(S.project); // (beta 8.2) the whole splicing in one piece, when its splicing was started
    const readme = [...head,
      `Clamp types: ${showCT ? 'on the plan, before the clamp size (e.g. CA 8-10, 2A 10-12)' : 'left off the plan (the clamp size only); they are in the BOQ, the KMZ and the CSV'}.`,
      `Plan style: ${plSummary()}${S.exp.dxfLabels === 'tidy' ? ' · Pole labels: Tidy (Tidy sets the sizes of the texts, symbols, numbers and photos on the map; the crowded-places rule is for the other labels)' : ''}.`, // (beta 4.7, 4.8)
      `${nLoc > 1 ? `The points are in ${nLoc} places more than 1 km apart: each has its own VICINITY MAP and KEYMAP sheet, and its own GEO sheets (cells named with the place's number first: 1A-1, 2A-1). ` : ''}Vicinity map${nLoc > 1 ? 's' : ''}: ${vicSay.map((t, k) => (nLoc > 1 ? `place ${k + 1}: ${t}` : t)).join('; ')}; the project area circled. Roads and building names are drawn round the route only (the cells of the GEO sheets and 60 m round them), not over the whole vicinity area.`,
      `Title blocks: ${known ? `${[sName, sPla].filter(Boolean).join('_')} / ${sSerial || '(no serial number)'} from the online sheet's project details` : 'no project details from the online sheet: the project\'s location text is used'}; company ${logo ? 'logo COMPANY_LOGO' : 'name (no logo set)'}; title ${m.purpose === 'As-built' ? 'AS-BUILT PLAN' : 'AFI PLAN'}.`,
      ...(siteFieldsOf().length ? [`Site details (Project details): ${siteFieldsOf().map(([k2, v2]) => `${k2}: ${v2}`).join(' · ')}.`] : []),
      'Cables: red = new fiber, blue = existing; broken line = aerial, solid line = underground.',
      ...(() => { const J = pts.filter(isJn); if (!J.length) return []; const n = (el) => J.filter((p) => elemOf(p) === el).length, mm = J.reduce((t, p) => t + jnMsgM(p).m, 0); // beta 6.9
        return [`Pull-offs (${n('Pull-off')}) and cross-overs (${n('Cross-over')}), at a corner with no pole: a small red square (pull-off, block G-ESAA PULL-OFF) or circle (cross-over, block G-ESAA CROSS-OVER) where the cable turns, a thin continuous red line (layer MESSENGER) for each extended messenger to its poles (3 for a pull-off, 4 for a cross-over), and its name (PULL-OFF / CROSS-OVER) in red ${PLS.jn.name === 'bubble' ? 'in a dashed bubble above it, with a dashed tail to it, as high as the red PROPOSED CLOSURE text (or the pole labels\' lines where those are smaller)' : 'right beside it, as small as the poles\' lat / long lines (Plan style › Cables › Pull-off / cross-over name: Small text beside it)'}; EXTENDED MESSENGER along each extended messenger with no cable on it; no lat / long of it (beta 7.3). The spans to and from it are written as the others (the cable is measured round the corner). Extended messenger with no cable on it: ${mm} m (BOQ, survey quantities; not in the PMI table).`]; })(),
      `Sheets: TITLE, TOC, LEGENDS, ${(rp.vicinities || [{ sheet: 'VICINITY MAP' }]).map((v) => v.sheet).join(', ')}, ROW AREA COVERAGE, ${(rp.vicinities || [0]).map((_, k) => (k ? `KEYMAP (${k + 1})` : 'KEYMAP')).join(', ')}, ${rp.sheets.join(', ')}, PMI.`,
      ...(() => { // ((stage 29, sheets for the existing cable) Plan style › Map sheets › Sheets for the existing cable, said
        const E = exCabOf(); if (!NS && !(EXS === 'on' && (E.fib || E.xc))) return [];
        if (EXS === 'on') return ['Sheets for the existing cable (Plan style \u203a Map sheets): On. The GEO sheets cover the existing cable too (its fibers off the new route and the existing cables drawn on the plan), in this DXF and in its PDF.'];
        const r0 = rp.newScope || {}, p0 = outs[0].pout ? outs[0].pout.report : null, nIn = p0 ? p0.sheets.length : (r0.scope || []).length, nAll = rp.sheets.length;
        return [`Sheets for the existing cable (Plan style \u203a Map sheets): Off, the new fiber scope only. ${nIn < nAll ? `This DXF has every GEO sheet (${nAll}), the existing cable's too, on the grid of the new fiber's sheets (the same names); the printed plan (the PDF of the sheets, the One PDF, the Drawing) has the new fiber scope's ${nIn}: ${(r0.scope || []).join(', ')}` : `No GEO sheet is the existing cable's alone here: the printed plan has the same ${nAll} sheets`}. The existing cable (${[NS.out.length ? `${NS.out.length} point${NS.out.length === 1 ? '' : 's'} off the new route` : '', NS.xcab ? 'the existing cables drawn' : ''].filter(Boolean).join(' and ')}) is drawn and shown on the key map (in the printed plan the names of its sheets there are grey, those printed yellow). The PMI counts everything as before; each printed sheet's BOQ table counts what is on it.`];
      })(),
      `Grid: ${rp.grid.cols} × ${rp.grid.rows} cells of ${+(+rp.grid.cell).toFixed(1)} m (1:${Math.round(1100 * rp.grid.cell / 440)} on the GEO sheets${((rp.tidy || {}).grid || {}).mode === 'fixed' ? `; the split chosen in Plan style \u203a Map sheets \u203a Sheet split, 1/${rp.tidy.grid.n}` : ((rp.tidy || {}).grid || {}).mode === 'kept' ? `; split 1/${rp.tidy.grid.n}` : (rp.tidy || {}).grid ? `; Auto split, 1/${rp.tidy.grid.n}` : ''}${gridKeep ? '; kept as the plan was when its photos were placed by hand on the Drawing, so its sheets and their names stay (Back to automatic, for all the photos, works them out again)' : ''}).`, // (beta 6.0: the scale of a finer Tidy grid; which split; (beta 7.10, Plan kept) the grid kept)
      `Roads: ${roadsNote}${roadsKept ? ` (kept with this project since ${roadsKept.slice(0, 10)}: the Drawing's preview and every export of the plan use these roads)` : ''}.`, // ((beta 7.10, Plan kept) planRoadsOf)
      ...(housesNote ? [`Houses (Plan style \u203a Houses on the plan, for an FTTH plan): ${housesNote}; drawn as thin outlines on layer PLAN HOUSE under everything, on the GEO sheets only.`] : []), // ((beta 7.24, houses and reference))
      ...(RF ? (() => { const R0 = outs.map((o) => o.out.report.refs).find(Boolean) || {}; return [`Reference KMZ (${(refInfo(S.project) || {}).name || 'reference'}): ${RF.length} picked item${RF.length === 1 ? '' : 's'} for the plan, drawn with their names on layer PLAN REFERENCE: ${R0.pins || 0} pin${R0.pins === 1 ? '' : 's'}, ${R0.lines || 0} line${R0.lines === 1 ? '' : 's'}, ${R0.areas || 0} area${R0.areas === 1 ? '' : 's'}${R0.outside ? `; ${R0.outside} not on the plan's sheets (left out: the sheets are the route's)` : ''}.`]; })() : []),
      `Right of way (ROW AREA COVERAGE): ${rowNote}.`, '',
      `Left blank (not known to the app; fill them in CAD): ${rp.blanks.join(', ') || 'none'}.`,
      ...leftLines(phLeft, noteLeft, pdfMiss), // ((beta 7.57, C10, C11) before: left out with no word
      ...(() => { const N = [...new Set(outs.flatMap((o) => o.out.report.notes || []))]; return N.length ? [`Drawing checks (${N.length}): ${N.join(' · ')}.`] : []; })(), // v2.42.8: e.g. an object far from the plan
      ...(() => { const by = new Map(pts.map((p) => [p.id, p])), ids = [...LA.keys()].map((id) => (by.get(id) || {}).poleId || '?'); // v2.42.16
        const entIds = [...OWN.entries()].filter(([, v]) => v === 'entrance').map(([id]) => id), nEntP = entIds.length, nOwn = (q.MLOOP_OWN || 0) - nEntP; // v2.42.18: an entrance loop is counted, not drawn
        const nEnt = entIds.reduce((t, id) => t + (LA.fib && LA.fib.list.has(id) ? LA.fib.list.get(id).length : 1), 0); // (v2.42.24: one for each cable at an entrance, as the quantities count them)
        const nb = q.MLOOP_BOX || 0, onPoles = (q.MLOOP_COUNT || 0) - nb - nEnt, own = nOwn > 0 ? ` (${nOwn} of them with a NAP, an LCP, a hybrid closure, a dummy NAP or a riser: each has its loop)` : '';
        const box = [...(nb ? [`Handholes, manholes and service boxes: a ${BOX_LOOP_M} m loop each (${nb}), counted in the cable length (PMI, survey quantities, BOQ)${loopsDrawn() ? ', written beside each box (Plan style › 20 m loops at boxes)' : ' and not drawn: a box has its loop'}.`] : []),
          ...(nEnt ? [`Sites, ODFs and ODCs on the route: a loop at each entrance (${nEnt}${nEnt !== nEntP ? ` at ${nEntP} entrances: one for each cable there` : ''}, the cable's length), counted in the cable length (PMI, survey quantities, BOQ)${loopsDrawn() ? ', written beside each (Plan style › 20 m loops at boxes)' : ' and not drawn'}.`] : [])];
        if (svPurpose() === 'As-built') return [`Maintenance loops on poles: as recorded in the As-Built (${onPoles}${own}${q.MLOOP_UNANSWERED ? `; ${q.MLOOP_UNANSWERED} pole${q.MLOOP_UNANSWERED === 1 ? '' : 's'} on the route not answered` : ''}).`, ...box];
        return [`Maintenance loops on poles (each its own length: by default 10 m on 12C, ${mloopLen()} m on 72C): ${onPoles} on the plan${own}; ${ids.length ? `${ids.length} added by the app where the survey had none (${loopRule}): ${ids.join(', ')}` : 'none added by the app'}.`, ...box]; })(),
      // 2.45.1 / beta 6.9: the span length allowance, said (0 %: said too, no figure changed)
      // beta 7.5 / 2.45.7: the span lengths written on the plan have it too (planW), and the UG civil works unless ALLOW_CIVIL is false
      !alPO(R) ? (alAny(R.spans) ? `Cable lengths include a span length allowance (Plan style \u203a Cables: ${alTxt(R.spans)}; a span's own is set in its details on the route map): each span's extra cable for sag and wastage, in whole metres (a span's metres, or its measured length in whole metres × its %, rounded), each run, in the PMI's total, aerial and underground cable lengths and each sheet's BOQ table; the loops are added without it. Each span's length written on the plan has its allowance too, so the written span lengths add up to the PMI and the BOQ tables (each run, + the loops)${ALLOW_CIVIL ? '; the underground civil works (HDD, trenches, inner duct, conduit) count each span as written, with it' : '; the underground civil works (HDD, trenches, inner duct, conduit) count each span as measured, without it'}; the poles have none.` : 'Cable lengths: no span length allowance (Plan style \u203a Cables: 0 m), the spans as written.') : pctA ? `Cable lengths include a ${pctA} % span length allowance (Plan style \u203a Cables): each span's extra cable for sag and wastage, in whole metres (its measured length in whole metres × ${pctA} %, rounded: a 31 m span ${allowM(31, pctA)} m), each run, in the PMI's total, aerial and underground cable lengths and each sheet's BOQ table; the loops are added without it. Each span's length written on the plan has its allowance too (a 31 m span is written ${planW(31, pctA)}m), so the written span lengths add up to the PMI and the BOQ tables (each run, + the loops)${ALLOW_CIVIL ? '; the underground civil works (HDD, trenches, inner duct, conduit) count each span as written, with it' : '; the underground civil works (HDD, trenches, inner duct, conduit) count each span as measured, without it'}; the poles have none.` : 'Cable lengths: no span length allowance (Plan style \u203a Cables: 0 %), the spans as written.',
      `PMI table from the survey: total cable = ${S.exp.pmiLoops !== false ? `spans${alPO(R) ? (pctA ? ` + their ${pctA} % span length allowance` : '') : alAny(R.spans) ? ` + their span length allowance (${alTxt(R.spans)})` : ''} + maintenance loops (each its own length: on the poles, at each site, ODF and ODC entrance, and 20 m at each handhole, manhole and service box)` : `spans${alPO(R) ? (pctA ? ` + their ${pctA} % span length allowance` : '') : alAny(R.spans) ? ` + their span length allowance (${alTxt(R.spans)})` : ''} only (the maintenance loops not counted: Plan style › Plan file › Count the loops in the cable lengths (PMI))`};` + ' aerial / underground by the span cable type; existing GT poles = existing poles of type Globe or Bayantel (or owned by Globe or Bayantel: Globe\'s own, beta 6.7); RTA Converge / local coop / other (PLDT pole) = existing poles by owner (CONVERGE / an electric company, coop or power / PLDT), and an RTA row of its own for each other owner (beta 6.6: added to the PMI table and the BOQ tables)' + (pmiExtraRows.length ? `: ${pmiExtraRows.map((x) => x[0]).join(', ')}` : '') + (pmiExtraRows.some((x) => x[1] === 'PMI_GROUNDING') ? `; grounding = the grounding sets the plan draws, each pole once (${gndOwn() ? 'the poles marked Grounding and the app\'s, Plan style › Automatic grounding' : 'the poles marked Grounding and every pole with a loop'})` : '') + '; fiber termination = fibers of the new ODFs; hybrid closure = new closures (on a pole, or in a handhole, manhole or service box); the UG route (each span once, ' + (pctA && !ALLOW_CIVIL ? 'its measured length in whole metres, without the span length allowance' : pctA ? `as its length is written, with its ${pctA} % span length allowance` : 'as its length is written') /* beta 7.5 / 2.45.7: ALLOW_CIVIL */ + ') by how its first new UG cable is laid (beta 6.7: set on the cable in Route; HDD for air-blown fiber and open trench for a conventional UG cable unless set): proposed HDD = the drilled spans whole, and on a trenched span its road crossings (the road\'s width and 3 m each side, as drawn); open trench, micro trench and the shallow trench with or without concrete (rows added to the PMI table when used) = the trenched spans less their road crossings; a span set on its own (Route: tap the span) counts by its own way; maxcell inner duct = the conventional UG cable\'s route, crossings included; proposed conduit (a row for each size and runs used) = the UG route in it, in metres of route; proposed manhole / service box = the new ones.',
      ...(() => { const U = rp.ugLaid || {}, C0 = rp.ugConduit || {}, nm = { hdd: 'HDD', open: 'open trench', shc: 'shallow trench with concrete', sh: 'shallow trench without concrete', micro: 'micro trench' }; if (!Object.keys(C0).length) return []; // beta 6.7: how each UG cable is laid, and the conduit by size and runs (the PMI has no conduit rows)
        const F0 = fibers(), runs = F0.filter((f) => !f.ex && isUG(f.cab)).sort((x, y) => x.n - y.n).map((f) => { const own = f.path.slice(1).map((b, i) => [f.path[i], b]).map(([a, b]) => [a, b, ugSpanOf(a, b, F0)]).filter(([, , u]) => u && u.own && u.n === f.n); // (beta 6.7: and its spans laid otherwise)
          return `RUN ${f.n} (${CAB[f.cab].short}): ${ugTxt(ugOf(f))}${own.length ? `; span${own.length > 1 ? 's' : ''} laid otherwise: ${own.map(([a, b, u]) => `${fibName(a)}–${fibName(b)} ${ugTxt(u)}`).join(', ')}` : ''}`; });
        return [`Underground route by how it is laid: ${Object.entries(U).map(([k, v]) => `${nm[k] || k} ${(Math.round(v * 10) / 10).toFixed(1)} m`).join(', ')}${Object.keys(U).some((k) => k !== 'hdd') ? ' (a trenched cable\'s road crossings in PROPOSED HDD)' : ''}${runs.length ? ` · ${runs.join(' · ')}` : ''}. Conduit, as the CEF plan (a PROPOSED CONDUIT row for each in the PMI and the sheets' BOQ, in metres of route; the pipe is route × runs): ${Object.entries(C0).map(([k, v]) => { const [r, c] = k.split('x'); return `${r} run${+r > 1 ? 's' : ''} of ${c} mm: ${(+v).toFixed(1)} m of route (${(+v * +r).toFixed(1)} m of pipe)`; }).join('; ')}.`]; })(),
      ...(S.exp.dxfBoqGrid !== false && rp.boqGrid ? [`BOQ table on each GEO sheet (Plan style): the PMI rows for that sheet's grid only, in its right-hand box. A span counts whole on the sheet where its length is written (a span crossing a sheet edge is not split), as its length reads there (whole metres; the PMI too, beta 6.4); a loop, a pole, a new ODF's fibers and a new closure count where their point is, a loop as its length is written; so the written lengths add up to each table and the sheets to the PMI${S.exp.dxfLabels === 'tidy' ? '. Tidy: each span length is written on the GEO sheet that holds the middle of its span, never across a sheet line' : ''}${rp.boqGrid.check.every((c) => c.ok) && !rp.boqGrid.lost.length ? ' (they do: every row checked)' : ` (check: ${rp.boqGrid.check.filter((c) => !c.ok).map((c) => c.row).join(', ')})`}. The rows the PMI leaves blank stay blank.`] : []), // beta 6.0
      'Drawn with the template\'s own models: proposed pole P-POLE on P-GPOLE' + (S.exp.dxfLabels === 'tidy' ? '' : ' (PROP.POLE / height / clamp)') + ', existing electric pole on ELECTRIC POLE' + (S.exp.dxfLabels === 'tidy' ? '' : ' (material / pole tag or NPT)') + ', telco pole on GT-POLE' + (S.exp.dxfLabels === 'tidy' ? '' : ' (material / ID)') + '; new arms and guys on their PROPOSED … layers; loops, closures, NAPs, site and ODF.',
      `Poles are drawn beside the road on the side of their pin (${rp.counts.polesMoved || 0} moved by the drawing; a pin placed by hand more than 6 m from the road edge stays where it is: ${rp.counts.polesKept || 0}; the coordinates written beside each pole are its GPS position). The cable runs on the road side of the poles, through the end of an arm when the pole has one. Guys point against the pull of the cable (a head guy in line with it; a side guy never into the road; a pole-to-pole guy to its chosen pole, with a head guy there: ${rp.counts.poleToPole || 0}).`,
      `On the cable (the cable meets their two sides, the ID below): NAPs of every kind (1x8, 1x16, dummy, changed to 1:16, double; a NAP pin is drawn on its pole), LCPs (1:4 and double, a kind of NAP on its pole), the ODC (G-eSAA's cabinet symbol, layers G-ESAA PROPOSED / EXISTING ODC: the template has no ODC model), handholes, manholes and service boxes: ${rp.counts.inlineBlocks || 0}. Loops on the cable beside their pole; closures on the cable. ${gndOwn() ? `Grounding (Plan style › Automatic grounding: ${gndRule()}; and every pole marked for it): ${rp.counts.grounding || 0}${rp.counts.groundingAuto ? `, ${rp.counts.groundingAuto} added by the app` : ''}` : `Grounding at every pole with a loop or marked for it: ${rp.counts.grounding || 0}`}. Risers where the cable goes from aerial to underground (or marked): ${rp.counts.risers || 0}. Directional boring (HDD) where an underground cable crosses a road: ${rp.counts.hdd || 0}. A new tower is red; an OLT site is drawn with the OLT model (${rp.counts.olt || 0}).`,
      ...(() => { const A = routeAdvice(R); return A.length ? [`Route check (${A.length}): ${A.map((a) => a.text).join(' · ')}.`] : []; })(),
      ...(() => { const L = cloNotes(); return svPurpose() === 'As-plan' && !isAcc() ? [`Automatic closures (Plan style › Automatic closures${isOdn() ? ' on ODN' : ''}: ${(isOdn() ? odnSet().aclo : plStyle().aclo.auto) ? 'On' : 'Off, recommended only'}): ${L.length ? L.map((x) => x.t).join(' ') : 'nothing added by the app, nothing needed.'}`] : []; })(), // ((beta 7.59))
      PS.cab.route === 'straight' ? 'Cables between points (Plan style › Cables): straight from point to point.' : (() => { const g = (k) => outs.reduce((t, o) => { const c = (o.out.report.cableRoute || {})[k]; return c ? { n: t.n + c.spans, f: t.f + c.following, s: t.s + c.straightM, d: t.d + c.drawnM } : t; }, { n: 0, f: 0, s: 0, d: 0 }), A = g('aerial'), U = g('ug'), say = (x, w) => (x.n ? `${w}: ${x.f} of ${x.n} span${x.n > 1 ? 's' : ''} follow a curve${x.f ? `, their lines ${(x.d - x.s).toFixed(1)} m longer in all than straight (${x.s ? (100 * (x.d - x.s) / x.s).toFixed(1) : 0} %)` : ''}` : ''); // beta 6.1
        if (!outs.some((o) => (o.out.report.cableRoute || {}).roads)) return 'Cables between points (Plan style › Cables): follow the road; this plan has no road lines (no OpenStreetMap roads or road pack for its area), so they are drawn straight from point to point.';
        return `Cables between points (Plan style › Cables): follow the road. Between two points along the same road (handholes, manholes, service boxes, risers and poles underground; poles aerial) the cable's line follows the road's centre line and its curves, at the cable's own side of the road; a span across a road, round a corner onto another road, along a straight road or away from any road is drawn straight. The span lengths written on the plan and the BOQ stay the surveyed ones${pctA ? ` (straight, pole to pole), with their ${pctA} % span length allowance` : ''}${[say(A, 'aerial'), say(U, 'underground')].filter(Boolean).length ? ` (${[say(A, 'aerial'), say(U, 'underground')].filter(Boolean).join('; ')})` : ''}. The app's Drawing screen still draws them straight (it has no road lines; the roads come in when the plan is exported).`; })(),
      `Road widths by OpenStreetMap class (or its width / lanes): primary 12 m, secondary 9, tertiary 7.5, residential 6, service 4, track 3.5; paths as a grey centre line. Building and place names: ${rp.counts.pois || 0} of the ${rp.counts.poisGiven || 0} named in OpenStreetMap round the route (its area and 250 m round it; not written: ${rp.counts.poisOutside || 0} outside the GEO sheets, ${rp.counts.poisNoRoom || 0} with no free room beside them, ${rp.counts.poisDuplicate || 0} repeated names)${rp.counts.landmarkIcons ? `, ${rp.counts.landmarkIcons} with their icon (blocks GESAA_LM_…, layer G-ESAA LANDMARK; icons of the OpenStreetMap street map and Mapbox Maki, public domain)` : ''}.`,
      S.exp.dxfLabels === 'tidy' ? (() => { const sz = (outs.find((o) => o.out.report.tidy && o.out.report.tidy.sizes) || { out: { report: { tidy: {} } } }).out.report.tidy.sizes, grs = outs.map((o) => (o.out.report.tidy || {}).grid).filter((g) => g && g.n), gN = grs.length ? grs[0].n : 1; // beta 4.7, 4.8: the whole map tidy
        return 'Pole labels: Tidy. The map is laid out so that nothing sits on anything else. The NAP, loop and closure symbols are drawn at most 0.7 of the width of the street they are on, the numbers\' circles at most as wide as the street. Each pole has one block, level, or along its street where the street runs within 20° of level or of upright (reading the right way up, as the street names; beta 7.3): its number in its circle (when it is numbered), ' + ({ auto: 'its type over its tag (CC over 123456, as the Standard labels; NPT when it has no tag), on one line (CC-123456) only where the stacked block finds no room', stack: 'its type over its tag (CC over 123456, as the Standard labels; NPT when it has no tag)', line: 'its type and tag on one line (CC-123456; NPT when it has no tag)' }[PS.pole.idForm] || 'its type over its tag') + (() => { const F = outs.map((o) => (o.out.report.tidy || {}).idForm).filter(Boolean), n = F.reduce((t, f) => t + (f.oneLineForRoom || 0), 0), all = F.reduce((t, f) => t + (f.stacked || 0) + (f.oneLine || 0), 0); return PS.pole.idForm === 'auto' && all ? ` (here ${n ? `${n} of ${all} on one line for room: ${F.flatMap((f) => f.which || []).slice(0, 12).join(', ')}${n > 12 ? '\u2026' : ''}` : `all ${all} stacked`})` : ''; })() + ', then, in smaller text, its clamps and 12C hardware, its owner and its latitude and longitude; its photo (' + `${phTidyMm(PS.photo.size)} mm on its long side as printed, Plan style \u203a Photos on the plan` + ') stands upright (square to the sheet) on the side away from the road, near its pole, wherever the block, which keeps the place nearest its pole, leaves room (a quarter smaller, or on its own near the pole, where it has none: listed under Drawing checks): beside the block where the block is by the pole; by the pole itself where the block sits further out with its line (where there is no room near the pole, beside the block, listed under Drawing checks). The block sits beside its pole just past the edge of the road, lined up along the street, or further out with a thin grey line to it, nearer its own pole than any other where it can be; over a road only where no other place is free (listed under Drawing checks). The IDs of the NAPs and closures and the loop lengths are straight labels beside their symbol; span lengths and cable labels run along their cable, inside the street where there is room'
          + (sz && sz.mm ? `. Every text of the route prints at one of two sizes on the A3 PDF: ${sz.mm[0]} mm (the first line, IDs, loop lengths, numbers) and ${sz.mm[1]} mm (the other lines, span lengths, cable labels); ${(sz.l1 / gN).toFixed(2)} m and ${(sz.sm / gN).toFixed(2)} m high in the drawing` : '')
          + (grs.length ? `. The grid of the GEO sheets is the same for the whole plan, its cells ${grs.map((g) => `${g.cell} m`).join(', ')} across${gN > 1 ? ` (1/${gN} of the template's), every GEO sheet at ${gN} times the template's scale` : ' (the template\'s)'}${grs[0].mode === 'fixed' ? `: the split chosen in Plan style \u203a Map sheets (1/${gN}), kept even where a label had no free place` : `: Auto (Plan style \u203a Map sheets), the largest grid, 1/1 to 1/4 of the template's cell, at which every label found a free place at these sizes and no GEO sheet has more than two pole blocks over a road or two photos away from their pole${(S.plStyle && S.plStyle.grid && S.plStyle.grid.leaders === 'allow') ? '' : ', and no pole\'s block needs a thin line to its pole (Leader lines: only when there is no other way)'} (those cover nothing else and are listed under Drawing checks; the next finer grid was tried only beyond that: ${grs[0].tried ? grs[0].tried.map((t) => `${t.cell} m, ${t.sheets} sheets: ${t.bad} without a place, ${t.over} over a road (at most ${t.overMax || 0} on a sheet)`).join('; ') : ''})`}; the sheets named by row letter and column number (A-1, B-2 \u2026) as the key map shows them, each sheet's name in its corner under the details, which stay readable over it` : '')
          + (rp.landmarks && (rp.landmarks.placed || rp.landmarks.namesLeftOut) ? `. Landmark names make room for the pole details: 1.6 mm high on the A3 sheet, a little further or smaller (to 1.3 mm) where the room is short${rp.landmarks.shrunk ? ` (${rp.landmarks.shrunk} drawn smaller, the smallest ${rp.landmarks.smallestMm} mm)` : ''}; a name with no room even then is wrapped onto two or three lines, else shortened with the usual abbreviations (ELEMENTARY SCHOOL → ES, NATIONAL HIGH SCHOOL → NHS, HIGH SCHOOL → HS, ELEMENTARY → ELEM., SCHOOL → SCH., BARANGAY → BRGY., STREET → ST., HOSPITAL → HOSP., CENTER → CTR. and the like; whole words only), else both${[[rp.landmarks.wrapped, 'wrapped'], [rp.landmarks.abbreviated, 'abbreviated'], [rp.landmarks.abbreviatedAndWrapped, 'abbreviated and wrapped']].some(([v]) => v) ? ` (${[[rp.landmarks.wrapped, 'wrapped'], [rp.landmarks.abbreviated, 'abbreviated'], [rp.landmarks.abbreviatedAndWrapped, 'abbreviated and wrapped']].filter(([v]) => v).map(([v, t]) => `${v} ${t}`).join(', ')})` : ''}${rp.landmarks.namesLeftOut ? `; ${rp.landmarks.namesLeftOut} left out (no room even so; their icons kept where they fit)` : ''}` : '') // beta 6.0 (beta 6.1: wrapped, abbreviated)
          + (outs.some((o) => (o.out.report.notes || []).some((n) => /^(Tidy labels|Tidy photos|Photos with no free place)/.test(n))) ? '. Where no free place was found, the label or photo is listed under Drawing checks above' : '') + '.'; })()
        : 'Labels are placed where they do not overlap, as far as the room allows: check crowded spots in AutoCAD. Each pole\'s label points straight out from the cable, and its photo or number sits beside the pole on the side toward the homing, the same at every pole where there is room (elsewhere a little further, turned, or on the other side).', '',
      ...(PS.num.rta.on ? [`Pole numbers coloured by RTA/JPA category (Plan style › Pole number colours), number and circle in one colour: ${[...rtaC.slice(0, 1), RTA_PROP, RTA_GT, ...rtaC.slice(1)].filter((x, i, A) => rtaN.has(x) && A.indexOf(x) === i).map((x) => `${x.text} ${colName(x.color)} (${rtaN.get(x)})${x.auto ? ', added for its owner' : ''}`).join(', ')}; other poles and points ${colName(PS.num.color)} (${Math.max(0, rows.filter((r) => r.el === 'Pole').length - [...rtaN.values()].reduce((t, v) => t + v, 0))} poles). A proposed or new pole is red, a Globe or Bayantel pole blue when existing (Globe's own, no RTA), the others by their pole owner as the PMI's RTA rows${pmiExtraRows.length ? ` (rows added to the PMI and the BOQ tables: ${pmiExtraRows.map(([lb]) => lb).join(', ')})` : ''}. RTA/JPA LEGEND: ${{ off: 'off (Plan style › Pole numbers › Owner colour key)', boq: 'under the BOQ table on each GEO sheet', sheet: 'on the LEGENDS sheet' }[PS.num.rta.legend]}.`] : []), // beta 6.5 (6.6: Globe, automatic owners, the legend's place)
      `Loops at handholes, manholes, service boxes and ODF, site and ODC entrances (Plan style \u203a 20 m loops at boxes): counted in the PMI and the BOQ tables; ${loopsDrawn() ? `written on the plan beside each (${boxLoopN} points), so the written numbers add up to the tables` : 'not written on the plan (as before): the tables count them all the same'}.`, // beta 6.6
      ...(() => { const R0 = outs.map((o2) => o2.out.report), cnt = (k) => R0.reduce((t, r) => t + ((r.counts || {})[k] || 0), 0), cl = R0.reduce((t, r) => t + ((r.closureLabels || {}).labelled || 0), 0), gb = rows.filter((r) => r.gtbt).length, Z = PS.photo.size; // beta 6.7
        return [`Photos on the plan (Plan style \u203a Photos on the plan): every one printed ${phTidyMm(Z)} mm on its long side (${phName(Z)}) where there is room, else further out with a thin line to its pole; only where there is no place at all is that photo drawn smaller (listed with its size), never left out. The pole comes first, then its details, then its photo.`,
          ...(gb ? [`Existing Globe and Bayantel poles (${gb}): a circle filled blue, to tell them from the other telco poles.`] : []),
          ...(cnt('existingArms') ? [`Existing extension arms and 10-pin alley arms on the poles (${cnt('existingArms')}): the template's model of that arm, as a new one, in blue, with its name.`] : []),
          ...(cl ? [`Proposed closures (${cl}): PROPOSED CLOSURE (on a 12C cable: PROPOSED DUMMY NAP) and its ID in red, with a red arrow to its sign.`] : []),
          `Landmarks (Plan style \u203a Landmarks): icons ${PS.crowd.icons ? 'on' : 'off'}, names ${{ room: 'where there is room', always: 'always', hide: 'hidden' }[PS.crowd.marks]}.`]; })(),
      ...outs.flatMap((o) => { const MK = o.out.report.marks || []; return MK.length ? [`Numbers on the plan${many ? ` in ${o.file}` : ''} (${MK.length}${o.st.no.size ? `: ${o.st.what}` : ''}): number, ID, type, latitude, longitude`, ...markLinesOf(MK, o.plan && XJ[o.plan] ? XJ[o.plan].byPt : null), ''] : []; }), ...(wholeSpl ? [`${wholeSpl.name}: the whole splicing in one piece, not cut in sheets: page 1 the single line diagram, page 2 the detailed splicing, from the ODF to the last box. To read and zoom in on a screen, on a phone too, without the app; it is not made to be printed.`, ''] : []), exporterText()].join('\r\n');
    busy(false);
    { const RR = dxfRows(), rowOf = (o) => RR[(+String(o.st.id).replace(/\D/g, '') || 1) - 1]; // v2.42.28: the ZIP in plain words
      resultInside = [...outs.map((o) => { const r = rowOf(o); return ['DXF', `${o.dir || ''}${o.file}`, `${o.plan ? `${RH_NAME[o.plan]}. ` : ''}${many && r && PLANS.find((x) => x.k === (o.plan || '')).many ? `${mxRowName(r)}, ${MX_LONG[r.mode]}. ` : ''}${S.exp.dxfLabels === 'tidy' ? 'Pole labels: Tidy. ' : ''}Open it in AutoCAD`]; }), ...pdfFiles.map((f) => ['PDF', f.name, f.both ? 'Both plans\u2019 sheets on A3, the RTA plan first, to print' : f.plan ? `${f.label}: its sheets on A3, to print` : 'The sheets on A3, to print']), /* ((beta 7.24, RTA strategy) each plan's) */ ...(cefFiles.length ? [['CEF', `${new Set(cefFiles.map((f) => f.name.split('/')[0])).size} CEF plan folder${new Set(cefFiles.map((f) => f.name.split('/')[0])).size === 1 ? '' : 's'}`, 'The CEF plan of each tower site: its PDF, DXF, KML and photos']] : []),
        ...(files.length ? [['JPG', `${files.length + ADD.length} picture${files.length + ADD.length === 1 ? '' : 's'}`, 'Photos, vicinity map, logo: keep them next to the drawings, or AutoCAD shows empty boxes (AutoCAD 2021: see README)']] : []), ['TXT', 'README.txt', 'What the plan holds, with the pole numbers of each drawing'], ...(wholeSpl ? [['PDF', wholeSpl.name, 'The whole splicing in one piece: the single line and the detailed, to zoom in on a screen without the app']] : []), /* (beta 8.2) */
        ...(leftSay(phLeft, noteLeft, pdfMiss) ? [['OUT', `Left out: ${leftSay(phLeft, noteLeft, pdfMiss)}`, 'Not on the plan: their names are in the README']] : [])]; } // ((beta 7.57, C10, C11))
    offerResult(new Blob(C.makeZipParts([...outs.map((o) => ({ name: `${o.dir || ''}${o.file}`, data: o.out.text })), ...(RH ? files.map((f) => ({ ...f, name: `${RHD[K0]}${f.name}` })).concat(...MORE.map((k) => RHF[k].add.map((f) => ({ ...f, name: `${RHD[k]}${f.name}` })))) : files), ...pdfFiles, ...cefFiles, ...(wholeSpl ? [wholeSpl] : []), { name: 'README.txt', data: readme }]), { type: 'application/zip' }), /* ((beta 7.24, RTA strategy) both plans: each in its folder, or side by side) */ `${name}${!/_TEST$/.test(name) && cefFiles.length ? tplTestTag('cef') : ''}_DXF.zip`); notePlan(); // beta 6.7 (UX step 3) ((stage 11, templates) its CEF plans on the testing CEF template: _TEST too)
    { const A = routeAdvice(R), o0 = outs[0], MK0 = o0.out.report.marks || [];
      toast(`Plan: ${many ? `${outs.length} drawings · ` : ''}${rp.sheets.length} GEO sheet${rp.sheets.length === 1 ? '' : 's'}${!many && o0.st.no.size ? ` · numbered: ${o0.st.what} (${MK0.length})` : ''} · ${roadsNote}${A.length ? ` · ${A.length} route check${A.length === 1 ? '' : 's'} in the README` : ''}${noPack.length ? ` · no road pack for ${noPack.map(({ region }) => region || 'a place').join(', ')}: its ROW table is blank (see the README)` : ''}${leftSay(phLeft, noteLeft, pdfMiss) ? ` · left out: ${leftSay(phLeft, noteLeft, pdfMiss)} (see the README)` : ''}`, noPack.length || leftSay(phLeft, noteLeft, pdfMiss) ? 9000 : 5000); }
  }
