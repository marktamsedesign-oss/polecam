# ODN (FTTH) planning: notes and plan

**Draft of 3 Dec 2026. Nothing here is built yet.** These notes hold what the owner asked for, what the owner's reference files show, what the app has today, and what is still open. They are the base for the app update.

The reference files (two KMZ, four DXF and one picture of the splicing scheme) are confidential and are **not** in this public repository. They are described here without site names, people, pole tags or coordinates. IDs such as `L912_N03` are examples.

Every line says where it comes from:

- **Owner**: the owner's own words (3 Dec 2026).
- **Seen**: read or measured in a reference file.
- **App**: found in the app's code on 3 Dec 2026 (main 2.45.31, beta 7.29).
- **Proposed**: Claude's reading or suggestion, not confirmed by the owner.

## 1. What is asked

- **Owner.** The app gets two working planning models: **ODN** and **Non-ODN** (the app as it is today). The Project form says which one a project is.
- **Owner.** CEF and attachment details are the same for both.
- **Owner.** ODN adds: the NAP boundary (the houses a NAP serves), the Subdivision / Barangay it serves, the NAP box, the LCP box, closures, splicing details, and an ODF that uses APC patch cords and couplers.
- **Owner.** The chain is ODF (APC), then LCP 1:4, then NAP 1:16 (default) or 1:8.
- **Owner.** The splicing details of an ODN project are different from those of a Non-ODN project. ODN gets a detailed splicing drawing and a single line diagram.
- **Owner.** ODN has two models, called **Version 1** and **Version 2** for now. Version 2 is the default. The user changes it on Plan style. The model sets how the LCP, the NAP and the splicing details are drawn.
- **Owner.** Plan style settings are sorted into ODN only, Non-ODN only and common, so users are not confused.
- **Owner.** The app should draw the main feeder and sub-feeders to the NAPs and place the LCPs itself (section 8).
- **Owner.** The ODN plan keeps the app's current sheet template. The reference DXFs' own sheets are not copied; only their model (the plan itself) is the reference.

## 2. Words

| Word | Meaning |
|---|---|
| OLT, POI | The head end of the ODN and its point of interconnection |
| ODF | The fiber panel at the homing; APC on ODN |
| Main feeder | The cable from the ODF to the closure where the legs start |
| Leg, sub-feeder | The same thing (**Owner**): a cable from that closure through the LCPs and NAPs |
| LCP, `L` | Local convergence point: the 1:4 splitter |
| NAP, `N` | Network access point: the 1:16 or 1:8 splitter the houses connect to |
| N01 … N04 | The four NAPs of one LCP |
| Line | One NAP port |
| Hybrid closure | The app's one kind of closure; an LCP can sit in one |

## 3. The owner's rules

### 3.1 Names and numbers

- **Owner.** `L` is the LCP and `N` is the NAP. IDs read `L912` and `L912_N03`.
- **Owner.** By default the ODF fiber the LCP is connected to sets the LCP number. A skipped ODF position skips the LCP number too.
- **Seen.** Both versions number LCPs in fives per leg and keep the gaps: leg 1 is `L901`–`L905`, leg 2 `L906`–`L910`, leg 3 `L911`–`L915`, and so on to leg 12 `L956`–`L960`. A leg that uses two positions has only `L906` and `L907`.
- **Seen.** ID spellings differ: `L961_N01` (Version 1), `L901N1` (Version 2 KMZ), `SITE_L912_N03` with the site name in front (Version 2 DXF).

### 3.2 Splitter and fibers: Version 2 (the default)

- **Owner.** The standard changes over time. Where the two versions disagree, Version 2 wins as the latest.
- **Seen, confirmed by Owner "for now".** A leg is a 12F cable. Its F2 to F6 feed up to five LCPs. F1 carries nothing from the ODF. F7 to F12 are spare.
- **Seen, Owner: Version 2 wins.** The 1:4's outputs 1, 2 and 3 go on to N02, N03 and N04. Output 4 feeds the N01's own splitter. (The older standard put N01 on blue, N02 orange, N03 green, N04 brown.)
- **Seen, confirmed by Owner "for now".** N02, N03 and N04 ride the leg's F1, F2 and F3.
- **Owner.** First LCP on a leg: the default is as Version 2 draws it (N04 in line on F3). The user may change it only through a setting. The other choice is the splicing picture's: N04 as a double NAP at N01, on a short 12F of its own.
- **Owner.** The LCP is either in a hybrid closure or in the N01.
- **Owner.** These fiber rules must stay changeable by the user or the owner.

### 3.3 Splitter and fibers: Version 1

