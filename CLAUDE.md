# Working with Claude on G-eSAA

How a change gets from a Claude session to the testers, and then to the users. Claude follows these steps in every session.

## The branches

| Branch | For | A push to it |
|---|---|---|
| `main` | Users | builds the Android APK and updates the website |
| `beta` | Testers | builds the beta APK, then updates the website's `/beta/` copy |
| `claude/…` | Claude's working branch for one session | builds nothing |

Each Claude session gets its own working branch (its name starts with `claude/`). Changes stay there until the owner says where they go.

A push that changes only `.md` files, `maps/`, `tests/`, `tools/` or `.gitignore` builds no APK (so no new release). A push to `main` always updates the website, even then.

## The steps

1. **Start from beta.** Claude makes its working branch a copy of the latest `beta`.
2. **Make the changes.** Claude prepares the changes as separate files first (a copy of the branch outside the repository folder, and a patch per change) and changes nothing in the repository until the owner agrees.
3. **Review.** Claude shows the owner what changed and how it was checked (`python3 tests/run_all.py`, or the quick tests: `node --test tests/*.test.cjs tests/*.spec.cjs tests/regression/*.test.cjs tests/regression/*.spec.cjs`; on GitHub: Actions → Tests → Run workflow).
4. **"Push to beta."** Only when the owner says so. Claude gets the latest `beta` first, puts its changes on top of anything uploaded in the meantime, and pushes. The beta APK and the `/beta/` site build for testing.
5. **Test.** The owner tests the beta APK and the `/beta/` site.
6. **"Push to main."** Only when the owner says so, after testing. Claude carries the same changes over to the latest `main`, leaving out what belongs only to beta (such as the `-b…` part of `VERSION` in `sw.js`), and pushes. The users' APK and website build.

## Rules

