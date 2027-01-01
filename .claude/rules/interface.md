---
paths:
  - "app/index.html"
  - "app/css/app.css"
  - "app/modules/cmd/**"
  - "src/app/040-*.js"
  - "src/app/050-*.js"
---

# The screens

## Interface review (7.58)

The owner's interface review (15 Dec, fixes B1 to B7). Keep these when changing the profile, the defect form, the map's strip and buttons, New project or the styles:

- **First use in two steps** (`pfStepNow`, `pfStepShow`): step 1 "Join your company" only on first use with no company list, no invite or key and no company fixed; an invite already here starts at step 2; opened from Settings, the one form. The one who sets up a new organisation opens `#pfCreateBox` on step 1, then types the details (tests do it in that order). Field errors go under each field (`pfErrs`); `#pfErr` keeps the invite, server and admin messages.
- **A defect's severity is chosen, never assumed** (`defDraft.sev` starts `''`): Add and Save add nothing until Note, Minor or Major is chosen. `#defSevSel` stays in the page, hidden, in step with the buttons both ways. The codes (`SEV_CODE`: N, D, MD) stay in every export.
- **Fixed without a photo needs a reason** (`noPhotoReason`, 300 characters at most), kept with the item wherever `fixedBy` goes, cleared by Undo fixed, a rejection or a later fix photo.
- **Find is `#findBtn` on the top bar**; on a phone `#drawBtn` shows only where `drawOn()` (As-Plan, As-Built) and always says Drawing. The computer layout is as it was.
- **The map strip** (`#mapSummary` is a `div`): "Next: <step>", one line, `#sumStep` (runs the step as Projects' Next), `#sumRecords`; no step count. Tests open Records with `#sumRecords`.
- **New project**: `#npCat` and `#npPurpose` stay as see-through selects (`select.vh`), in step with the cards and chips, so `select_option` still works; errors under each field.
- **Text size**: a new install starts at Normal (1.0); a phone updated with no size chosen keeps 0.9. On the field screens text at least 13px and buttons and chips at least 44px tall (the B7 block at the end of the style in `index.html`). Since beta 7.80 this holds on **every** screen of a phone and a tablet (`@media (pointer:coarse)`, the last block of the styles; the CEF plan and both splicing pages have theirs): a small look is fine, with a 44px place to tap (`::after`). Text size reaches the three framed pages (`--fs`, event `gesaa-text`); Small leaves them at Normal. Never make a button smaller than it was with these rules (`.btn` is 48px). **Outdoor** look: `data-look="outdoor"` on top of Light.
- **What the owner picked (26 Dec, the 26 interface fixes, beta 7.80):** (changed on purpose in beta 8.0, the owner, 31 Dec 2026: "bring back the version and new version capture on the upper left button") the version is in the top bar of a phone too, in one narrow button (`#brandBtn`: the name or the BETA tag, the version, `#brandNew` when a newer one is known: `newMark`), and the kind of project stands above its name; Settings' first row does the same; one **Delete** for a project (its card's ⋯ menu; the bin only while there is no folder); on a PAT or a Cleanup **Share** sends the project file, **Hand on** the locked KMZ; the reference KMZ only from the card's KMZ button and the map; **All back to automatic** and Re-arrange only in the list of the button that counts the changes; one refresh on Team; the tick alone shows all projects; **Sync** is the one word for reading the online sheet (**Use a new join link** and **Test the mailbox** are other things); one way back in Plan style, **Back to the company standard…** (Main choices or Everything); no step count in Projects (the count is in the button's aria-label). A repeated button that is still used by the code stays in the page with the class `dupact` (not shown): never show it again beside its twin.
- **Tests:** `tests/ui-join-order`, `ui-defect-severity`, `ui-cleanup-nophoto`, `ui-map-buttons`, `ui-next-step`, `ui-newproj-errors`, `ui-text-size` (`.spec.cjs`).

## Navigation: the plans, the records and the way back (7.69)

