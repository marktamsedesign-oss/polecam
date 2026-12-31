---
paths:
  - "src/app/340-*.js"
  - "src/app/410-*.js"
  - "src/app/500-*.js"
  - "src/app/550-*.js"
---

# Shares, backups and the team mailbox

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
