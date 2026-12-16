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

## Shared projects: never merged (7.57)

The owner (14 Dec): "two users' edits are never merged." Keep these when changing a share, a backup, the team mailbox or the travel lists:

- **One way in.** A shared file, a backup, a team mailbox item and the sample project all go through `restoreMeta` after the user chose (`openAsk`): **Replace** (`deleteProjectNow`, then the file's project exactly as sent; this phone's own share numbers, team and folder stay), **Keep both** (`bothName`: "<name> (from <sender>)", with `idsApart` giving the copy its own record and photo ids), or a new project (**Open**). `restoreMeta` refuses a name already here with no choice. Nothing puts two copies together: no newer-record-wins, no route or Drawing merge (`drwTake` takes the sender's Drawing as it came). Never add a merge path back.
- **Every send is whole.** `bundleZip` (Share, the team mailbox, the test hooks) always writes the whole project with every photo its plans use; the update number only says "update N". A changes-only file from an app before 7.57 is refused with its message (`Only the changes`), never applied. Sync brings in fix lists, Accept and notes only; a project waits in Projects for the choice.
- **What travels.** A field of a project's meta travels when it is in `DRW_SH`, `DRW_PRJ` or `LOOK_EXP` (or is in the file itself); what stays on the phone on purpose is listed in `tests/regression/fields-that-must-travel.test.cjs` (`PHONE_ONLY`, `EXP_PHONE_ONLY`) and removed by `shareMeta`. A new meta field goes in one of them, or the test fails.
- **The template, its logo and the CEF template** go in the file once each by hash (`tplOut`: `tpl/<hash>.dxf`, `tpl/logo-<hash>.*`, `tpl/cef-<hash>.dxf`) and are kept for that project only on the other phone (`tplTake`; `~tplshare:`, `~logoshare:`, `~ceftplshare:` in `packs`; `tplSweep` drops them when no project uses them). Another company's plan with no logo prints none.
- **What a file holds is said before it is opened**, the same fields for one project and for each project of a file of several (`fileHolds`, `holdsText`, `holdsLine`).
- **Version lock:** a file from a newer G-eSAA (or, on a Beta phone, a newer beta) is refused: "Update G-eSAA first" (`fileNewer`, `fileLocked`).
- **The splicing details and the CEF plans** of a file are taken as it holds them (`spliceTake`, `cefTake`), never put together part by part with this phone's. `spliceChanged` and `cefChanged` stay: the team mailbox uses them to say what changed.
- **An older update after a newer one** from the same sender (`meta.recv`) is said in the question before Replace; it is not refused.
- **Tests that bring a teammate's project in answer its question:** the team mailbox with `dl(pg, …, choose='Replace' | 'Keep both' | 'Cancel')` (header of `tests/regression/v243/t2433c.py`), a shared file with `#sharedInput` and the button by its exact text (the highlighted button of "… is already on this phone" is Keep both, not Replace). No test expects Sync or Check to bring a task or an update in.
- **Tests:** `tests/regression/share-replace-keepboth.*`, `team-mailbox-put-two-copies-together.spec.cjs`, `update-by-date-drops-photos.spec.cjs`, `version-lock-newer-file.spec.cjs`, `share-summary-single-and-bundle.test.cjs`, `fields-that-must-travel.test.cjs`.

## Project folders (7.57)

The owner (13 Dec): folders in Projects (new, rename, delete; folders in folders; drag, Cut and Paste, Move to folder…). Logic with no screen: `vendor/projfold/projfold.js` (`GeProjFold`); the rows in both lists (Projects and the computer's Projects pane) in `app.js` (`pf…`).

- **On this phone only:** `S.projFolders` and `S.meta[project].folder`. A share never carries a folder; a backup does (`pfPath`), so a restore makes them again.
- **A project's name and records are never touched** by a folder. **Deleting a folder never deletes a project**: what it holds moves up one level.
- Search finds projects inside closed folders and says where each is. Nothing of a name goes to the app log.
- **Tests:** `tests/regression/project-folders.test.cjs`, `tests/regression/project-folders.spec.cjs`.

## The template's fonts (7.57)

The owner (14 Dec): "The template is the reference: the on-screen Drawing and the exported plan PDF must show text the way the template DXF's text styles define it." Keep these when changing `dxfpdf.js`, the Drawing or Text format:

- **One font map:** `vendor/fonts/gefonts.js` (`GeFonts.look`), with the measures in `vendor/fonts/fontdata.js`. The plan PDF (`dxfpdf.js`), the Drawing (`txt()` in `drwPlanPaint`) and Text format all ask it; never a second table, and never stretch a text to a width again. An SHX text is Hershey strokes (`GeFonts.hText`), with the same words as invisible text in the PDF.
- `GeFonts` loads before `dxfpdf.js` (`loadScript` in `app.js`, `importScripts` in `dxf-worker.js`); `dxfpdf.js` loaded alone (a test, a tool) reads the two scripts itself.
- **A font file added or changed:** a new folder (`f1` → `f2` in `fontdata.js`), every file in `SHELL`, its licence in `vendor/fonts/README.md` and `vendor/fonts/licences/`. Never bundle a font whose licence was not read. Liberation Sans Narrow is not bundled.
- **The Drawing:** `txt()` in `drwPlanPaint` draws with `GeFonts.css(face)` once the face is loaded (`GeFonts.has`), at its own width; an SHX text as `GeFonts.hText` strokes. Test hooks: `__polecam.drwFonts()`, `__polecam.drwFontNote(on)`.
- **A font problem never stops an export:** it falls back and is named in `pdf.report.fontFail`. A font the app does not carry is said once per template (`S.fontSaid`): a note on the Drawing, a line in Administration's template check; only the fonts the texts use.
- **Tests:** `node --test tests/plan-fonts.test.cjs tests/plan-fonts.spec.cjs tests/regression/*font*`.

## Drawing ids (7.57)

- A cable label's id is `cab:RUN n|a|b` or `cab:LINE i|a|b`, never its words (C9); a street name's is `road:<NAME>@E,N`, the middle of its sheet, never a sheet number (C3). When an id's form changes, the builder renames old ids (`keysNow`, `idsRename`, the step-12 pre-pass) and says so in `report.idsMoved`; the app renames its stores once (`drwIdsMove` in `drwPhGo`). Keep both, and a test with ids of before.
- **Tests:** `tests/regression/street-name-sheet.*`, `tests/regression/cable-label-type.*`, `tests/regression/every-kind-turn-prints.test.cjs` (it follows `report.idsMoved`).

## Interface review (7.58)

The owner's interface review (15 Dec, fixes B1 to B7). Keep these when changing the profile, the defect form, the map's strip and buttons, New project or the styles:

- **First use in two steps** (`pfStepNow`, `pfStepShow`): step 1 "Join your company" only on first use with no company list, no invite or key and no company fixed; an invite already here starts at step 2; opened from Settings, the one form. The one who sets up a new organisation opens `#pfCreateBox` on step 1, then types the details (tests do it in that order). Field errors go under each field (`pfErrs`); `#pfErr` keeps the invite, server and admin messages.
- **A defect's severity is chosen, never assumed** (`defDraft.sev` starts `''`): Add and Save add nothing until Note, Minor or Major is chosen. `#defSevSel` stays in the page, hidden, in step with the buttons both ways. The codes (`SEV_CODE`: N, D, MD) stay in every export.
- **Fixed without a photo needs a reason** (`noPhotoReason`, 300 characters at most), kept with the item wherever `fixedBy` goes, cleared by Undo fixed, a rejection or a later fix photo.
- **Find is `#findBtn` on the top bar**; on a phone `#drawBtn` shows only where `drawOn()` (As-Plan, As-Built) and always says Drawing. The computer layout is as it was.
- **The map strip** (`#mapSummary` is a `div`): "Next: <step>", one line, `#sumStep` (runs the step as Projects' Next), `#sumRecords`; no step count. Tests open Records with `#sumRecords`.
- **New project**: `#npCat` and `#npPurpose` stay as see-through selects (`select.vh`), in step with the cards and chips, so `select_option` still works; errors under each field.
- **Text size**: a new install starts at Normal (1.0); a phone updated with no size chosen keeps 0.9. On the field screens text at least 13px and buttons and chips at least 44px tall (the B7 block at the end of the style in `index.html`). **Outdoor** look: `data-look="outdoor"` on top of Light.
- **Tests:** `tests/ui-join-order`, `ui-defect-severity`, `ui-cleanup-nophoto`, `ui-map-buttons`, `ui-next-step`, `ui-newproj-errors`, `ui-text-size` (`.spec.cjs`).

## Admin, invites, lists, delete and the splicing logo (7.59)

The owner's second interface review (15 Dec). Keep these when changing Admin settings, invites, the dropdown lists, Delete or the splicing details' title block and DXF (the logo: the owner, 16 Dec):

- **Admin settings opens on Admin home** (`#admHome`, after the PIN): six rows (`admGoPeople`, `admGoLists`, `admGoLook`, `admGoRules`, `admGoApprove`, `admGoSetup`: People and invites, Dropdown lists, Company look, Field rules, Approve a request, Setup), each a page made of the same groups and ids as the one long page (`data-admpg` on each `#admMain > .group`, `admShow`, `ADM_PG`). **All settings on one page** (`#admAll`) shows every group folded as before; the tests (`ADM_OPEN_JS`, the admin helpers) use it. A new list and the migration keep the one page. Send to all phones is `#admSave` (in `#admBar`, which counts `admChanges()`); leaving Admin home or All settings on one page with changes asks (`admBackStays`; for the older Python tests `ADM_OPEN_JS` answers Discard on All settings). The screens and the tutorial (its chapter too) say "Admin settings", never "Administration"; the ids keep `adm…`.
- **One kind of invite** (`invNew()`: sheet v2.43.10, `sheetV10`): the sheet-kept `#i=` link with its QR code, 1, 7 or 30 days, stoppable in the app (`qrStop`, People and invites, Your open invites). A coworker only invites to their own company; only the admin staff invite carries the admin key. Old links (`#j=`, `ci=`, older `#i=`) still open. With an older sheet the 7.57 invites stay.
- **The dropdown lists** (`boqList`, `detailItems`, `LIST_NAMES`): the sheet's Lists tab (`sheetList`: only from this company list's own sheet), else the company list's, else the built-in ones; kept on the phone (`S.cloud.lists`) for offline. A record keeps its value when it is no longer a choice. The sheet's lists are read only when they changed (`ls=1`, `lh`). The same tab holds the inspection types (`inspList`, `inspFor`: a project keeps the types it ticked), the extra pole prefixes (`sheetPrefixes`, read by `poleTypes()`; a record keeps `typeP`) and the deficiency checklist, a column `Deficiency: <category>` each (`defChecklist`, `defSrc`; read it, never `pol().defects`, where a defect is offered). Their caps are the company list's (`LIST_CAP`, `DEF_CAP`, and the script's `LIST_DEFS`, `DEF_*`): keep the app's and the script's the same.
- **Delete goes to Recently deleted for 7 days** (`binDelete`, `binKeep`: the project's `bundleZip` in `packs` under `~bin:`, its phone-only parts `BIN_OWN` and folder kept beside it; Undo `#binUndo`, Restore, Empty now `#binEmpty`, `binSweep` at start). Replace (a share or backup over a project) doesn't go there. The offline map packs are the phone's, not a project's: Delete leaves them, so nothing of them is kept. Something new kept with a project goes in `bundleZip` (or `BIN_OWN`), or Restore loses it.
- **Splicing details: every point's words are pieces** (the owner, 16 Dec: an ODF's name is picked on its own, as every ODF's): its name `lbl:<id>:n`, its details `:r`, each connection's line `:c.<far end>`; the whole `lbl:<id>` is their group. An end off the map has the id `off:<pole>` (a `:` in it): read a part's key with `Splice.partParse` (`UIcore.pkOf`, `grpOf`), never by splitting it on `:`. An edit saved on `lbl:off:<pole>` (its words were one part before 7.59) acts on the group. Test: `tests/regression/splice-odf-name-picked-alone.spec.cjs`.
- **The sheet script is v2.43.10** (`tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.10.gs`); the app still works with an older one (v2.43.9 and before: the 7.57 invites, the company list's own lists). Every new cell the script writes from a phone goes through `cellSafe_`.
- **The splicing details print the Company logo** (the owner, 16 Dec: "Same Company logo"): `logoFor` (the project's, else this phone's, none with `logoUse.none`), handed to the page by `splLogo` in `app.js` (`spliceInit`, One PDF) with a JPEG on white for the PDF (`pngToJpeg`). `Splice.logo` keeps only a PNG or a JPEG whose header gives its size. It goes in the title block's lower-left box in place of the name (no logo: the name, as before), as a picture primitive (`k: 'im'`, `box`) that every writer and `primBox`, `xf` and the edits handle; on the page only through `logoInto` (setAttribute), never in markup. No second logo: Settings › Exports and files › Company logo is the one.
- **The splicing DXF is AutoCAD 2000** (AC1015, after the CEF's `toDXF2K`), every one, logo or not: the same layers, colours, DASHED, fonts and places. The logo is an IMAGE linked to `COMPANY_LOGO.png` (or `.jpg`) by its bare name; `Splice.dxfFiles` gives the DXF and the picture, and the DXF button (and the PDF and DXF ZIP) delivers them in one ZIP, to be unzipped into one folder (the owner: "Picture file next to DXF").
- **Tests:** `tests/regression/admin-home.spec.cjs`, `invite-one-kind.spec.cjs`, `sheet-lists.spec.cjs`, `recently-deleted.spec.cjs`; `node tests/regression/v243/sheet/sheet_stub_test_v24310.js`; `tests/regression/splice-company-logo-in-title-block.spec.cjs`, `tests/splice-dxf-r2000.test.cjs`.

## Automatic closures (beta 7.59)

The owner (16 Dec): "the app should detect 2km and 4km limit and ask user to add the dummy nap and closures as this is needed", and "a button that will only appear if there are no dummy box or closures in between fibers limit of 2km and 4km respectively". Keep these when changing the route, the closures, the pole form, the Drawing, the splicing page or the exports:

- **One rule** places the boxes: `cloPlaces` in `app.js`, the one caller of `C.along.clo` (core.js), used by the Route check (`routeAdvice`), the ask (`cloNeed`) and the notes. Along each **new** cable (`R.fib.planned`, never an existing one) as the PMI counts it (`splRunLen`: spans with their allowance, and loops): no more than 2 km of light cable between dummy NAP boxes (`CABLES[k].drum` 2000), 4 km of any other cable between hybrid closures (4000). Never on a pole marked No closure (`boq.cloNo`), a concrete entrance post (`postOf`), a pole with both NAP slots taken (a dummy NAP), or off a pole (an underground cable: its handholes, manholes, service boxes). A RUN with no cable type: "RUN n: cable type not set: closure spacing not checked (set its cable in Route)".
- **Plan style › Automatic closures** (`S.plStyle.aclo.auto`, `#psClo`, under Automatic grounding): On to start with; a style saved before it reads On. Only in an As-Plan (`cloOn`: `svPurpose() === 'As-plan' && !isAcc()`).
- **The app never writes a box by itself: it asks** (`cloText`: "This plan needs 2 hybrid closures (no more than 4 km of 12C cable between closures) at … and 4 dummy NAP boxes (no more than 2 km of light cable between them) at …", Not now / Add them). The bar `#cloBar` after a route change in Route or the Drawing (`routeWrite` → `cloKick`), a record's closure, dummy NAP or No closure changed (`cloRel`), the switch turned On; never over a form, a question, a cable being drawn or the Splicing details (`cloAskNow` waits). A question (`cloGate`) before the Drawing, the Splicing details, the plan ZIP, One PDF, KMZ, CSV and BOQ: Not now goes on. Not now quiets that same need (`cloQuiet`) until the route changes or the app is opened again. It also offers to take off the app's untouched boxes no longer needed ("Remove them"); never the user's.
- **The button** (`cloBtnLabel`: "Add 2 closures · 4 dummy NAPs", singular for one) only while a box is needed: Route's bar (`#rtCloNeed`), the Drawing's line (`#drawCloNote`, `#drawCloNeed`), the Splicing details (`acloNow` in `vendor/splice/page/panel.js` through `__spliceHost.cloNeed` / `cloAdd`). Hidden, not greyed, when nothing is needed, with the switch Off, on As-Built, PAT/FAT and existing cables. It opens the same ask.
- **Add them** (`cloApply`) writes real records: a closure on the pole (its size `cloAutoSize`, no ID), a dummy NAP in a free slot (`dummyNapIdFor`: its suggested ID, 12C, New), each marked as the app's with a fingerprint of the box as written (`CLO_MARK`: `boq.cloApp`, `napApp`, `nap2App`; `cloPrint`), all as one Undo step (Route's Undo, the Drawing's, the splicing page's) and a bar with Undo. A box changed in any way (ID, size, status, type, the pole moved, splicing work at it: `cloSplTouched`) no longer matches its fingerprint: it is the user's. Its form, the Drawing and the splicing page say "Added by the app (Plan style › Automatic closures)".
- **Undo of Add them, or the user deleting one of the app's boxes** (its form, the Drawing: `FIELD_OFF`, `cloFormMarks`), takes it off and ticks No closure on that pole: the next ask places from the pole before and names it. The places are worked out with the app's untouched boxes left out (`cloNeed`'s virtual pass), so the same route gives the same places.
- **An approved project:** "Add them (this ends the approval)"; nothing written, the approval kept, until then (`changedAfterApproval` once). **Off:** nothing asked, the Route check recommends as before; turning it Off takes nothing off by itself (it offers "Remove them"). **A shared project taken in** is never changed (asking writes nothing). **The app log:** counts only (`clo.ask`, `clo.write`, `clo.undo`): no pole ID, place or name.
- **The splicing page** straight splices at them (`vendor/splice/pipe.js` `strRule`, which now returns early only for an existing cable: a new cable in one piece longer than its distance is said as "A long main uncut"; with the switch On, only where no box can go). The plan notes, the BOQ notes and the plan ZIP's README list the boxes the app added, what is still needed and not added, and what can't be met (`cloNotes`).
- **Tests:** `tests/regression/auto-closures-on-the-plan.test.cjs` and `.spec.cjs`.

## CEF plan edits (7.57)

- **A saved edit of the CEF plan** (`S.lab`, `S.labF`, `S.site.stx`) is keyed by ids (an item's, a point's: `ptIds`, a gate's, a run point's: `r.pi`, a porthole's), never by a place in a list. A new kind of name gets an id key and a migration in `labMigrate` / `stxMigrate`.
- **Every change Edit text or the Sheets can make reaches the DXF and the PDF on the CEF template.** A new field in `GeTxt.KEYS`, `TXTF` or `stxEdit`'s `only` needs its check in `tests/regression/cef-every-text-edit-on-template.test.cjs` (it fails until then).
- A new plan is kept only once something is on it (`cefDrawn`); a project keeps up to 500 CEF plans (`CEF_PLANS_MAX`) and says so when full.
- **Tests:** `node --test tests/cef-drawing.test.cjs tests/cef-template.test.cjs tests/regression/cef-*.cjs` (the specs one file at a time); the letters in every PDF: `tests/regression/characters-print-in-every-pdf.test.cjs`.

## Offline (2.45.45)

The owner: the app must work offline "as per last version loaded", with each user's offline map. Keep these when changing `sw.js`, `index.html` or the map:

- **The APK** carries its own files and never uses `sw.js`. A push changes nothing on an installed APK until its user installs the new APK (same app ID and signing key: the data stays).
- **The website's offline copy (`sw.js`) holds one whole version at a time.** A new version downloads whole into its own copy and is kept only if its `app.js` is the same number as `VERSION`. It then waits until the app takes it (top of `app.js`, as the app starts; or Reload; or, since beta 7.51, by itself when it arrives just after a start, or as the app is come back to, with nothing open: the app then loads again with it, so one reload after a release is enough. Never under an open screen, never twice within a minute). The app's own files (`SHELL`) always come from the copy in use, with a signal or without. Never go back to "internet first, kept file by file": on a weak signal after an update, that ran the page of one version with the code of another and the app did not start (the screen with "v2.15.0", "GPS off", an empty map).
- **`VERSION` in `sw.js` and `APP_VER` in `app.js` are always the same number** (and on beta, the `-b…` part and `APP_BETA`). Otherwise the website never takes the new version. `tests/offline.test.cjs` checks it.
- **The start check:** `index.html` defines `GESAA_START` before the app's scripts and calls it right after `app.js`. `app.js` says it started on its last line (`window.__gesaaUp = true`): keep that line last. If the app does not start, it says so (the reason, Try again, Open anyway).
- **The map:** with no signal, or with signal bars but no map coming (8 s, or the servers not reached), it switches to the offline map where a map pack covers the place (`streetStuck` in `app.js`).
- **Tests:** `node --test tests/offline.test.cjs tests/offline.spec.cjs`.

## Globe (beta 7.51, two views 7.52, large plans 7.53, the balloon 7.54, Copy, Cut and Paste 7.55, photos and backup 7.57)

The owner: a table-top, high-level plan drawn on a computer and handed to the survey contractor as a KMZ. Files: `vendor/globe/globecore.js` (no screen), `globe.js`, `globe.css`. Keep these when changing them:

- **A computer only** (the layout with the Projects pane). On a phone or a tablet nothing of it shows and nothing moves.
- **Two views on a computer, swapped by the small round button under the location button** (the owner, 11 Dec: "the user can swap view same as this was before"). The Globe view: Globe in the middle of the bottom bar, the small camera under the location button, the Layers in the pane, no capture list. The Capture view (`body.gg-cap`): the screen as before the Globe: Capture in the middle (it opens the camera), the capture list above the bottom bar (it opens the records), the small Globe under the location button; the Layers and what the Globe drew are put away (not deleted), Find stays. The two buttons are the same `#captureBtn` and `#ggBtn`, moved by `layout` in `globe.js`. The small camera only swaps the view; an app step that presses Capture itself still opens the camera. The view used last is kept (`S.pane.gcap`); the first time: the Globe view. There is no Records button in either view. The tutorial brings the view that shows what it rings (`GeGlobe.forStep`).
- **The plan is kept apart from the projects**, in its own database on the computer (`polecam-globe`, version 2: the store `kv` for the items, `img` for the pictures). It is never in a share. **Its backup** (beta 7.57, C7): the Layers' menu, Back up the Globe / Restore the Globe from a backup… (one ZIP: `globe/globe.json`, `globe/items/<n>.json` in parts of 1,000, `globe/img/<hash>.<ext>`); and on a computer Back up the project carries the same `globe/…` files, offered again (Keep both, Replace, Cancel) when that backup is restored on a computer (`GeGlobe.backupWith`, `restoreKind`, `restoreOffer`, called from `doBackup` and `restoreInput` in `app.js`). A phone's backups and every share carry none of it. A restored picture is kept only under the hash of its own bytes.
- **Pictures** (beta 7.57, part A): the photos and the pins' own icons inside a KMZ are kept in `img` under the Globe's own key (`gimg:<32 hex>`, the first half of the SHA-256 of the bytes; 8 MB at most; a JPEG, PNG, GIF or WebP by its first bytes); a description names a photo by that key and `safeTree` lets only that key through as a picture (`{ t: 'img', a: { pic } }`); a pin's own icon is `it.ic`. Never fetched: an http picture stays a link, anything else [picture]. Export writes them back into `files/`. A picture is deleted once no item and no copy (Copy) names it (`picForget`, `picSweep`); while pictures are kept or restored (`PIC.hold`, `IMPR`) none is.
- **A polygon's holes** (`it.holes`, rings of 3 places or more) are read, drawn even-odd, hit by parity, taken off its area and exported.
- **The Import box says everything cut or left out** (names, descriptions, extended data, fields, pictures not in the file): counted, the first 3 items named; the app log has the counts only.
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
- Splicing edits (7.57): an edit's key names its cable by the cable's own key and a piece of words by the point its fibers go toward, never by a place in a list (`Splice.partKey`, `Splice.partParse` in `vendor/splice/splice.js`; the page reads keys through `UIcore.pkOf`). A new kind of part gets its key there. Work saved before 7.57 is read once (`Splice.editsNow`, `SplicePipe.keysNow`, the mark `set.ek`). Tests: `node --test tests/regression/splice-*`.
