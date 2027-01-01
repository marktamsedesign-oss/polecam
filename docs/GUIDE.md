# G-eSAA: how to use it and set it up

For users, admins and the owner. Moved here from `README.md`, word for word. What changed in each release: [changelog](changelog/).

**G-eSAA — Geo electronic Survey, Audit & Acceptance** (formerly *PoleCam Survey*): one field app that turns the paper and spreadsheet work of OSP **survey, audit and acceptance** into digital records — geotagged photos, pins checked against GPS, and the reports and drawings made from them.

Since v2.13 the name and icon are G-eSAA. Internal names stay *polecam* (phone storage, links, data files, the Android app ID), so phones and the APK update in place and keep every project.

Four task categories per project: **Survey** (As-plan or As-built), **PAT**, **Defect cleanup** and **FAT** (acceptance **List of Deficiencies** on the office form — see "Acceptance mode"). The category shows on the project button at the top right. One shareable **KMZ** carries the PAT to the contractor's cleanup and on to the FAT (v2.5).

**v2.0** — the Deficiency List exports are the office form (PDF and Excel) with photo annexes; deficiencies go through *found → rectified → verified*; the admin sets the company policies (admin company, form wording, checklist, field standards) inside the signed company list; the settings are split into what users set and what only the admin sets; every export has detailed options (photo size, stamps, KMZ icons, PDF annexes). See "What changed in v2.0".

One phone app that replaces GPS Camera + the Windows geolocator step:

