---
paths:
  - "app/modules/projfold/**"
  - "src/app/320-*.js"
  - "src/app/330-*.js"
  - "src/app/570-*.js"
---

# Projects, folders and tasks

## Project folders (7.57)

The owner (13 Dec): folders in Projects (new, rename, delete; folders in folders; drag, Cut and Paste, Move to folder…). Logic with no screen: `app/modules/projfold/projfold.js` (`GeProjFold`); the rows in both lists (Projects and the computer's Projects pane) in `app.js` (`pf…`).

- **On this phone only:** `S.projFolders` and `S.meta[project].folder`. A share never carries a folder; a backup does (`pfPath`), so a restore makes them again.
- **A project's name and records are never touched** by a folder. **Deleting a folder never deletes a project**: what it holds moves up one level.
- Search finds projects inside closed folders and says where each is. Nothing of a name goes to the app log.
- **Tests:** `tests/regression/project-folders.test.cjs`, `tests/regression/project-folders.spec.cjs`.

## Project folders, the New project form and shared photos (7.66)

README "What changed", beta 7.66 / 2.45.67 (the owner's New project form and Projects demo, 19 Dec; one beta). Keep these:

- **Label lines (N1):** `job.leadOff` (`app.js`): a label's line back to what it names is drawn only where the item's or its kind's style says `lead: true` (the Drawing's Line, This one / All like it) or Plan style's Lines to the pole turns that kind on; `ld66` turns a pre-7.66 Plan style off once. Without `leadOff` the plan maker's output is as before, byte for byte.
- **New project:** Territory, Project, its folder line, Task, Type, From, Start date, On the form, Reference map, Remarks, Assign to (`npTerr`, `npTerrRender`, `npKey`, `npAutoFolder`, `npInner`, `npTaskName`). The online sheet is optional: `siteReq` is not read. A name typed in `#npName` (the team code, the tests) is used as it is. Inner names: the folder name and the task's code (`_ASPLAN`, `_ASBUILT`, …; `2`, `3` for repeats); `pfTaskLabel` shows the task's part inside its folder.
- **The tree:** the app's folders are 7.57 folders with a mark (`app/modules/projfold/projfold.js`: `isAuto`, `autoId`, `terrFolder` "Territory T5", `autoFile`, `autoPrune`, `autoUndo`); `pfAutoOn`, `pfAutoRun`, `pfAutoBoot` (the move-over, once), `pfAutoBack` (Put them back), `pfAutoSort` (Sort into project folders) in `app.js`. The key: the project details first, then the sheet's row, then the name; a folder's id comes from its key. A task moved by hand stays where it was put. Keep every 7.57 menu item (Cut, Paste, Move to folder, Rename, Delete project…).
- **Add a task:** `#addTask`, `atOpen` (`pfAddHook`). Defects and FAT made from the project go through `importStageFile`, as a shared file does. A PAT takes the project's As-Built as a view-only reference and copies no record (the owner's answer).
- **One photo store:** a photo one task shows and another keeps is a link (`phLinkPut`, `S.phLinks`): read through in `dbGet`; any write to either id, or delete of the photo linked to, gives the link its own copy first (`phFree`; marks on a shared photo: `phShared`). Never copy a photo between tasks of a project again; never delete a photo a link still names.
- **Share (B10):** `#shareProj` (`shOpen`, `shGo`): field partners each task through `mbxSendTask`; a coworker or a file one `bundleZip`.
- **Ticks (B11):** `S.pane.show`, `pfTick` (a phone: `PF_TICK_MAX` 10), `otherDraw` (no computer-only gate), `otherLegend`, `#pfMapBtn`. A tick never opens a task.
- **Drawing tabs (B12):** `pfDraw`, `pfTabs`, `#drwTabs` (Plan, CEF plan through `pfCefTab`, Splicing). After a task switch `pfDraw` waits (`tutWait(150)`) for `projOpened`'s route move before Splicing.
- **Layers heading tick (B13):** `#ggLayAll`, `G.off` and `layOff` in `app/modules/globe/globe.js`: hides every layer without touching any item's `vis`; kept in the Globe's state (`off` in `layers2`) and its backup head (`bakHead` / `bakRead` in `globecore.js`).
- **Tests:** `tests/regression/` `label-lines-off-by-default`, `newproj-territory-first`, `sheet-site-optional`, `project-folders-moveover`, `add-task-from-earlier`, `photos-shared-between-tasks`, `share-folder`, `pane-ticks-overlay`, `pane-open-in-drawing`, `layers-master-tick` (`.spec.cjs`); `project-folders.test.cjs`. Tests changed on purpose are named in the README.