- **Owner.** Version 1's splicing is the older scheme the app's splicing engine already has.
- **Seen.** A leg is a 6F drop cable from a 72C main (144C feeder ahead of it). F2 to F6 feed up to five LCPs; F1 is spare.
- **Seen.** In the N01 the line's fiber goes into a 1:4. Outputs 3 and 4 feed the NAP's own two 1:8s (a double NAP, 16 ports; a single NAP has one 1:8, 8 ports). Outputs 1 and 2 go on a branch (fibers 1 and 2) to the N02.

### 3.4 Counting

- **Owner.** The number of lines is the NAPs shown on the plan times their ports (50 NAPs at 1:16 is 800 lines). A line count in a file name can be wrong.

### 3.5 ODF

- **Owner.** ODF sizes are the same as Access. A 32-port ODF is a special case.
- **Owner: Version 2 wins.** The ODF side follows Version 2: fibers in twelves per leg (F1-12 for leg 1, F13-24 for leg 2 … F133-144 for leg 12), and the leg's F2 to F6 are its five LCPs. Example: feeder fiber 16 is leg 2's F4, which is `L908`.

### 3.6 Where things come from

- **Owner.** NAP boundary: from the reference KMZ or drawn in the app. No counting of houses against ports for now.
- **Owner.** Subdivision / Barangay: from the reference KMZ or drawn as needed.
- **Owner.** The reference KMZ is used (section 4.1).

## 4. What the references show

### 4.1 The two KMZ files