README "What changed", beta 7.69 / 2.45.70 (the owner's list of six gaps, 23 Dec). Route is not part of it (its own list). Keep these:

- **Steps:** the CEF plan of each new tower site and the splicing details are As-Plan steps after Link the route (an As-Built: the splicing where it has cables, the CEF plan where it has CEF plans). They never block "Mark task complete" (the owner: steps only).
- **One way between the plans:** `planFrom`, `planRun`, `planClosed`, `planGo`, `planShut` (`PLAN_SHEETS`). The CEF plan and the splicing page are told where they were opened from; their back button says it (**‹ Drawing**, Export, Projects, Map, Record) and the tabs Plan · CEF plan · Splicing go between them, their words whole at 360 px with the plan template on the phone (a dot on the tab's corner there). A new way into either page goes through `planFrom`. The CEF header keeps its height: the back button is 44 px to press, not to look at.
- **The Drawing's round buttons:** a new one goes under the fold (`#drawToolsBtn`), not in the column; no button for a plan (the tabs).
- **What is tapped on the Drawing** is said in `#drawInfo` as before (tests and other code read it); `#drawCard` follows it (`drwCardSync`) and holds the buttons. A new action for a tapped item is a button in the card's row (`cardRow` hooks), never a second line. On a phone in Edit the card stays one line and one row (at most 84 px): the selection's bar stands above it.
- **The map's way back** (`#pvRetMap`, `#drwRetMap`): one look, one place, beside a computer's Projects pane.
- **The splicing page's row** under 900 px: a new tool goes under **More** (`ROWMORE` in `app/modules/splice/page/main.js`) unless the row still fits 360 px at text 1.45.
- **The badge** comes from `taskBadge(name)` everywhere; beside it the title is `projBeside(name)` (the site only), in a message `projShown(name)` ("site · task").
- **Tests:** `tests/regression/` `asplan-steps-cef-and-splicing`, `projects-splicing-row`, `plan-tabs-on-every-drawing`, `plan-tabs-in-cef-and-splicing`, `back-says-where-it-goes`, `cef-riser-closure-to-splicing-and-back`, `drawing-tools-fold`, `drawing-tap-card-open-record`, `drawing-show-on-map-and-back`, `record-splicing-link`, `splice-toolbar-fits-phone`, `badge-says-purpose` (`.spec.cjs`; their helpers in `_nav.cjs`).

## Gallery button, Records and photos, and map tools (7.64)

The owner's third interface demo (README "What changed", beta 7.64 / 2.45.65). Keep these:

- **No text over the phone's map:** on a phone or a tablet (no `body.deskpane`) the Next step strip never shows. It is `#sumIcon`, inside `#mapSummary` (so `--sumh` and every rule that hides the strip hide it too: routing, visiting, xcbar, fixing, the Globe view), at the bottom right: the `i-gallery` icon (never the camera), the `#sumCount` badge (`projPoints().length`, none at 0, 99+), the state's colour by `data-state` (step, ready, visit, none), no words, the count and the step in its aria-label. A tap opens `#list` on Photos with `#listNext` at the top: the strip's same words and step (`#listNextTitle`, `#listNextSub`, `#listNextStep` with the step's icon from `stripIcoOf`, running `stripRun` after the sheet closes). No fold arrow, no red dot. `#sumTitle`, `#sumSub`, `#sumStep` and `#sumRecords` stay for the computer's strip, which is unchanged; the computer has no `#listNext`. What the strip says (`STRIP_LINES`, `stripStepOf`, `renderVisitStrip`, `workflowModel`) is not changed by this.
- **The map's credit** (Leaflet's attribution; the map makers ask for it, never hide it) keeps clear of every button on a phone and a tablet (beta 8.4): at the left, beside the camera button wherever the hand setting puts it (`app.css`, `.leaflet-control-attribution`). Test: `map-credit-clear-of-the-camera-button`.
- **Records has List and Photos:** `S.listView` (starts on List, remembers the last view; `#sumIcon` opens Photos). Photos (`#listPhotos`, `listPhotosRender`) takes its photos from `ppxList`, the computer's Photos panel's own list (no second list), in the list's order, lazily, with the URLs in `listUrls` (revoked by `revokeListUrls`); a tap runs `findPick(p, 'list')`. A phone has no Photos map button; the computer's `#photosBtn` and `#photoPane` are unchanged.
- **Map tools fold:** `#mapToolsBtn`, the last of `.mapbtns` (id `mapbtns`, the same as its class, for aria-controls), folds every map button but itself by a class (`.mapbtns.shut`); the buttons stay direct children of `.mapbtns`. The tools start open (`S.mapTools`), folding closes `#refMenu`, route editing shows them (the fold applies only outside `body.routing`), the tour opens them for a step on a map button, and a computer has no fold.
- **Tests:** the tests go through the shared `nextStep`, `runStep` and `openRecords` helpers (`tests/regression/_app.cjs`) on a phone. `tests/regression/` `ui-next-step-gallery`, `ui-records-photos`, `ui-map-tools-fold` (`.spec.cjs`).