1. **Capture** – take the pole photo inside the app; GPS is recorded at the shutter (green shutter = GPS ready: a photo is kept only with a GPS update from the last 5 seconds).
2. **Scan the ID** – right after the photo, point the camera at the painted ID (pole, ODF or any other): the box finds the ID by itself, follows it like a face-detection box and reads it (v2.6). Pinch or tap 2× / 4× to zoom in on a high or far ID; tap the ID on screen if the box picks something else.
3. **Correct the pin** – drag the map under the slim pin until it sits on the pole; switch street / satellite / offline map while you do it.
4. **Pole ID + type** – Concrete (CC), Wood (WP), Steel (SP): IDs CC-0001, WP-0001, SP-0001; Globe (GT) and Bayantel (BT) poles keep the number painted on them (GT-88123); other owners (PLDT-, …) are added by the admin for everyone or with “+ Other prefix…” at the end of the Type dropdown on one phone. ODFs FDU_100. The next ID is suggested; duplicates are flagged.
5. **Export** –
   - **KMZ** for Google Earth: pins named by Pole ID, photo as the pin icon, photo in the balloon.
   - **DXF** for AutoCAD (v2.14): each pole a **circle** at **UTM Zone 51N (WGS84) meters** on its type layer (`POLE_CONCRETE`, `POLE_WOOD`, …; `_PROPOSED` / `_NEW`), its Pole ID beside it on `POLE_LABEL`, pole details on `POLE_DETAILS` and **its photo beside it** on `POINT_PHOTO`; the **linked route** on `CABLE_ROUTE` with the **FOC length** of each span (span + allowance, default 10 %) on `FOC_LENGTH`; optional OpenStreetMap road centerlines (`OSM_ROAD_MAJOR` / `MINOR` / `PATH`, road names on `ROAD_NAME`). With photos it is a ZIP: the DXF (AutoCAD 2000 format) and the JPEGs, kept in one folder. Without photos it is a plain DXF R12.
   - **CSV**: pole ID, type, lat/long, UTM E/N, GPS accuracy, pin-adjusted flag, time, surveyed by.
   - **Geotagged photos (ZIP)**: JPEGs named by Pole ID, stamped with ID/type/coordinates/address/time, GPS written into EXIF. The **Address** stamp field is the pole's road, barangay and city from the road pack on the phone (else its coordinates); it is on for new users and for those who had every field on; whoever turned some off keeps their choice (one tap in Settings → Exports and files, or on the card).
   - **Photos on the plan** (Drawing style › Photos on the plan › **Stamp on the photos**: *Lat-long + address*, the default, *Lat-long* or *Off*): each photo of the plan (the DXF's pictures, so the plan PDF, the One PDF and the photos in the plan's ZIP too) gets a dark band at its foot with its lat, long (6 decimals) and, under it, its road, barangay and city from the road pack (two lines at most, shortened with … past that). The text is sized to the photo as printed: about 1.3 mm high at the Normal size (16 mm on the A3 sheet), larger with Large or Extra large.
   - **Backup / Restore** of a whole project.
   - **Poles on no cable** (a survey with cables): Export first names the poles on no RUN (a pole whose only spans are on no RUN counts, as in Route check; sites, towers, ODC, ODF and handholes do not) and offers three icons. **Fix**: the map goes to each pole in Route, ringed, with the nearest cable lit: drag its ○ onto the pole (a bar at the top: *1 of 3 · CC-0012*, ◀ ▶, Hide, Done); a pole put on a cable brings the next one, and at the end Export opens again. **Hide**: the pole is left out of the KMZ, the DXF (simple and plan), the plan PDF and One PDF, Table · CSV, Route and spans · Excel, the BOQ, the photo report, the geotagged photos, the completion report and Photos for AI training, and the Drawing shows the plan without it (its numbers, counts and What to export as the plan's; a chip on the Drawing, *2 hidden (not exported)*, opens the one or lists them); its pin is faded, the Records list says *not exported* (search *not exported* to list them), and **Show in exports** in its record brings it back (Backup and Share keep it). **Leave**: exported as it is; Export asks again only when another pole is on no cable. Not asked in PAT, cleanup or FAT, in a CEF-Plan project, or with no cable at all.

Photos cannot be imported (v1.7): every photo is taken live, so its location can be checked.

Works with no signal: the app and your points stay on the phone, and an **offline map pack** (from Google Drive or a file) shows streets with no internet.

---
## Install (free, no Play Store)

The app has to be served over HTTPS once so the phone can install it. GitHub Pages is free.

1. Create a GitHub repository (e.g. `polecam`) and upload **everything in this folder** (keep the `vendor/` and `icons/` folders).
2. Repository **Settings → Pages → Build and deployment → Source = GitHub Actions**, and add `.github/workflows/deploy-site.yml` (it publishes the app only, about 8 MB; map packs are not stored on GitHub Pages since v1.8).
   After the *Deploy website* run finishes it is live at `https://<your-username>.github.io/polecam/`.
3. On the Android phone open that link in **Chrome** → ⋮ menu → **Install app** (or *Add to Home screen*).
   It installs with its own icon and opens full-screen like a normal app.
4. First run: allow **Camera** and **Location** (choose *precise* location).

### Optional: a real .apk file
Go to **pwabuilder.com**, paste your GitHub Pages link → *Package for stores* → **Android** → download → install the APK on the phone (allow "Install unknown apps").
The APK opens the same hosted app, so keep the GitHub Pages site online.

---

## First use: your details and the company list

- On first use the app asks for **full name, mobile number, email and company**. They stay on the phone and are recorded on every photo, pole and deficiency (“Mark Tamse · Globe Telecom”) and printed on the reports. Change them in Settings → Account.
- **Company names come from the company list**, made once by the admin (first use → *Setting up PoleCam for a new organisation?*). One company on it is the **admin company** (e.g. Globe Telecom), protected by an **admin PIN** (v2.1):
  - Staff of the admin company choose it in their profile and enter the admin PIN once. From then on they are **admins and inspectors** on that phone: Settings → Company list → *Manage (admin)* (PIN asked again) edits companies, policies, the form wording and the checklist; in acceptance projects they add deficiencies and verify or reject rectifications.
  - Everyone else (contractors) chooses their own company and is a **user**: they see the list and its policies, take updates, and in acceptance projects they add rectified photos and mark items rectified.
  - Nobody can pick the admin company without the PIN, so keep it inside the admin company and change it (Manage → *Change the admin PIN*) when someone leaves; phones that take the new version then need the new PIN.
- **Joining (v2.9, v2.15):** Settings → Company list → *Share list* → **Send the join link** (Viber, Messenger, email), or let the user scan the QR code with the phone's own camera or in G-eSAA (*Join your team → Scan QR code*). Opening the link opens G-eSAA in the browser and joins the list; then the user chooses their company. In the APK: *Paste link* or *Scan QR code* on the first screen; a QR code received as a picture is read with *From a picture* in the scanner. **Since v2.15 lists are joined by link or QR code only** (no list files). Where the list is kept in the online sheet (Admin key entered), the QR code is a **short code** (about 50×50 dots instead of 140×140) that names the sheet and the list's key; the new phone downloads the list once (needs internet) and takes it only when it is that list, signed with that key. *Show the full code* gives the long QR code that joins without internet.
- **Updates (v2.9):** when the online sheet is connected and the sheet's **Admin key** is entered on the admin phone, every saved list version is also kept in the sheet, and each phone takes it by itself when it reads the sheet (on opening the app, at most every 10 minutes, or *Sync online sheet*). Without the sheet, updates go by join link or QR code.
- **How it stays trustworthy:** the list is signed with a key that travels inside it, encrypted with the admin PIN. A phone accepts a new version of its list only when it was made with that PIN (or, for lists from v1.x, by one of the admins named in it), and rejects a list edited by hand. Each list has a code (e.g. MV3H-EQCB) shown when joining; a different list needs *Switch list* and a warning.
- See **Who is admin, and one list for the whole organisation (v2.9)** below for admin users and tying the app to your list.
- Lists made with v1.7–v2.0 (per-person admin keys) keep working. Their admin opens *Manage (admin)* once, sets the admin PIN and saves; after that the admin-company model applies and the old “ask to become an admin” step is gone.

## Who is admin, and one list for the whole organisation (v2.9)

| Who | What they do |
|---|---|
| **Admin** (you) | Admin company (e.g. GLOBE) + admin PIN, and on the *Admin users* list. Makes and changes the list, sends the join link. |
| **Other admins / inspectors** | Only people you add: Manage → **Admin users** (one email per line), then they choose GLOBE in their profile and enter the PIN. |
| **Everyone else** | Joins with a **company invite** (QR code or link; v2.24: the company key itself is never shown) or with your join link. Records the PAT defects, the fixes and the FAT checks of their own projects (v2.10, see below). Cannot open Manage, cannot choose GLOBE. |

- **Admin users:** blank = anyone of the admin company with the PIN (as before). When you list emails, only those people can choose the admin company or open Manage, even with the PIN. Removing someone takes their admin rights away when their phone next reads the list. The admin who saves always stays on it. Change the PIN too when someone leaves (Manage → *Change the admin PIN*).
- **One list only (org.json):** Manage → **Tie the app to this list** → *Download org.json*, then upload `org.json` to the main folder of the GitHub repository (next to `index.html`). The website and the next APK build then carry it: new users only see *Join*, nobody can create another list in the app, and a join link or QR code of any other list is refused. To undo it, delete `org.json` from the repository. If you change the admin PIN twice, download org.json again and replace it (the admin screen reminds you).
- Without org.json, a new user could still make a list of their own on their own phone. It never changes your list, your sheet or other phones (they only take versions signed with your PIN), but it confuses people, so tie the app once your list is ready.
- **A phone that already has another list** (for example one made while testing): open your join link on it and tap *Switch*.

## Signing in with a company key (v2.10)

New users only open a **company invite** (QR code or link) and enter **name, mobile and email**. The invite carries the company key, which tells the online sheet which company they belong to; they never choose a company and never see the list of companies. **Since v2.24 the key is never shown in the app and cannot be typed**: it travels only inside invites, masked so it cannot be read off the link.

1. **Admin, once:** in the Apps Script editor run **makeCompanyKeys**. Each company gets a key such as `7KQ4-MX2P-9TRW` in the CompanyKeys tab (the admin company gets *Sees all tasks: Yes*).
2. **Admin:** Settings → Admin settings → **Invite a company's users** → paste that company's key from the CompanyKeys tab (the field hides it) → **Make the invite**. The sheet confirms whose key it is and the app shows **Invite to FADI** (QR code and *Send the invite link*). Send it only to the first person of that company.
3. **First user of a company:** scans the QR code with the phone camera or opens the link (or, in G-eSAA, *Scan invite QR* / *Paste invite link*) → enters name, mobile and email → **Save**. The phone joins your company list, its company is fixed (for example FADI), and only that company's sites appear. The profile shows *Joined FADI with its company key (hidden)*.
4. **Coworkers:** that user taps Settings → **Invite a coworker (QR)**: a QR code and *Send the invite link*. The coworker scans it or opens the link, enters name, mobile and email → Save.
- The key inside an invite is masked, not encrypted: it stops people reading or retyping it, but **anyone who has the invite can join that company**, so send it only to that company's people. To cut a company off, change its key in the CompanyKeys tab (old invites stop working) and make new invites.
- Invites made by v2.23 or older (`#ck=` links, the key readable) still work. The *Move to another phone* code carries the key masked too.
- The company cannot be changed on the phone. Settings → **Reset user…** removes the name, company and key (projects and photos stay) so another invite can be opened.
- Delete or change a company's key in the CompanyKeys tab to cut that company off; its phones then show "your company key no longer works".
- The website must be tied to your list with an org.json that carries the sheet address (download it again from Manage after updating to v2.10), so a new phone knows where to check the key. A phone that already has the list does not need it.
- Company names are shown only to admins (Manage). The sheet sends other users only their own company.
- Your admin phone (it holds the admin PIN) keeps choosing its company as before; it needs no key.

## The process: Survey → PAT → Defect cleanup → FAT (v2.5)

**Projects screen** (tap the project name on the top bar), a task list since v2.22:
- **The open project** at the top: category, state (*Not started*, *In progress*, *Completed*), a bar of the progress (**Show steps** — tap it for the steps, the next one marked), the **Next** button, the stage buttons of a PAT / cleanup (*Start the defect cleanup*, *Start the FAT*, *Share … KMZ*), **Mark task complete**, and **Project details** (folded: rename, purpose, KMZ reference, remarks / notes, the form details of a PAT / FAT, delete).
- **Other projects** below: one card each with its category, progress and next step; filter *In progress / Completed / All* and by category, search by name, site, vendor, task ID or notes. Tap a card to open that project.
- **+ New project** (top right): a short form, see below. **Open a shared file** and **Share several projects** are at the bottom.
- **Delete** (on every project's card, and in Project details) asks first (*This can't be undone*). **A completed project is deleted the same way, by any user: no admin approval** (beta 7.18 / 2.45.20; the owner: "remove the PIN requirement for deletion of completed sites. allow each user to delete as they needed."; from v2.22 it needed a request code answered by the admin, or the admin PIN). **Undo complete** of a completed project on a user's phone still needs that approval: the app shows a request code, the admin answers it in Settings → Admin settings → **Approve a request** (the tool was *Approve a delete*), or types the admin PIN. A phone on an older version still asks for an approval to delete a completed project: the admin's code works for it as before.

**New project form (v2.11)**

| Field | What to put |
|---|---|
| **Site** | Tap **Choose a site…** to pick one of your company's sites from the online sheet (search by site, PLA ID, serial number or vendor), or leave it and type a name. Each site is listed as `Territory_Project Name_Serial Number_PLA ID_Site Name`, e.g. `T7_KV_TRS-PSOW26-KV-0011_MIN2463_TCFGACGRANDAVAODDS`, with the vendors and your part under it. |
| **Task category** | Not preselected: choose Survey, PAT, Defect Cleanup or FAT. Categories that are not your part of the site are greyed out. |
| **Purpose** | Only the purposes of the chosen category: **Survey** → As-Plan Creation, As-Built Creation, Audit · **PAT** → PAT · **Defect Cleanup** → Defect Rectification · **FAT** → FAT. On a site with two vendors in OSP VENDOR (e.g. `NOKIA , HUAXIN`) the **first** vendor gets only the **As-Plan survey**; the **others** get As-Built, Audit, PAT, Defect Cleanup and FAT. A site with one vendor, and the admin company, get everything. |
| **Survey start date** | Survey only: today, or the day the survey starts. It goes to *Survey Start Date* in the online sheet (As-Plan surveys); change it later under Project details and the sheet follows. |
| **Project name** | Filled in from the site: `CATEGORY_Project Name_Serial Number_PLA ID_Site Name`, e.g. `SURVEY_KV_TRS-PSOW26-KV-0011_MIN2463_TCFGACGRANDAVAODDS` (category codes SURVEY, PAT, CLEANUP, FAT). You can edit it. |
| **Vendor (contractor)** | Your company (from the site's OSP VENDOR), not editable. |
| **Location / site** | `Serial Number_PLA ID_Site Name`, e.g. `TRS-PSOW26-KV-0011_MIN2463_TCFGACGRANDAVAODDS`. |
| **Contractor representative** | You (PAT, cleanup, FAT): printed as *Endorsed by*. |
| **Globe representative** | Optional: printed as *Accepted by* when given. |
| **Inspection type** | All ticked (blue); untick what does not apply. |
| **Inspection date** | Today, or the date you set. |
| **KMZ** | Survey / PAT: the **KMZ reference** (HLD route, homing, POI), optional. Defect Cleanup: the **PAT KMZ** (required). FAT: the **PAT / cleanup KMZ** (without it the FAT starts empty). For Cleanup / FAT with a KMZ the name may stay blank: it comes from the KMZ. |
| **Remarks / notes** | Optional; kept with the project (Project details). |

**Finishing a task (v2.11).** The last workflow step of every category is **Complete the task**: Export → **Completion report** (page 1 says the task is complete, with site, vendor, dates, what was recorded and the sign-off boxes; the photo pages follow, see below), or Projects → **✓ Mark task complete**. Either one records today as the completion date and sends it to the online sheet (see "Progress written to the sheet"). *Undo complete* clears it again.

| Stage | Who | Steps (the app ticks them off) |
|---|---|---|
| **Survey** (As-plan or As-built) | survey team / contractor | Optional: load the **HLD KMZ** (route, homing, POI) as a reference · 1 Capture the poles (photo → ID scan → pin check; *No tag → NPT* for untagged poles) · 2 Link the route (follow the HLD or reroute where it is not doable) · 3 Export for design (KMZ, DXF, CSV, photos; file names carry ASPLAN / ASBUILT) · 4 Back up |
| **PAT** (provisional acceptance) | contractor (construction vendor), Globe representative signs | 1 Form details · 2 **Record the defects**: only the elements with defects, each tagged N, D or MD. Photograph **the defect itself**, not the pole or ODF (v2.13): the photo becomes the as-found photo of the defect form that opens with it; a new PAT record cannot be saved without a defect · 3 Export the Deficiency List · 4 **Share the PAT KMZ** with the contractor |
| **Defect cleanup** | contractor | 1 Open the PAT KMZ (Projects → **+ New project** → Defect Cleanup → PAT KMZ) · 2 Walk to each red pin: tap it → **📷 Photo of the fix** (or *Fixed, no photo*), **💬 Comment** · 3 **Share the cleanup KMZ** for the FAT |
| **FAT** (final acceptance) | contractor, Globe representative signs | 1 Open the cleanup KMZ (or the PAT KMZ) · 2 Walk to each pin: **✓ Accept**, **📷 Accept with photo** or **✗ Reject** with a reason · 3 Export the final Deficiency List (as found → fixed → checked photos in Annex A) and the rectification report |

**Walking the pins (cleanup and FAT).** The map shows the pins and your position. The strip above the bottom bar always points to the nearest pin that still needs you (*Next: CC-0012 · 85 m NE of you*); tap it, or tap any pin, to open its card: the as-found photo, each item with its status, and big buttons. Every button saves at once; there is no separate Save. *Next pin ›* jumps to the next nearest one; *Open full record* opens the full editor.

Rows of the online sheet appear in the New project form under **Project name ▾**: picking one fills the name, the category (when the row has one), site, vendor, notes and Drive folder, so a field user only taps **Create project** and follows the checklist.

## Field use

- **Projects = survey areas.** Create one project per area/job (top bar → project name). Each project keeps its own poles, photos, Pole ID numbering, exports, backups and offline maps; nothing from one survey shows up in another. You can rename or delete a project there too.
- **Taking a photo:** a white flash and a short buzz at the press; the shutter shows a ring until the photo is kept. The shutter is **green** when the GPS updated within the last 5 seconds, and only then is a photo kept, in a survey and in PAT, cleanup and FAT alike. With a **red** shutter the reason shows over it (*No GPS fix yet*, *No GPS update for 12 s*, *Location is off*); a photo taken then waits up to 5 seconds for a fresh fix and is not kept without it (*Photo not saved: GPS has not updated in the last 5 seconds*). Records taken with beta 5.9 to 6.6 that had an older fix still say so on their map (*GPS was 25 s old at the shutter*, *… refined 3 s later*).
- **Photos per pin** (Settings → Camera): how many photos the camera takes one after the other; **1 by default** (beta 6.7): the record then opens with the photo full size, to add a model, a box or text (× shows the record, on its Photo/Model tab). **+ Add photo** in the record adds more as needed: up to 4 a pin, 10 for a tower, OLT or ODC (in PAT, cleanup and FAT, up to 4 as-found, after and verification photos for each defect). A phone that never changed the setting gets 1; one that chose a number keeps it.
- After the photo is kept, the app asks you to scan the ID (Skip if there is none); the ID button at the top right turns this step off.
- **Offline map (before going to a no-signal area):** tap the cloud button on the map → **Download** the pack for your area (Android app; the website and iPhones too once the admin has added a Google Drive API key) or **Import a pack file** you already have, on Wi-Fi (see "Offline map packs" below). With no signal the map switches to the offline map by itself; the layer button also cycles Street → Satellite → Offline. The offline map is every map pack on the phone together, each over its own area.
- GPS pill colors: green ≤ 5 m, amber ≤ 15 m, red > 15 m. Wait for green when you can.
- *Reset to GPS* puts the pin back on the raw GPS fix. Points you moved are tagged **pin adjusted**.
- Tap any pole on the map or in *Points* to edit it, replace the photo, or delete it. **A pole deleted on a cable** (beta 6.8): the cable stays joined, from the point before it to the point after it, one span with its length on the map, the Drawing, the plan, the BOQ / PMI and every export (before, the map drew it joined and the Drawing and the plan cut it; such a project is joined again when it is opened). Deleted while in Route, **↶** brings the pole, its spans and its cables back.
- **A proposed pole with no photo** (beta 6.8): the map's **pin +** → **Proposed pole** (an As-Built: *New pole*), or on the Drawing **✎** → **＋ Pole · Tower · OLT · ODC**, places a proposed pole where it goes, with no photo (it is not there yet, or none was taken in the survey): a Globe (GT) pole with the next **PP-** number (editable), counted, drawn and exported as a photographed proposed pole; **Add photo** in its record any time. Placed on a cable's span, the app asks to put it on that cable (the span is split at it).
- **Pull-off and cross-over: a corner with no pole** (beta 6.9): where the cable would cut across houses or buildings, the map's **pin +** (or on the Drawing **✎** → **＋ Pole · Tower · OLT · ODC**) → **Pull-off (3 poles)** or **Cross-over (4 poles)**, no photo needed (named PO-0001 / CO-0001, editable). Placed on a proposed cable it goes on that cable (the span's two poles are its first two; a span with several cables asks which), then a bar asks for its other poles (a tap on a pole within 120 m; again takes it off; **Done**). It then moves to where its extended messengers meet: a pull-off to the foot of the perpendicular from its third pole on the straight messenger between the other two, a cross-over to where its two messengers cross (within 30 m of where it was placed; else it stays and the bar says why); hold it on the Drawing to move it. The cable goes pole → corner → pole (spans measured through it). It is not a pole (no pole number, no clamps): the Drawing and the plan draw a small red square or circle, a thin line for each messenger (layer MESSENGER) and its name only (PULL-OFF / CROSS-OVER), small and red in a dashed bubble above it with a dashed tail to it, as high as the red PROPOSED CLOSURE text (or the pole labels' lines where smaller); the BOQ counts one assembly each and the extended messenger with no cable on it (PULLOFF, CROSSOVER, MESSENGER_EXT_M in the survey quantities; not in the PMI table); the KMZ and the CSV list its poles. A pole of it deleted drops out (the Route check asks for another; its record's **Choose the poles**); deleted itself, the cable stays joined.
- Use one **project** per job/area; exports and backups cover the current project.

## Acceptance mode (PAT / FAT)

Create a project with task category **PAT** (Projects → **+ New project** → Task category), or pick a PAT row from the online sheet in that form. The project button at the top right shows SURVEY, PAT or FAT, and the list button at the bottom is named after it. Choose **FAT** directly only when the PAT records are not on this phone; otherwise open the PAT project and use *Start FAT from this PAT*, or *Start FAT from a PAT file* sent from another phone.

**Who does what.** The **admin company** on the company list (e.g. Globe Telecom) supplies the **inspectors**: its staff (admin PIN) add deficiencies, verify rectifications or reject them. Users of every other company (the contractors) only add *rectified* photos and mark items rectified. With no admin company set, everyone may do everything.

**Recording (one record per location)**
- Element: **Pole**, **ODF**, **ODC** or **Rack**, with its ID (numbering continues per element type in the project: CC-/WP-/SP- for poles by type, FDU_ for ODFs).
- Pole: *With MLoop*, *With NAP* + NAP ID, *With closure* + closure ID. ODF: *New* or *Existing*.
- Several photos per element (Overview, Pole tag, MLoop, NAP, Closure, …) — tap **+ Add photo**, set each label under the picture.
- **+ Add deficiency** (inspectors): pick where (Pole, Cable/strand, MLoop, NAP, Closure, ODF, ODC, Rack, Other), tick one or more defects in the **Defect** dropdown (v2.15), set **Major (MD)**, **Minor (D)** or **Note (N)** — the codes printed on the form — add notes and the *as found* photo. The checklist is set by the admin for everyone.
- Each item shows its timeline: **FOUND** (when, by whom, stage) → **RECTIFIED** (contractor's after photo, or marked rectified without one) → **VERIFIED** (inspector, with or without a verification photo). *Reject* sends an item back to Open with the reason, which is kept and printed.
- Map pins: red = open deficiency, blue = rectified awaiting verification, teal = all verified, green = no deficiency. The strip above the navigation bar shows the project totals; the Records screen has the same figures and a filter for each status.

**Projects → Project details** holds what prints on the form: *Location/site*, *Vendor (contractor)*, *Contractor representative* (endorses the list), *Globe representative* (accepts it), *Inspected by*, the *inspection type* boxes ticked on the form and the *inspection date*.

**FAT**: on a PAT project tap **Start FAT from this PAT**. It copies every element and its deficiency list into a new FAT project (the PAT stays as it was). Contractors add the rectified photo (**After photo**) or **Mark rectified**; inspectors **Verify** / **Verify with photo** / **Reject**. New deficiencies found at FAT can be added too.

**Acceptance exports** (Export screen; each card has its options under *Options*, defaults under Settings → Exports and files)
- **Deficiency List · PDF** — page 1…n is the office form: logos, company header, PAT or FAT box ticked, inspection types, Location / Project / Vendor / Date, 15 numbered items per page (code MD / D / N, item text, rectified date), legend, ENDORSED BY (contractor representative) and ACCEPTED BY (Globe representative) with dates left blank for signing or prefilled. Then **Annex A** — one block per item with its three photos *AS FOUND (PAT) · RECTIFIED (CONTRACTOR) · VERIFIED (FAT)*, each captioned with time, GPS, distance from the pin and who took it; a stage not done yet shows *Pending*, a missing photo shows *No photo* — and **Annex B**, the inspection photo log (every element photo). Options: annexes on/off, photo size S/M/L, signature dates. Letter size, like the template.
- **Deficiency List · Excel** — sheet 1 is the same form laid out like the office template (one block per page, logos as pictures, prints one page per 15 items, editable); then *Punchlist* (flat tracker table: code, status, found/rectified/verified dates and names, rejections, remarks, coordinates, photo file names), *Elements*, *Photos* (index of every photo file with time, GPS and distance from the pin) and *People*. Options: table sheets on/off, photo index on/off.
- **Rectification report · PDF** — progress of the contractor's rectification (below).
- **KMZ** — pins by status in folders *With open deficiency / Rectified · awaiting verification / All verified / Passed*, details and photos in each balloon. Options: balloon photo size, photo pin icons (bordered in the status colour) or status dots, stamps.
- **CSV** — the Punchlist table.
- **Photos ZIP** — file names match the Excel/PDF (e.g. `MKP-0001_1_Overview.jpg`, `MKP-0001_item3_asfound.jpg`, `MKP-0001_item3_rectified.jpg`, `MKP-0001_item3_verified.jpg`).

The logos printed on the form (and, since v2.23, at the top of the completion and rectification reports) are uploaded by the admin: Settings → Admin settings → *Deficiency List form and report logos* → **Choose image…** (left and right); they travel with the company list. Without an uploaded logo, `brand/logo-left.jpg` / `brand/logo-right.jpg` of the app folder are used. The header wording (company, address, **Department line 1 and 2**, signatory titles, inspection types, legend) is set by the admin in the same group and travels with the company list.

PAT and FAT share photos, so deleting one project never removes photos the other still uses.

## Location and photo integrity

- **Pin limit:** the pin can be dragged at most **1 km** from where the photo was taken (orange dashed circle in the editor). Dragging past it snaps the pin back to the edge. Applies to survey and acceptance.
- **All projects (v1.7):** photos must be taken **live**. There is no import; a photo from the phone camera app (fallback) is refused if it is more than 2 minutes old. Every photo needs a GPS update from within 5 seconds of the shutter (beta 6.7: survey, PAT, cleanup and FAT alike). A fix counts from when it reached the phone, not from its own time (some phones' GPS clock is a few seconds off). The record keeps the fix's accuracy and its age at the shutter.
- **Acceptance projects:**
  - Extra photos, defect photos and **after photos must be taken within 1 km of the element**. A vendor who is elsewhere gets "Photo not used: you are 3.00 km from MKP-0001".
  - Every photo records its **time, GPS position and the user's name** (Settings → *You*). These print on the reports and are burned into exported photos.
- Limits: a web app cannot detect fake-GPS (mock location) apps or a phone clock that was changed by hand. Check the "distance from pin" and times in the report for anything that looks off.

## Rectification report (PDF)

Export → *Rectification report*. Generated from the project data, nothing to fill in:
- Summary: deficiencies, rectified, of which verified, still open, % cleared, average time to rectify.
- Items marked rectified **without an after photo** are called out in red.
- Progress by date (items rectified per day, cumulative, % cleared).
- Each rectified item: BEFORE (defect) and AFTER photos side by side, each stamped and captioned with time taken, GPS, distance from the pin and who took it; time to rectify; remarks.
- Items still open with their defect photo and how long they have been open.
- Sign-off: contractor representative, Globe representative, noted by.

The Excel/CSV punchlist also has *Days to rectify*, *Rectified by*, *Date verified*, *Verified by*, *Rejections* and, for each photo, when it was taken and how far from the pin.

**Vendor hand-off:** Globe makes a Backup of the PAT/FAT project → sends the ZIP to the vendor → vendor Restores it on their phone, sets their name, takes after photos at each site → makes a Backup → sends it back → Globe Restores it and exports the rectification report.

## Faster ID reading and the camera button (v2.9)

- **Aim at the ID straight after the photo:** the photo check (blur, dark) now runs while you aim at the ID. A photo that fails the check is still refused, with the reason, before anything is saved.
- **One clear reading is enough:** a known ID (CC-, WP-, SP-, FDU_ … with every digit read) at 85% or more is used at once. Less sure readings still need the same ID twice. Vertical IDs keep the reading way that worked last time.
- The text reader is loaded when the camera opens, so the first ID of the day does not wait for it.
- Measured here on the sample pictures with the processor slowed 4×: from the ID step opening to the editor, 3.0–8.7 s before and 1.2–4.7 s now (the stacked sample was also misread as CC-0047 before; it now reads CC-0457). Phones differ: the App log now records *reads* and *ms* for each ID, so send it if it still feels slow.
- **Camera button position:** Settings → Camera → *Position*: Center (default since v2.10), Right or Left, for the capture button on the map and the shutter in the camera.

## Camera checks, Pole ID reading, route (v1.5)

**Camera checks**
- A photo is kept only if a GPS update reached the phone within **5 seconds** of the shutter (always on since v1.7; beta 6.7: again for survey photos too). The camera's GPS pill shows how old the last fix is ("now", "3 s ago"), the shutter turns red after 5 s and the reason shows over it.
- Every photo is checked: **dark, blank (no picture detail), overexposed or blurry photos are refused** and must be retaken; there is no *Use anyway* (v1.7). *Strict* (default) needs readable detail; *Normal* refuses only clearly blurry photos. The thresholds were set on test images, not yet on a range of real phone photos: if good photos get refused in the field, switch to Normal and report it.
- The checks run while you take the next photo: a photo that fails (photo 2 and later, and *+ Add photo*, too) is taken out with a message saying which one, and the camera asks for it again.
- The live picture is about 1920 px wide, so the preview and the shutter stay quick; the photo kept is the camera's full-size still (on a phone that cannot take stills from the browser, a 2560 px frame of the live picture).
- With the phone's own camera app (fallback), the GPS check uses the fix taken right after you return to the app.

**Reading the painted Pole ID (offline)**
- **Picture first, then the ID (v1.7):** after the photo is kept, a guide box appears. Get close to the painted ID, fit it in the box and tap the shutter, or swipe along the ID to mark it (v2.17), or read it from the photo with the picture button (v2.17). The box turns by itself for a tag painted downwards (v2.16); **⇆ Horizontal** or **⇅ Vertical** (characters stacked top to bottom, or the whole ID turned sideways) fixes it for that scan, and the app remembers the last direction. It reads the ID on the phone (Tesseract OCR, or ML Kit in the APK; no internet).
- Readings are matched to your formats: CC-/WP-/SP- pole IDs (4 digits), GT-/BT- and any added prefix (number as painted) and FDU_ ODF IDs, e.g. "CCO457" becomes CC-0457, and the pole type (or ODF element) is set from the prefix. The field is filled when the reading is at least 55% sure in a known format (80% otherwise); other readings appear as buttons. Always check the result before saving; faded or hand-painted IDs may not read.
- **Scan ID** next to the ID field opens the camera just to read an ID again.

**Route and spans (survey projects)**
- Tap the **route button** on the map. *Link in capture order* connects poles in the order you surveyed them (skipping gaps longer than the setting). Then tap a pole and the next pole to add a span, or tap a linked pair to remove it (for branches and corners). *Undo* and *Clear* are there too.
- Spans show their length; spans longer than the maximum are red and dashed. Angle poles (orange ring, deflection shown on the label) and junctions (purple ring) are marked. The admin sets the maximum span (200 m), the angle-pole threshold and the auto-link gap under Settings → Admin settings → *Field standards* (they travel with the company list).
- Exports: DXF gets layers **CABLE_ROUTE**, **SPAN_LONG** and **SPAN_LENGTH**; KMZ gets a *Route* folder; **Route and spans · Excel** gives a Summary, every span and every pole's role (terminal, inline, angle, junction, not linked) with its deflection angle. Span lengths are straight pin-to-pin distances, not cable lengths.

**Where saved files go (Android app)**
- Settings → Exports and files → *Where saved files go*: Documents or Download, a folder name, and optionally one folder per project. Projects themselves stay in the app's private storage.

## Settings: user and admin (v2.0)

Settings is one screen: **Account** (your details), **Field work** (Camera, Exports and files, Offline maps), **Data** (Storage) and **Admin settings**.

| Users set (per phone) | Admin sets (for everyone, inside the signed company list) |
|---|---|
| Name, mobile, email, company | List name, companies/vendors (from the online sheet, v2.23), the **admin company** and its **admin PIN** |
| Camera: ID scan after each photo, horizontal/vertical IDs | Photo sharpness check (strict/normal) — until a phone has a list, the user chooses |
| Export defaults: photo size and JPEG quality, caption stamp and its fields, file naming; KMZ balloon size, pin icons, route, stamps; PDF annexes and photo size; DXF symbol/label/zone; where files are saved | Deficiency List form wording: company, address, department lines, signatory titles, inspection types, legend, rectified-date sub-label |
| Offline map packs | Deficiency checklist (defects per category) |
| | Field standards: maximum span, angle-pole threshold, auto-link gap |
| | Online Google Sheet address and keys |

Users open the Company list row to **view** the policies. Admin-company staff edit them under *Manage (admin)* (admin PIN), save, and share the new list version; phones apply the policies when they take the update. The *About* box shows which policies this phone is using, and has a switch to keep the help text open on every screen (by default each screen folds its explanations behind an “i · Help” link).

**Photos for AI training**
- Export → *Photos for AI training*: your labeled photos sorted into one folder per type with a labels.csv, for teaching the app later to recognise poles, NAPs, closures, ODFs, etc. Aim for 200+ photos per type.

## Online street map (v2.1)

The street map comes from a free tile server: **OpenStreetMap** first, and when it stops answering the app moves on to **CARTO Voyager**, then **Esri World Street Map** (all OpenStreetMap-based, all free with attribution; Google Maps needs a billing account and is not used). At most six tiles are requested at a time with a 20-second limit and one retry, so a weak signal no longer leaves the map blank; tiles already seen are kept on the phone for 7 days and shown even when a server fails. The APK fetches tiles through Android itself (identified as `PoleCam/<version>`), because OpenStreetMap refuses requests from the APK's `localhost` page.

If the map still stays blank: **Maps** (cloud button on the map, or Settings → Maps) → **Test map servers** shows which servers answer from this phone and network; the **Map server** choice pins one of them (some networks block one host but not another). With no signal, get an offline map pack.

## Offline map packs

**How to make one: see `MAP-PACKS.md`** — QGIS plugin (`polecam_mappack.zip`, cuts the area shown in QGIS), GitHub Actions, or the `pmtiles` command line — then Google Drive and the MapPacks tab.

- **What a pack is:** one `.pmtiles` file of street map data (OpenStreetMap, ODbL) for a whole area, from the free Protomaps build. Streets, road names, buildings, water and places, drawn on the phone at any zoom. Mindanao mainland is about 200 MB.
- **Where packs live:** in your **Google Drive**, not on GitHub. Upload the file and set sharing to *Anyone with the link*. The **admin** enters the links in the app: Settings → Admin settings → Manage → **Offline map packs** (one line per pack: name | Drive link | size in MB), then *Save and share the list*. Users see the packs under Maps after they take that list version, or after **Sync** when the online sheet is connected. Users cannot add links themselves (v2.41: the *Add a Google Drive link* box is gone); a pack file can still be imported (*Import a pack file*).
- **Getting it on the phone:**
  - **Android app:** Offline map → **Download**. The app fetches the file from Drive in 4 MB pieces and can **Resume** after a dropped connection. **Cancel** stops at once.
  - **Website and iPhone (v2.35.1):** the same one-tap **Download** (4 MB pieces, **Resume**), once the admin has entered a **Google Drive API key** (Admin settings → Offline map packs; see `MAP-PACKS.md`, section 4). A browser may read Drive files only through the Google Drive API with such a key. Without the key the button is **Open in Drive**: download the file, then **Import a pack file**.
  - **Any phone:** a file you already have (Drive app, browser, USB, Viber…): **Import a pack file**.
  - The pack is kept in the app's private file storage (OPFS), or in its database on phones without OPFS. Every storage step has a time limit, so a stuck phone shows a message instead of freezing.
- **Using them (every pack at once):** every map pack on the phone is used, all together: each draws its own area, so the offline map goes from one pack's area to the next (Visayas to Mindanao) with no switching; where two overlap, either may draw. A pack is read only when the map shows its area. Maps lists each as *on this phone · used*; its eye hides it on the map (*hidden on the map*) and shows it again; the plan drawings (vicinity map, roads) still use a hidden pack. There is no pack "in use" and no *Use* button any more.
- **Making the pack files:** `MAP-PACKS.md` has the three ways (QGIS plugin, GitHub Actions, command line).
- Packs published on the website by v1.6–v1.7 are no longer made; packs already on phones keep working.
- **Road packs (v2.35)** are not maps to look at: one `.roadpack` file per region (18 for the Philippines) with the OpenStreetMap roads, named landmarks, cities / municipalities and barangays, made on a computer from the Geofabrik shapefile with `tools/osm-pack/make_road_packs.py`. They are uploaded, listed by the admin and downloaded or imported exactly like map packs (the list shows *road pack for the plan drawings*). The plan drawing takes its roads, street names, landmarks and the ROW table's cities / municipalities and barangays from every road pack covering the route (a route on the border of two regions gets both; a road kept in both packs is drawn once), with no internet. See `tools/osm-pack/README.md`.
- **Satellite** has no offline version and is not kept on the phone: Esri allows offline imagery only in its own ArcGIS apps. Street map tiles you viewed online are kept for 7 days and can be cleared under *Map tiles you have viewed*.

## Online Google Sheet: companies, tasks, map packs (v1.8)

The admin keeps three lists in a Google Sheet on their own account; phones read it when online and keep a copy for use without signal. **Photos, poles and punchlists never go to the sheet.**

| Tab | What it holds |
|---|---|
| **Companies** | One company per row. Replaces the in-app list once a phone has read the sheet. |
| **Tasks** | Task ID (filled in automatically), project name, category **Survey / PAT / Defect cleanup / FAT**, site, contractor, Globe representative, *for company* (blank = everyone), status *Active/Closed*, notes. |
| **MapPacks** | Name, Google Drive link, size in MB, notes. Since v2.5 the admin types the packs in the app (Admin settings → Offline map packs); with the Admin key on the admin's phone, saving the list rewrites this tab (update the Apps Script: Deploy → Manage deployments → Edit → New version). |
| **Settings** | List name, **Read key** (phones), **Admin key** (admins only), who sees which tasks, and where tasks come from (see "Tasks from your own database"). |
| **CompanyKeys** | Optional (v2.6): one key per company for a strict split of the tasks. Empty = not used. |
| **CSE LEAD** | Optional (v2.42.12): columns **Territory** and **Full Name**, one row per territory. The CSE Lead written in the plan's title blocks for a project of that territory (Project Data → Territory). Put it in the spreadsheet of the sites (Tasks source) or in this one. |
| **Settings → CEF template** | Since sheet script v2.43.6 (templates): the company CEF template's Google Drive link (blank = the one the admin phone shares with the company list). The phones get the file through the sheet. |
| **Settings → Plan template / CEF template** (v2.43.7) | Since sheet script v2.43.7 (beta 7.18 / 2.45.20): set by **Publish** in the app's Admin settings › Plan templates to the published file (kept in your Drive folder **G-eSAA templates**), and by a new Google Drive link the admin phone sends with the list: the row always shows the template the phones get (the newest wins). A link you type here yourself wins until the admin phone sends another. |
| **User permissions** | Since sheet script v2.43.5 (G-eSAA 2.45.18 / beta 7.16): one row per user email, one column per feature (Yes / No; blank = as Admin settings set it, else what a user not listed has), and Settings → **User permissions** (Yes / No; blank = as Admin settings set it). What each user may do: see "What each user may do: User permissions" below. |
| **Settings → TomTom satellite, TomTom key, …** (v2.43.12) | Since sheet script v2.43.12 (beta 7.60 / 2.45.61): TomTom satellite close-ups where Esri has none. **TomTom satellite** (Yes / No; blank = No) and **TomTom key** (your free key; never add a card, never buy a Prepaid Package) turn them on; **TomTom from zoom** (15), **Esri ends at zoom (if Esri's tile map can't be read)** (19), the caps a day per phone (300 satellite, 150 roads) and a month for all phones (180000 each). The key goes only in a phone's read (the app of 7.60 or later). |
| **Map use** | Since sheet script v2.43.12: each phone's TomTom requests a UTC day (Date (UTC), Email, Satellite tiles, Roads tiles, Other, Updated), sent at its sync; the sheet sums this month for the caps. |

**Setup (admin, once):**
1. Make a Google Sheet, open **Extensions → Apps Script**, paste `PoleCam-online-sheet.gs`, save, choose **setup** and **Run** (allow the permissions).
2. **Deploy → New deployment → Web app**, *Execute as: Me*, *Who has access: Anyone* → **Deploy**, copy the URL ending in `/exec`.
3. In PoleCam: Settings → Admin settings → **Manage (admin)** → *Online Google Sheet*: paste the URL and the Read key (from the Settings tab), **Test connection**, then **Save and share the list**. Enter the Admin key on your own phone too (needed to read all the companies when the sheet uses company keys), then **Refresh from the sheet** under *Companies and vendors*.
4. Phones get the sheet address with the next list update (join link or QR code). Anyone with the URL and Read key can read the three lists, so treat them like a password.

**On the phones:** Projects → **+ New project** → *Project name* **▾** lists the open rows for the user's company (admins see all). Picking one fills the project with its category, site and contractor; for a Defect Cleanup or FAT choose the KMZ in the same form. Settings → Admin settings shows when the sheet was last read, with *Sync online sheet*.

### Updating the script (needed for v2.5 map packs, the Defect cleanup category, v2.6 company filtering, v2.9 list updates through the sheet, v2.10 company keys, v2.11 progress dates, v2.25 Region / Territory, v2.27 no sites without them, v2.28 Admin users / KMZ password, v2.32 the plan template for every phone and, sheet script v2.43.5, User permissions; v2.43.12, TomTom satellite close-ups: run setup once for its Settings rows and the Map use tab; v2.43.13, invites by role, admin phones, rules and looks kept in the sheet: run setup once for its tabs)

The script in use is [sheet/PoleCam-online-sheet.gs](../sheet/PoleCam-online-sheet.gs).

1. Open the online Google Sheet → **Extensions → Apps Script**.
2. Click in the code (`Code.gs`), select all (Ctrl+A), delete, paste the whole new `PoleCam-online-sheet.gs`, **Save** (Ctrl+S).
3. In the function list at the top choose **setup** → **Run**. If Google asks, **Review permissions** → your account → *Advanced* → *Go to … (unsafe)* → **Allow** (it is your own script; v2.32 adds *Connect to an external service*, used only to download the plan template from its Drive link). It only adds the new Settings rows, the CompanyKeys tab and (v2.11) the missing progress columns at the end of the Project Data header; nothing is deleted.
4. **Deploy → Manage deployments** → pencil (**Edit**) on the existing Web app → *Version*: **New version** → **Deploy**. The URL stays the same, so the phones keep reading it. (Do not use *New deployment*: that makes a new URL.)
5. On the admin phone: Settings → **Sync online sheet**. The line under it shows the tasks and map packs read.

### The company CEF template (sheet script v2.43.6, templates)

Every CEF plan is printed on the company's CEF template (else on the app's generic one). The phones get it through the sheet, as the plan template: **update the sheet's script** to `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.6.gs` (v2.43.5 plus the CEF template) as in "Updating the script" above (paste, Save, **setup** → Run once: it adds the Settings row **CEF template**, blank; nothing new to allow; Deploy → Manage deployments → Edit → New version). Then put the template's Google Drive link in the admin phone's Admin settings → **CEF plan template** and **Save and share the list** (or type it in Settings → CEF template; that one wins). Phones with an older app get the answers they got before (one more field, which they do not read). Without the update, the Android app still downloads it from Drive by itself; the website cannot, and prints its CEF plans on the generic one, saying so.

### Plan templates published from the admin phone (sheet script v2.43.7, beta 7.18 / 2.45.20)

The templates every plan is printed on (the as-plan / as-built "Geo" template and the CEF template) are set only in the admin phone's **Admin settings › Plan templates** (the owner: "do not put it on drawing settings but rather put it on the admin settings only"). Each has a **Published** template (every phone of the list uses it; it comes to them by itself) and a **Testing** one (on the admin phone only). **Publish** sends the testing one through the online sheet, which keeps it in your Google Drive. **Update the sheet's script** to `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.7.gs` (v2.43.6 plus Publish) as in "Updating the script" above: paste, Save, choose **setup** → **Run** once: **it now asks to allow Google Drive** (Review permissions → your account → Advanced → Go to … → Allow; the script reads and writes only its own folder's files and the template files whose links you give it) and makes the folder **G-eSAA templates** in your Drive (the run log shows its link); then Deploy → Manage deployments → Edit → New version → Deploy. What it does:
- **Publish** (the admin phone's Admin key, as for saving the company list): the DXF (up to about 10 MB) is saved in **G-eSAA templates** (not shared with anyone), the one published before is kept there renamed "… (replaced <date>)", and Settings → **Plan template** (Geo) or **CEF template** (CEF) is set to its link. The admin phone then saves and shares the list with that link (older apps read the list's link first).
- The phones get it through the requests they already make (dxfseed=1, cefseed=1), read from your Drive by the script: no "Anyone with the link" sharing is needed. **G-eSAA 2.45.18 and older** get the published as-plan template the same way. Every other answer is v2.43.6's.
- **The newest wins**: a publish writes the Settings row; a new Google Drive link sent with the list (Plan templates › Published › *or paste a Google Drive link*) writes it too; a link typed in the row yourself wins until the admin phone sends another. **To go back**: put the link of the "(replaced …)" file in the Settings row, or download it, load it as the testing template and publish it again.
- Without the update, Publish says the script is older; the Google Drive link fields work as before.

### What each user may do: User permissions (sheet script v2.43.5, G-eSAA 2.45.18 / beta 7.16)

Per user, the admin allows or blocks features, in the app and in this sheet. **Survey** (records, map, photos, backup and restore) is always allowed. A user not listed has **KMZ export** (the Google Earth map, the KMZ handed on to the cleanup and the FAT, project share and the team mailbox) and nothing else. The other features are off until the admin allows them: **Plan drawing** (the plan for AutoCAD, its PDF, the One PDF, the splicing details), **Other exports** (material list, photo ZIP, photo report, route and spans, pole list for the RTA, completion report, deficiency lists, punchlist, progress of the fixes, photos for training), **CEF plan** (its editor and its files; the CEF plans inside a plan export too), **Drawing editing** (Edit and ✎ Edit route on the Drawing, Undo / Redo there; View stays), **Client templates** ((beta 7.18 / 2.45.20) no longer used: the admin makes and publishes the templates in Admin settings › Plan templates; its column and the list's value are kept and read as before, not shown in the app; until then: Plan style › Template: a client's own template for a project; blocked, every plan is made on the company template and Add, Make again and Remove are locked) and **Team admin** (Invite a coworker; the company list's Admin settings, with the admin PIN). Admin users (the admin phone, and the admin company's staff: the Admin users) always have everything. Coordinators are still approved as before (Team tab / Team coordinators).

**Update the sheet's script first** (the file is in the repository: `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.5.gs`; it is v2.43.4, the one you run, plus User permissions):
1. Open the online Google Sheet → **Extensions → Apps Script**.
2. Click in the code (`Code.gs`), select all (Ctrl+A), delete, paste the whole `PoleCam-online-sheet_v2.43.5.gs`, **Save** (Ctrl+S).
3. Choose **setup** in the function list → **Run** (once). It adds the tab **User permissions** (Email · Company · KMZ export · Plan drawing · Other exports · CEF plan · Drawing editing · Client templates · Team admin · Updated · Notes) and the Settings row **User permissions**, blank (= as Admin settings sets it: off until turned on there). Nothing new to allow; nothing is deleted.
4. **Deploy → Manage deployments** → pencil (**Edit**) on the users' Web app → *Version*: **New version** → **Deploy**. The address stays the same. **Never use New deployment for the users' address** (a new address: the phones would stop reading the sheet). For the beta first: a New deployment gives the beta address, as for v2.43.2 (see the script's notes); promote it later with Manage deployments → Edit → Version.
5. Phones of G-eSAA 2.45.17 and older get exactly the answers they got before (only the script's version says 2.43.5).

**Turn it on and set it** (nothing is limited until you do; an update never locks anyone out):
- **In the app** (admin phone): Settings → Company list → Manage (admin PIN) → **User permissions**: tick **Limit what users may do**, **Add** each user by their email (as in their Your details), tap a feature's chip to allow it (green) or block it, then **Save and share the list**. The permissions go with the list; with the sheet's Admin key on this phone they are also written to the tab (if the sheet does not answer, at the next sync).
- **Or in the sheet**: Settings → **User permissions = Yes**, then type **Yes** / **No** (or tick a box) in a user's row; a blank cell = as Admin settings set it for that user, else what a user not listed has. With it on, each user who syncs is added to the tab by themselves (Email, Company, the feature cells blank), so you see everyone there. With company keys, a row whose Company is another company's does not count. Run **testPermissions** from the editor to see what each user gets.
- The phones take it at their next sync (Sync, or opening the app) and keep it for use without signal. Where the sheet says Yes or No it wins over the list; where it is blank (the switch, a cell, a user with no row), what Admin settings saved with the list decides, so your switch and settings reach every phone even when the admin phone could not write them to the sheet. **To stop limiting**: untick Limit what users may do and save (it writes No to the sheet), or Settings → User permissions = No.
- **On the phones:** a locked feature shows a 🔒 and **Ask your admin to allow** its name (its tile in Export, Edit on the Drawing, Export plan, Invite a coworker…); a tap says it and nothing is made. Settings → Account → **Your features** lists what the user may use. An export already started always finishes. A phone that never joined a company list keeps every feature, as before.
- The permissions follow the email in Your details (not checked with a code, as the credits): someone who types a coworker's email gets that coworker's permissions (with company keys, only within their own company).

### Team setup made simpler: role links, the first user, coordinators' features (sheet script v2.43.8, beta 7.24)

The owner: "can you make team mailbox setup more simple?" Three changes, all in the online sheet (script **v2.43.8**: `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.8.gs`, v2.43.7 plus these; update it as above: paste, Save, **setup** once, **Deploy → Manage deployments → Edit → New version**; nothing new to allow; older apps get the answers they got before).

**Confirming the email: the emailed code, as before.** Settings → Team → **Send me a code**, then the 6 digits and **Confirm** (the admin company's users: Your details → Save, as before). Beta 7.24 offered Sign in with Google instead; it was taken out again (the owner: "revert back to use code.. the googlesheet owner does not allow console.cloud.google.com option. it is more ok"): nothing is set up in Google Cloud. Sheet script v2.43.8 still holds what that needed (its setup adds the Settings row **Google sign-in Client ID**, and two requests the app no longer makes): nothing uses them; leave that row blank or delete it.

**1. Coordinator and Field partner links** ("a link from coordinator can select either coordinator or field partner while link for field partner only automatically select field partner"). Admin settings → **Team coordinators → Show the coordinators** lists each vendor company with a **Coordinator link** (who joins with it chooses Coordinator, approved at once, or Field partner, in Your details) and a **Field partner link** (a field partner, no choice); a new field partner then asks to join the team of the company's coordinator, who taps Accept as before. They are invites of the sheet (Invites tab, 14 days, column **Role (Coordinator / Field partner)**, added with the first such link). A coordinator also has a **Field partner link** in Settings → Team: who joins with it is a field partner in that coordinator's team at once (no asking, no accepting). The role is set when the new user confirms their email.

**2. The first user is the coordinator; the admin replaces one** ("First company user will be the company Coordinator. Allow the Globe as supper admin, replacing the coordinator as necessary via the googlesheet"). In a company with Team on and no approved coordinator, the first new user who confirms their email (without a Field partner link) becomes its Coordinator, approved; the sheet writes them in **CompanyKeys → Coordinator (email)** (a column added the first time). To replace the coordinator, type the new one's email over it in that cell (or Admin settings → Team coordinators → **Replace the coordinator**): at the company's next team request the new one is Coordinator (a row is added for someone who has not joined yet: it counts once they confirm their email), the one before becomes a field partner in the new one's team, and their field partners move to the new one. Clearing the cell changes nobody's role.

**3. A coordinator gives their users features** ("allow coordinator to act as the admin of their team ... a permission select (multi-selection) based on the features each users need"). Settings → Team → **My team's features** (coordinators): every user of the company with a chip per feature of User permissions (KMZ export, Plan drawing, Other exports, CEF plan, Drawing editing, Team admin; Survey always). A tap is written at once to that user's row of the **User permissions** tab, with **Set by** = the coordinator (a column added the first time); the user's phone follows at its next sync (when User permissions are on). **Within what you allow the company**: Admin settings → Team coordinators → each company's chips **Its coordinators may give** (or, in the sheet, a row of User permissions with Email `*` and the company's name: **No** in a feature's cell = its coordinators may not give it; blank or Yes = they may). A coordinator's Yes for a feature the company may not be given counts as No. **You see and override everything**: Admin settings → User permissions shows who set each row; a row you change there gets Set by **admin** and its coordinator can no longer change it (× gives it back); a row with a feature you typed by hand and Set by blank is yours too; type **admin** in Set by to take over a coordinator's row.

**Beta 7.26 (team and QR):** a coordinator's choices apply even while your switch (User permissions) is off: a user of the company's team (Team on, their email confirmed in Settings → Team) follows their own row of the User permissions tab (what their coordinator set, within your cap, or your override); a feature nobody set stays allowed, and people who are not in Team keep every feature until you turn User permissions on. No change to the sheet script (v2.43.8 sends each user's row whatever the switch). Their phone reads it at its next sync, or with Refresh in Settings → Team; a locked feature then says **Ask your coordinator to allow** …. In **My field partners**, each field partner's row has a **features icon** beside **Remove** that opens their chips; **My team's features** lists the company's other people (hidden when there are none). **Scan QR**: the QR icon at the top right of **Settings**, for everyone, reads any G-eSAA QR code (an invite, a Coordinator or Field partner link, the company list, Move to another phone, the inspector's on-site approval, recorded on a completed task) and shows any other text with Copy. The QR screen of an invite or a team link has **Copy the link** and **Bigger QR code**. A project itself is far too big for a QR code: it goes by the team mailbox or as a file.

**Team roles (beta 7.27; sheet script v2.43.9 for Make coordinator).** A field partner in a coordinator's team no longer changes their own role: Settings → Team → My role is shown, not changed, and says their coordinator sets it. The coordinator's **My field partners** has **Make coordinator** on each teammate (asked first): the teammate becomes a coordinator of the company at once, approved, with their own team (they leave this one); the company's main coordinator (CompanyKeys → Coordinator) stays. A field partner's Team screen shows **Your features** (each feature ✓ or 🔒, and who set it). The Team screen has a **refresh icon** at the top (as its Refresh button: the sheet read, the team, roles and features). A team user's phone now reads the online sheet again after a minute (opening the app, Settings → Team, coming back to it) instead of 10 minutes, so a coordinator's change (Drawing editing turned on, for one) reaches it soon.

**Install sheet script v2.43.9** (only Make coordinator needs it; everything else works with v2.43.8): open the online Google Sheet → **Extensions → Apps Script** → click in the code, select all (Ctrl+A), delete, paste the whole `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.9.gs`, **Save** → **Deploy → Manage deployments** → the pencil (**Edit**) on the deployment the phones use → *Version*: **New version** → **Deploy**. No setup run, nothing new to allow, no new tab or column; the address stays the same (never use New deployment for it). Until then Make coordinator says the sheet needs v2.43.9 and changes nothing.

**Invites and the Lists tab (beta 7.59; sheet script v2.43.10).** Every invite is the one the sheet keeps (its short link and QR code), for one company, 1, 7 or 30 days, and can be stopped in the app; Admin settings › People and invites lists the open invites and who joined. The sheet's new **Lists** tab holds the dropdown choices of the phones' forms, one column per list, the inspection types, the extra pole prefixes and a column per category of the deficiency checklist ("Deficiency: Pole" …) (an empty column: the company list's, else the built-in list). See "What changed" for beta 7.59.

**Install sheet script v2.43.10** (for invites that end and can be stopped in the app, and for the Lists tab; everything else works with v2.43.9): open the online Google Sheet → **Extensions → Apps Script** → click in the code, select all (Ctrl+A), delete, paste the whole `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.10.gs`, **Save** → choose **setup** and **Run** it once (it adds the Lists tab and the Invites column, and changes nothing else) → **Deploy → Manage deployments** → the pencil (**Edit**) on the deployment the phones use → *Version*: **New version** → **Deploy**. Not New deployment: that makes a new address and the phones stop reading the sheet. Keep the sheet shared with admins only: whoever can edit it changes the dropdown choices on every phone.

**The sheet opened by its ID (sheet script v2.43.11, 17 Dec; no app change).** The script opens the sheet by its ID (`SHEET_ID`, near the top of the code) instead of the sheet it is attached to, so it can also run as a standalone script in another Google account. This is for a company Google Workspace whose deployment offers only **Only myself** or **Anyone within <company>**: the phones' requests carry no sign-in, so they need **Anyone** (otherwise "The company list could not be downloaded (Load failed)" and "No invite made ... Failed to fetch"). Every answer is the same as v2.43.10's. `SHEET_ID` blank: the attached sheet, as before.

- **Same script, same address:** paste the whole `tests/regression/v243/sheet/PoleCam-online-sheet_v2.43.11.gs` as above, check `SHEET_ID` is your sheet's ID (the part of its address between `/d/` and `/edit`), **Save** → **Deploy → Manage deployments** → pencil (**Edit**) → *Version*: **New version** → **Deploy**. Nothing new to allow beyond what Google asks on Save or Deploy.
- **A standalone script in another account (for Anyone):** share the sheet with that account as **Editor** (if the company does not allow sharing outside, copy the sheet to that account and put the copy's ID in `SHEET_ID`) → in that account, [script.google.com](https://script.google.com) → **New project** → paste the file, check `SHEET_ID`, **Save** → choose **setup** and **Run** once (allow the permissions: the sheet, Drive, email, outside requests; setup adds nothing to a sheet that has its tabs) → **Deploy → New deployment** → **Web app**, *Execute as*: **Me**, *Who has access*: **Anyone** → **Deploy**. That is a **new web app address**: the phones need it. What the old script kept for itself (its Script properties) does not move: from the admin phone send the company list again (Admin settings › **Send to all phones**) and publish the plan templates again; admin phones and team users confirm their email again; the emailed codes come from the new account. In a standalone script the Task ID is filled the next time a phone reads Tasks, not as you type the project name.

### Your sheet layout: Project Data + Company List (v2.7)

The script works directly on a sheet laid out like *PoleSurvey_Camera*:

| Tab | Columns (row 1) | Used as |
|---|---|---|
| **Project Data** | OSP Build ID · Region · Territory · Project Name · Serial Number · PLA ID · SearchRing Name/Site Name/Segment Name · OSP VENDOR · Gdrive Link | one row = one site. OSP Build ID = site ID, SearchRing/Site/Segment Name + PLA ID = the PoleCam project name, OSP VENDOR = which companies see it (several vendors separated by commas each get it), Gdrive Link = the *Project folder* button; Region, Territory, Project Name and Serial Number are shown with the site |
| **Company List** | Company name · Authorization | the companies users choose from; **ADMIN** (e.g. GLOBE) sees every site, **USER** only its own |

Paste the script into that spreadsheet and run **setup**: it finds the two tabs by themselves (Settings → *Tasks source tab* = Project Data, *Companies tab* = Company List) and adds only Settings, MapPacks and CompanyKeys. Run **testSource** to check: for the sample, NOKIA gets 2 sites, HUAXIN 2, COMTEL 1, FADI 1, GLOBE all 5.

**In the app:** Projects → **+ New project** → tap *Project name* (or **▾**): your company's sites are listed; type to filter, tap one (the name, vendor, IDs and Drive folder fill in), or type any other name. A company with no site listed sees *No site listed for you: type a name*, so it can work without the sheet. A site already on the phone shows *on this phone* and an *Open* button. The chosen site's details show under Projects → Project details, with *Project folder (Drive)*.

**Admin company:** in the company list (Admin settings) choose the same name as the ADMIN row of the Company List (e.g. GLOBE), so its staff get inspector rights with the admin PIN. Being ADMIN in the sheet only decides which sites a phone sees.

### Site details and invites for several companies (v2.41)

- With each site the phones get the columns between **Territory** and **OSP VENDOR** of the sites tab (e.g. Project Name, Serial Number, PLA ID, site name), shown and editable in New project and Project details, and used on the plan's title blocks and the reports. Corrections stay on the phone.
- **Make an invite** on the admin phone (with the Admin key) can name several companies: the sheet keeps it in **Invites** and hands the chosen company's key to the new phone, writing it in **Invite log**. Anyone with such an invite can choose any of its companies: make one per company where that matters.

### Progress written to the sheet (v2.11)

The phones write four dates back to the site's row in **Project Data**, and the **Status** column works them out:

| Column | Filled in when |
|---|---|
| **Survey Start Date** | an As-Plan survey project is created for the site (the start date in the form), and again whenever the start date is changed |
| **Survey Completion Date** | that survey's completion report is exported or it is marked complete |
| **PAT Date** | the PAT's completion report is exported or it is marked complete |
| **FAT Date** | the FAT's completion report is exported or it is marked complete |
| **Status** | formula: **FAT Done** (FAT Date filled) → **PAT Done** (PAT Date) → **LLD Creation** (Survey Completion Date) → **Ongoing Survey** (start date today or earlier) → **For Survey** (no start date, or one in the future) |

- *Undo complete* clears the date again. Defect Cleanup, As-Built and Audit tasks write no date.
- **setup** (or **addProgressColumns**) adds the columns that are missing at the end of the header row and puts the Status formula in every row whose Status is empty; rows that get a date also get the formula. To keep your own Status values instead, type `-` in Settings → **Column: Status** (the script then neither reads nor writes that column); the same works for any of the four date columns.
- Only a phone with a **company key** can write, and only to rows of its own company (the key with *Sees all tasks: Yes*, or the Admin key, can write any row). Without a signal the dates wait on the phone: the **Sync** button on the top bar shows an orange dot until they are sent, and tapping it sends them and reads the sheet again.

### Tasks from your own database, filtered by company (v2.6)

Instead of typing tasks in the Tasks tab, the sheet can read them from your own tracker spreadsheet and send each company only its own rows.

1. **Settings tab → Tasks source**: paste the URL of the tracker spreadsheet; **Tasks source tab**: its tab name; **Header row**: the row with the column headers (1 if the headers are in the first row). The Google account that deployed the script must be able to open the tracker.
2. **Column: …** rows: type the header of each column as it is written in the tracker, at least **Column: Project** (the site / cluster / project name that becomes the PoleCam project). Leave a row blank to let the script guess (it knows common names such as Site Name, Vendor, Contractor, Status, Remarks) or type `-` to leave a column out. **Column: Company** is the column that says which company the row belongs to (usually the app/vendor/contractor column; when blank, the Contractor column is used).
3. Optional: **Only rows where** (e.g. `Region = MIN`), **Default category** (when the tracker has no Survey/PAT/FAT column), **Closed statuses** (rows whose status starts with these are not sent, e.g. Accepted, Closed).
4. **Companies that see all tasks**: the admin company, e.g. `Globe Telecom`. Its users get every task; every other company gets only its rows (and rows with no company, unless *Blank company = everyone* is No). Company names match without case, punctuation or Inc./Corp. endings, so "ABC BUILDERS, INC" and "ABC Builders Inc." are the same company.
5. In the Apps Script editor choose **testSource** → **Run** → *Execution log*: it lists the columns it found, how many rows were read and skipped, and how many tasks each company gets. Fix the Column rows until it looks right. Changes reach the phones within 5 minutes (the script keeps a copy for 5 minutes so a large tracker is not re-read on every request).
6. **Strict split (optional):** without keys, each phone reports its own company, so someone who has the Read key and changes the app could ask for another company's rows. For a strict split choose **makeCompanyKeys** → **Run**: every company in the Companies tab gets a key in the CompanyKeys tab (the admin company gets *Sees all tasks: Yes*). Then make each company's invite in Admin settings → **Invite a company's users** (v2.24: users never see or type the key; they join with the invite QR code or link). From then on a phone without the right key gets no tasks, and phones older than v2.6 get none either. Delete a row's key to cut a company off.

Only the task fields (task ID, project, category, site, contractor, company, Globe representative, notes) go to the phones; other tracker columns never leave Google.

**Company names (admin, v2.23):** the companies come only from the online sheet's *Company List* / *Companies* tab: type or paste them there (one per row), then in Admin settings tap **Refresh from the sheet** and **Save and share the list**. The in-app Add and CSV import were removed.

## The shareable KMZ: PAT → defect cleanup → FAT (v2.5)

On the PAT phone: Projects → (PAT project) → *Project details* → **Share the PAT KMZ** (or the workflow's *Next* button). It is one `.kmz` file: Google Earth shows the defect pins with their photos (open it on a PC to review), and PoleCam reads the records and the original photos stored inside it (folder `polecam/`, ignored by Google Earth). Send it by Viber, Drive, email or USB.

- **Quickest (v2.19):** tap the received KMZ in Viber / WhatsApp / Files → **Open with** (or **Share**) → **G-eSAA** (Android app), or in G-eSAA **Projects → 📂 Open a shared file**. G-eSAA sees whether it is a PAT or a cleanup and offers *Start the defect cleanup* / *Start the FAT*; the New project form opens filled, tap **Create**.
- **Contractor:** Projects → **+ New project** → category **Defect Cleanup** → **Choose KMZ…** (the PAT KMZ) → **Create project** → walk the pins and photo each fix → **Share the cleanup KMZ**.
- **Inspector:** Projects → **+ New project** → category **FAT** → **Choose KMZ…** (the PAT or cleanup KMZ) → **Create project** → accept or reject each fix → export the final Deficiency List.
- The KMZ from Export → *Google Earth · KMZ* carries the same data unless *Include the PoleCam data* is unticked under its options (for a smaller file only for Google Earth).
- On one phone, *Start FAT from this PAT / cleanup on this phone* does the same without a file. PAT files (ZIP) from v1.8–v2.4 still open.
- Picking an online row with category *Defect cleanup* or *FAT* sets that category; choose the KMZ in the same form.

## AutoCAD

- **On the company plan template (v2.30, drawn like the template's sample since v2.31):** Export → AutoCAD · DXF → DRAWING *On the company plan template* gives a ZIP with the DXF, the pole photos, the vicinity street map (v2.32) and a README of the fields left blank. **Unzip everything into one folder** and open the DXF in AutoCAD (it is a full drawing, not an insert). The template (the *seed*) comes from the admin (v2.32: by itself, through the online sheet); see *What changed in v2.30* and *v2.32*.
- **Roads, landmarks and the ROW table (v2.35):** from the road pack of the region on the phone first (no internet needed, the same roads every time); with no road pack, from OpenStreetMap online (Overpass), then from an offline map pack. The README in the ZIP says which was used and the data date. The ROW AREA COVERAGE table lists the cities / municipalities and barangays the route passes, from the road pack's boundaries; a barangay with no boundary in the pack stays blank and the README says how many points of the route had none.
- Open the DXF directly or `INSERT`/`XATTACH` it into your drawing. Units are **meters**, coordinates are **UTM 51N (WGS84)** — your drawing must use the same system to line up.
- **Photos (v2.14):** unzip the DXF ZIP and keep the DXF and the JPEGs **in the same folder**; the photos are attached images (like `IMAGEATTACH`), so moving the DXF alone shows empty frames. If AutoCAD shows a frame without the picture, open `EXTERNALREFERENCES` and point the image to the JPEG. Photo width in the drawing (default 6 m) is in the DXF export options.
- Poles are circles (v2.14), not blocks: select a type with `QSELECT` by layer (`POLE_CONCRETE`, `POLE_CONCRETE_PROPOSED`…). Freeze `POINT_PHOTO`, `POLE_DETAILS` or `FOC_LENGTH` to hide them.
- **FOC length** on each linked span = straight span × (1 + allowance). The allowance (default 10 %) is Plan style › Cables › Span length allowance (2.45.1 / beta 6.9; was in the DXF export options); the export info line at the bottom states it.
- Pole circle radius and label height are set in Settings → CAD export.

## Data safety

Settings → Storage shows how much G-eSAA uses and the most this phone currently lets it use (for example “up to about 10 GB”). That limit comes from the phone and browser, not from G-eSAA; it is a share of the phone's free space and changes as the phone fills up.

Points and photos live only in the phone's app storage until you export. **Make a Backup after each survey day** and keep the ZIP on Drive/PC. Clearing Chrome's site data or uninstalling the app deletes them.
Teammates' backups can be restored on one phone: a project already on it asks Replace, Keep both or Cancel (since beta 7.57 nothing is merged).

## Survey points: As-plan, As-built, Audit (v2.13)

A survey records the poles and, as **their own pins**, the network elements around them. In the editor choose the **Element**; typing an ID with its prefix picks it for you (FDU_ → ODF, NAP- → NAP, CL- → closure, HH- → handhole, ODC- → ODC).

| Element | ID | As-plan | As-built | Audit |
|---|---|---|---|---|
| **Pole** | CC-0001, WP-, SP-, GT-…; a proposed pole **PP-0001** | every existing pole with its photo, and **Proposed** new poles (v2.14) | **New (built)** / Existing (used) (v2.14) | existing poles |
| **Site** | site name or PLA ID | New or Existing site | New (built) / Existing (used) | Existing |
| **ODC** | ODC-01 | Proposed location or Existing | New (built) / Existing (used) | Existing |
| **ODF** | FDU_100 | Proposed location, or the Existing ODF at homing to use | New (built) / Existing (used) | Existing |
| **NAP** | NAP-0001 | Existing NAP | New (built) / Existing (used) | Existing |
| **Closure** (POI on a pole) | CL-0001 | Existing closure (point of insertion) | New (built) / Existing (used) | Existing |
| **Handhole** | HH-0001 + the **closure ID** inside (that makes it a POI) | Existing | New (built) / Existing (used) | Existing |

- **Remarks** on every point (condition, what to use, audit findings) go to the CSV, KMZ and route Excel.
- **Red box (v2.15: in the full photo, editable):** tap the photo, then **▭ Red box**, and drag around the spot (the proposed ODF location, the existing ODF to use…); draw several if needed. **Done** burns the boxes into the photo, which then exports, prints and syncs like any photo; the record is tagged *red box*. The unmarked photo and the marks are kept too, so later you tap the photo → **▭ Red box · edit marks**, tap a mark and move it, drag a corner to resize it, or **Delete** it. Marks made before v2.15 are part of the photo and cannot be edited.
- **Map:** non-pole points are labelled squares (SITE, ODC, ODF, NAP, CL, HH); a dashed border is proposed / new.
- **Route:** poles, handholes, the site, ODC and ODF are route points. *Link in capture order* links poles and handholes; link the site, ODC and ODF by hand. NAP and closure pins sit on a pole and are not linked.
- **Existing cable along the road (beta 7.18 / 2.45.20; beta 7.19 / 2.45.21):** Route › **＋ Existing** draws an existing cable without poles: tap along the road where it runs and the line follows the road (the plan's kept roads, else a road pack, else OpenStreetMap) a few metres (4 m; ⋯: 2–8 m) from its centre line on the **Left** or **Right** of the way you go; **⇄ Cross here** crosses the road at the last tap (a traverse); a tap near a pole is on the pole (⋯ › Snap to poles: off); no road under a tap: straight; **↶**, a tap's circle dragged or removed, aerial (dashed) or underground (dotted). *Beta 7.19:* the side comes from the first tap (left or right of the road's centre line the way it runs, known at the second tap; no need to choose Left / Right first; the bar shows the side it is on); a later tap on the other side crosses the road there by itself, one on the same side goes on along it, one within about a metre of the centre line (or with no road) keeps the side; a tap dragged across the road crosses it there too; Left / Right (the whole cable) and ⇄ Cross here stay, by hand. A right-click on the map or Ctrl+Z (⌘Z) takes back the last tap or change, as ↶; Ctrl+Y or Ctrl+Shift+Z (⌘⇧Z) puts it back. **✓ Finish** asks its ends: hanging with a note ("TO <where>", the default) or at an ODF or site of the project (drawn on to it). It is **existing and for reference only** (kept apart from the route: never in the BOQ, the PMI, the cable lengths or the route check); tapped on the map: Edit, Its ends, Delete. Kept in backups and Share (each cable whole, the newer wins) and in the KMZ's folder *Existing cables (reference)*. **Add Pin** a pole, closure, NAP, LCP or handhole on it: put on its line, counted as usual, a RUN can start from it. **On the plan** only when the project says so: the first plan export or preview asks once; Plan style › Cables › *Existing cables you drew*: On the plan (the kit's PLAN CABLE AE / UG EXISTING layers, its note with a leader, the sheets cover it) or Not on the plan (the plan as before, byte for byte).
- **As-plan completion rule:** *Mark task complete* and the completion report need every pole with a photo, **the site**, **an ODF or ODC location** and **a POI** (a closure, or a handhole with its closure ID). The checklist shows what is missing.
- **Pole details (v2.14):** on a pole, *Pole details* adds what is on it with a count — Transformer: 1 pc, Streetlight: 2 pcs… (pick from *+ Add detail*, or *Other…* to type your own). Since v2.15 each is a small chip: **+** adds one, **−** takes one away, and at 1 pc the **×** removes it. They go to the KMZ balloon, CSV (`pole_details`), route Excel and DXF (`POLE_DETAILS`). Since v2.42.1 an **electric pole** (concrete, wood, steel) offers two details only: **Transformer** and **Telco arm** (the extra arm the electric cooperative puts up for telco cables); other pole types keep the full list.
- **Proposed pole (As-plan, v2.14):** set the pole's status to **Proposed**: the ID becomes the next **PP-0001**, and the photo shows a red **⊥**: tap the photo → **⊥ Pole model**, put your finger where the new pole stands and drag up to its top; a plain round model pole (no crossarm, v2.15) marked *PROPOSED POLE* is burned into the photo (red boxes can be added too), and it stays editable like the red boxes. Proposed poles show as a red dashed ring on the map, a *Poles — proposed* folder in the KMZ and `POLE_<type>_PROPOSED` in the DXF. The status is chosen for each proposed pole (it is not carried to the next pole).
- **As-built (v2.14):** every pole and element is **New (built)** or **Existing (used)**; the last choice is kept for the next point of that element.
- **Exports:** KMZ folders per element (Poles, Sites, ODC, ODF, NAP, Closures (POI), Handholes) with the status in the balloon; DXF layers per element and status (`ODF_PROPOSED`, `NAP_EXISTING`, `HANDHOLE_EXISTING`…; poles `POLE_<type>`, `_PROPOSED`, `_NEW`); CSV columns `element, status, closure_id, remarks, red_box, pole_details` added at the end; route Excel sheet *Points* with element and status; the completion report shows the poles collage, then the other points.

## Offline Android APK (built by GitHub Actions)

`.github/workflows/build-apk.yml` packs every app file into a signed APK on GitHub's servers, so the APK installs and runs with no internet. Map packs come from Google Drive or a file, and the street/satellite maps need internet.

- One-time setup: add the repository secrets `POLECAM_KEYSTORE_B64` and `POLECAM_KEYSTORE_PASSWORD` (Settings → Secrets and variables → Actions). Keep the keystore file and password safe: every future APK must be signed with the same key, or phones will refuse the update.
- Each time app files change on `main`, a new APK is built (about 5–8 minutes) and published under **Releases**. Newest APK: `https://github.com/<user>/polecam/releases/latest/download/G-eSAA.apk` (since v2.13; the same file is also published as `PoleCam.apk`, so old links keep working).
- The APK shows as **G-eSAA** on the phone. Its Android app ID is unchanged (`com.marktamse.polecam`), so it installs over PoleCam and keeps the projects; keep the same signing key and secrets.
- In the APK, *Save* writes exports to the phone's **Documents/G-eSAA** folder on new installs (phones that already used PoleCam keep their **Documents/PoleCam** folder; change it in Settings → Export settings → Folder name) and *Share* opens Android's share sheet.
- The APK keeps its own data, separate from the Chrome/Home-screen version. Move projects with Backup → Restore.
- Updating: install the newer APK over the old one; projects stay. Uninstalling the app deletes its projects, so back up first.
