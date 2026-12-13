# Pending regression tests

Releases pushed with only their own tests run, to save usage (the owner, 27 Nov: "push update with minimal test to save usage and for
later regression test (put on record MD)"). Before the next push to **main**, or the next full beta, run what is listed here and then move
the release to **Done** with the results.

Everything up to Beta 7.41 / main 2.45.43 was run in full on 8 Dec (see Done).

## Beta 7.55 / 2.45.56 = main 2.45.56 (on beta 7.54 and main 2.45.55): Globe: Copy, Cut and Paste

The owner (13 Dec): "under Globe, Can you add Copy, Cut and paste function if a layer or a map element is right clicked?", and "push the updated fix on the main and beta with
minor regression test only".

The same change on beta and on main (main without beta's numbers).

1. **Copy**, **Cut** and **Paste** in the menu of a right-click (`clipRows`, `clipTake`, `clipPaste`, `pickedMenu` in
   `vendor/globe/globe.js`; `topsOf`, `copyItems`, `pasteItems` in `vendor/globe/globecore.js`): on a row of the Layers, on a folder, on
   a pin, a path or a polygon on the map, and on one of several picked rows (then for all of them). **Paste** is offered only once
   something was copied or cut: on a folder it goes into it, on an item after it in its folder, on the word Layers or the empty part of
   the pane at the end of the list.
2. **A copy** is taken as the items are at that moment and can be pasted again and again: each time new items with ids of their own,
   the same name, place, look, description and extended data; a folder with all that is in it (it may go into the folder it was made
   from).
3. **A cut** moves the items themselves, once: their rows are faint until then, **Esc** lets them go, a folder never goes into itself
   (said, still cut), pasted where it was cut nothing moves.
4. What was copied or cut is held only while the app is open: not kept on the device, not the computer's clipboard, nothing in the app
   log but how many. No keys (Ctrl+C, X, V): the menus only, as asked.
5. Found on the way: 7.54 read a description's first 16,000 characters from a file, but it was still cut at 4,000 as it was put in the
   Layers (`gClean`). It is 16,000 in both now (`DESC_MAX`), and in the editor's box. The owner's own description is shorter
   than 4,000 characters: nothing of it was cut.

Run before the push (13 Dec), on beta and on main (the owner: "minor regression test only"):
every unit test with the Globe's and the offline browser tests (`node --test tests/*.test.cjs tests/globe.spec.cjs
tests/offline.spec.cjs`), on the final files: beta 363 of 363, main 287 of 287. Among them the Globe's own (`tests/globe.test.cjs` 29 of
29, the new one Copy and Paste; `tests/globe.spec.cjs` 11 of 11, the eleventh Copy, Cut and Paste), `tests/tutorial-search.test.cjs` and
`tests/offline.test.cjs`.
By hand, in a scratch browser: a made-up folder of 30,000 pins copied (49 ms), pasted twice (65 and 89 ms), one of the copies cut and
pasted into the first folder (52 ms); 90,004 items with ids of their own, kept after a reload.

Still to run (the owner: "minor regression test only"): the rest of the quick suite (`node --test tests/*.test.cjs tests/*.spec.cjs`:
the other browser tests) and the regression (`python3 tests/run_all.py`), on beta and on main, for 7.54 and 7.55 both; the owner's
whole plan with a large folder copied; Firefox and Safari (the browser tests run in Chromium only).

## Beta 7.54 / 2.45.55 = main 2.45.55 (on beta 7.53 and main 2.45.54): Globe: the balloon

The owner (12 Dec, with one path of his own KMZ and a recording of it clicked): "my kmz has an extended data that if clicked it will show a
table and with some click link to open (example a gdrive and so on.) but as you can see here on the video record, the app does open the
table baloon but it also moves the map location away from the clicked item and worst the extended data is not readable and cannot be
scrolldown.. have it fixed.", and "push the updated fix on the main and beta with minor regression test only". His file's description
is HTML written for Google Earth (a heading, a link to a drive, a table), shown before as its raw text, and it holds 200 fields of
extended data, half of them empty, in a balloon with no end: the map went away to make room for it.

The same change on beta and on main (main without beta's numbers).

1. **The map stays** (`gPick`, `ballPlace`, `ballRoom` in `vendor/globe/globe.js`): no pan for a balloon. It opens above the item, or
   beside it where there is no room above, inside the map and clear of what floats over it (the location line, Legend, the Globe's
   tools, the round buttons, the Globe button).
2. **Never taller than the map** (`ballEl`; `.gg-ball` in `vendor/globe/globe.css`): the name at the top, **Edit** and **Zoom to it**
   at the bottom, what is between scrolls; a long name wraps; dark words on white in the dark theme too.
3. **A description written as HTML is shown as that, made safe** (`isHtml`, `safeUrl`, `safeTree` in `vendor/globe/globecore.js`;
   `descEl`, `treeInto` in `globe.js`): only tags that show words, a link's http, https, mailto or tel address (opened in a new tab),
   a cell's span. No script, style, frame, form, drawing or picture of the file; none of its attributes. A plain description keeps
   its lines, and its addresses open (`linkParts`). On import a description keeps its first 16,000 characters (4,000 before).
4. **Extended data**: two columns that wrap; a field with no value is not listed (their number is said); an address opens; a value
   over 400 characters shows its start and **more**. Under a description it is one closed line, **Extended data · n fields**.

Run before the push (12 Dec), on beta and on main (the owner: "minor regression test only"):
the Globe's own tests (`tests/globe.test.cjs` 28 of 28; `tests/globe.spec.cjs` 10 of 10, the tenth the balloon) with
`tests/tutorial-search.test.cjs` and `tests/offline.test.cjs`: beta 85 of 85 on the final files; every unit test with the Globe's and the
offline browser tests (`node --test tests/*.test.cjs tests/globe.spec.cjs tests/offline.spec.cjs`): beta 361 of 361 (run before the last
two small additions, HTML with no words and the window sized; the 85 above were run after them), main 285 of 285 on the final files.
By hand: the owner's own KMZ read in a scratch browser (the file is not in the repository): the map not moved, its table of 16 rows
and its drive link shown, 103 fields under **Extended data**.

Still to run (the owner: "minor regression test only"): the rest of the quick suite (`node --test tests/*.test.cjs tests/*.spec.cjs`:
the other browser tests) and the regression (`python3 tests/run_all.py`), on beta and on main; his whole plan with the
new balloon; Firefox and Safari (the browser tests run in Chromium only); a link opened from the installed
website app.

## Beta 7.53 / 2.45.54 = main 2.45.54 (on beta 7.52 and main 2.45.53): Globe: large plans, rows dragged, the projects' ticks

The owner (11 Dec, with a photo of the map covered by the names of thousands of pins): "import error limit to 30mb. can you remove this
limit? i am dealing with a large number of data so please allow it", "do not show all of the labels. if the user zoom then show other
labels as necessary", "make necessary adjustment that a large amount of kmz be able to load/handled by the app without an error for all
devices. and if globe button is used, the projects can also be deselect (add a deselect or select button on projects", then "add a drag
and drop on layers to re arrange on layers.. i want do draw folder to another folder ... a multiple folder or pins or elements will be
allow to be drag and drop to arrange", and "push to beta and main". "All devices" was read as any computer, weak or strong: the Globe
stays on a computer only, a phone or a tablet as before. He chose the numbers and, for the projects, a tick on each and one for all.

The same change on beta and on main (main without beta's numbers).

1. **No limit on a file's size or on the number of items** (`vendor/globe/globecore.js`: `xmlFeed`, `kmlReader`, `zipDir`, `zipStream`,
   `kmzEach`, `csvReader`; `impRead` in `vendor/globe/globe.js`): a KMZ, KML or CSV is read piece by piece, with a count and Cancel; what
   else a KMZ holds (pictures) is passed over, not read. Before: 30 MB and 5,000 items. What bounds a plan now is the computer's memory.
   The KMZ made is packed (`zipPack`), in pieces; its KML text is shown only up to 5,000 items.
2. **One canvas, names where there is room** (`cvRender`, `hitAt`, `cvWire`): the plan's pins, paths and polygons are drawn on one
   canvas, only what is on the screen. Where the pins crowd, one per few pixels is drawn, and a name is written only where no other name
   is (at most 3,000); zoomed in, the others come. A click, a right-click and the pointer still find the item under them.
3. **The Layers list** (`LV`, `pickMany`, `DND`, `layMove`; `moveItems` in the core): above 400 rows only the rows on the page are made.
   Rows are picked with Ctrl (Cmd) and Shift and dragged: onto a folder (into it), or between two rows (a line shows where); several at
   once; a folder never into itself (it says so); Esc stops it. Kept.
4. **Kept in parts** (`layers2`, parts of 1,000 items; `mark(it)`, `gSave(it)`): a plan above 20,000 items saves only the parts that
   changed. A plan kept by Beta 7.51 or 7.52 (one record, `layers`) is read once and then kept in parts; the record of before is left.
5. **The projects' ticks** (`workHidden`, `workApply`, `workBack`, `ppShowAll` in `app.js`; `body.pp-nowork` and `#ppSel` in
   `index.html`): in the Globe view the project you work on has a tick too, and one tick on the Projects heading is for all of them.
   Unticked, its pins, lines and labels leave the map (their panes hidden; nothing deleted; the GPS dot in a pane of its own stays). It
   comes back when its name is clicked, one of its sites is found, one of its records is saved, or a cable or a place is worked on. In
   the Capture view and on a phone or a tablet the project you work on is always shown, as before.

Run before the push (11 Dec), on beta and on main:
the Globe's own tests (`tests/globe.test.cjs` 25 of 25; `tests/globe.spec.cjs` 9 of 9, among them a made-up plan of 24,000 pins, 300 paths
and 100 polygons in a KMZ that also holds a 31 MB picture, rows dragged, the projects' ticks, a plan kept by 7.52), with
`tests/tutorial-search.test.cjs` and `tests/offline.test.cjs`: 81 of 81. By hand, made-up plans of 120,000 pins (the map drawn in 6 to
56 ms; click, right-click, rows dragged, kept after a reload) and of 300,000 pins, 4,000 paths and 800 polygons (read in 3 s, drawn in
2 to 123 ms, 304,921 rows with 42 on the page, its KMZ made in 3 s). The quick suite (`node --test tests/*.test.cjs tests/*.spec.cjs`):
beta 764 of 768, 3 skipped (two screenshot tests, the private template), 1 failed: the new rows-dragged test, which looked for the balloon
before the map had taken the closed one away (0.2 s; three lanes running); the test now waits for that (alone 3 of 3, in the Globe's file
9 of 9); main, with the test corrected, 612 of 613, 1 skipped, none failed. The regression that needs no private input (`python3
tests/run_all.py --only regression/`): on beta 38 files passed, 2287 of 2287 checks, none failed (83 min); on main 38 files passed,
2281 of 2281 checks, none failed (81 min); on both the 38 files that need private inputs skipped.

Still to run: the regression files that need private inputs (the company plan template, a road pack, the large files, an older build:
38 files skipped); the owner's own large KMZ; the packed KMZ opened in Google Earth; a weak computer; Firefox and Safari (the browser
tests run in Chromium only); the APK on two phones (the Globe is not shown on a phone).

## Beta 7.51 and 7.52 / 2.45.53 = main 2.45.53 (on beta 7.50 and main 2.45.52): Globe, two views; riser detail on the plan

The owner (7 to 11 Dec): "a new button on the app with a icon image of globe/earth ... to create a table top high level plan in kmz format
that will then pass on to the contract for survey"; on Beta 7.51 (11 Dec): "Clicking Capture icon goes back to previous View and the Globe
icon will go here.. meaning the user can swap view same as this was before", "in Globe, the record on the left lower tab should be hidden",
the riser pole's detail on the plan by default ("Yes"), and "push to beta and main if all passed". Beta 7.51 was pushed with its own tests
only (the owner: "not full regression"); its regression is the one run here, on 7.52.

On beta: 7.52 on 7.51. On main: the same Globe work and nothing else of beta's (the Globe of 7.51 and its two views, a new version of the
website after one reload, a riser by hand's conduit end and length, the riser detail's default), on 2.45.52.

1. **Two views on a computer** (`vendor/globe/globe.js`, `globe.css`; `deskLayout` and `tutScreen` in `app.js`): the small round button
   under my location swaps them, the view kept (`S.pane.gcap`). Globe view: Globe in the middle of the bottom bar, the Layers above the
   Projects, the small camera under my location. Capture view: the screen as before (Capture in the middle, the capture list above it,
   the small Globe under my location); the Layers and what the Globe drew are put away, not deleted. No Records button in either view.
   The tutorial goes to the view its step is about (`GeGlobe.forStep`).
2. **Riser detail** (`riserShow` in `app.js`, RISERS in `dxftpl.js`): nothing chosen for an existing riser pole: on the plan (before: on
   its own sheet); a proposed one: none, as before. Own sheet, On the plan and None are still chosen in the pole's form and on the
   Drawing. A project where nothing was chosen for an existing riser pole loses that pole's RISER DETAIL sheet and gets the detail on the
   plan. The older tests that compare a plan with an older build say so for their riser pole (`riserDet.show: 'page'`:
   `tests/drawing-parts.test.cjs`, `tests/latlong-format.test.cjs`, `tests/riser-detail.test.cjs`).

Run before the push (11 Dec), on beta and on main:
the Globe's own tests (`tests/globe.test.cjs` 20 of 20, `tests/globe.spec.cjs` 5 of 5, its first test the two views), the riser detail's
(`tests/riser-detail.test.cjs` 11 of 11, `tests/riser-detail.spec.cjs` 3 of 3), `tests/tutorial-search.test.cjs`, the APK workflows' check
of the app's files (none missing). The quick suite (`node --test tests/*.test.cjs tests/*.spec.cjs`): beta 748 of 759, 3 skipped (two
screenshot tests, the private template), 8 failed: seven in `tests/drawing-parts.test.cjs` and `tests/latlong-format.test.cjs` (change 2:
their riser pole with nothing chosen; said in their fixture, then the two files 16 of 16) and `team-setup.spec` Scan QR from a picture
(its 45 s wait with all lanes running; alone 8 of 8; not these changes); main, with the fixture already corrected, 602 of 604, 1 skipped,
the one failure the same QR test (alone 8 of 8). The regression that needs no private input (`python3 tests/run_all.py --only
regression/`): on beta 38 files passed, 2281 of 2281 checks, none failed (83 min); on main 38 files passed, 2275 of 2275 checks, none
failed (81 min); on both the 38 files that need private inputs skipped.

Still to run: the regression files that need private inputs (the company plan template, a road pack, the large files, an older build:
38 files skipped); the Globe with the owner's own road packs; its KMZ opened in Google Earth; the APK on two phones (the Globe is not
shown on a phone).

## Beta 7.50 / 2.45.52 = main 2.45.52 (on beta 7.49 and main 2.45.45): shares shown

The owner (11 Dec, with a project shared whole from Beta 7.49): "project edits on the drawing regarding elements position, orientation,
color and etc is not shown if the user shared the project to its co worker ... it generally generates a new drawing forgetting all of the
changes made by the other users", then "the changes made to this drawing that has a grid, generated roads and photos placements.. all
these changes must be able to share as well ... include the plan styles and settings made by the user that edit the project", and "push to
beta and main if all passed". The same change on beta and main (main: only this, on 2.45.45; `app.js`, `index.html`, `tutorial.js`).

Checked first with the owner's file on a second phone (outside the repository; Beta 7.49 and main 2.45.45): every Drawing edit, the map
sheets, the photos' places, the places kept, the roads and the Plan style arrive, and the plan made there is the sender's item for item
when that phone has the plan template and no roads of its own; shared back and forth, both plans the same. Found and changed:

1. **No plan template on the other phone** (or the Simple drawing): it showed the simple drawing in the plan's place without a word, none
   of the edits on it. The Drawing now says so (`drwNoPlanUi`, `#drawNoPlan`: how many edits are kept, that they show on the plan), fetches
   the admin's template by itself when the phone knows of one, offers Get the template and Load file, and makes the plan as soon as the
   template is there (`storeSeed`). Open shared says it before the file is opened.
2. **Roads of its own on the other phone** (got by itself at another time, the same place): they stayed (`rkPut0`: "kept already"), so
   its plan was another. The sender's roads now take their place when the sender edited the Drawing last, or neither did since
   (`drwMerge`, `rkPut(…, over)`), as the places kept and the map sheets go.
3. **Only the changes** carried no roads and no KMZ reference (`drwPack`: only with the whole project). It now carries the roads kept or
   got again since the last share and the reference picked since; Share names the roads and this phone's Plan style set since among the
   changes (`shareChoice`; before "Nothing changed since your last share").
4. **A file from a newer app**: said before it is opened, with what to do (`fileNewer`, `fileNewerSay`); a project file carries its beta
   number (`fileBy`).
5. **The project's region and start date** changed later reach the phones that already have the project (`DRW_PRJ`).

Run before the push (11 Dec), on beta and on main: new `tests/share-shown.spec.cjs` 2 of 2 (the second fails without change 2); the quick
suite (`node --test tests/*.test.cjs tests/*.spec.cjs`): beta 727 of 731, 3 skipped (two screenshot tests, the private template), main
574 of 576, 1 skipped; on both the one failure is `team-setup.spec` Scan QR from a picture (its 45 s wait with all lanes running; alone
8 of 8 on both; not these changes). The regression that needs no private input (`python3 tests/run_all.py --only regression/`):
on beta 38 files passed, 2269 of 2269 checks, none failed (81 min); on main 38 files passed, 2263 of 2263 checks, none failed (80 min);
on both the 38 files that need private inputs skipped.

Still to run: the regression files that need private inputs (the company plan template, a road pack, the large files, an older build:
38 files skipped), and the APK on two phones.

## Done

Beta 7.35 to 7.41 (2.45.37 to 2.45.43): run in full on 8 Dec for main 2.45.43 (the owner: "do full regression test to push to main as well", then "push to main only after all the changes pass on the beta 7.41"). The full regression (python3 tests/run_all.py, the scratch venv with Playwright and ezdxf) on beta 7.41's code as main 2.45.43 (8 Dec, 14:17 to 16:45 UTC): 111 files passed, 0 failed, 38 skipped (they need the private inputs: the company template, road packs made from the owner's files, the owner's surveys, large files, an older build), 2764 of 2764 checks, 147 min; its 73 node files ran one at a time, `drawing-fixes.spec` 7 of 7 and `team-setup.spec` 8 of 8 among them. run_all.py does not run the splicing files, so on the same code: the seven splice-* files (`node --test tests/splice-*.cjs`): 99 tests, 99 pass, 0 fail. Not checked here: Safari / WebKit. Their sections as they were written:

## Beta 7.41 / 2.45.43 (on beta 7.40)

The owner's recordings and photos of Beta 7.40 (items 106-115), "push all to beta when everything passes", then "push to main only after
all the changes pass on the beta 7.41". Beta first; main 2.45.43 after the full regression on this code.

**Run on the joined tree before the push (all pass, none failed):** the quick suite (`*.test`, 237); 47 spec files in three lanes
(splice-scenarios 26, splice-edit 41, splice-page 4, splice-v2 4, box-select 4, command-line 5, every drawing-* spec, the cef-* specs,
text-highlight, plan-export, add-pin, team-setup, theme, user-permissions, client templates and the rest). The tester's harness (nine
scenarios, 78 steps): exit 0, the same as Beta 7.40 step by step. The sample test project on a phone and a computer: no page errors,
1,045m, 0 clashes, 3 sheets.

**The splicing page** (`vendor/splice/`): 106 (a piece of words moves alone, its selection marks with it; words placed by hand push
nothing [E59]; any change to words puts back other words that shifted), 107 (each fiber range its own word on the side of the cable it
is spliced into [E60], single line), 108 (every Details card as the new closure's: labels above full-width boxes, the ID a text box),
109 (`A.term[id].pn[port] = {site, siteId, project, date}` [E61]; old `{site, proj}` loads), 110 (text highlight as the Drawing's: any
colour, turned with its words; DXF SOLID on SPL_HILITE), 111 (an element picked inside its outline-only box; Hide in its menu), 115 (no
EXIST. ODF / PROP. ODF inside an Access ODF box; an EXISTING DUMMY NAP legend entry; an ODF box keeps other words out).

- **Run on the branch (all pass):** splice-edit.spec 41, splice-scenarios 26, splice-edit.test 11, splice-pipe 10, text-highlight.test 6,
  command-line 5, box-select 4, splice-page 4, splice-v2.spec 4, splice-v2.test 3, text-highlight.spec 3, drawing-instant 1; the quick
  suite with every spec 556 of 558 (1 skipped, the private template; `team-setup.spec` "the Scan QR icon" timed out under load, 8/8 alone).
- **Known limits:** 107 is the single line's only (the detailed drawing numbers each fiber); a drag from a box's empty middle still draws
  a selection box; on a phone Hide is under More; DUMMY NAP and Broadband's PROP. ODF keep their words (their boxes look alike).

**The CEF plan** (`vendor/cef/30_core.js`, `40_iso.js`, `50_export.js`, `ui.js`, `cef.html`): 112 (picking on the isometric: a click,
a box (mouse drag, the Box button, a long press), Shift, the command line on the picked items when only the isometric shows, names picked
for Hide / Highlight / Delete; a stale pointer or a failed hit test no longer stops picking), 113 (`S.lab[key].hl`, `site.stx[id].hl`: the
fill under the text, over the lines; DXF SOLID 62 + 420, R12 62), 114 (the Sheets tab zoomed and panned; a name moved there is
`S.lab[key][v]`; any other sheet text moved, retyped, sized, highlighted, deleted or put back in `site.stx`, keyed by sheet, text and
count, applied by buildSheets for the screen, PDF, DXF and client templates).

- **Run on the branch (all pass):** the cef-* files, text-highlight, drawing-tools, command-line, box-select, client-templates,
  riser-detail, plan-export: 116 of 116; the quick suite with every spec 555 (1 skipped, 1 the same team-setup timeout under load).
  The new specs fail on 7.40 ("the box takes the items of the isometric (0 of 14)").
- **Known limits:** the owner's "unable to select" was not reproduced in Chromium (Safari / WebKit not tested here); a sheet text's edit
  is keyed by its text, so a later change of the app's wording orphans it; a multi-line text is edited line by line; a client template's
  own title block is not editable on the sheet; sheet edits change the sheet only, not Site details.

## Beta 7.40 / 2.45.42 (on beta 7.39)

The owner's photos of Beta 7.39 (items 98-102), their answers on the panels demo (Q1-Q10 yes; Q5 and photos 2-4: keep the ports circle,
the splice diagram and the fiber-to-port diagram; 102 as one line per cable), the port details (105), the CEF views closer or farther
and the site label (103, 104), and "Push to beta when all pass". Beta only.

**Run on the joined tree before the push (all pass):** the quick suite (`*.test`, 230); 47 spec files in three lanes (splice-scenarios 26,
splice-edit 35, splice-page 4, splice-v2 4, box-select 4, command-line 5, every drawing-* spec, plan-export 5, add-pin 10, the cef-* specs,
project-name-title 4, client-templates 2, client-plan-template 3, plan-templates 4, team-setup 8, theme 6, user-permissions 9 and the
rest); `drawing-fixes.spec` "the stamped photos kept are bounded" failed once while the other lanes ran (the known flaky test, below) and
passed 7/7 twice alone. The tester's harness (nine scenarios, 78 steps): exit 0, the same as Beta 7.39 step by step, with fewer single
line label clashes. The sample test project on a phone and a computer: no page errors, 1,045m, 0 clashes, 3 sheets.

**The splicing page** (`vendor/splice/`): 98 (an element's words in pieces), 99 (Arrange on the detailed drawing), 100 (the panel's size,
remembered), 102 (one line of fibers' words per cable end, each range its own pick), 101 (element pages laid out anew, diagrams kept,
Terminations without Apply), 105 (reserve: site and project; broken: break at m and remarks; PORT NOTES on the detailed drawing; saved in
`meta.splice2` as `A.term[id].pn`).

- **Run on the branch (all pass):** the quick suite with every spec (541: 540 pass, 1 skipped, the private company template),
  `splice-edit.spec` 34 + the 105 tests, `splice-scenarios.spec` 26, `splice-page.spec` 4.
- **Known limits:** the Reserve "Project" box is free text (the splicing page has no project list); PORT NOTES goes above or beside the
  ODF's name block, whichever is free first; the port details are not in the FTP / port record table; the panel is 300 px to the smaller
  of 1000 px or the window less 340 px.

**The CEF plan** (`vendor/cef/30_core.js`, `40_iso.js`, `50_export.js`, `ui.js`, `cef.html`, one line in `app.js` handing the project's
site name, PLA ID and serial number to the editor): 103 (`site.vz.iso` / `site.vz.top`: Auto as before, fine steps, Fill, closer past Fill
down to Fill/4 and never past 1:20, the drawing cut to its area for the PDF, the DXF and client templates, moved by arrows or dragging; a
live small sheet in the card), 104 (`site.prj` the project's values, `site.tl` the label's lines; the cover and title block unchanged).

- **Run on the branch (all pass):** `*.test` 230; `cef-drawing.spec` 8, `cef-site.spec` 8, `cef-template.spec` 4, `cef-company.spec` 2,
  `project-name-title.spec` 4 (1 skipped, the private template), `client-templates.spec` 2, `client-plan-template.spec` 3,
  `plan-templates.spec` 4, `riser-detail.spec` 3, `box-select.spec` 4, `command-line.spec` 5, `plan-export.spec` 5, `drawing-hide.spec` 3,
  `drawing-notes.spec` 5, `drawing-tools.spec` 7, `splice-page.spec` 4, `team-setup.spec` 8, `theme.spec` 6, `user-permissions.spec` 9.
  Existing hash tests: Auto prints byte for byte as before.
- **Known limits:** the small sheet is laid out on the app's frame (a client template with another drawing area may print another
  scale, still never past its own limits); right after reopening, Site details says "Your scale" for a past-Fill view until the card lays
  it out; a run named on its longest piece loses its name when that piece is cut off; past Fill, texts and photos only partly inside are
  left out; existing plans show the project's PLA ID and serial on the label until turned off; DXF block numbers differ from Auto's after
  a Fill (numbering only).

## Beta 7.39 / 2.45.41 (on beta 7.38)

The owner's screen recording of Beta 7.38 (items 91-97 and the demo page's answers Q1-Q13), and "when all pass, push to beta for my
testing". Beta only. Two parts: the splicing page (below) and box selection on the Drawing and the CEF editor (after it).

**The splicing page.** `vendor/splice/` and the command line (`vendor/cmd/cmdline.js`: Select objects takes All / Window / Crossing,
`H.inBox`, `ctl.boxSel`, `GeCmd.boxStyle`; ROTATE on a group about its middle). Items 92/93 (moved bundles keep their fiber lines, a
cable's words' arrow on its oval), 91/95/96 (box select, group moves, copy placed by the pointer, erase that asks), 97 (the single line
the source of the detailed drawing; a cable's end re-pointed on the single line), Q9 (a sheet edge avoids a closure), Q10 (match lines),
Q12 (a CONNECTIONS table or legend that does not fit on a sheet of its own), Q13 (a bypass way's fiber count). Q3, Q4, Q8, Q11 already so.

- **Run on the branch (all pass):** the quick suite (`*.test`, 223), `splice-scenarios.spec` 26 (item 97: hand edits on the detailed
  drawing, then an ODF and a cable added on the single line, the cable re-pointed, a closure added and erased, the ODF erased: no broken
  line, hand placements within 0.3 mm, untouched cables' splices kept), `splice-edit.spec` 29, `splice-page.spec` 4, `splice-v2.spec` 4,
  `command-line.spec` + `cef-drawing.spec` + `drawing-tools.spec` 18. The tester's harness (nine scenarios, 78 steps): exit 0, nothing
  loose or through a box; s7 stops at #6-#8 because its Delete on C1 now gets the stage 31 question ("Delete C1? Its cable to DEMO NEW
  SITE goes with it") that the harness does not answer (a harness fix). The sample test project on a phone and a computer: no page
  errors, 3 sheets.
- **Known limits:** copying several closures makes only those that land on a cable; Q9 is not always possible (a staircase layout
  has fewer cuts, not none); Q12 covers the single line only; Q13's count is in the single line's cable words only; a cable's end is
  re-pointed on the single line only; on a phone at half height the panel covers the Box button; a trackpad pans only with Space or the
  middle button. In s7 the detailed drawing grows from 2 to 5 sheets after a new ODF lands under the dummy NAP and the NAP's words move
  about 103 mm right (the stage 31 placement, a follow-up).

### Box selection on the Drawing and the CEF editor

The owner's item 91: "can you add on the command selecting via box? if clicked and drag from left to right creates a selection box
that selects only objects completely inside the box, while dragging from right to left creates a selection box that selects anything
inside or touched by the box. this will help the user move or copy portions as needed.. apply it to the asplan drawing, CEF and
splicings." Then how it behaves (the owner's decisions): a mouse's drag on empty space draws the box; the view pans with the wheel,
the middle button and Space + drag; one finger still pans, a Box tool and a long press then a drag draw a box; copies never land on
other details (base point, then place; on touch beside it, picked); a picked group is one unit for drag, MOVE, COPY, ERASE and ROTATE,
one Undo step; erasing what others depend on asks first. On a working branch, not pushed; the version not changed.

**The files.** `vendor/cmd/boxsel.js` (new, GeBox: the box's test, its look, the free room for copies; in SHELL; the APK copies it with
`vendor/`), the Drawing in `app.js` and `index.html` (More › Box and its chip, the bar's Copy, Space pan, the long press), the CEF editor
in `vendor/cef/ui.js` and `cef.html` (the strip's Box, group moves, Delete that asks), the command line's box (`vendor/cmd/cmdline.js`,
the splicing work's commit: Select objects takes a drag, W or C), `tutorial.js` (a step in Drawing and Find, one in the CEF plan),
`tests/box-select.test.cjs` and `tests/box-select.spec.cjs` (new, in `run_all.py`). The splicing page (`vendor/splice/`) not touched here.

- **Run:** `box-select.spec` 4 (new: the Drawing and the CEF editor, a computer and a phone, with
  screenshots), `box-select.test` 4 (new: GeBox), the full quick suite (`*.test`, 226, all pass), `tutorial-search.test` 42 (a line for
  the box). The specs that open the Drawing or the CEF editor, run once on the branch: `command-line`, `cef-drawing`, `cef-site`,
  `cef-company`, `cef-template`, `riser-detail`, `drawing-tools`, `-modes`, `-menu`, `-aids`, `-hide`, `-notes`, `-labels`, `-parts`,
  `-fixes`, `-photos`, `-records`, `-instant`, `-fast`, `-auto`, `-preview`, `-share`: 101 pass, 4 fail, each from the owner's new
  rules, the tests brought up to them: a copy typed onto another detail goes to the free room nearest it (`command-line.spec`: the
  Drawing's and the CEF's COPY checked against that place), the Copy group under the bar's More (`drawing-aids.spec`), Box in More's
  tray (`drawing-notes.spec`). Run again after: `command-line.spec` 5, `drawing-aids.spec` 6, `drawing-notes.spec` 5,
  `cef-drawing.spec` 6, `box-select.spec` 4, all pass.
- **Still to run before beta:** the full quick suite with the splicing work joined (its page has its own box, on the same command
  line), `plan-export.spec` and the other specs that open the Drawing (`add-pin`, `existing-cable`, `text-highlight`, `roads-again`,
  `plan-keep`, `rta-strategy`, `pole-fixes`…), `python3 tests/run_all.py` once on the joined tree.
- **Not checked:** a real phone (the long press on Android also opens the Drawing's right-click menu: a drag after it closes the menu and
  draws the box, seen only with a made-up touch in the browser); a pen; a mouse with no middle button (Space + drag is there for it);
  the iPad keyboard's Space; a very large plan (hundreds of items in one box: the box test is a bounding box first, then the shape).
- **Known limits:** the command line's COPY on a phone still asks for a base point and a second point (the Copy on the bar puts the
  copies beside it; to do the same inside the command needs a change in `cmdline.js`); ROTATE's prompt still says "each about its own
  middle" (a group now turns about its middle); the free room uses the plan's item boxes, which can be a little smaller than a text as
  drawn; on the Drawing, records made by Copy (an Add Pin element) are not selected after it, only the texts; in View a left drag still
  pans (nothing can be selected there); hidden items and the items in a rack or a cabin are not taken by a box.
- **For the owner to confirm:** after the mouse's Copy (the command's COPY, which places copies until Enter or Esc) what was copied
  stays selected, as CAD keeps it; only a finger's Copy selects the copies. Space pressed and let go with no drag still repeats the last
  command (the command line's Space); Space held with a drag pans.

## Beta 7.38 / 2.45.40 (on beta 7.37)

The owner's items 86-90 and the tester's findings F1-F22 (nine made-up scenarios), and "resume and when all pass, go straight to beta
for my testing". Beta only.

**The splicing page.** `vendor/splice/` (the engine's [E46]-[E50], [E42] again; `ask.js` [A5]; `pipe.js`; `page/core.js`, `page/stage.js`,
`page/panel.js`, `page/enclosures.js`, `page/bypass.js`, `page/edit.js`, `page/main.js`, `page/toolbar.js`, `page/splice.css`), the
splicing host in `app.js` (work drawn before the first answer kept), the splice topic in `tutorial.js`.

- **Run (all pass):** `splice-scenarios.spec` 21 (new: one test or more per finding fixed; S3 also checks no line through a bypass's
  other panel and no words over words on the single line; four tests do the work on the single line only and open the detailed drawing
  once at the end: S5, S5 as the tester found it, S2b, the owner's photo1 steps made up), `splice-edit.spec` 26 (the item 78 test now lets a box that grew into another
  with its new cable be set clear of it, a short way), `splice-page.spec` 4, `splice-v2.spec` 4, the full quick suite (`*.test`, 222).
  The sample test project's run on a phone and a computer: no page errors, 1,045m on the single line, no label over another, 3 sheets.
- **The tester's harness, re-run on the branch (nine scenarios, 78 steps):** no page errors, no fiber end loose, no box on another on the
  single line, no blank page, the PDF, the A3 view and "PDF: n sheets" agree. S3 (three bypasses, a loop drawn by hand): no line
  through a box ([E50]; it was 1, through the bypass's other panel), and on the single line no line through words and no words over
  words at any step ([E42]; it was 54 and 24 at the end, beta 7.37 37). Left: a pass-through drawn across a dummy NAP's box (S2, 4
  lines: the main's 2 spliced fibers and 2 uncut spare lanes at DN-1, by design), a label 3.5-4.7 mm past the frames (S3, S4, S6, S9),
  on the detailed drawing fibers into a bypass's ports across other cables' range words (S3, 10; it was 11). The harness's traces join
  only FIBER lines, so a connection through a bypass's patch cords reads as two pieces (S3, S4, S9).
- **Without the detailed drawing opened between the steps** (the owner: "as i add more elements on the single line diagram, the more
  the detailed splicing details destroys itself"): once the first questions are answered both drawings are kept, so the detailed drawing
  goes through the same changes either way; a point new on it is checked on the drawing built with it there and moved to the next free
  place while its lines run through a box. S5 as the tester found it (5 lines of the new closure's 24C through DN-830B) is now clean.
  The harness run that way (S2, S3, S5): nothing loose, nothing through a box (S2's pass-through only), no box on another. Left there:
  S3's bypass 3 name "ODF2" under cable 8's "F1-12" on the detailed drawing (1), S5's DN-830A words 9.8 mm past a frame (printed whole).
- **Before the push (the joined tree, with the new version):** `splice-scenarios.spec`, `splice-edit.spec`, `splice-v2.spec`,
  `splice-page.spec`, `drawing-aids.spec`, `tutorial-search.test` and `splice*.test`: 122 tests, 122 pass. The tester's harness, its own
  files (nine scenarios, 78 steps): no page errors, no loose fiber end, no words left off the sheets; S2's 4 lines through the dummy NAP
  (its pass-through); one label 3-5 mm past a frame in S3, S4, S6 (printed whole); traces through a bypass's patch cords read as two
  pieces (S3, S4, S9). The sample test project on a phone and a computer: no page errors, 1,045m, no label over another, 3 sheets.
- **Still to run before main:** the full quick suite, `plan-export.spec` and the other specs that open the Drawing.

## Beta 7.37 / 2.45.39 (on beta 7.36)

The owner's list after Beta 7.36: "minimal test only then push to beta for my testing again". Beta only.

**The splicing page (items 80-85).** `vendor/splice/` (the engine's [E43]-[E45]; `page/term.js`, `page/core.js`, `page/stage.js`,
`page/toolbar.js`, `page/enclosures.js`, `page/panel.js`, `page/main.js`, `page/splice.css`), the splicing host in `app.js` (Show on the
Drawing centres on, picks and rings the closure's own symbol; Esc goes back to splicing), the splice topic in `tutorial.js`.

- **Run (all pass):** `splice-edit.spec` 26 (one test per item: 80, 81, 82, 84 words, 84 ports rows inside the item 74 test, 85/83),
  `splice*.test` 19 (with `splice-edit.test`), `splice-page.spec` 4, `splice-v2.spec` 4, `drawing-aids.spec` 6 (the Drawing's pick in
  `app.js`), and the sample test project's run on a phone and a computer (no page errors; the lengths as the PMI; the A3 sheets, their
  count and the PDF agree). Not run: the full quick suite. Run again on the joined tree with the new version before the push: the same files and `tutorial-search.test`, 101 tests, 101 pass;
  the sample test project on a phone and a computer: no page errors, 1,045m on the single line, no label over another, 3 sheets.
- **Still to run before main:** the full quick suite, `plan-export.spec` and the other specs that open the Drawing (`drawing-labels.spec`
  and the rest), for item 80's pick, ring and Esc in `app.js`.

## Beta 7.36 / 2.45.38 (on beta 7.35)

The owner's list after Beta 7.35 (items 71-79), and "Push to beta after testing all passed. no full regression is need for beta". Beta only.

**The splicing page (items 71-79).** Beta only: `vendor/splice/` (the engine's [E38]-[E42]; new `page/term.js`, in `sw.js`
SHELL), the splicing host in `app.js` (Show on the Drawing, "‹ Back to splicing"), the splice topic in `tutorial.js`.

- **Tests:** `splice-edit.spec` has one test per item (71-79); `splice-edit.test` and the engine's `splice*.test` are unchanged and pass.

**The plan PDF (item 76).** The owner: "On the printed pdf export plan, allow user to select if it wants to include grid of the existing cable. Default is the new
fiber scope only and leave existing on keymap or dxf only exports". 

- **Plan style › Map sheets › Sheets for the existing cable** (this project's, `meta.exSheets` 'off' | 'on'; also on Export › Plan
  drawing when the project has an existing cable): **Off: new fiber scope only** (the default) or **On**. A project whose plan was
  edited on the Drawing before the choice came (pins, `plLock`, `planGrid`, an RTA plan's edits) gets On at its first plan, kept
  (`exSheetsKept`) and said in the hint. Kept with the project at its first plan; not in `DRW_PRJ` (it goes with a new project's share).
- **`app.js` planJob:** with Off, `job.newScope` { out: the points of an existing fiber or on an existing cable drawn that are not on the
  new route, xcab: the drawn existing cables when on the plan }; the DXF's job gets `all: true`. **Export:** the DXF has every sheet;
  its PDF is built a second time from the printed plan's job when sheets were left out; the One PDF and the Drawing use the printed
  plan's job. The README in the ZIP says which sheets are printed.
- **`dxftpl.js`:** with `newScope`, the grid is placed for the new fiber scope and only its cells are GEO sheets (`all`: every cell, on
  the same grid, the same names); the existing points stay drawn; the key map names printed sheets yellow, the others grey; each printed
  sheet's BOQ table counts what is on it, what is only on the existing cable's sheets is said apart (`report.boqGrid.outScope`), the
  check has no mismatch. Without `newScope` (or with nothing to leave out) the plan is byte for byte as before.
- **Texts:** the existing cables' question and Plan style › Cables hint, the tutorial (Plan style, Existing cable), README.
- **Tests:** new `existing-sheets.test` (the builder) and `existing-sheets.spec` (the app: the default, the export's two builds, On,
  the kept On, a phone); `tutorial-search.test` (Stage 29 line).

Run before the push (on the joined tree, with the new version): the quick suite `node --test tests/*.test.cjs tests/*.spec.cjs`: 492
tests, 491 pass, 1 skip (the private company template), 0 fail. Each part's own runs: the splicing page's `splice-edit.spec` (20) and the
engine's `splice*.test`; the plan's 23 related files (163 tests). The made-up Davao project (kept outside the repository), loaded as a user
does, the three questions answered, CL-0920 opened, both drawings and the A3 sheets: no page errors on a phone (390 × 844) or a
computer (1366 × 768); the new 24C's length on the single line 1,045m (the PMI's); no label over another on either drawing; 3 sheets, the
same in the One PDF. `team-setup.spec`'s Scan QR test once timed
out on a busy machine (it also did on beta 7.35's tree, and passed run again there and in the joined tree's suite).

Still to run: the full regression (`python3 tests/run_all.py`). Not checked here: Safari / WebKit. Open questions for the owner: a sheet's
frame is A3 landscape only; places are fixed by the first change, not on opening; leaders are plain lines; on the detailed drawing only box
and cable words are moved clear; UNTERMINATED printed only once a termination map is set; the DXF with Off can have more sheets than with On;
the PMI still counts the existing cable's poles (the printed sheets' BOQ tables add up to less, said apart).

## Beta 7.35 / 2.45.37 (on beta 7.34 = main 2.45.36)

The owner's list after Beta 7.34 (five photos, items 59-70 of the splicing work). Beta only.

- **The splicing page (`vendor/splice/`):** one ODF in Add (New or Existing, size from a list); New or Existing on every element and
  cable, a cable as the existing main; Delete (a survey element only removed from the splicing details); edit in place and one details
  form (new `page/edit.js`, in `sw.js` SHELL); the bypass as one element with its two FDUs; fibers in use joined as found; nothing moves
  when something is added (pinned places, smart guides, Align, Fit to the sheet); cable ends on a side, routed square; the drawing's
  menu (right-click, long press); the command line (`vendor/cmd/cmdline.js`) on the drawing; photos on an element.
- **App side (`app.js`):** the host's `addPhoto` and `photo`; the splicing's photos (`splp…` in the photo store) in backups
  (`projectFiles`), shares (`bundleZip`; with only the changes, when the splicing was saved since) and taken back in `spliceMerge`;
  swept when the page closes and when the project is deleted; `spliceSave2` keeps unstarted work that has photos (it never wins a merge
  over started work); the test hook `__polecam.splice.pids`.
- **Tests:** new `splice-edit.spec` and `splice-edit.test`; `splice-page.spec` (the palette).

Run before the push (on the joined tree, with the new version): the quick suite `node --test tests/*.test.cjs tests/*.spec.cjs`: 479
tests, 478 pass, 1 skip (the private company template), 0 fail. The made-up Davao project (kept outside the repository), loaded as a
user does, the three questions answered, CL-0920 opened, both drawings and the A3 sheets: no page errors on a phone (390 × 844) or a
computer (1366 × 768); 3 sheets, the same in the One PDF.

Still to run: the full regression. Not checked here: Safari / WebKit. Open questions for the owner: photos printed on the sheets (not
now); joined as found only between existing cables; the detailed drawing still laid out by the page (no pinned places there).

Beta 7.28 to 7.34 (2.45.30 to 2.45.36): run in full on 5 Dec for main 2.45.36 (the owner: "all good. push to main after all test pass"). The full regression (python3 tests/run_all.py, the scratch venv with Playwright and ezdxf) on beta 7.34's code as main 2.45.36 (5 Dec, 00:41 to 03:03 UTC): 107 files passed, 0 failed, 38 skipped (they need the private inputs: the company template, road packs made from the owner's files, the owner's surveys, large files, an older build), 2731 of 2731 checks, 142 min. The quick suite `node --test tests/*.test.cjs tests/*.spec.cjs` on the same code (the splicing tests are in it): 460 tests, 459 pass, 1 skip (the private company template), 0 fail. Not checked here: Safari / WebKit. Their sections as they were written:

## Beta 7.34 / 2.45.36 (on beta 7.33; main not changed)

The owner's feedback on Beta 7.33 (four photos and the answers to six questions), then: "push to beta after all passed". Beta only.

- **The splicing page (`vendor/splice/`):**
  - the moving dash of a connection shown in View, sized in the sheet's units for the zoom (`page/stage.js`, `page/splice.css`);
  - **Add** on the toolbar: a palette of icon tiles as the CEF editor's (Closure, Dummy NAP, ODF, Homing ODF, Cable, Bypass, Text), the hint in the banner once picked, with ✕ (`page/main.js`, `page/splice.css`, `splice.html`);
  - a new dummy NAP's ports are its pigtails: CAPACITY · ODF PORTS P1-Pn · SPLICES as the page counts them, the unused ones SPARE, the title DUMMY NAP (`splice.js`, `pipe.js`, `page/enclosures.js`, `page/panel.js`, `page/core.js`, `page/toolbar.js`).
- **The BOQ's splicing group changes for a new dummy NAP:** its terminations are its pigtails (the spare ones too) and its splices its pigtails plus its joins. An existing dummy NAP is counted as before.
- **Tests:** `splice-page.spec` (the Add palette on a phone, the dash, the dummy NAP's label) and `splice-pipe.test` (the pigtails, SPARE, the BOQ).

Run before the push (on the joined tree, with the new version): the quick suite `node --test tests/*.test.cjs tests/*.spec.cjs`: 460 tests, 459 pass, 1 skip (the private company template, as before), 0 fail. Also a made-up project on the app's Davao sample (kept outside the repository), loaded as a user does (Open shared projects → Open it → Drawing → Splicing details), the three questions answered, CL-0920 opened, both drawings and the A3 sheets: no page errors on a phone (390 × 844) or a computer (1366 × 768); 3 sheets (Single line, A-01, B-01), the same in the One PDF.

Still to run: the full regression. Not checked here: Safari / WebKit. Known: on a phone the panel pulled up to full covers the toolbar, as before.

## Beta 7.33 / 2.45.35 (on beta 7.32; main not changed)

The owner, after splicing demo 7: "now text the changes and push to beta for the in app testing". Beta only.

- **The redesigned splicing page:** `vendor/splice/splice.js` (demo 7 engine), `ask.js` (the Ask core only), new `pipe.js` (`SplicePipe`), new `page/*.js` and `page/splice.css`, new `splice.html`; `ask.css`, `ask-demo.html`, `splice-demo.html` removed. `sw.js` SHELL updated.
- **App side (`app.js`):** `meta.splice2` (v2) beside `meta.splice`, with its clean / merge (the later `at` wins; an unstarted copy never replaces started work); the host's `setEnclosure` and `setFdu` (written to the records, Undo), `deliver` takes `csv`; the One PDF and the Drawing's dot through `SplicePipe` (else the old path); the BOQ's splicing group (only with splice2); `drwJobQuick`'s key order.
- **Tests:** new `splice-v2.test`, `splice-v2.spec`, `splice-pipe.test`, `splice-page.spec`, `splice-fixture.cjs` (a made-up project); `theme.spec` on the new page; `drawing-hide.spec` and `drawing-notes.spec` brought up to date (Hide's plan count; on a 360 px phone a text note's Delete is under More).

Run before the push (on the joined tree): the quick suite `node --test tests/*.test.cjs tests/*.spec.cjs`: 458 tests, 456 pass, 1 skip (the private company template, as before), 1 fail: `drawing-fixes.spec` "the stamped photos kept are bounded" (124 !== 67 stamps after the redraws). On its own it passed 3 of 3, and it passed in both parts' own runs on the same code: timing under the full suite's load (a plan landing during the redraws), not this change. New: `splice-page.spec` 3/3, `splice-v2.spec` 4/4, `splice-v2.test` 3/3, `splice-pipe.test` 9/9, `theme.spec` 6/6.

Still to run: the full regression. Known: undoing a closure size change on a record that had no size sends `{size: ''}`, which the host keeps as an overlay, so the record keeps the new size while the page shows the old one. Blank canvas placements stay on the page (in splice2), not yet written into RUNs and records.

## Beta 7.32 / 2.45.34 and main 2.45.34 (on beta 7.31 / main 2.45.33)

The owner (three photos): the highlight covered the site's name after To front, and the tower's lines crossed it; "push to main and beta after all passed".

- **Highlight order:** a highlighted ATTRIB drawn as a TEXT copy after its INSERT…SEQEND with the fill under it (the ATTRIB kept, invisible); a highlighted part drawn before its element moved after it; fills before texts over a block; the draw-order steps move a fill with its texts; dxfpdf.js peOrder the same for Automatic Off. Files: `dxftpl.js`, `dxfpdf.js`, `README.md`.

Run before the push (on the joined tree): `text-highlight.test` / `.spec`, `text-format.test`, `drawing-parts.test` / `.spec`, `drawing-aids.spec`, `drawing-instant.spec`, `plan-keep.spec`, `drawing-auto.test` / `.spec`, `plan-kit.test`, `plan-export.spec`, `tutorial-search.test`: 109 of 109. Byte for byte without a highlight: 864 plans the same as 7.31 (the part's own check).

Still to run: the quick suite and the full regression. Known: after an ATTEDIT in AutoCAD of a highlighted attribute, its visible copy keeps the old words until the plan is exported again.

## Beta 7.31 / 2.45.33 and main 2.45.33 (on beta 7.30 / main 2.45.32)

The owner: why Drawing edits wait for "Making plan preview", and "the reloads done in background but the changes must be seen as instant"; then "Push to main and beta".

- **Instant edits with Automatic On:** planEdit draws size, colour, turn, line weight, highlight, hide, draw order, notes and their Undo / Redo exactly at once; text, a new note, a grid or pole move drawn near at once; the plan made behind them ("Updating…" beside Regenerate, queued, the newest lands, the view and selection kept). The 7.30 highlight's index made once per plan (plans with kept places 35–50 % faster); the first edit kept the places; the wait before a plan 80 / 120 ms; the worker kept warm. Files: `app.js`, `dxftpl.js`, `index.html`, `README.md`.

Run before the push (on the joined tree): `drawing-instant.spec` (new), `plan-keep.spec`, `drawing-fast.test` / `.spec`, `drawing-auto.spec`, `text-highlight.test`, `tutorial-search.test`: 66 of 66; the part's own runs: drawing-auto, drawing-parts, drawing-modes, drawing-aids, text-highlight, drawing-preview pass; 162 export builds byte for byte 7.30's, 90 preview builds the same.

Still to run: the quick suite and the full regression. Known: opening the Drawing of a large project still makes its first plan from scratch (about 4 s on a laptop, 200 poles Tidy).

## Beta 7.30 / 2.45.32 and main 2.45.32 (on beta 7.29 / main 2.45.31)

The owner: "on the drawing, can you add a color fill background or highlight text color that can be user by the user on certain scenarios? push to main and beta with this changes test only. not full regression since i think this is a very minimal changes".

- **Highlight a text:** Highlight beside Colour on any item with text (style `hl: '#RRGGBB'`; a note's own `hl`); on the plan a SOLID (420 and 62) on the text's layer just before it, 0.3 × the text height round its lines, turned with it; the PDF and the Drawing the same; planEdit draws it at once (a site's details, a block attribute, and resizing a text sized line by line are built behind). Files: `app.js`, `dxftpl.js`, `dxfpdf.js`, `index.html`, `tutorial.js`, `README.md`.

Run before the push (on the joined tree): `text-highlight.test` / `.spec` (new), `text-format.test`, `drawing-aids.spec`, `drawing-parts.test` / `.spec`, `drawing-modes.spec`, `drawing-share.spec`, `plan-kit.test`, `drawing-auto.test` / `.spec`, `drawing-fast.test`, `drawing-hide.spec`, `tutorial-search.test`: 106 of 106. Byte for byte without a highlight: 162 builds the same as 7.29 (the part's own check).

Still to run: the quick suite and the full regression; a highlight shared between two phones (it travels in mvStyle / drwNotes, not tested end to end).

## Beta 7.29 / 2.45.31 and main 2.45.31 (on beta 7.28 / main 2.45.30)

The owner, on 2.45.30, with two photos (the Merged plan as one phone edited it, and the project loaded on a second phone): "allow also
the grid to be moved by the user, the grids will adjust if one box is moved" and "the edits, the grids and the settings of other users
edit on the drawing is not being pass through even if the whole project is shared … can you make a correction on this one and have it
push to main and beta."

- **The map sheets moved by hand:** a sheet's frame selected on the Drawing and dragged (or nudged): the whole grid moves
  (pmeta().gridOff { e, n }, within one sheet), the plan made again on it; on a phone a finger on a frame among labels takes the grid
  (drwCands). Files: `app.js`, `dxftpl.js` (job.gridOff; without it byte for byte 7.28's, 162 builds).
- **A whole shared project brings its Drawing:** five causes fixed: Plan style was the phone's, not the project's (now a project that
  arrives with one keeps it and uses it while open); each plan's own edits (rtaEd) merged as one block whose layout refresh looked newer
  (now item by item, the refresh not an edit); the project's settings never merged into an older copy (now dated items, the newer wins;
  a whole share or a backup: the sender's on equal dates); the KMZ reference only in mailbox tasks (now in whole shares and backups);
  the kept layout from whoever opened the plan last (now from whoever edited last, a grid move counting). One grid for the project on
  every plan. Older apps (7.26–7.28) open a 7.29 share as before. File: `app.js`.

Run before the push (on the joined tree): the quick suite (node --test tests/*.test.cjs tests/*.spec.cjs): 429 tests, 428 pass, 0 fail,
1 skipped (the private template); the team and mailbox regressions (run_all.py --only t24333a–f t24332e t2433d t2433c smoke21 t243a
mailbox/stub_test t2351d): 12 files passed, 0 failed, 1 skipped (t24333b: an older build), 469 of 469 checks; after the last commit, drawing-share.spec (the owner's flow on three phones: no copy, an older copy, a
backup; each plan's sheets, Drawing and DXF equal), drawing-parts.spec / .test, rta-strategy.spec: 33 / 33; tutorial-search.test 42 / 42.

Still to run: the full regression (python3 tests/run_all.py) and the files that need the private inputs.

Changed by design: a received whole project's Plan style is used while it is open (the receiving phone's own stays for its other
projects).

## Beta 7.28 / 2.45.30 and main 2.45.30 (on beta 7.27 / 2.45.29; main was 2.45.18)

The owner, on beta 7.27: "compare this beta vs main and then do full regression test on the changes. If all passed, push to main",
then "Fix: beta 7.28, main 2.45.30" and "fix all of the failures and error before pushing it to main.. make all necessary fixes without
asking me anything". Main 2.45.30 is beta 7.28's code (only the VERSION's beta part left out).

The full regression (python3 tests/run_all.py, the scratch venv with Playwright and ezdxf) on beta 7.27's code as main (2 Dec, 10:55 to
13:06 UTC): 91 files passed, 13 failed, 38 skipped (they need the private inputs: the company template, road packs made from the owner's
files, the owner's surveys, large files, an older build), 2477 of 2481 checks, 131 min. The failures, all fixed in 7.28:

- `find-setting.spec` (1 of 14): Hard to acquire RTA's rows Whose poles, Distance from their pole, Size of the proposed poles (7.24) and
  Proposed poles' lat / long (7.26), hidden while the proposed poles are off, were outside a data-findneed group: Find a setting
  opened a row one could not see. Now each marks the switch "A proposed pole beside their poles too" with why and how (`index.html`,
  `app.js` PL_OFF.rta; `tutorial-search.test` rule (c) takes a switch as the row needed).
- `text-format.test` (2 of 6): the site's lat / long (its own item since 7.22, an MTEXT with the template's \fSimSun code) reported
  its font as "SimSun", which the text editor does not list; now as the font it is drawn in, the app's Arial (`dxftpl.js` fmtNow; the
  report only, the DXF unchanged). And the test aligned a landmark's symbol, which has no text since 7.22: now its name (lmtx:).
- `plan-templates.spec` (1 of 4): its list of a user's Plan style cards lacked 7.24's Hard to acquire RTA card (the test brought up
  to date).
- `t24333a`, `t24333c`, `t24333d`, `t24333e`, `t24333f`, `t24332e`, `t2433d`, `t2433c`, `smoke21`, `t243a` (all the team
  regressions): stopped at once, "__polecam.team.patchS is not a function": 7.24 replaced the tests' team hooks with a function; it
  now keeps them as its properties (`app.js`, test hooks only).
- `team-setup.spec`, run beside the full regression: the Scan QR picture test timed out at 15 s (8 / 8 alone); it waits 45 s now.

Re-run on beta 7.28's code (the 13 files, run_all.py --only): 13 files passed, 0 failed, 276 of 276 checks, 18 min; and `drawing-modes.spec`, `template-look.test`, `team-setup.spec`, `rta-strategy.spec`, `text-format.test`, `plan-templates.spec`, `find-setting.spec`, `tutorial-search.test` (the files touching the fixes): pass (team-setup 8 / 8 alone, see above). The rest of the full regression is beta 7.27's code, the same except these fixes.

Still to run: the files that need the private inputs (38 skipped), with the owner's tests/private folder.


Beta 7.19 to 7.27 (2.45.21 to 2.45.29): run in full on 2 Dec for main 2.45.30 (the quick suite and the full regression, python3 tests/run_all.py: see Beta 7.28 above; every failure fixed in 7.28, the files needing the private inputs skipped). Their sections as they were written:

## Beta 7.27 / 2.45.29 (on beta 7.26 / 2.45.28)

What changed (the owner on beta 7.26; "after all test pass, push to beta"):

- **Team roles:** a field partner in a coordinator's team cannot change their own role (app only; the sheet still accepts a change sent
  by an older app); **Make coordinator** on each teammate row (sheet script **v2.43.9**, `teamPromote`: the teammate becomes an approved
  Coordinator with their own team, leaving this one; CompanyKeys → Coordinator unchanged; with a v2.43.8 sheet the app says it needs
  v2.43.9 and sends nothing); a refresh icon at the top right of Team; **Your features** under a field partner's My role (who set each,
  and that Edit needs the plan template on the phone). The owner's "Drawing access does not work" was not reproduced; fixed the likely
  causes: a team user's phone reads the sheet again after 1 minute (was 10), opening Team or coming back to the app reads it, an
  export's hold on the features ends after 3 minutes. Files: `app.js`, `index.html`, `tutorial.js`, `README.md`, sheet v2.43.9.
- **Proposed pole drag:** a proposed pole lands exactly where it is let go (was about 5 m off near a road: the builder's KEEP_EDGE moved
  it beside the road; the drop was measured from the record, not the drawn place; the alignment guides pulled it). `rtaAt` on the
  record → `job.poleAt` (the builder's handAt, as a surveyed pole moved by hand); no guides for a proposed pole. Files: `app.js`,
  `core.js`, `README.md`.

Run before the push (on the joined tree): `team-setup.spec`, `user-permissions.spec`, `theme.spec`, `tutorial-search.test`, `rta-strategy.test` / `.spec`, `drawing-records.spec`, `drawing-aids.spec`, `drawing-snap.test`, `plan-export.spec`, `drawing-share.spec`, `drawing-auto.test`, `drawing-fast.test`: 111 of 111; `sheet_stub_test_v2439.js` 26 / 26 (it runs the v2.43.8 suite on v2.43.9).

Still to run (with what 7.19–7.26 left below):

1. The quick suite and the full regression.
2. Most at risk: the team and mailbox regressions in `tests/regression/v243` (sheet_stub_test_v2438 on v2.43.9 is run by its stub
   test); `find-setting.spec.cjs` (the Team header's refresh icon); the drawing specs that drag poles with the guides
   (`drawing-modes`, `drawing-labels`).

Known, not changed: a surveyed pole dragged on the Drawing can still be pulled 6–8 px onto an alignment guide (proposed poles are not).

## Beta 7.26 / 2.45.28 (on beta 7.25 / 2.45.27)

What changed (the owner on beta 7.25; shown first):

- **Team and QR:** a coordinator's choices apply with the admin's User permissions switch off (team users who confirmed their email follow
  their row from the sheet; a feature nobody set stays allowed; the admin's cap and override still win; no sheet-script change: v2.43.8
  sends no "Set by", so with the switch off an admin-written row of a team user applies too); Settings → Team → Refresh also syncs; a
  features icon on each My field partners row; a Scan QR icon at the top right of Settings (invites, join links, the company list,
  Coordinator / Field partner links, Move to another phone, the inspector's approval, web links, any text); the links' QR screen with
  Copy the link and a bigger code. Files: `app.js`, `index.html`, `tutorial.js`, `README.md`.
- **The RTA plans editable:** the Proposed poles and Merged plans edited on the Drawing (each plan's own edits over the RTA plan's,
  `pmeta().rtaEd`; its own kept places, Undo, exports; in shares and backups as `rtaEd` and `drawing.plocks`); a proposed pole's details
  on its record (`rtaPP`: −/+, Other side, Height / Class / Clamp, lat / long, a place by hand); Plan style › Hard to acquire RTA ›
  Proposed poles' lat / long Show / Hide; the plan switch moved under the Drawing's chip. Files: `app.js`, `core.js`, `dxftpl.js`,
  `index.html`, `README.md`.
- **Grid names and the KMZ reference as Drawing items:** `grid:<name>` (gridname), `refpin:` / `refline:` / `refarea:<k>` and their
  names `reftx:<k>`; Width on lines and areas is the line weight; the boxes of these names measured as drawn; a selected area or line
  shown along its outline; the Drawing now shows the plan's own sheet names. Files: `app.js`, `dxftpl.js`, `dxfpdf.js`.

Run before the push (on the joined tree): `team-setup.spec`, `user-permissions.spec`, `theme.spec`, `tutorial-search.test`, `rta-strategy.test` / `.spec`, `plan-export.spec`, `drawing-records.spec`, `drawing-share.spec`, `drawing-parts.test` / `.spec`, `houses-reference.test` / `.spec`, `plan-kit.test`, `drawing-auto.test` / `.spec`, `drawing-fast.test` / `.spec`, `drawing-hide.spec`, `drawing-preview.spec`: 146 of 147; the one failure (`tutorial-search` (b): the new row Proposed poles' lat / long in no tutorial step) fixed in the tutorial, then `tutorial-search.test` 42 / 42. Byte for byte (each part's own checks): a project without the new settings or edits is
beta 7.25's (R: DXF, ZIP, Excel BOQ, CSV in 7 cases; P: 162 builds).

Still to run (with what 7.19–7.25 left below):

1. The quick suite and the full regression.
2. Most at risk: the team and mailbox regressions in `tests/regression/v243` and `find-setting.spec.cjs` (Settings header, Team rows);
   `drawing-modes`, `drawing-aids`, `drawing-labels`, `drawing-select` and `cef-*` specs (new item kinds, the sheet names now drawn on the
   Drawing, the switch's place); `t2433c.py`, `v24212/t24212b.py` (the reference).
3. `drawing-share.spec` failed once under parallel load in R's runs ("Regenerate: disabled"); 2 / 2 alone.

Known, not changed: a pole details label in an SHX text style has a selection box about a fifth narrower than it is drawn (changing it
would move labels users placed by hand); with Automatic On, a grid name moved off its sheet is built behind, not drawn at once.

Changed by design: the Drawing shows the plan's sheet names (they were left off it before).

## Beta 7.25 / 2.45.27 (on beta 7.24 / 2.45.26)

What changed:

- **Team setup: the emailed code again.** The owner: "revert back to use code.. the googlesheet owner does not allow
  console.cloud.google.com option. it is more ok". Sign in with Google is taken out (the button, the "Waiting for Google" box, the Admin
  Client ID field, `vendor/signin/signin.html` and its `SHELL` entry, the `gsignin` / `gcheck` requests); the email is confirmed with the
  emailed code as before 7.24. Kept: the Coordinator and Field partner links, the first user as Coordinator, the admin replacing a
  coordinator, coordinators managing their team's features. Sheet script v2.43.8 unchanged (its Client ID row is unused). Files: `app.js`,
  `index.html`, `sw.js`, `tutorial.js`, `README.md`.
- **The tower's arrow is a part of its own on the Drawing.** The owner: "add a way to allow user to edit this arrow as well. sometimes it
  blocks data and cannot be edit..". Item `tarr:<siteId>` (kind towerarrow), kept as `mvPin['tarr:<id>'] = { from, to, bend }`: its tail,
  tip and bend handles, Width (0.2–5×), colour, Hide, Back to automatic; the tail follows the tower; edited with Automatic Off too
  (`planEdit`). Its own draw order now (it no longer moves with the tower's front / back). Files: `app.js`, `dxftpl.js`, `dxfpdf.js`.

Run before the push (on the joined tree): `drawing-parts.test` / `.spec`, `drawing-auto.test` / `.spec`, `drawing-fast.test` / `.spec`,
`drawing-hide.spec`, `drawing-share.spec`, `team-setup.spec`, `user-permissions.spec`, `tutorial-search.test`: 89 of 89 pass. Unedited plans
byte for byte as 7.24 (132 cases, the arrow part's own check).

Still to run (with what 7.19–7.24 left below):

1. The quick suite and the full regression.
2. Most at risk: the team and mailbox regressions in `tests/regression/v243` (the code path again); `find-setting.spec.cjs` (Settings rows
   without the Client ID); every drawing spec and the plan-kit / template-look checks (the tower's arrow in its own item).

Changed by design: the tower's arrow keeps its own draw order.

## Beta 7.24 / 2.45.26 (on beta 7.23 / 2.45.25)

What changed (shown to the owner as a demo first; "push to beta for my testing"):

- **Team setup:** Sign in with Google (`vendor/signin/signin.html`, sheet script v2.43.8 `gsignin` / `gcheck`; the emailed code stays as a
  fallback), Coordinator and Field partner links per company, the first user as Coordinator, the admin replacing a coordinator,
  coordinators managing their team's features. Files: `app.js`, `index.html`, `sw.js`, `tutorial.js`, `vendor/signin/`, the sheet script.
- **Houses and the KMZ reference:** the road pack maker packs OSM buildings (`tools/osm-pack/make_road_packs.py`); Plan style › Plan file ›
  Houses on the plan; the KMZ reference's pins (with their icons), lines and areas picked onto the plan (Pins / Lines / Areas filters);
  kit layers PLAN HOUSE, PLAN REFERENCE. Files: `app.js`, `core.js`, `dxftpl.js`, `index.html`.
- **Hard to acquire RTA:** the RTA plan, the proposed poles plan (a pole 1 m beside each other owner's pole) and the merged plan
  (`core.js` `PoleCore.rta.planB` / `planM`); Export › Both plans; three BOQs; the Drawing's switch. Files: `app.js`, `core.js`,
  `index.html`, `tutorial.js`.
- **The Drawing travels with the project:** `points.json` gets a `drawing` field in shares, the mailbox, backups and the KMZ data; edits
  dated (`drwAt`, `drwGone`); merged item by item (`drwMerge`). File: `app.js`.

Run before the push (on the joined tree): `rta-strategy.test` / `.spec`, `houses-reference.test` / `.spec`, `plan-kit.test`,
`drawing-share.spec` (new), `plan-keep.spec`, `existing-cable.spec`, `team-setup.spec` (new), `plan-export.spec`, `tutorial-search.test`,
`pole-fixes.spec`: 100 of 100 pass; `sheet_stub_test_v2438.js` 107 / 107; `user-permissions.spec` 9 / 9; each part's own runs as its
report says (`roads-again`, `span-allowance`, `drawing-parts`, `plan-fixes` …).

Still to run (with what 7.19–7.23 left below):

1. The quick suite and the full regression.
2. Most at risk:
   - The team and mailbox regressions in `tests/regression/v243` (`t2433c`, `t24333a`–`f`, `t243a`, `smoke21`, `mailbox/stub_test.js`):
     `points.json` carries `drawing`; a company's first Coordinator is approved at once on a v2.43.8 sheet.
   - The reference KMZ regressions `t2433c.py`, `v24212/t24212b.py`; `find-setting.spec.cjs` (new Plan style rows); `cef-*.spec`;
     `photo-marks.spec` (backup file names); the drawing specs (the Drawing's switch, view-only plans).
3. `drawing-fixes.spec` "the stamped photos kept are bounded": flaky under load on this tree (failed 2 of 13 runs, both while another suite
   ran at the same time; base 11 / 11): look at it with a quiet machine.

Changed by design: none for a project without the new settings (byte for byte checked by each part).

## Beta 7.23 / 2.45.25 (on beta 7.22 / 2.45.24)

What changed (fixes only; the owner: "push to beta only (no full regression test to save time and usage)"):

- **Pole numbers**, Each owner from 1: Globe's proposed (new) poles and its existing poles (Globe, Bayantel) are numbered apart, each
  from 1; electrical, PLDT, Converge, DITO and the others as before. "Whole project" stays one count. Numbers kept by 7.22 with both Globe
  kinds in one count are renumbered once. Files: `app.js`, `dxftpl.js`.
- **Lat / long format:** Plan style › Lat / long: "Lat over long" (default, as before) or "Lat, Long" on one line; per item on the
  Drawing (More › Label, the right-click menu). Files: `dxftpl.js`, `app.js`, `index.html`.
- **J-hooks:** every telco arm (extension / 10-pin alley arm too) gets 2 J-hooks per arm on top of its suspension clamp(s), on the plan's
  short text, the BOQ, the Excel BOQ, the survey quantities and the record's hardware row. File: `app.js`.

Run before the push (on the branch the release is): `pole-fixes.spec.cjs` (new) 4/4, `latlong-format.test.cjs` (new) 4/4, `plan-fixes.test`
5/5, `drawing-parts.test` 7/7, `dxf-digest-plan.test` 8/8, `client-plan-template.spec` 3/3, `drawing-aids.spec` 6/6, `drawing-parts.spec`
3/3, `tutorial-search.test` 42/42, `regression/v24225/t24220a_v25.py` 20/20. With the new settings at their defaults 65 of 65 made-up
plans are byte for byte 7.22's.

Still to run (with what 7.19–7.22 left below):

1. `regression/v24228/t24218a_v28.py` with the private template (its J-hook expectations updated: checks A1, A1b).
2. `find-setting.spec.cjs` (the new Plan style row), `drawing-menu.spec`, `drawing-tools.spec`, `t24221b_v28`, `t24214a_v28`, `t241a_v28`
   (owner numbering), the quick suite and the full regression.

Changed by design: a telco-arm pole on a 72C gains J-hook ×2 (two arms: ×4); in Each owner from 1, Globe poles' numbers change where a
project has both proposed and existing Globe poles.

## Beta 7.22 / 2.45.24 (on beta 7.21 / 2.45.23)

What changed:

- **Every part on its own:** an element's symbol and each of its texts are separate Drawing items: `idt:<id>` (an ID), `ll:<id>`
  (a lat / long), `clobub:<id>` (a closure bubble's circle), `gtx:` (a guy's code), `atx:` (an arm's name), `lmtx:` (a landmark's name).
  Each reports its element (`par`), whether it was placed by hand (`placed`), and `kit`; the element lists them in `with`. 7.21 edits on a
  now-split element are copied once to its parts. Files: `dxftpl.js`, `dxfpdf.js`, `app.js`.
- **Automatic On / Off** (`pmeta().autoOff`, per project, kept on this phone): Off draws every placement edit at once (`planEdit` in
  `dxfpdf.js`); the values come by a locked build when a record moves, the route changes or an element is added, and at export;
  "Update now". Files: `app.js`, `dxfpdf.js`, `dxftpl.js` (preview-only report fields).
- **Command line:** a new shared file `vendor/cmd/cmdline.js` (in SHELL; loaded by `index.html` and `vendor/cef/cef.html`), wired to the
  Drawing and to the CEF editor. W, A, S, D and Q on the Drawing now open it. Files: `app.js`, `vendor/cef/ui.js`, `tutorial.js`.
- **Concrete service entrance post:** `riserDet.post` ('conduit' / 'pipe'), `pipes` 1–6; a square symbol `G-ESAA ENTRANCE POST`; `postKit`
  in `vendor/cef/20_isokit.js`; the CEF's `el.post`; PMI / BOQ rows. Files: `dxftpl.js`, `app.js`, `index.html`, `vendor/cef/*.js`.
- **Found while joining** (fixed, `5be0dd4`): two comments of the entrance post work placed mid-line had commented out code. In
  `dxftpl.js`, pull-offs and cross-overs were laid out as poles. In `app.js`, the BOQ text dropped its NAP and LCP lines. Every unedited
  plan is again 7.21's byte for byte.

Run before the push (on the release tree, together): **227 tests, 227 pass**.

| Group | Files |
|---|---|
| The Drawing | every `drawing-*.spec.cjs` and `drawing-*.test.cjs` (new: `drawing-parts`, `drawing-auto`) |
| The command line | `command-line.test.cjs`, `command-line.spec.cjs` |
| Riser detail and the CEF | `riser-detail.test.cjs` / `.spec.cjs`, `cef-drawing.test.cjs` / `.spec.cjs`, `cef-template.test.cjs` |
| The plan, BOQ and export | `plan-keep.spec.cjs`, `plan-fixes.test.cjs`, `span-allowance.spec.cjs`, `plan-export.spec.cjs`, `add-pin.spec.cjs`, `tutorial-search.test.cjs` |

Still to run (with what 7.19–7.21 left below):

1. The quick suite and the full regression.
2. Most at risk:
   - `find-setting.spec.cjs` (the riser form's new rows).
   - The CEF specs `cef-site`, `cef-template`, `cef-company` (the CEF page loads `vendor/cmd/cmdline.js`; posts change the pole's radius).
   - `user-permissions.spec.cjs` and `theme.spec.cjs` (the Drawing's keys, the header's Command button), `text-format.test.cjs`,
     `template-look.test.cjs`, `plan-kit.test.cjs`, `client-*.cjs`, `existing-cable.*`.
   - `tests/regression/v24228/t24227a_v28.py` (the Drawing's keys: W, A, S, D and Q now open the command line).
3. A phone run of the Drawing with Automatic Off (`s15-work/auto/autoapp.cjs` with THROTTLE=4).

Known by design or not done:

- The command line has no window or crossing selection by dragging, no object snaps, and ROTATE / SCALE do not move poles' records.
- The survey map shows an entrance post as a pole; the KMZ's BOQ columns do not carry the post (the Excel BOQ does); the CEF's riser part
  detail has no post version.
- Automatic Off still makes a build for: a note added, a text edited or reformatted, back to automatic for an older edit, cable labels,
  closure bubbles, the riser inset, a closure or loop slid along its cable, a run-line's colour, a Tidy block turned, a place off the sheets.

## Beta 7.21 / 2.45.23 (on beta 7.20 / 2.45.22)

What changed:

- **CEF site details:** the title block and cover show the site details only: the project's serial number is no longer printed unless a
  "Serial / reference" is typed in the CEF's Site details (new, optional, blank). The Project name is the CEF's own (the project's to begin
  with, "Same as the project" puts it back). A CEF template's line with nothing to say is left out and the lines around it close up
  (`closeUp` in `vendor/cef/50_export.js`). Files: `vendor/cef/ui.js`, `vendor/cef/50_export.js`, `vendor/cef/cef-template-generic.dxf`
  (STYLE KEY descriptions only), `tools/cef-template/make_cef_template.py`, `app.js`, `tutorial.js`.
- **Edits drawn at once, the plan's places kept:** a layout lock (`job.lock`, the builder's own decisions replayed; kept per project in
  IndexedDB `~planlock:<id>`, `pmeta().plLock`; not in backups or shares), taken at the first Drawing edit. Moves and Hide / Show are
  drawn on the preview's display list (`GeDxfPdf.planMove`, `planNudge`) with no plan made; a point (record) moved is drawn at once and
  the locked plan follows; "Re-arrange automatically" drops the lock. Files: `dxftpl.js`, `dxfpdf.js`, `app.js`.
- **Editing aids:** a bar naming the selection with 5–6 tools and More ▾; handles (corners size, round handle turns); alignment guides
  (after a 130 ms rest) and arrow-key nudge; a first-time guide; "Changes on this plan" from the chip. Files: `app.js`, `index.html`,
  `tutorial.js`, `README.md`.

Run before the push (on the release tree, together; all pass after one test fix):

| Test | Result |
|---|---|
| every `drawing-*.spec.cjs` (including the new `drawing-aids.spec.cjs` and `drawing-fast.spec.cjs`), `drawing-fast.test.cjs`, `drawing-snap.test.cjs` | pass |
| `riser-detail.test.cjs` / `.spec.cjs`, `plan-keep.spec.cjs`, `plan-fixes.test.cjs` | pass |
| `cef-site.spec.cjs`, `cef-template.spec.cjs`, `cef-template.test.cjs`, `cef-drawing.test.cjs`, `tutorial-search.test.cjs` | pass |
| Together: 169 tests, 168 pass at first; `drawing-labels.spec.cjs` (the owner's sequence): its second drag started on the first item's new corner handle; the test now puts the item down (Esc) before the next drag; the file 10/10 | pass |
| Each part on its own: CEF (`cef-site` 6/6, `cef-template` 19/19 and 4/4, `project-name-title` CEF 2/2), aids (107/107), fast edits (75/75) | pass |

Still to run (with what 7.19 and 7.20 left below):

1. The quick suite and the full regression.
2. Most at risk:
   - The CEF: `cef-company.spec.cjs`, `cef-drawing.spec.cjs`, `plan-templates.spec.cjs`, `client-*.cjs`, `project-name-title.spec.cjs` (the
     as-plan tests).
   - The Drawing: `plan-keep.spec.cjs` (export hash after drags: drawn at once now), `roads-again.spec.cjs`, `theme.spec.cjs`,
     `user-permissions.spec.cjs` (Edit by a hook), `plan-export.spec.cjs` (the tutorial's "Show me" buttons counted; the guide's button has
     another class), `tests/regression/v24228/t24227a_v28.py` (the Drawing's keys).
   - Any spec that drags two items next to each other: the first one's handles take a press next to it (put it down first).
3. A throttled phone run of `s14-work`'s timing script (800 poles), and the owner's 10 km survey.

Known by design:

- A project with a Serial Number prints its CEF sheets without it; the generic CEF template's title block lines are spread again.
- A move drawn at once can differ from the export by the PDF's rounding (0.01 pt) on the moved item only.

## Beta 7.20 / 2.45.22 (on beta 7.19 / 2.45.21)

What changed:

- **The closure label:** an edited "FACING …" line of a closure stays the closure's own. Before, a closure with no facing name of its own
  wrote it into the site's name. File: `dxftpl.js` (the Drawing's label-to-field mapping). `drawing-snap.test.cjs` now checks that no label
  line writes another point's field.
- **Faster Drawing edits:** the plan builder looks a point's spans and the photos' nearest poles up instead of searching (800 poles: 4.7 s
  to 3.0 s in Node, the same DXF byte for byte on 45 made-up job / template pairs). After an edit made on the Drawing, the preview reuses
  the last plan job with the edits applied (`drwJobQuick`, falling back to a full job when anything else changed). A text edit, Hide and
  Show appear at once and the exact plan follows. Files: `dxftpl.js`, `app.js`.
- **Hide / Show on the Drawing:** the eye on the toolbar and in the right-click menu; "Show hidden" (an orange eye with a count) shows
  them faded to select and Show. They are kept in the project's `mvHide` and left out of the DXF and PDF. Files: `app.js`, `index.html`,
  `tutorial.js`.
- **Riser detail:**
  - **Riser kind:** Proposed or Existing (all its parts existing; only the new fiber red, inside).
  - **Closures:** on the riser above and inside the handhole / manhole / service box below, each None / New / Existing. The job carries
    `boxClo`, and a closure pin within 10 m of the box (and nearer it than the pole) is now the pit's closure.
  - **Loop:** always drawn, in the CEF's way, with the plan's own words.
  - **Labels:** on the plan they are Drawing items `rdl:<pointId>:<key>` (text, move, size, colour, hide, Undo); on the own sheet they are
    changed in the pole form's Labels section.
  - **Order:** the details on their own sheets are now in route order.
  - Files: `dxftpl.js`, `app.js`, `index.html`, `dxf-worker.js`.

Run before the push (all pass), together on the release tree, 84 tests:

| Test | Result |
|---|---|
| `riser-detail.test.cjs`, `riser-detail.spec.cjs` | pass |
| `drawing-hide.spec.cjs` (new), `drawing-snap.test.cjs`, `drawing-records.spec.cjs`, `drawing-menu.spec.cjs`, `drawing-notes.spec.cjs` | pass |
| `drawing-preview.spec.cjs` (the DXF byte for byte: covers the builder's speed-up) | pass |
| `plan-fixes.test.cjs`, `tutorial-search.test.cjs` | pass |

Still to run (with what beta 7.19 left below):

1. The quick suite and the full regression, as below.
2. Most at risk: all `drawing-*.spec.cjs` (a new toolbar tool, the new preview path, items drawn at once), `plan-export.spec.cjs`,
   `plan-keep.spec.cjs`, `cef-drawing.spec.cjs`, `find-setting.spec.cjs` (the pole form's new rows), `plan-kit.test.cjs`, `client-*.cjs`,
   and any spec that checks the plan job's points (the new `boxClo`).

Known by design:

- A plan that shows a riser detail differs from 7.19: loops, leaders, closures, and the own sheets' details now in route order.

## Beta 7.19 / 2.45.21 (on beta 7.18 / 2.45.20)

What changed:

- **Existing cable along the road:** the side comes from the first tap; a tap on the other side of the road crosses it there; a tap
  dragged across in Edit crosses it too. Right-click on the map and Ctrl+Z (⌘Z) undo, Ctrl+Y / Ctrl+Shift+Z redo, while drawing or editing
  one. Files: `core.js` (`PoleCore.xc.sides`), `app.js`, `tutorial.js`, `README.md`.
- **Riser detail:** drawn with the CEF editor's own isometric model, moved unchanged into the new shared file `vendor/cef/20_isokit.js`.
  The CEF page, the plan worker and the app load it, and it is in SHELL. On the plan, the inset can be moved and sized (Size − / Size +) on
  the Drawing with Undo, and its frame is filled white (WIPEOUT). Files: `dxftpl.js`, `dxfpdf.js`, `dxf-worker.js`, `app.js`,
  `index.html`, `sw.js`, `vendor/cef/20_isokit.js`, `30_core.js`, `40_iso.js`, `cef.html`, `tools/cef-template/frame.cjs`.

Run before the push (all pass):

| Test | Result |
|---|---|
| `existing-cable.test.cjs`, `existing-cable.spec.cjs` | pass |
| `riser-detail.test.cjs`, `riser-detail.spec.cjs` | pass |
| `cef-drawing.test.cjs`, `cef-template.test.cjs` (the CEF byte-for-byte checks) | pass |
| `tutorial-search.test.cjs` | pass |
| Together on the release tree | 79 tests, 79 pass |
| Also run by the helpers alone | `cef-drawing.spec.cjs` 4/4; 112 CEF outputs of 14 made-up plans identical before and after the shared file |

Still to run:

1. The quick suite: `node --test tests/*.test.cjs tests/*.spec.cjs` (beta 7.18: 322 tests, 321 pass, 1 skipped).
2. Most at risk, if the quick suite is too long:
   - The CEF page now loads a new file first: `cef-site.spec.cjs`, `cef-template.spec.cjs`, `cef-company.spec.cjs`.
   - New right-click and Ctrl+Z listeners on the map, and a new kind of item on the Drawing: `drawing-fixes.spec.cjs`,
     `drawing-menu.spec.cjs`, `drawing-modes.spec.cjs`, `drawing-records.spec.cjs`, `drawing-tools.spec.cjs`, `user-permissions.spec.cjs`,
     `plan-export.spec.cjs`.
   - The template kit and client templates: `plan-kit.test.cjs`, `client-templates.spec.cjs`, `client-plan-template.spec.cjs`.
3. The full regression: `python3 tests/run_all.py` (beta 7.18: 84 passed, 38 skipped for private inputs, 0 failed; over 2 hours: run it
   in two parts with `--only` if a session limits a run to 2 hours).
4. With the private inputs (on the owner's computer): `t24210a_v23` (it counts 32 sheets / pages; a sample with an existing riser pole
   gains a RISER DETAIL page since 7.18), and the plans with an existing riser pole: `t24220a`, `t24220a_v25`, `t24217a_v18`, `t237e`.

Known by design:

- A plan with an existing riser pole whose detail is on its own sheet or on the plan draws it differently from 7.18 (the CEF model).
  Hashes of such whole plans change.
- The inset's place and size are kept like a photo's place: per project and in backups, not in team shares.

