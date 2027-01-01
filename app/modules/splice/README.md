# Splicing details

A plan export of G-eSAA (beta 7.33): the **splicing details** of a project's fiber, as a **single line diagram** and as a **detailed** splicing drawing, for **Access OSP** (Broadband later). Output: PDF, DXF (AutoCAD 2000; since beta 7.59, R12 before) or both in one ZIP, and the FTP (fiber termination plan) as CSV or PDF.

| File | What it is |
|---|---|
| `splice.js` | The engine: fiber assignment, the drawings (A3 sheets), and the writers (SVG preview, PDF, DXF AutoCAD 2000, ZIP). No other library needed. |
| `ask.js` | The Ask core: `Ask.fromApp` (the app's data to a plan), the questions, the plan (`compute`) and the model the engine draws. No page. |
| `pipe.js` | `SplicePipe`: the splicing pipeline with no page (the app's window, the page and Node load it): the joins, the enclosures' limits and ports, `open` / `compute`, and `recompute(project, saved, opts)` → the plan, the model, the issues (questions left + things to fix), the BOQ counts (splices per enclosure, terminations, patch cords) and the FTP's rows; `lock(result)` for an export. The app's One PDF, the Drawing's dot and the BOQ use it. |
| `splice.html`, `page/` | **The app's page:** the drawing on its A3 sheets (single line, detailed) beside the splicing panel, opened over G-eSAA from the Drawing (see *In the app* below). `page/splice.css` is its style (the app's Light and Dark); `page/core.js` the state, the app's calls, Undo; `stage.js` the drawing and its changes by hand; `toolbar.js`, `menus.js` the tools and drop-downs; `panel.js` the questions, cables and sizes; `splices.js` a closure's splicing; `enclosures.js` closures, dummy NAPs and ODFs; `bypass.js` a bypass; `main.js` the start, Export, Start again and Done. |

Everything in the samples is made up: sites, codes, cable IDs, pole IDs and names.

## What the reference drawings show

These notes come from the owner's reference files (a PowerPoint of Access OSP single line diagrams and two broadband DXFs). The files themselves are confidential and are **not** in this public repository; keep them in a private folder (as `tests/README.md` does for the plan template).

### 1. Access OSP: single line diagram (PowerPoint, 4 samples)

- One line from homing to homing (FDU panel to FDU panel), through closures. **New is red, existing is blue**: dashed red line = new FOC, dashed blue = existing FOC; red pentagon = proposed closure, blue pentagon = existing closure; red box = new FDU panel, blue box = existing FDU panel.
- Site: name and code in bold beside its FDU (e.g. `SITE (CODE)`), and under it the FDU's block:
  - new FDU: `CODE_FDU_001`, `Capacity: 48 Ports`, `Terminated Ports: 1-48`, `Terminated Fibers: 13-60 (cable ID)`
  - existing FDU: `Capacity: 72 Ports`, `Active: 1-2,13-24`, `Vacant: 3-12,25-72`
- Proposed closure: `PROPOSED CLOSURE / STRAIGHT SPLICING / Coordinates: "TBF"` (coordinates in red). Existing closure: `EXISTING CLOSURE` and its coordinates. A photo of the existing closure and of each FDU sits above it.
- Each side of a closure carries its fibers in red: `F1-6 ⬠ F1-6` (straight), `F1-6 ⬠ F13-18` (new cable onto the vacant fibers of an existing one).
- Each cable: its cable ID under the line; a new one has its length in a green box (`30m`, `2km`, `1.2km`); an existing one reads `EXISTING 72 FOC`.
- The four cases: (1) a new link through proposed closures onto an existing cable; (2) a new site on a branch from a proposed closure, the branch carrying F1-6 to one side and F7-12 to the other; (3) a branch from a closure on an existing cable (F25-30 on both sides); (4) two legs (LEG 1, LEG 2) from two closures to one site.
- Legend at the foot; title block: logo, `SINGLE LINE DIAGRAM`, `PROJECT NAME_PLAN ID_SITENAME`, exchange, dwg. no., scale NTS, sheet no., issue date, three names over their roles, and a confidentiality line.

### 2. Broadband: splicing single line diagram (DXF)

- OLT → ODF (port groups `F1-F6`, `F7-F12`…) → splice points (SP1, SP2) where the 72C FOC fibers meet the 6F drop cables (`F2-F4 (72C FOC)` → `F2-F4 (6F DROP CABLE)`).
- One row per main / leg: `MAIN 1`, `LEG 01`, `[6FOC L001-L003 / F2-F4]`. Each line `Lnnn` is one fiber of the 72C (`F2-72C`) and the same fiber of the 6F drop (`F2-6C`); fiber 1 of each six is spare.
- Each NAP box: line ID, the 1:4 (circle) and 1:8 (triangles) symbols in green, `Lnnn_N01`, `16 ports`, `(n) pole ID`, pole type. The line's next NAP (`_N02`) hangs off it with `F1-F2`.
- Counts in a box: single LCP (lines), single NAP, double NAP, designed lines (= ports), demand lines.

### 3. Broadband: detailed splicing (DXF)

- ODF port list (used ports one by one, unused ones grouped) → **feeder 144C** → **144C closure** with `Fiber Splicing Assignment 13-44 (144C) / 13-44 (72C)` → **main distribution cables 72C** → **72C closures** (numbered) → **DROP 6F** cables through the NAPs.
- In a NAP box the six drop fibers run across. The line's fiber (highlighted yellow) goes into a **1:4**; outputs 3 and 4 feed the NAP's own **1:8**s (DNAP = two, 16 ports; SNAP = one, 8 ports); outputs 1 and 2 are spliced onto the drop's free fibers 1 and 2 and go on to the line's next NAP. Unused outputs are capped. Working fibers red, spare black.

## What the engine does

- **Access OSP**: from points (sites/FDU, closures, dummy NAPs), cables (size, new/existing, length, fibers in use) and **links** (two ends and the number of fibers), it finds each link's route and gives it, on every cable, **a run of free fibers inside one buffer** (the owner, 16 Nov: buffer first, the lowest spare only inside that rule): the lowest run of n free fibers in a row inside one buffer (n up to a buffer); for more, the lowest run from a buffer's first fiber; else n free fibers in one buffer, not in a row; only as a last result a run across buffers, said in a warning that names them. A cable's buffers hold 12 fibers, or 6 (`cable.fpt`, chosen on the cable card). Straight splices keep their numbers; an existing cable gives its first vacant fibers; a new FDU shared by two cables gives each an equal part of its ports, in whole buffers when every cable can have one (48 ports, three cables: 24 + 12 + 12). The FDU ports given to a new cable (on an existing FDU, or *Only what each leg uses*) are lined up with its buffers when the FDU has the room, so 6 + 12 fibers take F1-6 and F13-24, not F7-18; when the FDU is the limit, the warning says so. The samples reproduce the four PowerPoint cases (sample 2 gives exactly F1-6 / F7-12 on the branch and F13-18 on the existing cable).
- **Access OSP detailed** is drawn like the ODN's (owner's request): the homing ODF at the left with its working ports, every cable a bundle of fibers (the working ones one by one in red, the rest as two black lines), every closure an ellipse (red proposed, blue existing) with its splices inside and the fiber numbers at both ends, and the far ends at the right on rows of their own: an ODF (FDU panel) or a **dummy NAP** (pole-mounted small cell) instead of the ODN's NAPs. Every splice of the work is a **red dot** (layer `SPL_SPLICE_NEW`, ACI 1); a leg spliced only keeps a hollow red dot. The legend shows NEW SPLICE (and SPLICED ONLY, FOR FUTURE TESTING when used).
- **Fiber numbers everywhere** (both detailed drawings, owner's request): at every enclosure each splice shows its fiber on both sides (F25 into F1), the capped rest of each cable is named (F13-72), an ODF or dummy NAP row reads port and fiber (P25 F25), a 72C closure shows the main's fiber going in and the drop's fiber coming out, and each NAP shows the drop fibers 1-6 in and out and which fiber the line takes (F3 (6F) = F3 (72C)).
- **Broadband**: from the OLT/ODF, an optional feeder (size, closure, first fiber), the mains (size, closure, first fiber) and the NAPs (main, line, 8 or 16 ports, pole), it numbers the lines, fills 6F drops with five lines each (fibers 2-6), gives the mains their feeder fibers in order and wires each line's 1:4 and 1:8s. A line's next NAPs are fed on a 6F branch from its N01 (branch fibers 1, 2, 3 in order).
- **Broadband detailed** is one drawing in the layout of reference 3: the ODF at the lower left (this sheet's ports one by one), the feeder into its closure (an ellipse, the splices inside), each main as a bundle of fibers (working red, spare black) up to its 72C closure with its fiber splicing assignment, then every 6F drop, numbered 1, 2, 3…, through its N01s, the next NAPs hanging below on their branch. All the mains are in the one drawing. Its splices are red dots too: at the feeder closure, at each 72C closure (main fiber to drop fiber) and at the NAPs (the line's fiber into the 1:4, outputs 1 and 2 onto the branch, a branch fiber into the next NAP's 1:8).
- **Sheets**: A3 landscape, frame, title block (editable names and roles), legend. The single line diagram is one sheet.
- **Key map and grid sheets** (owner's request, "like a keymap + geo grids"): a detailed drawing whose smallest text (the fiber numbers) would print under about 1.8 mm (`model.grid = { text: 1.8 }`) is split like a map book. Sheet 1 is the **KEY MAP**: the whole drawing with a grid laid over its own extent, cells shaped like a sheet's drawing area, named A-01, B-01… (columns left to right, rows top to bottom); only the cells with something in them are drawn and get a sheet. Then one sheet per cell in reading order (SPLICING DETAILS · GRID B-01): the cell and a 4 % overlap enlarged to fill the drawing area, a dashed **match line** where a neighbour has a sheet (MATCH LINE · SEE C-01, with an arrow, in the overlap band), and a **locator** (a mini key map, this cell filled) in the legend band. The cutting is done in the engine on the primitives, so SVG, PDF and DXF agree: lines are cut at the window, fills cut to it, a circle partly out becomes cut lines, a text is kept whole on the sheet where most of it is (never cut); a long text across an edge widens that one sheet's view a little. A cell holding only what a neighbour's overlap already shows gets no sheet (its texts go to the neighbour); a cell whose drawing is a strip along a neighbour's edge (a sliver of a bundle, a closure's name) goes onto that neighbour's sheet, whose view grows to take it in as long as its fiber numbers still print at 90 % of the target or more (`model.grid.absorb`, 0.9); the key map outlines such a cell with SEE B-02. The lines of one label (a closure's three lines, a cable's name and WORKING line) always go on a sheet together. Of the grid placements tried (shifted in the room left over) the one with the fewest sheets wins, then the one that cuts the fewest closures, NAPs and ODFs and leaves the fewest sheets without a word, then the largest print. A closure, NAP or ODF that a sheet shows without its name gets its name again on that sheet, and a cable that runs a good way across a sheet without its label gets its label again (map-book style). A line that leaves a sheet where no neighbour has a sheet says where it goes on (CONTINUES ON D-01). The MATCH LINE labels stay off the texts, and the match lines break around them. The cells are named from the first column and row that have a sheet. The planner is bounded (at most 400 cells, a few passes; a label wider than most of a window widens only its own sheet). A drawing that already reads at that size on one sheet (enlarged to fit) stays one sheet, without a key map; `model.grid = false` forces one sheet as before. The page's A3 sheets list names them (Single line, Key map, A-01…).
- **The Company logo** (beta 7.59; the owner, 16 Dec: "can you add a Vendor or Contractor Logo to splicing details on the PDF and dxf lower left?", "Same Company logo"): the app hands the page the logo its plan drawings print (`logoFor` in `app.js`: the project's, else this phone's; none where the project says so) as `{ type, data, px, py, jpg }` (`splLogo`); `Splice.logo` keeps it only if it is a PNG or a JPEG whose own header gives its size (a PNG needs `jpg`, a JPEG of it on white, for the PDF). `frame()` puts it in the title block's lower-left box (56 by 30 mm, above the note strip), fitted 2 mm clear of its lines with its shape kept and centred, as a picture primitive `{ k: 'im', box, im }` in place of the company name; with no logo the name prints as before. Every writer draws it: the SVG has an empty `<image data-im>` that the page fills with `logoInto` (setAttribute, never in the markup), the PDF one DCTDecode image XObject drawn on each sheet (the FTP PDF too), the DXF an IMAGE.
- **DXF**: AutoCAD 2000 (AC1015, since beta 7.59; R12 before), after the CEF plan's `toDXF2K` (`modules/cef/50_export.js`): the same skeleton, LWPOLYLINE for lines, $INSUNITS mm; with a logo an IMAGE on `SPL_TITLE` per sheet linked to `COMPANY_LOGO.png` (or `.jpg`) by its bare name, with its IMAGEDEF, reactor and RASTERVARIABLES. `Splice.dxfFiles` gives the DXF and that picture file; the page delivers them in one ZIP, to be unzipped into one folder. Sheets side by side in model space, 1 unit = 1 mm, layers `SPL_FOC_NEW`, `SPL_FOC_EXIST`, `SPL_CLOSURE_NEW`, `SPL_SITE_NEW`, `SPL_FIBER`, `SPL_FIBER_USED`, `SPL_SPLITTER`, `SPL_NAP`, `SPL_CABLE`… with DASHED for cables.

## The owner's answers (15 Nov)

- Sample 3's new FDU: **Terminated Fibers 1-48** of the new branch cable. The reference's "13-60" was a slip copied from another drawing.
- An existing homing's FDU block (Active / Vacant) shows **the state before the work**. The new legs are shown by the fiber labels at the closures and by the legs' tags, not added to Active.
- Test details: in the **As-Built**, a tested leg carries its **test date and its loss / OTDR result**. (The As-Plan has no test result yet.)

## Plan for the app (chosen 15 Nov, after a study of the app and three designs)

**Ask & Draw.** A *Splicing details* page that opens full screen over the app, hosted like the CEF plan editor (its own page in a frame, with its own host object). The top of the screen is the single line diagram, drawn live by `splice.js`, so what the user sees is what prints. The bottom card asks one plain question at a time with big buttons. No tables and no typed fiber ranges.

- **Filled in from the project:** sites, FDUs (ODF records), closures (pole or handhole, ID, new/existing, coordinates, photo), dummy NAPs, the cables drawn in Route mode (size, new/existing, length), the names on the sheet. Data keyed by record id and cable `fid`, never by `RUN n` (those numbers move).
- **Asked:** where the new site's fibers go (one homing, a dummy NAP, or *Both*); how many fibers (6 already picked, 2 for a small cell); with two legs, **"Will both homings be tested end to end now?"** (*Yes, both / Only A / Only B*, nothing picked in advance); which ports are live at an existing FDU (tap or drag on a picture of the ports, *Same as the other homing*, *Not sure yet*); which buffers (tubes) of an existing cable are in use (asked once per cable, starting on a safe answer).
- **Worked out:** the way through the closures, every fiber number, the FDU ports. Anything can be changed by tapping it on the drawing; moving fibers uses a strip of coloured fiber dots, never typing. A "Still to answer: n" line counts down to *Ready · Export*.
- **Leg states** (on each leg, not on a cable, because one branch cable can carry both legs): *Tested end to end*, *Spliced only, test later* (fibers and ports kept for it), *Not built yet* (prints `xx-xx`). A spliced-only leg is drawn with a dashed fiber label box and the tag "SPLICED ONLY · FOR FUTURE TESTING"; on the detailed drawing its fibers are dashed with hollow splice dots. Later, *Mark tested* stamps the date and the loss / OTDR result (As-Built).
- **Steps:** (A) the engine: leg states, no routing through a site, one label per direction at a branch, separate ports per cable at an FDU, uncut fibers drawn passing through an existing closure, the FDU block as before the work; (B) the guided page with one way in (a Splicing button on the Drawing), Access OSP only; (C) tap-to-change, locks at the first export, Mark tested, Share merge; (D) the detailed drawing's details, photos on the PDF, homings off the map; (E) polish, tutorial, then Broadband.
- **Sizes (16 Nov):** the FDU card ("Capacity: 48 ports · Change": 12 · 24 · 48 · 72 · 144 · 288) and the cable card ("72C · new · 300 m · Change": 12 · 24 · 48 · 72 · 96 · 144 · 288, and *Other…* 2-576 for an existing cable; *Fibers per buffer: 12 · 6*), and a *Sizes* list on the Ready screen (every FDU, one row per cable RUN). A change edits the record itself: the ODF record's `boq.odf`, or the RUN's size and fibers per buffer (every piece), so the plan, the BOQ and the KMZ follow; a new site with no ODF record keeps its size question. Too small is said in red with what to pick, once on the Ready screen (a leg short only because of it is folded into it). Live ports past a smaller FDU, and buffers ticked in use past a smaller cable, stay in the answers but are left out of the plan and said in red (*Not live: remove …* / *Not in use: untick it*), so a wrong tap and the old size back by chip loses nothing; Undo brings the old size back.
- **The owner's choices (15 Nov):** fibers on an existing cable = the lowest free fiber (the references mix habits); `xx-xx (… LX)` = a possible second cable into the same new FDU, never on an existing one; the **As-Plan asks no testing questions and prints no testing words** — it only checks that there are free fibers on the actual existing footprint (live FDU ports, fibers in use), while the **As-Built** adds the leg states, the "tested now?" question and Mark tested (date, loss, OTDR); splitting a new FDU between two cables happens but not always, so it is asked when two cables end on one new FDU; cable IDs come later, so each prints `TBF` until entered, with a reminder that does not block export.

## Building it into the app

1. Build the model from the project, as above (done: see *In the app*).
2. Add the files to `sw.js`'s SHELL list (the APK copies `vendor/` whole: done), and change `VERSION` and, on beta, `APP_BETA` (the owner gives the number).

## In the app (beta)

- **Where:** the Drawing of an As-Plan or As-Built project. The round buttons on its right start with the two plans made from it, as icon buttons (the owner: icon mode): **CEF plan** (As-Plan, the tower) and **Splicing details** (the fiber join), each with a dot: green made, amber still to make or to finish (questions left, a size to fix). Their names are in `aria-label` and `title`. On the page, app mode turns the header, the stage chips and the main card actions into icon buttons (Done ✓, Undo, Your choices, A3 sheets, Next, Export…); the words stay where they are the content (a homing, a size, a format). The phone's Back closes a panel open on the page (the A3 sheets, Your choices, Export) before the page, and answers a question the app asks over it (Cancel) before anything closes. A site, an ODF, a closure or a dummy NAP tapped on the drawing offers **Splicing details ›** in its line. The page opens full screen in a frame (`#spliceSheet`), as the CEF plan does; **Done** or the phone's Back closes it.
- **The page:** `splice.html` loads the theme script (the app's Light or Dark, as the CEF editor), `page/splice.css`, then `splice.js`, `ask.js`, `pipe.js` and `page/*.js` (in that order). `<html data-app="splice">`. The project comes from `window.parent.__spliceHost`; opened by itself the page says it needs the app, and with a file missing (no signal) it says so and writes nothing. Nothing of the project is kept in the browser's storage: only which sections are folded (`gesaa-splice-folds`). A view-only project (an accepted task) is shown with a note and changes nothing.
- **The host** (`window.__spliceHost`, app.js, after the CEF section): `init()` gives the project (`spliceData`: the survey records without photos, the cable RUNs of Route with their size, family, fibers per buffer and cable ID, the title block as the plan's, the CEF sheets' three names), the saved answers, As-Plan or As-Built (the project's Purpose), the view-only text (an accepted task) and the record to show first; `save()`; `setOdfSize()`; `setRun()`; `deliver()` (the app's save and share, `noteExport('splice')`); `close()`. (beta 7.33) `init()` also gives `saved2` (the v2 work); `save({ v: 2, A, D, E, title, set })`; `setEnclosure(recId, { type, size, name, pig })` writes what the record holds (a closure or a dummy NAP, its size, its ID) and lists the rest as `overlay` (the page keeps it in its answers); `setFdu(recId, name)` an ODF's FDU ID; `deliver(name, data, 'pdf' | 'dxf' | 'zip' | 'csv')`; `showOnMap()`.
- **`Ask.fromApp`** turns the app's data into the bridge's project: a Closure or dummy-NAP pin stands on the nearest pole of a cable (30 m, as the Drawing draws it); a closure or dummy NAP with no state is new; a pole's second box can be the dummy NAP; an ODF on a cable stands for its tower site (45 m), or is a homing itself with no site near (an exchange's FDU); a Service box can hold a closure; an OLT site is a plain point (Broadband comes later). Pieces are keyed by their cable and their two ends, so answers survive a RUN reversed or continued; answers about records or cables that are gone are pruned at load.
- **Storage:** `meta.splice = { v: 1, A: answers, tube, at, by, o, made }`, at most 200 000 characters of answers. The page saves only after a change made on it (opening and looking, or answers it tidied itself at load, write nothing), and a project's first save needs a started set; nothing is written when nothing changed. A typed cable ID not yet saved is saved when its field is left, the card closed, Done or Back. `A.tfpt` keeps the fibers per buffer each cable's ticked buffers were counted in: the RUN's `fpt` can change in Route afterwards, so when the two no longer match the ticked buffers are put in the RUN's buffers (live fibers stay live). A change cancels an on-site approval, except a save that only locks the fibers at an export. It travels with the project (Share, backup, the team mailbox) and is taken whole with it: (beta 7.57) a shared project is never merged (Replace, Keep both or Cancel), so the splicing work is never put together part by part with this phone's (the part dates `T`, `G` and `splJoin` of beta 7.49 are gone, and so is Share's *Only the changes*).
- **Storage, v2 (beta 7.33):** `meta.splice2 = { v: 2, A, D, E, title, set, at, by, o, made }`: the answers (with the joins, the enclosures' settings, the canvas), the page's data overrides `D` (kept as given; a rename the record took is dropped from it), the drawings' changes by hand `E` (single line, detailed), the title block's changes and the settings (`tube`: 'lowest' or 'fresh'). `meta.splice` (v1) is left as it was for older phones; a project with v1 work only is upgraded once when the page opens it. Saved a moment after each change made on the page (500 ms), and at Done or the phone's Back.
- **Beta 7.34 (the 7.33 feedback):** the toolbar's **Add** opens a palette of icon tiles, as the CEF editor's (Closure, Dummy NAP, ODF, Homing ODF, Cable, Bypass, Text; the `ce-…` symbols in `splice.html`); picking one closes it and the banner says where to tap, with ✕ to cancel (Esc too); the ⋯ menu keeps only the fiber order. A new dummy NAP's ports are its pigtails (`plan.fdus`: P1 to its ODF ports; the label CAPACITY · ODF PORTS P1-Pn · SPLICES as the page counts them); the unused pigtails print SPARE; the title is DUMMY NAP (no "splicing only"). The moving dash of a connection shown in View is sized in the sheet's units for the zoom.
- **One source of truth for sizes:** the FDU size is written on the ODF record (`boq.odf`); a cable's size, fibers per buffer (`fpt: 6`, absent for 12) and cable ID (`cableId`, printed `<ID>-L1`, `-L2`… per piece) on its RUN, through Route's own write (the closures' sizes follow at once). Each of these three fields keeps its own time on the RUN (`ft: { size, fpt, cid }`, stamped by Route's write), so at a Share a field changed later on one phone is kept even when the other phone's RUN is newer as a whole. A site with two ODFs takes the size from, and writes it to, the ODF its cable leaves from. A pole with both a closure and a dummy NAP is drawn as the closure; the page says the dummy NAP is not drawn yet. A locked piece cut by a closure added later keeps its locked fibers on the new pieces. A new cable is offered only in the sizes the app has; a size of another family (a light cable to 24C) is asked first in the app. Undo writes the old value back.
- **The reminder:** opening the Drawing (bottom bar) of a project with a route that still has no CEF plan for a new tower site (As-Plan) or no splicing details: *Please create …*, with the two plan icons as big buttons (**Make the CEF plan**, **Make the splicing details**) and a quiet ✕ for **Later** (Esc and the phone's Back too); once per project each time the app is opened. Export the plan says it again in a soft box (*Still to make for this project*).
- **One PDF** (Export the plan; with Simple DXF the tile shows that it needs the company template and a tap leads to Plan settings): an icon tile with the three plans (the plan's sheets, the CEF plan's tower, the splicing details' join; a green dot when a plan is made, amber when not yet) and the caption *One PDF*. It makes one PDF: the plan's sheets of the drawing the Drawing shows (as *Also a PDF to print* draws them), then each tower site's CEF plan (its own PDF, made in the hidden frame as Export DXF's *Also the CEF plans*), then the splicing details (`Splice.build(model, ['sld', 'detailed'])` in the app's window: single line diagram, key map, grid sheets), put together with pdf-lib with a bookmark per part, and offered in the result box (the website's download or Share, the Android app's Documents or share sheet). A plan not made yet, or splicing details not finished (questions left, a cable with no type, a size too small, a leg short of fibers), is asked first: **Make it now** (the editor opens over Export; at Done the tile is shown again) or **Export without it**. The export issues the splicing details: their fibers lock as the page's Export locks them (`Ask.locks`, shared by both), saved without cancelling an approval; an accepted (view-only) task is exported as it is, with no question. Export DXF and its ZIP are unchanged.

## Beta 7.34's feedback (items 59-70)

What the owner asked after Beta 7.34, and what the page does now. Each item has its own test in `tests/splice-edit.spec.cjs` (the page in the app's frame, on the made-up project of `tests/splice-fixture.cjs`), the engine's parts in `tests/splice-edit.test.cjs`.

- **One ODF (61):** Add's palette has one ODF tile (no Homing ODF). Placed, its dialog asks the site's name, the FDU ID, New or Existing and the size (12 · 24 · 48 · 72 · 144 · 288, 48 at first). An old Homing ODF (kind `home`) loads as an ODF.
- **New or Existing (64, 65):** every closure, dummy NAP, ODF and cable can be New (red) or Existing (blue) on its page, in its details or from the drawing's menu. On a survey record the choice is kept with the splicing (`A.st`, `A.cst`) and the record stays as it is. A cable can be the **Existing main**; marked mains pass through a closure uncut, even when their sizes differ.
- **Delete (66):** an element, a cable or a text box placed on the page is deleted (the Delete key, the bar, the menu), with the cables left with fewer than two points and its splices. A survey record is only removed from the splicing details (`A.hide`; Bring back on the Splicing page). One Undo step.
- **Edit everything (70):** in Edit, a double-click on a text edits its words where they are (Ctrl+Enter or a click away keeps them, Esc cancels). An element's details are one form (its ID, written to its record; its pole; its size; New or Existing; its words).
- **The bypass (60):** one form asks for both FDUs (the FDU ID is required; the label, the size, New or Existing). It is drawn as a bypass, its page shows both FDUs with their active ports (tap a port), and the patch cords take the vacant ones.
- **Joined as found (59):** tap a fiber in use, then the fiber it is joined to: an existing join (`A.asf`, [E35]). It is drawn crossing, counts no splice and is said AS FOUND. Only between existing cables.
- **No automatic re-layout (62):** adding an ODF or a cable moves nothing that is already there. The places are pinned (`E.sld['@pin']`) and the hand offsets are kept. A drag snaps to smart guides (the same row, column or spacing), and Align lines up what is selected. *Fit to the sheet* lays the drawing out anew.
- **Cable ends (63):** a cable ends in the middle of a side of each box and runs square ([E37] `cableRoutes`: no slanted lines; it goes round other symbols). *Auto* takes the side facing the other end. To set a side, use the cable bar's **Ends ▾** (Auto · Left · Right · Top · Bottom) or drag a round end to another side. Single line only.
- **The drawing's menu (67):** right-click or long-press an element to get **Add here ▸**, Open, Edit details, **Photos**, Make new / existing, Delete (Remove), Show on the map. Right-click the paper to get Add here. An item that can't be used is greyed and says why. The keyboard works too (the ContextMenu key or Shift+F10, the arrows, Esc).
- **Commands (69):** in Edit, `modules/cmd/cmdline.js` is attached to the drawing (`GeCmd.attach`, the host in `page/edit.js`). You can use COPY (a new point with a new ID; a closure or dummy NAP copy must land on a cable), MOVE, ROTATE (in steps of 90°), ERASE/DELETE, ALIGN, UNDO and REDO, among others. Each command is one Undo step. Distances are sheet millimetres. Type in Edit to open the line; the ⋯ menu's *Commands…* lists them.
- **Photos (68):** a closure, an ODF, a dummy NAP, a bypass site or a cable can have photos.
  - **Adding:** the Photos row on its page has Camera and Files. Each picture is kept by the app in its photo store, as the Drawing's photo notes are (`HOST.addPhoto` stores it as `splp…`; `HOST.photo(id, big)` gives it back as a data URL).
  - **Storage:** the work keeps only references: `A.photos = { 'pt:<id>' | 'cab:<fid>': [{ id, at, w, h }] }`.
  - **Viewing:** tap a photo to see it big, with Previous / Next and Delete (Undo brings a deleted photo back).
  - **Sharing:** the project's backup and its shares carry the photos (always the whole project since beta 7.57). A phone that takes the file gets them.
  - **Clean-up:** a photo deleted on the page is swept from the store when the page closes, and a deleted project's photos go with it.
  - **Not started:** photos added before the splicing is started are kept anyway (still not started).
  - **Printing:** they are not printed on the sheets (a question for the owner).

## The owner's next list (items 71-79)

Each item has its own test in `tests/splice-edit.spec.cjs` (on the made-up project of `tests/splice-fixture.cjs`).

- **A cable's length (77):** the PMI's figure: its spans as the plan writes them, with their allowance and loops, in whole metres (1,045m) ([E38]). A cable placed on the page: LENGTH TBF, or as typed. The OTDR distance is printed under it when it has been read.
- **This build in red (75):** the fibers this build uses on an existing cable that passes a closure uncut read "this build" in red: on the closure's page, in its buffers and Main through here, and as red numbers on the detailed drawing ([E39]).
- **Existing joins drawn like the splices (72):**
  - The fibers passing a closure uncut are curves from dot to dot: in use solid blue and ringed, express light blue, this build red.
  - A folded buffer is one curved band that says how many.
  - A join found as it is is drawn in the existing blue, with a splice mark when it is straight.
- **Where does it end (73):** "Where does F5 end?" (on a fiber of an existing cable, or on a port's label on the detailed drawing) follows the fiber through express and the existing joins (and an ODF's fiber to fiber joins) to its two ends.
  - It says them: "F5 ends at … P5 (live) and at …", "…, cut, free".
  - The moving dash runs along its cables in the existing blue, with a halo on each end.
- **Terminations (74):** an ODF's or a dummy NAP's page has a Terminations section (new `page/term.js`, in `sw.js` SHELL). Its cables' fibers are on the left and its pigtails on the right, laid out as the closure's two sides.
  - Layouts: Straight, Halves (two cables) or Free, and "As the app sets".
  - A tap or a drag terminates a fiber on a pigtail, or joins two fibers.
  - Per port: Reserve, Broken, or "Take its fiber off" (unterminated).
  - Saved as `A.term[id] = { mode, map: [{ k, f, p }], ff, pst }`, which reaches the engine as `termMap`, `hold` and `broken` ([E40]).
  - Printed on the ODF's box and the FTP as RESERVE, BROKEN and UNTERMINATED.
  - Today's live ports are terminated on their fibers.
- **Back to splicing (71):** Show on the map and the new Show on the Drawing (centred and picked) leave a "‹ Back to splicing" button. It brings the page back as it was: the view, the zoom and pan, the panel and the closure's sides, the selection, and View or Edit.
- **Model space (78):** the detailed drawing is never laid out again either.
  - Its place and boxes are kept as the single line's are (`E.det['@pin']`, [E41]).
  - More › Sheet › **Add a sheet** lays one more A3 frame over the drawing (`E[view]['@sheets']`; `frm:<i>` is its move or Hide, as the legend's is). Each frame prints what is inside it on a sheet of its own, clipped to the drawing area; the first sheet is clipped too when there are more.
  - A drawing that reaches past every sheet gets a warning.
  - **Fit to the sheet** works on both drawings.
  - The legend and the CONNECTIONS box were already placed items (moved on the sheet).
  - The places are fixed by the first change, not when the page is opened.
- **Labels never overlap (79):** after the user's edits ([E42] `declutter`), a label that meets other words, a symbol or a line moves to the nearest free place. Nothing else moves.
  - Labels on the single line: names, tags, a cable's words and its length, the fibers at a closure. On the detailed drawing: a box's or a cable's words.
  - A cable's words go along their cable first.
  - A thin leader is drawn when the label moved further than its height.
  - When two labels meet, the lower one moves (length < cable words < fibers < tag < name). A label moved by hand stays.
  - A cable's words and its length lie along the stretch they sit by.
  - A hand move starts where the label is drawn (`plan.auto`).
  - `model.noDeclutter` turns the pass off.

Questions for the owner:
- Should the first open fix the places, or the first change (as now)?
- Should a sheet's frame also be sized or turned (A3 landscape only now)?
- Should the leaders have an arrowhead or a dot?

## Beta 7.36's feedback (items 80-85)

Each item has its own test in `tests/splice-edit.spec.cjs` (the made-up project again).

- **Show on the Drawing (80):** for a closure, or a dummy NAP drawn as its own symbol beside its pole, it centres on that symbol, outlines it as the pick and rings it with a large dashed circle; the pole is not picked. The line under says "CL-… on TP-…". Only a record with no symbol of its own on the Drawing falls back to its pole. Esc on the Drawing or on the map then goes back to splicing.
- **Terminations by buffer (81):** an ODF's or a dummy NAP's Terminations look like the closure's page.
  - A heading block per cable (its ID, what it is, where the cable goes and the points on the way) and the FDU's block (its ID, the site, its pigtails). These replace the F1-12 … / P1-12 … range chips.
  - On the left every cable here, each fiber by buffer; on the right the pigtails by 12 (or the other cable's buffers). A tap folds or opens one.
  - A fiber to a folded buffer or group is one band that says how many.
  - With several cables each is numbered (1, 2) on its block, its buffers and its pigtails ("1:F4").
- **A port picked on the detailed drawing (82):** only the lane of the rest that carries its fibers is lit, not the cable's other spare lanes. The moving dash runs on through each closure's pass, one line port to port. The lanes and their passes carry their fibers ([E45] `lnf`, `lnc`).
- **Model space (85, 83):** each drawing lies on an open canvas (no border or title block; those are only on the A3 sheets and in the export) that pans and zooms freely ([E44]).
  - The sheets' frames are drawn over it as outlines named Sheet 1, 2 … The view chip always says "PDF: n sheets".
  - Sheets ▾: **Add a sheet**, and Fit: 1 sheet, 2 × 1, 2 × 2 or Auto (readable: the fewest frames at which the smallest words print at the target size). A frame can be moved or hidden.
  - Each frame prints exactly what is inside it. The PDF, the A3 sheets and the count agree. No grid names (A-01 …) on the sheets.
  - The detailed drawing fits itself readably (one sheet when it is readable on one). An existing project keeps its drawing where it is: a fit is fixed by the first change.
- **Short words, never upside down (84):** TBC for TO BE CONFIRMED, CAPACITY: 48, VACANT: TBC, Capacity: 72, NO SPLICES · PASS-THROUGH ([E43]).
  - A label never reads upside down: it reads left to right, or bottom to top.
  - The fibers' words at a closure lie along their cable.
  - A point's words stay off its own symbol (the bypass's ODF lines).
- **The cables on the ports (84):** an ODF's or a dummy NAP's page puts each cable on the ports on a row of its own: its fibers F_ to F_ on the ports from P_ (the last port worked out).
  - Quick choices: Same numbers (F1 on P1), Next free ports (the first ports no other cable takes), Take it off, Put it on the ports.
  - One line says what will happen (or what clashes, and Apply waits). The drawing below shows it dashed until Apply.
  - Apply is one step; Undo is at hand. Straight and Halves are these rows' quick choices now.

Questions for the owner:
- Should frames carry match lines between them?
- Should a frame be sized or turned (A3 landscape only now)?
- Keep "ODF PORTS" on the dummy NAP's words, or shorten it too?

## Beta 7.37's feedback (items 86-90)

A tester worked through nine made-up scenarios (straight lines, dummy NAPs, bypasses, mixed, large, edits, As-Plan changes, a phone) and reported 22 findings. Each fixed finding has its own test in `tests/splice-scenarios.spec.cjs` (made-up projects only).

- **One arrangement, two drawings (86):**
  - An add, a move or a delete changes only that element and its cables.
    - A new element goes between the two points it was put between, as they are drawn. Room is made on its side only; the rest stays.
    - A move on one drawing is carried to the other, clear of the other boxes.
  - A box moved by hand on the detailed drawing stays where it was put ([E46]). Its cables are routed again from it: square runs, no fiber left loose or drawn through another box.
    - A fiber, a splice or a port row never moves on its own: a drag moves its element.
    - Two boxes that grew into each other (a closure taller with more cables) are set apart. The one the app keeps moves the shorter way, leaving room for the cables that come in; one moved by hand never moves.
    - A cable whose way into its far box is blocked by a box just before it comes down past that box (its end shorter than its words).
    - A cable whose square way would still cross a box, another's or its own bypass's other panel, goes round it ([E50]): the stretch is moved to just past the box's edge (and a margin), or it takes an extra pair of bends round the box. A bypass's box counts its ODF names. This covers a loop drawn by hand (a closure › a bypass › a dummy NAP the closure also feeds, S3).
  - The words keep their places ([E48]).
  - Words over words, more than one pass ([E42], S3 with three bypasses close together): a label with no free place near it has what it meets moved instead (a point's words before a cable's). Else it goes further: a point's words anywhere inside the drawing as it is, under a leader; a cable's words (its name, its length, its fibers') stay beside their own cable, read across a stretch where they found no place along it. At the last a label takes a place where it meets no words and no symbol. A label moves once; one moved by hand never moves, nor does a symbol.
  - "Moved by hand" counts only the user's moves. The first answers do not re-lay a drawing already seen.
  - Once the first questions are answered (where the work starts, where its fibers go, how many), both drawings are kept: the detailed drawing goes through every change made on the single line, in order, whether or not it is opened between them (the owner: "as i add more elements on the single line diagram, the more the detailed splicing details destroys itself"). Opened at the end, it is the same as when it is looked at after each step. A drawing not seen before the first answers is laid out by them, as the plan puts it.
  - A point new on the detailed drawing is placed beside its neighbours on no other box. The drawing is then built with it there, and if any of its lines runs through a box (or another's line through it), the next free places are tried, nearest first (at most 8), and the one where fewest do is kept (S5: a closure added on a branch beside a dummy NAP, its 24C through that box).
  - Changes made to the As-Plan arrive when the page opens. An element added only here gets a grey dashed outline and one line in the list: "Not on the As-Plan: n added here". It is drawn and printed like the others.
  - Work drawn before any question is answered is kept on Done (F12).
- **Quiet (87):**
  - A message is said once a visit. Exceptions: a refusal (not twice in a row), and the answer to a request (Undone, Exported). A delete that takes something with it always says what went.
  - The notes are information, not warnings: a warning box only for a real error.
  - The blue Next only for the first questions.
  - The bypass offer comes folded and is never asked.
  - A tip is shown once and can be closed.
- **ODF › closure / dummy NAP / bypass › ODF (88):**
  - **Add › Cable** takes the whole way: the first ODF, the points on the way, the last ODF tapped twice (or double-clicked).
  - One cable per stretch between ODFs and bypasses. A closure or a dummy NAP on the way is passed through. A bypass on it is marked.
  - Asked once: New or Existing, and the size (the fibers the work needs, at least 12C). Then each cable's ID and length.
  - With nothing answered yet, the start and where its fibers go come from the way.
  - Two exchanges joined through a closure: the first question offers both ends (F6).
  - A way drawn from an ODF through a bypass to another ODF (or a dummy NAP) is a connection of its own ([A5] in `ask.js`, F22):
    - its fibers are patched P↔P at the bypass (the app's choice, changed on the bypass's page);
    - its ends are on vacant ports;
    - its traces are whole.
    - A way that is already a leg of the work stays that leg.
  - A dummy NAP met by two heavy cables takes both in its pair port (in and out), with nothing to fix (F21).
  - A dummy NAP the work starts at keeps all its cables in the work. A closure added on one of them no longer cuts off the other leg (S2b: "No cable reaches DEMO WEST EXCHANGE").
- **The tester's findings (89):** the fixes are listed in `tests/PENDING-REGRESSION.md`.
  - On a phone, after Add the sheet stays lowered with the drawing in sight (F19). The panel follows the element selected, moved or added (F20).
  - The "moved by hand" button keeps clear of the view chip, and the toolbar row shows that it scrolls (F18).
- **Frames (90):**
  - Frames the app lays cover everything and follow the drawing as it grows ([E47]).
  - A frame that would print nothing is dropped ([E49]): a line counts where it runs inside the frame, words by their middle. The frames are Sheet 1, 2… in order.
  - Frames set by hand stay where they are; the chip says "n items outside the sheets · Fit".
  - The PDF, the A3 view and "PDF: n sheets" agree.

Not changed, and why:
- **A bypass with three cables:** it patches only its first two (ODF1's and ODF2's), as its page does. A way through its third cable is not a connection until the user patches it.
- **A dummy NAP's pass-through:** the main's fibers that pass a dummy NAP (spliced or uncut) are drawn across its box, by design (S2: the harness counts them as lines through a box).
- **Words at a frame's edge:** words print whole on the sheet that holds their middle, so a label can reach 3-5 mm past the frames. A frame for that tail alone would be a blank page.
- **The tester's harness:** it traces only FIBER lines, so a trace through a bypass's patch cord reads as two pieces there. The spec's own trace joins the two sides of a port's square.

- **A sheet with only the legend or the CONNECTIONS box:** when the legend (or the box) would meet the drawing, the frames get one more row for it ([E47]), and that sheet prints only it. It is not blank, but it is one page more.

Questions for the owner:
- The legend or the CONNECTIONS box alone on a sheet: keep it so, or let it sit over a free corner of the drawing's last sheet?
- How many fibers should a hand-drawn way through a bypass carry? Now: the work's count (the fibers per leg). More are patched on the bypass's page. The other choice is every fiber of the smaller cable.
- An element added only here: should the outline print too? Now it shows on the page only.

## Stage 36 (items 127, 130, 131, 137)

Tests: `tests/splice-s36.spec.cjs` (the page in the app's frame) and `tests/splice-s36.test.cjs` (headless), on made-up projects (`tests/splice-fixture.cjs`, `tests/splice-cef-fixture.cjs`).

- **The A and B badges cover no words (127):** with a closure's page open, each side's badge is placed where its box meets no line of words on the drawing: along its own cable near the closure first, then a little off the cable with a tick to it, then further along, then round the closure. Two badges never sit on each other. Screen only; the sheets print no badge.
- **The sheet added for words past the sheets goes again (137):** words moved out past the detailed drawing's sheets add a sheet ([E65]); moved back inside, by hand or with Undo, the "PDF: n sheets" count, the frames and the PDF are as before. It already worked; a test keeps it so.
- **A site's ODF from its CEF plan (130), one place:**
  - Where a site's CEF plan has an ODF, that ODF is the site's ODF: its size, PROPOSED or EXISTING (a proposed ODF in an existing site is a new FDU), and where it stands, printed under the FDU ID as the CEF names it (PROPOSED 72F ODF @EXISTING ODC 2, [E67]). Its page says so.
  - The app gives the page that ODF as a record of its own (`cefodf-<plan>`, with `cef: { plan, el, label }`). A size or an FDU ID set on the page is written on the ODF's element in the CEF plan (`size`, and `fdu`: the whole FDU ID, which the CEF then prints with its ODF), and copied onto the As-Plan's ODF record beside the site (45 m), when there is one (its size and its ID: the plan, the BOQ and the record form). Undo writes the CEF plan back; the As-Plan's copy follows the CEF plan.
  - A CEF plan saved in its editor copies its ODF's size and FDU ID onto that As-Plan record too. A size typed in the record form is not copied to the CEF plan.
  - A site with no CEF plan, or a CEF plan with no ODF: as before. A size picked on the splicing page before, for a site with no ODF record, gives way to the CEF plan's.
- **The CEF's closure on the riser pole in the chain (131):**
  - Each cable of a site's CEF plan that ends in a closure on a riser pole (one drawn there, or the one the CEF adds where its UG cable meets the aerial cable) is in the chain: ODF, the CEF's UG cable, the closure, the RUN's cable. The CEF's engine (`modules/cef`) works it out, in a hidden frame of the app's own, loaded once for a project whose sites have CEF plans.
  - The closure stands on the As-Plan's pole when the riser pole is one (within 10 m of the RUN's next pole from the site): the RUN is cut there and its stretch to the site is the UG cable. Otherwise it is a pole of its own (`cefclo-<plan>`) where the CEF's riser pole stands, and the RUN starts there. Nothing is drawn twice.
  - The UG cable is a cable of its own (`cefug-<plan>`): its size and its length (to 0.1 m, as the CEF writes it, [E67]) are the CEF's; its size is changed in the CEF plan. Its fibers per buffer and cable ID are kept with the splicing.
  - The closure is answered like any closure (its two sides, its splices, the FTP, the BOQ). Its ID and size are kept with the splicing (a closure on a pole of its own has no record).
  - A CEF plan changed (its closure taken off, its UG cable's size) shows the next time the page opens; the closure's answers are kept while it is there. A CEF plan with no closure on its riser pole: the RUN at the ODF, as before.
- **Answers made before the CEF's closure came in, carried over (131, follow-up):** a project answered on 7.33-7.42 with a CEF plan pinned to a site (no closure on the riser pole then: the RUN from ODF to ODF, its piece `<run>~<site>~<far>`) keeps what was answered at that site when the closure enters the chain, the way a splicer would do it:
  - The app sends the page the chain as it was without the CEF's closures too (`cefWas`: the records and RUNs it changed). The first time the page opens with a closure new to the chain, `pipe.open` reads the old chain's answers (`cefCarry`) and writes them on the new pieces: at the closure the RUN's fibers that were in use, terminated or answered go straight onto the UG cable's same-numbered fibers (fiber n on UG fiber n, as far as the UG cable has fibers), so each ODF port keeps the same outside fiber end to end. This work's fibers are its connection; the rest are spare splices (`cef: 1`, not a connection). The ODF's terminations, its reserve, broken and vacant ports and their details, the joins and the "as found" joins, the TBFs, the export's locked fibers, the tests and the drawing's moved words go with them.
  - Done once: `A.cefIn[<UG cable>]` says it was (from, to, n) and keeps each answer as it was (`was`). Nothing is written until a change is made on the page; opening again carries nothing twice. The FTP rows are the same but for the cable (the UG cable's).
  - What cannot be carried (the UG cable has fewer fibers than the ODF took, a split, a branch) is kept as it was (`held`) and said in red on that ODF's or closure's page, **Check at …**, with what it was, until **Checked** (Undo brings it back). It counts as a fix in the list.
  - An existing ODF whose existing cable is now the UG cable takes the UG cable on its vacant ports, fibers from F1 (the engine's way for a new cable at an existing ODF), and says what it held.
  - Not carried: a CEF's closure taken off again (the answers on its pieces are kept while it is there, as before), and the detailed drawing's own moved words.

## Beta 7.61 (the owner's fix list of 17 Dec)

- **The notes at the top of the page** (each hidden when it has nothing to say): `#cefDown` (group C: a site's CEF plan could not be read, its items left out), `#cefNote` (group E: a CEF plan's riser pole that is not a pole of the survey), `#cefSwap` (group G: CEF plans taken alone from a file, the sites to check, until **Checked**), `#asbPlan` (group H: an As-Built started from its As-Plan, what changed from it and what is not matched).
- **The riser closure from the CEF plan** (E) is the first step of the page when the app has just put it on its pole record (`d.cefPut`): `C.change(..., { look: true, host })`, so Undo takes it back off, and opening and looking writes nothing.
- **An As-Built started from its As-Plan** (H): the app sends `d.fromPlan` ({ name, A, names }: the As-Plan's answers on the As-Built's record ids). `asbDiff` reads them as saved work is read (`SplicePipe.open` on the project as it is now) and compares the ports (`A.term`), the joins (`A.spl`), each piece's fibers (`A.legs[].fix`, shown as a range), the start, the ends, the counts, sizes and cable IDs; what names a point or piece the route no longer has is "not matched, left empty". `window.AskPage.asbDiff()` for tests.

## Beta 7.62 (the owner, 18 Dec: a splice made by hand)

- **A splice made by hand goes on** (`plan`, after the spares): each of `model.spares` (A.spl joins no connection uses) is carried on along its two cables past each far end, through a dummy NAP or closure where `model.straight` takes that cable (its fibers in `q.all`) or the same cable goes on uncut (`oneCable`), until a site or an end, a meet, a bypass, `model.dnapEnd`, or fibers used there (splices, ends, joins found, a dummy NAP's ports on its pigtails, `model.cuts`). Each step is a nodeSp entry (the thru extraction then draws it through, with the splice dot where straight spliced) and a link on the next piece; the spare leg's ends move to where it really ends. `model.noHandCarry`: as before.
- **The ODF's rows for it** (`accessDetailed`, `handRows` / `handTx`): a port whose fiber a carried splice uses and no connection or E69 fiber names gets a row *P<n> → <endsOf>*. `model.noHandCarry` or `model.noE2e` (item 140's "before"): none.
- **`model.cuts`** (pipe.js, from each closure's `cut` less its straight-spliced fibers): the carry stops there and `passThrough` no longer draws those fibers passing uncut.
- Test: `tests/regression/splice-hand-splice-keeps-odf-ports-and-dummy-naps.test.cjs` (a made-up chain like the owner's).
- **A CEF UG piece's locked fibers kept** (the owner's leftover list, L3; found in 7.61): `SplicePipe.open` reads saved work twice when the project has CEF plans (`cefCarry` opens it as it was without them first); `Ask.mergeAnswers` gave both readings the saved legs' `fix` objects themselves, and `pruneAnswers` of the first (no `cefug-` cables) deleted their keys there. `mergeAnswers` now copies the saved answers (`meta.splice2`'s keys unchanged). `pruneAnswers`' `carry`: a `cefug-<plan>` key whose riser end is no longer on that cable (the CEF's own pole `cefclo-<plan>` ↔ a survey pole within 10 m) goes to the cable's one piece now; `asbDiff` does not list such a key as not matched. Test: `tests/regression/cef-ug-locked-fibers-kept-on-reopen.spec.cjs`.
- **The ID of a closure the CEF adds on its own** (the owner's leftover list, L4; the owner chose the CEF plan): the app's record of that closure carries `cef: { plan, el: '', rp }` (`rp`: the riser pole's id in the sketch) and its `closureId` from the plan's `sk.cloIds[rp]`. Typed on this page for the CEF's own riser pole (`cefclo-`), the app writes it in the plan and answers `written: ['name']`, so the page keeps no copy (`D.rec`); on a survey pole it goes on the record and the plan. **Rename** with nothing typed clears it (only for such a closure; a drawn closure's ID is as before). Test: `tests/regression/cef-auto-closure-id-kept.spec.cjs`.

## Beta 7.63 (the owner's gap list, 18 Dec)

- **The CEF plan's riser closure keeps the CEF plan's size** (G3-1): the app's data for a site's CEF plan (`d.cef[]`) has `want` (pole record id → `{ clo, st }`, the CEF plan's closure size and New / Existing, for a riser closure on a survey pole); the app keeps the pole record's closure as `want` says (`cefRiserSync`, the record marked `boq.cloCef`) until a size or New / Existing is chosen by hand. A closure size chosen on this page (`spliceSetEnc`) is a hand choice: it takes `cloCef` off. The page's first step *Riser closure from the CEF plan* (Undo) is still only for a closure just put on, not for a size that followed the CEF plan.
- **The CEF plan's riser loop** (G3-2, the owner chose B): the app's data for a site's CEF plan (`d.cef[]`) has `loops` ([{ len, cable }], each riser's loop on the CEF plan's aerial cable, from the CEF engine's `parts[].sum.loop`) and `ent` (the site's id and the ODF records beside it). The page does not use them; the BOQ does (`cefTakes`): the route's loop at those entrances is left out and the CEF plan's loop counted in its place. The CEF engine (`modules/cef`) is not changed: it already computed the loop (`cloLoopLen`: 10 m on a light cable, else the pole loop length).

## Beta 7.70 (the owner's five pictures, 23 Dec)

- **The detailed drawing in rows** (`[E75]`, `accessDetailed`): with `model.detRows` (`set.rows`) `drawAll` takes `FD` { k: sheets wide, s: the scale, cut: the points that start a row }. `layRows` puts a point that would pass the right end of its row at the start of the next; the cable goes down at the row's end, back between the rows and down to it (`FO.via`), its fibers closer there (`backG`). The best k and s are found by dry runs (`foldPlan`): the fewest sheets with the smallest words at about 1.4 mm or more, then the largest words. `plan.detFold` { k, s, rows } is kept as `E.det['@fold']` with `'@pin'`. A NAP box's cables stand side by side (`nbx`, `nbW`), points one after another are level (`lvl`, `flat`), and a cable between them is straight.
- **A bundle moved by hand there** runs between the words at its two ends (`vx`) and is put back where it was after a change (`cabMid` in `page/core.js`), as moved words are.
- **`PDF: n sheets`** adds `out(v).n - 1`: the CONNECTIONS table's or the legend's own sheet.
- **On a phone** (`page/main.js` `notesFold`, `peekSize`): notes of one line, the panel at its peek, the label's words under its **i**.

## Beta 7.71 (the owner's splicing PDF, 23 Dec: "i cannot see where the wires is going")

- **`[E76]` the detailed drawing in rows a cable can be followed on** (`model.detRows` 2, `set.rows` 2): `planR2` makes the rows (`LY`, kept as `E.det['@fold']`, `v: 2`; its fields are listed at `[E76]` in `splice.js`), `keepR2` reads them back, `cabR2` draws each cable: `row` (straight, level), `one` (a thick line, `prim.way`, its fibers fanned at its ends) or `flag` (two tags of one letter, `prim.way` with `close`). `wayR2` finds the way of a cable round what was moved by hand. The scale and the number of sheets are the best of dry runs: the fewest sheets with the smallest words at about 1.4 mm or more.
- **`[E77]` the legends** in even columns inside the frame (`gridLegend`), from what is on the drawing (`P.detHas`).
- **`[E78]` the single line on more than one sheet** (`model.sldRows` 2, `set.sldRows` 2): whole rows on each sheet.
- **A fiber followed or a connection lit** takes the cable's one line too: the part `cab:<key>@way` (`withWay` in `page/enclosures.js`).
- **A box moved by hand** moves alone. A cable moved by hand takes its line and oval along and leaves its words. **Fit** with hand moves sets `'@pin'` from the kept rows, so the sheets cover all.
