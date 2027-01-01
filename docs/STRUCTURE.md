# G-eSAA: the file structure and how to get there

A reference for Claude Code sessions and web developers working on `marktamsedesign-oss/polecam`.
Written 31 Dec 2026 against `main` 60e6afa (2.45.88) and `beta` 84b6065 (7.86), which hold the same files except for `VERSION` in `sw.js`.

**Status: accepted by the owner on 31 Dec 2026.** The seven moves are made in order, in five stages. Each stage starts only when the owner says so.

| Move | Done in |
|---|---|
| 1. The guide and a guard | Beta 8.0 |
| 2. `app.js` in parts | Beta 8.0 |
| 3. `README.md` and `CLAUDE.md` | Beta 8.0 |
| 4. The `app/` folder: the workflows accept both layouts (Stage 2) | Beta 8.1; on `main` with 2.46.2 |
| 4. The `app/` folder: the move (Stage 3) | Done after beta 8.2, on `main` too: paths only, every app file the same |
| 5. Our own code out of `vendor/` (Stage 4) | Beta 8.3 |
| 6. The styles out of `index.html` (Stage 4) | Beta 8.3 |
| 7. The sheet script (Stage 5) | Beta 8.3; the optional splits are left out |

Marks used below: **[tried]** was done and tested on a separate copy. **[reasoned]** was only read in the code.

---

## 1. In short

1. **Keep plain files.** No framework and no bundler (section 4 says why).
2. **Put what users receive in one folder, `app/`.** Documents, tests and tools stay outside it.
3. **Keep our own code out of `vendor/`.** It goes in `app/modules/`, one folder per feature.
4. **Work on `app.js` in 61 smaller files** in `src/app/`. A small script joins them into the same `app.js`.
5. **Do it in seven small moves**, each pushed by itself with no feature change in it.

First step: Moves 1 and 2. They change no file that users receive.

---

## 2. Today against the standard

### What the repository holds

910 tracked files, 727 of them in `tests/`. The app is a website (GitHub Pages), an offline web app (service worker) and an Android APK (Capacitor), all made from the same files.

| File | Size | What is in it |
|---|---|---|
| `app.js` | 35,234 lines, 4.3 MB | The whole app's behaviour, in one closed block |
| `index.html` | 4,774 lines, 687 KB | Every screen, plus 2,285 lines of styles |
| `dxftpl.js` | 8,371 lines, 1.2 MB | The plan drawing (DXF) |
| `vendor/splice/splice.js` | 5,088 lines | The splicing drawing engine, our own code |
| `README.md` | 1,975 lines, 587 KB | The guide, plus the history of every release |
| `CLAUDE.md` | 425 lines, 96 KB | Rules, plus notes on each feature |

### The comparison

**What is published**

- Standard: One folder holds the final site. Capacitor calls it `webDir`: "the directory of your compiled web assets", with the final `index.html` [1].
- Today: The app is mixed with documents and tools at the top. The APK copies a typed list of files. The website copies everything except `tests/`.
- Why it matters: A new top-level file has to be added in three places. `CLAUDE.md`, `README.md` and `tools/` go out with the website.

**Outside libraries**

- Standard: `vendor/` holds other people's code only.
- Today: 5 of its 16 folders are outside libraries. 11 are ours.
- Why it matters: A developer will not look for our code there, or may replace it as if it were a library.

**Source files**

- Standard: Small files by feature.
- Today: One 35,234-line file. Its headings follow release dates, not features.
- Why it matters: Hard to find a part. Two people cannot easily work in it at once.

**Styles**

- Standard: Their own `.css` files.
- Today: 2,285 lines inside `index.html`.
- Why it matters: Changing a screen and changing its look touch the same large file.

**Service worker**

- Standard: At the root of the app, same file name on every release [2].
- Today: `sw.js` is at the root.
- **Already right. Keep it.**

**Tests**

- Standard: Their own folder, run by one command.
- Today: `tests/`, `run_all.py`, a required list.
- **Already strong. Keep it.**

**Instructions for Claude**

- Standard: Under 200 lines for `CLAUDE.md`. Notes for one area go in `.claude/rules/`, loaded only when its files are opened [3].
- Today: 425 lines, loaded in full by every session: about 24,000 tokens (estimated at 4 characters a token).
- Why it matters: Costs usage in every session, and long files are followed less closely [3].

**History**

- Standard: A changelog of its own.
- Today: Inside `README.md`.
- Why it matters: The guide is buried.

### Things found on the way

- `README.md` › Files does not list the CEF, splicing, Globe, command line or project folder code, and names only the photo reader of the ODN. It also lists `build-map-packs.yml`, which is not in the repository.
- `CLAUDE.md` says "The sheet script is v2.43.11" in one section and v2.43.13 in another. The newest file is v2.43.13.
- The Google Sheet script exists only inside a test folder, `tests/regression/v243/sheet/`.
- `vendor/odn/meter.js` is not used by the app. Only one test uses it. The app uses `meternet.js`.

---

## 3. The target

```
polecam/
├─ README.md            What it is, how to run, test and release it, where things are, the newest release
├─ CLAUDE.md            Rules every session needs. Under 200 lines
├─ .claude/rules/       Notes on one area each, loaded only when its files are opened
├─ docs/                STRUCTURE.md, GUIDE.md (how to use and set up the app), MAP-PACKS.md, changelog/ (older releases)
├─ app/                 EXACTLY what users receive: the website, the offline copy, the APK
│  ├─ index.html        The screens
│  ├─ sw.js             Offline copy. Always here, always this name
│  ├─ manifest.json, org.json
│  ├─ app.js            MADE from src/app/. Never edited by hand
│  ├─ core.js … tutorial.js   The nine other scripts of today
│  ├─ css/              app.css
│  ├─ modules/          Our own features, one folder each: cef, splice, odn, globe, cmd, fonts …
│  ├─ vendor/           Other people's code only: leaflet, pdf-lib, protomaps, qr, tesseract
│  └─ icons/  brand/  sample/  maps/
├─ src/app/             The parts of app.js, 010-… to 610-…
├─ sheet/               The Google Sheet script in use
├─ tests/               As today
├─ tools/               As today, plus build/ (the joining script)
└─ .github/workflows/   As today
```

