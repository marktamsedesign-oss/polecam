# Working with Claude on G-eSAA

How a change gets from a Claude session to the testers, and then to the users. Claude follows these steps in every session.

## Where things are

The whole structure: `docs/STRUCTURE.md`. The rules of one area are in `.claude/rules/`; each file loads by itself when a file it is for is opened. **Before changing an area, read its file,** also when only searching led there.

| Rules | About | For |
|---|---|---|
| `odn.md` | ODN (FTTH): network, Auto design, splicing, loss budget, KMZ, and its data links | `app/vendor/odn/**`, parts 470, 480 |
| `splicing.md` | The splicing details of Core and Access, automatic closures | `app/vendor/splice/**`, parts 190, 590, 600 |
| `cef.md` | The CEF plan and what it gives the records, the BOQ and the splicing | `app/vendor/cef/**`, parts 580 |
| `drawing.md` | The plan, its fonts, the Drawing, the As-Built's plan | `app/dxftpl.js`, `app/dxfpdf.js`, `app/dxf-worker.js`, `app/vendor/fonts/**`, parts 100, 110, 120, 130, 140, 150, 160 |
| `sharing.md` | Shares, backups, Replace and Keep both | parts 340, 410, 500, 550 |
| `projects.md` | Projects, folders, tasks, the New project form | `app/vendor/projfold/**`, parts 320, 330, 570 |
| `admin-sheet.md` | Admin settings, invites, vendors, the lists, the Google Sheet script | parts 440, 450, 460, 510, 540 |
| `globe.md` | The Globe | `app/vendor/globe/**`, parts 610 |
| `satellite.md` | Satellite and TomTom | `app/vendor/satclose/**`, parts 060 |
| `offline.md` | The offline copy, the start check, the map with no signal | `app/sw.js`, `app/index.html`, parts 010, 070, 520 |
| `interface.md` | Screens, buttons, text size, navigation, the photo viewer, zoom | `app/index.html`, `app/vendor/cmd/**`, parts 040, 050 |

