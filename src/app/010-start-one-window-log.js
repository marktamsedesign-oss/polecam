  /* ((2.45.45, offline) A whole newer version waiting on the phone (sw.js): taken first thing, before anything is shown or can stop, also
     under a page kept by a version before 2.45.45 (which kept each file as it came: a page and code of two versions). Once a minute at most; not when it was opened with a link or a shared file (kept for the next start). */
  /* (beta 7.68) what this is: 'phone', 'tablet' or 'computer' (index.html, GESAA_DEV): the word the app's texts say. */
  const DEV = (window.GESAA_DEV || {}).kind || 'phone', DEVC = DEV[0].toUpperCase() + DEV.slice(1), DEVO = DEV === 'phone' ? 'phone' : 'device'; // (DEVO: "another phone")
  try { const sw = navigator.serviceWorker; if (sw && sw.controller && sw.getRegistration && !location.hash && !location.search && Date.now() - (+sessionStorage.getItem('gesaa.swUse') || 0) > 60000) sw.getRegistration().then((r) => { if (!r || !r.waiting || !r.active) return; sessionStorage.setItem('gesaa.swUse', String(Date.now())); let done = false; const go = () => { if (!done) { done = true; location.reload(); } }; sw.addEventListener('controllerchange', go); r.waiting.postMessage({ type: 'gesaa-activate' }); setTimeout(go, 5000); }).catch(() => {}); } catch (e) { /* none */ }
  /* A join link (…/polecam/#join=…) carries the signed company list: read it before anything else, then clear the address. */
  /* (beta 7.85, settings 1.1) From here on this page runs the app's own script files and no other code: nothing a project, a KMZ or the sheet brings in can run, whatever it holds. (Put in by the app and not by the page: the page's own few lines, and
     the ones the Android app is built with, have run by now; the hashes are of the page's last one, GESAA_START.check, and of the two font files, which dxfpdf.js runs in place where it is loaded without them. modules/splice, modules/odn and modules/cef have it in their own pages. tests/regression/page-runs-only-its-own-scripts.test.cjs works the
     hashes out again.) */
  const PAGE_SCRIPTS = "script-src 'self' 'sha256-j5tWLn8c9Mo7qxAAWQWu7apU0yrDQs5bJM7CuUi5CtM=' 'sha256-6I1eoqASnjI8mGm4q+hwOkdXYJ92Y+SGzwFxSyya6Os=' 'sha256-sdRV57WngVcFhlf+DPWlXb6ECNrohwZppI6cpvarBG8=' 'wasm-unsafe-eval'; object-src 'none'; base-uri 'self'";
  try { const m = document.createElement('meta'); m.httpEquiv = 'Content-Security-Policy'; m.content = PAGE_SCRIPTS; document.head.appendChild(m); } catch (e) { /* a very old browser: as before */ }
  const URL0 = location.href; // (beta 7.83, gap N3) as it was opened: a window that takes over loads again with it
  const H0 = location.hash, pendingJoin = (/[#&]join=([^&#]+)/.exec(H0) || [])[1] || null, pendingKey = (/[#&](ck=[A-Za-z0-9-]+|ci=[A-Za-z0-9_-]+)/.exec(H0) || [])[1] || null; // v2.24: ci= (the key masked) or the old ck=
  const pendingJq = (/[#&]jq=([A-Za-z0-9_-]+)/.exec(H0) || [])[1] || null; // v2.15 short join code: the list comes from the online sheet
  const pendingMv = (/[#&]mv=([A-Za-z0-9_-]+)/.exec(H0) || [])[1] || null; // v2.15 the user moving to this phone
  const pendingCo = (/[#&]co=([^&#]+)/.exec(H0) || [])[1] || null; // v2.28 the company the invite is for (lists without company keys)
  // v2.42: an invite's companies (cos=A|B or * for any vendor) and its code (iv=): v2.41 dropped them when the link opened the app
  const pendingCos = (/[#&]cos=([^&#]+)/.exec(H0) || [])[1] || null, pendingIv = (/[#&]iv=([A-Za-z0-9]{8,24})(?=[&#]|$)/.exec(H0) || [])[1] || null;
  const pendingKe = (/[#&]ke=([A-Za-z0-9_-]{20,4000})(?=[&#]|$)/.exec(H0) || [])[1] || null; // v2.42.5: an admin-staff invite's encrypted admin key
  // v2.42.6: the short links: j= (join), i= (an invite the online sheet keeps), m= (a move the sheet keeps): sheet.code.list key
  const pendingShort = (/[#&]([jim]=[A-Za-z0-9_-]{20,120}\.[A-Za-z0-9_-]{0,64}\.[A-Za-z0-9_-]{12,24})(?=[&#]|$)/.exec(H0) || [])[1] || null;
  const pendingTail = () => `${pendingCo ? `&co=${pendingCo}` : ''}${pendingCos ? `&cos=${pendingCos}` : ''}${pendingIv ? `&iv=${pendingIv}` : ''}${pendingKe ? `&ke=${pendingKe}` : ''}`;
  if (pendingJoin || pendingKey || pendingJq || pendingMv || pendingShort || pendingCo || pendingCos || pendingIv || pendingKe) history.replaceState(null, '', location.pathname + location.search);
  /* Camera button position for one-hand use: centre by default, right or left in Settings → Camera. */
  const handOf = () => (['left', 'center', 'right'].includes(S && S.hand) ? S.hand : 'center');
  function applyHand() { const h = handOf(); ['left', 'center', 'right'].forEach((x) => document.body.classList.toggle(`hand-${x}`, x === h)); }
  /* v2.43: the beta website lives at …/polecam/beta/ on the same address as G-eSAA's, so it keeps its own storage
     (settings, projects, log, offline copy) under other names and never touches your users' projects in that browser.
     The APKs are separate apps and keep the usual names. */
  /* (beta 7.85, settings 1.3) TEST: G-eSAA Beta with data of its own ("Test with separate data", Settings › G-eSAA Beta and the first screen): every store gets "-test" at its end, so that the projects, the user, the company list and what waits to
     be sent are apart from the beta's own, both ways, and org.json (the app tied to the owner's organisation) is not used. TEST_ON: the choice, kept on this device by a tap there (testSwitch), never by a link; nothing in G-eSAA itself (BETA_APP false). */
  const STORE0 = /\/beta\//.test(location.pathname) ? 'polecam-beta' : 'polecam', BETA_APP = window.GESAA_CHANNEL === 'beta' || STORE0 === 'polecam-beta' || /\.pages\.dev$/i.test(location.hostname || ''), TEST_KEY = `${STORE0}.test`;
  const TEST = BETA_APP && (() => { try { return localStorage.getItem(TEST_KEY) === '1'; } catch (e) { return false; } })(), STORE = TEST ? `${STORE0}-test` : STORE0; if (TEST) window.GESAA_TEST = true;
  /* ================= (beta 7.83, the owner's gap N3) only one window writes =================
     The settings text holds the details of every project, and each window wrote all of it from what it had read when it opened: the last window to save anything put the others' work back. Now one
     window of a browser is at work (a mark in localStorage: KEY). One that opens while another is at work asks it (BroadcastChannel; 0.3 s at most, and nothing is written until then: persist
     only remembers that something is to be kept), is covered ("G-eSAA is open in another window") and writes nothing. Use here: the other one finishes what it was saving, is covered itself, and this
     one loads again, so that it reads the newest data. A window whose mark is gone finds out at its next write and is covered too (a browser with no BroadcastChannel: the newest window works). The
     beta website and G-eSAA have their own names (STORE): both may be open. on: what the app gives (persist, cover, finish, unsaved), once it is loaded. */
  const WIN = (() => {
    const KEY = `${STORE}.win`, TAKE = `${STORE}.winTake`, id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, on = {}, t0 = Date.now(); let st = 'mine', want = false, ch = null, busyN = 0, mark = false, res = null, acks = null;
    const tok = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } }, claim = () => { try { localStorage.setItem(KEY, id); mark = true; } catch (e) { mark = false; } }, post = (m) => { if (ch) try { ch.postMessage({ ...m, id }); } catch (e) { /* closed */ } };
    const ready = new Promise((r) => { res = r; }), decide = (to, unsaved) => { if (st !== 'ask') return; st = to; if (to === 'mine') { claim(); if (want && on.persist) { want = false; on.persist(); } } else if (on.cover) on.cover('open', unsaved); res(to === 'mine'); };
    const stop = () => { if (st !== 'mine') return; st = 'off'; if (on.cover) on.cover('taken'); };
    let take = false; try { take = sessionStorage.getItem(TAKE) === '1'; sessionStorage.removeItem(TAKE); } catch (e) { /* none */ }
    try { if (window.BroadcastChannel) ch = new BroadcastChannel(KEY); } catch (e) { ch = null; }
    if (ch) ch.onmessage = (e) => {
      const m = e.data || {}; if (!m.t || m.id === id) return;
      if (m.t === 'hello') { if (st === 'mine') post({ t: 'here', to: m.id, unsaved: !!(on.unsaved && on.unsaved()) }); else if (st === 'ask' && m.id > id) post({ t: 'here', to: m.id, unsaved: false }); } // (two that open at once: the first of them)
      else if (m.t === 'here' && m.to === id) { if (st === 'ask') decide('off', m.unsaved); else if (st === 'off' && on.line) on.line(m.unsaved); }
      else if (m.t === 'take' && st === 'mine') { post({ t: 'wait', to: m.id }); Promise.resolve(on.finish ? on.finish() : null).catch(() => {}).then(() => { stop(); post({ t: 'gone', to: m.id }); }); }
      else if ((m.t === 'wait' || m.t === 'gone') && m.to === id && acks) acks(m.t); };
    if (ch && !take && tok()) { st = 'ask'; post({ t: 'hello' }); } else { claim(); res(true); }
    window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue && e.newValue !== id) stop(); });
    window.addEventListener('pagehide', () => { if (st === 'mine' && tok() === id) try { localStorage.removeItem(KEY); } catch (e) { /* none */ } });
    window.addEventListener('pageshow', (e) => { if (!e.persisted || st !== 'mine') return; const t = tok(); if (t && t !== id) stop(); else claim(); }); // (come back to as it was left)
    return {
      on, state: () => st, later: () => { want = true; },
      /** Whether this window may write (it finds out here that another one took over). */
      can: () => { if (st === 'off') return false; if (st === 'mine' && mark) { const t = tok(); if (t && t !== id) { stop(); return false; } } return true; },
      /** At the start, and before a write that comes early: true: this window works. */
      ask: () => { if (st === 'ask' && !acks) { acks = () => {}; setTimeout(() => setTimeout(() => decide('mine'), 40), Math.max(60, 260 - (Date.now() - t0))); } return st === 'ask' ? ready : Promise.resolve(st === 'mine'); },
      busy: (d) => { busyN += d; }, writing: () => busyN > 0, hello: () => post({ t: 'hello' }),
      /** Use here: the other window told to stop (0.8 s for it to answer, 12 s to finish), then this one loaded again as it was opened. */
      take: async (url) => { if (ch) await new Promise((go) => { let T = setTimeout(go, 800); acks = (t) => { clearTimeout(T); if (t === 'gone') go(); else T = setTimeout(go, 12000); }; post({ t: 'take' }); }); try { sessionStorage.setItem(TAKE, '1'); } catch (e) { /* asked again */ } try { history.replaceState(null, '', url || URL0); } catch (e) { /* as it is */ } location.reload(); },
    };
  })();
  /* ---- (beta 7.85, the owner, 29 Dec 2026, with a picture of "G-eSAA is open in another window": "Opening a kmz by default to G-eSAA app should trigger import kmz under map layers everytime. remove this notice and let the app open
     a kmz via import automatically") A file the computer opens with the installed app. The window that is there gets it (manifest: launch_handler); where the browser opens a second one all the same, that one goes on at once, with no
     notice: the file is put by, the other window finishes what it was saving, and this one loads again with the file (?shared=1, sharedFromCache). ---- */
  const OPENED = { f: null, go: null, off: false, pend: 'launchQueue' in window };
  function openedWith(f) { try { f.gesaaOpened = true; } catch (e) { /* (a file is a plain object here) */ } if (OPENED.off || WIN.state() === 'off') openedHere(f); else if (OPENED.go) OPENED.go(f); else OPENED.f = f; }
  /** This window is not the one at work: it becomes it, and opens the file. */
  async function openedHere(f) { OPENED.off = true; try { const c = await caches.open(`${STORE0}-share`); await c.put('shared-file', new Response(f, { headers: { 'x-name': encodeURIComponent(String(f.name || 'shared.kmz').slice(0, 160)), 'content-type': f.type || 'application/octet-stream' } })); } catch (e) { return; } WIN.take(`${location.pathname}?shared=1`); }
  if (window.launchQueue && typeof window.launchQueue.setConsumer === 'function') window.launchQueue.setConsumer(async (p) => { if (p && p.files && p.files.length) { try { openedWith(await p.files[0].getFile()); } catch (e) { /* not readable */ } } });
  const winShut = () => new Error('G-eSAA is open in another window: nothing is saved from this one');
  /* ================= app log =================
     A small ring buffer kept in localStorage (written synchronously, so it survives a crash of the app's web view).
     Records errors, what the user saw (toasts), and the timing of every step of taking, saving and exporting photos.
     No photos, names, phone numbers or coordinates are logged. Settings → About → App log shows and shares it. */
  let logScrub = null; // (beta 7.60, satellite close-ups) takes the TomTom key out of every log entry (set with the key, below)
  const LOG = (() => {
    const KEY = `${STORE}.log`, FLIGHT = `${STORE}.inflight`, MAX = 500;
    let buf = [];
    try { buf = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(buf)) buf = []; } catch (e) { buf = []; }
    let dirty = false, timer = 0;
    function flush() {
      clearTimeout(timer); timer = 0; if (!dirty) return; dirty = false;
      if (buf.length > MAX) buf = buf.slice(-MAX);
      try { localStorage.setItem(KEY, JSON.stringify(buf)); } catch (e) { buf = buf.slice(-150); try { localStorage.setItem(KEY, JSON.stringify(buf)); } catch (e2) { /* storage full */ } }
    }
    const clip = (v) => { try { const j = JSON.stringify(v); return j && j.length > 1200 ? JSON.parse(JSON.stringify(j.slice(0, 1200))) : v; } catch (e) { return String(v).slice(0, 300); } };
    function add(l, e, d, now) {
      const x = { t: Date.now(), l, e }; if (d !== undefined) x.d = clip(d);
      if (logScrub) try { x.e = logScrub(x.e); if (x.d !== undefined) x.d = logScrub(x.d); } catch (err) { /* kept as it was */ }
      buf.push(x); dirty = true;
      if (now || l === 'e' || l === 'w') flush(); else if (!timer) timer = setTimeout(flush, 1500);
    }
    /** A step that might not finish (the app could be killed): remembered until done, reported at the next start. */
    let flight = {};
    const saveFlight = () => { try { if (Object.keys(flight).length) localStorage.setItem(FLIGHT, JSON.stringify(flight)); else localStorage.removeItem(FLIGHT); } catch (e) { /* ignore */ } };
    function step(name, d) { flight[name] = { t: Date.now(), d }; saveFlight(); add('i', name, d, true); }
    function done(name) { if (flight[name]) { delete flight[name]; saveFlight(); } }
    function leftover() { try { const v = localStorage.getItem(FLIGHT); localStorage.removeItem(FLIGHT); const o = v ? JSON.parse(v) : null; return o && typeof o === 'object' ? Object.entries(o).map(([step, x]) => ({ step, ...x })) : []; } catch (e) { return []; } }
    return { info: (e, d) => add('i', e, d), warn: (e, d) => add('w', e, d), error: (e, d) => add('e', e, d), mark: (e, d) => add('i', e, d, true), step, done, leftover, flush,
      all: () => buf.slice(), clear: () => { buf = []; dirty = true; flush(); } };
  })();
  const errInfo = (e) => (e ? { name: e.name || '', msg: String(e.message || e).slice(0, 300), stack: e.stack ? String(e.stack).split('\n').slice(0, 4).join(' | ').slice(0, 500) : undefined } : null);
  window.addEventListener('error', (ev) => LOG.error('js.error', { msg: String(ev.message || '').slice(0, 300), src: String(ev.filename || '').split('/').pop(), line: ev.lineno, col: ev.colno, stack: ev.error && ev.error.stack ? String(ev.error.stack).split('\n').slice(0, 4).join(' | ') : undefined }));
  window.addEventListener('unhandledrejection', (ev) => LOG.error('js.unhandled', errInfo(ev.reason)));
  { const ce = console.error.bind(console); console.error = (...a) => { try { LOG.error('console.error', { msg: a.map((x) => (x && x.message) || (typeof x === 'string' ? x : JSON.stringify(x))).join(' ').slice(0, 400) }); if (typeof a[0] === 'string' && /canvas context/i.test(a[0]) && window.__offlineProblem) window.__offlineProblem(`the ${DEV} gave no drawing surface (canvas memory full)`); } catch (e) { /* ignore */ } ce(...a); }; }
  window.addEventListener('pagehide', () => LOG.flush());
  document.addEventListener('visibilitychange', () => { LOG.info(document.hidden ? 'app.hidden' : 'app.visible'); if (document.hidden) LOG.flush(); });
  for (const lo of LOG.leftover()) LOG.warn('previous.session.stopped.during', { step: lo.step, secondsAgo: Math.round((Date.now() - lo.t) / 1000), d: lo.d }); // the app was closed or crashed in the middle of it
  const memMB = () => (performance && performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : undefined);
  const C = window.PoleCore;
  let points = [];
  const $ = (id) => document.getElementById(id);

