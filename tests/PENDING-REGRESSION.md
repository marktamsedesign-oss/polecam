# Pending regression tests

Releases pushed with only their own tests run, to save usage (the owner, 27 Nov: "push update with minimal test to save usage and for
later regression test (put on record MD)"). Before the next push to **main**, or the next full beta, run what is listed here and then move
the release to **Done** with the results.

## Beta 8.4 / 2.46.4 (on beta 8.3; main goes from 2.46.2 to 2.46.4 with the same files): a hidden project hides all of it, the link highlighter on Whole splicing, the map's credit off the camera button (1 Jan 2027). Done

- **Whole suite (commit 6850f35, 1 Jan 2027):** 648 files: 610 passed, 38 skipped (they need the private inputs), none failed; 5,231 of 5,231 checks (5,221 before, and the 10 new ones); the link tests 288 of 288. 95 minutes. After it only this record changed.
- **The light on the whole drawing, looked at another way:** on 66 whole drawings of made-up networks (both versions, both drawings) the light of every NAP is one unbroken line from the ODF to its splitter.
- **Found and put right before it:** with two feeders the light stopped at the second cable's box of ports; on the ODN, let go of on the Map, the link stayed lit on the whole drawing; on a tablet on its side a long credit in large text reached the next-step button.
- **Not checked here:** a real phone, the real APK on one, the real online sheet, and the 38 files that need the private inputs.

## Beta 8.3 / 2.46.3 (on beta 8.2 and Stage 3): the lowest-cost design, a broken fiber tagged anywhere, moves 5, 6 and 7 (1 Jan 2027). Done

- **Whole suite (commit b89f79a, 1 Jan 2027):** 645 files: 606 passed, 38 skipped (they need the private inputs), 1 failed: `theme`, which read the page's colour before its styles were there (a file of their own since move 6). Changed on purpose to read the first frame, with the styles late too: 8 of 8 pass. No app file changed after the suite. 5,221 checks (5,210 before); the link tests 284 of 284. 96 minutes.
- **Move 6, looked at another way:** the computed style of every element of the app's page (4,708 on a phone, 4,736 on a computer) is the same before and after, in Light, Dark and Outdoor.
- **The lowest cost:** 480 made-up towns: never dearer than a closure at each turn-off, each LCP with the same NAPs, no new note; 6% less cost, 40% fewer closures.
- **Found and put right before it:** an LCP in a NAP box beside the feeder was taken for a closure already there (dearer in 4 towns of 480); on Core and Access a tag on a fiber in use would have moved the work to other fibers by itself.
- **Not checked here:** the builds on GitHub with the new folders (they run on a push to `beta`), a phone that updates from 8.2, a real phone, the real APK, the real online sheet, and the 38 files that need the private inputs.

## Structure, move 4 (Stage 3): the `app/` folder (on beta 8.2 / 2.46.2, 1 Jan 2027). Made, waits for the owner

- **Whole suite after the move:** 642 files: 604 passed, 38 skipped (they need the private inputs), none failed; 5,210 of 5,210 checks, the same files and the same number of checks as before the move. 94 minutes. After it only this record and one path in `docs/MAP-PACKS.md` changed.
- **The same for users:** the 141 files of the app are byte for byte the same, so `VERSION` stays; the APK's copy step gives the same 139 files; every address of the app on the website stays.
- **No longer on the website:** `docs/`, `tools/`, `src/`, `.claude/`, `README.md`, `CLAUDE.md` (they were copied along with the app; no page opens them; they are on GitHub).
- **Not checked here:** the three workflows on GitHub with the new layout (they run on a push to `beta`), a real phone, the real APK, and the 38 files that need the private inputs.

## Beta 8.2 / 2.46.2 (on beta 8.1 / 2.46.1; main goes from 2.45.88 to 2.46.2 with the same files): the whole splicing, the ODF as a closure, closures by cost, broken fibers (1 Jan 2027). Done

- **Whole suite (commit 656357c, 1 Jan 2027):** 642 files: 602 passed, 38 skipped (they need the private inputs), 2 failed: two lists of the splicing toolbar's buttons without the new **Whole** (`splice-toolbar-fits-phone`, `odn-splicing-edit-tools-as-access`). Changed on purpose, both pass. No app file changed after it. 96 minutes.
- **Found and put right before it:** an ODF's ports out of the panel on a phone at normal text; a sub-feeder from the ODF read as a feeder where NAPs stand on the main road (found on 900 random towns, now a test).
- **Not checked here:** a real phone, the real APK, the real online sheet, real email, and the 38 files that need the private inputs.

## Beta 8.0 / 2.46.0 (on beta 7.86 / 2.45.88; main is 2.45.88): nine points of the beta (31 Dec 2026) and Stage 1 of the structure guide (moves 1 to 3). Done

- **Whole suite, first run (commit a71a091, 31 Dec 2026):** 628 files: 585 passed, 38 skipped (they need the private inputs), 5 failed, each put right after it: the cursor taken back in the reserve port's form (`splice-edit`), words of 12 px in a phone's top bar (`ui-text-size`), the ODF port of an approval lost when the LCP's number was written at the same time (`link-odn-approval-ends-with-another-odf-port`), the letters in the layer of the lit links (`odn-closure-panel-shows-the-closure`); changed on purpose: `v243/t243a` (the BETA tag with the version).
- **Whole suite, second run (commit a369166):** 628 files: 589 passed, 38 skipped, 1 failed: `odn-auto-design-again`, an older fault that shows on a busy machine (beta 7.86 too): put right, with a test of its own (`odn-undo-while-ids-are-written`). 96 minutes.
- **After that fix (commit a9a9db6):** the 257 files about the ODN, the data links, the route and sharing: 257 passed. The data link tests in it: 78 files, 273 of 273 checks.
- **Not checked here:** a real phone, the real APK, the real online sheet, real email, and the 38 files that need the private inputs.

## Beta 7.86 / 2.45.88 (on beta 7.85 / 2.45.87; main goes from 2.45.80 to 2.45.88 with the same files): the ten points of 30 Dec 2026 and the five gaps of the settings. Done

- **Whole suite, once, on the finished copy (30 Dec 2026):** 617 files: 579 passed, 0 failed, 38 skipped (they need the private inputs). 92 minutes. The data link tests in it: 77 of 77.
- **A whole run before the five gaps:** 614 files: 573 passed, 38 skipped, 3 failed: `plan-export` and `drawing-tools` (changed on purpose, as README's "What changed" says) and `odn-link-proposal-undo` (a fault of the app: a pole tapped out could not be tapped back where a new pole stood on its place; fixed, the test as it was).
- **main 2.45.88:** the same files but for the `-b7.86` of `VERSION`: only `tests/offline.test.cjs` and `tests/offline.spec.cjs` were run on it.
- **Not checked here:** a real phone, the real online sheet, real email, and the 38 files that need the private inputs.

## Beta 7.85 / 2.45.87 (on beta 7.84 / 2.45.86; main is 2.45.80): the exporter's logo, mini NAP boxes, Dummy NAPs counted, a KMZ to Map Layers; the new settings (vendors, admins, sheet script v2.43.13)

The owner (29 Dec): four photos and the settings prompt (its four parts in one beta, the suggested answers A to E). In the README's "What changed" (beta 7.85 / 2.45.87), with every older test changed on purpose, and in CLAUDE.md ("Vendors,
admins and the online sheet"). New: the files under "Beta 7.85 / 2.45.87" in `tests/regression/REQUIRED.txt`.

- The whole suite once, on commit 3cd208e (29 Dec 2026): 600 files, 559 passed, 38 skipped (private inputs, the same 38 as before), 3 failed, each put right after it and run again. In the app: `views-side-by-side` (a tap on the splicing beside the
  Drawing was lost while its page loaded again; the page now reports at its first line). The owner's new wish names the change: `odn-dummy-nap-labelled-as-a-nap`, `odn-v2-nap-block` (the words of the new key on the PROJECT AREA map).
- A first run on 3e97adc was cut after 44 files (the machine was paused); it showed six failures, all put right before the run above: the plan's font files where `dxfpdf.js` loads alone (`drawing-notes`, `drawing-labels`, `drawing-share`), the
  Tutorial's list (`tour`, `tutall`), how a test tool waits in a page that runs only its own scripts (`t229b`).
- After it, on commit c00f79a (the admin guide's words, a new list on a new sheet, the first line of the three framed pages): the data links 270 of 270 checks in 76 files; the 116 files around those changes, all pass (every splicing and CEF page test,
  the new files of this beta, the joining, Tutorial, offline, theme and template tests, the sheet script's own test with 140 checks).
- Not checked here: a real phone, the real sheet, real email; Google's own limits on a script; the time a slow phone takes for the longer PIN.

## Beta 7.84 / 2.45.86 (on beta 7.83 / 2.45.85; main is 2.45.80): one standard on every network type, the Dummy NAP of Access on the ODN, the highlight with no gap, Edit on the ODN's splicing

The owner (29 Dec): seven photos and the general rule, with an answer to each choice. In the README's "What changed" (beta 7.84 / 2.45.86), with every older test changed on purpose, and in CLAUDE.md ("One standard on every network
type"). New: the files under "Beta 7.84 / 2.45.86" in `tests/regression/REQUIRED.txt`.

- The whole suite once, on commit fff8775 (29 Dec 2026): 575 files, 526 passed, 38 skipped (private inputs, the same 38 as before), 11 failed, each put right after it and run again. Fixed in the app: `odn-area-line-styles` (a
  class name shared by two rows), `splicing-buttons-44-on-phone` (the ODN splicing's row of tools on a 360 px phone), `rta-strategy` and `find-setting` (the new Plan style card's place), `fields-that-must-travel` (how a CORE or ACCESS plan is
  drawn is now dated with the project's own settings). Changed on purpose, see the README: `plan-export`, `plan-templates`, `t24224b`, `drawing-tap-card-open-record`, `odn-drawing-right-click-splicing-and-cable-space`. The headers of seven new
  tests: `regression-suite-intact`.
- After those changes, on commit dac1f1a: the data links, 267 of 267 checks in 75 files (`link-*`), and the 19 files touched last; on commit 547b524 (one line more, for a 360 px phone) the 30 test files that open a splicing page on a phone.
- On 300 made-up towns of each version, 7.83 against 7.84: Dummy NAPs within 500 m of a NAP box 97 and 77 before, 0 and 0 now, as many LCPs; turns at a crossing that nothing held 28 and 22 before, 0 and 0 now.
- Not checked here: a real phone (a finger that drags a box on the ODN splicing, the phone's own Back in Edit).

## Beta 7.83 / 2.45.85 (on beta 7.82 / 2.45.84; main is 2.45.80): one highlighted link, Dummy NAP, one 1:16, no cable over a property, IDs and boundaries from the splicing, sixteen data link gaps

The owner (29 Dec): eight photos and two lists of gaps (39 to 42, N1 to N12), with an answer to each choice. In the README's "What changed" (beta 7.83 / 2.45.85), with every older test changed on purpose, and in CLAUDE.md. New: the files
under "Beta 7.83 / 2.45.85" in `tests/regression/REQUIRED.txt`; each was run on the commit before its fix and fails there.

- The whole suite once, on commit 69a2c10 (29 Dec 2026): 560 files, 519 passed, 38 skipped (private inputs, the same 38 as before), 3 failed, each put right after it and run again: `odn-splicing-goes-to-map-and-drawing.spec.cjs`
  and `t2433c.py` (both changed on purpose, see the README) and `satellite-tomtom-closeups.test.cjs` (a name in the new code looked like TomTom's; the code was changed, not the test). After 69a2c10 the app changed in that one name only.
- The data links: 264 of 264 checks in 73 files (`link-*`).
- The corner rule on a sample with real roads (not in this repository): spans that go over a lot 2 before, 0 now; the farthest into a lot 5.9 m before, 2.0 m now.
- Not checked here: the Android app's own Back button on a phone; a real phone whose storage is full; two windows in Safari.

## Beta 7.82 / 2.45.84 (on beta 7.81 / 2.45.83; main is 2.45.80): Auto design along the roads, one main trunk, closures the same on every page, views side by side

- The whole suite once, on commit 458372c (27 Dec 2026): 534 files, 494 passed, 38 skipped (private inputs), 2 failed. Both put right after it and run again: `plan-tabs-on-every-drawing.spec.cjs` (the new button for the views
  did not fit the Drawing's header on a 360 px phone: on a phone it is one of the round tools now) and `tutorial-search.test.cjs` (a sentence of the tutorial). With them the 31 files that read the Drawing's header, its round
  tools or the tutorial: all passed.
- The data links: 198 of 198 tests in 57 files (`link-*`), here and on GitHub.
- New: `odn-auto-design-on-the-roads.test.cjs`, `odn-auto-design-one-trunk.test.cjs`, `odn-auto-design-unused-poles-hidden.spec.cjs`, `odn-boundary-enter-esc-right-click.spec.cjs`, `odn-drawings-show-every-box-and-closure.test.cjs`,
  `views-side-by-side.spec.cjs`, `link-odn-closure-id-on-every-page.spec.cjs`, `link-odn-surveyed-pole-in-place-of-a-new-one.spec.cjs`, `link-odn-one-trunk-design-in-the-kmz-and-the-as-built.spec.cjs`. Those that can run on 7.81 fail there.
- Not checked here: a real site's roads (only the sample's and made-up towns), the APK on a phone, and the views on a real tablet.

## Beta 7.81 / 2.45.83 (on beta 7.80 / 2.45.82; main is 2.45.80): the meter reader, the fewest LCPs, ODF ports of a leg, clusters and boundaries edited

The owner (26 Dec): five points, with answers to each choice. In the README's "What changed" (beta 7.81 / 2.45.83), with the three older tests changed on purpose, and in CLAUDE.md. New: the 7 files under "Beta 7.81 / 2.45.83" in
`tests/regression/REQUIRED.txt`; links 50 and 51 in `DATA-LINKS.txt`, and link 47 has one more test. On beta 7.80, 17 of the first 22 of their checks fail and the file of the reading rules stops; the 5 that pass are about what had to
stay as it was.

The data link tests: 54 files, 190 of 190 checks.

The whole suite on this release (26 Dec, on 0ae0323, before the push), in one go: 525 files, 486 passed, 38 skipped (the same 38 as before), 1 failed: `find-setting.spec.cjs`, whose list of the ODN rows did not have the new one. It has
now, and passes: 14 of 14. After 0ae0323 only that test and documents changed.

The meter reader was measured on pictures that are not in this repository (tools/meter-reader/README.md). Not tried here: photos of the owner's own meters, outdoors, on a phone; Safari on an iPhone; the time it takes on a slow phone.

## Beta 7.80 / 2.45.82 (on beta 7.79 / 2.45.81; main is 2.45.80): zoom, NAP numbers along the cable, a photo for each trial, data link gaps 35 to 38, the 26 interface fixes

The owner (25 and 26 Dec): six points of his own and two lists, with his answers to each choice. In the README's "What changed" (beta 7.80 / 2.45.82), with every older test changed on purpose, and in CLAUDE.md. New: the 36
files under "Beta 7.80 / 2.45.82" in `tests/regression/REQUIRED.txt`; links 48 and 49 in `DATA-LINKS.txt`.

The new tests were run on beta 7.79 too: 79 of their 87 checks fail there; the 8 that pass are about what had to stay as it was.

The data link tests: 51 files, 181 of 181 checks.

The whole suite on this release (26 Dec, on 99eb269, before the push), in one go: 518 files, 477 passed, 38 skipped (the same 38 as before), 3 failed: `t2433c` (the bin on a project's card), `t229a_v26` (a tap on the app's
name) and `t243a` (the BETA tag). Each named a button that a fix the owner picked had moved (13, 6 and 6). They were changed on purpose and pass: 80 of 80, 16 of 16, 33 of 33. Two more Python tests that need private
files, `t24221b_v28` and `t24226a_v28`, were changed for fix 25 and could not be run here. After 99eb269 only tests and documents changed.

Not tried here, for a real phone: the zoom with fingers, the camera for each trial, Safari on an iPhone, reading outdoors, and the number read from a real meter's photo.

## Beta 7.79 / 2.45.81 (on beta 7.78 / 2.45.80): the number and unit read from a meter's photo, dBm and dB, data link gaps 30 to 34

The owner (25 Dec): a list of five data link gaps, in the order 30, 31, 32, 34, 33, a commit and a test each, and a reader for the photo of the power meter. In the README's "What changed" (beta 7.79 / 2.45.81) and in
CLAUDE.md. New: the files under "Beta 7.79 / 2.45.81" in `tests/regression/REQUIRED.txt` and one more test in `link-odn-project-details-and-its-olt`; link 47 in `DATA-LINKS.txt`. No older test was changed.

Each gap's test was run on the app before its fix and failed there: 30 with a picture without a source; 31 with the approver still named and the project approved; 32 with `DEMO OLT` alone and no note; 34 with `PLA-0042`
on the title sheet, the title block and the CEF plan; 33 with "It has changed since" and the button.

The reader, on 130 made-up screens (`tests/regression/_meter.cjs`; five looks, tilted, blurred, with glare): 121 read right, 9 not read, none read wrong; the unit right on 120 and not read on 1. One of them was misread at
first (`29.54 dB` as `29.544`) and made the rule that a third decimal needs its unit after it. The reader of the Android app (ML Kit) was only imitated here. It has **not** been tried on photos of real meters yet: the
sites with sample pictures are closed to the session.

The data link tests: 43 files, 147 of 147 checks.

The whole suite on this release (25 Dec, on f198400, before the push), in one go: 482 files, 444 passed, 38 skipped (the same 38 as before), none failed. A first run, on 514a84f, was stopped after three files of the
splicing page had failed (`link-odn-nap-splitter-on-every-page`, `odn-splicing-goes-to-map-and-drawing`, `odn-splicing-shows-the-exact-nap`): a new style had the name of the highlighter's drawing and moved it.
Corrected in the app; no test was changed for it.

## Beta 7.78 / 2.45.80 (on beta 7.77 / 2.45.79; main is 2.45.69): the power meter test with photos, an ODN's project details, data link gaps 26 to 29

The owner (25 Dec): two photos and a sample (kept out of the repository) and a list of four data link gaps, in the order 29, 28, 26, 27, a commit and a test each. In the README's "What changed" (beta 7.78 / 2.45.80) and
in CLAUDE.md. New: the files under "Beta 7.78 / 2.45.80" in `tests/regression/REQUIRED.txt`; links 45 and 46 in `DATA-LINKS.txt`. Changed on purpose: named in the README.

Each gap's test was run on the app before its fix and failed there: 29 with 3 and 9 splitters (Version 1: 5 and 18); 28 with the old name kept and the two cells empty; 26 with `1:16` and `16 ports`; 27 with a new `F72`
feeder named `DEMO-FDR1 FEEDER 1` and the other version's splitters.

The data link tests: 38 files, 124 of 124 checks.

The whole suite on this release (25 Dec, on f618e4d, before any push): 475 files, 434 passed, 38 skipped (the same 38 as on beta 7.77: they need an older build or the private inputs, which never go into the
repository), 3 failed:
- `odn-splicing-goes-to-map-and-drawing`: the new entry *Power meter test* of a NAP's menu; the test updated on purpose (named in the README).
- `odn-splice-lcp-step`: it counts the page's fields, and the two photo pickers stood there from the start. Corrected in the app: they come with the first photo.
- `odn-test-form-tested-and-witnessed-by-itself`: it failed once in a while, on beta 7.77 too (seen by running both side by side). The app: an approver's QR code picked from a picture before the camera had answered was
  lost. Corrected, with its own test (`qr-picture-picked-before-the-camera-answers`, which fails without the correction every time).

After these corrections, on 527baab, every test file that touches what they changed was run again (265 files: all the data link tests, the ODN, the CEF, the As-Built and the splicing ones, the approvals, and the
three above): 264 passed, 1 skipped (one of the 38), none failed.

Found on the way and not changed: when the named As-Plan of an As-Built has none of its records and no other project has them (the As-Plan deleted, and another project given its name), the As-Built still compares
with the project of that name, as before (the owner's prompt: "else the name as it is, as today").

**Main 2.45.80 (25 Dec; the owner: "If previous beta test is a full regression passed then Push to main"):** everything of beta 7.69 to 7.78. First the files that had not run again on the final code (174 of them, on
d470f64): all passed; six of them only when repeated by themselves, the first time the computer was overloaded by other work beside them. So every file on the final code: 476 files, 438 passed, 38 skipped, none failed. On
main's copy the offline tests (8 of 8) and the difference against beta (only `VERSION`).

## Beta 7.77 / 2.45.79 (on beta 7.76.1 / 2.45.78; main is 2.45.69): the highlighter, the NAP boxes and the areas on the map; the ODN plan and its BOQ

The owner (25 Dec), eleven points, five with photos (kept out of the repository). In the README's "What changed" (beta 7.77 / 2.45.79) and in CLAUDE.md. New: the files under "Beta 7.77 / 2.45.79" in
`tests/regression/REQUIRED.txt`; links 43 and 44 in `DATA-LINKS.txt`. Changed on purpose: named in the README.

The data link tests: 33 files, 103 of 103 checks.

The whole suite on this release (25 Dec, on a38ff19, before any push): 469 files, 421 passed, 38 skipped (the same 38 as on beta 7.76.1: they need an older build or the private inputs, which never go
into the repository), 10 failed. One (`t2355h`) had met another run on its port and passed when repeated. Three were the app, corrected: the bar of the highlighted link stood over **‹ Back to splicing**
(on the Map and on the Drawing, two files), and the Tutorial's search did not find **Order of the map sheets** under Plan style. The rest were tests that did not know what changed on purpose: the NAP
row's new name, two new entries of a menu, the « with the side buttons, the narrower map; a hidden button measured as too small (it is now on the page only while a NAP is picked); and four new files
whose heading did not say the date and the version.

Found while reading those: a NAP on the other splitters than its version's was planned on its version's in its As-Built's BOQ, and the KMZ did not carry them (said here as not changed in 7.76.1; so was
the 1:8 NAP that came back in the project's own size). Both are corrected in this beta (`link-odn-nap-splitters-planned-and-in-the-kmz`).

After these corrections, on c9bdccf, every test file that touches what they changed was run again (198 files, with all the data link tests, the ODN and the As-Built ones,
and the ten above): 197 passed, 1 skipped (one of the 38), none failed.

The time to draw the map with 600 poles and 600 NAP boxes is the same with the boxes shown and hidden (about 1.3 s at zoom 16; a pan 14 to 56 ms).

Found on the way and not changed: an As-Built started before 7.77 whose As-Plan has such a NAP says so in the checks before an export; **Take the As-Plan as it is now** renews it (asked first, one
Undo). A reference KMZ loaded by hand, written before 7.77, cannot say it.

## Beta 7.76.1 / 2.45.78 (on beta 7.76 / 2.45.77; main is 2.45.69): four more data link gaps, nine photos

The owner (25 Dec): data link gaps 22, 25, 23 and 24, each fixed with its own test; then nine photos (kept out of the repository) for the same beta: the space between cables, boxes in the road,
Go to splicing, the splitters of a NAP, a cable changed on the splicing page, what passes a NAP. In the README's "What changed" (beta 7.76.1 / 2.45.78) and in CLAUDE.md ("Data links"). New: the
files under "Beta 7.76.1 / 2.45.78" in `tests/regression/REQUIRED.txt`. Changed on purpose: named in the README.

The data link tests: 28 files, 84 of 84 checks.

The whole suite on this release (25 Dec, on its last code change, before any push): 457 files, 418 passed, 38 skipped (the same 38 as on beta 7.76: they need an older build or the private
inputs, which never go into the repository), 1 failed once: `drawing-photo-opens-and-zooms`, a photo double-tapped on a phone. Run by itself it passed (6 of 6), and that test twice more beside
the rest of the run. Its two taps are 60 ms apart, so it is taken as the busy computer; the run did not keep the exact error. A full run just before it, on 1dd1405, had 4 failed: three tests that
did not know a new row or a new line of a menu, and `one-size-for-each-kind-of-word` (the numbers of what passes a NAP, 1.52 mm beside 1.70 mm), which was the app and is corrected.

Found on the way and not changed (the owner is told): an As-Plan renamed is no longer found by its As-Built (its kept planned figures stay); a 1:8 NAP of the app's own KMZ comes back with the
project's own NAP size, and the KMZ does not carry a NAP's changed splitters; two LCPs given one fiber by hand on the ODN network page both get it, and it is said, as before.

## Beta 7.76 / 2.45.77 (on beta 7.75 / 2.45.76; main is 2.45.69): one size, cables along the streets, the link highlighter; the data links

The owner (24 Dec), twelve photos and a list of data link gaps (all kept out of the repository). In the README's "What changed" (beta 7.76 / 2.45.77) and in CLAUDE.md
("Data links", "ODN (FTTH) planning"). New: the files under "Beta 7.76 / 2.45.77" in `tests/regression/REQUIRED.txt`, the list `DATA-LINKS.txt` and the workflow
`data-links.yml` (the data link tests at every push to `beta` and `main`). Changed on purpose: named in the README. Every gap of the list is done.

The data link tests: 22 files, 51 of 51 checks.

The whole suite on this release (24 Dec, on its last code change, before any push): 446 files, 406 passed, 38 skipped (the same 38 as on beta 7.75: they need an older build or
the private inputs, which never go into the repository), 2 failed, both tests that had not followed a change of this release made on purpose: `find-setting` (the list of Plan
style's ODN rows lacked the new switch) and `splice-cables-easy-to-follow` (an LCP's further outputs, on a drawing kept by beta 7.70). Both follow it now, named in the README,
and pass (14 of 14, 24 of 24); no app file changed after the run.

On GitHub (the new "Data links" check, its first run): the data link tests 51 of 51; of the 773 node tests one failed, `cef-title-block-edits`. Not the app: where `pdftotext` is not installed
the tests read a PDF by themselves (`_cef.cjs`), and that reader read every page after the first twice; it does so on beta 7.75 too. Corrected; the ten files that use it pass without
`pdftotext` (37 of 37).

## Beta 7.75 / 2.45.76 (on beta 7.74 / 2.45.75; main is 2.45.69): Version 1 as the company draws it, the splicing panel on the ODN drawings

The owner (24 Dec), ten photos (all kept out of the repository). In the README's "What changed" (beta 7.75 / 2.45.76) and in CLAUDE.md ("ODN (FTTH) planning").
New: the files under "Beta 7.75 / 2.45.76" in `tests/regression/REQUIRED.txt`; `odn-splice-many-networks.test.cjs` also draws 150 networks of Version 1 with 12C. Changed on
purpose: named in the README.

The whole suite on this release (24 Dec, on its last code change, before any push): 415 files, 376 passed, 38 skipped (the same 38 as on beta 7.74: they need an older build or
the private inputs, which never go into the repository), 1 failed: `t2427d_v28` (credits), its step 3, once. Run again it passed four times of four (alone, then three at once).
Nothing of this release touches credits and the test waits fixed times, so it is taken as the busy computer; what exactly was late is not known (its output was cut short).

## Beta 7.74 / 2.45.75 (on beta 7.73 / 2.45.74; main is 2.45.69): compact splicing, cables apart, the loss budget of each NAP

The owner (24 Dec), nine photos and an Excel form (all kept out of the repository). In the README's "What changed" (beta 7.74 / 2.45.75) and in CLAUDE.md
("ODN (FTTH) planning"). New: the files under "Beta 7.74 / 2.45.75" in `tests/regression/REQUIRED.txt`. Changed on purpose: named in the README.

The whole suite on this release (24 Dec, on its last code change, before any push): 407 files, 368 passed, 38 skipped (the same 38 as on beta 7.73: they need an older
build or the private inputs, which never go into the repository), 1 stopped: `splice-s36.spec.cjs` still looked for the CEF plan's ODF line on the detailed drawing;
changed on purpose after the run (named in the README), it passes. A first run, stopped, had found two real faults, fixed before this one: an ODF and a cable
added laid a compact detailed drawing out again (`splice-edit.spec.cjs`), and an empty step in the tutorial (the guided tour; now also in `tutorial-search.test.cjs`).

Measured, not a test, and not what the title of commit 3435339 says ("the first splice moves nothing"): made-up lines of 1 to 12 dummy NAPs, the detailed drawing kept, then
spliced. One fiber by hand: the boxes shift 3 to 11 mm (7.73: 6 to 12 mm). Then twelve: laid out again in most cases, as in 7.73, on 1 or 2 sheets (7.73: 1 to 5). A route set
(its second cable, later, is written under the ODF, over the row that now starts there): boxes move in 12 of 12 (7.73: 7 of 12), in 6 of them at another size of words.

## Beta 7.73 / 2.45.74 (on beta 7.72 / 2.45.73; main is 2.45.69): ODN Version 1, boxes within the road, fibers straight across

The owner (24 Dec), five pictures and two reference designs (all kept out of the repository). In the README's "What changed" (beta 7.73 / 2.45.74) and in CLAUDE.md
("ODN (FTTH) planning"). New: the files under "Beta 7.73 / 2.45.74" in `tests/regression/REQUIRED.txt`. Changed on purpose: named in the README.

The whole suite on this release (24 Dec, on its last code change, before any push): 397 files, 359 passed, none failed, 38 skipped (the same 38 as on beta 7.72: they
need an older build or the private inputs, which never go into the repository).

## Beta 7.72 / 2.45.73 (on beta 7.71 / 2.45.72; main is 2.45.69): ODN (FTTH) planning

The owner's ODN prompts of 21 Dec, sessions 1 to 11, as one beta (the owner, 23 Dec). In the README's "What changed" (beta 7.72 / 2.45.73) and in CLAUDE.md
("ODN (FTTH) planning (7.72)"). New: the files under "Beta 7.72 / 2.45.73" in `tests/regression/REQUIRED.txt`. Changed on purpose: named in the README.

The whole suite on this release (23 Dec, before the push to beta): 384 files, 38 skipped (they need an older build or the private inputs, which never go into the
repository), 339 passed, 7 failed. Two real faults, fixed: the BOQ's splicing rows on CORE and ACCESS had the drawing's short names (`splice-s36`; now also held by
`splice-v2`), and the network type's chips on New project were 42 px high (`ui-text-size`, `newproj-territory-first`). Four older tests followed a change made on
purpose: `plan-export`, `rta-strategy`, `plan-templates` (the ODN card is hidden on ACCESS) and `fields-that-must-travel` (Export's cable route tick, listed). Then
beta 7.71's last fixes were put under this release, and the 156 files that touch splicing or the ODN work, the seven among them, were run on the result: all passed.

## Beta 7.71 / 2.45.72 (on beta 7.70 / 2.45.71; main is 2.45.69): splicing drawings that can be followed

The owner (23 Dec), with the splicing PDF of an As-Plan (kept out of the repository): "Single Line diagram legends is a mess", "Details splicing is a mess. i
cannot see where the wires is going". In the README's "What changed" (beta 7.71 / 2.45.72) and in CLAUDE.md ("Splicing drawings that can be followed (7.71)").
New: `splice-cables-easy-to-follow.test.cjs`, `splice-easy-to-follow-in-the-app.spec.cjs`. Changed on purpose: named in the README.

The whole suite on this release (23 Dec, before the push to beta): 344 files, 38 skipped (they need an older build or the private inputs, which never go into the
repository), 305 passed, 1 failed, 3883 checks in all. The one: `splice-cables-easy-to-follow` (a real fault: the ratio printed in a splitter's wedge, `1:8`, was a
little smaller than the smallest words the drawings may have). It is fixed since. After that fix the 35 files that draw or open the splicing details (197 checks,
the browser ones included) ran again and all pass, not the whole suite: the fix is that one text's size.

## Beta 7.70 / 2.45.71 (on beta 7.69 / 2.45.70; main is 2.45.69): the owner's five pictures, the As-Built's plan

The owner (23 Dec), five pictures (kept out of the repository) of the Drawing and the splicing details: photos opened from the Drawing and zoomed, the long
lines of a NAP's symbol, the detailed splicing on too many sheets, the splicing page on a phone; "push to beta and let me check if all passed". The owner's
answers: "Fold when I press Arrange", "Drawing first". Each in the README's "What changed" (beta 7.70 / 2.45.71) and in CLAUDE.md ("Photos on the Drawing,
and the splicing's sheets (7.70)"). New in `tests/regression/` (under `# Beta 7.70 / 2.45.71` in `REQUIRED.txt`): five files, named in CLAUDE.md. Changed on
purpose (named in the README): `splice-page`, `splice-edit`.

Then, for the same push (two PDFs, kept out of the repository): "why is the asplan and asbuilt differ? the asbuilt is started from the asplan. fix it and
push to beta at the same time". In the README ("The As-Built draws the same plan as its As-Plan") and in CLAUDE.md ("The As-Built's plan is the As-Plan's
(7.70)"). New: `asbuilt-plan-same-as-asplan.spec.cjs`.

The whole suite on this release (23 Dec, before the push to beta): 342 files, 38 skipped (they need an older build or the private inputs, which never go
into the repository; `t24333e` skipped two of its parts for the same reason), 301 passed, 3 failed, 3862 checks in all. The three: `drawing-tools` and
`drawing-labels` (a real fault: with its new Photo button the pole's card on a phone in Edit took two rows; it stays one row now, in short words where
the whole ones do not fit) and `regression-suite-intact` (the first comment of two new test files, without the words Found and Fixed in). All three pass
since. After that fix every browser test that touches the card or the selection on the Drawing ran again (37 files, and the offline and records ones),
not the whole suite: the fix is in the card's row only.

## Beta 7.69 / 2.45.70 (on beta 7.68 / 2.45.69; main is 2.45.69): the navigation list

The owner (23 Dec), a list of six navigation gaps: "check with the current beta version and see attached file prompt if it is true, have it tested and push to
beta for my testing after passed". All six were true on beta 7.68. Each in the README's "What changed" (beta 7.69 / 2.45.70) and in CLAUDE.md ("Navigation: the
plans, the records and the way back (7.69)"). New in `tests/regression/` (under `# Beta 7.69 / 2.45.70` in `REQUIRED.txt`): twelve files, named in CLAUDE.md.
Changed on purpose (each named in the README): `asbuilt-projects-lists-cef-plans`, `pane-open-in-drawing`, `splice-page`, `asbuilt-starts-from-asplan`,
`roads-again`, `drawing-labels`, `newproj-territory-first`, `ui-newproj-errors`.

The whole suite on this release (23 Dec, before the push to beta): 336 files, 298 passed (3857 of 3857 checks), none failed, 38 skipped (they need an older build or the
private inputs, which never go into the repository; `t24333e` skipped two of its parts for the same reason). It was run once on fix 1 alone and once on the finished
release, not after each fix; each fix ran its own tests and those of the screens it touches.

## Beta 7.68 / 2.45.69 (on beta 7.67 / 2.45.68; main stays 2.45.66): edit project details, the As-Plan's old route, plain pane rows, the device's word

The owner (23 Dec), five points with four pictures and a project file (kept out of the repository), a demo first, then "demo is very good. push it now to
beta and then do test to be push to main". Each in the README's "What changed" (beta 7.68 / 2.45.69) and in CLAUDE.md ("Edit project details, ... (7.68)").
New in `tests/regression/` (under `# Beta 7.68 / 2.45.69` in `REQUIRED.txt`): `edit-project-details`, `asplan-route-not-a-second-cable`,
`projects-pane-like-layers`, `device-words` (`.spec.cjs`). Changed on purpose (each named in the README): `asbuilt-from-asplan-gets-reference`,
`pane-ticks-overlay`, `project-folders-moveover`, `project-folders.spec`, `pane-rows-menus-undo-dates`, `recently-deleted`, `pane-open-in-drawing`,
`globe.spec`.

Pushed to beta on the owner's word with the tests nearest to the change run (the new ones, the changed ones, the offline ones, and the 28 files about the
pane, the folders, the reference and the Globe's bar).

Run once, 23 Dec 2026, all 324 files in parts side by side (each on its own copy and ports): 270 passed, 38 skipped (they need the private inputs), 16 failed,
each looked into: all were tests written for the words or the pane before 7.68, no fault of the app. The app's files are the same as pushed. Updated on
purpose, never loosened, and passing since:
- The browser is a computer's, so the words are "this computer" (they were "this phone"): `plan-keep.spec`, `roads-again.spec`, `plan-export.spec` (the phone cases
  still read "phone"), `cef-company.spec`, `client-plan-template.spec`, `share-take-cef-plans-only.spec`, `plan-export-leaves-out-pictures-silently.spec`,
  `globe-backup-and-restore.spec` (its computer case), `t24333a.py`, `t24333e.py`, `t2433c.py` (its helper is used by `t24332e.py`, `t24333c.py`, `t24333f.py`,
  `t2433d.py`: the same failure, those files unchanged).
- The device's word is now in the source as `${DEV}`: `image-preparation.test` (its sandbox gets the word), `share-replace-keepboth.test`,
  `team-mailbox-put-two-copies-together.spec`.
- The pane: `smoke21.py` (a task in its folder is named by its kind, so it is found by its project; a row's buttons are pressed on the row pointed at;
  what is hidden is not measured).
- Changed the same way but **not run** (they need the private inputs): `t24220b.py`, `t24220b_v25.py`, `t24218a_v28.py`, `t235c.py` (the word), `t24228a_v243.py`,
  `t24227a_v28.py` (the row pointed at first).
Not covered by a test (left for the owner's check): the owner's own project with the two routes at a moved pole; a real tablet and a real phone's browser in
desktop mode; the pane with the owner's own project names.

## Beta 7.67 / 2.45.68 (on beta 7.66 / 2.45.67; main stays 2.45.66): the Projects pane, look-alike projects, the Globe's tools in the top bar

The owner (22 Dec), seven points with three pictures (kept out of the repository), "push to beta for my testing after passed": a new project on
the very top and asked when it is a duplicate; Esc cancels New project; Expand / Collapse all on a right-click; smaller rows and the details of an
open project folder; Undo; Date added sorting; a computer opens in the Globe view with the Globe's tools always in the top bar. Each in the README's
"What changed" (beta 7.67 / 2.45.68) and in CLAUDE.md ("Projects pane, look-alike projects and the Globe's top bar (7.67)").
New in `tests/regression/` (under `# Beta 7.67 / 2.45.68` in `REQUIRED.txt`): `newproj-top-duplicate-esc`, `pane-rows-menus-undo-dates`,
`globe-tools-in-topbar` (`.spec.cjs`); new `projfold-sort-lookalikes.test.cjs`. Changed on purpose (each named in the README): `globe.spec`,
`ui-newproj-errors`, `project-folders.spec`, `project-folders-moveover`, `newproj-territory-first`, `fields-that-must-travel`, `smoke21`, `t2433c`.
Not covered by a test (left for the owner's check): the pane with the owner's own project names and number of projects; Undo of a project deleted
that was shared by the team mailbox.

Run once, 22 Dec 2026, all 320 files in three parts side by side (each on its own copy and ports; `t229b` 20 times): 280 passed, 38 skipped (they need the private inputs),
2 failed, both looked into and passing since: `smoke21` (a real fault of 7.67: in a narrow pane the task you work on had no name; the pane's row styles in `index.html` fixed,
a check added to `pane-rows-menus-undo-dates`; its P3 looks for the icons in the whole row) and `t2433c` A7 (changed on purpose: the More icon is there the first time).
That fix went into the copies while the run was on. Run again on the final version: `smoke21` (26 of 26), `t2433c` (80 of 80), `globe.spec`, the only other file about the pane
that had run before the fix, and the new and changed pane tests. All passed.

## Beta 7.66 / 2.45.67 (on beta 7.65 / 2.45.66; main stays 2.45.66): the New project form, Projects as folders, shared photos, label lines

The owner (19 Dec): the New project form and Projects demo with its prompt, the answers to the A0 questions ("i want only one beta. just give
me all test needed after its release"; a PAT "will use the asbuilt as reference but it will not create a new plan from that as build"; keep
every folder menu item and add Delete project, Cut, Paste or Move to folder), and the label lines ("can you disable by default all line pointing
same as this one? ... allow user to turn it on one by one or all similar as needed. Push to include on the new beta."). Each in the README's
"What changed" (beta 7.66 / 2.45.67) and in CLAUDE.md ("Project folders, the New project form and shared photos (7.66)"):
- N1: a label's line back to what it names off by default; the Drawing's Line (This one, All like it) and Plan style's Lines to the pole.
- B1-B4: New project as Territory, Project, Task, Type; the online sheet optional; folder and task names.
- B5: Projects as Territory › project folder › tasks; the move-over (OK, Put them back), Sort into project folders; folders readable in Dark.
- B6-B9: Add a task; an As-Built with the As-Plan's photos by their ids (one photo store, copy on write); Defects and FAT from the project;
  a PAT with the As-Built as a view-only reference.
- B10: Share the project / Share this task. B11: ticks show other tasks on the map, a phone too (at most 10). B12: the pencil opens the
  task's Drawing with Plan, CEF plan and Splicing tabs. B13: the Globe's Layers heading tick.
New in `tests/regression/` (under `# Beta 7.66 / 2.45.67` in `REQUIRED.txt`): `label-lines-off-by-default`, `newproj-territory-first`,
`sheet-site-optional`, `project-folders-moveover`, `add-task-from-earlier`, `photos-shared-between-tasks`, `share-folder`, `pane-ticks-overlay`,
`pane-open-in-drawing`, `layers-master-tick` (`.spec.cjs`). Changed on purpose (each named in the README): `drawing-labels`, `drawing-notes`,
`drawing-photos`, `drawing-tools`, `drawing-napbox`, `drawing-menu`, `ui-newproj-errors`, `ui-text-size`, `tutorial-search`, `t24219b.py`,
`t24227a_v28.py`, `project-folders.spec`, `asbuilt-starts-from-asplan`, `asbuilt-from-asplan-gets-reference`, `asbuilt-cef-copies-run`,
`cef-ug-locked-fibers-kept-on-reopen`, `cable-id-on-plan-kmz-boq`, `project-folders-moveover`; `project-folders.test` got new cases.
Not covered by a test (left for the owner's check): Add and send through the team mailbox (Who does it) and Share the project to field
partners through a real mailbox; crop, rotate or stamp on a photo two tasks share, Recently deleted's Restore and Empty for such a photo, and a
share of the As-Built alone opened on a phone that never had the As-Plan; the Globe view's hiding of the working project (its older tests).

Run (22 Dec), on the copy of beta a1ba2a3 with the changes (e94721b): each part's own and related tests while it was made, a quick suite on the
B5 step (1,212 of 1,218 passed then, 3 skipped; its 3 failures, the cable-ID plan hashes and the Dark contrast of the new folders, fixed and run again: the theme
and Globe files 34 of 34), then the whole suite once: `python3 tests/run_all.py`, **316 files: 278 passed, 0 failed, 38 skipped (the private
inputs, as before) · 3,759 of 3,759 checks**. The container restarted at about 04:02 after 110 files (109 passed, 1 skipped; 1,958 checks);
the other 206 ran then with `--only` and `--repeat t229b=20` (169 passed, 37 skipped; 1,801 checks; t229b 20 of 20 runs; 160 min), so every
file ran once. Still to run: the 38 files that need the private inputs.

## Beta 7.65 / 2.45.66 (on beta 7.64 / 2.45.65), then main 2.45.66: the photo viewer, the owner's five answers, F-a, F-b, F-c

The owner (19 Dec): the photo-tap flow drawn for them, the five answers to 7.64's questions and three fixes, "rectify and build these, have it
tested and push beta and then to main without retesting full regression twice. must test only once." Each in the README's "What changed"
(beta 7.65 / 2.45.66) and in CLAUDE.md ("Photo viewer, the five answers and three fixes (7.65)"):
- P1: a tap on a photo of Records › Photos shows it full size (‹ Photos, its place, swipe / ‹ › / arrow keys; Map, Drawing, Record, each with
  ‹ Photo back to it).
- P2: the strip's Records carries the number of captures (a coworker's records too); a tablet on its side keeps the strip; folded map tools
  leave My location; a computer has no Photos button.
- F-a: a tap on a NAP's box picks the NAP (its block, label and ID move together); app-added closures and NAPs are said to be the user's.
- F-b: a RUN's cable ID shows with the splicing's leg (C-12-L1) on the plan, the Drawing, the KMZ, the BOQ and the CEF plan's labels.
- F-c: a whole connection is lit through an existing closure with no splices.
New in `tests/regression/` (under `# Beta 7.65 / 2.45.66` in `REQUIRED.txt`): `splice-lit-connection-through-pass-through-closure.spec.cjs`,
`auto-closures-move-on-the-drawing.spec.cjs`, `cable-name-with-leg-as-splicing.spec.cjs` (3), `photo-view-from-records.spec.cjs` (8),
`strip-count-tablet-location.spec.cjs` (3); each failed without its change. Changed on purpose (each named in the README): `ui-records-photos`,
`ui-map-tools-fold`, `theme`.

Run (19 Dec), on the copy of beta e9b94c4 with the changes: each change's own and related tests while it was made (the F-b run: 35 files,
222 tests; the photo, strip and fold files; tutorial, offline and suite-intact 55 of 55), then the whole suite once: `python3 tests/run_all.py`,
**268 files passed, 0 failed, 38 skipped (the private inputs, as before) · 3,740 of 3,740 checks**. The container restarted at 17:14 after 179
of the 306 files (142 passed, 37 skipped, none failed); the other 127 ran then with `--only` (126 passed, 1 skipped: t2357a; 553 of 553 checks,
57 min), so every file ran once. Main: the same tree with `VERSION` 'polecam-v2.45.66' (no -b part): `offline.test.cjs` and `offline.spec.cjs`
there 8 of 8, and `git diff` against beta only that line.

## Beta 7.64 / 2.45.65 (on beta 7.63 / 2.45.64; main stays 2.45.60): the owner's third interface demo: the gallery button, Records with every photo, the map tools fold

The owner (19 Dec), with the third interface demo (the "next step button" demo) and the go-ahead for beta 7.64 / 2.45.65. Three changes,
each in the README's "What changed" (beta 7.64 / 2.45.65) and in CLAUDE.md ("Gallery button, Records and photos, and map tools (7.64)"):
- B1: on a phone or a tablet the Next step strip never shows on the map; one round button at the bottom right (`#sumIcon`, the new
  `i-gallery` symbol, never the camera) with the number of captures (`#sumCount`: none at 0, 99+) and the state's colour; a tap opens
  Records on Photos with the next step at the top (`#listNext`, its button with the step's icon). A computer keeps the strip.
- B2: Records has two views, List (as before) and Photos (`#listPhotos`: every photo of the project from `ppxList`, a tap runs
  `findPick`); the phone remembers the last view (`S.listView`); the round button opens Photos. The computer's Photos button and panel
  are unchanged.
- B3: on a phone a navy button at the foot of the map buttons (`#mapToolsBtn`, the new `i-tools` symbol when folded) folds them away
  (`.mapbtns.shut`) and brings them back; they start open and the phone remembers (`S.mapTools`); route editing shows them. A computer
  has no fold.
New in `tests/regression/` (under `# Beta 7.64 / 2.45.65` in `REQUIRED.txt`): `ui-next-step-gallery.spec.cjs` (10: the owner's nine
cases and the largest text size at 360 x 740), `ui-records-photos.spec.cjs` (8), `ui-map-tools-fold.spec.cjs` (7). The shared helpers
`nextStep`, `runStep` and `openRecords` in `tests/regression/_app.cjs`. Changed on purpose (each named in the README): `ui-next-step`,
`ui-text-size`, `theme`, `globe` (line 205), `ui-map-buttons`, `tutorial-search` (three 7.64 lines), `regression/v225/tour.py`,
`regression/v24228/t24227a_v28.py` (this one needs the private inputs: only compiled here, not run).

Run (19 Dec), on the copy of beta ff32f32 with the changes:
- the quick suite after each commit (`node --test --test-concurrency=3 tests/*.test.cjs tests/*.spec.cjs tests/regression/*.test.cjs
  tests/regression/*.spec.cjs`): B1 1171 tests, 1168 passed, 3 skipped; B2 1179, 1176 passed, 3 skipped; B3 1186, 1183 passed,
  3 skipped; 0 failed each time (the three skipped: two screenshot tests without `SHOTS_DIR` and one that needs the private template);
- the whole suite (`python3 tests/run_all.py`) on c131d8a, in one run: 301 files, 263 passed, 0 failed, 38 skipped, 3704 of 3704
  checks (231 min); the three new files (gallery 10 of 10, records and photos 8 of 8, map tools 7 of 7), the changed tests (`tour.py`
  8 of 8) and `regression-suite-intact` among them. The 38 skipped are the same 38 as 7.63's run: they need the private inputs, which
  are not in this public repository (`t24227a_v28.py`, changed on purpose, is one of them). The owner's rule for this release asks for
  nothing skipped, so it was pushed to its claude/ branch, not to beta, until the owner says.

Still to try on a phone (the APK and the `/beta/` site), with a real project:
- A new survey project: no strip and no words over the map, only the round gallery button at the bottom right with no number; capture a
  pole with the big camera: "1" shows on it, and the map buttons sit just above it.
- Capture more: the number goes up. Tap the round button: Records opens on Photos with the next step at the top; its button (the route
  icon on Link the route) runs the step. Switch to List: the list as before. Tap a photo: the map goes to its pin and its record opens.
- FAT pin visit: the round button is navy with the yellow ring; the Next block in Records says "Open the pin" and the visit card opens.
  Ready to complete: the round button is green.
- Largest text size and the Outdoor look: the button, its number and the Next block are readable; nothing covers the map buttons or
  Add Pin. The guided tour's steps about the next step point at the round button or the Next block.
- No Photos button on the phone's map, tools open or folded. The map tools button: fold, only the navy button stays; reopen the app,
  still folded; tap it, they all come back; start route editing with them folded, the route buttons show.
- On a computer, nothing changed.
Also: the files with the private inputs; Firefox and Safari.

## Beta 7.63 / 2.45.64 (on beta 7.62 / 2.45.63; main stays 2.45.60): the owner's gap list G3-1 to G3-3

The owner (18 Dec), with the gap list of what beta 7.62 left (G3-1 to G3-3). The owner's answers (18 Dec): version 7.63 / 2.45.64;
G3-2 (STOP AND ASK) **"B. Count the CEF plan's loop"**: a site with a CEF plan drops the route's entrance loop and counts its CEF plan's
riser loop (only the loop, not the CEF plan's aerial run, which the route's cable covers up to the riser); sites without a CEF plan keep
the 15 m; the 7.62 loop test changed on purpose. In the made-up project: A (7.62) 45 m of loops (MAPLE HILL's and CEDAR POINT's entrances
on the 24C and TP-1005's riser closure, 15 m each); B 25 m (TP-1005 15 m on the 24C, MAPLE HILL's CEF loop 10 m on its 12C LIGHT,
CEDAR POINT's CEF plan none). G3-3: "Yes, include it". Each part is in the README's "What changed" (beta 7.63 / 2.45.64), in CLAUDE.md
("The gap list of 18 Dec (beta 7.63)") and, for the splicing data, in `vendor/splice/README.md` ("Beta 7.63"); the CEF engine
(`vendor/cef`) is not changed. One new file per problem in `tests/regression/` (under `# Beta 7.63 / 2.45.64` in `REQUIRED.txt`), each
failing on 7.62's app and passing after its fix, each with cases of unchanged behaviour that pass on both:
- G3-1: `cef-riser-closure-keeps-cef-size.spec.cjs` (10; on 7.62's app cases 1 to 7 fail, the three "as before" cases pass);
- G3-2: `cef-site-counts-cef-riser-loop.spec.cjs` (7; on 7.62's app 5 fail, the two "as before" cases pass);
- G3-3: `asbuilt-projects-lists-cef-plans.spec.cjs` (3; on 7.62's app case 1 fails, the two "as before" cases pass).
Changed on purpose: `cef-entrance-loop-counted-once.spec.cjs` (G3-2: its cases 1, 2 and 4 count no route loop at the entrance of a site
with a CEF plan; every other check as before).

Run (18 Dec), on the copy of beta 39332e5 with the changes:
- each new file alone, all passing (G3-1 10 of 10, G3-2 7 of 7, G3-3 3 of 3) and the changed loop test 4 of 4; on 7.62's app each new
  file fails as said above;
- with the files each part could touch (on G3-1 and G3-2: the CEF, riser, As-Built, splicing, closure, BOQ and loop specs; 41 files):
  239 tests, 237 passed, 2 skipped, 0 failed;
- the whole suite (`python3 tests/run_all.py`) on e560d4d, in one run: 298 files, 259 passed, 38 skipped (private inputs), 1 failed,
  3674 of 3675 checks (232 min). The one failure: `cef-many-plans-kept.test.cjs` (E18), which runs `cefSave` on its own; G3-1's line
  there read the app's records. Fixed in 824e7af without changing that test (the pole record's follow on the CEF save now runs from
  `splCefCopy`, `cefSavedRiser`); then that file 4 of 4, and the 31 files that use the CEF editor, its save or the riser closure (with
  the new and changed files, `offline` and `regression-suite-intact`): 164 tests, 163 passed, 1 skipped, 0 failed. The whole suite was
  not run again after that one-line move.

Still to try on a phone (the APK and the `/beta/` site), with a real project:
- G3-1: open the pole record of the riser pole, save it, open the project again: the closure still shows the CEF plan's size, labelled
  "from the CEF plan".
- G3-1: change a route fiber near the riser pole and run the splicing: the closure's size is unchanged and the approval QR is still valid.
- G3-1: change the CEF plan's closure size (its UG cable) or New / Existing in the CEF plan and save: the pole record follows.
- G3-1 and G3-2: export the BOQ: the closure size at the CEF sites, no route loop at the entrance of a site with a CEF plan, and the CEF
  plan's riser loop on its aerial cable (`CEF_AE_LOOP`, the BOQ table's "CEF riser" row); a site without a CEF plan keeps its 15 m loop.
- G3-3: open an As-Built with CEF plans and check the Projects screen (a row for each site, Open opens its plan).
Also: the files with the private inputs; Firefox and Safari.

## Beta 7.62 / 2.45.63 (on beta 7.61 / 2.45.62; main stays 2.45.60): a splice made by hand keeps the ODF's ports and the dummy NAPs; the owner's leftover list L1 to L6

The owner (18 Dec), with two splicing PDFs (before and after splicing at a closure): "BEFORE AND AFTER SPLICING DESTROYS THE CLOSURE
CONNECTIONS AND THE ODF PORTS IS NOT SHOWN. PLEASE FIX"; then, with the leftover list of beta 7.61 (L1 to L6): "can you add this fix
requirement as well? push all to beta if passed". The owner's answers (18 Dec): version 7.62 / 2.45.63; L4 kept in the CEF plan; L5 the
CEF plan's loop kept (it was not counted twice: test only); L6 sent to the team with the project; L2 (STOP AND ASK) records changed on
site skipped. Each part is in the README's "What changed" (beta 7.62 / 2.45.63), in CLAUDE.md where a rule changed (B, D, E, H) and, for
the splicing, in `vendor/splice/README.md` ("Beta 7.62"). One new file per problem in `tests/regression/` (under `# Beta 7.62 / 2.45.63`
in `REQUIRED.txt`), each failing on the code before its fix and passing after it:
- the splice fix: `splice-hand-splice-keeps-odf-ports-and-dummy-naps.test.cjs` (3; on 7.61's engine 2 of 3 fail);
- L1: `cef-odf-copy-keeps-onsite-approval.spec.cjs` (5; case 1 fails on 7.61);
- L2: `asbuilt-cef-copies-run.spec.cjs` (6; on 7.61's app 4 fail, the two cases of unchanged behaviour pass; without the owner's
  on-site rule its case 5 fails);
- L3: `cef-ug-locked-fibers-kept-on-reopen.spec.cjs` (5; on 7.61's `ask.js` 4 fail);
- L4: `cef-auto-closure-id-kept.spec.cjs` (5; before L4 4 fail);
- L5: `cef-entrance-loop-counted-once.spec.cjs` (4; no app change: the loop was counted once);
- L6: `asbuilt-from-asplan-gets-reference.spec.cjs` (6; on 7.61's app 5 fail, the unchanged case passes; its case 6 also fails with
  only the 7.57 slip put back).
Changed on purpose: `asbuilt-starts-from-asplan.spec.cjs` (L3: CEDAR POINT's CEF UG cable on F13-24 too, checked by its fibers).
Found, not fixed (the same on beta 7.61): the pole record's form, saved, sets a CEF riser closure's size to the route cable's (24C in the
made-up project) where the CEF plan says 72C. Noted for the owner (L5): the route's entrance loop is on the 24C at the site; the CEF plan's
own loop on its aerial cable at the riser is not in the BOQ.

Run (18 Dec), on the copy of beta 2ff4e64 with the changes:
the splice fix: the splicing and CEF unit files (28 files): 148 of 148; the splicing and CEF browser specs (33 files): 198 of 198;
`offline.test`, `regression-suite-intact`, the TomTom numbers check: 18 of 18; `tutorial-search`, `fields-that-must-travel`: 46 of 46;
the quick suite (`node --test --test-concurrency=3 tests/*.test.cjs tests/*.spec.cjs`) on 638ed9a: 825 tests, 822 passed, 3 skipped,
none failed (35 min).
L1 to L6: each new file alone, all passing; with the files each could touch: L3 (the As-Built, riser, share, splicing scenario specs and
the splicing unit files): all passing; L4 (riser, share, fields-that-must-travel, the CEF drawing and template tests, L3): 102 of 102;
L6 (the As-Built, reference KMZ, New project, BOQ, plan-grounding, existing-cable, add-pin specs): 83 tests, 82 passed, 1 skipped (a
screenshot test); L2 (the As-Built, CEF ODF, riser, site pin, riser-detail, plan-grounding, fields-that-must-travel specs, L1, L4, L6): 74 tests, 73
passed, 1 skipped (a screenshot test).
The whole suite (`python3 tests/run_all.py`) on 5e47da3, in one run: 295 files, 256 passed, 38 skipped (private inputs), 1 failed,
3654 of 3655 checks (229 min). The one failure: `team-setup.spec.cjs` 7 of 8, its QR code read from a picture (it times out when other
files run beside it); run alone after: 8 of 8. Nothing of it changed in 7.62. The regression suite ran whole, the seven new files among them.

Still to run: the files with the private inputs; on the APK and the `/beta/` site: a splice made by hand on a real closure (the ODF's
ports and the dummy NAPs shown before and after splicing), a CEF plan's ODF copied onto an approved site (L1), an As-Built from a real
As-Plan with its CEF plans (L2, the ODF copy and a record changed on site), locked UG fibers opened again (L3), an ID typed for a
closure the CEF adds (L4, the CEF sheet), and the As-Built's reference and its planned BOQ (L6); Firefox and Safari.

## Beta 7.61 / 2.45.62 (on beta 7.60 / 2.45.61; main stays 2.45.60): the owner's fix list of 17 Dec

The owner (17 Dec), with a list of fixes in groups A to H: "add this fixes to beta. after all passed, record all these beta updates and
see to it that it will all push to main, making main equals beta after i confirm to push to main." Run order A, D, C, F, E, G, H;
group B left out (CEF edits after an on-site approval stay allowed, the owner, 17 Dec). Each part is in the README's "What changed"
(beta 7.61 / 2.45.62), in CLAUDE.md ("The fix list of 17 Dec (beta 7.61)") and in `vendor/splice/README.md` ("Beta 7.61"); each fix
has its own file in `tests/regression/` (listed in `REQUIRED.txt` under `# Beta 7.61 / 2.45.62`). Changed on purpose (see the README):
`share-replace-keepboth.spec.cjs`, `fields-that-must-travel.test.cjs`, `tutorial-search.test.cjs`, and the numbers check of
`regression/satellite-tomtom-closeups.test.cjs` (it pinned 2.45.61 / 7.60).

Run before the push (17 Dec), on the copy of beta 77e1f0e with the changes:
each group's new and changed test files alone as it was built, all passing; then the files that touch the splicing, the CEF plans,
sharing and New project together (the splicing, CEF, KMZ, houses, plan-grounding, existing-cable, add-pin, New project and sharing
specs, and the new files of D, E, F, G and H): 151 tests, 150 passed, 1 skipped (a screenshot test), none failed.
The whole suite (`python3 tests/run_all.py`) on c3d1003, in one run: 288 files, 249 passed, 38 skipped (private inputs), 1 failed,
3620 of 3621 checks (218 min). The one failure: `regression/satellite-tomtom-closeups.test.cjs` 7 of 8, its check of the numbers
(2.45.61 / 7.60 pinned); changed on purpose as above, then 8 of 8 with the beta numbers and with main's (`polecam-v2.45.62`, no `-b`),
and a wrong or mismatched number still fails it; `regression-suite-intact`, the TomTom test and `offline.test.cjs`: 18 of 18.
The regression suite ran whole, the seven new files among them.

Not done (each taken up in beta 7.62, the owner's leftover list: L4, L6 and L2): an automatic CEF closure has no record to take its ID
back; H does not set the As-Built's reference KMZ; the ODF and riser syncs (D, E) work on As-Plans only.

Still to run: the files with the private inputs; on the APK and the `/beta/` site: a CEF plan's ODF on the site record and the
splicing (D), the banners and the BOQ note (C), the cable ID on the plan, the KMZ and the BOQ (F), a site pin moved and a riser closure
on the pole (E), *Take its CEF plans only* from a real shared file (G), and a new As-Built started from a real As-Plan, its CEF plans
and its splicing (H); Firefox and Safari.

## Beta 7.60 / 2.45.61 (on beta 7.59 / 2.45.60; main stays 2.45.60): Satellite with TomTom close-ups, sheet script v2.43.12

The owner (17 Dec), with a brief of the satellite close-ups: Esri stays the satellite map; TomTom's satellite (with roads and names)
takes over only where Esri has no closer imagery at that zoom, on the free tier only, with its own guard (counts, caps, pauses), the key
only in the online sheet (v2.43.12, with a "Map use" tab), off until the sheet turns it on. "push to beta for my testing" (not main).
Its parts are in the README's "What changed" (beta 7.60 / 2.45.61) and in CLAUDE.md ("Satellite: Esri with TomTom close-ups").
Changed on purpose: `t2351d_v2432` counts 21 admin topics (with *TomTom close-ups: get and enter the free key*, which has its
"To remove" step) and looks for the TomTom step in *Remove or undo admin settings*.

Run before the push (17 Dec), on the copy of beta 75152bc with the changes:
the quick suite (`node --test --test-concurrency=3 tests/*.test.cjs tests/*.spec.cjs`): 821 of 825 passed, 3 skipped (two screenshot
tests and the private template), 1 failed: `team-setup.spec` Scan QR from a picture (its 45 s wait under load; the whole file alone
through `run_all.py`: 8 of 8).
The whole suite (`python3 tests/run_all.py`) in two parts: the first was cut short after 167 of the 281 files (128 passed, 37 skipped,
2 failed: that `team-setup.spec` test again, and `t2351d_v2432`, changed on purpose as above); then the 114 files not reached and
those two: 115 passed, 1 skipped (`t2357a`), none failed, 1234 of 1234 checks (108 min). Together: all 281 files, 243 passed,
38 skipped (private inputs), none failed. The regression suite ran whole both times, `satellite-tomtom-closeups.spec.cjs` 5 of 5
and `.test.cjs` 8 of 8 (with `sheet_stub_test_v24312.js`, 32 checks).

Not checked here (no real key in this session, as the owner asked): what TomTom sends for a tile where it has no imagery, and how a
quota 429 reads next to a rate 429 (both handled from what the documentation says: see the README entry). Still to run: the files
with the private inputs; the sheet script v2.43.12 installed by hand with the real key (Settings rows, a read with `tt=1`, the Map use
tab filled at sync); the APK and the `/beta/` site at Kabacan zoom 19 and 20 (TomTom shown, the pill, the attribution, the terms
screen once, the counts in Settings › Maps and Admin › Setup); Firefox and Safari.

## Beta 7.59 / 2.45.60 = main 2.45.60 (on beta 7.58 and main 2.45.59): Admin home, one kind of invite, the sheet's Lists tab, Recently deleted, the splicing logo, ODF names picked alone, Automatic closures

The owner (16 Dec), with a brief of an admin and invites review ("can we add this interface to the next update and for push to beta
and main?", then "Push to both"), and three more asks the same day: the Company logo on the splicing details ("include on the 7.59
push beta and main"), the two ODFs on the single line picked differently, and automatic closures ("include this on the latest beta and
main updates. the app should detect 2km and 4km limit and ask user to add the dummy nap and closures as this is needed", with a button
shown only while one is needed). Main takes the beta's files as they are, with its own `VERSION` (`git diff origin/beta` on main: the
`VERSION` line only). Each change is in the README's "What changed" (beta 7.59 / 2.45.60, each entry naming the tests it changed on
purpose) and in CLAUDE.md ("Admin, invites, lists, delete and the splicing logo (7.59)", "Automatic closures (beta 7.59)").

1. **Your company card and Admin home** (B1): six pages; All settings on one page asks about changes not sent.
2. **One kind of invite** (B2, sheet script v2.43.10): it ends and can be stopped; who joined; old links still open.
3. **Dropdown lists from the sheet's Lists tab** (B3, sheet script v2.43.10): the ten lists, inspection types, extra pole prefixes and
   the deficiency checklist ("Deficiency: <category>" columns).
4. **Recently deleted** (B4): 7 days, Undo, Restore, Empty now.
5. **The Company logo on the splicing details**: the same logo as the plan drawings (Settings › Exports and files › Company logo), in
   the title block's lower left on the PDF, the screen and the DXF; the splicing DXF is now AutoCAD 2000 with the logo as a picture kept
   next to it (a ZIP with the DXF and COMPANY_LOGO.png / .jpg).
6. **ODF names picked alone**: an ODF at a cable's far end on a plain pole ("NOT NAMED YET") is picked in pieces as every ODF is.
7. **Automatic closures**: Plan style › Automatic closures (On): the app finds where a new cable runs more than 2 km (light) or 4 km
   (other) with no box and asks ("Add them" / "Not now"); the "Add n closures · n dummy NAPs" button only while one is needed; the
   splicing page's "A long main uncut" note for a cable in one piece; No closure poles never recommended; a RUN with no cable type said.

Run before the push (16 Dec):
the quick suite (`node --test --test-concurrency=3 tests/*.test.cjs tests/*.spec.cjs tests/regression/*.test.cjs
tests/regression/*.spec.cjs`) on 30e2343 (items 1 to 6): 1030 of 1034 passed, 3 skipped (two screenshot tests and the private
template), 1 failed: `team-setup.spec` Scan QR from a picture (its 45 s wait under load, as in 7.58; the whole file alone on 30e2343:
8 of 8). Each part's new and changed test files were run alone as it was built, all passing.
The whole suite (`python3 tests/run_all.py`) on beta's copy, in two parts. On 34a1fd0 it was cut short after 161 of the 276 files:
125 passed, 34 skipped, 2 failed, both old tests broken by 7.59 and changed on purpose in 8a4087a: `t226b` pasted a company key into
the retired invite box (it now makes the one kind of invite against the sheet script v2.43.10, and checks that an old v2.26 link still
opens and joins), `t2351d_v2432` counted 19 admin topics (now 20, with Dropdown lists in the online sheet, which gets its "To remove"
step). Then on 8a4087a the 114 other files not reached and those two: 112 passed, 4 skipped, none failed (67 min); `tutall` alone
through `run_all.py`: 745 of 745; `tutorial-search.test.cjs` again after the topic's change: 42 of 42. Together: all 276 files, 238
passed, 38 skipped (private inputs), none failed, 3504 checks.
One full run for both (the owner, 16 Dec: "Can you merge full test for beta and main since they will be having the same features and
version"): main's copy differs only in its `VERSION` line, checked with `git diff origin/beta`, `tests/offline.test.cjs` and
`tests/offline.spec.cjs` on main's copy.

Changed on purpose but skipped here (they need private inputs), so not run: of the Python tests 7.59 changed (the admin helpers'
All settings on one page, Delete's Recently deleted), `t234a_v24`, `t235c`, `t24218a_v28`, `t24227a_v28`, `t2425a`, `t2425b`,
`t242a_v24`. The others ran and passed. Not run here either: the Python tests that read the Route check's closure advice
(`t237a_v18`, `t24220a`, `t24220b`, `t24220a_v25`, `t24220b_v25`, `t24222a_v24`, `t24218a_v28`): the advice's words are as before
(a RUN with no cable type now adds a line; a No closure pole is never recommended), and one that opens the Drawing or an export on a
cable longer than its limit now meets the Automatic closures question first.

Still to run: those files with the private inputs; the new sheet script v2.43.10 installed by hand in the online sheet (D1) with an
invite made, stopped and ended, and a Lists tab filled in; the APK on two phones (Admin home and the leave question, an invite by QR
and by link, Recently deleted Undo and Restore, the splicing PDF and the DXF ZIP opened in AutoCAD with the logo, an ODF's name moved
alone, Automatic closures asked and added on an 8 km cable, Undo); Firefox and Safari.

## Beta 7.58 / 2.45.59 = main 2.45.59 (on beta 7.57 and main 2.45.58): the interface review's fixes

The owner (15 Dec), with a brief of seven fixes from an interface review: "Execute this md file only after all are pushed to main and beta
… push for beta and main after all test pass". Main takes the beta's files as they are, with its own `VERSION` (`git diff origin/beta` on
main: the `VERSION` line only). Each change is in the README's "What changed" (8 entries and "Tests changed on purpose in 7.58", beta
7.58 / 2.45.59) and in CLAUDE.md's "Interface review (7.58)".

1. **Join your company first** (B1): the first use in two steps, the details' errors under each field.
2. **Defects: the photo first, how serious it is** (B2): Note, Minor or Major chosen, never assumed.
3. **Fixed without a photo needs a reason** (B3): `noPhotoReason`, kept with the item and shown at FAT.
4. **Map buttons** (B4): Find on the top bar; Drawing only in As-Plan and As-Built.
5. **The next step on the map strip** (B5): "Next: <step>", its button, Records.
6. **New project** (B6): the task category as cards, errors under each field.
7. **Text size and tap targets** (B7): Normal to start with; 13px text and 44px buttons on the field screens; the **Outdoor** look.
8. Found on the way: `tests/globe.spec.cjs`'s import read the summary as soon as the Import box opened, which since 7.53 opens while the
   file is read ("Reading…"); under load it read too soon. It now waits until the file is read (named in the README).

Run before the push (16 Dec):
the quick suite (`node --test --test-concurrency=3 tests/*.test.cjs tests/*.spec.cjs tests/regression/*.test.cjs
tests/regression/*.spec.cjs`) on each fix's commit, so any fix can be taken alone: B1 965 of 968, B2 969 of 973, B3 974 of 977, B4 978
of 982, B5 985 of 988, B6 991 of 994, B7 995 of 998 (about 39 min each; 3 skipped each: two screenshot tests and the private template).
The one failure in B2 was `team-setup.spec` Scan QR from a picture (its 45 s wait under load; alone on B2 8 of 8); the one in B4 was the
Globe test above (alone on B4 12 of 12; corrected after B7).
The whole suite (`python3 tests/run_all.py`, 266 files) on the beta's copy: 228 files passed, 3328 of 3328 checks, none failed, 38
skipped (the files that need private inputs; 211 min; a first run was cut short by a restart of the test machine after 5 files and run
again from the start).
The whole suite on main's copy (the same files with `VERSION` `polecam-v2.45.59`): 228 files passed, 3328 of 3328 checks, none failed,
38 skipped (217 min).

Changed on purpose but skipped here (they need private inputs), so not run: of the 43 Python tests 7.58 changed (B1's new organisation's
box first; t2425a and t2427c's fixed without a photo; t24227a_v28's Records), `t234a_v24`, `t2356b_v24`, `t235a_v24`, `t235b_v24`, `t235c`,
`t237a_v18`, `t239a_v18`, `t241a_v28`, `t241b_v28`, `t24210a_v23`, `t24212a_v28`, `t24212b`, `t24214a_v28`, `t24216a_v26`, `t24217a_v18`,
`t24218a_v28`, `t2421a_v24`, `t24220b_v25`, `t24227a_v28`, `t2424a_v24`, `t2425a`, `t2428a`, `t2429a`, `t242a_v24`. The other 19 ran and passed.

Still to run: those 38 files with the private inputs; the APK on two phones (first use by QR and by the invite link, the defect buttons
one-handed, Fixed without a photo across a KMZ share and at FAT, Find and Drawing, the strip outdoors, New project on a small phone, Normal
on a fresh install and an updated phone keeping its size, Outdoor in the sun); Firefox and Safari.

## Beta 7.57 / 2.45.58 = main 2.45.58 (on beta 7.56 and main 2.45.57): shared projects never merged, project folders, the template's fonts, the 14 Dec scan fixes and a regression suite that may not shrink

The owner (14 Dec), two briefs: "Push to beta and main if all passed" (shared projects: Replace, Keep both or Cancel, no merge; project
folders; matching shares), then "Read the prompt and resume with its addtl requirements" (the Globe's KMZ photos, turned pole labels, the
14 Dec scan fixes, a permanent regression suite, the CEF plan and splicing fixes): "When everything in 7.57 is finished and all tests pass,
push to BOTH beta and main in this one go". Main takes the beta's files as they are, with its own `VERSION` (`git diff origin/beta` on
main: the `VERSION` line only). Each change is in the README's "What changed" (13 entries, beta 7.57 / 2.45.58).

1. **Shared projects, team mailbox items and backups are never merged**: Cancel, Keep both or Replace (a project new to the phone: Open);
   an older update after a newer one is said before Replace. "Only the changes" and every merge path are gone (`shJoin`, `cefMerge`,
   `spliceMerge`, `drwMerge` …; `tests/share-replace-keepboth.test.cjs` checks none comes back); a changes-only file is refused.
2. **Update G-eSAA first**: a file made with a newer version is not opened (`fileNewer`, `fileLocked`).
3. **The plan template, its logo and the CEF template travel with a share** by name and hash, for that project only.
4. **What a share holds**, shown before it is opened (`fileHolds`).
5. **Project folders** (`vendor/projfold/`).
6. **The template's fonts** in the plan PDF and on the Drawing (`vendor/fonts/`, open fonts of the same widths; AutoCAD line fonts in
   lines).
7. **The Globe**: a KMZ's photos, its own icons and polygon holes kept, shown and exported; the import says what it left out; the Globe is
   in a computer's backup.
8. **Turned pole labels print with Tidy labels**; the Drawing shows the list the export draws.
9. **The 14 Dec app scan's fixes** (C1 to C14): site details, the existing cable's sheets, the As-Plan reference, custom pole types, a cut
   reference KMZ, the mailbox, Drawing ids …
10. **Splicing details and the CEF plan: edits stay where they were made** (E2 to E22), and **letters such as Ñ print in every PDF**.
11. **A regression suite that may not shrink**: `tests/regression/`, 70 files (one per problem, listed in `REQUIRED.txt`) and 8 helpers;
    `tests/run_all.py` fails the run when one is missing, not listed or skips; the rules in CLAUDE.md and `tests/README.md`.

Tests changed on purpose (named in the README): `share-merge.test.cjs` and `share-edits.spec.cjs` deleted (they tested the merge);
`drawing-share.spec`, `share-shown.spec`, `plan-keep.spec`, `splice-v2.test`, `existing-cable.spec` (test 5), `drawing-fixes.spec`
(test 2), the Python team tests `t2433c`, `t2433d`, `t24332e`, `t24333a`, `t24333c`, `t24333e`, `t24333f`, `t24220b`, `t24220b_v25`,
`t24218a_v28` (Replace instead of a merge); `globe.test`, `cef-template.test` and `tutorial-search.test` gained tests.

Run before the push (15 Dec), the whole suite (`python3 tests/run_all.py`, 259 files):
on the beta's copy in two runs (the first stopped at its two-hour limit after 157 files; the second, 99 min, ran the 102 it had not
reached and again the two that had failed): 221 files passed, 3291 of 3291 checks, none failed, 38 skipped (the files that need private
inputs). The two that failed in the first run (`drawing-fixes.spec` test 2, `existing-cable.spec` test 5) were tests of the merge; changed
on purpose (above), 7 of 7 and 5 of 5. Every regression file in `tests/regression/` ran and passed; none skipped.
On main's copy (the beta's files but `VERSION`), in one run: 221 files passed, 3291 of 3291 checks, none failed, 38 skipped (207 min);
`tests/offline.test.cjs` 5 of 5 on each copy with its own numbers.

The owner's checks before the push, each a test that ran above: a CEF PDF for PARAÑAQUE with title-block edits and a bold label
(`regression/cef-bold-label-on-template.test.cjs`, `regression/characters-print-in-every-pdf.test.cjs`); a splicing One PDF after hiding
a closure, without opening the splicing first (`regression/splice-one-pdf-after-hiding-a-closure.spec.cjs`); a Tidy project with two
turned labels, the PDF as the Drawing (`regression/tidy-label-turn.test.cjs`, `regression/tidy-label-turn.spec.cjs`); a KMZ made like
the owner's sample (made-up pins and two photos) in the Globe, both photos shown, the exported KMZ with its photos in `files/`
(`regression/globe-*.spec.cjs`, in a computer-sized browser: the Globe shows nothing on a phone, by design).

Still to run: the regression files that need private inputs (the company plan template, a road pack, the large files, an older build:
38 files skipped, among them `t24220b_v25` and `t24218a_v28`, changed on purpose above); the APK on two phones; a share between a
7.56 phone and a 7.57 phone; Firefox and Safari (the browser tests run in Chromium only).

## Beta 7.56 / 2.45.57 = main 2.45.57 (on beta 7.55 and main 2.45.56): everything of the beta on main

The owner (13 Dec, with a brief of what main lacked): "Check this file and see to it that all beta features is moved to the main", then
"Yes push to main and beta". Main takes the beta's files as they are: Beta 7.42 and 7.44 to 7.49 below and the two CEF items of 7.41
(items 118, 119), about 4,200 lines in 30 app files, `vendor/cmd/txtedit.js` new, 30 new test files. Beta changes only its number, so both
are the same version (a file from a newer version is said so before it is opened, `fileNewer`). From here the two branches hold the same
files but `VERSION` in `sw.js` (and each one's results in this file).

Checked first (13 Dec): of main's lines that the beta's files lack (55 files; every version of each on beta read), none was main's own but
its `VERSION` and its results in this file: each was on the beta at an earlier time, or is a line the beta made longer. No file only on
main; the workflows the same; the 50 commits of the brief all on beta. Nothing in the app is shown only in the beta but its name, its
badge, where it gets its updates and its join links (`BETA`). The APK workflows' check of the app's files: 65, none missing.

Run before the push (13 Dec) on main's copy (the beta's: the same files but `sw.js`): the quick suite (`node --test --test-concurrency=3
tests/*.test.cjs tests/*.spec.cjs`, 113 files, every `*.cjs` of `tests/run_all.py`'s list among them): 771 of 774, none failed, 3 skipped
(two screenshot tests, the private template). The regression that needs no private input (`python3 tests/run_all.py --only regression/`):
38 files passed, 2291 of 2291 checks, none failed (82 min; the 38 files that need private inputs skipped). On the beta's copy with its
numbers: `tests/offline.test.cjs`, `tests/offline.spec.cjs`, `tests/tutorial-search.test.cjs` and `tests/share-shown.spec.cjs`, 52 of 52.

Still to run, for this and for Beta 7.42 to 7.55 below: the regression files that need private inputs (the company plan template for
t237a_v18 / t237e / t24217a_v18, a road pack, the large files, an older build: 38 files skipped); the APK on two phones; Firefox and Safari
(the browser tests run in Chromium only).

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
(`tests/riser-detail.test.cjs` 11 of 11, `tests/riser-detail.spec.cjs` 3 of 3), `tests/tutorial-search.test.cjs` 42 of 42, the APK workflows' check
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

## Beta 7.49 / 2.45.51 (on beta 7.48 / 2.45.50; main 2.45.45)

The owner's photos on Beta 7.47 (items 153-159). Beta only (the owner: "fix and push to beta").

**Plan** (app.js, dxftpl.js, dxfpdf.js, index.html): 157 (every NAP / LCP box drawn from a copy of its block, 'G-ESAA <block>', BYBLOCK
lines at 0.50 mm; its texts as its label napt:<pid>[:n], along the box's long side, never upside down; Plan style > NAP boxes: lines
(Thin / Medium / Thick, the default / Extra thick) and NAP box labels (Along the box / Level), job.napBox; on the Drawing Line Thinner /
Thicker and More > Label for one box or all like it; GeDxfTpl.napShape(seedText, type, isOld, { lw }); the byte-for-byte checks use
job.napBox.lw 'block'; new tests/nap-box.test.cjs, tests/drawing-napbox.spec.cjs), 158 (a label moved on the Drawing gets no line to its
pole when its line is off: ed.nolead, planMove), 155 on the Drawing (Esc clears the selection, also with More or Plan style open; a
double-click on an item without texts selects it, on one with texts opens Edit text as before).

**Splicing** (vendor/splice/, app.js): 153 (each NAP box and dummy NAP on the single line, the legend, PDF and DXF from GeDxfTpl.napShape on
the company template (spliceNapSyms), as thick as Plan style says, no plan made first; a kind with no block or the simple DXF keeps the
plan's look; the detailed drawing as the reference: splitter triangles with their ratio and feeding fiber, dashed pass-through fibers; an
LCP's outputs feed the NAP boxes after it (S1 OUT 1), Fed from on a box's page; splice.js [E72]-[E75], ask.js napSym / napWay /
napSrcs), 154 (a NAP box's words: its ID and POLE: ... only), 155 (View: a tap lights, a double tap selects, a double on the selected
opens; Esc lets go in order; empty paper lets go), 156 (Show on the Drawing / map for every element on the plan, a pin folded into a pole
too: the Drawing's pulsing ring, the map's three rings; an element only on the page says so softly). New tests/splice-s40.spec.cjs,
tests/splice-s40.test.cjs; splice-edit, splice-page, splice-s39 specs updated (double-click to select).

**Share** (app.js): 159 (a project going back and forth kept only the later user's edits: Undo / Redo steps brought up to date after a
merge (drwStepsRebase); the draw order item by item (mvOrder); the newer Plan style kept (lookOut); splicing details (meta.splice2) and CEF
plans (meta.cef) dated part by part (T, G) and put together part by part (shStamp / shMerge / shJoin, splJoin, cefJoin), an older app's
copy taken whole as before; the same file twice changes nothing). New tests/share-merge.test.cjs, tests/share-edits.spec.cjs.

Run for the release (all pass): quick tests 317 (`node --test tests/*.test.cjs`); specs 120 + 87 + 202 in 70 files, three lanes at once
(team-setup.spec's QR code read from a picture timed out once at 45 s with all lanes running, then 8 of 8 three times alone; nothing in
this beta touches it); route regressions 4 files, 115 checks; the tester's harness 9 scenarios / 78 steps the same as Beta 7.47; the
Davao sample on phone and computer, no page errors.

Still to run: the full regression (`python3 tests/run_all.py`), with the template for t237a_v18 / t237e / t24217a_v18.

## Beta 7.48 / 2.45.50 (on beta 7.47 / 2.45.49; main 2.45.45)

The stamped photos on the Drawing made over and over (the owner: "yes go ahead, use 7.44"; 7.44 to 7.47 were taken by then, so 7.48).

**Drawing** (app.js drwStampPump): with the kept stamped photos full (60) and all of them on the screen, a photo not kept was made,
let go, the Drawing drawn again, and the same photo asked for again, over and over (about 80 a second with the Drawing standing still:
battery and a slower Drawing on a phone with many photos on the screen). Now none is made while all those kept are on the screen, and
the Drawing is drawn again only for one kept. tests/drawing-fixes.spec.cjs's bounded-stamps test was flaky on this (it passed or failed
with the timing): it now waits until the stamps settle, checks none is made while the Drawing stands still, and checks again after
zooming back out.

Run for the release (all pass): `node --test tests/drawing-fixes.spec.cjs` 5 times (7 of 7 each) while `node --test
tests/drawing-tools.spec.cjs tests/drawing-labels.spec.cjs` ran alongside (4 runs, 17 of 17 each); the same test without the app's fix
failed 3 of 3 (83, 82 and 75 made in one second with the Drawing standing still); quick tests 299 (`node --test tests/*.test.cjs`);
drawing-notes, geotag-plan-stamp and offline specs 11 of 11.

Still to run: the full regression (`python3 tests/run_all.py`).

## Beta 7.47 / 2.45.49 (on beta 7.46 / 2.45.48; main 2.45.45)

The owner's photos on Beta 7.46 (items 148-152). Beta only (the owner: "pusht to beta after all test pass").

**Splicing** (vendor/splice/, app.js): 149 (every NAP box on the cable on the splicing: a pole's NAP / LCP of any type or a NAP pin
within 30 m of its pole; ask.js, pipe.js, splice.js [E72], page/core.js, panel.js, enclosures.js, main.js; the splitter ratio read from the
type, a Double has two; the next free fiber of the main after this work's drops from the nearest existing homing, changeable with Undo and
"The app's choice"; FTP, CONNECTIONS (S1 IN), BOQ follow; removing it asks "from the plan too" through splicePlanEdit), 151 (page/term.js,
panel.js: an ODF's reservation cards: Remove reservation, fields in place, the date behind Change (item 120 had it fixed: the owner asked
to update a reservation), the ports range, Join as; Not live, Not broken, a Clear brush, typed "vacant", "clear", "not broken"; one Undo
step each), 152 (app.js focKey / sameFoc / meetHow: an AE and a UG cable of one kind and size are the same cable: figure 8 with UG,
conventional AE with conventional UG; Connected first, a closure still offered, no dummy NAP; AE to UG keeps two RUNs joined where they
meet so each part keeps its BOQ, PMI and lengths; splice.js [E71]).

**Plan** (app.js, dxftpl.js, vendor/synth/dxfsynth.js): 148 ('LCP 1x8', 'LCP 1x16' in napType, POLE_NAP_TYPES, nap2Type; Add pin › LCP asks
the splitter; the template's LCP block copied as L8 / L16; BOQ, legend, CSV / KMZ, share as LCP 1x4; old plans byte for byte), 150 (the
Drawing's Delete of a NAP / LCP / closure pin box deletes the pin's record (asked, Undo); a hidden NAP box is off the cable: the cable whole,
the loop where it was; a project saved with the gap heals when opened; new tests/lcp-pin.spec.cjs).

Run for the release (all pass): quick tests 299 (`node --test tests/*.test.cjs`); specs 116 + 81 + 201 in 67 files (splicing, Drawing, plan / CEF / route lanes side by side; splice-s38.spec's item 145 test read the app's BOQ before the page had saved its change (the page saves half a second after a change) and failed in 3 of 4 runs of the file: the test now waits for the save and passed 7 of 7 three times); route regressions (t229a, t229b, t24224b, t24222a) 4 files, 115 checks; the tester's harness 9 scenarios / 78 steps the same as Beta 7.46; the Davao sample on a phone and a computer, no page errors.

Still to run: the full regression (`python3 tests/run_all.py`), with the template for t237a_v18 / t237e / t24217a_v18.

## Beta 7.46 / 2.45.48 (on beta 7.45 / 2.45.47; main 2.45.45)

The owner's answers and photo on Beta 7.45 (items 144-147). Beta only (the owner: "Push to beta if all passed").

**Splicing** (vendor/splice/): 145 (page/panel.js: an ODF's port brushes Live / Broken / Vacant / Reserve several at once: drag over the
ports, Pick several, a row's box, typed "reserve P25-36"; one Undo step; a reserve's date and details asked once; this work's ports asked
first. page/splices.js: a closure's or dummy NAP's fibers several at once: drag along a side, Pick several, a buffer heading, typed
"F13-24 -> F13-24 of B", "cut F25-36", "through F1-12", "unsplice", "broken F5", "spare", "pigtails F1-6"; Splice, Unsplice, Through, Cut,
Broken, Spare, Clear mark, To its pigtails; splice.js [E70]: a cable's broken and spare fibers kept out of the work (on the page, not
printed)), 146 (removing a closure from the plan on the page: asked "from the plan too" or only here; app.js `splicePlanEdit` /
`splPlanBack`, `__spliceHost.planEdit`: the pole's Closure answer off or the Closure / NAP pin deleted, locks, approval, Undo; a CEF
closure points to its CEF plan), 147 (app.js `focKey`, `sameFoc`, `meetHow`, `rtConnect`, `rtJoinAt`: where cables meet with no closure,
the same FOC type and size: Connected (one RUN, no closure), a closure, a dummy NAP; cables that differ: a closure only; spliceData `meet`;
the Route's closure question gains Connected).

**Plan** (app.js, index.html): 144 (the owner: "all nap box should be working the same way": `drwNapEnds`, every NAP kind on a pole
snaps at its pole's junctions on the Drawing; new test helper tests/seed-blocks.cjs).

Run for the release (all pass): quick tests 297 (`node --test tests/*.test.cjs`); specs 113 + 81 + 195 in 65 files (splicing, Drawing, plan / CEF / route lanes side by side; drawing-fixes' "stamped photos kept are bounded" failed once with the three lanes running, as it has before, and passed 7 of 7 run alone; offline.spec's third test hung once in its lane until the 30-minute limit and passed 3 of 3 four times after, alone and beside two other specs); route regressions (t229a, t229b, t24224b, t24222a) 4 files, 115 checks; the tester's harness 9 scenarios / 78 steps the same as Beta 7.45; the Davao sample on a phone and a computer, no page errors.

Still to run: the full regression (`python3 tests/run_all.py`), with the template for t237a_v18 / t237e / t24217a_v18.

## Beta 7.45 / 2.45.47 (on beta 7.44 / 2.45.46; main 2.45.45)

The owner's photos and answers on Beta 7.44 (items 138-143 and the answers to 7.44's decisions). Beta only (the owner: "push to beta
after all test pass").

**Edit text** (item 138, the owner: on both the Splicing details and the CEF plan): new `vendor/cmd/txtedit.js` (`GeTxt`, in SHELL; the
APK workflows copy `vendor/` whole), loaded by `vendor/splice/splice.html` and `vendor/cef/cef.html`: text, align, wrap, spacing, font,
B / I / U, size, colour, highlight, shadow, This one / All like it, Automatic. Splicing: `E[view]['@fmt'][kind]`, an ID line changes the
element's ID (`idChange`, also `detSave`), one Undo step; splice.js text widths, `FMT`, `applyEdits`, `txFrame` / `txSVG`, `toPDF` fonts,
`toDXF` styles (shadow as a TEXT copy in the nearest ACI). CEF: `S.lab[key]` gains `al wr sp fnt b it u c sh`, `S.labF[kind]`, sheet
texts `S.site.stx[id]`; 30_core.js, 40_iso.js, 50_export.js (SVG, PDF, DXF 2000, R12, template DXF), ui.js; app.js: the phone's Back
closes the dialog. Old CEF plans export byte for byte as before. A splicing highlight now stays with its words when the layout moves them.

**Splicing** (vendor/splice/): 139 (page/term.js: Several at once, pick several, drag over rows, tube and port boxes, a typed change
"F13-24 → P25-36, off F37-72", Unterminate; this work's fibers asked first; an empty termination map set by the page is none, not the
defaults), 140 (splice.js `e2eOf` in `labelsAt`, `destOf` and the detailed rows: the fibers that run end to end site to site named on every
piece and at the ODF "Pn-m → SITE Pn-m"; the FTP and CONNECTIONS unchanged, the end-to-end ones SPARE there; `model.noE2e` gives the old
words), 141 (a closure deleted on the plan is gone from the chain, cables that only meet are said, its answers kept, a hidden closure's
meet page has Bring back; page-added elements stay deletable), decision 5 (one button at a CEF closure: splice the spares through or leave
them, Undo).

**Plan** (app.js, core.js, dxftpl.js, index.html): 142 (a closure in a hand hole, manhole or service box drawn beside its box, in the
plan, the Drawing, the legend, the counts), 143 (the owner: "closure/dummy NAP should snap on the end connecting both ends of the 2 or
more cables or end of cables + on the cable as well": the Drawing's snap points where cable ends meet, where an end meets a passing cable,
a lone end, a box's side; More › Snap › Cable ends; Alt for a free drag), decision 3 (groundings in the PMI; a branch measured from the
last grounding before its pole), decision 6 (a closure pole left off a cable's end listed as a gap, with Join).

- **Run for the release (9 Dec, all pass):** the quick tests (`node --test tests/*.test.cjs`) 296 of 296 (new splice-s37.test,
  box-closure.test, drawing-snap.test's new case); splicing and editor specs 106 of 106 in 10 files (new splice-s37.spec 5); the Drawing
  specs 81 of 81 in 17 files; plan, CEF, route, team and offline specs 194 of 194 in 37 files (new text-edit.spec 4, box-closure.spec 1,
  closure-snap.spec 2, closure-gap.spec 2; offline.spec 3); the route regressions (`run_all.py --only t229a t229b t24224b t24222a`)
  4 files, 115 of 115 checks; the tester's harness 9 scenarios / 78 steps, the same as Beta 7.44 step for step (noise 122 both; its lines
  do not include the drawings' fiber words, which 140 changes: those are in splice-s37); the Davao sample on a phone and a computer, no
  page errors.
- **Known limits:** picking several fibers works for pigtails, not fiber to fiber; a typed change applies to the cable picked (or "2: F…");
  a pole where cables only pass through has no snap point; two lanes ending side by side give one point; existing-cable spans are not
  snap targets; a closure pin at a box is not linked to the box; the PMI grounding row is in the exported DXF / PDF, not on the Drawing;
  a CEF sheet text has no wrap, spacing or alignment; the CEF R12 DXF shadow uses its 8-colour palette.

Still to run: the full regression (`python3 tests/run_all.py`), with the template for t237a_v18 / t237e / t24217a_v18.

## Beta 7.44 / 2.45.46 (on beta 7.43 / 2.45.45; main 2.45.45)

The owner's photos and answers on Beta 7.42 (items 127-137). Beta only (the owner: "push to beta after all test pass"). Numbered 7.44 because the offline release took 7.43 / 2.45.45 meanwhile.

**Route** (app.js, item 128): the pane lists every cable the map draws: RUNs, and spans with a cable type on no RUN as "not a cable yet"
with Make cable (joined end to end where they meet) and Join for an unlinked pole between two pieces (`looseStretches`, `looseGroups`,
`rtGaps`, `rtMakeCable`, `rtJoinGap`, `rtSplitAt`, `rtPickSet`, `rtCableAt`); a cable picked by a tap on the map, the Drawing or the list
(ends, length, type, Extend, Split, Details, Delete, Undo); the long hints gone. Item 132: the closure question remembered per meeting
(the pole and the cables there), so a cable deleted and drawn again asks again; hand holes, manholes and service boxes asked too.

**Sites** (app.js `siteRecOwn`, `siteNameOf`, `cefFixOf`, `cefSiteOf`; vendor/cef 30_core.js, ui.js; item 129): a Site's own SITE NAME / ID
(not the generic SITE-nnnn) or a name / ID typed in the CEF's Site details names it in the CEF label and the splicing details, without the
project's PLA ID and serial; a site with none gets the project's details. Typed in the CEF > the record > the project, per field.

**Splicing** (vendor/splice/, app.js `splCefIn`, `splCefSum`, `splCefSetOdf`, `splCefCopy`): 130 (a site's ODF from its CEF plan: new /
existing, size, label; a size or FDU ID set on the page written to the CEF plan and copied to the As-Plan ODF record within 45 m), 131
(the CEF's closure on the riser pole and its UG duct cable in the chain: on the As-Plan pole within 10 m, else its own; answers made
before carried port for port once, `A.cefIn`, what cannot be carried held and shown as "Check at …"), 127 (the A / B side badges placed
where they cover no words), 137 (the sheet added for words past the sheets goes again when they are moved back: a test), 136 (`strRule`:
straight splices by the RUN's cable, light at a dummy NAP within 2 km, others at a hybrid closure within 4 km).

**CEF plan** (vendor/cef/): 133 (no CABLE n UG FOC = … breakdown under the editor's table), 134 (CHECK: UG LEG … CROSSES … on screen only:
not in the legend's notes or under the top view's table, so never in the PDF, the DXF or client templates).

**Plan** (core.js `C.along`, app.js `gndAuto`, `gndOwn`, `routeAdvice`, dxftpl.js `gndSet`, index.html; items 135, 136): Plan style ›
Automatic grounding (On by default) and Light cables: grounding (Off by default): an As-Plan grounds new aerial cables every 250-300 m
(a loop pole first, never more than 300 m), never UG or existing cables; marked poles kept, "No grounding" poles skipped; the BOQ, Excel,
KMZ / CSV, the Drawing (GR*) and README from the same poles. An As-Built grounds as before (loop poles and marked). The Route check
measures each cable as the PMI counts it (spans with their allowance, and loops): a dummy NAP within 2 km on a light cable, a hybrid
closure within 4 km on others. Regression check changed: t237a_v18 3a (an As-Plan on light cable only: 1 grounding, the marked pole).

- **Run for the release (9 Dec, all pass, on beta 7.43):** the quick tests (`node --test tests/*.test.cjs`, with offline.test) 275 of 275; splicing
  and editor specs 101 of 101 in 9 files (new splice-s36.spec 6, splice-straight.spec 1); the Drawing specs 81 of 81 in 17 files; plan,
  CEF, route, team and offline specs 184 of 184 in 33 files (new route-cables.spec 4, plan-grounding.spec 3, site-names.spec 2,
  route-closure-ask.spec 2; offline.spec 3); the route regressions (`run_all.py --only t229a t229b t24224b t24222a`) 4 files, 115 of 115
  checks; the tester's harness 9 scenarios / 78 steps, the same as Beta 7.42 step for step (noise 122 both); the Davao sample on a phone
  and a computer, no page errors. The same lanes passed first on 7.42 before the offline release came in. Each helper's new tests fail
  on 7.42.
- **Known limits:** a site renamed on the splicing page stays on that page; ODF edits in the survey form are not copied to the CEF plan;
  only a plan's first ODF is used; a CEF closure goes on an As-Plan pole only within 10 m; answers are not carried back if the CEF closure
  is taken off again; grounding spaced by the measured distance (not the PMI length); a gap found only between two pieces of the same
  cable; the plan preview does not show grounding.

Still to run: the full regression (`python3 tests/run_all.py`), with the template for t237a_v18 / t237e.

## Beta 7.43 / 2.45.45 = main 2.45.45 (on beta 7.42 and main 2.45.43): offline

The owner: "check if the app works perfectly fine on offline mode provided each user downloaded a offline map … the app should be able
to work as per last version loaded", with a phone showing "G-eSAA v2.15.0" over an empty map; then "make these changes happen and push
to main and beta now". The same three fixes on beta and main (main: only these, on 2.45.43):

1. **The website's offline copy, one whole version at a time** (`sw.js`, the top of `app.js`, Reload in `app.js`). It was internet first
   and kept file by file: on a weak signal after an update, the page of one version with the code of another, kept for offline too, and
   the app did not start (reproduced: 2.45.36 → 2.45.43 with index.html dropped). Now a new version downloads whole into its own copy,
   is kept only when its app.js is that VERSION, waits, and is taken as the app starts or with Reload; the app's own files always from
   the copy in use. The first update from a version before 2.45.45 still comes through that version's own offline copy.
2. **The start check** (`index.html` GESAA_START, `app.js` last line `window.__gesaaUp`): an app that does not start says so (the reason,
   Try again, Open anyway); a whole newer version waiting is taken at once. The "v2.15.0" placeholder is gone.
3. **The offline map with signal bars but no data** (`app.js` streetStuck): no street tile for 8 s, or the servers not reached, and a map
   pack covers the place: the offline map (before: only when the phone said it was offline; an empty map, a hint after ~45 s).

Run before the push (9 Dec): `tests/offline.test.cjs` 4/4 and `tests/offline.spec.cjs` 3/3 (new), on beta and main; browser checks
outside the repository (each passed): the three phone cases (airplane: at once; bars without data: 6.6 s; refused: at once), the move
from main 2.45.43 to 2.45.45 on a good and a weak signal (the page started both times; the new version whole, taken at the next start, one
copy kept; offline after), a later update that came in part (nothing kept, offline still the version in use), two releases mixed (not
kept), the start check (said, Try again, Open anyway). The quick suite on beta: 594 of 597, 1 skip (the private template), 2 failed:
`tutorial-search.test` (d) the tutorial's version (tutorial.js, now 2.45.45: 46/46) and `team-setup.spec` Scan QR from a picture (a
45 s wait under the suite's load; alone 8/8; it blocks the offline copy, so not these changes). Not run: the APK on a phone.

## Beta 7.42 / 2.45.44 (on beta 7.41 = main 2.45.43)

The owner's answers, photos and recording on Beta 7.41 (items 116-126; 122, an ODF and closure record on the company sheet, answered as a
suggestion only). Beta only, when the owner says.

**The splicing page** (`vendor/splice/`, app.js `splMeth`): 126 (an ODF placed with Add › ODF keeps the size picked: pipe.js inject /
looseOf, page/enclosures.js; one with no cable is not guessed as 12; every brush tap and size pick answered; a smaller size names the
ports past it), 116 (FTP: a reserved port's site, site ID / PLA ID, project, date and a broken port's break m and remarks [E63]; 6 CSV
columns at the end, a NOTES column in the PDF when a row has notes), 120 (the reserve date set by the page, YYYY-MM-DD, read-only; kept
on edits; an older typed date kept, none: "Not recorded"), 125 (AE / UG / AE/UG from the RUN's cable, else its spans' link types: the
single line "72C FOC AE", the detailed drawing on the cable's ID line ("72E-0701 · UG"), the panel, the FTP and one more CSV column; a cable placed on the page:
"Aerial or underground"), 121 (`sidesLit`, `sideG`: the left and right cables lit to their far ends with the face's hole letters, on the
single line and the detailed drawing, screen only), 124 (a site no RUN reaches: a note on the home page, "Add its cable" pre-filled; one
Undo). The tester's harness on the joined tree first differed from 7.41 (words past the frames, a line through a box, 11 sheets for 8),
all from 125's longer words on the detailed drawing; fixed (splice.js): AE / UG on the ID line keeps 7.41's width; [E66] where no
spacing clears every meeting of words and lines, the one with the fewest (not the widest; `model.noFewest` the old way); [E65] the
sheet edges the page places keep off words too: no word past every printed sheet, then the fewest sheets, then the fewest words cut
(`model.noWordDodge` the old way).

**The CEF plan** (`vendor/cef/`): 119 (no CABLE n UG FOC = … / FOC AE … / TRENCH CONDUIT … lines under the sheets' tables, screen, PDF,
DXF, client templates; the trench row says its depth), 118 (a name put at the drawing's edge with a leader is kept as a name: picked,
hidden, highlighted, moved; a shared piece's length written once; a tap on a name over a line or a handle picks the name).

**The Drawing** (app.js, item 123): the newest plan made kept on the phone (packs store `~planshown`, one project, same version; made
again quietly when anything changed or on another day; dropped when its project is deleted or merged); until a plan is ready and in Edit
route, the roads kept with the project drawn light grey under the Drawing's own drawing. Measured (phone, CPU 4×): roads on screen
4.3 s → 0.17 s on first open, 2.8 s → 0.14 s after the app starts again.

- **Run on the branches (all pass):** splicing: splice-* 115 of 115 (new splice-s35.spec 10, splice-s35.test 6), text-highlight,
  theme, tutorial-search 57 of 57; CEF: cef-*, text-highlight, box-select, command-line, client-templates, riser-detail, plan-export,
  theme, tutorial-search 151 of 151; Drawing: drawing-* 122 of 122 (new drawing-roads.spec 2), plan-keep, plan-export,
  text-highlight, box-select, command-line, theme, tutorial-search 87 of 87. Each new test fails on 7.41.
- **Known limits:** 126's brush not reproduced in Chromium (Safari / WebKit not tested here; a confirmation was held back after the
  first tap: now always said); 121's badges use the face's letters (A left, B right) while the pickers use A start / B onward / C branch
  (a question for the owner); 124 only for sites, once "where the work starts" is answered; a cable added on the page prints TBF; the
  Drawing keeps one project's plan; a 7.41 sheet-text edit on an edge name no longer applies (it is a name now).

Run before the push (on the joined tree, with the new version): the quick suite (`*.test`, 246, all pass); 52 spec files in three lanes,
343 of 343 (the splicing, Drawing and CEF specs, the new splice-s35.spec 10 and drawing-roads.spec 2, the rest); the tester's harness
(nine scenarios, 78 steps): exit 0; against 7.41 no word past the frames (7.41: 4 steps), the same lines through boxes (2, s2-dnap) and
label clashes (17), traces the same; 12 steps differ in sheets only (8 fewer, 4 one more where 7.41 printed words past the sheet); the
sample test project on a phone and a computer: no page errors, 1,045m, 0 clashes, 3 sheets.

Still to run: the full regression (`python3 tests/run_all.py`).

Everything up to Beta 7.41 / main 2.45.43 was run in full on 8 Dec (see Done).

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