The history of the releases: `docs/changelog/`. How to use and set up the app: `docs/GUIDE.md`. The sheet script in use: `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.13.gs` (it holds the real sheet's ID: never print that line).

## The branches

| Branch | For | A push to it |
|---|---|---|
| `main` | Users | builds the Android APK and updates the website |
| `beta` | Testers | builds the beta APK, then updates the website's `/beta/` copy |
| `claude/…` | Claude's working branch for one session | builds nothing |

Each Claude session gets its own working branch (its name starts with `claude/`). Changes stay there until the owner says where they go.

A push that changes only `.md` files, `app/maps/`, `tests/`, `tools/` or `.gitignore` builds no APK (so no new release). A push to `main` always updates the website, even then.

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
- After editing any app file, change `VERSION` in `app/sw.js` (see the note at the top of that file) so phones and browsers fetch the new files. Ask the owner which number to use.
- On beta the number appears twice: `VERSION` in `sw.js` (`…-b4.5`) and `APP_BETA` in `app.js` (`'4.5'`, the "BETA 4.5" badge in the app). Change both together. `APP_BETA` is shown only in the beta app, so it can stay as it is on `main`.
- The files in `.github/workflows/` are the same on `beta` and `main` (each workflow runs only from its own branch). A change to one goes to both. If GitHub refuses Claude's push of a workflow file, the owner uploads it on GitHub instead.
- Everything users receive is in `app/`, and nothing else is. A new app file is added in one place: `SHELL` in `app/sw.js` (the website's offline copy). The APK workflows copy the whole folder, and stop if a file of that list is missing.
- Keep usage down: don't read the very large files (`app.js`, `index.html`, `dxftpl.js`, `README.md`) in full. Search them and read only the parts the task needs.
- This repository is public. Never commit the owner's reference drawings, templates or other confidential files; keep notes about them instead. Private test inputs go in `tests/private/`, which `.gitignore` keeps out.

## New code: where it goes (docs/STRUCTURE.md)

The owner accepted the structure guide on 31 Dec 2026. Moves 1 to 4 are done. Until moves 5 and 6, `app/modules/` below is `app/vendor/`, and `app/css/app.css` is the `<style>` block of `index.html`.

1. **Change `app.js` only through `src/app/`.** Edit the part, run `node tools/build/app-js.cjs`, and commit both. `node tools/build/app-js.cjs --where 20000` says which part a line of `app.js` comes from. `tests/structure.test.cjs` fails when the two differ.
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
7. **A new file that users receive** goes in `SHELL` in `app/sw.js`. That is the only list.
8. **A new module** follows the pattern in use, so the app, the workers and Node can all load it:

   ```js
   (function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeName = make(); })(typeof self !== 'undefined' ? self : this, function () {
     'use strict';
     return { /* what others may use */ };
   });
   ```

9. **An inline `<script>` in a page** is allowed by its hash (Content-Security-Policy). Avoid new ones. If one changes, its hash changes with it, in `app.js` or in that page.

## One standard on every network type (beta 7.84). This is a must

The owner, 29 Dec 2026: "Every Common Features on Access/Core Network type must be the same to ODN as well since we do have common standards on the other hand, if ODN network type features must be align to access.core also that means if i change something on the ODN, it should also appear on the other network type. this is true for plan, CEF and splicings. … see to it that the feature is common to both. Access/core network type im already satisfied so if i change something from ODN that is common to both, let me know so that we can finalize first before execution."

A feature is **common** when both kinds of project have it: the map, Route, the plan (Drawing), the CEF plan, the splicing, the records, the exports. In every task:

1. **Look at the other type first.** Before a feature is made or changed, search how the other type does it. The tool, its words, its place and its look are the same; where it can be, it is the same file (the ODN's splicing uses `app/vendor/splice/page/toolbar.js`, `edit.js` and `menus.js` through `app/vendor/odn/spledit.js`; the ways lit are `app/vendor/odn/trace.js` and `app/vendor/splice/link.js` behind one `lkSet`).
2. **Core and Access have it, the ODN does not:** the ODN gets it, in the same change. No question needed.
3. **It is changed on the ODN and is common:** tell the owner what Core and Access would get, as a short list with what each does there now, and **wait for the answer**. Core and Access change only with what is finalized. (The guards `odn-guard-*` and `link-guard-as-built.json` stay as they are; a project that is there keeps its look, a new look is a switch that is on for new projects.)
4. **It is changed on Core or Access and is common:** the ODN follows in the same change.
5. **Tests on both types,** and the README says for each point which types have it.

Finalized on 29 Dec 2026, Core and Access got from the ODN: the **link highlighter** (map, Drawing, splicing), the **boxes on the map** (NAP, Dummy NAP, closure, with their IDs and their menu), **Link along the roads** (Route → New cable), and three looks of the plan as switches in Plan style → **Cables and boxes**: the cable's name between two closures, the boxes inside the road, the cables side by side. Not wanted there: a surveyed pole in place of a proposed one; the Fibers page.

Different on purpose (ask before making them alike): on Core and Access a closure is proposed by its own rules, a cable is a leg; the ODN has LCPs, NAP numbers, the loss budget and Auto design. The ODN's splicing has no **A3 sheets** button and no **Fit** (its drawing is its A3 sheets), and no **Copy** or typed commands (its boxes come from the plan).

## Regression rules (7.57)

The owner: "I want every fix in 7.57 locked by tests that run on every future update." `tests/regression/` holds one file per fix the owner was shown (named after the problem; each starts with what the user saw, the date, the version that fixed it and the rule), listed in `tests/regression/REQUIRED.txt`. `tests/run_all.py` runs them every time (with `--only` too) and fails the run if one is missing, not listed, or skipped.

- Run the whole suite (`python3 tests/run_all.py`, the regression suite included) before every push to `beta` or `main`.
- Never delete, skip or loosen a test in `tests/regression/` to make a change pass (no `.skip`, `.todo`, `skip:`; no line taken out of `REQUIRED.txt`).
- A deliberate behaviour change (the owner asked for it) updates its regression test in the same commit and is named in the README's "What changed".
- A new fix the owner was shown gets its own file in `tests/regression/` and a line in `REQUIRED.txt`.

## Data links

Data moves between the records, the route, the ODN network, the CEF plan, the splicing, the BOQ, KMZ, plan, PDF, As-Built and share. `tests/regression/DATA-LINKS.txt` lists each link with the tests that check it.

- Every update, whatever it changes: `node --test tests/regression/link-*.cjs` before showing the owner, and the whole suite (`python3 tests/run_all.py`) before every push. Tell the owner n of n for the link tests on a line of their own.
- A change that adds or moves data between two of these adds its line to DATA-LINKS.txt and its test `link-<what>.` in the same commit.
- A name, number, size or count shown in two places is read from one source. A test compares the places, not only one of them.
- **An As-Built finds its As-Plan by its records only** (`asbHere`: each record's `fromPlan` is the As-Plan record's id). The name (`asbFrom`, `meta.fromPlan.name`) says which one is meant, and never finds one.
- **Site Name, PLA ID and Serial Number are read in one place, `site3`, and written by `sfPut`:** never read `meta.siteName`, `.plaId` or `.serial` by themselves. A row emptied by hand has its mark, `meta.siteOff` (it travels); it prints nothing.
- **Nothing moves by itself:** what is left behind or does not match is a note with a button and an Undo (`GeOdn.leftBehind`, a splice with no closure, an ODF too small), never a silent change.
- **The rest,** most of it about the ODN, is in `.claude/rules/odn.md`.

## Offline: the version

- **`VERSION` in `sw.js` and `APP_VER` in `app.js` are always the same number** (and on beta, the `-b…` part and `APP_BETA`). Otherwise the website never takes the new version. `tests/offline.test.cjs` checks it.
- The rest is in `.claude/rules/offline.md`.

## Satellite: Esri with TomTom close-ups (beta 7.60)

- It ships **off**: never turn it on anywhere in the repository or in a test's defaults, and never commit a real key (tests use only the made-up `TEST-KEY-0000`).
- The rest is in `.claude/rules/satellite.md`.
