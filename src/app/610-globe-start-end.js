  /* ================= beta 7.51: Globe, the table-top plan on a computer (modules/globe/globe.js, globecore.js) =================
     The owner (7 Dec): "a new button on the app with a icon image of globe/earth … to create a table top high level plan in kmz format that will then
     pass on to the contract for survey". Here: what the Globe needs of the app. Its Find lists the site pins and record IDs of the open project and
     the site pins (Site, ODC) of the other projects; its paths follow the roads of the road packs on this computer (no internet). The log gets
     counts and kinds only. If its files did not load, the app starts as before, without it. */
  try {
    if (window.GeGlobe && window.GeGlobe.init) {
      const siteEl = (el) => el === 'Site' || el === 'ODC', okNum = (v) => v != null && v !== '' && Number.isFinite(+v);
      window.GeGlobe.init({
        map, L, desk: deskOn, toast, ask, typingIn, persist, saveBlob,
        idle: () => !stack.length && $('askBox').hidden && !boxOpen() && $('busy').hidden,
        pane: ppState, openPane: (k) => { if (k) { paneSet(k, true); return; } const st = ppState(); if (!st.open) { st.open = true; persist(); deskLayout(); ppRows(); } }, layLow: () => document.body.classList.contains('pane-laylow'),
        viewChanged: () => { workApply(); paneApply(); /* ((beta 7.77) the Capture view has the Projects pane alone: its side button too) */ if (deskOn() && ppState().open) ppRows(); }, showWork: workBack, // (beta 7.53) the tick of the project you work on counts in the Globe view only
        project: () => S.project || '',
        sites: () => {
          const out = [];
          for (const r of points) {
            if (!okNum(r.lat) || !okNum(r.lon)) continue; const mine = r.project === S.project, el = elemOf(r); if (!mine && !siteEl(el)) continue;
            const keys = [...new Set([mine ? recName(r) : '', r.poleId, r.tag, r.siteName].map((x) => String(x == null ? '' : x).trim()).filter(Boolean))]; if (!keys.length) continue;
            out.push({ kind: mine ? (siteEl(el) ? 'site' : 'rec') : 'osite', keys, name: keys[0], sub: mine ? `${el} · this project` : `${el} · in ${r.project}`, ll: [+r.lat, +r.lon], id: r.id, proj: r.project });
          }
          return out;
        },
        openRec: (id) => { if (points.some((p) => p.id === id)) openEditorFor(id); },
        switchTo: (name) => openTask(name, { keepView: true }),
        roads: async (bb) => roadsFromRoadPacks(bb, bb, true), // (the road packs on this computer only: null where none covers the place)
        streetView: (lat, lon) => openExternal(streetViewUrl(lat, lon)),
        addPinAt: (lat, lon) => pinAddAt({ lat: +lat, lng: +lon }),
        log: (k, o) => LOG.info(k, o),
      });
      window.__polecam.globe = window.GeGlobe._t; // (for the tests)
    }
  } catch (e) { try { LOG.warn('globe.init', { m: String((e && e.message) || e).slice(0, 120) }); } catch (x) { /* the app starts without the Globe */ } }
  window.__gesaaUp = true; // ((2.45.45, offline) G-eSAA started: index.html's start check (GESAA_START) reads it; keep this the last line)