| | Version 1 | Version 2 |
|---|---|---|
| Folders | One per subdivision, each holding `NAP BOUNDARY`, `NAP`, `LCP`, `CABLE` | `NEW LEG` holding `LEG1 *18`, `LEG2 *7` … (the number is that leg's NAPs), each with its NAP pins and its `12C` lines |
| NAP | Pin, `L961_N01` | Pin, `L901N1` |
| LCP | Own pin, within 2 m of its N01 | No pin; read from the NAP's name |
| NAP boundary | A polygon per NAP | None |
| Area | The subdivision is the folder; no outline | `CLUSTER ID` polygons with data fields: cluster ID, cluster name, barangay, town, a disposition text. **No line count** in the sample (**Owner:** it will be added to the polygon's name, `cluster1 - 40L`) |
| Site | Site pin, POI, existing feeder, closures | `OLT` pin, `POI`, a `72C` line |
| Cables | `MAIN FEEDER 1`, `S1`, `S1B1`, `S2` … (sub-feeder, branch) | `12C` lines per leg |
| Other | | Survey paths, named by their length |

### 4.2 The plan model, Version 1 (measured; drawing units are metres)

| Item | How it is drawn |
|---|---|
| NAP | Triangle block with `N` and `16` (or `8`), green outline, about 8.5 × 3.8 on the plan, turned along the cable. Layer for double NAPs, another for single |
| LCP | Rounded box with `L` and `4` (or `8`), green outline with red letters, about 11 × 4.8. Shown beside its N01 |
| IDs | NAP ID `L962_N01` in the plan's text colour; LCP ID `L962` in red, both 2.5 high, next to the symbols |
| Closure | Red filled circle with `SP`, about 5.5 across; a note `CLOSURE 72F` / `CLOSURE 144F` |
| NAP boundary | Orange line, 1.0 wide, long-dash linetype. Mostly open polylines (83 of 94), so it is drawn as lines between NAP areas, not one closed shape per NAP |
| Subdivision | Outline 0.46 wide in a fence linetype, one colour per subdivision. Its name 15 high in that colour, and a note under it: `NOTE: MAIN FEEDER 1`, `SLCP = 7`, `DLCP = 0`, `SNAP = 0`, `DNAP = 13` |
| Main feeder | Green dashed, 0.3 wide, named along the line (`Main Feeder 1`) |
| Sub-feeder | Cyan dashed, 0.3 wide (6-core aerial), named along the line (`Sub-Feeder 1`, `Sub-Feeder 4 Branch 1`), text 2.0 to 2.5 |
| Underground | Blue, 0.6 wide; handholes and manholes numbered |
| Poles | Symbol by owner kind (electric, telco), label with type and tag, 2.5 high |
| Spans | Length beside each span (`40m`), 2.0 to 2.5 high |
| Houses | Lot outlines; a magenta `#` or house number in each lot, 2.5 high |
| Loops | Loop symbol with `loop 15m` or `loop 50m` |
| Grid | Grey cell frames named `A-01`, `B-01` …, labels 50 high |
| Counts box | Single LCPs, double LCPs, single NAPs, double NAPs, lines, proposed poles, lengths of 144 / 72 / 6 FOC, arms, guying, grounding |

### 4.3 The plan model, Version 2 (measured; about 1 unit per metre, blocks at 0.8)

| Item | How it is drawn |
|---|---|
| NAP | D-shaped block, about 7.5 × 7.7 on the plan, with two attribute lines: the ID (`SITE_L912_N03`) and a second line (`NAP AUGMENT` on an augment plan). New in red, existing in blue. Turned along the cable |
| LCP | No symbol on the plan (the legend has one). The LCP is read from the N01 |
| NAP boundary | Blue, its own linetype, **closed** polylines, one per NAP |
| Cable | Red (new) or blue (existing) aerial linetype. A leader label `PROP. 12FOC` |
| Poles | Block with four attribute lines: owner, tag, type, lat / long. New poles filled red. A numbered circle per pole |
| Spans | Length beside each span (`42.3m`), 1.6 high |
| Houses | Lot / building outlines in grey with a use label (`RES`) and house numbers, 1.0 high |
| Streets | Name along the road, 1.5 to 2.0 high |
| Sheets on the model | Numbered frames (1 to 39) and cut marks `SEE SHEET NO.` between them |

The Version 2 DXF's sheet list (for the kinds of sheet only): cover, table of contents, vicinity map, key map, 39 map sheets, 3 legend sheets, 2 single line diagram sheets, 2 splicing details sheets, 1 NAP details / fiber termination sheet.

### 4.4 Single line diagram

**Version 1 (Seen).** ODF with its fiber groups in sixes (`F1-F6`, `F7-F12` …), then a splice point where the main's fibers meet the 6F drops (`F2-F6 (72C FOC)` onto `F2-F6 (6F DROP CABLE)`). One row per main / leg (`MAIN 1`, `LEG 01`). Between boxes, the cable's remaining lines: `[6FOC L901-L905 / F2-F6]`, then `[6FOC L902-L905 / F3-F6]`. Each N01 box: LCP ID, its fiber on both cables (`F2-6C`, `F2-72C`), the `L4` symbol, `L901_N01`, `16 ports` or `8 ports`, `(n) pole tag`, pole type. The N02 box hangs off it on `F1-F2`. Branches are named (`BRANCH 1 - MAIN 1`).

**Version 2 (Seen; Owner: this is the reference).** `OLT NAME` and the list of this plan's LCPs on top. OLT circle, POI box, then twelve rows `LEG 1_12F / L901-L905` … `LEG 12_12F / L956-L960`. Lettered match marks (A, B, C, D) carry a leg to its chain. The chain is one NAP symbol per NAP (a small D with a fan), its ID beside it, and on each link the fiber it arrives on (`F4` into `L908_N01`, `F1` to N02, `F2` to N03, `F3` to N04, `F5` on to `L909_N01`). Existing in blue, new in red.

### 4.5 Detailed splicing

**Version 1 (Seen).** One drawing on a grid of cells, grouped by main feeder. The 6F sub-feeder runs through every NAP box with fibers 1 to 6 numbered on both sides. The line's fiber is highlighted and goes into the `1:4` box; outputs 3 and 4 run in red to the two `1:8` boxes inside `DNAP`; outputs 1 and 2 leave on a branch to the N02. Unused ends are capped. Over each box `L901_N01 (16P)` or `(8P)`; under it the ID, `Fiber: 2`, `ODF:` and the pole tag. Cables are named (`MAIN FEEDER 1 SUBFEEDER 1`, `SUBFEEDER 1 BRANCH 1`). Working fibers red.

**Version 2 (Seen, with the owner's splicing picture).** ODF panel box at the left with a row per twelve fibers (`F1-12` … `F133-144`), a red dot per row. A closure box (`72F DOME TYPE CLOSURE`) with a dot per row. To its right, per row, `F2-F6 / L901-L905 [ EXISTING LEG 1 ]`. The fibers of this work are written in red at the closure (feeder `F17, F18` onto leg `F5, F6`). Then each leg's chain: every NAP a D-shaped box with its 16-way fan; the N01 also holds the 1:4 (a small box, outputs F1 to F4 in the fiber colours). On each link the cable (`EXISTING 1-RUN 12F`, `PROPOSED 1-RUN 12F`) and the fiber (`F1`, `F2`, `F3`). Where a leg's feed reaches its LCP: `F5, L909`. A feed that passes a NAP is a dot with its fiber (`F6`). Splices are red dots. Existing in blue, new in red.

### 4.6 What did not match

| What | Ruling |
|---|---|
| Which 1:4 output feeds the N01 | Owner: Version 2 wins (output 4) |
| One ODF port per LCP (the picture, 32 ports) or twelve fibers per leg (Version 2 DXF) | Owner: Version 2 |
| First LCP's N04: double NAP (the picture) or in line (Version 2 DXF) | Owner: default as Version 2, a setting changes it |
| A file named "768L" holds 50 NAPs | Owner: count the NAPs; it is 800 lines |
| Version 1 KMZ: boundaries are named `L001`–`L013`, the NAPs `L961`–`L973`; one boundary and one cable are untitled | Open |
| Version 2 DXF labels the panel `ODF 48` yet lists 144 fibers through a `72F` closure | Open |
| Version 2: with N04 in line on F3, the next LCP's feed is on F3 in the same stretch of cable | Open (section 9) |

## 5. What the app has today (App)

- **Project form** (`#newProj` in `index.html`): task category, purpose, project name, vendor, location / site, KMZ reference, dates, notes. No Access / ODN choice.
- **Boxes on a pole** (`POLE_NAP_TYPES` in `app.js`): `NAP 1x8`, `NAP 1x16`, `Dummy NAP`, `NAP changed to 1:16`, `Double NAP`, `LCP 1x4`, `Double LCP 2x1:8`. Also the hybrid closure, the ODF (with an APC / UPC choice), risers and loops. A NAP can already be added in a pole's details.
- **DXF template** (`dxftpl.js`): it already knows Version 1's blocks (`1_16NAP`, `proposed Double NAP`, `proposed NAP`, `existing NAP`, an augment NAP). It has none of Version 2's.
- **No network logic yet:** no `L…_N…` IDs, no LCP-to-NAP grouping, no legs, no NAP boundary, no subdivision.
- **Splicing** (`vendor/splice`): the engine has an Access OSP mode and a Broadband mode; its notes describe the Broadband mode as built from drawings like Version 1's two. The page inside the app (Ask & Draw) is Access OSP only so far.
- **Cables:** in Route the user links poles into spans. *Link in capture order* links them in the order they were surveyed; tapping two poles adds or removes a span (branches, corners). A span carries its straight pin-to-pin length. The export follows the roads.
- **Plan style:** saved on the phone for all projects, except pole numbers, which are kept in each project.
- **Houses on the plan:** a Plan style switch, described as "For an FTTH plan".
- Not traced in the code yet: how the KMZ reference is read and kept, and how spans and cables are stored.

## 6. How the ODN plan would be drawn (Proposed)

| Item | Version 2 (default) | Version 1 | In the app today |
|---|---|---|---|
| NAP on the plan | D-shaped block, ID in the block | `N 16` / `N 8` triangle, ID beside it | Version 1's blocks exist; Version 2's block is new |
| LCP on the plan | Not drawn; the N01 carries it (or its hybrid closure) | `L 4` box beside its N01, ID in red | `LCP 1x4` is a box on the pole |
| NAP boundary | Closed outline per NAP | Lines between NAP areas | New |
| Area | Cluster polygon | Subdivision outline, name and counts note | New |
| Cable names | `LEG n`, `1-RUN 12F` | `Main Feeder n`, `Sub-Feeder n`, `Branch n` | Cable names exist; the ODN wording is new |
| Counts | Lines = NAPs × ports | Counts box (LCPs, NAPs, lines, cable lengths) | BOQ table exists; ODN rows are new |
| Single line diagram | Section 4.4, Version 2 | Section 4.4, Version 1 | Version 1's is in the engine, not in the app's page |
| Detailed splicing | Section 4.5, Version 2 | Section 4.5, Version 1 | Same |
| KMZ out | Folders per leg | Folders per subdivision | New |
| Sheets | The app's current template for both (**Owner**) | | |

## 7. Plan style groups

**Common (shown on both)**

Pole numbers · Pole details and span lengths · Cable labels (FOC) · Photos · Landmarks · Location map · Map sheets · Hard to acquire RTA · Box names · Clamp types · Cables · Crowded places · Tower site and ODF · Plan file (company template, logo, roads, kind of drawing, map zone).

- **Owner.** "What the name says" (cable names): the same as Non-ODN.
- **Owner.** "Count the loops in the cable lengths (PMI)": yes for both.
- **Owner.** "20 m loops at boxes": counted on both, but hidden on the plan by default on ODN.

**ODN only (shown only on an ODN project)**

- Houses on the plan (exists today).
- **Proposed, new:** ODN model (Version 2 / Version 1); NAP size (1:16 / 1:8); NAP boundary (show, colour, line); Subdivision / Barangay (outline, name, counts note); LCP and NAP names (with or without the site name in front); fiber rules (first LCP's N04, outputs, fibers per leg); auto design (LCP count, the 500 m limit and its extra 100 m).

**Non-ODN only (shown only when the project is not ODN)**

- None found so far.

**Proposed.** The ODN model, the fiber rules and the auto design numbers are kept in each project (as pole numbers are), so one project's splicing does not change when another project is opened. One Version 1 / Version 2 choice sets the LCP block, the NAP block and the splicing together. "Find a setting" searches only what is shown.

## 8. Auto design

### 8.1 The owner's rules

- **Owner.** If possible, the app draws the main feeder and the sub-feeders to the NAPs.
- **Owner.** The user may set how many LCPs to draw. If not set, the app groups the NAPs and decides how many LCPs are needed.
- **Owner.** NAP to NAP distance within one LCP must not pass 500 m. The user can adjust it. It is measured along the cable route, and an extra 100 m is allowed.
- **Proposed.** Read as: 500 m is the limit and up to 100 m more is accepted, so 600 m along the cable at most. Both numbers are settings.
- **Owner.** The LCP is always placed before the NAPs it serves, seen from the OLT or ODF homing.
- **Owner, scenario 1.** In the survey the user plots the poles and adds a NAP (1:16 by default) in a pole's details. The app uses those NAPs to draw the cables and to decide where the LCPs go.
- **Owner, scenario 2.** The user plots the poles and places no NAP. The KMZ reference may have a cluster polygon that says how many lines are targeted (example: cluster 1 = 20 lines, which is 2 NAPs, 32 lines by design). The app decides where the NAPs go and where the LCP goes to serve them.
- **Owner.** The target will be added to the cluster soon, in the polygon's name. Example: `cluster1 - 40L`.

### 8.2 How it could work (Proposed)

1. **The tree.** From the homing, follow the spans linked in Route to every NAP. The stretch shared by all is the main feeder; each branch is a sub-feeder (a leg).
2. **NAPs needed (scenario 2).** NAPs = target lines ÷ NAP size, rounded up (20 ÷ 16 gives 2; 40 ÷ 16 gives 3, which is 48 lines). They go on poles inside the cluster polygon, spread along the cable.
3. **Grouping.** Walk each leg outward from the homing. A group takes up to 4 NAPs. A new group starts when 4 are taken or when the next NAP is farther along the cable than the limit (500 m, plus the 100 m allowed) from the one before.
4. **LCP count.** If the user set a number, use it and say so when it cannot hold (more than 4 NAPs per LCP, or a NAP past the limit).
5. **LCP place.** In the group's first NAP from the homing (its N01), or in a hybrid closure before it.
6. **Legs.** Up to 5 LCPs per leg. More on one branch means a second cable on that path.
7. **Numbers.** LCP numbers from the ODF fiber (section 3.5). N numbers in order outward from the LCP.
8. **A proposal, not a lock.** The user can move a NAP, change a group or set an LCP by hand, and the app keeps what was changed by hand.

## 9. Open points

1. A NAP stands on a pole that is not linked into the route (no span reaches it). Does the app link the poles in capture order itself, or name the poles that are not linked and wait for the user?
2. Version 2 default: the first LCP's N04 and the next LCP's feed are both on F3 between N01 and N04. A picture of this was sent to the owner on 3 Dec 2026; the answer is awaited. Until then the app would say so when two lights want one fiber.
3. ID spelling to print: `L912_N03`, or with the site name in front?
4. Version 1 KMZ: should boundaries named `L001_N01` be matched to NAPs named `L961_N01` by position?
5. Which settings, if any, are Non-ODN only?

Settled on 3 Dec 2026: the 500 m limit is along the cable route with an extra 100 m allowed; the target lines of a cluster are read from the polygon's name (`cluster1 - 40L`).

## 10. Order of work (Proposed, to agree)

1. The Project form's ODN / Non-ODN choice and the project data: IDs, NAPs, LCPs, legs, boundaries and areas from the KMZ reference or drawn.
2. The ODN plan in Version 2: NAP block, boundaries, areas, cable names, counts; the Plan style groups.
3. ODN splicing in Version 2: single line diagram and detailed splicing.
4. Version 1: its blocks on the plan and the engine's existing drawings, connected to the ODN project.
5. Auto design: scenario 1, then scenario 2.
6. KMZ out in both arrangements.

Each step goes through the steps in `CLAUDE.md`: prepared outside the repository, reviewed, then beta, then main.