## Photo viewer, the five answers and three fixes (7.65)

README "What changed", beta 7.65 / 2.45.66. Keep these:

- **A photo of Records › Photos shows full size:** `pvStart` / `pvShowAt` / `pvChrome` in `app.js` (the existing `#photoView`, with `#pvNav`, `#pvSub`, `#pvGo`, `#pvPrev` / `#pvNext`); the photos gone through are the grid's tiles in their order (`pvTiles`: the search applies). Map / Drawing / Record set `pvRet`; `pvRetSync` shows ‹ Photo only where it goes back from (`#pvRetMap` on the map with no screen over it, `#drawPvBack` on the Drawing, `#edPvBack` on the record); the record closed any way goes back to the photo (`pvRetClosed`). A photo shown anywhere else (`showBlob`) has none of this.
- **The strip:** `#sumRecN` on Records carries `projPoints().length` (the round button's number). `body.tabland` (`tabLand`, `tabMQ`): not a computer, landscape, 600 px high or more: the strip's rules are `body:not(.deskpane):not(.tabland)`. Folded map tools leave `#locateBtn`. `#photosBtn` stays in the page and is never shown (`ppxOpen` has no way in).
- **Cable names (F-b):** `cabNames` / `cabNameOf` run the splicing pipeline headless (`splPipeRun`, or `PP.recompute` with no saved edits) and take each RUN's name from its model cables (`c.name`, empty without a cable ID); the bare ID is the fallback while the pipeline is not loaded. `splBoqLoad` loads it before the Drawing, the plan, the KMZ and the BOQ. The CEF page gets `APP.cabIds` (`cefInit`) and `30_core.js` `cabIdTxt` adds them to `focName`.
- **Splicing highlight (F-c):** `connParts` (`app/modules/splice/page/enclosures.js`) adds, for the detailed view, the parts between two pieces of a connection (`PK.spl(at, k, f)`), as `fiberParts` does for one fiber.
- **Drawing (F-a):** `drwCands` puts a NAP before its own label (`naptext` with `par`) when a tap hits both; `drwMvSay` says an app-added closure or NAP is the user's to move.
- **Tests:** `tests/regression/` `photo-view-from-records`, `strip-count-tablet-location`, `cable-name-with-leg-as-splicing`, `splice-lit-connection-through-pass-through-closure`, `auto-closures-move-on-the-drawing` (`.spec.cjs`); `ui-records-photos`, `ui-map-tools-fold` and `theme` changed on purpose.

## Zoom (beta 7.80)

The owner (26 Dec): zooming in and out "is not smooth and most of the time does not zoom on the point I am zooming in". The Map, the Drawing, the CEF plan and both splicing pages share `app/modules/cmd/smoothzoom.js` (`GeZoom`: `stepOf`, `glide`, `frame`). The place under the pointer, or between the two fingers, stays there on every step; a wheel's notch glides over a few frames; a press of any button or key ends the glide (or Fit ends a little off). A new drawing page uses it too. Tests: `zoom-stays-on-the-point.spec.cjs`, `zoom-steps.test.cjs`.
