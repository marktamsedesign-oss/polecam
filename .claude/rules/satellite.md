---
paths:
  - "app/modules/satclose/**"
  - "src/app/060-*.js"
---

# Satellite

## Satellite: Esri with TomTom close-ups (beta 7.60)

The owner (17 Dec 2026): "esri will be the main satellite service and tomtom will takeover if the tiles on a specific zoom is not available on the esri and is available on the tomtom." Code: `app/modules/satclose/satcore.js` (the rules, tested in node) and `app/modules/satclose/satmap.js` (the Leaflet side); the wiring in app.js (`satLayer`, `ttCfg`, `ttKeySet`, `flushMapUse`, `renderTT`); the sheet script v2.43.12. Keep these when changing them:

- **Esri is the satellite map.** The switch is decided only from Esri's own tile map (blocks of up to 32 × 32, once a block a session, at most 2 at a time, after 300 ms still, memory only, capped; a 422 is "no tiles"; unreadable or 5 s: the sheet's "Esri ends at zoom", blank 19, logged once without a URL). Never ask TomTom for a tile to decide, never compare the two, never a side-by-side or split view.
- **The choice:** below "TomTom from zoom" (blank 15): Esri; Esri has every tile on screen: Esri; a quarter or more missing: the whole view TomTom; less: Esri with its missing tiles drawn from its deepest real level, enlarged (never its gray tile); back to Esri only under a tenth missing or on zooming out. One provider on screen, its attribution; the outgoing layer only until the incoming one's first tiles are in.
- **Where:** the live main map and a record's map (the pin's map) only. Never the Drawing, the vicinity or CEF map, any export (PDF, DXF, KMZ, CEF, splicing), map packs, the Globe, a share, a backup, the team mailbox, a saved picture, or `__polecam.vicinity`. The Admin test asks one TomTom tile and one Esri tile map, only when tapped.
- **No storage:** TomTom's tiles by fetch() with cache no-store, shown through object URLs revoked on tileunload; never dbPut, IndexedDB, Cache Storage or force-cache (sw.js leaves other origins alone). No TomTom SDK: plain web APIs only (Leaflet, protomaps-leaflet).
- **Free use only (B1–B9):** no request when off, no key, offline, not agreed, switched off, paused, below from-zoom or when the choice is Esri; no prefetch, no detectRetina, keepBuffer 1, updateWhenZooming false, updateWhenIdle true; TomTom's own queue (2 at a time, 5 a second, newest first, tiles gone dropped); counted per UTC day and month (sat, vec, oth; no place, key or URL) in `S.ttUse`; caps from the sheet (day per phone 300 / 150; month all phones 180000 each = the sheet's Map use month total + this phone's unsent); 401/403: paused until the sheet sends another key; 429: once more after 2 s, 3 in a row 15 min, 3 such pauses a UTC day: until tomorrow, a "quota" 429: until tomorrow; 5xx: no pause; no imagery: Esri for those tiles, Esri when most are so (that block not tried again this session); each pause said once, then one probe tile. Never a payment step: the admin text says never add a card, never buy a Prepaid Package.
- **The key:** only from the sheet's read (tt=1, sheet v2.43.12, TomTom satellite Yes), kept in its own storage (`${STORE}.ttkey`), never in `S`, the company list, an invite or QR, the app log (`logScrub`), errors, backups, shares, the mailbox or exports; on screen only "…" and its last 4; sent in the TomTom-Api-Key header (TomTom's CORS allows it). Tests use only the made-up `TEST-KEY-0000`; never commit a real key.
- **Terms:** TomTom's end-user terms (https://www.tomtom.com/en_gb/thirdpartyproductterms/) before the first TomTom request, kept per user; Not now asks again only from Settings → Maps; a changed link asks again. One account, one key (never suggest more accounts). It ships **off**: never turn it on anywhere in the repo or the tests' defaults.
- **Tests:** `tests/regression/satellite-tomtom-closeups.test.cjs` and `.spec.cjs` (stand-ins `tests/regression/_satstand.cjs`), `tests/regression/v243/sheet/sheet_stub_test_v24312.js`.