## Projects pane, look-alike projects and the Globe's top bar (7.67)

README "What changed", beta 7.67 / 2.45.68 (the owner's seven points, 22 Dec). Keep these:

- **Date added:** `S.pfAdded` (project: ISO; `~` before it: from before 7.67, a start date or first record, shown as "Started"), filled by `pfAddedRun`, moved with a rename, kept through Recently deleted. Never show a "Started" date as "Added".
- **First in the list:** `S.pfTop` (`pfTopSet`, `pfTopName`), through `PF.folderSort` (`app/modules/projfold/projfold.js`): the kept order of the folders is never changed by a sort.
- **Look-alikes:** `PF.lookAlikes`, `npGroups`, `npLike`, `npDupRender` (`#npDup`), `npDupAsk` at Create. The Project Name alone never makes one. A name given outright (`#npName`: the team code, the tests) is not asked.
- **Undo:** each change of the list calls `pfDid` with `pfSnap()` taken before it (a delete: the copies' keys in Recently deleted); a new kind of change must too. Undo never writes to a record.
- **Menus:** `pfAllRows` (Expand all, Collapse all, Undo) is on right-clicks only; a row's ⋯ keeps its own rows.
- **The Globe's tools:** `#ggBar` has its place in `#topbar` (`index.html`), is filled at start (`BAR`, `init` in `globe.js`) and shown by `toolsShow` (from `layout`) whenever the Globe view shows. `S.pane.gcap` (the Capture view) is dropped as the app starts. A tool pressed while `appBusy()` says so and does nothing.
- **Tests:** `tests/regression/` `newproj-top-duplicate-esc`, `pane-rows-menus-undo-dates`, `globe-tools-in-topbar` (`.spec.cjs`; helpers in `_pane.cjs`), `tests/projfold-sort-lookalikes.test.cjs`.

## Edit project details, the As-Plan's old route, plain pane rows and the device's word (7.68)

README "What changed", beta 7.68 / 2.45.69 (the owner's five points, 23 Dec). Keep these:

- **Edit project details:** `#pfEdit` (`pfEditOpen`, `peRender`, `peSay`, `pfEditSave`). Only what was changed is written, on every task of the folder (`siteFields`, `siteName`, `plaId`, `serial`, `territory`); the folder's `key` follows; Undo through `s.D`. A task's name (its files) never changes here.
- **An As-Built's As-Plan reference** (`refAsp`: named "… (As-Plan)", no `of`, an As-built project): kept for the BOQ, hidden (`S.refHidden`) from the start, and drawn thin, grey and dotted when shown. Never in a cable's look. `refAspOnce` hid the ones made before, once (`S.refAspHid`).
- **The pane's tree** (`#ppRows.pf-tree`, `pfFolderRow(r, pane)`, `.pp-t` rows): the look of Layers. The row's buttons are pressable only while they are seen. A folder's tick counts the open task where it can be hidden (`pfWorkCan`).
- **The map lists nothing over it:** no legend of the ticked tasks (removed on the owner's word).
- **The device's word:** `window.GESAA_DEV` (`index.html`, before the app). In `app.js` a new text about the device in the user's hands uses `DEV` / `DEVC` / `DEVO`, not "phone"; static texts and the tutorial go through `say`. Write "phone" only for another phone, any phone or a phone number.
- **Tests:** `tests/regression/` `edit-project-details`, `asplan-route-not-a-second-cable`, `projects-pane-like-layers`, `device-words` (`.spec.cjs`).