### Where each file of today goes

| Today | Target | Move |
|---|---|---|
| `app.js` | Edited in `src/app/*.js`, made into `app/app.js` | 2, 4 |
| `CLAUDE.md` | Short `CLAUDE.md` + `.claude/rules/*.md` | 3 |
| `README.md` | Short `README.md` + `docs/GUIDE.md` + `docs/changelog/` | 3 |
| `MAP-PACKS.md` | `docs/MAP-PACKS.md` | 3 |
| `index.html`, `sw.js`, `manifest.json`, `org.json` | `app/` | 4 |
| `core.js`, `glyphs.js`, `reports.js`, `forms.js`, `tutorial.js`, `dxftpl.js`, `dxfpdf.js`, `dxf-worker.js`, `ocr-worker.js` | `app/` (stay together at its top) | 4 |
| `icons/`, `brand/`, `sample/`, `maps/` | `app/` | 4 |
| `vendor/leaflet`, `pdf-lib`, `protomaps`, `qr`, `tesseract` | `app/vendor/` | 4 |
| `vendor/cableid`, `cef`, `cmd`, `fonts`, `globe`, `icons`, `odn`, `projfold`, `satclose`, `splice`, `synth` | `app/modules/` (same folder names) | 4, 5 |
| The `<style>` block of `index.html` | `app/css/app.css` | 6 |
| `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.13.gs` | Copy in `sheet/PoleCam-online-sheet.gs`. The numbered files stay as test material | 7 |
| `tests/`, `tools/`, `.github/` | Stay | – |

`modules/fonts` and `modules/icons` hold files made from open fonts and icon sets by our own tools. Their licence files move with them. `modules/odn/ppocr/` is an outside model (PaddleOCR) that `meternet.js` reads: it stays beside it, with its licence.

### What the address of each file becomes

The website and the APK are served from `app/`, so `app/index.html` is still `…/polecam/`. **Moves 1 to 4 change no address on a phone.** Moves 5 and 6 do (section 6).

---

## 4. Decisions, with the reason

### Why `app.js` is joined from parts, not turned into ES modules

Measured on `app.js`:

- It is one function with 4,543 names declared at its top level: 2,344 functions, 1,717 constants, 482 changeable variables.
- `S`, the app's state, is used by 66 of the 76 headed sections besides the one that declares it.
- 149 of the changeable variables are changed from a different section than the one that declares them.

In ES modules, an imported name is read-only: "cannot be re-assigned by the importing module" [4]. So those 149 variables would each need new code before the app could even start. That is a rewrite of a working app.

Joining parts needs none of that. **[tried]** The 61 parts gave back the same `app.js`, byte for byte (SHA-256 `728a41e7…3b17b7`). The largest part is 1,106 lines. Each part reads as JavaScript by itself, so an editor and `node --check` work on it.

Real separation still happens, a piece at a time: when a feature is worked on, its logic with no screen moves to `app/modules/`, as `projfold`, `satclose` and `odn` already did.

### Why no bundler (Vite or similar)

| For a bundler | Against it here |
|---|---|
| Smaller download. `app.js` is 4.3 MB, or 1.3 MB compressed | It gives files hashed names [5]. `sw.js` lists 114 exact addresses, so that list would have to be generated |
| ES modules and npm packages | The app is not in modules (above), and it uses 5 libraries that rarely change |
| | Many tests read the app's source files as text, or load them in Node by path |
| | Every Claude session and both APK workflows would need an install step |

Look again if the download on a weak signal becomes a real complaint, or once most of `app.js` is in modules.

**The cost of the chosen way:** one command after an edit (`node tools/build/app-js.cjs`), and `app.js` stays in the repository beside its parts. A test fails when the two differ.

### Why `app.js` stays in the repository although it is made

The website, both APK workflows and the tests keep working with no install step, and undoing is one revert.

---

## 5. The moves

### Rules for every move

- Follow `CLAUDE.md`: start from `beta`, prepare changes outside the repository, show the owner, push to `beta` only on "Push to beta", and to `main` only on "Push to main".
- **One move, one push.** No feature or fix in the same commit. Use `git mv`, so history follows the file.
- **Pick a quiet moment.** On 31 Dec 2026 `main`, `beta` and the newest session branch hold the same files, which is the best time. No other session should have unpushed work on the files that move.
- Never skip, delete or loosen a test. A move changes only the paths inside tests.
- Run the whole suite (`python3 tests/run_all.py`) before the push. Then the owner tests the beta APK and the `/beta/` site.
- Change `VERSION` in `sw.js` and `APP_VER` in `app.js` when a file users receive changes. Ask the owner for the number.
- **To undo:** `git revert` the move's commit, give it a new and higher version number, and release it the same way. Never reuse an old number.

### Move 1: the guide and a guard

- **Do:** add this file as `docs/STRUCTURE.md` and Appendix A as `tests/structure.test.cjs`.
- **Changes together:** nothing.
- **Users:** see no change. A push of `.md` files and `tests/` builds no APK.
- **Test:** `node --test tests/structure.test.cjs`. **[tried]** It passes on today's repository, and it fails when a stray file or a new folder of ours in `vendor/` is added.

### Move 2: `app.js` in parts

