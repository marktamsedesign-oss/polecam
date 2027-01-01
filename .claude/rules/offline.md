---
paths:
  - "app/sw.js"
  - "app/index.html"
  - "src/app/010-*.js"
  - "src/app/070-*.js"
  - "src/app/520-*.js"
---

# Offline

## Offline (2.45.45)

The owner: the app must work offline "as per last version loaded", with each user's offline map. Keep these when changing `sw.js`, `index.html` or the map:

- **The APK** carries its own files and never uses `sw.js`. It reads only the number in the website's `sw.js` (`verLook`, quietly, every six hours at most; the beta APK the `/beta/` one) and marks a higher one. A push changes nothing on an installed APK until its user installs the new APK (same app ID and signing key: the data stays).
- **The website's offline copy (`sw.js`) holds one whole version at a time.** A new version downloads whole into its own copy and is kept only if its `app.js` is the same number as `VERSION`. It then waits until the app takes it (top of `app.js`, as the app starts; or Reload; or, since beta 7.51, by itself when it arrives just after a start, or as the app is come back to, with nothing open: the app then loads again with it, so one reload after a release is enough. Never under an open screen, never twice within a minute). Until then it is marked at the top left with its number (`newMark`, beta 8.0); an app left open looks each half hour. The app's own files (`SHELL`) always come from the copy in use, with a signal or without. Never go back to "internet first, kept file by file": on a weak signal after an update, that ran the page of one version with the code of another and the app did not start (the screen with "v2.15.0", "GPS off", an empty map).
- **`VERSION` in `sw.js` and `APP_VER` in `app.js` are always the same number** (and on beta, the `-b…` part and `APP_BETA`). Otherwise the website never takes the new version. `tests/offline.test.cjs` checks it.
- **The start check:** `index.html` defines `GESAA_START` before the app's scripts and calls it right after `app.js`. `app.js` says it started on its last line (`window.__gesaaUp = true`): keep that line last. If the app does not start, it says so (the reason, Try again, Open anyway).
- **The map:** with no signal, or with signal bars but no map coming (8 s, or the servers not reached), it switches to the offline map where a map pack covers the place (`streetStuck` in `app.js`).
- **Tests:** `node --test tests/offline.test.cjs tests/offline.spec.cjs`.
