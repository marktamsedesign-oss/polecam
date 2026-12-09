/* G-eSAA (PoleCam) offline cache: keeps the app itself available with no signal.
   Map tiles are cached separately by the app (IndexedDB). Bump VERSION after editing any file. */
const VERSION = 'polecam-v2.45.44-b7.42';
/* v2.43: the beta website (…/polecam/beta/) shares the address of G-eSAA's: its offline copy has its own names, and each
   cleans up only its own copies. */
const BETA_WEB = /\/beta\/sw\.js$/.test(self.location.pathname);
const CACHE = BETA_WEB ? VERSION.replace('polecam-', 'polecam-beta-') : VERSION;
const SHELL = [
  './', 'index.html', 'app.js', 'core.js', 'glyphs.js', 'reports.js', 'forms.js', 'tutorial.js', 'dxftpl.js', 'dxf-worker.js', 'dxfpdf.js', 'vendor/synth/dxfsynth.js' /* (beta 7.15, Client templates) the DXF synthesizer (under vendor/: the APK workflows copy it with vendor/, unchanged) */, 'manifest.json', 'brand/logo-left.jpg', 'brand/logo-right.jpg',
  'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css', 'vendor/protomaps/protomaps-leaflet.js', 'vendor/icons/landmarks.js', 'vendor/icons/landmarks.png', 'vendor/icons/landmark-blocks.js', 'vendor/qr/qrcode.min.js', 'vendor/qr/jsQR.min.js',
  'vendor/leaflet/images/layers.png', 'vendor/leaflet/images/layers-2x.png',
  'vendor/leaflet/images/marker-icon.png', 'vendor/leaflet/images/marker-icon-2x.png', 'vendor/leaflet/images/marker-shadow.png',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
  // v2.44 beta 4.0: the CEF plan editor (its own page, shown in a frame) and its PDF library
  'vendor/cef/cef.html', 'vendor/cef/20_isokit.js' /* (beta 7.19, riser detail) the CEF's isometric model, shared with the plan's riser detail (dxftpl.js) */, 'vendor/cef/30_core.js', 'vendor/cef/40_iso.js', 'vendor/cef/50_export.js', 'vendor/cef/ui.js', 'vendor/pdf-lib/pdf-lib.min.js', 'vendor/cef/cef-template-generic.dxf' /* (beta 7.15, CEF template kit) the generic CEF template (tools/cef-template) */, 'vendor/cef/cefkit.js' /* (templates, company CEF template) its check and kit, for Plan style › Template */,
  // (beta 7.22, command line) the CAD-style command line of the Drawing and the CEF editor (under vendor/: the APK workflows copy it with vendor/, unchanged)
  'vendor/cmd/cmdline.js',
  // (stage 32, item 91, box selection) the window / crossing box of the Drawing and the CEF editor (under vendor/: copied with vendor/)
  'vendor/cmd/boxsel.js',
  // v2.44.3 beta 4.6: the splicing details (their own page, shown in a frame: the page, its style, the questions and the drawing engine)
  'vendor/splice/splice.html', 'vendor/splice/ask.js', 'vendor/splice/splice.js',
  // (beta 7.33, the redesigned splicing details) the headless pipe the One PDF and the BOQ also use, and the page's own files
  'vendor/splice/pipe.js', 'vendor/splice/page/splice.css', 'vendor/splice/page/core.js', 'vendor/splice/page/stage.js', 'vendor/splice/page/toolbar.js',
  'vendor/splice/page/panel.js', 'vendor/splice/page/splices.js', 'vendor/splice/page/enclosures.js', 'vendor/splice/page/term.js', 'vendor/splice/page/bypass.js', 'vendor/splice/page/edit.js', 'vendor/splice/page/menus.js', 'vendor/splice/page/main.js',
  // offline Pole ID reader (about 7 MB)
  'ocr-worker.js', 'vendor/tesseract/tesseract-core-lstm.js', 'vendor/tesseract/tesseract-core-lstm.wasm', 'vendor/tesseract/eng.traineddata',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); // v2.42.4: from the server, not the browser's copy (a new release cached an old file)
});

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
  // Network first (so updates arrive), fall back to the cached copy when offline.
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => hit || c.match('index.html')))) // v2.43: only its own copy
  );
});