- **Do:** add Appendix B (`tools/build/split-app-js.cjs`) and Appendix C (`tools/build/app-js.cjs`). Run the first once, then the second.
- **Changes together:** `src/app/` and `CLAUDE.md` (section 9's rules, so every session edits the part). Until Move 4 the website also publishes `src/`, as it does `tools/` today. That is harmless: it is the same public code.
- **Users:** see no change, because `app.js` is the same file. No new version number is needed. A push still builds a beta APK, with the same app in it.
- **Test:** `node tools/build/app-js.cjs --check`, `git diff --stat app.js` (must be empty), and the node tests.
- **If the splitter stops:** a heading it looks for has changed since 2.45.88. Correct those words in its list. It writes nothing until all parts fit.
- **Other sessions:** a patch made against `app.js` still applies to `app.js`. Apply it there, find the part with `--where`, make the same edit in the part, then run `--check`.

### Move 3: `README.md` and `CLAUDE.md`

- **Do:** split them as section 8 says.
- **Changes together:** three tests read these files. `regression-suite-intact` needs "Regression rules" in `CLAUDE.md`. `link-every-link-has-a-test` needs the `## Data links` block with its command. `satellite-tomtom-closeups` needs the heading `## Satellite: Esri with TomTom close-ups (beta 7.60)` in `CLAUDE.md`, and "beta 7.60 / 2.45.61", "Map use" and "v2.43.12" in `README.md`. Keep those words there and no test changes.
- **Users:** see no change. A push of only `.md` files builds no APK.
- **Test:** those three files, then ask a new session a question about the ODN and see that it loads the ODN notes.

### Move 4: the `app/` folder

The largest move for the repository, and none for users: every address stays the same.

**First, in a push of its own, make the workflows accept both layouts.** They must be the same on `beta` and `main`, and the website is always built by `main`'s workflow, also for `beta`. If GitHub refuses the push of a workflow file, the owner uploads it.

In both APK workflows, after the checkout:

```yaml
      - name: Where the app's files are
        run: echo "APP=$([ -f app/index.html ] && echo app || echo .)" >> "$GITHUB_ENV"
```

The copy step, in place of the long `cp` line:

```bash
mkdir -p build/www
if [ "$APP" = app ]; then cp -r app/. build/www/; rm -rf build/www/sw.js build/www/maps   # as today: neither is in the APK
else cp -r index.html app.js core.js glyphs.js reports.js forms.js tutorial.js dxftpl.js dxf-worker.js dxfpdf.js ocr-worker.js manifest.json icons vendor brand sample build/www/; fi
if [ -f "$APP/org.json" ]; then cp "$APP/org.json" build/www/; echo "org.json included"; fi
```

Also in both: `readFileSync('sw.js'` becomes ``readFileSync(`${process.env.APP || '.'}/sw.js` ``; `../sw.js` becomes `"../$APP/sw.js"` (two places); the last step's `sw.js` becomes `"$APP/sw.js"`; and `paths-ignore` gets `'app/maps/**'`.

In `deploy-site.yml`:

```bash
from() { [ -f "$1/app/index.html" ] && echo "$1/app/" || echo "$1/"; }
rsync -a --exclude '.git' --exclude '.github' --exclude 'site' --exclude 'beta-src' --exclude '*.pmtiles' --exclude 'tests' "$(from .)" site/
if [ -f "$(from beta-src)index.html" ]; then mkdir -p site/beta; rsync -a --exclude '.git' --exclude '.github' --exclude '*.pmtiles' --exclude 'tests' "$(from beta-src)" site/beta/; fi   # keep the sed and echo lines that follow today
```

**Then the move:**

```bash
mkdir app && git mv app.js core.js glyphs.js reports.js forms.js tutorial.js dxftpl.js dxf-worker.js dxfpdf.js ocr-worker.js \
  index.html sw.js manifest.json org.json icons brand sample maps vendor app/
python3 -I tools/build/move-to-app.py     # Appendix D: the paths in tests/ and tools/
```

- **Changes together:** in `tests/run_all.py`, `GESAA_APP` and the folder it serves become `REPO/app`; the Python tests that look for the app by themselves; the Python tools that write into the app (`tools/fonts/build.py`, `tools/meter-reader/`, `tools/landmark-icons/`, `tools/cef-template/`); the paths in `CLAUDE.md`, `.claude/rules/` and `tests/README.md`; and in `CLAUDE.md` the rule "A new app file is added in three places", which becomes one place: `SHELL` in `sw.js`.
- **Test:** the whole suite, then compare the built APK's file list with the one before: it must be the same.
- **[tried]** The script changed 230 test and tool files, one path at a time. Of 953 node tests, 950 passed at once. The other 3 named the folder in an unusual way, and passed after a hand correction: `link-every-link-has-a-test`, `one-word-for-sync` and `odn-sheets-changed-by-hand`. The APK copy step gave the same 133 files with the same contents.
- **[reasoned]** The workflows themselves, `run_all.py` and the browser tests were not run.

### Move 5: our own code out of `vendor/`

```bash
mkdir -p app/modules && for d in cableid cef cmd fonts globe icons odn projfold satclose splice synth; do git mv app/vendor/$d app/modules/$d; done
python3 -I tools/build/move-own-code.py   # Appendix E: every place the paths are written
```

- **Changes together, all found by the script:** `SHELL` in `sw.js`; the script tags of `index.html`; `importScripts` in `dxf-worker.js`; paths in `app.js` (through `src/app/`), `core.js` and `dxfpdf.js`; `../pdf-lib/` in `cef.html`, which becomes `../../vendor/pdf-lib/`; the tests; the tools.
- **A hidden one the script also does:** `app.js` allows `fontdata.js` and `gefonts.js` by the hash of their text (Content-Security-Policy). Their text holds paths, so their hashes change, and `PAGE_SCRIPTS` in `src/app/010-…` has to follow. **[tried]** Without it, `page-runs-only-its-own-scripts` fails.
- **Two more to look at:** in the splicing part of `app.js`, `vendor/cef/${n}.js` is built from a list of names. In `gefonts.js`, `BASE` is the fallback folder of the fonts.
- The script changes `src/app/` and `app.js` alike. `node tools/build/app-js.cjs --check` confirms it.
- Empty `VENDOR_OURS` in `tests/structure.test.cjs`. From then on nobody can put our code back there.
- **Users:** the addresses of these files change. See section 6.
- **[tried]** After Moves 2 and 4: 241 files, 657 places. Results in section 7.

### Move 6: the styles out of `index.html`

- **Do:** the `<style>` block becomes `app/css/app.css`. Put `<link rel="stylesheet" href="css/app.css">` at the same place: after `leaflet.css` and before `globe.css`, because the order decides which style wins.
- **Changes together:** `SHELL` in `sw.js`.
- **Test:** the structure and offline tests, the whole suite, and a look at each main screen in light and dark, on a phone and on a computer.
- **[tried]** `index.html` goes from 4,774 to about 2,490 lines. The styles use no file paths and no `@import`, so nothing in them has to change. How the screens look was not checked.

### Move 7: the sheet script, then piece by piece

- Copy the script in use to `sheet/PoleCam-online-sheet.gs`, with a test that it equals the newest numbered file.
- After this there is no more big move. When a feature is changed, move its screen-free logic from its part to `app/modules/`, with a node test.
- **Optional, only if they become a burden:** `dxftpl.js` and `splice.js` can be split and joined the same way as `app.js`.
- **Not worth it now:** moving the nine scripts at the top of `app/`. `dxftpl.js` alone is named in 90 test files, and the workers find their files by address.

---

## 6. Phones, the APK and saved projects

- **Saved projects are not touched by any move.** The browser keeps them by site address, and the APK by its app ID. Neither changes. No move touches the saved data's names (`polecam`, `polecam-beta`).
- **Website and installed web app:** a new version downloads whole into its own copy, waits, and is taken with one reload. The version in use keeps answering from its own copy until then. **[tried]** The two real `sw.js` files (today's, and the one after Moves 4 to 6) were run one after the other on a pretend phone in Node. The old version kept all its files while the new one waited, and the new one had every file after.
- **The one gap [tried]:** a second tab left open on the *old* version, after another tab took the new one, asks for old addresses that are gone. The app already handles this: that tab loads again when nothing is open in it, and says so when something is. For Moves 5 and 6, still say in the release note: close other G-eSAA tabs.
- **APK:** nothing changes until the user installs the new APK. It carries all its own files, so old and new addresses never meet. **[reasoned]**

---

## 7. What was tested

Without a browser, on separate copies. There was no browser here, so none of the browser tests (`*.spec.cjs` and the Python ones) ran.

| Check | Result |
|---|---|
| Today's repository, `node --test tests/*.test.cjs tests/regression/*.test.cjs` | 958 of 958 |
| Move 1, the guard on today's files | Passes, and fails when it should |
| Move 2, split and join | Same file, byte for byte |
| Move 4 | 950 of 953 at once, the last 3 after a hand correction |
| Moves 1, 2, 4, 5 and 6 together (6 by hand, the rest with the scripts below, on a fresh copy) | 965 of 965: the 958 and the guard's 7 |
| Phone update from today's version to Moves 1 to 6 without 3 | Complete, see section 6 |

Moves 3 (documents) and 7 (sheet script) were not tried.

**Still to be done at each move:** the whole suite with its browser tests, a real phone, a real APK build and the real workflows.

---

## 8. `CLAUDE.md` and `README.md`

### `CLAUDE.md`: what every session needs

Keep: the branches, the steps, the rules, "One standard on every network type", the regression rules, the first three points of Data links (with its command), the version rule of Offline, the headings that tests look for, and a short "Where things are" table. Under 200 lines.

Move the rest, word for word, to `.claude/rules/`. Each file starts with the paths it is for, so it loads only when Claude opens one of them [3]:

```markdown
---
paths:
  - "app/modules/odn/**"
  - "src/app/470-*.js"
  - "src/app/480-*.js"
---
```

| Rules file | Sections of today's `CLAUDE.md` | For |
|---|---|---|
| `odn.md` | ODN (FTTH) planning; the ODN points of Data links | `modules/odn`, parts 470, 480 |
| `splicing.md` | Splicing drawings that can be followed; Automatic closures; Work in progress | `modules/splice`, parts 190, 590, 600 |
| `cef.md` | CEF plan edits; the two fix lists (17 and 18 Dec: they are about the CEF plan) | `modules/cef`, part 580 |
| `drawing.md` | The template's fonts; Drawing ids; Photos on the Drawing; The As-Built's plan is the As-Plan's | `dxftpl.js`, `dxfpdf.js`, `modules/fonts`, parts 100 to 160 |
| `sharing.md` | Shared projects: never merged | parts 340, 410, 500, 550 |
| `projects.md` | Project folders (both); Projects pane; Edit project details | `modules/projfold`, parts 320, 330, 570 |
| `admin-sheet.md` | Admin, invites, lists; Vendors, admins and the online sheet | parts 440 to 460, 510, 540, `sheet/` |
| `globe.md`, `satellite.md` | Globe; Satellite | `modules/globe`; `modules/satclose`, part 060 |
| `offline.md` | Offline | `sw.js`, `index.html`, part 010 |
| `interface.md` | Interface review; Navigation; Gallery button; Photo viewer; Zoom | `index.html`, `css/`, `modules/cmd`, parts 040, 050 |

Do not use `@file` imports for this: they load together with `CLAUDE.md`, so they save nothing [3].

### `README.md`: for a person who is new

What G-eSAA is, how to run, test and release it, the folder table, and "What changed" for the newest release. The rule that a changed behaviour is named in the README's "What changed" stays as it is. When a new release is added, the one before it moves to `docs/changelog/`, one file per version line (`2.45.md`, `2.44.md` …).

**As done in Move 3:** how to use and set up the app (the online sheet, the APK's keys, acceptance, map packs) went word for word to `docs/GUIDE.md`, which this guide had not named. The releases before 2.45 are in two files: `2.42.md` and `2.0-to-2.41.md`.

---

## 9. Rules for new code

Copy this block into `CLAUDE.md` with Move 2.

1. **Change `app.js` only through `src/app/`.** Edit the part, run `node tools/build/app-js.cjs`, and commit both.
2. **Where does it go?**

   | New code | Place |
   |---|---|
   | A rule or calculation with no screen | `app/modules/<feature>/<name>.js`, with a node test |
   | A screen or button | The part of `src/app/` for that screen |
   | A page of its own | `app/modules/<feature>/`, as `cef` and `splice` |
   | Used by two or more features | `app/modules/cmd/` or a new folder named for what it does |
   | A style | `app/css/app.css`, or the module's own `.css` |
   | Someone else's library | `app/vendor/<library>/`, unchanged, with its licence |
   | A script that only developers run | `tools/<name>/`, with a README |

3. **Common to Core, Access and ODN means one file**, used by all of them.
4. **Sizes.** Aim for under 800 lines. A part may not pass 1,200: the test stops it. A new module should not either.
5. **Names.** Lower case with hyphens, for what it does (`cable-names.js`), never for a release or a date.
6. **Part numbers** give the order in which parts are joined. A new part takes a free number between two others (`365-…`). Functions can be used from any part. A `const` or `let` that runs while the app loads must be in an earlier part than its first use.
7. **A new file that users receive** goes in `SHELL` in `sw.js`. After Move 4 that is the only list.
8. **A new module** follows the pattern in use, so the app, the workers and Node can all load it:

   ```js
   (function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeName = make(); })(typeof self !== 'undefined' ? self : this, function () {
     'use strict';
     return { /* what others may use */ };
   });
   ```

9. **An inline `<script>` in a page** is allowed by its hash (Content-Security-Policy). Avoid new ones. If one changes, its hash changes with it, in `app.js` or in that page.

---

## 10. Do not touch

| What | Why |
|---|---|
| `sw.js` and `index.html` at the top of the published site, with those names | Installed phones look for them there |
| `id`, `start_url` and `scope` in `manifest.json` | They tie an installed web app to its site |
| The app ID `com.marktamse.polecam` (and `.beta`) and the signing key | A new one would be a new app, without the projects |
| The names `polecam…` in storage, links and data files | They are how the app finds saved data |
| The repository's name and `/beta/` | They are part of the site's address |
| The texts `<script src="core.js"></script>` and `<script src="app.js"></script>` in `index.html` | The APK workflows search for exactly these words |
| `window.__gesaaUp = true` as the last line inside `app.js` | The start check reads it. It is in the last part, `610-…` |
| `tests/regression/` and `REQUIRED.txt` | Every fix the owner was shown is locked there |
| Third-party files in `vendor/` | They are replaced whole, never edited |

---

## 11. Choices that are the owner's

1. **May Move 4 change the paths inside about 230 test and tool files, regression tests included?** Only paths change. Nothing is loosened. Without it, the app stays at the top of the repository, and Moves 1, 2, 3, 6 and 7 can still be done.
2. **When to start.** Each move needs a quiet moment with no other beta in work.
3. **Whether older release notes may leave `README.md`** for `docs/changelog/`.

---

## 12. Sources

Read on 31 Dec 2026.

1. Capacitor, Configuration, `webDir`: https://capacitorjs.com/docs/config
2. web.dev, Learn PWA, Service workers (place and file name): https://web.dev/learn/pwa/service-workers
3. Claude Code, How Claude remembers your project (size, rules by path, imports): https://code.claude.com/docs/en/memory
4. MDN, `import` (read-only bindings): https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import
5. Vite, Static asset handling (hashed names, `public`): https://vite.dev/guide/assets

"Only other people's code in `vendor/`" and "small files by feature" are common practice, not one official rule.

---

## 13. The parts of `app.js`

The size is in lines, in 2.45.88. Some parts hold more than their name says: the code was written by release, so neighbours are not always about one subject. Move functions to a better part only later, one small commit at a time.

| Part | Lines | Part | Lines |
|---|---|---|---|
| `010-start-one-window-log` | 119 | `320-projects-list` | 204 |
| `020-settings-store` | 337 | `330-project-folders` | 953 |
| `030-phone-database` | 166 | `340-deleted-and-received-projects` | 717 |
| `040-screen-helpers` | 550 | `350-export-screen` | 501 |
| `050-sheets-photo-viewer` | 391 | `360-export-checks` | 863 |
| `060-map-tiles` | 209 | `370-plan-template` | 1,106 |
| `070-map-packs` | 569 | `380-template-admin` | 450 |
| `080-main-map` | 328 | `390-roads-vicinity-plan-job` | 920 |
| `090-pull-off-cross-over` | 197 | `400-boq-as-built-figures` | 568 |
| `100-drawing-preview` | 912 | `410-open-files-restore` | 357 |
| `110-drawing-paint-plan` | 425 | `420-acceptance-exports` | 385 |
| `120-drawing-select-move` | 937 | `430-settings-screen` | 492 |
| `130-drawing-toolbar` | 973 | `440-users-company-list` | 1,041 |
| `140-drawing-commands-changes` | 601 | `450-invites-approvals-qr` | 810 |
| `150-drawing-canvas` | 727 | `460-permissions` | 241 |
| `160-plan-style` | 696 | `470-site-details-network` | 316 |
| `170-reference-kmz` | 417 | `480-odn-map` | 1,043 |
| `180-cables-on-the-route` | 1,099 | `490-sites-as-built` | 606 |
| `190-cables-drawing-joining` | 850 | `500-sharing` | 279 |
| `200-route-edit` | 423 | `510-admin-screens` | 691 |
| `210-street-view` | 238 | `520-offline-map-screens` | 767 |
| `220-existing-cable` | 499 | `530-log-screen-start` | 85 |
| `230-gps-camera` | 482 | `540-team` | 931 |
| `240-id-reader` | 686 | `550-team-mailbox` | 1,086 |
| `250-image-processing` | 223 | `560-fixes-per-pole` | 850 |
| `260-record-editor` | 365 | `570-computer-screen` | 395 |
| `270-record-draft-marks` | 889 | `580-cef-plan` | 641 |
| `280-record-boq-details` | 565 | `590-splicing` | 1,047 |
| `290-cleanup-fat-visits` | 612 | `600-plan-links-one-pdf` | 782 |
| `300-survey-record` | 334 | `610-globe-start-end` | 34 |
| `310-records-list` | 249 |  |  |

---

## Appendix A: `tests/structure.test.cjs`

```js
/* The app's files are where the structure says (docs/STRUCTURE.md). Needs no browser: node --test tests/structure.test.cjs
   1. every file in sw.js's SHELL list exists;                 2. every script and style of every page exists and is in SHELL;
   3. every path written in the app's own code exists;         4. every .js, .css and .html of the app is in SHELL;
   5. vendor/ gets no new folder of our own code;              6. the app's top folder gets no new file;
   7. app.js is what the parts in src/app/ make, no part too long (once src/app/ exists). */
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const REPO = path.resolve(__dirname, '..'), APP = fs.existsSync(path.join(REPO, 'app', 'index.html')) ? path.join(REPO, 'app') : REPO;
const rd = (f) => fs.readFileSync(path.join(APP, f), 'utf8'), has = (f) => fs.existsSync(path.join(APP, f));
const git = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '.'], { cwd: APP, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter((f) => f && has(f));
const files = git.filter((f) => APP !== REPO || !/^(tests|tools|src|docs|\.github|\.claude)\//.test(f));
const SHELL = [...new Set(Function(`"use strict"; return (${/const SHELL = (\[[\s\S]*?\]);/.exec(rd('sw.js'))[1]});`)())].map((u) => (u === './' ? 'index.html' : u));

/* The lists below only get SHORTER. To add a file, put it in its folder in modules/, not here. */
const NOT_OFFLINE = ['sw.js', 'vendor/odn/meter.js', 'modules/odn/meter.js']; // (meter.js: the first meter reader; only its test uses it now)
const VENDOR_OURS = ['cableid', 'cef', 'cmd', 'fonts', 'globe', 'icons', 'odn', 'projfold', 'satclose', 'splice', 'synth']; // our own code still in vendor/: empty this list as each one moves
const VENDOR_THIRD = ['leaflet', 'pdf-lib', 'protomaps', 'qr', 'tesseract'];
const TOP = ['app.js', 'core.js', 'dxf-worker.js', 'dxfpdf.js', 'dxftpl.js', 'forms.js', 'glyphs.js', 'index.html', 'manifest.json', 'ocr-worker.js', 'org.json', 'reports.js', 'sw.js', 'tutorial.js'];
const PART_MAX = 1200; // lines

test('1. every file of SHELL is there', () => assert.deepEqual(SHELL.filter((f) => !has(f)), []));

test('2. every script and style of every page is there and in SHELL', () => {
  const bad = [];
  for (const page of files.filter((f) => f.endsWith('.html'))) for (const m of rd(page).matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"#?:]+)"/g)) {
    const f = path.posix.join(path.posix.dirname(page), m[1]); if (!has(f)) bad.push(`${page}: ${m[1]} is not there`); else if (!SHELL.includes(f)) bad.push(`${page}: ${f} is not in SHELL`);
  }
  assert.deepEqual(bad, []);
});

test('3. every path written in our own code is there', () => {
  const bad = [];
  for (const f of files.filter((x) => /\.js$/.test(x) && !/\.min\.js$|leaflet\/|protomaps\/|tesseract\//.test(x))) for (const m of rd(f).matchAll(/['"`]((?:vendor|modules|css|brand|sample)\/[\w./-]*)(\$\{)?/g)) if (!m[2] && !has(m[1])) bad.push(`${f}: ${m[1]}`);
  assert.deepEqual(bad, []);
});

test('4. every script, style and page of the app is in SHELL', () => assert.deepEqual(files.filter((f) => /\.(js|css|html)$/.test(f) && !SHELL.includes(f) && !NOT_OFFLINE.includes(f)), []));

test('5. vendor/ gets no new folder of our own', () => assert.deepEqual([...new Set(files.filter((f) => f.startsWith('vendor/')).map((f) => f.split('/')[1]))].filter((d) => !VENDOR_THIRD.includes(d) && !VENDOR_OURS.includes(d)), []));

test('6. no new file at the top of the app', () => assert.deepEqual(files.filter((f) => !f.includes('/') && /\.(js|json|html|css)$/.test(f) && !TOP.includes(f)), []));

test('7. app.js is what src/app/ makes, no part too long', { skip: !fs.existsSync(path.join(REPO, 'src', 'app')) && 'src/app/ is not made yet' }, () => {
  const dir = path.join(REPO, 'src', 'app'), parts = fs.readdirSync(dir).filter((f) => /^\d{3}-[a-z0-9-]+\.js$/.test(f)).sort(), at = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  assert.ok(['_open.txt', ...parts, '_close.txt'].map(at).join('') === rd('app.js'), 'app.js is not what src/app/ makes: change the part, then node tools/build/app-js.cjs');
  assert.deepEqual(parts.filter((f) => at(f).split('\n').length - 1 > PART_MAX), []);
});
```

## Appendix B: `tools/build/split-app-js.cjs` (Move 2, used once)

```js
#!/usr/bin/env node
/* Used once: cuts app.js into src/app/NNN-name.js. Each part starts at the first line, after the part before it, that begins with
   the words given (two spaces first). It stops, and writes nothing, when one is not found or when the parts do not give app.js back.
   node tools/build/split-app-js.cjs [folder that holds app.js, from the repository's top: '.' or 'app'] */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..', '..'), src = path.join(root, process.argv[2] || (fs.existsSync(path.join(root, 'app', 'app.js')) ? 'app' : '.'), 'app.js'), dir = path.join(root, 'src', 'app');
const PARTS = [
  ["010-start-one-window-log", "/* ((2.45.45, offline) A whole newer v"],
  ["020-settings-store", "/* ================= settings ================= */"],
  ["030-phone-database", "/* ================= IndexedDB ======="],
  ["040-screen-helpers", "/* ================= UI helpers ======"],
  ["050-sheets-photo-viewer", "/* ================= on-screen keyboar"],
  ["060-map-tiles", "/* ================= map tiles (cached"],
  ["070-map-packs", "/* ================= offline map packs"],
  ["080-main-map", "/* ================= main map ========"],
  ["090-pull-off-cross-over", "/* ================= beta 6.9: Pull-of"],
  ["100-drawing-preview", "/* v2.42.24: the Drawing screen's line"],
  ["110-drawing-paint-plan", "/* (beta 7.29, grid moved) The owner ("],
  ["120-drawing-select-move", "/* (beta 7.11, Drawing tools) The owne"],
  ["130-drawing-toolbar", "/** (beta 7.21, editing aids) What an"],
  ["140-drawing-commands-changes", "/** Why a record is not copied ('' : i"],
  ["150-drawing-canvas", "/** A tap on the plan (not in Edit rou"],
  ["160-plan-style", "const setPl = (part, k, v) => { const"],
  ["170-reference-kmz", "/* ================= reference KMZ: HL"],
  ["180-cables-on-the-route", "/* ================= route and spans ("],
  ["190-cables-drawing-joining", "/* ================= v2.42.21: draw th"],
  ["200-route-edit", "/* ================= Grab the cable: a"],
  ["210-street-view", "/* ================= beta 6.7: Street"],
  ["220-existing-cable", "/* ================= (stage 11, existi"],
  ["230-gps-camera", "/* ================= GPS ============="],
  ["240-id-reader", "/* ================= live ID reader =="],
  ["250-image-processing", "/* ================= image processing"],
  ["260-record-editor", "/* ================= point editor ===="],
  ["270-record-draft-marks", "/* ================= v2.21: an unsaved"],
  ["280-record-boq-details", "function renderAttach() {"],
  ["290-cleanup-fat-visits", "/* ================= pin visits: defec"],
  ["300-survey-record", "/* ================= v2.42.17: the rec"],
  ["310-records-list", "/* ================= list ============"],
  ["320-projects-list", "/* ================= projects ========"],
  ["330-project-folders", "/* ================= (beta 7.57) proje"],
  ["340-deleted-and-received-projects", "/* ================= (beta 7.59) Recen"],
  ["350-export-screen", "/* ================= export =========="],
  ["360-export-checks", "/* ================= Poles on no cable"],
  ["370-plan-template", "/* ================= v2.30: the plan d"],
  ["380-template-admin", "/* ================= (stage 11, templa"],
  ["390-roads-vicinity-plan-job", "$('tplMake').addEventListener('click',"],
  ["400-boq-as-built-figures", "/** v2.37: the vicinity picture in gre"],
  ["410-open-files-restore", "$('doPhotos').addEventListener('click'"],
  ["420-acceptance-exports", "/* ================= acceptance export"],
  ["430-settings-screen", "/* ================= settings ================= */"],
  ["440-users-company-list", "/* ================= you + company lis"],
  ["450-invites-approvals-qr", "const invPost = (body) => cloudRequest"],
  ["460-permissions", "/* ================= (beta 7.16, Permi"],
  ["470-site-details-network", "const CAT_PURPOSES = { survey: ['As-pl"],
  ["480-odn-map", "/** (beta 7.76, data link 21) The netw"],
  ["490-sites-as-built", "$('odnInfoX').addEventListener('click'"],
  ["500-sharing", "$('addTaskTiles').addEventListener('cl"],
  ["510-admin-screens", "/** Save or send a file: the APK's sha"],
  ["520-offline-map-screens", "/* ================= offline map scree"],
  ["530-log-screen-start", "/* ================= app log screen =="],
  ["540-team", "/* ================= v2.43: Team (Coor"],
  ["550-team-mailbox", "/* ================= v2.43 beta 2: pro"],
  ["560-fixes-per-pole", "/* ================= v2.43 beta 3: fix"],
  ["570-computer-screen", "/* ================= v2.42.27: a pole"],
  ["580-cef-plan", "/* ================= v2.44 beta 4.0: C"],
  ["590-splicing", "/* ================= beta 4.6: Splicin"],
  ["600-plan-links-one-pdf", "/** (beta 7.79, the owner: \"add a opm"],
  ["610-globe-start-end", "/* ================= beta 7.51: Globe,"],
];
const text = fs.readFileSync(src, 'utf8'), L = text.split('\n'), cut = []; let from = 0;
for (const [name, words] of PARTS) { const i = L.findIndex((x, k) => k >= from && x.startsWith('  ' + words)); if (i < 0) throw new Error(`${name}: no line begins with "${words}" after line ${from}`); cut.push(i); from = i + 1; }
const end = L.lastIndexOf('})();'), out = { '_open.txt': L.slice(0, cut[0]).join('\n') + '\n', '_close.txt': L.slice(end).join('\n') };
PARTS.forEach(([name], k) => { out[`${name}.js`] = L.slice(cut[k], k + 1 < cut.length ? cut[k + 1] : end).join('\n') + '\n'; });
for (const [f, t] of Object.entries(out)) if (f.endsWith('.js')) new vm.Script(t, { filename: f }); // each part reads as JavaScript by itself: no cut inside a function or a comment
const names = ['_open.txt', ...PARTS.map(([n]) => `${n}.js`), '_close.txt'];
if (names.map((n) => out[n]).join('') !== text) throw new Error('the parts do not give app.js back');
if (fs.existsSync(dir)) throw new Error('src/app/ is already there');
fs.mkdirSync(dir, { recursive: true }); for (const n of names) fs.writeFileSync(path.join(dir, n), out[n]);
const sizes = PARTS.map(([n]) => [out[`${n}.js`].split('\n').length - 1, n]).sort((a, b) => b[0] - a[0]);
console.log(`${PARTS.length} parts, the same app.js byte for byte. Largest: ${sizes.slice(0, 3).map(([k, n]) => `${n} ${k}`).join(', ')} lines.`);
```

## Appendix C: `tools/build/app-js.cjs`

```js
#!/usr/bin/env node
/* Joins src/app/_open.txt, src/app/NNN-name.js (in name order) and src/app/_close.txt into app.js. Nothing is changed or shortened.
   node tools/build/app-js.cjs             writes app.js
   node tools/build/app-js.cjs --check     fails when app.js is not what the parts make
   node tools/build/app-js.cjs --where N   the part and line that line N of app.js comes from (for an error in the app log) */
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..', '..'), dir = path.join(root, 'src', 'app');
const out = path.join(root, fs.existsSync(path.join(root, 'app', 'index.html')) ? 'app' : '.', 'app.js');
const files = ['_open.txt', ...fs.readdirSync(dir).filter((f) => /^\d{3}-[a-z0-9-]+\.js$/.test(f)).sort(), '_close.txt'];
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8'), text = files.map(read).join('');
const [what, line] = process.argv.slice(2);
if (what === '--where') {
  let n = +line;
  for (const f of files) { const k = read(f).split('\n').length - 1; if (n <= k || f === '_close.txt') { console.log(`src/app/${f}:${n}`); break; } n -= k; }
} else if (what === '--check') {
  const same = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === text;
  console.log(same ? 'app.js is what src/app/ makes' : 'app.js is NOT what src/app/ makes: change the part, then run node tools/build/app-js.cjs'); process.exitCode = same ? 0 : 1;
} else { fs.writeFileSync(out, text); console.log(`app.js written from ${files.length - 2} parts`); }
```

## Appendix D: `tools/build/move-to-app.py` (Move 4, used once)

```python
"""The paths in tests/ and tools/ after the app moved into app/ (docs/STRUCTURE.md, Move 4). From the repository's top: python3 -I tools/build/move-to-app.py
The tests show what it missed: a test that names the folder in an unusual way is corrected by hand."""
import re,subprocess
APP=r"(?:app|core|glyphs|reports|forms|tutorial|dxftpl|dxf-worker|dxfpdf|ocr-worker|sw)\.js|index\.html|manifest\.json|org\.json|(?:icons|brand|sample|maps|vendor)"
OUT=r"(?:tests|tools|\.github|README\.md|CLAUDE\.md|MAP-PACKS\.md)"
fs=[f for f in subprocess.check_output(['git','ls-files','tests','tools'],text=True).split('\n') if f.endswith(('.cjs', '.js')) and not f.startswith('tools/build/') and f != 'tests/structure.test.cjs']
n=0
for f in fs:
    t=o=open(f,encoding='utf8').read()
    up=f.count('/')           # dirs up to the repo root
    dd="'"+"/".join(['..']*up)+"'"; dl=", ".join(["'..'"]*up)
    # 1 require('../../vendor/..') and '../../app.js'
    t=re.sub(r"(['\"`])((?:\.\./){%d})(?=(?:%s)(?:['\"`/]))"%(up,APP),r"\1\2app/",t)
    # 2 __dirname, '..', '..', 'vendor'...
    t=re.sub(r"(__dirname, *(?:%s|%s), *)(?=['\"](?:%s)['\"/])"%(re.escape(dl),re.escape(dd),APP),r"\1'app', ",t)
    # 3 the root itself: path.resolve(__dirname,'..','..') -> app
    t=re.sub(r"(path\.(?:resolve|join)\(__dirname, *(?:%s|%s))\)"%(re.escape(dl),re.escape(dd)),r"\1, 'app')",t)
    # 4 what is not the app: back out of app/
    if t!=o:
        t=re.sub(r"(path\.(?:join|resolve)\((?:\w+\.)?(?:root|ROOT|REPO|repo), *)(?=['\"]%s)"%OUT,r"\1'..', ",t)
        t=re.sub(r"\b((?:rd|src|read|R\.src|H\.src|txt|file)\(['\"])(?=%s)"%OUT,r"\1../",t)
        open(f,'w',encoding='utf8').write(t); n+=1
print(n,'files changed')
```

## Appendix E: `tools/build/move-own-code.py` (Move 5, used once)

```python
"""Our own folders from app/vendor/ to app/modules/: every place their paths are written (docs/STRUCTURE.md, Move 5). Run once, after the git mv,
from the repository's top: python3 -I tools/build/move-own-code.py"""
import base64,hashlib,re,subprocess
OWN="cableid|cef|cmd|fonts|globe|icons|odn|projfold|satclose|splice|synth"
fs=[f for f in subprocess.check_output(['git','ls-files','--cached','.'],text=True).split('\n') if f and f.rsplit('.',1)[-1] in('js','cjs','html','css','py','yml','json','txt') and '.min.' not in f and '/results/' not in f and not f.startswith('tools/build/') and f != 'tests/structure.test.cjs' and not f.startswith('.github/')]
import os
n=k=0; H={}; sha=lambda x:'sha256-'+base64.b64encode(hashlib.sha256(x.encode('utf8','surrogateescape')).digest()).decode()
for f in fs:
    if not os.path.exists(f): continue
    t=o=open(f,encoding='utf8',errors='surrogateescape',newline='').read()
    t,a=re.subn(r"\bvendor(\\?/)(?=(?:%s)(?:\\?/|['\"`]))"%OWN,r"modules\1",t)
    t,b=re.subn(r"(['\"])vendor\1(, *['\"](?:%s)['\"/])"%OWN,r"\1modules\1\2",t)
    c=0
    if f.startswith('app/modules/'): t,c=re.subn(r"\.\./(pdf-lib|leaflet|qr|protomaps|tesseract)/",r"../../vendor/\1/",t)
    if t!=o and f.startswith('app/modules/fonts/'): H[sha(o)]=sha(t)   # app.js allows the two font scripts by the hash of their text
    if t!=o: open(f,'w',encoding='utf8',errors='surrogateescape',newline='').write(t); n+=1; k+=a+b+c
for f in fs:
    if not (f=='app/app.js' or f.startswith('src/app/')): continue
    t=o=open(f,encoding='utf8',newline='').read()
    for a,b in H.items(): t=t.replace(a,b)
    if t!=o: open(f,'w',encoding='utf8',newline='').write(t); print('hashes of the font scripts:',f)
print(n,'files',k,'places')
```
