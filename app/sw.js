/* G-eSAA (PoleCam) offline cache: keeps the app itself available with no signal.
   Map tiles are cached separately by the app (IndexedDB). Bump VERSION after editing any file (and APP_VER in app.js with it, the same
   number: a version whose app.js is another number is not kept, see install). */
const VERSION = 'polecam-v2.46.3-b8.3';
/* v2.43: the beta website (…/polecam/beta/) shares the address of G-eSAA's: its offline copy has its own names, and each
   cleans up only its own copies. */
const BETA_WEB = /\/beta\/sw\.js$/.test(self.location.pathname);
const CACHE = BETA_WEB ? VERSION.replace('polecam-', 'polecam-beta-') : VERSION;
const SHELL = [
  './', 'index.html', 'app.js', 'core.js', 'glyphs.js', 'reports.js', 'forms.js', 'tutorial.js', 'dxftpl.js', 'dxf-worker.js', 'dxfpdf.js', 'modules/synth/dxfsynth.js' /* (beta 7.15, Client templates) the DXF synthesizer (under vendor/: the APK workflows copy it with vendor/, unchanged) */, 'manifest.json', 'brand/logo-left.jpg', 'brand/logo-right.jpg',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'vendor/protomaps/protomaps-leaflet.js', 'modules/icons/landmarks.js', 'modules/icons/landmarks.png', 'modules/icons/landmark-blocks.js', 'vendor/qr/qrcode.min.js', 'vendor/qr/jsQR.min.js',
  'vendor/leaflet/images/layers.png', 'vendor/leaflet/images/layers-2x.png',
  'vendor/leaflet/images/marker-icon.png', 'vendor/leaflet/images/marker-icon-2x.png', 'vendor/leaflet/images/marker-shadow.png',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  // v2.44 beta 4.0: the CEF plan editor (its own page, shown in a frame) and its PDF library
  'modules/cef/cef.html', 'modules/cef/20_isokit.js' /* (beta 7.19, riser detail) the CEF's isometric model, shared with the plan's riser detail (dxftpl.js) */, 'modules/cef/30_core.js', 'modules/cef/40_iso.js', 'modules/cef/50_export.js', 'modules/cef/ui.js', 'vendor/pdf-lib/pdf-lib.min.js', 'modules/cef/cef-template-generic.dxf' /* (beta 7.15, CEF template kit) the generic CEF template (tools/cef-template) */, 'modules/cef/cefkit.js' /* (templates, company CEF template) its check and kit, for Plan style › Template */,
  // (beta 7.22, command line) the CAD-style command line of the Drawing and the CEF editor (under vendor/: the APK workflows copy it with vendor/, unchanged)
  'modules/cmd/cmdline.js',
  // (beta 7.51, Globe) the table-top plan on a computer: its logic, its screen and its styles (under vendor/: copied with vendor/)
  'css/app.css', // the app's own styles (out of index.html since Move 6)
  'modules/satclose/satcore.js', 'modules/satclose/satmap.js', 'modules/globe/globecore.js', 'modules/globe/globe.js', 'modules/globe/globe.css',
  // (beta 7.57, project folders) the folders of the Projects list: their logic, with no screen (under vendor/: copied with vendor/)
  'modules/projfold/projfold.js',
  // (beta 7.72, ODN) the network types and the ODN rules; the cable ID's letter and check (under vendor/: copied with vendor/)
  'modules/odn/odn.js', 'modules/odn/cost.js', 'modules/odn/link.js', 'modules/odn/kmz.js', 'modules/cableid/cableid.js',
  // (beta 7.72, ODN sessions 7 and 8) an ODN project's splicing page: its rules, the page, its two drawings
  'modules/odn/spl.js', 'modules/odn/spldraw.js', 'modules/odn/spledit.js', 'modules/odn/loss.js', 'modules/odn/meternet.js', 'modules/odn/ppocr/en-rec.json', 'modules/odn/ppocr/en-rec.bin', 'modules/odn/ends.js', 'modules/odn/trace.js', 'modules/odn/elpanel.js', 'modules/odn/odfterm.js', 'modules/odn/splice.html', 'modules/odn/splpage.js', 'modules/odn/splpage.css',
  // (stage 32, item 91, box selection) the window / crossing box of the Drawing and the CEF editor (under vendor/: copied with vendor/)
  'modules/cmd/boxsel.js',
  // (beta 7.80) the zoom of the Map, the Drawing, the CEF plan and both splicing pages: smooth, about the pointer (under vendor/: copied with vendor/)
  'modules/cmd/smoothzoom.js',
  // (stage 37, item 138, Edit text) the Edit text dialog of the splicing details' and the CEF plan's labels (under vendor/: copied with vendor/)
  'modules/cmd/txtedit.js',
  // v2.44.3 beta 4.6: the splicing details (their own page, shown in a frame: the page, its style, the questions and the drawing engine)
  'modules/splice/splice.html', 'modules/splice/ask.js', 'modules/splice/splice.js',
  // (beta 7.33, the redesigned splicing details) the headless pipe the One PDF and the BOQ also use, and the page's own files
  'modules/splice/fibmark.js', 'modules/splice/page/fibtag.js', 'modules/splice/pipe.js', 'modules/splice/link.js', 'modules/splice/linktest.js', 'modules/splice/page/odftest.js', 'modules/splice/page/porttest.js', 'modules/splice/page/letters.js', 'modules/splice/page/splice.css', 'modules/splice/page/core.js', 'modules/splice/page/stage.js', 'modules/splice/page/toolbar.js',
  'modules/splice/page/panel.js', 'modules/splice/page/splices.js', 'modules/splice/page/enclosures.js', 'modules/splice/page/odfview.js', 'modules/splice/page/whole.js', 'modules/splice/page/term.js', 'modules/splice/page/bypass.js', 'modules/splice/page/edit.js', 'modules/splice/page/menus.js', 'modules/splice/page/main.js',
  // (beta 7.57, the template's fonts) the fonts of the plan PDF and the Drawing: the one font map, the fonts' measures and Hershey strokes, and the open
  // fonts themselves (modules/fonts/README.md: where each comes from, its licence). Under vendor/: copied with vendor/.
  'modules/fonts/fontdata.js', 'modules/fonts/gefonts.js',
  'modules/fonts/f1/GeSans-Regular.ttf', 'modules/fonts/f1/GeSans-Bold.ttf', 'modules/fonts/f1/GeSans-Italic.ttf', 'modules/fonts/f1/GeSans-BoldItalic.ttf', 'modules/fonts/f1/GeSerif-Regular.ttf', 'modules/fonts/f1/GeSerif-Bold.ttf',
  'modules/fonts/f1/GeSerif-Italic.ttf', 'modules/fonts/f1/GeSerif-BoldItalic.ttf', 'modules/fonts/f1/GeMono-Regular.ttf', 'modules/fonts/f1/GeMono-Bold.ttf', 'modules/fonts/f1/GeMono-Italic.ttf', 'modules/fonts/f1/GeMono-BoldItalic.ttf',
  'modules/fonts/f1/GeSansC-Regular.ttf', 'modules/fonts/f1/GeSansC-Bold.ttf', 'modules/fonts/f1/GeSansC-Italic.ttf', 'modules/fonts/f1/GeSansC-BoldItalic.ttf', 'modules/fonts/f1/GeSerifC-Regular.ttf', 'modules/fonts/f1/GeSerifC-Bold.ttf',
  'modules/fonts/f1/GeSerifC-Italic.ttf', 'modules/fonts/f1/GeSerifC-BoldItalic.ttf', 'modules/fonts/f1/GeSansV-Regular.ttf', 'modules/fonts/f1/GeSansV-Bold.ttf',
  // offline Pole ID reader (about 7 MB)
  'ocr-worker.js', 'vendor/tesseract/tesseract-core-lstm.js', 'vendor/tesseract/tesseract-core-lstm.wasm', 'vendor/tesseract/eng.traineddata',
];

