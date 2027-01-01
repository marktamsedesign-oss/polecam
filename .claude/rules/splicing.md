---
paths:
  - "app/modules/splice/**"
  - "src/app/190-*.js"
  - "src/app/590-*.js"
  - "src/app/600-*.js"
  - "tests/regression/splice-*"
---

# Splicing details, and automatic closures

## The ODF as a closure, the whole splicing, marks on fibers (beta 8.2)

The owner (1 Jan 2027). One file each for Core, Access and the ODN; keep it so:

- **`app/modules/splice/page/odfview.js`** (`window.UIodf`): an ODF's **Cable Entry**, its ports in rows of twelve, the typed line with its keys (`orders`: every order of a line), and **`hold`: nothing moves on a tap**. Every panel calls `hold` after it is drawn; never scroll a panel to what was tapped.
- **Splices inside an ODF:** `A.term[id].ff` on Core and Access (`odfJoins` in `pipe.js`: such an ODF splices as a Dummy NAP does), `A.oj` on the ODN. A fiber put on a port leaves its splice. They count in the BOQ and are drawn in the ODF's box.
- **The whole splicing** (`Splice.whole`, `wholePDF`; the ODN's `GeOdnDraw.whole`; the page `whole.js`, `window.UIwhole`): one piece, no word that sends to another sheet, a line in place of each mark. It only reads. A new mark between sheets needs its line there (`wholeDet`).
- **The link highlighter on the whole splicing** (beta 8.4; the owner: "can you allow it also on the Whole Splicing?"): `whole.js` draws it and takes the taps, the same for all three types; what is lit and what a tap lights are asked of the page (`lit`, `tap`, `drop`, `closed` of `UIwhole.use`: `wholeLit`, `wholeTap` in `stage.js`, `WH` in `app/modules/odn/splpage.js`), by the rules of its sheets. There is one link: `ST.path` on Core and Access, `LQ` on the ODN. A line added between two parts of the whole drawing carries the tags (`tr`, `part`), and one that ends at a box has its way through it (`via`), or the light has a gap.
- **Marks on a fiber** (tagged broken, or its ODF port in reserve or broken): `J.marks` and `model.fnotes` from `fiberMarks` (`pipe.js`); the ODN's `marks` and `markLines` (`spl.js`, `A.fmark`). Shown in every closure the fiber passes; nothing moves by itself.
- **A broken fiber (beta 8.3), one rule and one card on every network type:** `fibmark.js` (`GeFibMark`: `A.fmark`, and `A.fnote` with what happened, the metres and from where, the remarks, the day) and `page/fibtag.js` (`UIfib`; each page gives its `host`: `splices.js` for Core and Access, `elpanel.js` for the ODN; the ODF's page `term.js` uses it on all three). The tag is the cable's: read it with `GeFibMark.state` or the marks, never by the closure it was put at; write it only through `tag`, `set`, `free`, `untag`. A fiber in use is `'inuse'`, not `'broken'`: `'broken'` takes it out of the work, and the app would choose other fibers by itself.
- **Letters** stand directly above their cable, with no line; an ODF's cables have them too.
- **Tests:** `whole-splicing-*`, `link-highlight-on-whole-splicing`, `odf-cable-entry-and-typed-orders`, `typed-orders-every-one-done`, `port-taps-never-move-the-screen`, `odf-ports-in-port-order`, `link-odf-splices-inside-on-every-output`, `link-fiber-broken-or-reserved-in-every-closure`, `fiber-tagged-broken-in-the-panels`, `fiber-tagged-broken-anywhere-with-what-happened`, `link-fiber-broken-what-happened-at-both-ends`.

## Ports, letters and the loss budget (beta 8.0)

The owner (31 Dec 2026). The same files serve Core, Access and the ODN; keep it so:

- **The test of a port** (`app/modules/splice/page/porttest.js`, `window.UIport`): a double-click or double-tap on any port of an ODF. The second tap is known by its place and the event's own time, never by when the page has drawn again, and takes back what the first one did. Pictures only (beta 8.1, the owner: "remove pdf, otdr only accepts picture"), one camera button beside each test's name; a PDF of beta 8.0 can still be opened (`splOpenDoc`).
- **The terminations of an ODF** (`term.js`) serve the ODN too since beta 8.1: what differs is asked of the page (`C.portSay`, `fibSay`, `selMore`, `note`, `offSay`, `oneByOne`; `app/modules/odn/odfterm.js`). Without `UItermCore` it is CORE's and ACCESS's as before.
- **All info: how it is worked out** (`odftest.js`): its lines add up to the budget shown; a new part of the budget gets its line.
- **The letters of a closure's cable ends on the drawings** (`app/modules/splice/page/letters.js`, `window.UIletters`) come from the letters of the panel (`tagOf`, `p.tag`), only while that closure is open. They are on the screen only, never in the DXF or PDF.
- **Tests:** `tests/regression/` `odf-port-double-click-otdr-and-power-meter`, `splice-letters-on-the-drawing` (`.spec.cjs`), `odn-odf-port-on-another-fiber.test.cjs`, `link-odn-odf-ports-by-hand-on-every-page.spec.cjs`.

## Splicing drawings that can be followed (7.71)

README "What changed", beta 7.71 / 2.45.72 (the owner, 23 Dec: "i cannot see where the wires is going"). Keep these:

- **Two marks say how a drawing is laid out:** `set.rows` (the detailed drawing: none, one long row; `true`, 7.70's rows; `2`, 7.71's `[E76]`) and `set.sldRows` (the single line: `2`, `[E78]`). A splicing not begun yet gets both; **Arrange** and Start again set the one of the drawing shown. `set.rows` `3` (7.74) is the compact detailed drawing: every row left to right, joined on its sheet, a letter only between sheets. Without them a drawing is, to the last line but its legend's, what the version that made it drew (`legendWas` keeps the room its old legend took; test 6 of `splice-cables-easy-to-follow` holds the marks of 7.70's own drawings): a change to the layout goes behind the mark, or gets a new one.
- **The kept rows** (`E.det['@fold']`, `v: 2`) are read by `keepR2` in `splice.js`: the same work draws the same drawing to the hundredth of a millimetre. A point added takes a free place or a row of its own (`add`), and moves nothing that is there; only where there is truly no room is it laid out again.
- **What must hold on both drawings, on every sheet:** no line through words, a box or another cable's words; no box or words cut by a sheet; every cable followed by eye from end to end (straight, one turn, or a lettered tag that stands exactly twice); the legend inside the frame, only what is drawn (`gridLegend`, `[E77]`).
- **Tests:** `tests/regression/` `splice-cables-easy-to-follow` (`.test.cjs`, on the made-up trunk of `tests/splice-trunk-fixture.cjs`, also `splice-loop-fixture.cjs`) and `splice-easy-to-follow-in-the-app` (`.spec.cjs`).

## Automatic closures (beta 7.59)

The owner (16 Dec): "the app should detect 2km and 4km limit and ask user to add the dummy nap and closures as this is needed", and "a button that will only appear if there are no dummy box or closures in between fibers limit of 2km and 4km respectively". Keep these when changing the route, the closures, the pole form, the Drawing, the splicing page or the exports:

- **One rule** places the boxes: `cloPlaces` in `app.js`, the one caller of `C.along.clo` (core.js), used by the Route check (`routeAdvice`), the ask (`cloNeed`) and the notes. Along each **new** cable (`R.fib.planned`, never an existing one) as the PMI counts it (`splRunLen`: spans with their allowance, and loops): no more than 2 km of light cable between dummy NAP boxes (`CABLES[k].drum` 2000), 4 km of any other cable between hybrid closures (4000). Never on a pole marked No closure (`boq.cloNo`), a concrete entrance post (`postOf`), a pole with both NAP slots taken (a dummy NAP), or off a pole (an underground cable: its handholes, manholes, service boxes). A RUN with no cable type: "RUN n: cable type not set: closure spacing not checked (set its cable in Route)".
- **Plan style › Automatic closures** (`S.plStyle.aclo.auto`, `#psClo`, under Automatic grounding): On to start with; a style saved before it reads On. Only in an As-Plan (`cloOn`: `svPurpose() === 'As-plan' && !isAcc()`).
- **The app never writes a box by itself: it asks** (`cloText`: "This plan needs 2 hybrid closures (no more than 4 km of 12C cable between closures) at … and 4 dummy NAP boxes (no more than 2 km of light cable between them) at …", Not now / Add them). The bar `#cloBar` after a route change in Route or the Drawing (`routeWrite` → `cloKick`), a record's closure, dummy NAP or No closure changed (`cloRel`), the switch turned On; never over a form, a question, a cable being drawn or the Splicing details (`cloAskNow` waits). A question (`cloGate`) before the Drawing, the Splicing details, the plan ZIP, One PDF, KMZ, CSV and BOQ: Not now goes on. Not now quiets that same need (`cloQuiet`) until the route changes or the app is opened again. It also offers to take off the app's untouched boxes no longer needed ("Remove them"); never the user's.
- **The button** (`cloBtnLabel`: "Add 2 closures · 4 dummy NAPs", singular for one) only while a box is needed: Route's bar (`#rtCloNeed`), the Drawing's line (`#drawCloNote`, `#drawCloNeed`), the Splicing details (`acloNow` in `app/modules/splice/page/panel.js` through `__spliceHost.cloNeed` / `cloAdd`). Hidden, not greyed, when nothing is needed, with the switch Off, on As-Built, PAT/FAT and existing cables. It opens the same ask.
- **Add them** (`cloApply`) writes real records: a closure on the pole (its size `cloAutoSize`, no ID), a dummy NAP in a free slot (`dummyNapIdFor`: its suggested ID, 12C, New), each marked as the app's with a fingerprint of the box as written (`CLO_MARK`: `boq.cloApp`, `napApp`, `nap2App`; `cloPrint`), all as one Undo step (Route's Undo, the Drawing's, the splicing page's) and a bar with Undo. A box changed in any way (ID, size, status, type, the pole moved, splicing work at it: `cloSplTouched`) no longer matches its fingerprint: it is the user's. Its form, the Drawing and the splicing page say "Added by the app (Plan style › Automatic closures)".
- **Undo of Add them, or the user deleting one of the app's boxes** (its form, the Drawing: `FIELD_OFF`, `cloFormMarks`), takes it off and ticks No closure on that pole: the next ask places from the pole before and names it. The places are worked out with the app's untouched boxes left out (`cloNeed`'s virtual pass), so the same route gives the same places.
- **An approved project:** "Add them (this ends the approval)"; nothing written, the approval kept, until then (`changedAfterApproval` once). **Off:** nothing asked, the Route check recommends as before; turning it Off takes nothing off by itself (it offers "Remove them"). **A shared project taken in** is never changed (asking writes nothing). **The app log:** counts only (`clo.ask`, `clo.write`, `clo.undo`): no pole ID, place or name.
- **The splicing page** straight splices at them (`app/modules/splice/pipe.js` `strRule`, which now returns early only for an existing cable: a new cable in one piece longer than its distance is said as "A long main uncut"; with the switch On, only where no box can go). The plan notes, the BOQ notes and the plan ZIP's README list the boxes the app added, what is still needed and not added, and what can't be met (`cloNotes`).
- **Tests:** `tests/regression/auto-closures-on-the-plan.test.cjs` and `.spec.cjs`.

## Work in progress

- Splicing details (single line diagram and detailed, Access OSP and Broadband): in the beta app as the Ask & Draw page (`app/modules/splice/splice.html`, opened from the Drawing). `app/modules/splice/README.md` holds what was learned from the owner's reference drawings and the plan.
- Splicing edits (7.57): an edit's key names its cable by the cable's own key and a piece of words by the point its fibers go toward, never by a place in a list (`Splice.partKey`, `Splice.partParse` in `app/modules/splice/splice.js`; the page reads keys through `UIcore.pkOf`). A new kind of part gets its key there. Work saved before 7.57 is read once (`Splice.editsNow`, `SplicePipe.keysNow`, the mark `set.ek`). Tests: `node --test tests/regression/splice-*`.
