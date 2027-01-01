---
paths:
  - "app/modules/cef/**"
  - "src/app/580-*.js"
  - "tests/regression/cef-*"
---

# The CEF plan

## CEF plan edits (7.57)

- **A saved edit of the CEF plan** (`S.lab`, `S.labF`, `S.site.stx`) is keyed by ids (an item's, a point's: `ptIds`, a gate's, a run point's: `r.pi`, a porthole's), never by a place in a list. A new kind of name gets an id key and a migration in `labMigrate` / `stxMigrate`.
- **Every change Edit text or the Sheets can make reaches the DXF and the PDF on the CEF template.** A new field in `GeTxt.KEYS`, `TXTF` or `stxEdit`'s `only` needs its check in `tests/regression/cef-every-text-edit-on-template.test.cjs` (it fails until then).
- A new plan is kept only once something is on it (`cefDrawn`); a project keeps up to 500 CEF plans (`CEF_PLANS_MAX`) and says so when full.
- **Tests:** `node --test tests/cef-drawing.test.cjs tests/cef-template.test.cjs tests/regression/cef-*.cjs` (the specs one file at a time); the letters in every PDF: `tests/regression/characters-print-in-every-pdf.test.cjs`.

## The fix list of 17 Dec (beta 7.61)

The owner's fix list, groups A, C, D, E, F, G, H (README "What changed", beta 7.61 / 2.45.62). Keep these:

- **The CEF part of a project can be taken alone, whole, never merged (G).** A shared file with CEF plans, its project on this phone, is also offered **Take its CEF plans only** (`openAsk(..., { cef: true })`, `restoreMeta` mode `'cef'`, `cefOnly`): `meta.cef` becomes the file's exactly and nothing else of the file is taken. No CEF plan of this phone is kept beside the file's, and no plan is put together part by part: never add that. Not offered for a backup, an acceptance project, the team mailbox or Recently deleted. `meta.cefSwap` (the sites to check) is phone-only.
- **The CEF plan is the one source for its site's ODF (D):** the ODF record's size, FDU ID and New / Existing come from the CEF plan (`cefOdfSync`, when the plan or the splicing opens and before an export); the record's form shows them read only. These copies (D, E and the BOQ's take-over) run where `cefCopyOn` says: an As-Plan, or an As-Built that has CEF plans; never an acceptance project or a CEF-Plan task (beta 7.62, L2). On an As-Built, an ODF record that came from the As-Plan and was changed on site since (`asbOnSite`, against `meta.fromPlan.odf`) is left as found: its form says so and Export says it differs (the owner, 18 Dec).
- **CEF edits after an on-site approval stay allowed (group B, the owner):** no automatic copy from a CEF plan calls `changedAfterApproval`: `cefOdfSync` (the CEF editor, the splicing page opened or its data built, an export, Take its CEF plans only) and the CEF save pass `{ byCef: true }` to `splCefCopy`; `cefRiserSync` never cancels (beta 7.62, L1). Edits made by hand still cancel it: the ODF record's own form, and an ODF size or FDU ID set on the splicing page (`splCefSetOdf`, `spliceSetOdf`).
- **The CEF plan's riser closure goes on its pole record (E)** (`cefClo`; the survey pole within 10 m of the riser); the splicing page's Undo takes it off and it stays off (`meta.cefCloOff`). The BOQ counts it once, and the CEF's UG cable once in place of the aerial spans it replaces. Its ID is kept in the CEF plan: a drawn closure's as its name in the sketch, and the closure the CEF adds on its own (no closure drawn on the riser pole) in `sk.cloIds` by the riser pole's id (`cefClo.rp`; beta 7.62, L4), printed on the CEF sheet in place of PROPOSED CLOSURE; the splicing page keeps no copy of it.
- **An As-Built can start from an As-Plan on this phone (H):** `asbBuild` / `asbPut` copy the records (new ids, `fromPlan`), the route and cables, the CEF plans (photos under new ids) and the splicing (not locked); `meta.fromPlan` keeps the As-Plan's answers and travels; the splicing page's `asbDiff` says what changed and what is not matched. The As-Plan is never written. A new project field that names record ids and should come with it goes in `ASB_KEYS` (its ids are swapped by `asbSwap`). Its reference is the As-Plan, made as the As-Plan's own KMZ export gives it (`asbRefGeo` / `asbRefPut`, beta 7.62, L6): it is stored as any reference (packs and `S.refs`), so it travels and a KMZ loaded by hand replaces it; failing, the As-Built is still made and the message says so.
- **Tests:** `tests/regression/` `cef-odf-size-and-fdu-drift`, `cef-and-splicing-failures-said`, `cable-id-on-plan-kmz-boq`, `cef-site-pin-moved-riser-follows`, `cef-riser-closure-on-pole-record`, `share-take-cef-plans-only`, `asbuilt-starts-from-asplan` (`.spec.cjs`, one file at a time when a run is loaded).

## The gap list of 18 Dec (beta 7.63)

The owner's gap list G3-1 to G3-3 (README "What changed", beta 7.63 / 2.45.64). Keep these:

- **The CEF plan's riser closure keeps the CEF plan's size (G3-1):** on its pole record it is marked `boq.cloCef` (never `boq.cloAuto`). The route's auto-size (`cloSync`, `cloPre`) never changes it; `cefRiserSync` keeps its size and New / Existing as the CEF plan has them (`spliceData`'s `d.cef[].want`), with no approval cancelled, and runs when the CEF plan is saved, the splicing opens and the BOQ is made. A size or New / Existing chosen by hand deletes `cloCef` (every place that deletes `cloAuto` for a hand choice deletes `cloCef` too), and every place that takes a closure off deletes it. A record 7.61 / 7.62 marked (`cefClo` with `cloAuto`) is read as `cloCef` (`cloCefMigrate`).
- **A site with a CEF plan counts the CEF plan's riser loop (G3-2, the owner chose B):** where a site's CEF plan takes over its cable (`cefTakes`: `ent`, the site and the ODF records beside it), the BOQ, the quantities and the GEO sheets leave out the route's loop at that entrance and count the CEF plan's riser loop once on its aerial cable (`cefTakes().loops`, from the CEF engine's `sum.loop`; `CEF_AE_LOOP`, the BOQ table's *CEF riser* row). Only the loop, never the CEF plan's aerial run. A site without a CEF plan keeps its route loop; `CEF_UG` never has a loop.
- **The Projects screen lists the site CEF plans wherever they are shown (G3-3):** `cefHooks.projects` uses `cefOnFor` (an As-Plan, or an As-Built that has CEF plans), as the site's record (`cefHooks.pinRow`) does; never an acceptance project.
- **Tests:** `tests/regression/` `cef-riser-closure-keeps-cef-size`, `cef-site-counts-cef-riser-loop`, `asbuilt-projects-lists-cef-plans` (`.spec.cjs`); `cef-entrance-loop-counted-once` changed on purpose in 7.63.