/* (2.45.45, offline) One whole version at a time (the owner: "the app should be able to work as per last version loaded"). Before, each file came
   from the internet first and was kept in the copy in use one by one: on a weak signal just after an update, the page of one version with the
   code of another, kept for offline too, and the app did not start (an empty screen with "v2.15.0"). Now:
   - a new version is downloaded whole into its own copy (every file of SHELL, from the server), and kept only if its app.js is this VERSION
     (not a mix of two releases while the site was changing); else nothing is kept and it is tried again at the next check;
   - it then waits, complete, until the app takes it (the message 'gesaa-activate'): as G-eSAA starts, or with Reload, or ((beta 7.51, one reload) by
     itself when the app has just started and nothing is open: the app then loads again with it at once); never under a page that goes on running;
   - the app's own files (SHELL) always come from the copy of the version in use, with a signal or without. */
const SHELL_PATHS = new Set(SHELL.map((u) => new URL(u, self.location).pathname));
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))) // v2.42.4: from the server, not the browser's copy (a new release cached an old file)
    .then(() => c.match('app.js')).then((r) => (r ? r.text() : ''))
    .then((t) => {
      const want = /polecam-v([\d.]+)(?:-b([\d.]+))?/.exec(VERSION), v = /const APP_VER = '([\d.]+)'/.exec(t), b = /const APP_BETA = '([\d.]+)'/.exec(t);
      if (!want || !v || v[1] !== want[1] || (want[2] && (!b || b[1] !== want[2]))) throw new Error(`app.js ${v ? v[1] : '?'}${b ? '-b' + b[1] : ''} is not ${VERSION}: not kept`);
    })));
});
self.addEventListener('message', (e) => { if (e.data && e.data.type === 'gesaa-activate') self.skipWaiting(); }); // (the app takes the waiting version)

const SHARE = BETA_WEB ? 'polecam-beta-share' : 'polecam-share'; // v2.19: a file shared to the installed app waits here until the app opens it
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== SHARE && (BETA_WEB ? k.startsWith('polecam-beta-') : !k.startsWith('polecam-beta-'))).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const u = new URL(req.url);
  // v2.19: Share → G-eSAA on Android (installed web app): keep the KMZ / ZIP, then open the app, which reads it from here
  if (req.method === 'POST' && u.origin === self.location.origin && u.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData(), f = fd.get('file') || [...fd.values()].find((v) => v && typeof v === 'object' && 'size' in v);
        if (f && f.size) await (await caches.open(SHARE)).put('shared-file', new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-name': encodeURIComponent(f.name || 'shared.kmz') } }));
      } catch (err) { /* the app opens without it and says so */ }
      return Response.redirect(new URL('./?shared=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== 'GET' || u.origin !== self.location.origin) return; // tiles, roads: not ours
  // Map packs are large and stored by the app itself in pieces; never copy them into this cache.
  if (u.pathname.includes('/maps/') || req.headers.has('range')) return;
  // (2.45.45) The app's own files: from this version's whole copy (the internet only for one not in it: never kept here).
  if (SHELL_PATHS.has(u.pathname)) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true, ignoreVary: true })).then((hit) => hit || fetch(req)));
    return;
  }
  // Anything else of ours (org.json, the sample project…): network first, kept for offline, else the kept copy. A page asked for: the app.
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true, ignoreVary: true }).then((hit) => hit || (req.mode === 'navigate' ? c.match('index.html') : Response.error())))) // v2.43: only its own copy
  );
});