- Never push to `main` or `beta` unless the owner has said so for that change.
- Never force-push `main` or `beta`, and never delete a branch without asking.
- After editing any app file, change `VERSION` in `sw.js` (see the note at the top of that file) so phones and browsers fetch the new files. Ask the owner which number to use.
- On beta the number appears twice: `VERSION` in `sw.js` (`…-b4.5`) and `APP_BETA` in `app.js` (`'4.5'`, the "BETA 4.5" badge in the app). Change both together. `APP_BETA` is shown only in the beta app, so it can stay as it is on `main`.
- The files in `.github/workflows/` are the same on `beta` and `main` (each workflow runs only from its own branch). A change to one goes to both. If GitHub refuses Claude's push of a workflow file, the owner uploads it on GitHub instead.
- A new app file is added in three places: `SHELL` in `sw.js` (the website's offline copy), and the `cp` line of both APK workflows. The APK workflows check this and stop if a file is missing.
- Keep usage down: don't read the very large files (`app.js`, `index.html`, `dxftpl.js`, `README.md`) in full. Search them and read only the parts the task needs.
- This repository is public. Never commit the owner's reference drawings, templates or other confidential files; keep notes about them instead. Private test inputs go in `tests/private/`, which `.gitignore` keeps out.

## Regression rules (7.57)

The owner: "I want every fix in 7.57 locked by tests that run on every future update." `tests/regression/` holds one file per fix the owner was shown (named after the problem; each starts with what the user saw, the date, the version that fixed it and the rule), listed in `tests/regression/REQUIRED.txt`. `tests/run_all.py` runs them every time (with `--only` too) and fails the run if one is missing, not listed, or skipped.

- Run the whole suite (`python3 tests/run_all.py`, the regression suite included) before every push to `beta` or `main`.
- Never delete, skip or loosen a test in `tests/regression/` to make a change pass (no `.skip`, `.todo`, `skip:`; no line taken out of `REQUIRED.txt`).
- A deliberate behaviour change (the owner asked for it) updates its regression test in the same commit and is named in the README's "What changed".
- A new fix the owner was shown gets its own file in `tests/regression/` and a line in `REQUIRED.txt`.

## Offline (2.45.45)

The owner: the app must work offline "as per last version loaded", with each user's offline map. Keep these when changing `sw.js`, `index.html` or the map:

- **The APK** carries its own files and never uses `sw.js`. A push changes nothing on an installed APK until its user installs the new APK (same app ID and signing key: the data stays).
- **The website's offline copy (`sw.js`) holds one whole version at a time.** A new version downloads whole into its own copy and is kept only if its `app.js` is the same number as `VERSION`. It then waits until the app takes it (top of `app.js`, as the app starts; or Reload; or, since beta 7.51, by itself when it arrives just after a start, or as the app is come back to, with nothing open: the app then loads again with it, so one reload after a release is enough. Never under an open screen, never twice within a minute). The app's own files (`SHELL`) always come from the copy in use, with a signal or without. Never go back to "internet first, kept file by file": on a weak signal after an update, that ran the page of one version with the code of another and the app did not start (the screen with "v2.15.0", "GPS off", an empty map).
- **`VERSION` in `sw.js` and `APP_VER` in `app.js` are always the same number** (and on beta, the `-b…` part and `APP_BETA`). Otherwise the website never takes the new version. `tests/offline.test.cjs` checks it.
- **The start check:** `index.html` defines `GESAA_START` before the app's scripts and calls it right after `app.js`. `app.js` says it started on its last line (`window.__gesaaUp = true`): keep that line last. If the app does not start, it says so (the reason, Try again, Open anyway).
- **The map:** with no signal, or with signal bars but no map coming (8 s, or the servers not reached), it switches to the offline map where a map pack covers the place (`streetStuck` in `app.js`).
- **Tests:** `node --test tests/offline.test.cjs tests/offline.spec.cjs`.

## Globe (beta 7.51, two views 7.52, large plans 7.53, the balloon 7.54, Copy, Cut and Paste 7.55)

The owner: a table-top, high-level plan drawn on a computer and handed to the survey contractor as a KMZ. Files: `vendor/globe/globecore.js` (no screen), `globe.js`, `globe.css`. Keep these when changing them:

- **A computer only** (the layout with the Projects pane). On a phone or a tablet nothing of it shows and nothing moves.
- **Two views on a computer, swapped by the small round button under the location button** (the owner, 11 Dec: "the user can swap view same as this was before"). The Globe view: Globe in the middle of the bottom bar, the small camera under the location button, the Layers in the pane, no capture list. The Capture view (`body.gg-cap`): the screen as before the Globe: Capture in the middle (it opens the camera), the capture list above the bottom bar (it opens the records), the small Globe under the location button; the Layers and what the Globe drew are put away (not deleted), Find stays. The two buttons are the same `#captureBtn` and `#ggBtn`, moved by `layout` in `globe.js`. The small camera only swaps the view; an app step that presses Capture itself still opens the camera. The view used last is kept (`S.pane.gcap`); the first time: the Globe view. There is no Records button in either view. The tutorial brings the view that shows what it rings (`GeGlobe.forStep`).
- **The plan is kept apart from the projects**, in its own database on the computer (`polecam-globe`). It is not in a backup or a share: its KMZ is how it is handed on.
- **Nothing typed in Find, no place and no name goes to the app log**: the Globe's log lines carry kinds and counts only.
- **A path along the roads** reads the road packs on the computer only (no internet); where none covers the place it says so and draws straight.
- **No limit on a file's size or on how many items a plan holds** (the owner, 11 Dec: "import error limit to 30mb. can you remove this limit? i am dealing with a large number of data"). A file is read piece by piece and never held whole (`kmlReader`, `csvReader`, `kmzEach` in the core), with a count and Cancel; the KMZ is written in pieces and packed (`kmlPieces`, `zipPack`). Never put a limit back; what bounds a plan is the computer's memory.
- **The Globe's items are drawn on one canvas** (`cvRender` in `globe.js`), only what is in view. A name is written only where it covers no other name, more as the map is zoomed in (the owner: "do not show all of the labels. if the user zoom then show other labels as necessary"); where very many pins are in view, a part of them is drawn. A click is found by where it fell (`hitAt`). Only the pin being edited and a path's "+" ends are markers.
- **The Layers list** has only the rows in view on the page above 400 rows (`layWindow`). Rows are picked with Ctrl or Shift + click and dragged: into a folder, between two rows (`moveItems` in the core; a folder never into itself).
- **Copy, Cut and Paste** (the owner, 13 Dec: "under Globe, Can you add Copy, Cut and paste function if a layer or a map element is right clicked?"): three rows in the right-click menus (`clipRows`: a row, a folder, an element on the map; several picked rows: `pickedMenu`). Copy keeps a copy as it is then (`copyItems` in the core); Paste makes new items of it (`pasteItems`: ids from `G.seq`, each one `mark`ed) into the folder, after the item, or at the end of the list; Cut, then Paste, is a move (`moveItems`). What was copied or cut (`CLIP`) is held only while the app is open: not kept on the device, not the computer's own clipboard, and nothing of it in the app log but how many. A description keeps its first 16,000 characters where it is read and where it is put in the Layers (`DESC_MAX`).
- **The plan is kept in parts of 1,000 items** (`layers2` in `polecam-globe`); above 20,000 items only the parts that changed are written again. After changing an item call `mark(it)` (or `gSave(it)`), or the change is lost at the next start.
- **In the Globe view the project you work on can be unticked** (the owner: "if globe button is used, the projects can also be deselect"), and the tick on the Projects heading is for all of them. `S.pane.hideWork` holds its name; `body.pp-nowork` hides the map panes its pins, lines and labels are drawn in (`index.html`). A new map pane for something of the project is added to that rule; what is not the project's (the GPS dot: `gpsPane`) has a pane of its own. In the Capture view and on a phone it is always shown.
- **The balloon** (the owner, 12 Dec: it "moves the map location away from the clicked item and worst the extended data is not readable and cannot be scrolldown"): the map never moves for a balloon (`autoPan` off; `ballPlace` puts it where it fits, clear of what floats over the map: `ballRoom`), and it is never taller than the map (what is between its name and its buttons scrolls). A KMZ's description is someone else's HTML: it goes on the page only through `safeTree` in the core (a plain list of the tags that show words, a link's http, https, mailto or tel address, a cell's span) and `treeInto`, which builds the elements itself. Never `innerHTML` of a description or of a field's value; pictures are not loaded.
- **Tests:** `node --test tests/globe.test.cjs tests/globe.spec.cjs`.

## Work in progress

- Splicing details (single line diagram and detailed, Access OSP and Broadband): in the beta app as the Ask & Draw page (`vendor/splice/splice.html`, opened from the Drawing). `vendor/splice/README.md` holds what was learned from the owner's reference drawings and the plan.
