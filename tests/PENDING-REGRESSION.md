# Pending regression tests

Releases pushed with only their own tests run, to save usage (the owner, 27 Nov: "push update with minimal test to save usage and for
later regression test (put on record MD)"). Before the next push to **main**, or the next full beta, run what is listed here and then move
the release to **Done** with the results.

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

## Done

(none yet)
