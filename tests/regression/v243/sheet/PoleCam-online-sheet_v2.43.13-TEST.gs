/**
 * PoleCam online sheet (v2.43.13) — companies, sites / tasks, map pack links, the signed company list, task progress, the teams
 * (Coordinator / Field Partner, contractor mailboxes) and what each user may do (User permissions) for the PoleCam app.
 *
 * v2.43.13 (29 Dec 2026, G-eSAA beta 7.85): invite links work 30 minutes. An admin, on a phone where they confirmed their email once
 *   (tab Admin phones), invites a vendor's first coordinator, all vendors, or another admin of the Admin users tab; a coordinator invites
 *   their vendor's coordinators and field partners. Who joins types the 6 digits sent to their email and gets the company key and the role
 *   together. Just joined, with Undo. The vendor's logo and plan style come from its coordinator (Plan styles). The rules and looks an admin
 *   changes are kept here (Rules; the last 200 changes in Changes). Settings: "Admin phones must be confirmed". The script stops when it is
 *   attached to a sheet that is not its own (SHEET_ID). Links made before this version have ended.
 *
 * New setup (once, by the admin):
 *   1. Make a new Google Sheet, e.g. "PoleCam online list".
 *   2. Extensions → Apps Script. Delete what is there, paste this whole file, Save.
 *      (v2.43.11: or a standalone script at script.google.com, in any Google account that can edit the sheet: set SHEET_ID below to
 *      the sheet's ID, the part of its address between /d/ and /edit.)
 *   3. Choose the function "setup" at the top and Run it. Allow the permissions it asks for.
 *      It creates the tabs Settings, Companies, Tasks, MapPacks, CompanyKeys and Admin users, and random keys in Settings.
 *      (v2.43: also the tabs Team, TeamLinks and Mailboxes, see below.)
 *   4. Deploy → New deployment → type "Web app". Execute as: Me. Who has access: Anyone. Deploy.
 *      Copy the Web app URL (it ends with /exec).
 *   5. In PoleCam (admin phone): Settings → Administration → Manage (admin) → Online Google Sheet:
 *      paste the Web app URL and the Read key (from the Settings tab), Test connection, then Save and share the list.
 *      Phones receive the sheet address when they join (join link or QR code). With the Admin key entered on the admin
 *      phone, each new list version is also kept here (v2.9), so phones that joined take it by themselves.
 *
 * Updating an existing sheet to this version: paste this file over the old code, Save, Run "setup" once (it only adds
 * what is missing), then Deploy → Manage deployments → pencil (Edit) → Version: New version → Deploy.
 * Do NOT use "New deployment" for an update: that makes a new URL and the phones would stop reading the sheet.
 *
 * Sites / tasks from your own data (optional): set "Tasks source tab" to the tab that lists them (e.g. Project Data) —
 * in this spreadsheet, or in another one given by "Tasks source" (its URL; the account that deploys this script must be
 * able to open it). Columns are found by their header names (see the "Column: …" settings; blank = guess from common
 * names). A row may name several vendors ("NOKIA , HUAXIN"): each of them gets it. Rows without a category are sites
 * the user picks when making a project (the user then chooses Survey / PAT / Defect cleanup / FAT).
 *
 * Region and Territory (v2.25): the columns "Region" (NLZ, SLZ, NCR, VIS, MIN, or North Luzon, South Luzon, Metro Manila,
 * Visayas, Mindanao) and "Territory" (T1 … T8, or Territory 1 …) of that tab are read (see "Column: Region" and
 * "Column: Territory"; blank = found by their header). Each user ticks their regions and territories in G-eSAA (Your
 * details); the phone sends them and gets only the rows in those regions and territories. A row with a blank Region or
 * Territory goes to everyone. v2.27: a user (G-eSAA 2.27 or later) with no region or no territory ticked gets no site at all.
 * This only narrows the list (the company split above is unchanged).
 *
 * Admin users (v2.28): the tab "Admin users" lists each admin / inspector of the admin company: Email, Name, Company ID no.,
 * Mobile and Job (PAT/FAT inspector, As-Plan approver, Audit approver, As-Built approver; several in one cell are fine).
 * The admin phone reads it (with the Admin key) and puts the emails and jobs in the signed company list when it is saved:
 * the job decides who may approve which completed task on site (the approval QR code). "KMZ password" in Settings locks the
 * shared PAT / cleanup / FAT KMZ files.
 * The companies can come from a tab with an Authorization column (e.g. Company List: GLOBE = ADMIN): ADMIN companies see
 * every row. Run "testSource" from the editor to see what the phones will get, per company, in the execution log.
 *
 * Plan template (v2.32): the phones get the company plan template (the prepared seed .dxf made from the AutoCAD template)
 * through this sheet, in one tap, on the website as well as in the Android app. The file stays on Google Drive, shared
 * "Anyone with the link"; its link is the one the admin phone saves in Administration → Plan drawing template and shares
 * with the company list (or, instead, put the link in Settings → "Plan template"). Only that one file is ever sent, and only
 * to phones with the Read key or a company key. Updating to v2.32 asks for one new permission, "Connect to an external
 * service": the script downloads the template from its Drive link (it does not get access to your Drive).
 *
 * Company logos (v2.34): a user of a company (with its company key) sets the company's logo in G-eSAA (Export → AutoCAD ·
 * DXF → Add company logo); it is kept in the tab "Logos" (Company, Updated, Type, Picture as text) and every phone of that company
 * gets it, for the title block of its plan drawings. The admin phone (Admin key) may set any company's logo. Delete a row to
 * remove a logo. Nothing new to allow when updating: the logos stay in this spreadsheet.
 *
 * Site details (v2.41): with each site the phones get the columns between Territory and OSP VENDOR (the vendor column, see
 * "Column: Contractor") of the sites tab, in their order (e.g. Project Name, Serial Number, PLA ID, Site Name): G-eSAA shows them in
 * New project and Project details (the user may correct them there, on the phone only; nothing is written back to this sheet) and puts
 * them on the plan drawing's title blocks and the reports.
 *
 * Invites for several companies (v2.41): the admin phone (with the Admin key) makes one invite for one or more companies; it is kept in
 * the tab "Invites" (Code, Companies, Made, Valid until, Active, Uses, Max uses, Made by). A new user who opens it chooses one of its
 * companies the first time (it cannot be changed afterwards); the phone then asks this sheet for that company's key (CompanyKeys) with
 * the invite's code, and from then on reads with it, like a phone that joined with a company key. Every key handed out is written in
 * "Invite log" (time, code, company, name, mobile, email). An invite works 14 days and at most 50 times (change Valid until or Max
 * uses in its row); set Active to No to stop it at once. Anyone who has an invite can choose any of ITS companies: make one invite per
 * company when that matters, and send each only to the people it is for. Updating to v2.41 needs nothing new to allow.
 *
 * Invite a vendor (v2.42): Settings → Invite a vendor on the admin phone makes such an invite for the vendor companies only (the admin
 * companies, those with "admin" in the Companies tab's access column, are not offered): one vendor, several, or "any vendor" — kept
 * here as "* (any vendor)": any company of the Companies tab that is not an admin company, checked when the invite is used, so a vendor
 * added later can use it too (its key must be in CompanyKeys: run makeCompanyKeys after adding companies). Admin staff get their own
 * invite (Settings → Invite admin staff). Updating to v2.42: paste this file, Save, Deploy → Manage deployments → Edit → New version.
 *
 * v2.42.4 (safety fixes; update the same way): an any-vendor invite no longer hands out the key of a company that sees all tasks
 * (the admin company); an invite's companies are kept apart with " | " so a name with "/", "&" or "and" in it is matched whole; a second
 * admin phone can no longer replace a saved list version with a different list of the same version.
 *
 * v2.42.5: the list's admin key (encrypted with the admin PIN) is no longer inside the list. The admin phone sends it with each
 * list version; the sheet keeps it beside the list and gives it only to the admin phone (Admin key) and to phones reading with the
 * company key of a company that sees all tasks (the admin company's staff), never with the Read key alone.
 *
 * v2.42.6 (update the same way; nothing new to allow):
 *   Short links: an invite this sheet keeps is sent as a short link (…#i=…) that names only this sheet, the invite's code and the
 *   list's key; the new phone reads the invite's companies and the company list from here with the code (the Read key is no longer in
 *   the link). A user with a company key can make such an invite for their own company (Invite a coworker); it is kept in the Invites
 *   tab like the admin's, and stops when that company's key is replaced. "Move to another phone" keeps the user's details here for
 *   6 hours (Google's cache, not a tab) and the link names only its code; it works for 10 minutes after it is first opened.
 *   Credits: the tab "Credits" (Email, Company, Credits (m), Unlimited, Used (m), Balance (m), Last export, Notes) and "Credit log".
 *   With Settings → "Credits" = Yes, a vendor user needs credits for Export → KMZ and DXF of a survey (and the KMZ inside its
 *   completion report): 1 credit = 1 m of the project's route (the linked spans, but at least the shortest line joining all its poles),
 *   charged once per project: exporting again is free, a longer route is charged only for the new metres. Users of the admin company
 *   (Companies that see all tasks, ADMIN in the Companies tab) never need credits. Unlimited = Yes (or a date: unlimited until that day)
 *   for beta testers and trials (a date as 2026-12-31). A new email is added by itself with "Free credits for a new user (m)" (Settings, default 0). Where
 *   the sheet uses company keys, an email counts only with its own company's key (the Company column; filled in at first use).
 *   Raise "Credits (m)" to top up; Balance = Credits − Used. A phone without internet may export once more and is charged at its
 *   next sync (the balance may go below zero; then exports stop until topped up). Every charge is in "Credit log".
 *
 * v2.42.7 (update the same way): with Credits = Yes, each user of G-eSAA 2.42.6 or later is added to the Credits tab at their first sync
 *   (before, only at their first export), with "Free credits for a new user (m)". Run "addCreditUsers" once from the editor to add the
 *   vendor users the Invite log already lists (also those still on an older G-eSAA, which does not send its email). The phones show
 *   the balance in Settings, under Your details; a user unlimited until a date sees that date. The admin phone (Admin key) manages the
 *   credits itself: Settings → User credits lists the users and adds credits, sets a balance, or makes a user unlimited (or until a date)
 *   or limited again; each change is written in the Credit log with who made it.
 *
 * v2.42.12 (update the same way; nothing new to allow): the CSE Lead of the plan's title blocks. Add a tab named "CSE LEAD" with the
 *   columns "Territory" and "Full Name" (one row per territory: T1 … T8, or Territory 1 …, as in Project Data; several rows for one
 *   territory: their names together). It is looked for in the spreadsheet of the sites (Tasks source), then in this one; another tab
 *   name can be set in Settings → "CSE LEAD tab". At each sync the phones get the list and write the name of the project's territory
 *   (Project Data → Territory) as CSE Lead in every title block of the plan. Run "testCseLeads" from the editor to see what they get.
 *
 * v2.42.18 (update: paste this file, Save, choose "setup" and Run it once: it asks for one new permission, "Send email as you";
 *   then Deploy → Manage deployments → pencil (Edit) → Version: New version → Deploy):
 *   Adding a GLOBE (admin company) user: add a row for them to the Admin users tab (Email, Name, Company ID no., Mobile, Job). On their
 *   phone the user chooses GLOBE in Your details and taps Save: this sheet emails a 6-digit code to that address, only when the
 *   address is on the tab (the code works 10 minutes, 5 tries; at most 3 codes per address in 10 minutes). With the code the phone
 *   gets that row only, never the list, and a token; at each refresh it gets the row again, so the jobs follow the tab, and deleting
 *   the row removes GLOBE from that phone. No admin phone and no new company list are needed. The emails go out from the account that
 *   deployed this script (Google's daily email limit applies: about 100 a day for a gmail.com account). Run "testAdminMail" from the
 *   editor to check that email works (it sends a test email to you). Run "resetAdminTokens" to make every such phone verify again.
 *   Site required: Settings → "Site required" = Yes: a new Survey or PAT must use a site of this sheet (users cannot type a name of
 *   their own); No: they may. Every phone follows it at its next refresh; the admin phone only shows it. Blank: the company list's
 *   setting (the admin phone's switch before v2.42.18).
 *
 * v2.43 (beta): Coordinator / Field Partner teams and the contractor mailboxes. setup adds three tabs (headers in row 1; you may edit
 *   them by hand: the sheet wins; the columns are found by their header names, so you may move them, but keep the header names):
 *   Team (Company, Email, Name, Role, Regions, Updated): each user's role in their company, set in G-eSAA (Your details → My role):
 *     Coordinator, Field Partner or On my own (blank = On my own).
 *   TeamLinks (Company, Coordinator email, Member email, Status, Updated): a user asks to join a Coordinator's team (asked); the
 *     Coordinator accepts (in) or declines (declined) and may remove them (removed); the member may leave (left). One row per company,
 *     coordinator and member, updated in place.
 *   Mailboxes (Company, Web app address, Key, Set up by, Google account, Checked, Status): one row per company: the contractor's own
 *     mailbox script (a copy of the master mailbox script, in a Coordinator's Google account) where the team's phones leave their files;
 *     Key is the team key the phones send to it. Only a Coordinator, and the members a Coordinator accepted (status in), whose email is
 *     confirmed, get the address and the key; the others only learn that there is one. Delete the row to stop handing it out.
 *   Settings → "Mailbox script link" (added by setup, blank at first): the link to the master mailbox script that coordinators copy;
 *     the phones get it with their team.
 *   Every team request needs the company key, so a company sees only its own rows. A change also needs a confirmed email: the phone
 *   asks for a 6-digit code that this sheet emails to that address (as for the admin users of v2.42.18, but any address may ask: the
 *   code works 10 minutes, 5 tries, at most 3 codes per address in 10 minutes). Run "resetTeamTokens" to make every phone confirm its
 *   email again.
 *
 * v2.43.1: Team is switched on per company, and is OFF unless you turn it on (update: paste this file, Save, Run "setup" once: it adds
 *   the column; nothing new to allow; then Deploy → Manage deployments → pencil (Edit) → Version: New version → Deploy).
 *   CompanyKeys gets a 4th column, "Team (Yes / No)" (setup adds it to an existing tab without touching its rows). To switch Team on
 *   for a company, type Yes in that company's row; blank or No = off. The phones of that company show Settings → Team, Assign to and
 *   the team mailbox after their next sync (Sync, or opening the app); No hides them again at the next sync. Nothing on the phones is
 *   deleted: their projects, records, roles and teams stay, and come back as they were when the company is switched on again.
 *   While a company is off, every team request with its key (role, join, accept, the mailbox address and key…) answers "off".
 *   The Team, TeamLinks and Mailboxes rows of that company are kept. G-eSAA and G-eSAA Beta follow the same switch.
 *   G-eSAA 2.42.x and older get exactly the answers they got before (the switch is sent only to G-eSAA 2.43 or later).
 *
 * v2.43.2 (update the same way; nothing new to allow): coordinators are approved.
 *   The Team tab gets a column "Approved (Yes / No)". When it is added (by setup, or by the first team request after the update), every
 *   Coordinator already in the tab gets Yes: they keep working, and the run log lists them so you can check them. After that:
 *   - Anyone who picks Coordinator in G-eSAA is "asked for": until approved they work as On my own (no mailbox, no team).
 *   - You approve the first coordinator of a company: Yes in their row (the sheet wins), or from the admin phone (Settings →
 *     Administration → Team coordinators). Later ones may also be approved by an approved coordinator of that company (in G-eSAA).
 *     No = declined. To remove a coordinator: No (or delete their row). Someone who switches away from Coordinator must be approved again.
 *   - Only an approved coordinator, or a member "in" the team of an approved coordinator, gets the mailbox's address and key; only an
 *     approved coordinator may set up the mailbox or change its key.
 *   - The team answer gives names and emails only to a confirmed email.
 *   - Email codes for teams: at most "Team codes per company per day" (Settings, default 30) a day for each company, and none once the
 *     account has "Emails kept for admin codes" (default 20) or fewer emails left today: those stay for the admin users' codes.
 *   Deploying the beta (the users keep their version meanwhile): paste this file, Save, choose "setup" and Run it once (it only adds
 *   what is missing; nothing new to allow after v2.42.18), then Deploy → New deployment → type "Web app" (Execute as: Me, Who has
 *   access: Anyone) → Deploy: its URL is the beta address, for the beta phones only. This is the one case where New deployment is
 *   right: the users' deployment stays on its version (the new tabs do not disturb it), and its address does not change. To promote
 *   the beta: Deploy → Manage deployments → the users' deployment → pencil (Edit) → Version: the beta's version → Deploy. Never use
 *   New deployment for the users' address (see "Updating an existing sheet" above).
 *
 * v2.43.3 (update the same way; nothing new to allow): the electric coops and where they operate.
 *   setup adds the tab Coops: Coop | Region | Towns | Notes. One row per coop (or power company), e.g.
 *     DLPC | Region 11 | Davao City                 COTELCO | Region 12 | Kabacan, Matalam, Kidapawan City
 *   Region: pick it from the drop-down (NCR, CAR, Region 1 … Region 13, NIR, BARMM; Region XI or R11 work too). Towns: the cities and
 *   municipalities it serves, separated by commas ("City" / "City of" may be left out). Leave Towns blank for a coop known only by
 *   its region. G-eSAA 2.43.1 (beta 3.6) and later get the list at each sync: in an electric pole's record, the coops of the pole's
 *   town (from the road pack on the phone) come first, then the other coops of its region, then the rest. Every coop of the tab is
 *   offered on every phone. Older phones get exactly the answers they got before (2.42.x get nothing new; 2.43.0 ignores it).
 *
 * v2.43.4 (update the same way; nothing new to allow; run setup once more): the Coops tab as admins keep it, and the map packs' regions.
 *   Coops: the columns are found by their names (Coop, Region, Province, Town or Towns, Notes, Remarks), so both layouts work:
 *     one row per town:   DLPC | Region 11 | Davao del Sur | Davao City            (Province and Remarks may be left blank)
 *     one row per coop:   COTELCO | Region 12 | Kabacan, Matalam, Kidapawan City    (as in v2.43.3)
 *   Every row of a coop counts (all its towns), each town with its province (a San Isidro in Davao Oriental is not one in
 *   Davao del Norte). Remarks stay in the sheet. A coop of 2 regions: one row per town, each with its region.
 *   MapPacks: setup adds the column Region (E) with the same drop-down. G-eSAA beta 3.8 offers a pack where the phone has none for the
 *   area on its map: Region tells which area a pack is for (blank: the app reads it from the name, e.g. Roads · Davao Region).
 *   Several regions: separate them with commas. The answer also says the script's version (Settings → Online sheet shows it).
 *
 *   The tracker's GDRIVE LINK (the project's Drive folder): a cell may show the full address, linked text (Insert link), a
 *   HYPERLINK formula or a Drive chip with the folder's name: the script sends the address behind it (a chip: when Google gives its
 *   link to the script).
 *
 * v2.43.5 (update the same way; nothing new to allow; run setup once more: it adds the tab "User permissions" and the Settings row
 *   "User permissions", blank): what each user may do (G-eSAA 2.45.18 / beta 7.16; the owner: "Per user, the admin allows or blocks
 *   features ... allow also to be edit or update via the googlesheet. By default, they are only allow to do the survey and kmz export
 *   (includes project share and team mailbox)").
 *   The tab "User permissions": one row per user email; the columns (found by their header names: you may move them, keep the names)
 *     Email · Company · KMZ export · Plan drawing · Other exports · CEF plan · Drawing editing · Client templates · Team admin · Updated · Notes
 *   A feature cell: Yes (or TRUE, a ticked box) = allowed, No (or FALSE) = blocked, blank = as the admin phone set it (Administration →
 *   User permissions, saved with the company list), else what a user not listed has. Survey (records,
 *   map, photos, backup) is always allowed and has no column. A user not listed (or a blank cell) has KMZ export (the Google Earth map,
 *   project share and the team mailbox) and nothing else. Admin users (the admin phone, and the admin company's staff: the Admin users
 *   tab) always have everything, whatever their row says.
 *   Settings → "User permissions": Yes = the phones follow the tab; No = every user has every feature, as before; blank (as setup adds it) =
 *   as the admin phone set it (Administration → User permissions → Limit what users may do; off until turned on there). The admin phone
 *   writes Yes or No here when it changes that switch.
 *   Each phone of G-eSAA 2.45.18 or later gets its own row at each sync (by the email in Your details; with company keys, a row whose
 *   Company is another company's does not count for it) and keeps it for use without signal; where the sheet says Yes or No it wins over
 *   the company list (a blank cell or no row: the list). With "User permissions" = Yes, a user not
 *   in the tab yet is added at their first sync (Email, Company, the feature cells blank), so you see everyone here and can allow features
 *   by typing Yes. The admin phone (Admin key) gets the whole tab for Administration → User permissions; what it changes there is written
 *   back to the tab (Updated: when). Edits typed in the tab reach the phones at their next sync (the sheet wins). Run "testPermissions"
 *   from the editor to see, in the execution log, what each user gets. G-eSAA 2.45.17 and older get exactly the answers they got before
 *   (only the script's version says 2.43.5).
 *
 * v2.43.6 (update the same way; nothing new to allow; run setup once more: it adds the Settings row "CEF template", blank): the
 *   company CEF template (G-eSAA templates; the owner: "yes i want the CEF to be a dxf template same as the asplan" and "Iwant this to
 *   be the standard for all my clients"). Every CEF plan of the app is printed on the company's CEF template, a DXF made from the app's
 *   generic one (Plan style › Template › CEF template › Download it) and edited in AutoCAD. Put it on Google Drive (shared: Anyone with
 *   the link) and its link in the admin phone's Administration → CEF plan template (it goes with the company list), or in Settings →
 *   "CEF template" here. The phones get it through this sheet as they get the plan template (cefseed=1): only that one file, only to
 *   phones with the Read key or a company key. Older apps get the answers they got before, and one field more in the list's answer when a
 *   CEF template is set (cefSeed, its Drive id), which they do not read; they never ask for the CEF template itself.
 *
 * v2.43.7 (update the same way; run setup once more: it now asks to allow Google Drive, and makes the folder "G-eSAA templates" in
 *   your Drive): the plan templates published from the admin phone (G-eSAA stage 11, templates; the owner: "for the Asplan/Asbuilt and
 *   CEF templates ... put it on the admin settings only ... this should make that template sync in on each user to be use by them").
 *   In G-eSAA, Administration › Plan templates holds four templates: the as-plan / as-built (Geo) and the CEF plan, each Published (what
 *   every phone uses) and Testing (kept on the admin phone only). Publish sends the testing one here (the admin phone's Admin key, as for
 *   saving the company list): it is saved as a file in the folder "G-eSAA templates" of the Drive of the account that runs this script
 *   (not shared with anyone; a DXF up to about 10 MB), and Settings → "Plan template" (Geo) or "CEF template" (CEF) is set to its link, so
 *   the Settings row always shows the template the phones get. The template published before is kept in the folder, renamed
 *   "… (replaced <date>)": to go back, put its link in that Settings row (or publish it again from the admin phone).
 *   Which template the phones get: the newest one wins. A publish writes the Settings row; a new link sent by the admin phone with the
 *   company list (Administration › Plan templates › "or paste a Google Drive link") writes it too; a link you type in the Settings row
 *   yourself wins until the admin phone sends another. The phones get the file as before (dxfseed=1, cefseed=1): read from your Drive by
 *   this script (no "Anyone with the link" sharing needed; a link to someone else's file shared with anyone with the link still works).
 *   Older apps (G-eSAA 2.45.18 and older) get the published as-plan template through the same request as today; every other answer
 *   is the same as v2.43.6's (only the script's version says 2.43.7).
 *
 * v2.43.8 (update the same way; nothing new to allow; run setup once more: it adds the Settings row "Google sign-in Client ID", blank): the
 *   team setup made simpler (G-eSAA beta 7.24; the owner: "can you make team mailbox setup more simple?").
 *   Sign in with Google (the owner: "allow the app to verify the email without the code being sent"): users confirm their email by signing
 *   in with Google instead of typing an emailed code. Make a Client ID once in Google Cloud (README: Sign in with Google: a project, the
 *   OAuth consent screen, Credentials → OAuth client ID → Web application, the app's website as an Authorised JavaScript origin) and put
 *   it in Settings → "Google sign-in Client ID" (or Administration → Online Google Sheet in the app). The phone opens the sign-in page of
 *   the app's website in the phone's own browser (Google does not allow signing in inside an app) with a one-time number (nonce); the page
 *   sends Google's ID token here (gsignin); this script asks Google whether the token is real (tokeninfo: made for this Client ID, the
 *   email verified, the same nonce inside) and keeps nonce → email for 10 minutes; the phone asks with its nonce (gcheck) and is confirmed:
 *   the team's confirmed email, and an admin user's row (Admin users) as the emailed code gives it. No email is sent. Blank Client ID: the
 *   emailed codes as before (they also stay for users without a Google account).
 *   Coordinator and Field partner links (the owner: "a link from coordinator can select either coordinator or field partner while link
 *   for field partner only automatically select field partner"): the admin phone's Administration → Team coordinators makes, per company,
 *   a Coordinator link (who joins with it chooses Coordinator, approved at once, or Field partner) and a Field partner link (Field partner).
 *   A new field partner asks to join the team of the company's main coordinator (who accepts it, as before).
 *   They are invites (Invites tab) with a column "Role (Coordinator / Field partner)" (added with the first such link); an approved
 *   coordinator's own Field partner link (Settings → Team) puts who joins with it in their team at once ("Field partner (team of …)").
 *   The role is applied when the new user confirms their email.
 *   The first user (the owner: "First company user will be the company Coordinator"): in a company with Team on and no approved coordinator,
 *   the first new user who confirms their email (without a Field partner link) becomes its Coordinator, approved. The company's main
 *   coordinator is written in CompanyKeys → "Coordinator (email)" (a column added the first time). To replace a coordinator (the owner:
 *   "Allow the Globe as supper admin, replacing the coordinator as necessary via the googlesheet"): type the new one's email over it; at the
 *   company's next team request the new one is Coordinator (approved; a row added if they have none yet), the one before becomes a Field
 *   Partner in the new one's team and their field partners move to the new one. Administration → Team coordinators → Replace does the same.
 *   Coordinators manage their team's features (the owner: "allow coordinator to act as the admin of their team ... a permission select
 *   (multi-selection) based on the features each users need"): Settings → Team lists their company's users with a chip per feature
 *   (User permissions); a change is written to that user's row of the tab User permissions, with "Set by" (a column added the first time):
 *   the coordinator's email. What a coordinator may give is set per company by a row of that tab with Email "*" and the company's name
 *   (Administration → Team coordinators → "Coordinators may give"): a feature with No there is never given by a coordinator (a coordinator's
 *   Yes counts as No while the company's row says No); blank or Yes: they may. The admin sees every row and overrides it: a row the admin
 *   phone writes (Administration → User permissions) gets Set by "admin" and a coordinator can no longer change it (× in Administration
 *   gives it back); a row with a feature typed by hand and Set by blank is the admin's too; type "admin" in Set by to take a coordinator's
 *   row over. Older apps (team version 2) get exactly the answers they got before (only the script's version says 2.43.8).
 *
 * v2.43.9 (update the same way: paste this file, Save, then Deploy → Manage deployments → pencil (Edit) → Version: New version → Deploy;
 *   nothing new to allow, nothing new in the tabs; running setup again is not needed): a coordinator makes a teammate a coordinator
 *   (G-eSAA beta 7.27; the owner: "Allow the coordinator to be the only one to change its teammates role from field to coordinator").
 *   In G-eSAA, Settings → Team → My field partners → Make coordinator: the request teamPromote (an approved coordinator, with a confirmed
 *   email) makes a field partner who is in that coordinator's team a Coordinator of the company, approved at once (Team tab: Role
 *   Coordinator, Approved Yes); they leave the teams they were in (TeamLinks: left) and start their own. The company's main coordinator
 *   (CompanyKeys → Coordinator) stays as it is. Every other answer is the same as v2.43.8's (only the script's version says 2.43.9).
 *
 * v2.43.10 (G-eSAA beta 7.59; update: paste this file, Save, choose "setup" and Run it once: it adds the tab Lists and the Invites column
 *   "Made by name", and changes nothing else; nothing new to allow; then Deploy → Manage deployments → pencil (Edit) → Version: New version →
 *   Deploy): invites that end and can be stopped in the app, and the dropdown lists kept in this sheet.
 *   Invites: one kind of invite for joining (the short …#i= link and its QR code). An invite works 1 to 30 days (7 unless the app asks
 *   otherwise) and at most 50 times, as before. The Invites tab gets a last column "Made by name" (Made by keeps the email). Where the sheet
 *   does not use company keys, a user of a company of the Companies tab (not an admin company) makes an invite for their own company with the
 *   Read key (Invite a coworker); the Admin key makes invites for any company without needing company keys; with company keys, as before.
 *   The short link's answer also says who made the invite (their name, never the email), when it ends and how many joined; an invite that
 *   was stopped, has ended or is used up says so. A new phone that joins a sheet without company keys gets the Read key with its invite, and
 *   is written in the Invite log as before. In the app: the admin's People and invites lists the open invites and who joined lately
 *   (listInvites, Admin key); a user sees the invites they made (listInvites with their key and email); the maker or an admin stops one
 *   (stopInvite: Active becomes No, the same as typing No in the tab).
 *   Lists (the dropdown choices of the phones' forms): setup adds the tab Lists with one column per list and its name in row 1 (Pole owner,
 *   Clamp size, Pole height, Pole class, ODF size, Connector, Closure, Pole details, Arm type, Guying, Inspection types, Extra pole
 *   prefixes, then the deficiency checklist: Deficiency: Pole, Deficiency: Cable / strand, Deficiency: MLoop, Deficiency: NAP, Deficiency:
 *   Closure, Deficiency: ODF, Deficiency: ODC, Deficiency: Rack, Deficiency: Other); a Lists tab that is there is left as it is. One choice
 *   per row; blank cells and repeats are dropped; at most 100 choices of 60 characters per list, but 10 inspection types of 60 characters,
 *   20 extra pole prefixes (each "PLDT PLDT pole": the prefix, 2 to 6 letters, then a name) and, for the deficiency checklist, 20
 *   categories (a column "Deficiency: <category>" each; a new category adds a column) of 60 defects of 120 characters; an empty column: the
 *   phones use the company list's choices, or the built-in ones. Every phone that reads this sheet with G-eSAA beta 7.59 or later gets the
 *   lists at its next sync (only when they changed); a column whose name is no list's is ignored (the admin phone says so). The admin phone
 *   may write the lists the phones use now into the tab (putLists, Admin key). Whoever can edit this sheet changes the choices on every
 *   phone: keep it shared with admins only.
 *   In the Invites, Invite log and Lists tabs, every name, email, company and choice a phone sends is written as text (a value that starts
 *   with =, +, -, @ or a tab gets a ' in front). Apps before beta 7.59 get the answers they got before (only the script's version says
 *   2.43.10), except that an admin's invite on a sheet without company keys is no longer refused.
 *
 * v2.43.11 (17 Dec 2026, for G-eSAA 2.45.60 / beta 7.59 and later; no app change): the script opens the sheet by its ID (SHEET_ID, near the top of the code) instead of the sheet it is
 *   attached to, so it can also run as a standalone script (script.google.com → New project) in another Google account, deployed with
 *   Who has access: Anyone (a company Google Workspace may offer only "Only myself" or "Anyone within <company>"; the phones' requests
 *   carry no sign-in, so they need Anyone). That account must be able to edit the sheet (shared with it as Editor), or the script answers
 *   "cannot open the sheet". SHEET_ID left blank: the sheet the script is attached to, as before. Every answer is the same as v2.43.10's
 *   (only the script's version says 2.43.11); nothing new to set up.
 *   Update in the same script: paste this file, Save, Deploy → Manage deployments → pencil (Edit) → Version: New version → Deploy (the
 *   address stays). Move to a standalone script in another account: share the sheet with that account (Editor); there: New project,
 *   paste this file, check SHEET_ID, Save, choose "setup" and Run it once (allow the permissions: the sheet, Drive, email, outside
 *   requests), then Deploy → New deployment → Web app, Execute as: Me, Who has access: Anyone. That is a new web app address: the phones
 *   need it. What the old script kept for itself (its Script properties) does not move with it: from the admin phone, send the company
 *   list again (Admin settings › Send to all phones) and publish the plan templates again; admin phones and team users confirm their
 *   email again. In a standalone script onEdit does not run when a project name is typed in Tasks: the Task ID is filled in the next
 *   time a phone reads the tab, as it already was for rows pasted in.
 *
 * v2.43.12 (17 Dec 2026, for G-eSAA 2.45.61 / beta 7.60 and later): TomTom satellite close-ups. The app's Satellite map is Esri, with TomTom's
 *   close-ups where Esri has no tiles at that zoom. TomTom is OFF until the admin turns it on here. Run "setup" once: it adds, blank, the Settings
 *   rows "TomTom satellite" (Yes / No; blank = No), "TomTom key" (your free TomTom key: never add a card, never buy a Prepaid Package),
 *   "TomTom from zoom" (blank = 15), "Esri ends at zoom (if Esri's tile map can't be read)" (blank = 19), "TomTom satellite tiles a day per
 *   phone" (blank = 300), "TomTom roads tiles a day per phone" (blank = 150), "TomTom satellite tiles a month (all phones)" (blank = 180000)
 *   and "TomTom roads tiles a month (all phones)" (blank = 180000), and the tab "Map use" (Date (UTC), Email, Satellite, Roads, Other,
 *   Updated): each phone's TomTom tiles a day, sent at its sync. A read of the app of beta 7.60 or later (it asks with tt=1) gets the TomTom
 *   settings and this month's totals of all phones; the key only when "TomTom satellite" is Yes, in that read's answer and nowhere else (never
 *   in the company list, an invite, a credit or any other answer). Older apps ask nothing and get nothing new. The phones count what they
 *   ask, stop at the caps (a day per phone; a month for all phones: this tab's month totals plus what a phone has not sent yet) and pause
 *   when TomTom refuses the key or its free use is used up.
 *   Update: paste this file, Save, choose "setup" and Run it once (it adds the rows and the tab; nothing else changes), then Deploy →
 *   Manage deployments → pencil (Edit) → Version: New version → Deploy (the address stays).
 *
 * Company keys (v2.10, recommended): run "makeCompanyKeys" once. Each company gets a short key (e.g. 7KQ4-MX2P-9TRW) in the
 * CompanyKeys tab. A new user types only that key in PoleCam (or scans a coworker's invite QR code): the key tells the
 * sheet which company the user belongs to, the phone gets that company's sites and the signed company list, and the
 * company is fixed on that phone. Phones that read with a company key do not need the Read key, and only companies with
 * "Sees all tasks: Yes" (the admin company) receive the list of company names.
 *
 * Task progress (v2.11): the sites tab gets the columns Survey Start Date, Survey Completion Date, PAT Date, FAT Date and
 * Status (setup adds the ones that are missing). PoleCam writes the dates when a user sets the survey start date or marks a
 * task complete (completion report). Only phones with a company key (their own sites only) or the admin phone may write,
 * and only these date columns. Status is a formula: For Survey, Ongoing Survey, LLD Creation, PAT Done, FAT Done.
 *
 * Who sees which tasks: every phone sends its company. A phone gets the tasks of its own company (and rows with no
 * company, when "Blank company = everyone" is Yes). Companies in "Companies that see all tasks" (the admin company,
 * e.g. Globe Telecom) and the admin phone get all tasks. For a strict split, run "makeCompanyKeys": each company gets
 * its own key in the CompanyKeys tab, and from then on a phone needs its company's key (Settings → Administration →
 * Company access key in the app) to read any task. Without company keys the split relies on the company each phone
 * reports, which someone who knows the Read key could change.
 *
 * Nothing is written by the phones except, from admin phones with the Admin key: company names (CSV import in the app),
 * the MapPacks rows (Administration → Offline map packs) and the latest signed company list (kept in the script's
 * properties, not in a tab; phones check its signature). No photos or survey data come here.
 */

var TABS = {
  Settings: [['Setting', 'Value', 'Notes']],
  Companies: [['Company']],
  Tasks: [['Task ID', 'Project name', 'Category (Survey / PAT / Defect cleanup / FAT)', 'Site / cluster', 'Contractor', 'Globe representative',
    'For company (blank = everyone)', 'Status (Active / Closed)', 'Notes']],
  MapPacks: [['Name', 'Google Drive link (shared: Anyone with the link)', 'Size (MB)', 'Notes', 'Region']], // v2.43.4: Region
  CompanyKeys: [['Company', 'Key (give it only to that company)', 'Sees all tasks (Yes / No)', 'Team (Yes / No)']], // v2.43.1: Team per company (blank = No)
  'Admin users': [['Email', 'Name', 'Company ID no.', 'Mobile', 'Job (PAT/FAT inspector, As-Plan approver, Audit approver, As-Built approver)']], // v2.28
  Logos: [['Company', 'Updated', 'Type', 'Picture (base64, set from G-eSAA)']], // v2.34
  Invites: [['Code', 'Companies (comma-separated)', 'Made', 'Valid until', 'Active (Yes / No)', 'Uses', 'Max uses', 'Made by']], // v2.41
  'Invite log': [['Time', 'Code', 'Company', 'Name', 'Mobile', 'Email']], // v2.41
  Credits: [['Email', 'Company', 'Credits (m)', 'Unlimited (Yes / No / until date)', 'Used (m)', 'Balance (m)', 'Last export', 'Notes']], // v2.42.6
  'Credit log': [['Time', 'Email', 'Company', 'Project', 'Project key', 'Route (m)', 'Charged (m)', 'Export', 'Balance after (m)']], // v2.42.6
  Team: [['Company', 'Email', 'Name', 'Role', 'Regions', 'Updated', 'Approved (Yes / No)']], // v2.43 (columns found by header: TEAM_COLS); v2.43.2: Approved
  TeamLinks: [['Company', 'Coordinator email', 'Member email', 'Status', 'Updated']], // v2.43
  Mailboxes: [['Company', 'Web app address', 'Key', 'Set up by', 'Google account', 'Checked', 'Status']], // v2.43
  Coops: [['Coop', 'Region', 'Province', 'Town', 'Notes', 'Remarks']], // v2.43.3: the electric coops and where they operate (v2.43.4: one row per town)
  'User permissions': [['Email', 'Company', 'KMZ export', 'Plan drawing', 'Other exports', 'CEF plan', 'Drawing editing', 'Client templates', 'Team admin', 'Updated', 'Notes']], // v2.43.5 (User permissions)
  'Map use': [['Date (UTC)', 'Email', 'Satellite tiles', 'Roads tiles', 'Other', 'Updated']], // v2.43.12: each phone's TomTom requests a day (sent at its sync)
  'Admin phones': [['Phone', 'Email', 'Pass (scrambled)', 'Approval key', 'Name', 'Confirmed', 'Last seen', 'Active (Yes / No)']], // v2.43.13: each phone of an admin who confirmed their email there
  'Plan styles': [['Company', 'Updated', 'Set by', 'Style (set from G-eSAA)']], // v2.43.13: a vendor's plan style, set by its coordinator
  Rules: [['Item', 'Value (set from G-eSAA)', 'Version', 'Changed by', 'Phone', 'When']], // v2.43.13: the rules and looks the admins change in the app
  Changes: [['When', 'Item', 'Value before', 'Changed by', 'Phone', 'Version']], // v2.43.13: the last 200 of those changes
  Lists: [['Pole owner', 'Clamp size', 'Pole height', 'Pole class', 'ODF size', 'Connector', 'Closure', 'Pole details', 'Arm type', 'Guying', 'Inspection types',
    'Extra pole prefixes', 'Deficiency: Pole', 'Deficiency: Cable / strand', 'Deficiency: MLoop', 'Deficiency: NAP', 'Deficiency: Closure', 'Deficiency: ODF',
    'Deficiency: ODC', 'Deficiency: Rack', 'Deficiency: Other']], // v2.43.10: the dropdown lists (LIST_DEFS), then one column per category of the deficiency checklist (DEF_*)
};
/** v2.43.10: the lists of the Lists tab: the app's name of each, its column name (row 1), other names read the same (compared without
    case, spaces or punctuation, singular or plural), and, where the app keeps fewer, how many choices of how many characters (else
    LIST_MAX of LIST_LEN): the inspection types as the company list keeps them (10 of 60: the printed form has room for no more), the
    extra pole prefixes 20 (one per cell: the prefix, 2 to 6 letters, then a name; the app reads them). */
var LIST_DEFS = [['owner', 'Pole owner', ['owner', 'pole owners']], ['clamp', 'Clamp size', ['clamp', 'clamps']], ['height', 'Pole height', ['height', 'new globe pole size', 'pole size']],
  ['cls', 'Pole class', ['class', 'new globe pole class']], ['odf', 'ODF size', ['odf']], ['conn', 'Connector', ['odf connector', 'connector type']], ['clo', 'Closure', ['closure size']],
  ['details', 'Pole details', ['detail', 'pole detail item', 'what else is on the pole']], ['arm', 'Arm type', ['arm', 'new arm']], ['guy', 'Guying', ['guy', 'guy type']],
  ['insp', 'Inspection types', ['inspection type', 'type of inspection', 'types of inspection'], 10, 60], ['prefix', 'Extra pole prefixes', ['extra pole prefix', 'pole prefix', 'pole prefixes', 'prefix'], 20, 60]];
var LIST_MAX = 100, LIST_LEN = 60; // the choices of one list, the characters of one choice
/** v2.43.10: the deficiency checklist: a column "Deficiency: <category>" per category (also "Deficiencies", "Defect" or "Defects", then a
    colon or a dash), its defects one per row; as the company list keeps it: at most 20 categories (names of 40 characters), 60 defects of
    120 characters each. */
var DEF_MAX = 60, DEF_LEN = 120, DEF_CATS = 20, DEF_CAT_LEN = 40;
var INV_NAME = 'Made by name'; // v2.43.10: the Invites column with the name of who made the invite (Made by keeps the email)
/** v2.43.3: the regions offered in the Coops tab (the names G-eSAA shows; Region XI, R11 or Davao Region are read the same). */
var COOP_REGIONS = ['NCR', 'CAR', 'Region 1', 'Region 2', 'Region 3', 'Region 4A', 'Region 4B', 'Region 5', 'Region 6', 'NIR', 'Region 7', 'Region 8',
  'Region 9', 'Region 10', 'Region 11', 'Region 12', 'Region 13', 'BARMM'];
var CATEGORIES = ['Survey', 'PAT', 'Defect cleanup', 'FAT'];
/** v2.43.11: the ID of the Google Sheet this script reads and writes (the part of its address between /d/ and /edit). The script opens
    it by this ID, so it also runs as a standalone script in another Google account (that account must be able to edit the sheet).
    Blank: the sheet the script is attached to (Extensions → Apps Script), as before v2.43.11. */
var SHEET_ID = '';
var BOOK_ = null; // (the sheet, opened once per request)
/** v2.43.11: the sheet: opened by SHEET_ID, else the one the script is attached to. Every part of the script reads the sheet through this. */
function book_() {
  if (BOOK_) return BOOK_;
  var id = String(SHEET_ID || '').trim();
  if (!id) return SpreadsheetApp.getActiveSpreadsheet();
  try { BOOK_ = SpreadsheetApp.openById(id); }
  catch (err) { throw new Error('This script cannot open the sheet ' + id + ' (SHEET_ID): share the sheet with the Google account that runs the script (Editor), or correct SHEET_ID. ' + (err && err.message || err)); }
  return BOOK_;
}
/** v2.43.4: this script's version, in the answer to G-eSAA 2.43 and later. */
var SCRIPT_VER = '2.43.13'; // (v2.43.13: links of 30 minutes by role, admin phones, rules and looks kept in the sheet) (v2.43.12: TomTom satellite close-ups: the Settings rows, the Map use tab) (v2.43.11: the sheet opened by its ID, SHEET_ID) (v2.43.10: invites that end and can be stopped in the app, the Lists tab) (v2.43.9: teamPromote, a coordinator makes a teammate a coordinator) v2.43.5: User permissions; v2.43.6: the CEF template; v2.43.7: the templates published from the admin phone; v2.43.8: team setup (Sign in with Google, role links, coordinators' features)
var FIELDS = ['Task ID', 'Project', 'Category', 'Site', 'Contractor', 'Company', 'Globe representative', 'Status', 'Notes', 'Link',
  'Survey Start Date', 'Survey Completion Date', 'PAT Date', 'FAT Date', 'Region', 'Territory'];
/** The dates PoleCam writes back (v2.11), and the column each one goes to. */
var PROGRESS = { surveyStart: 'Survey Start Date', surveyDone: 'Survey Completion Date', pat: 'PAT Date', fat: 'FAT Date' };
/** Header names tried when a "Column: …" setting is blank (compared without case, spaces or punctuation). */
var GUESS = {
  'Task ID': ['task id', 'osp build id', 'build id', 'id', 'task no', 'task number', 'reference', 'ref no'],
  'Project': ['searchring name site name segment name', 'site name', 'segment name', 'searchring name', 'project name', 'project', 'cluster name', 'cluster', 'job name', 'job', 'facility name', 'nap id', 'nap'],
  'Category': ['category', 'category survey pat defect cleanup fat', 'task type', 'activity', 'stage', 'task'],
  'Site': ['pla id', 'site cluster', 'site id', 'site code', 'site', 'cluster code', 'location', 'area', 'barangay', 'municipality'],
  'Contractor': ['osp vendor', 'contractor', 'vendor', 'vendor name', 'contractor name', 'subcontractor', 'subcon'],
  'Company': ['for company blank everyone', 'for company', 'assigned company', 'assigned to', 'company', 'osp vendor', 'vendor', 'contractor'],
  'Globe representative': ['globe representative', 'globe rep', 'globe engineer', 'field engineer', 'engineer'],
  'Status': ['status active closed', 'status', 'task status', 'acceptance status', 'state'],
  'Notes': ['notes', 'remarks', 'remark', 'comments', 'comment'],
  'Link': ['gdrive link', 'google drive link', 'drive link', 'drive folder', 'folder link', 'folder', 'link'],
  'Survey Start Date': ['survey start date', 'survey start', 'survey date started'],
  'Survey Completion Date': ['survey completion date', 'survey completed date', 'survey complete date', 'survey end date', 'survey completed'],
  'PAT Date': ['pat date', 'pat completion date', 'pat done date'],
  'FAT Date': ['fat date', 'fat completion date', 'fat done date'],
  'Region': ['region', 'region name', 'geo region'],
  'Territory': ['territory', 'territory name', 'terr'],
};
var DATA_TABS = ['Project Data', 'Projects', 'Sites'];         // a tab with this name is used for the sites / tasks
var COMPANY_TABS = ['Company List', 'Companies'];             // the first that exists lists the companies
var DEFAULT_SETTINGS = [
  ['List name', null, 'Shown in the app'],
  ['Read key', null, 'Phones need this to read the sheet. It travels inside the signed company list.'],
  ['Admin key', null, 'Only for admins: CSV import of companies, map packs, the company list and reading all tasks. Do not share.'],
  ['Companies that see all tasks', '', 'Comma-separated, e.g. Globe Telecom. Their phones get every task (used when there are no company keys).'],
  ['Blank company = everyone', 'Yes', 'Yes: a task with no company is shown to every company. No: only to companies that see all.'],
  ['Companies tab', '', 'Tab with the company names (and an optional Authorization column: ADMIN sees all). Blank = Company List, else Companies.'],
  ['Tasks source', '', 'Blank = this spreadsheet. Or the URL of another spreadsheet (your tracker).'],
  ['Tasks source tab', '', 'Tab with the sites / tasks, e.g. Project Data. Blank (and no Tasks source) = the Tasks tab.'],
  ['Header row', '1', 'Row number of the column headers in that tab.'],
  ['Only rows where', '', 'Optional filter, e.g.  Region = MIN  (header = value). Blank = all rows.'],
  ['Default category', '', 'Category when there is no category column or the cell is blank. Blank = the user chooses Survey, PAT, Defect cleanup or FAT.'],
  ['Show also', '', 'Other columns shown with each site in the app, comma-separated, e.g. Region, Territory, Project Name. Blank = all other columns; a dash (-) = none.'],
  ['Closed statuses', 'Closed, Done, Completed, Cancelled, Canceled, Accepted', 'Rows whose status starts with one of these are not sent.'],
  ['CEF template', '', 'v2.43.6: Google Drive link of the company CEF template (.dxf with a sheet CEF, shared: Anyone with the link). Blank = the link the admin phone shared with the company list. Phones download it through this sheet; none: the app\'s generic CEF template.'],
  ['Plan template', '', 'v2.32: Google Drive link of the prepared plan template (seed .dxf, shared: Anyone with the link). Blank = the link the admin phone shared with the company list. Phones download it through this sheet.'],
  ['Credits', 'No', 'v2.42.6: Yes = vendor users need credits (Credits tab) for KMZ and DXF exports of surveys: 1 credit = 1 m of route, charged once per project. The admin company never needs them.'],
  ['Free credits for a new user (m)', '0', 'v2.42.6: credits a new email gets when it first exports (it is added to the Credits tab by itself).'],
  ['Site required', '', 'v2.42.18: Yes = a new Survey or PAT must use a site of this sheet (users cannot type a name of their own); No = they may. Every phone follows it at its next refresh. Blank = the company list\'s setting.'],
  ['KMZ password', '', 'v2.28: the password that locks shared PAT / cleanup / FAT KMZ files (blank = the one saved in the company list). Every phone of the list gets it. Change it rarely: files locked with an older password still open while the company list keeps the old one.'],
  ['Mailbox script link', '', 'v2.43: the link to the master mailbox script that coordinators copy into their own Google account. The phones get it with their team (Your details → My role). Blank = none yet.'],
  ['Team codes per company per day', '30', 'v2.43.2: email codes for teams (confirming an email in Settings → Team): at most this many a day for each company.'],
  ['Emails kept for admin codes', '20', 'v2.43.2: team codes stop when this account has this many emails (or fewer) left today, so the admin users still get theirs.'],
  ['User permissions', '', 'v2.43.5: Yes = each user may use only what the User permissions tab (and the admin phone) allows them (a user not listed: Survey and KMZ export, with project share and the team mailbox). No = every user has every feature, as before. Blank = as the admin phone set it (Administration → User permissions; off until turned on there). Admin users always have everything.'], // v2.43.5 (User permissions)
  ['Admin phones must be confirmed', '', 'v2.43.13: Yes = the company key of the admin company alone reads nothing: each admin phone needs its own pass (the 6 digits by email, once on each phone). Put Yes when every admin has the new G-eSAA and has confirmed. Blank or No = as before.'],
  ['Google sign-in Client ID', '', 'v2.43.8: the OAuth Client ID (…apps.googleusercontent.com) of the Web client you made once in Google Cloud for Sign in with Google (README: Sign in with Google). Users then confirm their email by signing in with Google instead of an emailed code. Blank = the emailed code, as before.'],
  ['TomTom satellite', '', 'v2.43.12: Yes = the app\'s Satellite map shows TomTom\'s close-ups where Esri has no closer imagery (free use only, capped below). Blank or No = Esri only.'],
  ['TomTom key', '', 'v2.43.12: your free TomTom key (developer.tomtom.com, Map Display API). It goes only to the phones of this sheet, in their read. Never add a card and never buy a Prepaid Package: the free use is all the app uses.'],
  ['TomTom from zoom', '', 'v2.43.12: TomTom is asked only from this zoom (blank = 15).'],
  ['Esri ends at zoom (if Esri\'s tile map can\'t be read)', '', 'v2.43.12: the deepest zoom of Esri\'s imagery, used only when Esri\'s tile map cannot be read (blank = 19).'],
  ['TomTom satellite tiles a day per phone', '', 'v2.43.12: a phone stops asking TomTom for satellite tiles at this many a UTC day (blank = 300).'],
  ['TomTom roads tiles a day per phone', '', 'v2.43.12: the same for the roads and names tiles (blank = 150).'],
  ['TomTom satellite tiles a month (all phones)', '', 'v2.43.12: every phone stops at this many satellite tiles a UTC month, all phones together (the Map use tab; blank = 180000, under TomTom\'s free 200,000).'],
  ['TomTom roads tiles a month (all phones)', '', 'v2.43.12: the same for the roads and names tiles (blank = 180000).'],
];
FIELDS.forEach(function (f) { DEFAULT_SETTINGS.push(['Column: ' + f, '', 'Header of this column in the source. Blank = guess. A dash (-) = not used.']); });

/** Run once from the Apps Script editor. Safe to run again: it only adds what is missing. */
function setup() {
  rightBook_(); // v2.43.13: never on another sheet
  var ss = book_();
  var dataTab = DATA_TABS.filter(function (n) { return ss.getSheetByName(n); })[0], coTab = COMPANY_TABS.filter(function (n) { return ss.getSheetByName(n); })[0];
  var hadLists = !!ss.getSheetByName('Lists'); // v2.43.10: a Lists tab that is there is left as it is
  Object.keys(TABS).forEach(function (name) {
    if (name === 'Tasks' && dataTab && !ss.getSheetByName('Tasks')) return;          // the sites come from your own tab
    if (name === 'Companies' && coTab && !ss.getSheetByName('Companies')) return;    // the companies too
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      var head = TABS[name];
      sh.getRange(1, 1, head.length, head[0].length).setValues(head).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
  });
  var st = ss.getSheetByName('Settings');
  var have = settings_();
  var add = [];
  DEFAULT_SETTINGS.forEach(function (d) {
    if (have[d[0]] !== undefined) return;
    var v = d[1];
    if (d[0] === 'List name') v = ss.getName();
    if (d[0] === 'Read key' || d[0] === 'Admin key') v = newKey_();
    if (d[0] === 'Tasks source tab' && dataTab) v = dataTab;
    if (d[0] === 'Companies tab' && coTab) v = coTab;
    add.push([d[0], v, d[2]]);
  });
  if (add.length) st.getRange(st.getLastRow() + 1, 1, add.length, 3).setNumberFormat('@').setValues(add);
  st.autoResizeColumns(1, 3);
  if (ss.getSheetByName('Companies')) ss.getSheetByName('Companies').getRange('A:A').setNumberFormat('@'); // plain text: names stay exactly as typed
  if (ss.getSheetByName('Tasks')) {
    var cat = SpreadsheetApp.newDataValidation().requireValueInList(CATEGORIES, true).setAllowInvalid(false).build();
    ss.getSheetByName('Tasks').getRange('C2:C').setDataValidation(cat);
    var status = SpreadsheetApp.newDataValidation().requireValueInList(['Active', 'Closed'], true).build();
    ss.getSheetByName('Tasks').getRange('H2:H').setDataValidation(status);
  }
  var yn = SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).build();
  ss.getSheetByName('CompanyKeys').getRange('C2:C').setDataValidation(yn);
  try { var tc = teamCol_(true); if (tc >= 0) ss.getSheetByName('CompanyKeys').getRange(colA1_(tc) + '2:' + colA1_(tc)).setDataValidation(yn); } // v2.43.1
  catch (err) { console.log('Team column: ' + (err && err.message || err)); }
  if (ss.getSheetByName('Credits')) ss.getSheetByName('Credits').getRange('A:B').setNumberFormat('@'); // v2.42.6: emails and names as typed
  ensureTaskIds_();
  try { addProgressColumns(); } catch (err) { console.log('Progress columns not added: ' + (err && err.message || err)); }
  try { teamSetup_(); } catch (err) { console.log('Team tabs: ' + (err && err.message || err)); } // v2.43: the Role and Status drop-downs
  try { var cs = ss.getSheetByName('Coops'); if (cs) { cs.getRange('A:A').setNumberFormat('@'); // v2.43.3: the coops' names as typed; the Region drop-down
    cs.getRange('B2:B').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(COOP_REGIONS, true).setAllowInvalid(true).build()); } }
  catch (err) { console.log('Coops tab: ' + (err && err.message || err)); }
  try { var mp = ss.getSheetByName('MapPacks'); if (mp) { var rc = packRegionCol_(mp); // v2.43.4: the Region column (E unless it is elsewhere)
    if (rc < 0) { rc = Math.max(5, mp.getLastColumn() + 1); var hc = mp.getRange(1, 5).getValue(); if (String(hc).trim() === '') rc = 5; mp.getRange(1, rc).setValue('Region').setFontWeight('bold'); }
    var a1 = colA1_(rc - 1); mp.getRange(a1 + '2:' + a1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(COOP_REGIONS, true).setAllowInvalid(true).build()); } }
  catch (err) { console.log('MapPacks Region: ' + (err && err.message || err)); }
  try { permSetup_(); } catch (err) { console.log('User permissions: ' + (err && err.message || err)); } // v2.43.5 (User permissions): the Yes / No drop-downs
  try { if (!hadLists && ss.getSheetByName('Lists')) ss.getSheetByName('Lists').getRange('A:' + colA1_(TABS.Lists[0].length - 1)).setNumberFormat('@'); } // v2.43.10: choices stay as typed (3-5 is not a date)
  catch (err) { console.log('Lists tab: ' + (err && err.message || err)); }
  try { var iv = ss.getSheetByName('Invites'); if (iv) { inviteNameCol_(iv, true); inviteRoleCol_(iv, true); invCols_(iv, true); } } catch (err) { console.log('Invites, Made by name: ' + (err && err.message || err)); } // v2.43.10
  try { var ap = tab13_('Admin phones', true), apc = colA1_(ap.col.active); ap.sh.getRange(apc + '2:' + apc).setDataValidation(yn); var il = ss.getSheetByName('Invite log'); if (il) { colOf_(il, 'Kind', 6, true); colOf_(il, 'Undone', 6, true); } } // v2.43.13
  catch (err) { console.log('Admin phones: ' + (err && err.message || err)); }
  try { var tf = tplFolder_(); console.log('Plan templates: the folder "' + TPL_FOLDER + '" is ready in your Drive (' + tf.getUrl() + ').'); } // v2.43.7: Google Drive allowed, the folder made
  catch (err) { console.log('Plan templates (Google Drive): ' + (err && err.message || err)); }
}
/** v2.43.4: the MapPacks tab's Region column (0-based index found by its header), or -1. */
function packRegionCol_(sh) {
  if (!sh || sh.getLastColumn() < 1) return -1;
  var h = sh.getRange(1, 1, 1, Math.min(sh.getLastColumn(), 20)).getValues()[0].map(normHead_);
  for (var i = 0; i < h.length; i++) if (/^region/.test(h[i])) return i + 1;
  return -1;
}

function newKey_() { return Utilities.getUuid().replace(/-/g, '').slice(0, 20); }
/** A company key people can read out and type: 12 characters without 0/O/1/I/L, e.g. 7KQ4-MX2P-9TRW. */
function companyKeyNew_() {
  var A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), out = '';
  for (var i = 0; i < 12; i++) out += A.charAt(parseInt(hex.substr(i * 2, 2), 16) % A.length);
  return out.slice(0, 4) + '-' + out.slice(4, 8) + '-' + out.slice(8, 12);
}
/** Keys compare without case, spaces or dashes. */
function normKey_(k) { return String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }

function settings_() {
  var sh = book_().getSheetByName('Settings');
  var out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) { if (r[0]) out[String(r[0]).trim()] = String(r[1]).trim(); });
  return out;
}

function rows_(name, cols) {
  var sh = book_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
}

/** The companies and which of them are ADMIN (see all rows). Reads "Companies tab" (e.g. Company List: Company name | Authorization). */
function companies_(s) {
  var ss = book_(), name = s['Companies tab'] || COMPANY_TABS.filter(function (n) { return ss.getSheetByName(n); })[0];
  var sh = name && ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 1) return { names: [], admins: [], adminNames: [], tab: name || '', nameCol: 0, authCol: -1 };
  var v = sh.getDataRange().getDisplayValues(), head = v[0].map(normHead_);
  var find = function (list) { for (var i = 0; i < list.length; i++) { var k = head.indexOf(list[i]); if (k >= 0) return k; } return -1; };
  var nc = find(['company name', 'company', 'vendor', 'vendor name', 'name']), ac = find(['authorization', 'authorisation', 'role', 'access', 'user type', 'type']);
  var start = nc >= 0 ? 1 : 0; if (nc < 0) nc = 0;
  var names = [], admins = [], adminNames = [];
  for (var i = start; i < v.length; i++) {
    var n = String(v[i][nc] || '').trim(); if (!n) continue;
    names.push(n); if (ac >= 0 && /admin/i.test(v[i][ac])) { admins.push(normCo_(n)); adminNames.push(n); }
  }
  return { names: names, admins: admins, adminNames: adminNames, tab: name, nameCol: nc, authCol: ac };
}
/** One cell may name several vendors: "NOKIA , HUAXIN", "A / B", "A & B". */
function companyList_(cell) { return String(cell || '').split(/\s*(?:[,;\/&+\n]|\band\b)\s*/i).map(normCo_).filter(String); }

/** Company names compared without case, punctuation or Inc./Corp./Co./Ltd./OPC endings. */
function normCo_(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\b(inc|incorporated|corp|corporation|co|company|ltd|limited|opc|llc)\b/g, ' ').replace(/\s+/g, '');
}
function normHead_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function yes_(v) { return /^(y|yes|true|1)$/i.test(String(v || '').trim()); }

/** Every task row with a project name gets a stable Task ID (phones use it to know which tasks they started). */
function ensureTaskIds_() {
  var sh = book_().getSheetByName('Tasks');
  if (!sh || sh.getLastRow() < 2) return;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  v.forEach(function (r, i) { // only the empty ID cells are written, one by one, so a sort or edit meanwhile is not undone
    if (!String(r[0]).trim() && String(r[1]).trim()) sh.getRange(i + 2, 1).setValue('T-' + newKey_().slice(0, 8).toUpperCase());
  });
}

/** Fills in a Task ID as soon as a project name is typed. */
function onEdit(e) {
  if (e && e.range && e.range.getSheet().getName() === 'Tasks') ensureTaskIds_();
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function category_(v, dflt) {
  var t = String(v || '').toLowerCase();
  if (/clean|rectif/.test(t)) return 'Defect cleanup';
  if (/\bfat\b|final/.test(t)) return 'FAT';
  if (/\bpat\b|provisional/.test(t)) return 'PAT';
  if (/survey|as.?plan|as.?built|design/.test(t)) return 'Survey';
  return CATEGORIES.indexOf(dflt) >= 0 ? dflt : ''; // blank: the user chooses the category in the app
}

/** Tasks from the Tasks tab, or from your tracker when "Tasks source" is set. Cached for 5 minutes. */
function allTasks_(s) {
  var src = String(s['Tasks source'] || '').trim() || String(s['Tasks source tab'] || '').trim();
  var cacheKey = 'tasks:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5,
    JSON.stringify([s['Tasks source'], s['Tasks source tab'], s['Header row'], s['Only rows where'], s['Default category'], s['Closed statuses'], s['Show also']].concat(FIELDS.map(function (f) { return s['Column: ' + f]; })))));
  cacheKey += ':' + (PropertiesService.getScriptProperties().getProperty('tasks.v') || '0'); // a progress write makes the phones read the tab again
  var cache = CacheService.getScriptCache(), hit = src ? cache.get(cacheKey) : null;
  if (hit) return JSON.parse(hit);
  var tasks = src ? sourceTasks_(s).tasks : tabTasks_();
  if (src) { var j = JSON.stringify(tasks); if (j.length < 95000) cache.put(cacheKey, j, 120); }
  return tasks;
}

function tabTasks_() {
  var lock = LockService.getScriptLock();
  if (lock.tryLock(5000)) { try { ensureTaskIds_(); } finally { lock.releaseLock(); } }
  return rows_('Tasks', 9).filter(function (r) { return String(r[1]).trim(); }).map(function (r) {
    return { id: String(r[0]).trim(), project: String(r[1]).trim(), category: String(r[2]).trim() || 'Survey', site: String(r[3]).trim(),
      contractor: String(r[4]).trim(), globeRep: String(r[5]).trim(), company: String(r[6]).trim(), status: String(r[7]).trim() || 'Active', notes: String(r[8]).trim() };
  }).filter(function (t) { return !/^(closed|done|cancel)/i.test(t.status); });
}

/** Reads your tracker and maps its columns. Returns {tasks, columns, rows, skipped}. */
function sourceTasks_(s) {
  var t = sourceSheet_(s), values = t.values, hr = t.hr, head = t.head, rawHead = t.rawHead, col = t.col;
  if (col['Project'] < 0) throw new Error('No project column: set "Column: Project" to the header of the column with the project / site name');
  var used = FIELDS.map(function (f) { return col[f]; }), also = String(s['Show also'] || '').trim(), extraCols;
  if (also === '-') extraCols = [];
  else if (also) extraCols = also.split(',').map(function (h) { var i = head.indexOf(normHead_(h)); if (i < 0) throw new Error('Column "' + h.trim() + '" (Show also) not found'); return i; });
  else extraCols = rawHead.map(function (h, i) { return i; }).filter(function (i) { return rawHead[i] && used.indexOf(i) < 0; });
  extraCols = extraCols.slice(0, 8);
  var only = /^\s*(.+?)\s*=\s*(.*?)\s*$/.exec(s['Only rows where'] || ''), onlyCol = only ? head.indexOf(normHead_(only[1])) : -1;
  if (only && onlyCol < 0) throw new Error('Column "' + only[1] + '" (Only rows where) not found');
  var closed = String(s['Closed statuses'] || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(String);
  var get = function (r, f) { return col[f] >= 0 ? String(r[col[f]] || '').trim() : ''; };
  // v2.41: the columns between Territory and OSP VENDOR (the vendor column), in their order: the site's details
  var tc = col['Territory'], vc = col['Contractor'], betweenCols = [];
  if (tc >= 0 && vc >= 0) for (var b = Math.min(tc, vc) + 1; b < Math.max(tc, vc); b++) if (rawHead[b]) betweenCols.push(b);
  betweenCols = betweenCols.slice(0, 12);
  var tasks = [], skipped = 0, linkAt = linkCol_(t, col['Link']); // v2.43.4
  for (var i = hr + 1; i < values.length; i++) {
    var r = values[i], project = get(r, 'Project');
    if (!project) continue;
    if (only && String(r[onlyCol] || '').trim().toLowerCase() !== only[2].toLowerCase()) { skipped++; continue; }
    var status = get(r, 'Status');
    if (status && closed.some(function (c) { return status.toLowerCase().indexOf(c) === 0; })) { skipped++; continue; }
    var category = category_(get(r, 'Category'), s['Default category']), site = get(r, 'Site'), link = get(r, 'Link');
    if (link && !/^https:\/\//.test(link)) link = linkAt(i) || link; // v2.43.4: the address behind linked text, a formula or a chip
    var contractor = get(r, 'Contractor');
    tasks.push({ id: taskIdOf_(t, r, s), project: project.slice(0, 100), category: category, site: site.slice(0, 100), contractor: contractor.slice(0, 100),
      globeRep: get(r, 'Globe representative').slice(0, 100), company: (get(r, 'Company') || contractor).slice(0, 200), status: (status || 'Active').slice(0, 40), notes: get(r, 'Notes').slice(0, 300),
      link: /^https:\/\//.test(link) ? link.slice(0, 300) : '',
      dates: { surveyStart: get(r, 'Survey Start Date').slice(0, 20), surveyDone: get(r, 'Survey Completion Date').slice(0, 20), pat: get(r, 'PAT Date').slice(0, 20), fat: get(r, 'FAT Date').slice(0, 20) },
      region: get(r, 'Region').slice(0, 60), territory: get(r, 'Territory').slice(0, 60),
      extra: extraCols.map(function (i) { return [rawHead[i].slice(0, 40), String(r[i] || '').trim().slice(0, 100)]; }).filter(function (x) { return x[1]; }),
      cols: betweenCols.map(function (c) { return [rawHead[c].slice(0, 40), String(r[c] || '').trim().slice(0, 100)]; }) });
    if (tasks.length >= 2000) break;
  }
  return { tasks: tasks, columns: col, rows: values.length - hr - 1, skipped: skipped };
}
/** The task ID of a row: its Task ID cell, or a stable code made from the project, site and category. */
function taskIdOf_(t, r, s) {
  var get = function (f) { return t.col[f] >= 0 ? String(r[t.col[f]] || '').trim() : ''; };
  var tid = get('Task ID') || ('D-' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, [get('Project'), get('Site'), category_(get('Category'), s['Default category'])].join('|'))).slice(0, 10));
  return tid.slice(0, 40);
}
/** The sites / tasks tab and where each field is: {sh, values, hr, head, rawHead, col}. */
function sourceSheet_(s) {
  var src = String(s['Tasks source'] || '').trim();
  var id = (/\/d\/([A-Za-z0-9_-]{20,})/.exec(src) || [])[1] || src;
  var ss = src ? SpreadsheetApp.openById(id) : book_();
  var sh = s['Tasks source tab'] ? ss.getSheetByName(s['Tasks source tab']) : ss.getSheets()[0];
  if (!sh) throw new Error('Tab "' + s['Tasks source tab'] + '" not found in the source spreadsheet');
  var values = sh.getDataRange().getDisplayValues(), hr = Math.max(1, parseInt(s['Header row'], 10) || 1) - 1;
  var head = (values[hr] || []).map(normHead_), rawHead = (values[hr] || []).map(function (h) { return String(h).trim(); });
  var col = {};
  FIELDS.forEach(function (f) {
    var want = String(s['Column: ' + f] || '').trim();
    if (want === '-') { col[f] = -1; return; }
    if (want) { col[f] = head.indexOf(normHead_(want)); if (col[f] < 0) throw new Error('Column "' + want + '" (for ' + f + ') not found in row ' + (hr + 1)); return; }
    col[f] = -1;
    (GUESS[f] || []).some(function (g) { var i = head.indexOf(g); if (i >= 0 && !Object.keys(col).some(function (k) { return col[k] === i && k !== 'Company'; })) { col[f] = i; return true; } return false; });
  });
  return { sh: sh, values: values, hr: hr, head: head, rawHead: rawHead, col: col };
}

/** v2.43.4: the address behind a cell of the Link column (0-based row i of the data range) when the cell shows something else:
    a HYPERLINK formula, linked text (Insert link) or a Drive chip, when Google gives its link to the script. Read once, when needed. */
function linkCol_(t, c) {
  var got = null;
  return function (i) {
    if (c < 0) return '';
    if (!got) { got = { f: [], rt: [] }; try { var rg = t.sh.getRange(1, c + 1, Math.max(1, t.values.length), 1); try { got.f = rg.getFormulas(); } catch (e) { got.f = []; } try { got.rt = rg.getRichTextValues(); } catch (e) { got.rt = []; } } catch (e) { /* the text as shown */ } }
    var f = String((got.f[i] || [])[0] || ''), m = /HYPERLINK\(\s*"(https:\/\/[^"]+)"/i.exec(f); if (m) return m[1].slice(0, 300);
    var rt = (got.rt[i] || [])[0], u = null;
    if (rt) { try { u = rt.getLinkUrl(); if (!u && rt.getRuns) { var rs = rt.getRuns(); for (var k = 0; k < rs.length && !u; k++) u = rs[k].getLinkUrl(); } } catch (e) { u = null; } }
    return u && /^https:\/\//.test(u) ? String(u).slice(0, 300) : '';
  };
}

/** CompanyKeys rows with a key: {normalized company: {key, all, team}}. v2.43.1: team = the row's "Team (Yes / No)" is Yes. */
function companyKeys_() {
  var out = {}, tc = teamCol_(false);
  var cc = coordCol_(false); // v2.43.8: the company's main coordinator (CompanyKeys → Coordinator, when the column is there)
  rows_('CompanyKeys', Math.max(3, tc + 1, cc + 1)).forEach(function (r) { var c = normCo_(r[0]), k = String(r[1]).trim(); if (c && k) { out[c] = { key: k, all: yes_(r[2]), name: String(r[0]).trim(), team: tc >= 0 && yes_(r[tc]) }; if (cc >= 0) out[c].coord = String(r[cc] == null ? '' : r[cc]).trim(); } });
  return out;
}
/** v2.43.1: the 0-based column of CompanyKeys → "Team (Yes / No)" (found by its header), or -1. make (setup): add the column when
    it is missing, in the first column after "Sees all tasks" whose header is blank, without touching any row. */
function teamCol_(make) {
  var sh = book_().getSheetByName('CompanyKeys'); if (!sh || sh.getLastRow() < 1) return -1;
  var n = Math.max(3, sh.getLastColumn()), head = sh.getRange(1, 1, 1, n).getValues()[0];
  for (var i = 0; i < head.length; i++) if (/^team\b/.test(normHead_(head[i]))) return i;
  if (!make) return -1;
  var c = 3; while (c < head.length && String(head[c]).trim()) c++;
  sh.getRange(1, c + 1).setValue(TABS.CompanyKeys[0][3]).setFontWeight('bold');
  return c;
}
/** The company whose key this is, or null. */
function keyOwner_(keys, ckey) {
  var k = normKey_(ckey); if (k.length < 8) return null;
  for (var c in keys) if (normKey_(keys[c].key) === k) return { company: c, all: keys[c].all, name: keys[c].name, team: !!keys[c].team, coord: keys[c].coord || '' }; // (v2.43.8: coord)
  return null;
}

/** Which tasks this request may see: 'all', a normalized company, or an error. */
function access_(p, s) {
  var akey = String(p.akey || ''), keys = companyKeys_();
  if (s['Admin key'] && akey && akey === s['Admin key']) return { all: true, strict: Object.keys(keys).length > 0 };
  var owner = keyOwner_(keys, p.ckey);
  if (owner) return { all: owner.all, company: owner.company, you: owner.name, strict: true }; // the key says who this is
  var legacy = p.company === undefined, company = normCo_(p.company);
  if (!legacy && !company) return { none: true }; // a phone before its user chose a company: the company list, no tasks
  if (Object.keys(keys).length) return { error: 'company key' }; // strict: each company reads with its own key
  if (legacy) return { all: true, legacy: true }; // PoleCam v2.5 or older sends no company
  var seeAll = String(s['Companies that see all tasks'] || '').split(',').map(normCo_).filter(String).concat(companies_(s).admins);
  return { all: seeAll.indexOf(company) >= 0, company: company };
}

function doGet(e) { return read_((e && e.parameter) || {}, settings_(), null); }
/** The read. v2.43.13: ad: an admin phone (its pass, passOf_), whose read comes as a POST (action read), so that the pass is in no web address. */
function read_(p, s, ad) {
  if (p.probe) return json_({ ok: true, strict: Object.keys(companyKeys_()).length > 0 }); // only says whether users sign in with company keys
  if (p.inv) return inviteInfo_(p.inv, String(p.ix || '') === '1', String(p.s13 || '') === '1'); // v2.42.6: a short invite link: its companies and the company list (the code is the key); v2.43.10: ix=1, who made it, when it ends, how many joined
  if (p.mvc) return moveTake_(p.mvc); // v2.42.6: a short move link: the user's details (once) and the company list
  var readOk = !!s['Read key'] && String(p.key || '') === s['Read key'];
  if (!ad && !readOk && !keyOwner_(companyKeys_(), p.ckey)) return json_({ ok: false, error: p.ckey ? 'company key' : 'key' }); // a company key alone is enough (v2.10)
  if (!ad && mustConfirm_(p, s)) return no_('admin phone: update G-eSAA and confirm your email on this phone', { code13: 'admin phone' }); // v2.43.13: Settings, Admin phones must be confirmed
  if (p.dxfseed) return dxfSeed_(s); // v2.32: the plan template, for the phones of the list
  if (p.cefseed) return cefSeed_(s); // v2.43.6: the company CEF template, for the phones of the list
  var acc = access_(p, s), adm = !!ad || isAdmin_(p, s); if (ad) { var me = keyOwner_(companyKeys_(), p.ckey); acc = { all: true, strict: Object.keys(companyKeys_()).length > 0 }; if (me) { acc.company = me.company; acc.you = me.name; } }
  if (acc.error) return json_({ ok: false, error: acc.error });
  if (p.credits) return adm ? creditList_(s) : json_({ ok: false, error: 'key' }); // v2.42.7: the Credits tab, for the admin phone
  var co = companies_(s), companies = co.names;
  var tasks;
  try { tasks = allTasks_(s); } catch (err) { return json_({ ok: false, error: 'tasks source: ' + String(err && err.message || err).slice(0, 200) }); }
  var total = tasks.length, blankAll = s['Blank company = everyone'] === undefined || yes_(s['Blank company = everyone']);
  if (acc.none) tasks = [];
  else if (!acc.all) tasks = tasks.filter(function (t) { var cs = companyList_(t.company); return cs.length ? cs.indexOf(acc.company) >= 0 : blankAll; });
  var wantR = codes_(p.region, regionCode_), wantT = codes_(p.terr, terrCode_); // v2.25: the user's regions and territories
  if (p.area === '1' && (!wantR.length || !wantT.length)) tasks = []; // v2.27: a user with no region or no territory ticked gets no site
  else if (wantR.length || wantT.length) tasks = tasks.filter(function (t) { return areaOk_(t.region, wantR, regionCode_) && areaOk_(t.territory, wantT, terrCode_); });
  var packRc = -1; try { packRc = verAtLeast_(p.v, '2.43') ? packRegionCol_(book_().getSheetByName('MapPacks')) : -1; } catch (e) { packRc = -1; } // v2.43.4
  var packs = rows_('MapPacks', Math.max(4, packRc)).filter(function (r) { return String(r[1]).trim(); }).map(function (r) {
    var pk = { name: String(r[0]).trim(), link: String(r[1]).trim(), sizeMB: Number(r[2]) || 0, notes: String(r[3]).trim() };
    if (packRc > 0) { var rg = String(r[packRc - 1] || '').trim().slice(0, 80); if (rg) pk.region = rg; } // v2.43.4: the area it is for
    return pk;
  });
  var strict = Object.keys(companyKeys_()).length > 0;
  if (strict && !acc.all) companies = acc.you ? [matchName_(companies, acc.you)] : []; // with company keys, users do not see the other companies
  var out = { ok: true, name: s['List name'] || '', updated: iso_(), companies: companies, admins: co.adminNames, tasks: tasks, packs: packs,
    scope: acc.none ? 'none' : acc.all ? 'all' : 'company', total: acc.all ? total : tasks.length, strict: strict };
  if (acc.you) out.you = matchName_(co.names, acc.you); // the company this key belongs to, as written in the companies tab
  var list = list_(); if (list) { out.list = list; out.listRev = Number(PropertiesService.getScriptProperties().getProperty('list.rev') || 0); }
  // v2.42.5: the encrypted admin key of this list version: to the admin phone and the admin company's company key only
  var keTxt = PropertiesService.getScriptProperties().getProperty('list.ke'), keRev = Number(PropertiesService.getScriptProperties().getProperty('list.kerev') || -1);
  var own = keyOwner_(companyKeys_(), p.ckey); // v2.42.6: also a company of the Companies tab marked ADMIN
  if (keTxt && list && keRev === out.listRev && (isAdmin_(p, s) || (own && !ad && String(p.s13 || '') !== '1' && (own.all || seeAll_().indexOf(own.company) >= 0)))) { try { out.ke = JSON.parse(keTxt); } catch (e) { /* none */ } }
  var kp = String(s['KMZ password'] || '').trim(); if (kp) out.kmzPass = kp; // v2.28: the shared KMZ lock, for the phones of the list
  var sid = seedId_(s); if (sid) out.dxfSeed = sid; // v2.32: which plan template there is (the phones fetch it with dxfseed=1)
  var cid = cefSeedId_(s); if (cid) out.cefSeed = cid; // v2.43.6: which CEF template there is (the phones fetch it with cefseed=1)
  var lg = logoFor_(acc.company || acc.you || p.company); // v2.34: the company's logo, only when the phone's copy is older
  if (lg && String(p.s13 || '') === '1') lg.by = logoBy_(acc.company || acc.you || p.company); // v2.43.13
  if (lg) { out.logoAt = lg.at; if (String(p.logoat || '') !== lg.at) out.logo = lg; }
  if (adm) out.adminUsers = adminUsers_(); // v2.28: the admin users and their jobs, to the admin phone (Admin key) only
  if (p.aem && p.atok) { try { out.adminMe = adminMe_(p.aem, p.atok); } catch (e) { /* the read goes on without it */ } } // v2.42.18: a verified admin user: its own row only
  var sr = String(s['Site required'] || '').trim(); if (sr) out.siteRequired = yes_(sr); // v2.42.18: a new Survey / PAT must use a site of this sheet
  if (verAtLeast_(p.v, '2.43')) out.teamOn = !!(own && own.team); // v2.43.1: Team for this company key (CompanyKeys → Team); older apps get no new field
  if (verAtLeast_(p.v, '2.43')) { out.sv = SCRIPT_VER; // v2.43.4: the script's version
    try { var cp = coops_(); if (cp.length) { var ch = hash_(JSON.stringify(cp)).slice(0, 16); if (String(p.ch || '') === ch) out.coopsSame = ch; else { out.coops = cp; out.coopsH = ch; } } } // v2.43.3 (v2.43.4: only when it changed)
    catch (e) { /* the read goes on without it */ } }
  if (p.email) { try { out.credit = creditInfo_(p, s); } catch (e) { /* the read goes on without it */ } } // v2.42.6
  if (!acc.none) { try { var cl = cseLeads_(s); if (cl) out.cseLeads = cl; } catch (e) { /* the read goes on without it */ } } // v2.42.12: the CSE Lead of each territory
  if (String(p.pv || '') === '1' || verAtLeast_(p.v, PERM_APP)) { try { var pm = permOf_(p, s); if (pm) out.perm = pm; if (adm) { out.perms = permList_(); out.permsOn = permOn_(s); } } catch (e) { console.log('perm: ' + (e && e.message || e)); } } // v2.43.5 (User permissions): this user's row (G-eSAA 2.45.18 or later; older apps get no new field); the whole tab to the admin phone
  if (String(p.tt || '') === '1' && !acc.none) { try { out.tt = ttInfo_(s); } catch (e) { console.log('tt: ' + (e && e.message || e)); } } // v2.43.12: TomTom close-ups (the app of beta 7.60 asks with tt=1; older apps get no new field)
  if (String(p.gs || '') === '1') { var gc = gsiClient_(s); if (gc) out.gcid = gc; } // v2.43.8: Sign in with Google (the app asks with gs=1; older apps get no new field)
  if (String(p.ls || '') === '1') { // v2.43.10: the Lists tab (the app of beta 7.59 asks with ls=1; older apps get no new field), only when it changed (lh)
    try { var lt = lists_(), lh = hash_(JSON.stringify(lt.lists)).slice(0, 16); if (String(p.lh || '') === lh) out.listsSame = lh; else { out.lists = lt.lists; out.listsH = lh; }
      if (adm) { out.listsBad = lt.bad; out.sheetLink = 'https://docs.google.com/spreadsheets/d/' + book_().getId() + '/edit'; } } // the admin phone: column names that are no list's, the sheet's address
    catch (e) { console.log('lists: ' + (e && e.message || e)); } }
  if (String(p.s13 || '') === '1') { try { read13_(out, p, s, ad, acc.company || acc.you || p.company); } catch (e) { console.log('v2.43.13: ' + (e && e.message || e)); } } // v2.43.13: the new app asks with s13=1; older apps get no new field
  return json_(out);
}

/** v2.43.3: the Coops tab: [{ n: name (capitals), r: region as typed, t: [towns] }].
    v2.43.4: its columns found by their names (Coop, Region, Province, Town or Towns; no header: A, B, C as in v2.43.3): one row per
    town or one row per coop with its towns separated by commas; every row of a coop counts. Each coop: n, r (its first region), t
    (its towns), p (the province of each town, when any is given), g (the region of each town, when one differs from r). At most 400
    coops of 600 towns each. */
function coops_() {
  var sh = book_().getSheetByName('Coops'); if (!sh || sh.getLastRow() < 2) return [];
  var nc = Math.min(Math.max(sh.getLastColumn(), 3), 12), v = sh.getRange(1, 1, Math.min(sh.getLastRow(), 8000), nc).getValues();
  var head = v[0].map(normHead_), find = function (re) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; };
  var cN = find(/^(coops?|electric coop|power company|name)( name)?$|^coop\b/), cR = find(/\bregion\b/), cP = find(/\bprov/), cT = find(/^(towns?|cit(y|ies)|municipalit)/);
  if (cN < 0 || cT < 0) { cN = 0; cR = 1; cT = 2; cP = -1; } // (no header: the v2.43.3 layout)
  var out = [], by = {}, clean = function (x, n) { return String(x == null ? '' : x).trim().replace(/\s+/g, ' ').slice(0, n); };
  for (var i = 1; i < v.length; i++) {
    var r = v[i], n = clean(r[cN], 40).toUpperCase(); if (!n) continue;
    var c = by[n]; if (!c) { if (out.length >= 400) continue; c = by[n] = { n: n, r: '', t: [], p: [], g: [], seen: {} }; out.push(c); }
    var rg = cR >= 0 ? clean(r[cR], 40) : '', pv = cP >= 0 ? clean(r[cP], 60) : '';
    if (!c.r && rg) c.r = rg;
    String(r[cT] == null ? '' : r[cT]).split(/[,;\n]+/).forEach(function (x) {
      var t = clean(x, 60); if (!t || c.t.length >= 600) return; var k = (t + '|' + pv).toUpperCase(); if (c.seen[k]) return; c.seen[k] = 1;
      c.t.push(t); c.p.push(pv); c.g.push(rg);
    });
  }
  return out.map(function (c) { var o = { n: c.n, r: c.r, t: c.t };
    if (c.p.some(function (x) { return x; })) o.p = c.p;
    if (c.g.some(function (x) { return x && x !== c.r; })) o.g = c.g;
    return o; });
}

/** v2.42.12: the CSE LEAD tab (Territory, Full Name): the CSE Lead of each territory, for the plan's title blocks. Looked for in the
    spreadsheet of the sites (Tasks source), then in this one. [{t, n}], or null when neither has the tab (with those two headers). */
function cseLeads_(s, fresh) {
  var want = normHead_(s['CSE LEAD tab'] || 'CSE LEAD'), src = String(s['Tasks source'] || '').trim(), cache = CacheService.getScriptCache();
  var ck = 'cse:' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, src + '|' + want)), hit = fresh ? null : cache.get(ck);
  if (hit) return JSON.parse(hit);
  var books = [];
  if (src) { var id = (/\/d\/([A-Za-z0-9_-]{20,})/.exec(src) || [])[1] || src; try { books.push(SpreadsheetApp.openById(id)); } catch (e) { /* not open to this account */ } }
  books.push(book_());
  var out = null;
  for (var b = 0; b < books.length && !out; b++) {
    var sh = books[b].getSheets().filter(function (x) { return normHead_(x.getName()) === want; })[0]; if (!sh) continue;
    var v = sh.getDataRange().getDisplayValues(), hr = -1, tc = -1, nc = -1;
    for (var i = 0; i < Math.min(5, v.length) && hr < 0; i++) {
      var h = v[i].map(normHead_); tc = h.indexOf('territory'); nc = h.indexOf('full name'); if (nc < 0) nc = h.indexOf('name'); if (nc < 0) nc = h.indexOf('cse lead');
      if (tc >= 0 && nc >= 0) hr = i;
    }
    if (hr < 0) continue;
    out = [];
    for (var r = hr + 1; r < v.length && out.length < 200; r++) { var t = String(v[r][tc] || '').trim(), n = String(v[r][nc] || '').trim(); if (t && n) out.push({ t: t.slice(0, 60), n: n.slice(0, 80) }); }
  }
  cache.put(ck, JSON.stringify(out), 120); // (2 minutes: a change in the tab reaches the phones at their next sync after that)
  return out;
}
/** v2.42.12: Run from the editor: the CSE LEAD rows the phones get, in the execution log. */
function testCseLeads() {
  var l = cseLeads_(settings_(), true);
  console.log(l ? l.length + ' CSE Lead row(s): ' + l.map(function (x) { return x.t + ' = ' + x.n; }).join('; ') : 'No tab named "CSE LEAD" (with the headers Territory and Full Name) in the spreadsheet of the sites or in this one');
}

/* ---- v2.42.18: adding an admin user without the admin phone: a code emailed to an address of the Admin users tab ---- */
var CODE_S = 600, CODE_TRIES = 5, CODE_SENDS = 3;
function readOk_(p, s) { return (!!s['Read key'] && String(p.key || '') === s['Read key']) || !!keyOwner_(companyKeys_(), p.ckey); }
function hash_(t) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8)); }
/** The Admin users row of an email ({ e, n, i, m, j }), or null. */
function adminRowOf_(email) {
  var e = String(email || '').trim().toLowerCase(); if (!e) return null;
  var L = adminUsers_(); for (var i = 0; i < L.length; i++) if (L[i].e === e) return L[i];
  return null;
}
function adminSecret_() {
  var pr = PropertiesService.getScriptProperties(), k = pr.getProperty('admin.secret');
  if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); pr.setProperty('admin.secret', k); }
  return k;
}
/** The token of a verified email: the same until resetAdminTokens. */
function adminToken_(email) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('admin-user|' + String(email || '').trim().toLowerCase(), adminSecret_())).replace(/=+$/, ''); }
/** A phone asks for a code for its user's email: sent only when the email is on the Admin users tab. */
function adminCode_(body, s) {
  if (!readOk_(body, s)) return json_({ ok: false, error: 'key' });
  var e = String(body.email || '').trim().toLowerCase();
  if (e.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return json_({ ok: false, error: 'email' });
  if (!adminRowOf_(e)) return json_({ ok: true, sent: false });
  var cache = CacheService.getScriptCache(), nk = 'acn:' + hash_(e), n = Number(cache.get(nk) || 0);
  if (n >= CODE_SENDS) return json_({ ok: false, error: 'wait' });
  var code = ('00000' + (parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1000000)).slice(-6);
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return json_({ ok: false, error: 'mail' });
    MailApp.sendEmail({ to: e, subject: 'G-eSAA code ' + code, name: s['List name'] || 'G-eSAA',
      body: 'Your G-eSAA code is ' + code + '\n\nType it in G-eSAA (Your details) to be an admin user of ' + (s['List name'] || 'this company list') + '. It works for 10 minutes.\n\nIf you did not ask for this code, ignore this email.' });
  } catch (err) { console.log('adminCode mail: ' + (err && err.message || err)); return json_({ ok: false, error: 'mail' }); }
  cache.put('acc:' + hash_(e), JSON.stringify({ h: hash_(code + '|' + e), t: 0, x: Date.now() + CODE_S * 1000 }), CODE_S);
  cache.put(nk, String(n + 1), CODE_S);
  return json_({ ok: true, sent: true });
}
/** The 6 digits of adminCode for an email (under the lock): null when they are right (they work once), else the refusal. */
function adminDigits_(e, code0) {
  var code = String(code0 || '').replace(/\D/g, '');
  var cache = CacheService.getScriptCache(), ck = 'acc:' + hash_(e), raw = cache.get(ck), c = raw ? JSON.parse(raw) : null;
  if (!c || Date.now() > c.x) return { ok: false, error: 'expired' };
  if (code.length !== 6 || hash_(code + '|' + e) !== c.h) {
    c.t = (c.t || 0) + 1;
    if (c.t >= CODE_TRIES) { cache.remove(ck); return { ok: false, error: 'code', left: 0 }; }
    cache.put(ck, JSON.stringify(c), Math.max(1, Math.round((c.x - Date.now()) / 1000)));
    return { ok: false, error: 'code', left: CODE_TRIES - c.t };
  }
  cache.remove(ck);
  return null;
}
/** The code typed on the phone: that user's row and a token (the phone sends it at each read, see adminMe_). */
function adminVerify_(body, s) {
  if (!readOk_(body, s)) return json_({ ok: false, error: 'key' });
  var e = String(body.email || '').trim().toLowerCase(), code = String(body.code || '').replace(/\D/g, '');
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var bad = adminDigits_(e, code); if (bad) return json_(bad);
    var row = adminRowOf_(e); if (!row) return json_({ ok: false, error: 'expired' }); // its row deleted meanwhile
    return json_({ ok: true, token: adminToken_(e), user: row });
  } finally { lock.releaseLock(); }
}
/** At each read of a verified phone: its row (the jobs may have changed), { gone: true } when the row was deleted, { bad: true } for a
    token that is not this sheet's (or after resetAdminTokens). Never the other rows. */
function adminMe_(email, tok) {
  var e = String(email || '').trim().toLowerCase();
  if (!e || String(tok || '') !== adminToken_(e)) return { bad: true };
  return adminRowOf_(e) || { gone: true };
}
/** Run from the editor: sends a test email to you (allows "Send email as you" the first time). */
function testAdminMail() {
  var me = Session.getEffectiveUser().getEmail();
  MailApp.sendEmail(me, 'G-eSAA test email', 'Email works: admin users will get their codes from this address. Emails left today: ' + MailApp.getRemainingDailyQuota());
  console.log('Sent to ' + me + '. Emails left today: ' + MailApp.getRemainingDailyQuota());
}
/** Run from the editor: every phone verified by email must verify again (a new code) at its next read. */
function resetAdminTokens() { PropertiesService.getScriptProperties().deleteProperty('admin.secret'); console.log('Done: verified phones will be asked for a new code.'); }

/** v2.28: the Admin users tab: email, name, company ID no., mobile and job of each admin / inspector. */
function adminUsers_() {
  var sh = book_().getSheetByName('Admin users');
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().map(function (r) {
    return { e: String(r[0]).trim().toLowerCase(), n: String(r[1]).trim(), i: String(r[2]).trim(), m: String(r[3]).trim(), j: String(r[4]).trim() };
  }).filter(function (u) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(u.e); }).slice(0, 100);
}
function isAdmin_(p, s) { return !!s['Admin key'] && String(p.akey || '') === String(s['Admin key']); }

/** v2.25: a Region cell as NLZ, SLZ, NCR, VIS or MIN (the long names too); anything else as written (it matches no choice). */
function regionCode_(v) {
  var c = String(v || '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
  if (!c) return '';
  if (/^(NLZ|NL|NLUZ|NORTHLUZON|NORTHERNLUZON)$/.test(c)) return 'NLZ';
  if (/^(SLZ|SL|SLUZ|SOUTHLUZON|SOUTHERNLUZON)$/.test(c)) return 'SLZ';
  if (/^(NCR|METROMANILA|NATIONALCAPITALREGION)$/.test(c)) return 'NCR';
  if (/^(VIS|VISAYAS)$/.test(c)) return 'VIS';
  if (/^(MIN|MINDANAO)$/.test(c)) return 'MIN';
  return c;
}
/** v2.25: a Territory cell as T1 … T8 ("T1", "Territory 1", "1", "MIN T1"); anything else as written. */
function terrCode_(v) {
  var c = String(v || '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
  if (!c) return '';
  var m = /^(?:NLZ|SLZ|NCR|VIS|MIN)?(?:T|TER|TERR|TERRITORY)?0*([1-8])$/.exec(c);
  return m ? 'T' + m[1] : c;
}
/** The codes in a cell or a request ("MIN, VIS"). */
function codes_(v, f) { return String(v || '').split(/\s*[,;\/&+\n]\s*/).map(f).filter(String); }
/** A row passes when its cell is blank, nothing was chosen, or one of its codes was chosen. */
function areaOk_(cell, want, f) { if (!want.length) return true; var have = codes_(cell, f); return !have.length || have.some(function (x) { return want.indexOf(x) >= 0; }); }

/** The spelling of a company in a list of names (same company without case, punctuation or Inc./Corp.). */
function matchName_(names, name) { var c = normCo_(name); for (var i = 0; i < names.length; i++) if (normCo_(names[i]) === c) return names[i]; return name; }

/** Admin phones only (Admin key): add company names, or replace the map pack list. */
function doPost(e) {
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad request' }); }
  var s = settings_();
  var ad = null; if (body.pass) { ad = passOf_(body); if (ad.error) return no_(ad.error, { why: ad.why }); } // v2.43.13: an admin phone's pass (aem, pass)
  if (body.action === 'read') return read_(body.p && typeof body.p === 'object' ? body.p : {}, s, ad); // v2.43.13: a read with a pass
  if (body.action === 'adminPass') return adminPass_(body, s); // v2.43.13: the 6 digits: a pass of this phone alone
  if (body.action === 'invite2') return invite2_(body, s, ad); // v2.43.13: an invite by role
  if (body.action === 'joinName') return joinName_(body);
  if (body.action === 'joinStart') return joinStart_(body, s);
  if (body.action === 'joinDone') return joinDone_(body, s);
  if (body.action === 'setStyle') return setStyle_(body, s, ad); // v2.43.13: a vendor's plan style, by its coordinator
  if (ADMIN13.test(String(body.action))) return ad ? admin13_(body, s, ad) : no_('admin');
  if (body.action === 'progress') return progress_(body, s, ad); // company key (own sites) or Admin key
  if (body.action === 'setLogo') return setLogo_(body, s, ad); // v2.34: company key (its own company) or Admin key
  if (body.action === 'redeemInvite') return redeemInvite_(body); // v2.41: an invite's code and the company chosen: that company's key
  if (body.action === 'mapuse') return mapUse_(body, s); // v2.43.12: a phone's TomTom requests a day (company key or Read key)
  if (body.action === 'credit') return credit_(body, s); // v2.42.6: a vendor's KMZ / DXF export (company key or Read key)
  if (body.action === 'makeMove') return makeMove_(body, s); // v2.42.6: Move to another phone (Read key, company key or Admin key)
  if (body.action === 'adminCode') return adminCode_(body, s); // v2.42.18: an admin user's email: a 6-digit code by email (Read key or company key)
  if (body.action === 'adminVerify') return adminVerify_(body, s); // v2.42.18: the code: that user's row and a token
  if (body.action === 'gsignin') return gsignin_(body, s); // v2.43.8: the sign-in page: Google's ID token and the phone's nonce (no key: Google's token is the proof)
  if (body.action === 'gcheck') return gcheck_(body, s); // v2.43.8: the phone asks with its nonce (Read key or company key): the email Google confirmed
  if (TEAM_ACTIONS.test(String(body.action))) return team_(body, s); // v2.43: teams and the contractor mailbox (company key; a change also a confirmed email)
  if (body.action === 'makeInvite' && body.ckey && !(s['Admin key'] && body.key === s['Admin key'])) return makeInviteKey_(body, s); // v2.42.6: a coworker invite
  if (body.action === 'makeInvite' && body.rkey && !(s['Admin key'] && body.key === s['Admin key'])) return makeInviteRead_(body, s); // v2.43.10: a coworker invite on a sheet without company keys
  if (body.action === 'listInvites') return listInvites_(body, s, ad); // v2.43.10: the Admin key (all), or a user's key and email (their own)
  if (body.action === 'stopInvite') return stopInvite_(body, s, ad); // v2.43.10: the Admin key, or the user who made it
  if (ad && PASS_ACTIONS.test(String(body.action))) body.by = ad.n; // v2.43.13: what a pass opens too
  else if (!s['Admin key'] || body.key !== s['Admin key']) return json_({ ok: false, error: 'key' });
  if (body.action === 'makeInvite') return makeInvite_(body, s); // v2.41: Admin key
  if (body.action === 'setPacks' && Array.isArray(body.packs)) return setPacks_(body.packs);
  if (body.action === 'setList') return setList_(body);
  if (body.action === 'setCredit') return setCredit_(body, s); // v2.42.7: the admin phone gives credits or unlimited
  if (body.action === 'teamCoords' || body.action === 'teamCoordSet') return teamAdmin_(body); // v2.43.2: the admin phone approves coordinators
  if (body.action === 'setPerms') return setPerms_(body); // v2.43.5 (User permissions): the admin phone's changes to the User permissions tab
  if (body.action === 'publishTemplate') return publishTemplate_(body, s); // v2.43.7: the admin phone publishes a plan template (Admin key)
  if (body.action === 'teamCoordReplace') return teamCoordReplace_(body); // v2.43.8: the super admin replaces a company's coordinator
  if (body.action === 'teamCap') return teamCap_(body); // v2.43.8: what a company's coordinators may give their users
  if (body.action === 'setGsi') return setGsi_(body); // v2.43.8: Settings → Google sign-in Client ID, from Administration
  if (body.action === 'putLists') return putLists_(body); // v2.43.10: the admin phone's lists into the Lists tab (empty columns only)
  if (body.action !== 'addCompanies' || !Array.isArray(body.companies)) return json_({ ok: false, error: 'action' });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var co = companies_(s), sh = book_().getSheetByName(co.tab || 'Companies');
    if (!sh) return json_({ ok: false, error: 'no companies tab' });
    var have = {};
    co.names.forEach(function (n) { have[n.toLowerCase()] = true; });
    var add = [];
    body.companies.slice(0, 500).forEach(function (c) {
      var v = String(c || '').replace(/\s+/g, ' ').trim().slice(0, 100);
      if (v && !have[v.toLowerCase()]) { have[v.toLowerCase()] = true; add.push(v); }
    });
    var first = sh.getLastRow() + 1;
    add.forEach(function (v, i) { // the name in its column, USER in an Authorization column when there is one
      sh.getRange(first + i, co.nameCol + 1).setNumberFormat('@').setValue(v);
      if (co.authCol >= 0) sh.getRange(first + i, co.authCol + 1).setValue('USER');
    });
    return json_({ ok: true, added: add.length });
  } finally { lock.releaseLock(); }
}

/** Admin phones only: the MapPacks tab becomes the list of map packs typed in the app (name, Drive link, size). */
function setPacks_(packs) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = book_().getSheetByName('MapPacks');
    var rc = packRegionCol_(sh), was = {}; // v2.43.4: each pack keeps its Region (found by its link), unless the app sends one
    if (rc > 0 && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, rc).getValues().forEach(function (r) { var l = String(r[1]).trim(); if (l) was[l] = String(r[rc - 1] || '').trim(); });
    var rows = packs.slice(0, 50).map(function (p) {
      var link = String(p.link || '').trim().slice(0, 300);
      return [String(p.name || '').trim().slice(0, 100), /^https:\/\/drive\.google\.com\//.test(link) ? link : '', Number(p.sizeMB) || '', ''];
    }).filter(function (r) { return r[1]; });
    var regs = rows.map(function (r) { var p = packs.filter(function (x) { return String(x.link || '').trim() === r[1]; })[0]; return [String((p && p.region) || was[r[1]] || '').trim().slice(0, 80)]; });
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 4).clearContent();
    if (rc > 0 && sh.getLastRow() > 1) sh.getRange(2, rc, sh.getLastRow() - 1, 1).clearContent();
    if (rows.length) sh.getRange(2, 1, rows.length, 4).setNumberFormat('@').setValues(rows); // plain text: no formulas
    if (rows.length && rc > 0) sh.getRange(2, rc, rows.length, 1).setValues(regs);
    return json_({ ok: true, packs: rows.length });
  } finally { lock.releaseLock(); }
}

/** Task progress from the phones (v2.11): [{id, field: surveyStart|surveyDone|pat|fat, date: YYYY-MM-DD or ''}].
    A company key may write only its own sites (rows naming its company); the Admin key may write any row. */
function progress_(body, s, ad) {
  var admin = !!ad || (!!s['Admin key'] && body.key === s['Admin key']), owner = keyOwner_(companyKeys_(), body.ckey);
  if (!admin && !owner) return json_({ ok: false, error: 'company key' });
  var ups = (Array.isArray(body.updates) ? body.updates : []).slice(0, 100);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var t;
    try { t = sourceSheet_(s); } catch (err) { return json_({ ok: false, error: 'sites tab: ' + String(err && err.message || err).slice(0, 200) }); }
    var rows = {};
    for (var i = t.hr + 1; i < t.values.length; i++) if (t.col['Project'] >= 0 && String(t.values[i][t.col['Project']] || '').trim()) rows[taskIdOf_(t, t.values[i], s)] = i;
    var results = ups.map(function (u) {
      var id = String(u && u.id || ''), name = PROGRESS[u && u.field], c = name ? t.col[name] : -1, i = rows[id];
      if (!name) return { id: id, field: u && u.field, ok: false, error: 'field' };
      if (c == null || c < 0) return { id: id, field: u.field, ok: false, error: 'no "' + name + '" column (run setup)' };
      if (i == null) return { id: id, field: u.field, ok: false, error: 'site not found' };
      if (!admin && !owner.all) {
        var cell = t.col['Company'] >= 0 ? t.values[i][t.col['Company']] : t.col['Contractor'] >= 0 ? t.values[i][t.col['Contractor']] : '';
        if (companyList_(cell).indexOf(owner.company) < 0) return { id: id, field: u.field, ok: false, error: 'not your site' };
      }
      var d = String(u.date || ''), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
      t.sh.getRange(i + 1, c + 1).setValue(m ? new Date(+m[1], +m[2] - 1, +m[3]) : '');
      var f = statusFormula_(t, i + 1); if (f) t.sh.getRange(i + 1, t.col['Status'] + 1).setFormula(f);
      return { id: id, field: u.field, ok: true };
    });
    PropertiesService.getScriptProperties().setProperty('tasks.v', String(Date.now()));
    return json_({ ok: true, results: results });
  } finally { lock.releaseLock(); }
}
function colA1_(c) { var s = ''; c++; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
/** Status of a row: FAT Done, PAT Done, LLD Creation (survey completed), Ongoing Survey (started), For Survey. */
function statusFormula_(t, row) {
  if (t.col['Status'] == null || t.col['Status'] < 0) return '';
  var at = function (f) { return t.col[f] >= 0 ? colA1_(t.col[f]) + row : ''; };
  var fat = at('FAT Date'), pat = at('PAT Date'), done = at('Survey Completion Date'), start = at('Survey Start Date');
  var f = start ? 'IF(AND(' + start + '<>"",' + start + '<=TODAY()),"Ongoing Survey","For Survey")' : '"For Survey"';
  if (done) f = 'IF(' + done + '<>"","LLD Creation",' + f + ')';
  if (pat) f = 'IF(' + pat + '<>"","PAT Done",' + f + ')';
  if (fat) f = 'IF(' + fat + '<>"","FAT Done",' + f + ')';
  return '=' + f;
}
/** Run from the editor (setup does it too): adds the progress columns that are missing to the sites tab and puts the
    Status formula in each row whose Status cell is empty. Nothing else in the tab is changed. */
function addProgressColumns() {
  var s = settings_();
  if (!s['Tasks source tab'] && !s['Tasks source']) { console.log('No sites tab set (Settings → Tasks source tab): nothing to do.'); return; }
  var t = sourceSheet_(s), added = [];
  ['Survey Start Date', 'Survey Completion Date', 'PAT Date', 'FAT Date', 'Status'].forEach(function (name) {
    if (t.col[name] >= 0 || String(s['Column: ' + name] || '').trim() === '-') return; // there, or left out on purpose
    var c = t.rawHead.length + added.length;
    t.sh.getRange(t.hr + 1, c + 1).setValue(name); added.push(name);
  });
  if (added.length) t = sourceSheet_(s);
  var filled = 0;
  if (t.col['Status'] >= 0 && t.col['Project'] >= 0) {
    for (var i = t.hr + 1; i < t.values.length; i++) {
      if (!String(t.values[i][t.col['Project']] || '').trim() || String(t.values[i][t.col['Status']] || '').trim()) continue;
      t.sh.getRange(i + 1, t.col['Status'] + 1).setFormula(statusFormula_(t, i + 1)); filled++;
    }
  }
  PropertiesService.getScriptProperties().setProperty('tasks.v', String(Date.now()));
  console.log((added.length ? 'Columns added: ' + added.join(', ') + '. ' : 'All progress columns were there. ') + 'Status formula put in ' + filled + ' rows.');
}

/** Admin phones only: the latest signed company list (the same text as the join link / QR code). Phones that read the
    sheet take a newer version of their own list by themselves; the app checks it was signed with the admin PIN. */
function setList_(body) {
  var list = String(body.list || ''), id = String(body.id || '').slice(0, 40), rev = Number(body.rev) || 0;
  if (!/^PCT[01]:[A-Za-z0-9_-]+$/.test(list) || list.length > 120000) return json_({ ok: false, error: 'bad list' });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var props = PropertiesService.getScriptProperties(), old = Number(props.getProperty('list.n') || 0);
    if (id && id === props.getProperty('list.id') && rev < Number(props.getProperty('list.rev') || 0)) return json_({ ok: false, error: 'older version' });
    if (id && id === props.getProperty('list.id') && rev === Number(props.getProperty('list.rev') || 0) && list !== list_()) return json_({ ok: false, error: 'same version' }); // v2.42.4: another admin phone saved this version already
    var n = Math.ceil(list.length / 8000), all = { 'list.n': String(n), 'list.id': id, 'list.rev': String(rev), 'list.at': iso_() };
    for (var i = 0; i < n; i++) all['list.' + i] = list.slice(i * 8000, (i + 1) * 8000); // a property holds at most 9 KB
    var ke = body.ke && typeof body.ke === 'object' ? JSON.stringify({ salt: String(body.ke.salt || ''), iv: String(body.ke.iv || ''), data: String(body.ke.data || '') }) : ''; // v2.42.5
    if (ke && ke.length <= 3000 && /^[A-Za-z0-9_-]{8,}$/.test(body.ke.data || '')) { all['list.ke'] = ke; all['list.kerev'] = String(rev); } else props.deleteProperty('list.ke');
    var sid = body.dxfSeed === undefined ? null : driveId_(body.dxfSeed); // v2.32: the plan template link of this list (blank = none)
    var sWas = props.getProperty('dxfseed.id') || '', cWas = props.getProperty('cefseed.id') || ''; // v2.43.7: the links the list had
    if (sid) all['dxfseed.id'] = sid; else if (sid === '') props.deleteProperty('dxfseed.id');
    var cid = body.cefSeed === undefined ? null : driveId_(body.cefSeed); // v2.43.6: the CEF template link of this list (blank = none)
    if (cid) all['cefseed.id'] = cid; else if (cid === '') props.deleteProperty('cefseed.id');
    if (sid !== null && sid !== sWas) tplSettingFollow_('Plan template', sWas, sid); // v2.43.7: a new link from the admin phone: the Settings row follows it (the newest wins)
    if (cid !== null && cid !== cWas) tplSettingFollow_('CEF template', cWas, cid);
    props.setProperties(all);
    for (var j = n; j < old; j++) props.deleteProperty('list.' + j);
    return json_({ ok: true, rev: rev });
  } finally { lock.releaseLock(); }
}
/** v2.32: the Drive file id of the plan template: Settings → Plan template, else the link the admin phone sent with the list. */
function driveId_(link) {
  var t = String(link || '').trim(), m = /\/d\/([A-Za-z0-9_-]{20,})/.exec(t) || /[?&]id=([A-Za-z0-9_-]{20,})/.exec(t);
  return m ? m[1] : /^[A-Za-z0-9_-]{20,80}$/.test(t) ? t : '';
}
function seedId_(s) { return driveId_(s['Plan template']) || PropertiesService.getScriptProperties().getProperty('dxfseed.id') || ''; }
/** v2.43.6: the Drive file id of the company CEF template: Settings → CEF template, else the link the admin phone sent with the list. */
function cefSeedId_(s) { return driveId_(s['CEF template']) || PropertiesService.getScriptProperties().getProperty('cefseed.id') || ''; }
/** v2.43.6: the company CEF template itself ({ ok, id, name, text }), as dxfSeed_: only this one file, its id from Settings or the list. */
function cefSeed_(s) {
  var id = cefSeedId_(s);
  if (!id) return json_({ ok: false, error: 'no cef template' });
  return tplServe_('cef', id, cefBad_, 'CEF template.dxf'); // v2.43.7: from this script's Drive first (a published one), else its public link as v2.43.6
}
/** v2.43.6: why a text is not a CEF template ('' when it is: a DXF with a sheet named CEF). */
function cefBad_(text) { return /\bSECTION\b/.test(text.slice(0, 4000)) && /AcDbLayout\r?\n\s*1\r?\nCEF\r?\n/.test(text) ? '' : 'the linked file is not a CEF template (no sheet named CEF)'; }
/** v2.32: why a text is not the prepared plan template ('' when it is: @@ fields and a sheet GEO). */
function seedBad_(text) { return !/\bSECTION\b/.test(text.slice(0, 4000)) || !/@@\w+@@/.test(text) || !/\nGEO\r?\n/.test(text) ? 'the linked file is not the prepared plan template (seed)' : ''; }
/** v2.43.6: a DXF downloaded from its Drive link (shared: Anyone with the link): { ok, id, name, size, text }; bad(text): why it is not
    the file wanted ('' when it is). */
function driveText_(id, bad, dflt) {
  var urls = ['https://drive.usercontent.google.com/download?id=' + id + '&export=download&confirm=t', 'https://drive.google.com/uc?export=download&id=' + id];
  var last = '';
  for (var i = 0; i < urls.length; i++) {
    var r;
    try { r = UrlFetchApp.fetch(urls[i], { muteHttpExceptions: true, followRedirects: true }); } catch (err) { last = String(err && err.message || err).slice(0, 200); continue; }
    if (r.getResponseCode() !== 200) { last = 'Google Drive answered HTTP ' + r.getResponseCode(); continue; }
    var text = r.getContentText('UTF-8');
    if (/<html|<!DOCTYPE html/i.test(text.slice(0, 400))) { last = 'Google Drive sent a web page: set the file\'s sharing to Anyone with the link'; continue; }
    var why = bad(text); if (why) return json_({ ok: false, error: why });
    var cd = String((r.getHeaders() || {})['Content-Disposition'] || ''), nm = /filename\*?=(?:UTF-8'')?"?([^";]+)/i.exec(cd);
    return json_({ ok: true, id: id, name: nm ? decodeURIComponent(nm[1]).slice(0, 80) : dflt, size: text.length, text: text });
  }
  return json_({ ok: false, error: last || 'Google Drive did not answer' });
}
/** v2.32: the plan template itself ({ ok, id, name, text }), downloaded from its Drive link (shared: Anyone with the link).
    Only this one file: the id comes from Settings or the admin's list, never from the request. */
function dxfSeed_(s) {
  var id = seedId_(s);
  if (!id) return json_({ ok: false, error: 'no plan template' });
  var own = tplDrive_(id, seedBad_); if (own) return json_(tplAnswer_('geo', own)); // v2.43.7: a file this script can open in its Drive (a published one): no public sharing needed
  var urls = ['https://drive.usercontent.google.com/download?id=' + id + '&export=download&confirm=t', 'https://drive.google.com/uc?export=download&id=' + id];
  var last = '';
  for (var i = 0; i < urls.length; i++) {
    var r;
    try { r = UrlFetchApp.fetch(urls[i], { muteHttpExceptions: true, followRedirects: true }); } catch (err) { last = String(err && err.message || err).slice(0, 200); continue; }
    if (r.getResponseCode() !== 200) { last = 'Google Drive answered HTTP ' + r.getResponseCode(); continue; }
    var text = r.getContentText('UTF-8');
    if (/<html|<!DOCTYPE html/i.test(text.slice(0, 400))) { last = 'Google Drive sent a web page: set the template file\'s sharing to Anyone with the link'; continue; }
    if (!/\bSECTION\b/.test(text.slice(0, 4000)) || !/@@\w+@@/.test(text) || !/\nGEO\r?\n/.test(text)) return json_({ ok: false, error: 'the linked file is not the prepared plan template (seed)' });
    var cd = String((r.getHeaders() || {})['Content-Disposition'] || ''), nm = /filename\*?=(?:UTF-8'')?"?([^";]+)/i.exec(cd);
    return json_({ ok: true, id: id, name: nm ? decodeURIComponent(nm[1]).slice(0, 80) : 'plan template.dxf', size: text.length, text: text });
  }
  return json_({ ok: false, error: last || 'Google Drive did not answer' });
}
/* ---- v2.43.7: the plan templates published from the admin phone ----
   The owner: "there will be 4 dxf template. 2 for testing (Geo and CEF) to be use by admin user only and 2 for published template to be use
   by all user (Geo and CEF)" and "Publish uploads it". The admin phone (Admin key) sends the testing template; it is kept in the Drive folder
   TPL_FOLDER of this script's owner, the one published before renamed "… (replaced <date>)", its id and details in the script properties
   (tpl.<kind>.id / name / size / at / by / client) and its link in the Settings row the phones' requests read (Plan template, CEF template). */
var TPL_FOLDER = 'G-eSAA templates', TPL_MAX = 12 * 1024 * 1024; // a DXF up to about 10 MB (the request carries it as text)
var TPL_KIND = { geo: { row: 'Plan template', prop: 'dxfseed.id', file: 'G-eSAA plan template', bad: function (t) { return seedBad_(t); } },
  cef: { row: 'CEF template', prop: 'cefseed.id', file: 'G-eSAA CEF template', bad: function (t) { return cefBad_(t); } } };
/** The folder of the published templates in this script owner's Drive (made the first time; its id kept). */
function tplFolder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('tpl.folder');
  if (id) { try { var f0 = DriveApp.getFolderById(id); if (!f0.isTrashed()) return f0; } catch (e) { /* gone: found or made again below */ } }
  var it = DriveApp.getFoldersByName(TPL_FOLDER), f = null;
  while (it.hasNext()) { var c = it.next(); if (!c.isTrashed()) { f = c; break; } }
  if (!f) f = DriveApp.createFolder(TPL_FOLDER);
  props.setProperty('tpl.folder', f.getId());
  return f;
}
/** A Drive link to a file. */
function tplLink_(id) { return 'https://drive.google.com/file/d/' + id + '/view'; }
/** The Settings row <name> set to the link of id ('' clears it), the row added when it is missing. */
function tplSettingSet_(name, id) {
  var st = book_().getSheetByName('Settings'); if (!st) return;
  var v = st.getLastRow() >= 2 ? st.getRange(2, 1, st.getLastRow() - 1, 1).getValues() : [];
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim() === name) { st.getRange(i + 2, 2).setValue(id ? tplLink_(id) : ''); return; }
  var d = DEFAULT_SETTINGS.filter(function (x) { return x[0] === name; })[0];
  st.getRange(st.getLastRow() + 1, 1, 1, 3).setNumberFormat('@').setValues([[name, id ? tplLink_(id) : '', d ? d[2] : '']]);
}
/** A new link from the admin phone (setList): the Settings row follows it, so the newest wins. A link removed clears the row only when the
    row held that link (a link typed there by hand stays). */
function tplSettingFollow_(name, was, id) {
  var row = driveId_(settings_()[name]);
  if (id) { if (row !== id) tplSettingSet_(name, id); }
  else if (row && row === was) tplSettingSet_(name, '');
}
/** A file this script can open (its owner's Drive, or shared with them), when it is the kind wanted: { id, name, size, text }, else null. */
function tplDrive_(id, bad) {
  try {
    var f = DriveApp.getFileById(id); if (f.isTrashed()) return null;
    var text = f.getBlob().getDataAsString('UTF-8'); if (bad(text)) return null; // (not the file wanted: the public link is tried, and says why)
    return { id: id, name: String(f.getName() || '').slice(0, 80), size: text.length, text: text };
  } catch (e) { return null; } // (not in this Drive, or Drive not allowed yet: the public link as before)
}
/** The answer for the phones: the file, with who published it and when when it is the one published. */
function tplAnswer_(kind, f) {
  var P = PropertiesService.getScriptProperties(), o = { ok: true, id: f.id, name: f.name, size: f.size, text: f.text };
  if (P.getProperty('tpl.' + kind + '.id') === f.id) { o.name = P.getProperty('tpl.' + kind + '.name') || o.name; o.at = P.getProperty('tpl.' + kind + '.at') || ''; o.by = P.getProperty('tpl.' + kind + '.by') || ''; var cl = P.getProperty('tpl.' + kind + '.client'); if (cl) o.client = cl; o.pub = true; }
  return o;
}
/** The CEF template for the phones: from this script's Drive, else its public link (as v2.43.6). */
function tplServe_(kind, id, bad, dflt) {
  var own = tplDrive_(id, bad); if (own) return json_(tplAnswer_(kind, own));
  return driveText_(id, bad, dflt);
}
/** The admin phone publishes a template (Admin key, checked by doPost): { kind: 'geo' | 'cef', name, text, by, client }. Saved in the folder,
    the one published before renamed, the Settings row and the properties set. Answers { ok, kind, id, name, size, at, by, link, replaced }. */
function publishTemplate_(body, s) {
  var kind = String(body.kind || ''), K = TPL_KIND[kind];
  if (!K) return json_({ ok: false, error: 'kind' });
  var text = typeof body.text === 'string' ? body.text : '';
  if (!text) return json_({ ok: false, error: 'no file' });
  if (text.length > TPL_MAX) return json_({ ok: false, error: 'too large (' + Math.round(text.length / 1048576) + ' MB; at most ' + Math.round(TPL_MAX / 1048576) + ' MB)' });
  var why = K.bad(text); if (why) return json_({ ok: false, error: why.replace('the linked file', 'this file') });
  var clean = function (v, n) { return String(v || '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n); };
  var name = clean(body.name, 80).replace(/[\\/:*?"<>|]+/g, '_') || K.file, by = clean(body.by, 120), client = clean(body.client, 80);
  if (!/\.dxf$/i.test(name)) name += '.dxf';
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    var props = PropertiesService.getScriptProperties(), folder = tplFolder_(), at = iso_(), day = Utilities.formatDate(new Date(Date.now()), Session.getScriptTimeZone(), 'yyyy-MM-dd');
    var file = folder.createFile(Utilities.newBlob(text, 'application/dxf', name)), id = file.getId(), old = props.getProperty('tpl.' + kind + '.id'), replaced = '';
    if (old && old !== id) {
      try { var of = DriveApp.getFileById(old); replaced = of.getName().replace(/\.dxf$/i, '') + ' (replaced ' + day + ').dxf'; of.setName(replaced); } // kept: the owner can go back to it
      catch (e) { replaced = ''; }
    }
    var all = {}; all['tpl.' + kind + '.id'] = id; all['tpl.' + kind + '.name'] = name; all['tpl.' + kind + '.size'] = String(text.length); all['tpl.' + kind + '.at'] = at; all['tpl.' + kind + '.by'] = by; all[K.prop] = id;
    props.setProperties(all);
    if (client) props.setProperty('tpl.' + kind + '.client', client); else props.deleteProperty('tpl.' + kind + '.client');
    tplSettingSet_(K.row, id); // the Settings row shows the template the phones get (the newest wins)
    return json_({ ok: true, kind: kind, id: id, name: name, size: text.length, at: at, by: by, link: tplLink_(id), replaced: replaced });
  } catch (err) {
    var m = String(err && err.message || err).slice(0, 200);
    return json_({ ok: false, error: /permission|authori[sz]|auth.drive/i.test(m) ? 'Google Drive is not allowed yet: open the script, run setup once more and allow Google Drive' : 'Google Drive: ' + m });
  } finally { lock.releaseLock(); }
}
/** v2.34: a company's logo: a company key sets its own company's, the Admin key any company's. The picture is small (G-eSAA
    makes it at most 600 × 220 px, under 34 KB), kept as text in one cell of the Logos tab. */
function setLogo_(body, s, ad) {
  var w = lookOf_(body, s, ad); if (!w) return no_('Only your company\'s coordinator sets the logo now: update G-eSAA, or ask them.', { code13: 'coord' }); // v2.43.13
  var company = w.co;
  var type = String(body.type || ''), data = String(body.data || '');
  if (!company) return json_({ ok: false, error: 'company' });
  if (!/^image\/(png|jpeg)$/.test(type) || !/^[A-Za-z0-9+\/=]+$/.test(data) || data.length > 48000) return json_({ ok: false, error: 'picture' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = book_(), sh = ss.getSheetByName('Logos');
    if (!sh) { sh = ss.insertSheet('Logos'); sh.getRange(1, 1, 1, 4).setValues(TABS.Logos); sh.setFrozenRows(1); }
    var at = iso_(), row = [cellSafe_(company, 100), at, type, data], n = sh.getLastRow(), found = 0;
    if (n > 1) { var names = sh.getRange(2, 1, n - 1, 1).getValues(); for (var i = 0; i < names.length; i++) if (normCo_(names[i][0]) === normCo_(company)) { found = i + 2; break; } }
    var r = sh.getRange(found || n + 1, 1, 1, 4); r.setNumberFormat('@'); r.setValues([row]); sh.getRange(found || n + 1, colOf_(sh, 'Set by', 4, true) + 1).setNumberFormat('@').setValue(cellSafe_(w.by, 80)); // v2.43.13: who
    return json_({ ok: true, company: company, at: at });
  } finally { lock.releaseLock(); }
}
/** v2.41: the admin phone makes an invite for one or more companies (each must have a key in CompanyKeys). */
function makeInvite_(body, s, coord) { // (v2.43.13: coord: a coordinator's Field partner link of an older app)
  var keys = companyKeys_(), want = (Array.isArray(body.cos) ? body.cos : []).map(function (c) { return String(c || '').replace(/\s+/g, ' ').trim().slice(0, 100); }).filter(String).slice(0, 50);
  if (!want.length) return json_({ ok: false, error: 'companies' });
  // v2.42: ['*'] = any vendor: any company of the Companies tab that is not an admin company, checked when the invite is used (so a
  //        vendor added later can use it too); its key must be in CompanyKeys then
  var anyVendor = want.length === 1 && want[0] === '*';
  if (Object.keys(keys).length && (anyVendor || want.some(function (c) { return isOwnerCo_(normCo_(c), keys); }))) return no_(SAY_ADMIN, { code13: 'update' }); // v2.43.13: all vendors, or the admins' company: only by an admin phone (invite2)
  if (anyVendor) want = ['* (any vendor)'];
  // v2.43.10: a sheet without company keys: the Admin key's invite needs none (who joins gets the Read key, redeemInvite_)
  var missing = anyVendor || !Object.keys(keys).length ? [] : want.filter(function (c) { return !keys[normCo_(c)]; });
  if (missing.length) return json_({ ok: false, error: 'no company key for ' + missing.join(', ') + ' (run makeCompanyKeys)' });
  var now = new Date(Date.now()), until = new Date(now.getTime() + LINK_MS); // v2.43.13: 30 minutes, whatever is asked
  var A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), code = '';
  for (var i = 0; i < 14; i++) code += A.charAt(parseInt(hex.substr(i * 2, 2), 16) % A.length);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = book_(), sh = ss.getSheetByName('Invites');
    if (!sh) { sh = ss.insertSheet('Invites'); sh.getRange(1, 1, 1, 8).setValues(TABS.Invites).setFontWeight('bold'); sh.setFrozenRows(1); }
    var r = sh.getRange(sh.getLastRow() + 1, 1, 1, 8); r.setNumberFormat('@');
    r.setValues([[code, cellSafe_(want.join(' | '), 6000), now.toISOString(), until.toISOString(), 'Yes', '0', '50', cellSafe_(body.by, 120)]]); // v2.42.4: " | " (a name may hold "," "/" "&")
    var nm = cellSafe_(body.byName, 80); if (nm) sh.getRange(sh.getLastRow(), inviteNameCol_(sh, true) + 1).setNumberFormat('@').setValue(nm); // v2.43.10: Made by name
    // v2.43.8: a Coordinator link (the joiner chooses Coordinator or Field partner) or a Field partner link, for one company
    var role = !coord || anyVendor || want.length !== 1 ? '' : body.role === 'fp' ? 'Field partner' + (teamEmail_(body.tc) ? ' (team of ' + teamEmail_(body.tc) + ')' : '') : '';
    if (role) sh.getRange(sh.getLastRow(), inviteRoleCol_(sh, true) + 1).setNumberFormat('@').setValue(role);
  } finally { lock.releaseLock(); }
  var ans = { ok: true, code: code, until: until.toISOString().slice(0, 10), end: until.toISOString(), now: iso_(), inv: 1 }; // v2.42.6: inv: the short link (inv=) works
  if (role) ans.role = body.role; // v2.43.8
  return json_(ans);
}
/** v2.42.6: Invite a coworker on a phone with a company key: an invite for that key's company only (14 days, at most 50 uses). */
function makeInviteKey_(body, s) {
  var own = keyOwner_(companyKeys_(), body.ckey);
  if (!own) return json_({ ok: false, error: 'company key' });
  var b = { cos: [own.name], days: Number(body.days) || 14, by: String(body.by || '').slice(0, 100) + ' · key:' + keyPrint_(companyKeys_()[own.company].key), byName: body.byName }; // the key that made it (inviteRow_); v2.43.10: the days asked (14 for older apps), the maker's name
  if (body.role === 'fp') { // v2.43.8: an approved coordinator's Field partner link: who joins with it is a Field Partner in their team at once
    var e = teamEmail_(body.email), cr = e && own.team && teamTokOk_(own, e, body.tok) ? teamFind_(teamTab_('Team'), own.company, function (v) { return v.email.toLowerCase() === e; }) : null;
    if (!cr || !coordOk_(cr.v)) return json_({ ok: false, error: 'role' });
    b.role = 'fp'; b.tc = e;
  } else return no_(SAY_COWORKER, { code13: 'update' }); // v2.43.13: a company key alone invites nobody
  return makeInvite_(b, s, true);
}
/** v2.42.6: a short print of a company key (an invite made with a key stops when that company's key is replaced). */
function keyPrint_(k) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, normKey_(k))).slice(0, 8); }
/** v2.42.6: the invite with this code as Invites keeps it: its row (0-based), or an error (invite, closed, expired, used). */
function inviteRow_(sh, code, late) { // (v2.43.13: late: they started in time)
  if (code.length < 8 || !sh || sh.getLastRow() < 2) return { error: 'invite' };
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues(), at = -1;
  for (var i = 0; i < rows.length; i++) if (String(rows[i][0]).toUpperCase().replace(/[^A-Z0-9]/g, '') === code) { at = i; break; }
  if (at < 0) return { error: 'invite' };
  var row = rows[at], raw = sh.getRange(at + 2, 4).getValues()[0][0], uses = Number(row[5]) || 0, max = String(row[6]).trim() === '' ? 1e9 : Number(row[6]) || 0;
  if (/^n/i.test(String(row[4]).trim())) return { error: 'closed', at: at, row: row };
  var end = linkEnd_(sh.getRange(at + 2, 3).getValue(), raw); // v2.43.13: 30 minutes after Made, whatever Valid until says
  if (!late && end < Date.now()) return { error: 'expired', at: at, row: row, until: end ? iso_(end).slice(0, 10) : '', end: end ? iso_(end) : '' }; // (v2.43.10: when it ended)
  if (uses >= max) return { error: 'used', at: at, row: row, max: max }; // (v2.43.10: how many it was for)
  var kp = /· key:([A-Za-z0-9_-]{8})\s*$/.exec(String(row[7])); // made with a company key (Invite a coworker): only while that key is the company's
  if (kp) { var kk = companyKeys_()[inviteCos_(row[1])[0]]; if (!kk || keyPrint_(kk.key) !== kp[1]) return { error: 'closed', at: at, row: row }; }
  return { at: at, row: row, uses: uses, max: max, end: end };
}
/** v2.42.6: a short invite link (…#i=…): the invite's companies (as written in its row; any: any vendor) and the company list.
    Nothing is counted or handed out here: the company key comes with redeemInvite, as before. */
function inviteInfo_(code0, more, new13) {
  var code = String(code0 || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
  var ish = book_().getSheetByName('Invites'), r = inviteRow_(ish, code);
  if (r.error) { // v2.43.10 (more: the app of beta 7.59 asks with ix=1): when it ended, how many it was for, who made it
    var bad = { ok: false, error: r.error };
    bad.now = iso_(); if (r.end) bad.end = r.end; if (r.row && new13) bad.kind = invKind_(ish, r.at).kind;
    if (more && r.row) { if (r.until) bad.until = r.until; if (r.max) bad.max = r.max; var bn = inviteByName_(ish, r.at); if (bn) bad.by = bn; }
    return json_(bad);
  }
  var I = invKind_(ish, r.at); if (I.kind && !new13) return no_(SAY_UPDATE, { code13: 'update' }); // v2.43.13: an older app cannot join with it
  var list = list_(); if (!list) return json_({ ok: false, error: 'no list' });
  var cell = String(r.row[1]), out = { ok: true, list: list, listRev: Number(PropertiesService.getScriptProperties().getProperty('list.rev') || 0), until: iso_(r.end).slice(0, 10), end: iso_(r.end), now: iso_(), strict: Object.keys(companyKeys_()).length > 0 }; if (I.kind) { out.kind = I.kind; out.tools = I.tools; }
  if (/^\s*\*/.test(cell)) out.any = true;
  else {
    var keys = companyKeys_(), raw = {}, add = function (x) { var t = String(x).replace(/\s+/g, ' ').trim(), k = normCo_(t); if (k && !raw[k]) raw[k] = t; };
    cell.split('|').forEach(add); add(cell); cell.split(/\s*(?:[,;\/&+\n]|\band\b)\s*/i).forEach(add); // each name as written
    out.cos = inviteCos_(cell).map(function (c) { return keys[c] ? keys[c].name : raw[c] || c; }).slice(0, 50); // as CompanyKeys writes it
  }
  inviteRoleOut_(out, book_().getSheetByName('Invites'), r.at); // v2.43.8: a Coordinator or Field partner link says so
  if (more) { out.by = inviteByName_(ish, r.at); out.joined = r.uses; out.max = r.max >= 1e9 ? 0 : r.max; } // v2.43.10: its maker's name (never the email), how many joined
  return json_(out);
}
/** v2.42.6: Move to another phone: the user's details (the app's own text, as in the long link) kept 6 hours in the script's cache,
    under a code; the new phone takes them once (moveTake_). Needs the Read key, a company key or the Admin key. */
function makeMove_(body, s) {
  var ok = (s['Read key'] && String(body.rkey || '') === s['Read key']) || (s['Admin key'] && String(body.key || '') === s['Admin key']) || !!keyOwner_(companyKeys_(), body.ckey);
  if (!ok) return json_({ ok: false, error: 'key' });
  var mv = String(body.mv || '');
  if (!/^[A-Za-z0-9_-]{8,6000}$/.test(mv)) return json_({ ok: false, error: 'bad move' });
  var A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), code = '';
  for (var i = 0; i < 14; i++) code += A.charAt(parseInt(hex.substr(i * 2, 2), 16) % A.length);
  CacheService.getScriptCache().put('mv.' + code, mv, 21600);
  return json_({ ok: true, code: code, hours: 6 });
}
function moveTake_(code0) {
  var code = String(code0 || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24), cache = CacheService.getScriptCache();
  if (code.length < 8) return json_({ ok: false, error: 'move' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var mv = cache.get('mv.' + code);
    if (!mv) return json_({ ok: false, error: 'move' });
    if (!cache.get('mvt.' + code)) { cache.put('mv.' + code, mv, 600); cache.put('mvt.' + code, '1', 600); } // once: 10 more minutes after it is first opened (a retry, the app and the browser)
    var list = list_();
    return json_({ ok: true, mv: mv, list: list || null, listRev: Number(PropertiesService.getScriptProperties().getProperty('list.rev') || 0) });
  } finally { lock.releaseLock(); }
}

/* ---- v2.42.6: credits (1 credit = 1 m of a survey's route, charged once per project on its KMZ / DXF export) ---- */
var CR_COLS = 8, CRLOG_COLS = 9;
function creditsTab_(ss) {
  var sh = ss.getSheetByName('Credits');
  if (!sh) { sh = ss.insertSheet('Credits'); sh.getRange(1, 1, 1, CR_COLS).setValues(TABS.Credits).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
/** Who asks: the email, and the company from the company key (the sheet uses them) or as the phone says (no company keys). */
/* ---- v2.43.12: TomTom satellite close-ups ---- */
var TT_ROWS = ['TomTom satellite', 'TomTom key', 'TomTom from zoom', 'Esri ends at zoom (if Esri\'s tile map can\'t be read)', 'TomTom satellite tiles a day per phone',
  'TomTom roads tiles a day per phone', 'TomTom satellite tiles a month (all phones)', 'TomTom roads tiles a month (all phones)'];
function ttNum_(v, d, lo, hi) { var t = String(v === undefined || v === null ? '' : v).trim(), n = Math.round(Number(t)); return t !== '' && isFinite(n) && n >= lo && n <= hi ? n : d; }
/** The TomTom settings for a read (tt=1): on, the zooms, the caps, this month's totals; the key only when TomTom satellite is Yes. */
function ttInfo_(s) {
  var on = yes_(s['TomTom satellite']), key = String(s['TomTom key'] || '').trim(), m = mapUseMonth_();
  var o = { on: on && !!key, fromZoom: ttNum_(s['TomTom from zoom'], 15, 1, 19), esriEnd: ttNum_(s[TT_ROWS[3]], 19, 1, 23),
    satDay: ttNum_(s[TT_ROWS[4]], 300, 0, 1e7), vecDay: ttNum_(s[TT_ROWS[5]], 150, 0, 1e7), satMonth: ttNum_(s[TT_ROWS[6]], 180000, 0, 1e9), vecMonth: ttNum_(s[TT_ROWS[7]], 180000, 0, 1e9),
    month: m.month, monthSat: m.sat, monthVec: m.vec };
  if (o.on) o.key = key;
  return o;
}
/** This UTC month's totals of the Map use tab (all phones). */
function mapUseMonth_() {
  var month = iso_().slice(0, 7), sh = book_().getSheetByName('Map use'), out = { month: month, sat: 0, vec: 0, oth: 0 };
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues().forEach(function (r) {
    var d = r[0] instanceof Date ? r[0].toISOString().slice(0, 10) : String(r[0]).trim();
    if (d.slice(0, 7) !== month) return;
    out.sat += Math.max(0, Number(r[2]) || 0); out.vec += Math.max(0, Number(r[3]) || 0); out.oth += Math.max(0, Number(r[4]) || 0);
  });
  return out;
}
/** A phone's TomTom requests a day ({ id, rows: [{ date, sat, vec, oth }] }), added to its row of that date (one row a day and email).
    The same id again (an answer the phone did not get): not added twice. → this month's totals. */
function mapUse_(body, s) {
  var w = creditWho_(body, s);
  if (w.error) return json_({ ok: false, error: w.error });
  var id = String(body.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  if (id.length < 6) return json_({ ok: false, error: 'id' });
  var rows = (Array.isArray(body.rows) ? body.rows : []).slice(0, 40).filter(function (r) { return r && /^\d{4}-\d\d-\d\d$/.test(String(r.date || '')); }).map(function (r) {
    var n = function (v) { return Math.max(0, Math.min(1e6, Math.round(Number(v) || 0))); }; return { date: String(r.date), sat: n(r.sat), vec: n(r.vec), oth: n(r.oth) }; });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var props = PropertiesService.getScriptProperties(), seen = []; try { seen = JSON.parse(props.getProperty('mapuse.ids') || '[]'); } catch (e) { seen = []; }
    if (seen.indexOf(id) < 0) {
      var ss = book_(), sh = ss.getSheetByName('Map use');
      if (!sh) { sh = ss.insertSheet('Map use'); sh.getRange(1, 1, 1, TABS['Map use'][0].length).setValues(TABS['Map use']).setFontWeight('bold'); sh.setFrozenRows(1); }
      var last = sh.getLastRow(), have = last > 1 ? sh.getRange(2, 1, last - 1, 5).getValues() : [], now = iso_();
      rows.forEach(function (r) {
        if (!r.sat && !r.vec && !r.oth) return;
        var at = -1;
        for (var i = 0; i < have.length; i++) { var d = have[i][0] instanceof Date ? have[i][0].toISOString().slice(0, 10) : String(have[i][0]).trim(); if (d === r.date && String(have[i][1]).trim().toLowerCase() === w.email) { at = i; break; } }
        if (at >= 0) { var v = [Number(have[at][2]) + r.sat, Number(have[at][3]) + r.vec, Number(have[at][4]) + r.oth]; sh.getRange(at + 2, 3, 1, 4).setValues([[v[0], v[1], v[2], now]]); have[at][2] = v[0]; have[at][3] = v[1]; have[at][4] = v[2]; }
        else { var nr = sh.getLastRow() + 1; sh.getRange(nr, 1, 1, 2).setNumberFormat('@').setValues([[r.date, w.email]]); sh.getRange(nr, 3, 1, 4).setValues([[r.sat, r.vec, r.oth, now]]); have.push([r.date, w.email, r.sat, r.vec, r.oth]); }
      });
      seen.push(id); props.setProperty('mapuse.ids', JSON.stringify(seen.slice(-300)));
    }
    var m = mapUseMonth_();
    return json_({ ok: true, id: id, month: m.month, monthSat: m.sat, monthVec: m.vec });
  } finally { lock.releaseLock(); }
}
function creditWho_(p, s) {
  var email = String(p.email || '').trim().toLowerCase().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'email' };
  if (isAdmin_({ akey: p.akey }, s)) return { email: email, admin: true };
  var keys = companyKeys_(), strict = Object.keys(keys).length > 0, own = keyOwner_(keys, p.ckey);
  if (strict && !own) return { error: 'company key' };
  if (!own && !(s['Read key'] && String(p.key || '') === s['Read key'])) return { error: 'key' };
  var company = own ? own.name : String(p.company || '').replace(/\s+/g, ' ').trim().slice(0, 100), nc = normCo_(company);
  return { email: email, company: company, nc: nc, strict: strict, admin: !!(own && own.all) || (!!nc && seeAll_().indexOf(nc) >= 0) };
}
/** Unlimited: Yes, or a date (unlimited until the end of that day). */
function unlimited_(v) {
  if (v instanceof Date) return v.getTime() + 86400000 > Date.now();
  var t = String(v || '').trim(); if (yes_(t)) return true;
  var y, mo, da, m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t), m2 = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
  if (m) { y = +m[1]; mo = +m[2]; da = +m[3]; }
  else if (m2) { y = +m2[3]; if (+m2[1] > 12) { da = +m2[1]; mo = +m2[2]; } else { mo = +m2[1]; da = +m2[2]; } } // D/M/YYYY when the first is above 12, else M/D/YYYY (as Sheets)
  else return false;
  var d = new Date(y, mo - 1, da);
  if (isNaN(d.getTime()) || d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return false; // 31/02 and the like: not a date
  return d.getTime() + 86400000 > Date.now();
}
/** The Credits row of an email: {r (sheet row), company, credits, unl, used}, or null. */
function creditRow_(sh, email) {
  if (!sh || sh.getLastRow() < 2) return null;
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, CR_COLS).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim().toLowerCase() === email) return { r: i + 2, company: String(v[i][1]).trim(), credits: Number(v[i][2]) || 0, unl: unlimited_(v[i][3]), until: untilOf_(v[i][3]), used: Number(v[i][4]) || 0, bal: String(v[i][5]) };
  return null;
}
/** v2.42.7: the date of "Unlimited until …" as YYYY-MM-DD ('' for Yes, No or no date). */
function untilOf_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  var t = String(v || '').trim(); if (!t || yes_(t) || !unlimited_(t)) return '';
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t), m2 = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t), p2 = function (x) { return ('0' + x).slice(-2); };
  if (m) return m[1] + '-' + p2(m[2]) + '-' + p2(m[3]);
  if (m2) return +m2[1] > 12 ? m2[3] + '-' + p2(m2[2]) + '-' + p2(m2[1]) : m2[3] + '-' + p2(m2[1]) + '-' + p2(m2[2]);
  return '';
}
/** v2.42.7: a new row of the Credits tab (the Balance a formula). */
function creditAdd_(sh, email, company, free, how) {
  var r = Math.max(2, sh.getLastRow() + 1);
  sh.getRange(r, 1, 1, 2).setNumberFormat('@').setValues([[email, company]]);
  sh.getRange(r, 3, 1, 6).setValues([[free, 'No', 0, '=N(C' + r + ')-N(E' + r + ')', '', 'Added by G-eSAA ' + iso_().slice(0, 10) + (how ? ' (' + how + ')' : '')]]);
  return r;
}
/** v2.42.7: the Credits tab for the admin phone (User credits): each user's credits, used, balance and unlimited. */
function creditList_(s) {
  var sh = book_().getSheetByName('Credits'), users = [];
  if (sh && sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, CR_COLS).getValues().forEach(function (r) {
    var email = String(r[0]).trim().toLowerCase(); if (!email) return;
    var credits = Number(r[2]) || 0, used = Number(r[4]) || 0, unl = unlimited_(r[3]);
    users.push({ email: email, company: String(r[1]).trim(), credits: credits, used: used, bal: credits - used, unl: unl, until: unl ? untilOf_(r[3]) : '', set: String(r[3] instanceof Date ? untilOf_(r[3]) : r[3]).trim().slice(0, 20), last: String(r[6] instanceof Date ? r[6].toISOString() : r[6]).slice(0, 30) });
  });
  return json_({ ok: true, on: yes_(s['Credits']), free: Math.max(0, Number(s['Free credits for a new user (m)']) || 0), users: users });
}
/** v2.42.7: the admin phone changes one user's credits: add (+m), set (the balance becomes m), unl (Yes, or until a date), limit (No).
    The user is added when not listed yet. Each change is written in the Credit log (by whom). */
function setCredit_(body, s) {
  var email = String(body.email || '').trim().toLowerCase().slice(0, 120), op = String(body.op || ''), m = Math.round(Number(body.m));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, error: 'email' });
  if (!/^(add|set|unl|limit)$/.test(op)) return json_({ ok: false, error: 'op' });
  if ((op === 'add' || op === 'set') && !(isFinite(m) && m >= 0 && m <= 1e7)) return json_({ ok: false, error: 'metres' });
  var until = String(body.until || '').trim();
  if (op === 'unl' && until && !(/^\d{4}-\d{2}-\d{2}$/.test(until) && unlimited_(until))) return json_({ ok: false, error: 'date' }); // a real date, today or later
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = book_(), sh = creditsTab_(ss), row = creditRow_(sh, email);
    if (!row) { creditAdd_(sh, email, String(body.company || '').replace(/\s+/g, ' ').trim().slice(0, 100), 0, 'by the admin'); row = creditRow_(sh, email); }
    var what;
    if (op === 'add') { sh.getRange(row.r, 3).setValue(row.credits + m); what = 'admin: +' + m + ' m'; }
    else if (op === 'set') { sh.getRange(row.r, 3).setValue(row.used + m); what = 'admin: balance set to ' + m + ' m'; }
    else if (op === 'unl') { sh.getRange(row.r, 4).setNumberFormat('@').setValue(until || 'Yes'); what = 'admin: unlimited' + (until ? ' until ' + until : ''); }
    else { sh.getRange(row.r, 4).setValue('No'); what = 'admin: limited (no longer unlimited)'; }
    if (row.bal === '') sh.getRange(row.r, 6).setValue('=N(C' + row.r + ')-N(E' + row.r + ')');
    var after = creditRow_(sh, email);
    var log = ss.getSheetByName('Credit log') || (function () { var x = ss.insertSheet('Credit log'); x.getRange(1, 1, 1, CRLOG_COLS).setValues(TABS['Credit log']).setFontWeight('bold'); x.setFrozenRows(1); return x; })();
    var lr = log.getLastRow() + 1;
    log.getRange(lr, 1, 1, 5).setNumberFormat('@').setValues([[iso_(), email, after.company, '(admin)', '']]);
    log.getRange(lr, 6, 1, 4).setValues([['', 0, (what + (body.by ? ' by ' + String(body.by).slice(0, 120) : '')).replace(/^[=+@-]+/, ''), after.unl ? '' : after.credits - after.used]]);
    return json_({ ok: true, user: { email: email, company: after.company, credits: after.credits, used: after.used, bal: after.credits - after.used, unl: after.unl, until: after.until } });
  } finally { lock.releaseLock(); }
}
/** v2.42.7: Run from the editor: every vendor email of the Invite log that is not in the Credits tab yet is added (with the free credits),
    so you can give credits before those users export, also to users still on a G-eSAA older than 2.42.6. */
function addCreditUsers() {
  var ss = book_(), s = settings_(), sh = creditsTab_(ss), log = ss.getSheetByName('Invite log'), admins = seeAll_();
  var free = Math.max(0, Number(s['Free credits for a new user (m)']) || 0), added = 0, skipped = 0;
  if (!log || log.getLastRow() < 2) { console.log('The Invite log is empty: users are added at their first sync (G-eSAA 2.42.6 or later).'); return; }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var have = {}; if (sh.getLastRow() >= 2) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(function (r) { have[String(r[0]).trim().toLowerCase()] = true; });
    log.getRange(2, 1, log.getLastRow() - 1, 6).getDisplayValues().forEach(function (r) {
      var email = String(r[5]).trim().toLowerCase(), company = String(r[2]).trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || have[email]) return;
      if (admins.indexOf(normCo_(company)) >= 0) { skipped++; return; } // the admin company never needs credits
      creditAdd_(sh, email, company, free, 'from the Invite log'); have[email] = true; added++;
    });
  } finally { lock.releaseLock(); }
  console.log(added + ' users added to the Credits tab' + (skipped ? ' (' + skipped + ' of the admin company left out: they never need credits)' : '') + '.');
}
/** What the phone shows (a read with the user's email): on/off, unlimited, the balance. */
function creditInfo_(p, s) {
  if (!yes_(s['Credits'])) return { on: false };
  var w = creditWho_(p, s);
  if (w.error) return { on: true, err: w.error };
  if (w.admin) return { on: true, unl: true, admin: true };
  var ss = book_(), row = creditRow_(ss.getSheetByName('Credits'), w.email), free = Math.max(0, Number(s['Free credits for a new user (m)']) || 0);
  if (!row && w.company) { // v2.42.7: a new user is listed at their first sync (the admin sees everyone and can give credits before the first export)
    var lock = LockService.getScriptLock();
    if (lock.tryLock(10000)) {
      try { var sh = creditsTab_(ss); row = creditRow_(sh, w.email); if (!row) { creditAdd_(sh, w.email, w.company, free, 'first sync'); row = creditRow_(sh, w.email); } } finally { lock.releaseLock(); }
    }
  }
  if (!row) return { on: true, unl: false, bal: free, given: free, used: 0, fresh: true };
  if (w.strict && row.company && normCo_(row.company) !== w.nc) return { on: true, err: 'company' };
  return { on: true, unl: row.unl, until: row.unl ? row.until : '', bal: row.credits - row.used, given: row.credits, used: row.used };
}
/** The metres of a project already counted (the longest route logged for its key). */
function coveredM_(ss, pkey) {
  var sh = ss.getSheetByName('Credit log'); if (!sh || sh.getLastRow() < 2) return 0;
  var v = sh.getRange(2, 5, sh.getLastRow() - 1, 2).getValues(), m = 0;
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === pkey) m = Math.max(m, Number(v[i][1]) || 0);
  return m;
}
/** A vendor's export: the new metres of the route are charged (allowNeg: a charge from a phone that exported offline). */
function credit_(body, s) {
  if (!yes_(s['Credits'])) return json_({ ok: true, off: true });
  var w = creditWho_(body, s);
  if (w.error) return json_({ ok: false, error: w.error });
  if (w.admin) return json_({ ok: true, unl: true, admin: true });
  var route = Math.max(0, Math.min(1e7, Math.round(Number(body.route) || 0))), pkey = String(body.pkey || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  if (pkey.length < 6) return json_({ ok: false, error: 'project' });
  var kind = /^(kmz|dxf|pdf)$/.test(String(body.kind)) ? String(body.kind) : 'export', project = String(body.project || '').replace(/^[=+@-]+/, '').slice(0, 120);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = book_(), sh = creditsTab_(ss), now = iso_(), row = creditRow_(sh, w.email);
    if (!row) { // a new email: added with the free credits
      var free = Math.max(0, Number(s['Free credits for a new user (m)']) || 0), r = creditAdd_(sh, w.email, w.company, free, 'first export');
      row = { r: r, company: w.company, credits: free, unl: false, used: 0, bal: 'x' };
    } else if (w.strict && row.company && normCo_(row.company) !== w.nc) return json_({ ok: false, error: 'credit company' }); // the email is another company's
    else if (!row.company && w.company) sh.getRange(row.r, 2).setNumberFormat('@').setValue(w.company);
    if (row.bal === '') sh.getRange(row.r, 6).setValue('=N(C' + row.r + ')-N(E' + row.r + ')'); // a row the admin typed: its balance
    var covered = coveredM_(ss, pkey), charge = Math.max(0, route - covered), bal = row.credits - row.used;
    if (!row.unl && charge > 0 && charge > bal && !body.allowNeg) return json_({ ok: false, error: 'credits', need: charge, bal: bal, route: route, covered: covered });
    var paid = row.unl ? 0 : charge;
    if (paid > 0) sh.getRange(row.r, 5).setValue(row.used + paid);
    sh.getRange(row.r, 7).setValue(now);
    if (charge > 0) { // the project's new metres (also for an unlimited user: they count for the project)
      var log = ss.getSheetByName('Credit log') || (function () { var x = ss.insertSheet('Credit log'); x.getRange(1, 1, 1, CRLOG_COLS).setValues(TABS['Credit log']).setFontWeight('bold'); x.setFrozenRows(1); return x; })();
      var lr = log.getLastRow() + 1;
      log.getRange(lr, 1, 1, 5).setNumberFormat('@').setValues([[now, w.email, w.company || row.company, project, pkey]]);
      log.getRange(lr, 6, 1, 4).setValues([[route, paid, kind + (row.unl ? ' (unlimited)' : '') + (body.allowNeg ? ' (offline)' : ''), row.unl ? '' : bal - paid]]);
    }
    return json_({ ok: true, unl: row.unl, charged: paid, bal: bal - paid, route: route, covered: covered });
  } finally { lock.releaseLock(); }
}
/** v2.42.4: the companies of an invite: " | " apart (v2.42.4 on); one company's whole name (it may hold "/" or "&"); else the older ", " list. */
function inviteCos_(cell) {
  var t = String(cell || ''), whole = normCo_(t);
  if (t.indexOf('|') >= 0) return t.split('|').map(normCo_).filter(String);
  if (whole && companyKeys_()[whole]) return [whole];
  return companyList_(t);
}
/** v2.42.4: the companies that see all tasks (Settings, and the Companies tab's admin companies). */
function seeAll_() { var s = settings_(); return String(s['Companies that see all tasks'] || '').split(',').map(normCo_).filter(String).concat(companies_(s).admins); }
/** v2.41: a new phone with an invite's code and the company its user chose: that company's key, when the invite is active, still
    valid, not used up and names that company. Every key handed out is logged. */
function redeemInvite_(body) {
  var code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24), company = String(body.company || '').trim().slice(0, 100);
  if (code.length < 8) return json_({ ok: false, error: 'invite' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = book_(), sh = ss.getSheetByName('Invites');
    var ir = inviteRow_(sh, code); // v2.42.6: the checks shared with the short link
    if (ir.error) return json_({ ok: false, error: ir.error });
    var at = ir.at, row = ir.row, uses = ir.uses, kd = invKind_(sh, at).kind; if (kd && kd !== 'fp') return no_(SAY_UPDATE, { code13: 'code needed' }); // v2.43.13: a coordinator or an admin always confirms their email (joinStart)
    if (/^\s*\*/.test(String(row[1]))) { // v2.42: any vendor: a company of the Companies tab, not an admin company
      var co = companies_(settings_()), nc = normCo_(company);
      if (!co.names.some(function (n) { return normCo_(n) === nc; }) || co.admins.indexOf(nc) >= 0) return json_({ ok: false, error: 'company' });
    } else if (!inviteCos_(row[1]).some(function (c) { return c === normCo_(company); })) return json_({ ok: false, error: 'company' });
    var allKeys = companyKeys_();
    if (!Object.keys(allKeys).length) { // v2.43.10: a sheet without company keys: a company of the Companies tab; the Read key (no company key)
      var s0 = settings_(), co0 = companies_(s0), nc0 = normCo_(company), name0 = co0.names.filter(function (n) { return normCo_(n) === nc0; })[0];
      if (!name0 || !s0['Read key']) return json_({ ok: false, error: 'company' });
      if (/^\s*\*/.test(String(row[1])) && seeAll_().indexOf(nc0) >= 0) return json_({ ok: false, error: 'company' }); // any vendor: not an admin company
      sh.getRange(at + 2, 6).setNumberFormat('@').setValue(String(uses + 1));
      inviteLog_(ss, code, name0, body);
      return json_(inviteRoleOut_({ ok: true, you: name0, rkey: s0['Read key'] }, sh, at)); // (rkey, not key: an older app keeps no company key from it)
    }
    var k = allKeys[normCo_(company)];
    if (!k) return json_({ ok: false, error: 'company' });
    if (/^\s*\*/.test(String(row[1])) && (k.all || seeAll_().indexOf(normCo_(company)) >= 0)) return json_({ ok: false, error: 'company' }); // v2.42.4: any vendor: not a company that sees all tasks
    sh.getRange(at + 2, 6).setNumberFormat('@').setValue(String(uses + 1));
    inviteLog_(ss, code, k.name, body, kd ? 'fp later' : ''); if (kd) teamOnSet_(normCo_(company));
    return json_(inviteRoleOut_({ ok: true, key: k.key, you: k.name }, sh, at)); // (v2.43.8: + the link's role)
  } finally { lock.releaseLock(); }
}
/** The Invite log's row of who joined (as text: v2.43.10). */
function inviteLog_(ss, code, company, body, kind) {
  var log = ss.getSheetByName('Invite log') || (function () { var x = ss.insertSheet('Invite log'); x.getRange(1, 1, 1, 6).setValues(TABS['Invite log']).setFontWeight('bold'); x.setFrozenRows(1); return x; })();
  var lr = log.getRange(log.getLastRow() + 1, 1, 1, 6); lr.setNumberFormat('@');
  lr.setValues([[iso_(), code, cellSafe_(company, 100), cellSafe_(body.name, 100), cellSafe_(body.mobile, 40), cellSafe_(body.email, 120)]]);
  if (kind) log.getRange(log.getLastRow(), colOf_(log, 'Kind', 6, true) + 1).setNumberFormat('@').setValue(kind); // v2.43.13
}
function logoFor_(company) {
  var c = normCo_(company); if (!c) return null;
  var rows = rows_('Logos', 4);
  for (var i = 0; i < rows.length; i++) if (normCo_(rows[i][0]) === c && String(rows[i][3]).length > 20) return { at: String(rows[i][1] instanceof Date ? rows[i][1].toISOString() : rows[i][1]), type: String(rows[i][2]), data: String(rows[i][3]) };
  return null;
}
function logoBy_(company) { var sh = book_().getSheetByName('Logos'), c = colOf_(sh, 'Set by', 4, false), at = ''; if (c >= 0 && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, c + 1).getValues().forEach(function (r) { if (!at && normCo_(r[0]) === normCo_(company)) at = strip_(r[c]); }); return at; }
function list_() {
  var props = PropertiesService.getScriptProperties(), n = Number(props.getProperty('list.n') || 0), out = '';
  for (var i = 0; i < n; i++) out += props.getProperty('list.' + i) || '';
  return /^PCT[01]:[A-Za-z0-9_-]+$/.test(out) ? out : '';
}

/** Run from the editor: gives every company in the companies tab its own key (existing keys are kept).
    The companies listed in "Companies that see all tasks" get "Sees all tasks: Yes". */
function makeCompanyKeys() {
  rightBook_(); // v2.43.13
  var s = settings_(), sh = book_().getSheetByName('CompanyKeys') || (setup(), book_().getSheetByName('CompanyKeys'));
  var have = {};
  rows_('CompanyKeys', 3).forEach(function (r) { if (String(r[0]).trim()) have[normCo_(r[0])] = true; });
  var co = companies_(s), seeAll = String(s['Companies that see all tasks'] || '').split(',').map(normCo_).filter(String).concat(co.admins);
  var add = [];
  co.names.forEach(function (name) {
    var c = normCo_(name);
    if (c && !have[c]) { have[c] = true; add.push([name, companyKeyNew_(), seeAll.indexOf(c) >= 0 ? 'Yes' : 'No']); }
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 3).setNumberFormat('@').setValues(add);
  console.log(add.length + ' company keys added. Give each company only its own key: the first user of a company types it in PoleCam, coworkers then scan their invite QR code.');
}

/** Run from the editor: shows the columns found in your tracker and how many tasks each company would get. */
function testSource() {
  var s = settings_();
  var co = companies_(s);
  console.log('Companies (' + (co.tab || 'none') + '): ' + co.names.join(', ') + (co.admins.length ? ' · see all: ' + co.admins.join(', ') : ''));
  if (!String(s['Tasks source'] || '').trim() && !String(s['Tasks source tab'] || '').trim()) { console.log('Tasks come from the Tasks tab (' + tabTasks_().length + ' open tasks).'); return; }
  var r = sourceTasks_(s), per = {};
  Object.keys(r.columns).forEach(function (f) { console.log('Column ' + f + ': ' + (r.columns[f] >= 0 ? 'column ' + (r.columns[f] + 1) : 'not used')); });
  r.tasks.forEach(function (t) {
    var cs = companyList_(t.company);
    if (!cs.length) cs = ['(no company: ' + (yes_(s['Blank company = everyone']) ? 'everyone' : 'only companies that see all') + ')'];
    cs.forEach(function (k) { per[k] = (per[k] || 0) + 1; });
  });
  console.log(r.rows + ' rows read, ' + r.skipped + ' skipped (closed or filtered), ' + r.tasks.length + ' tasks sent.');
  Object.keys(per).sort().forEach(function (k) { console.log('  ' + k + ': ' + per[k]); });
  console.log('First tasks: ' + JSON.stringify(r.tasks.slice(0, 3), null, 1));
}

/* ---- v2.43: Coordinator / Field Partner teams and the contractor mailboxes ----
   Every request names its company with the company key (ckey); a change also needs a confirmed email (email + tok from teamVerify).
   The tabs Team, TeamLinks and Mailboxes are read by their header names (TEAM_COLS), so the admin may move their columns; a column
   that is missing when the script writes is added at the end (with its header). The admin may edit the rows by hand: the sheet wins. */
var TEAM_ACTIONS = /^(teamCode|teamVerify|team|teamRole|teamJoin|teamAnswer|teamRemove|teamLeave|mailboxSet|mailboxKey|teamApprove|teamPermSet|teamPromote|teamPeople|teamSetRole)$/; // v2.43.2: teamApprove; v2.43.8: teamPermSet; v2.43.9: teamPromote
var TEAM_ROLES = ['Coordinator', 'Field Partner', 'On my own'];
var TEAM_STATUS = ['asked', 'in', 'declined', 'left', 'removed'];
var MAILBOX_URL = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/;
var TEAM_KEY = /^[A-Za-z0-9_-]{24,64}$/; // the team key the phones send to the mailbox (random, 24 to 64 characters)
/** The fields of each team tab: [field, the header names it may have (compared as normHead_)], in the order of TABS (setup's header). */
var TEAM_COLS = {
  Team: [['company', ['company']], ['email', ['email', 'e mail']], ['name', ['name']], ['role', ['role']], ['regions', ['regions', 'region']], ['updated', ['updated']], ['approved', ['approved yes no', 'approved']]],
  TeamLinks: [['company', ['company']], ['coord', ['coordinator email', 'coordinator']], ['member', ['member email', 'member']], ['status', ['status']], ['updated', ['updated']]],
  Mailboxes: [['company', ['company']], ['url', ['web app address', 'web app url', 'url']], ['key', ['key', 'team key']], ['setBy', ['set up by']],
    ['account', ['google account', 'account']], ['checked', ['checked']], ['status', ['status']]],
};

/** doPost (before the Admin key): the team actions. Never throws: an unexpected error answers { ok: false, error: 'server' }. */
function team_(body, s) {
  var a = String(body.action);
  try {
    var owner = keyOwner_(companyKeys_(), body.ckey);
    if (!owner) return json_({ ok: false, error: 'key' });
    if (!owner.team) return json_({ ok: false, error: 'off' }); // v2.43.1: Team is not switched on for this company (CompanyKeys → Team)
    var e = teamEmail_(body.email);
    if (!e) return json_({ ok: false, error: 'email' });
    teamMigrate_(); // v2.43.2: the Approved column (once): the coordinators already there stay approved
    coordApply_(owner); // v2.43.8: a coordinator named by the admin in CompanyKeys → Coordinator (typed in the sheet) takes over
    var tv = Number(body.tv) || 1; // v2.43.2: the app's team version (G-eSAA beta 3.3 sends 2); older apps get sentences for the new answers
    if (a === 'teamCode') return teamOld_(teamCode_(owner, e, s), tv);
    if (a === 'teamVerify') return teamVerify_(owner, e, body);
    var verified = teamTokOk_(owner, e, body.tok);
    if (a === 'team') return json_(teamInfo_(owner, e, verified, s, tv));
    if (!verified) return json_({ ok: false, error: 'tok' });
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
    try { return teamOld_(json_(teamWrite_(a, owner, e, body, tv)), tv); } finally { lock.releaseLock(); }
  } catch (err) {
    console.log('team ' + a + ': ' + (err && err.message || err));
    return json_({ ok: false, error: 'server' });
  }
}

/** An email as the team tabs keep it (lower case, trimmed), or '' when it is not one (at most 120 characters). */
function teamEmail_(v) {
  var e = String(v == null ? '' : v).trim().toLowerCase();
  return e.length <= 120 && /^[a-z0-9_][^\s@<>"(),;:\[\]\\]*@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e) ? e : '';
}
/** Text for a cell: one line, at most n characters, never starting like a formula. */
function teamText_(v, n) {
  if (Array.isArray(v)) v = v.join(', ');
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^[=+@-]+\s*/, '').slice(0, n).trim();
}
/** A cell of a team tab as text (a date the admin typed as ISO). */
function teamCell_(x) { return x instanceof Date ? (isNaN(x.getTime()) ? '' : x.toISOString()) : String(x == null ? '' : x).trim(); }
/** A Role cell as one of the three roles (blank or anything else = On my own). */
function roleOf_(v) { var t = String(v || '').trim().toLowerCase(); return /^coord/.test(t) ? 'Coordinator' : /^(field|partner)/.test(t) ? 'Field Partner' : 'On my own'; }
function statusOf_(v) { return String(v || '').trim().toLowerCase(); }

/** The secret of the team tokens (separate from the admin users' one). Made only under the lock (teamVerify). */
function teamSecret_(make) {
  var pr = PropertiesService.getScriptProperties(), k = pr.getProperty('team.secret');
  if (!k && make) { k = Utilities.getUuid() + Utilities.getUuid(); pr.setProperty('team.secret', k); }
  return k || '';
}
/** The token of a confirmed email in a company (normalized as normCo_): the same until resetTeamTokens. */
function teamToken_(company, email, make) {
  var k = teamSecret_(make);
  return k ? Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature('team|' + company + '|' + email, k)).replace(/=+$/, '') : '';
}
function teamTokOk_(owner, e, tok) { var t = String(tok == null ? '' : tok), want = t ? teamToken_(owner.company, e) : ''; return !!want && t === want; }
/** Run from the editor: every phone must confirm its email again (a new code) before it changes its team or sees the mailbox. */
function resetTeamTokens() { PropertiesService.getScriptProperties().deleteProperty('team.secret'); console.log('Done: phones will be asked to confirm their email again.'); }

/** A team tab: { sh, name, col: {field: 0-based column or -1}, rows: [{ r: sheet row, v: {field: text} }] }. make: create it when missing. */
function teamTab_(name, make) {
  var ss = book_(), sh = ss.getSheetByName(name), spec = TEAM_COLS[name];
  if (!sh && make) sh = ss.insertSheet(name, ss.getSheets().length);
  if (sh && make && sh.getLastRow() === 0) { sh.getRange(1, 1, 1, TABS[name][0].length).setValues(TABS[name]).setFontWeight('bold'); sh.setFrozenRows(1); }
  var out = { sh: sh, name: name, col: {}, rows: [] };
  spec.forEach(function (f) { out.col[f[0]] = -1; });
  if (!sh || sh.getLastRow() < 1 || sh.getLastColumn() < 1) return out;
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues(), head = v[0].map(normHead_);
  spec.forEach(function (f) { for (var i = 0; i < f[1].length; i++) { var k = head.indexOf(f[1][i]); if (k >= 0) { out.col[f[0]] = k; return; } } });
  for (var r = 1; r < v.length; r++) {
    var o = {};
    spec.forEach(function (f) { var c = out.col[f[0]]; o[f[0]] = c >= 0 ? teamCell_(v[r][c]) : ''; });
    out.rows.push({ r: r + 1, v: o });
  }
  return out;
}
/** The rows of one company (normCo_), and the first of them that passes test. */
function teamOf_(t, company) { return t.rows.filter(function (x) { return normCo_(x.v.company) === company; }); }
function teamFind_(t, company, test) { var L = teamOf_(t, company); for (var i = 0; i < L.length; i++) if (test(L[i].v)) return L[i]; return null; }
function linkFind_(t, company, coord, member) { return teamFind_(t, company, function (v) { return v.coord.toLowerCase() === coord && v.member.toLowerCase() === member; }); }
/** Writes these fields of one row (r: its sheet row; 0 = a new row at the end) as plain text, each in its own column (found by header). */
function teamPut_(t, r, o) {
  var sh = t.sh, cells = {};
  TEAM_COLS[t.name].forEach(function (f, i) {
    if (!(f[0] in o)) return;
    if (t.col[f[0]] < 0) { var c = sh.getLastColumn(); sh.getRange(1, c + 1).setValue(TABS[t.name][0][i]).setFontWeight('bold'); t.col[f[0]] = c; } // its column was deleted: added again at the end
    cells[t.col[f[0]]] = String(o[f[0]] == null ? '' : o[f[0]]);
  });
  if (!r) r = Math.max(2, sh.getLastRow() + 1);
  var cs = Object.keys(cells).map(Number).sort(function (a, b) { return a - b; });
  for (var i = 0; i < cs.length;) { // neighbouring columns in one write
    var j = i; while (j + 1 < cs.length && cs[j + 1] === cs[j] + 1) j++;
    sh.getRange(r, cs[i] + 1, 1, j - i + 1).setNumberFormat('@').setValues([cs.slice(i, j + 1).map(function (c) { return cells[c]; })]);
    i = j + 1;
  }
  return r;
}
/** setup: the Role (Team) and Status (TeamLinks) drop-downs (a value typed by hand that is not in the list only gets a warning). */
function teamSetup_() {
  teamMigrate_(); // v2.43.2: the Approved column (the coordinators already there stay approved)
  [['Team', 'role', TEAM_ROLES], ['TeamLinks', 'status', TEAM_STATUS], ['Team', 'approved', ['Yes', 'No']]].forEach(function (x) {
    var t = teamTab_(x[0]); if (!t.sh || t.col[x[1]] < 0) return;
    var c = colA1_(t.col[x[1]]);
    t.sh.getRange(c + '2:' + c).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(x[2], true).build());
  });
}

/** teamCode: a 6-digit code emailed to any address that asks with its company's key (as adminCode_, its own cache keys). */
function teamCode_(owner, e, s) {
  var cache = CacheService.getScriptCache(), nk = 'tcn:' + hash_(e), n = Number(cache.get(nk) || 0);
  if (n >= CODE_SENDS) return json_({ ok: false, error: 'wait' });
  // v2.43.2 (QA-18): at most "Team codes per company per day" a day for each company, and the last emails of the day kept for admin codes
  var max = parseInt(s['Team codes per company per day'], 10), keep = parseInt(s['Emails kept for admin codes'], 10);
  if (!(max >= 0)) max = 30; if (!(keep >= 0)) keep = 20;
  var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(Date.now()), Session.getScriptTimeZone(), 'yyyy-MM-dd'), pk = 'tcd.' + hash_(owner.company);
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return json_({ ok: false, error: 'busy' });
  try {
    var cur = String(props.getProperty(pk) || '').split('|'), used = cur[0] === day ? Number(cur[1]) || 0 : 0;
    if (used >= max) return json_({ ok: false, error: 'codes', max: max });
    if (MailApp.getRemainingDailyQuota() <= keep) return json_({ ok: false, error: 'mailday' });
    props.setProperty(pk, day + '|' + (used + 1)); // counted before the email goes (a failed email still counts: a retry storm stays bounded)
  } finally { lock.releaseLock(); }
  var code = ('00000' + (parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1000000)).slice(-6);
  try {
    if (MailApp.getRemainingDailyQuota() < 1) return json_({ ok: false, error: 'mail' });
    MailApp.sendEmail({ to: e, subject: 'G-eSAA code ' + code, name: s['List name'] || 'G-eSAA',
      body: 'Your G-eSAA code is ' + code + '\n\nType it in G-eSAA (Your details → My role) to confirm your email for ' + owner.name + '. It works for 10 minutes.\n\nIf you did not ask for this code, ignore this email.' });
  } catch (err) { console.log('teamCode mail: ' + (err && err.message || err)); return json_({ ok: false, error: 'mail' }); }
  cache.put('tcc:' + hash_(owner.company + '|' + e), JSON.stringify({ h: hash_(code + '|' + owner.company + '|' + e), t: 0, x: Date.now() + CODE_S * 1000 }), CODE_S);
  cache.put(nk, String(n + 1), CODE_S);
  return json_({ ok: true, sent: true });
}
/** teamVerify: the code typed on the phone: a token for that email in that company (expired, or code with the tries left). */
function teamVerify_(owner, e, body) {
  var code = typeof body.code === 'number' ? ('000000' + Math.floor(body.code)).slice(-6) : String(body.code || '').replace(/\D/g, '');
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return json_({ ok: false, error: 'busy' });
  try {
    var cache = CacheService.getScriptCache(), ck = 'tcc:' + hash_(owner.company + '|' + e), raw = cache.get(ck), c = raw ? JSON.parse(raw) : null;
    if (!c || Date.now() > c.x) return json_({ ok: false, error: 'expired' });
    if (code.length !== 6 || hash_(code + '|' + owner.company + '|' + e) !== c.h) {
      c.t = (c.t || 0) + 1;
      if (c.t >= CODE_TRIES) { cache.remove(ck); return json_({ ok: false, error: 'code', left: 0 }); }
      cache.put(ck, JSON.stringify(c), Math.max(1, Math.round((c.x - Date.now()) / 1000)));
      return json_({ ok: false, error: 'code', left: CODE_TRIES - c.t });
    }
    cache.remove(ck);
    var out = { ok: true, tok: teamToken_(owner.company, e, true) };
    if ((Number(body.tv) || 1) >= TEAM_V3) { var me = teamConfirmed_(owner, e, body, ''); if (me) out.me = me; } // v2.43.8: the link's role, or the first user's Coordinator
    return json_(out);
  } finally { lock.releaseLock(); }
}

/** team: what this phone may see of its company's teams. The mailbox's address and key only with a confirmed email, and only for a
    Coordinator or a member a Coordinator accepted (a link with status in). */
function teamInfo_(owner, e, verified, s, tv) {
  var box = teamFind_(teamTab_('Mailboxes'), owner.company, function () { return true; }), set = !!(box && box.v.url), link = String(s['Mailbox script link'] || '').trim();
  // v2.43.2 (QA-18): no names, emails or teams to an email that is not confirmed
  if (!verified) return { ok: true, teamOn: true, company: owner.name, verified: false, me: null, coordinators: [], myTeams: [], members: [], asking: [], mailbox: null, mailboxSet: set, scriptLink: link };
  var team = teamOf_(teamTab_('Team'), owner.company), links = teamOf_(teamTab_('TeamLinks'), owner.company);
  var people = {}, coordinators = [], askers = [];
  team.forEach(function (x) {
    var em = x.v.email.toLowerCase(); if (!em || people[em]) return; // the first row of an email counts
    people[em] = x.v;
    if (coordOk_(x.v)) coordinators.push({ email: em, name: x.v.name, regions: x.v.regions }); // v2.43.2: approved ones only
    else if (roleOf_(x.v.role) === 'Coordinator' && apprOf_(x.v) === '') askers.push({ email: em, name: x.v.name, regions: x.v.regions, at: x.v.updated });
  });
  var mine = people[e], isCoord = !!mine && coordOk_(mine);
  var me = mine ? { role: roleEff_(mine), regions: mine.regions, name: mine.name, ask: roleOf_(mine.role) === 'Coordinator' && !isCoord ? (apprOf_(mine) === 'no' ? 'declined' : 'asked') : '' } : null;
  var seen = {}, myTeams = [], members = [];
  links.forEach(function (x) {
    var c = x.v.coord.toLowerCase(), m = x.v.member.toLowerCase(), k = c + '|' + m; if (!c || !m || seen[k]) return; seen[k] = 1;
    var st = statusOf_(x.v.status), p = people[m];
    if (m === e) myTeams.push({ coordinator: c, name: people[c] ? people[c].name : '', status: st, approved: !!people[c] && coordOk_(people[c]) });
    if (c === e && isCoord) members.push({ email: m, name: p ? p.name : '', role: p ? roleEff_(p) : 'On my own', regions: p ? p.regions : '', status: st });
  });
  var may = isCoord || myTeams.some(function (t) { return t.status === 'in' && t.approved; }); // v2.43.2: a member of an approved coordinator's team
  var out = { ok: true, teamOn: true, company: owner.name, verified: true, me: me, coordinators: coordinators, myTeams: myTeams, members: members,
    asking: isCoord ? askers.filter(function (x) { return x.email !== e; }) : [],
    mailbox: may && set ? { url: box.v.url, key: box.v.key, account: box.v.account, setBy: box.v.setBy.toLowerCase(), checked: box.v.checked } : null,
    mailboxSet: set, scriptLink: link };
  if (tv >= TEAM_V3) { // v2.43.8: the company's main coordinator; a coordinator also gets their company's users and features
    out.main = teamEmail_(owner.coord);
    if (isCoord) { try { out.perms = permTeam_(owner, s); } catch (err) { console.log('team perms: ' + (err && err.message || err)); } }
  }
  return out;
}
/** v2.43.2: a row's Approved cell: 'yes', 'no' or '' (not answered yet). */
function apprOf_(v) { var t = String((v && v.approved) || '').trim(); return yes_(t) ? 'yes' : /^(n|no|false|0)$/i.test(t) ? 'no' : ''; }
/** v2.43.2: an approved coordinator (Role Coordinator and Approved Yes). */
function coordOk_(v) { return roleOf_(v.role) === 'Coordinator' && apprOf_(v) === 'yes'; }
/** v2.43.2: the role a person works with: a coordinator not approved (asked or declined) works as On my own. */
function roleEff_(v) { var r = roleOf_(v.role); return r === 'Coordinator' && !coordOk_(v) ? 'On my own' : r; }
/** v2.43.2: the Approved column, added once (by setup or by the first team request after the update). Every Coordinator already in the
    tab gets Yes, so the teams that work today keep working; they are listed in the run log. */
function teamMigrate_() {
  var t = teamTab_('Team'); if (!t.sh || t.sh.getLastRow() < 1 || t.col.approved >= 0) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  try {
    t = teamTab_('Team'); if (t.col.approved >= 0) return;
    var pr = PropertiesService.getScriptProperties(), first = !pr.getProperty('team.approved'); // once only: a column deleted later comes back empty
    var c = Math.max(t.sh.getLastColumn(), 1); // 0-based: the first column after the last one
    t.sh.getRange(1, c + 1).setValue(TABS.Team[0][6]).setFontWeight('bold');
    pr.setProperty('team.approved', iso_());
    var kept = [];
    if (first) t.rows.forEach(function (x) { if (roleOf_(x.v.role) === 'Coordinator') { t.sh.getRange(x.r, c + 1).setNumberFormat('@').setValue('Yes'); kept.push(x.v.company + ': ' + x.v.email); } });
    try { t.sh.getRange(colA1_(c) + '2:' + colA1_(c)).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).build()); } catch (e) { /* the drop-down is a help only */ }
    console.log(first ? 'Team: the column "Approved (Yes / No)" was added. Coordinators kept approved (' + kept.length + '): ' + (kept.join(', ') || 'none')
      : 'Team: the column "Approved (Yes / No)" was missing and is added back, empty: approve the coordinators again (Yes in their rows)');
  } finally { lock.releaseLock(); }
}
/** v2.43.2: an app without the team version (G-eSAA before beta 3.3) shows the error code as it is: give it a sentence instead. */
var TEAM_OLD_WHY = {
  asked: 'asked for: your admin or an approved coordinator of your company approves new coordinators; until then you work on your own (update G-eSAA Beta to see it)',
  declined: 'declined: your request to be a coordinator was declined; ask your admin',
  codes: 'your company has used today\'s email codes for teams; try again tomorrow or ask your admin',
  mailday: 'today\'s emails of the online sheet are kept for the admin codes; try again tomorrow',
};
function teamOld_(out, tv) {
  if (tv >= 2) return out;
  try { var j = JSON.parse(out.getContent()); if (j && !j.ok && TEAM_OLD_WHY[j.error]) { j.error = TEAM_OLD_WHY[j.error]; return json_(j); } } catch (e) { /* as it is */ }
  return out;
}

/** The changes (under the script lock, with a confirmed email): teamRole, teamJoin, teamLeave; teamAnswer, teamRemove, mailboxSet and
    mailboxKey for a Coordinator only. Returns the answer. */
function teamWrite_(a, owner, e, body, tv) {
  var now = iso_(), team = teamTab_('Team', true);
  var mine = teamFind_(team, owner.company, function (v) { return v.email.toLowerCase() === e; });
  if (a === 'teamRole') {
    var want = String(body.role == null ? '' : body.role).replace(/\s+/g, ' ').trim().toLowerCase();
    var role = TEAM_ROLES.filter(function (x) { return x.toLowerCase() === want; })[0];
    if (!role) return { ok: false, error: 'role' };
    var o = mine ? { role: role, updated: now } : { company: owner.name, email: e, role: role, updated: now };
    if (body.name !== undefined || !mine) o.name = teamText_(body.name, 80);
    if (body.regions !== undefined || !mine) o.regions = teamText_(body.regions, 60);
    // v2.43.2 (QA-08): Coordinator is asked for (an approved one stays approved; a declined one stays declined); switching away from
    // Coordinator ends the approval (coming back is asked for again)
    if (mine && roleOf_(mine.v.role) === 'Coordinator' && role !== 'Coordinator' && apprOf_(mine.v) === 'yes') o.approved = '';
    if (!mine && role === 'Coordinator') o.approved = '';
    if (role === 'Coordinator' && tv >= TEAM_V3 && !(mine && coordOk_(mine.v))) { // v2.43.8: approved at once with a Coordinator link, as the one named in
      var lk = inviteRoleFor_(body.inv, owner), nmd = teamEmail_(owner.coord); //   CompanyKeys → Coordinator, or as the company's first coordinator
      if ((lk && lk.role === 'coord') || nmd === e) o.approved = 'Yes'; // (v2.43.13: no longer the company's first one)
    }
    teamPut_(team, mine ? mine.r : 0, o);
    if (o.approved === 'Yes') coordFirst_(owner, e); // v2.43.8
    var row = { role: role, approved: 'approved' in o ? o.approved : mine ? mine.v.approved : '' }, ok = coordOk_(row);
    var ask = role === 'Coordinator' && !ok ? (apprOf_(row) === 'no' ? 'declined' : 'asked') : '';
    var meOut = { role: roleEff_(row), regions: 'regions' in o ? o.regions : mine.v.regions, name: 'name' in o ? o.name : mine.v.name, ask: ask };
    if (ask && tv < 2) return { ok: false, error: ask }; // an older app: a sentence (teamOld_), the request is kept
    return { ok: true, me: meOut };
  }
  if (a === 'teamJoin') {
    var co = teamEmail_(body.coordinator);
    if (co && co === e) return { ok: false, error: 'self' };
    var cr = co ? teamFind_(team, owner.company, function (v) { return v.email.toLowerCase() === co; }) : null;
    if (!cr || !coordOk_(cr.v)) return { ok: false, error: 'role' }; // not an approved Coordinator of this company (v2.43.2: approved)
    var nm = teamText_(body.name, 80);
    if (!mine) teamPut_(team, 0, { company: owner.name, email: e, name: nm, role: 'Field Partner', regions: '', updated: now });
    else if (nm && nm !== mine.v.name) teamPut_(team, mine.r, { name: nm, updated: now });
    var links = teamTab_('TeamLinks', true), l = linkFind_(links, owner.company, co, e);
    if (l && statusOf_(l.v.status) === 'in') return { ok: true, status: 'in' }; // already in that team
    teamPut_(links, l ? l.r : 0, l ? { status: 'asked', updated: now } : { company: owner.name, coord: co, member: e, status: 'asked', updated: now });
    return { ok: true, status: 'asked' };
  }
  if (a === 'teamLeave') {
    var lt = teamTab_('TeamLinks', true), lc = teamEmail_(body.coordinator), ll = lc ? linkFind_(lt, owner.company, lc, e) : null;
    if (!ll) return { ok: false, error: 'link' };
    teamPut_(lt, ll.r, { status: 'left', updated: now });
    return { ok: true, status: 'left' };
  }
  if (!mine || !coordOk_(mine.v)) return { ok: false, error: 'role' }; // the rest: an approved Coordinator only (v2.43.2)
  if (a === 'teamPeople' || a === 'teamSetRole') return peopleDo_(body, owner, e, null); // v2.43.13: My team
  if (a === 'teamPermSet') return teamPermSet_(owner, e, body, settings_()); // v2.43.8: the features of a user of the company
  if (a === 'teamPromote') return teamPromote_(owner, e, body, team, now); // v2.43.9: a teammate made a coordinator
  if (a === 'teamApprove') { // v2.43.2: an approved coordinator approves (or declines) someone of his company who asked to be a coordinator
    var w = teamEmail_(body.who), wr = w ? teamFind_(team, owner.company, function (v) { return v.email.toLowerCase() === w; }) : null;
    if (!wr || roleOf_(wr.v.role) !== 'Coordinator') return { ok: false, error: 'link' };
    if (w === e) return { ok: false, error: 'self' };
    var yes = yes_(body.approve);
    teamPut_(team, wr.r, { approved: yes ? 'Yes' : 'No', updated: now });
    console.log('Team: ' + e + (yes ? ' approved ' : ' declined ') + w + ' as coordinator (' + owner.name + ')');
    return { ok: true, status: yes ? 'approved' : 'declined' };
  }
  if (a === 'teamAnswer' || a === 'teamRemove') {
    var m = teamEmail_(body.member), mt = teamTab_('TeamLinks', true), ml = m ? linkFind_(mt, owner.company, e, m) : null;
    if (!ml) return { ok: false, error: 'link' };
    var st = 'removed';
    if (a === 'teamAnswer') {
      if (/^(left|removed)$/.test(statusOf_(ml.v.status))) return { ok: false, error: 'link' }; // that member must ask again
      st = yes_(body.accept) ? 'in' : 'declined';
    }
    teamPut_(mt, ml.r, { status: st, updated: now });
    return { ok: true, status: st };
  }
  var boxes = teamTab_('Mailboxes', true), b = teamFind_(boxes, owner.company, function () { return true; }); // one row per company
  var key = String(body.key == null ? '' : body.key).trim();
  if (a === 'mailboxSet') {
    var url = String(body.url == null ? '' : body.url).trim();
    if (url.length > 200 || !MAILBOX_URL.test(url)) return { ok: false, error: 'url' };
    if (!key && b) key = b.v.key; // no key sent: the row's key stays
    if (!TEAM_KEY.test(key)) return { ok: false, error: 'team key' };
    var acct = teamText_(body.account, 120), row = { url: url, key: key, setBy: e, account: acct, checked: now, status: 'working' };
    if (!b) row.company = owner.name;
    teamPut_(boxes, b ? b.r : 0, row);
    return { ok: true, mailbox: { url: url, key: key, account: acct, setBy: e, checked: now } };
  }
  if (a === 'mailboxKey') {
    if (!TEAM_KEY.test(key)) return { ok: false, error: 'team key' };
    if (!b || !b.v.url) return { ok: false, error: 'mailbox' };
    teamPut_(boxes, b.r, { key: key });
    return { ok: true };
  }
  return { ok: false, error: 'action' };
}

/** v2.43.1: whether an app version ("2.43.0", "2.42.28") is at least min ("2.43"). A missing or odd version is older. */
function verAtLeast_(v, min) {
  var a = String(v || '').split('.').map(function (x) { return parseInt(x, 10) || 0; }), b = String(min).split('.').map(function (x) { return parseInt(x, 10) || 0; });
  if (!/^\d+(\.\d+)*$/.test(String(v || '').trim())) return false;
  for (var i = 0; i < Math.max(a.length, b.length); i++) { var x = a[i] || 0, y = b[i] || 0; if (x !== y) return x > y; }
  return true;
}

/** v2.43.2 (Admin key): teamCoords: every Coordinator row of every company with its approval; teamCoordSet {company, email, approve}:
    Yes or No in that row (the same as typing it in the Team tab). */
function teamAdmin_(body) {
  teamMigrate_();
  if (body.action === 'teamCoords') { var k0 = companyKeys_(); Object.keys(k0).forEach(function (c) { if (k0[c].coord) coordApply_({ company: c, name: k0[c].name, coord: k0[c].coord }); }); } // v2.43.8: the Coordinator cells typed in the sheet
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
  try {
    var team = teamTab_('Team', true), keys = companyKeys_();
    if (body.action === 'teamCoords') {
      var seen = {}, out = [];
      team.rows.forEach(function (x) {
        var em = x.v.email.toLowerCase(), c = normCo_(x.v.company), k = c + '|' + em; if (!em || seen[k]) return; seen[k] = 1;
        if (roleOf_(x.v.role) !== 'Coordinator') return;
        out.push({ company: x.v.company, email: em, name: x.v.name, regions: x.v.regions, approved: apprOf_(x.v), updated: x.v.updated, teamOn: !!(keys[c] && keys[c].team) });
      });
      var ans = { ok: true, coords: out.slice(0, 300) };
      if ((Number(body.tv) || 1) >= TEAM_V3) ans.cos = teamCos_(companyKeys_(), team); // v2.43.8: each company: its links, main coordinator, people, what its coordinators may give
      return json_(ans);
    }
    var e = teamEmail_(body.email), co = normCo_(body.company);
    var r = e && co ? teamFind_(team, co, function (v) { return v.email.toLowerCase() === e; }) : null;
    if (!r || roleOf_(r.v.role) !== 'Coordinator') return json_({ ok: false, error: 'link' });
    var yes = yes_(body.approve);
    teamPut_(team, r.r, { approved: yes ? 'Yes' : 'No', updated: iso_() });
    console.log('Team: the admin ' + (yes ? 'approved ' : 'declined ') + e + ' as coordinator (' + r.v.company + ')');
    return json_({ ok: true, status: yes ? 'approved' : 'declined' });
  } finally { lock.releaseLock(); }
}

/* ==== v2.43.5 (User permissions) ==== what each user may do (see the note at the top). A phone of G-eSAA 2.45.18 (beta 7.16) or later
   (its version, or pv=1 that it sends with its read) gets its own row (perm); the admin phone (Admin key) gets the whole tab too (perms,
   and permsOn: Settings → User permissions) and writes its changes back (setPerms). Older G-eSAA get exactly the answers they got before. */
/** The features, in the tab's order: [the key the phones use, the column's header, what a user not listed has, other headers it is
    found by (compared without case or punctuation)]. Survey (records, map, photos) is always allowed: it has no column. */
var PERM_FEATS = [
  ['kmz', 'KMZ export', true, ['kmz', 'google earth', 'kmz project share team mailbox']],
  ['plan', 'Plan drawing', false, ['plan', 'plan drawings', 'dxf']],
  ['exp', 'Other exports', false, ['exports', 'other export']],
  ['cef', 'CEF plan', false, ['cef', 'cef plans']],
  ['edit', 'Drawing editing', false, ['drawing edit', 'edit drawing', 'editing']],
  ['tpl', 'Client templates', false, ['client template', 'templates']],
  ['admin', 'Team admin', false, ['admin']],
];
var PERM_MAX = 2000, PERM_TAB = 'User permissions'; // the rows read (and users added at their first sync) at most
var PERM_APP = '2.45.18'; // the first G-eSAA that knows User permissions (it also sends pv=1)
/** An email as the tab and the phones keep it (lower case), or '' (not an email; a leading = + - @ never reaches a cell). */
function permEmail_(v) { var e = String(v == null ? '' : v).trim().toLowerCase().slice(0, 120); return /^[^\s@=+\-][^\s@]*@[^\s@]+\.[^\s@]{2,}$/.test(e) ? e : ''; }
/** Text for a cell: never read as a formula. */
function permText_(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().replace(/^[=+@-]+/, '').slice(0, n || 100); }
/** A feature cell: true (Yes, TRUE, a ticked box), false (No, FALSE), or null (blank, or not understood: what a user not listed has). */
function permCell_(v) {
  if (v === true || v === false) return v;
  var t = String(v == null ? '' : v).trim();
  if (/^(y|yes|true|1|on|allow|allowed|ok|✓|✔)$/i.test(t)) return true;
  if (/^(n|no|false|0|off|block|blocked|x|✗|✘)$/i.test(t)) return false;
  return null;
}
/** Settings → User permissions: true (Yes: the phones follow the tab), false (No: every user has every feature, as before), null (blank,
    the row missing, or not understood: as the admin phone set it with the company list). */
function permOn_(s) { var t = String((s || settings_())[PERM_TAB] == null ? '' : (s || settings_())[PERM_TAB]).trim(); return yes_(t) ? true : /^(n|no|false|0|off)$/i.test(t) ? false : null; }
/** The tab: { sh, col (0-based column of email, company, updated, notes and each feature; -1 = none), rows [{ r (sheet row), e, v }], lc },
    or null when there is no such tab (make: made, with its header). */
function permTab_(make) {
  var ss = book_(), sh = ss.getSheetByName(PERM_TAB);
  if (!sh && make) { sh = ss.insertSheet(PERM_TAB); sh.getRange(1, 1, 1, TABS[PERM_TAB][0].length).setValues(TABS[PERM_TAB]).setFontWeight('bold'); sh.setFrozenRows(1); }
  if (!sh) return null;
  var lc = Math.max(1, sh.getLastColumn()), head = sh.getRange(1, 1, 1, lc).getValues()[0].map(normHead_), col = {};
  var find = function (names) { for (var i = 0; i < names.length; i++) { var k = head.indexOf(names[i]); if (k >= 0) return k; } return -1; };
  col.email = find(['email', 'e mail', 'user email', 'email address']); col.company = find(['company', 'vendor', 'company name']);
  col.updated = find(['updated', 'last updated']); col.notes = find(['notes', 'note', 'remarks']); col.setby = find(['set by', 'setby']); // (v2.43.8: Set by)
  PERM_FEATS.forEach(function (f) { col[f[0]] = find([normHead_(f[1])].concat(f[3])); });
  var rows = [], cos = {}, n = sh.getLastRow() - 1;
  if (col.email >= 0 && n > 0) sh.getRange(2, 1, Math.min(n, PERM_MAX + 500), lc).getValues().forEach(function (v, i) {
    var e = permEmail_(v[col.email]); if (e) rows.push({ r: i + 2, e: e, v: v });
    else if (String(v[col.email]).trim() === '*' && col.company >= 0 && normCo_(v[col.company]) && !cos[normCo_(v[col.company])]) cos[normCo_(v[col.company])] = { r: i + 2, v: v }; // v2.43.8: a company's row (what its coordinators may give)
  });
  return { sh: sh, col: col, rows: rows, lc: lc, cos: cos };
}
/** A row's features: only the cells filled in ({ plan: true, kmz: false }); a blank cell is left out (what a user not listed has). */
function permFeats_(v, col) {
  var f = {};
  PERM_FEATS.forEach(function (x) { var c = col[x[0]]; if (c >= 0) { var b = permCell_(v[c]); if (b !== null) f[x[0]] = b; } });
  return f;
}
function permAt_(v, col) { var x = col.updated >= 0 ? v[col.updated] : ''; return x instanceof Date ? (isNaN(x.getTime()) ? '' : x.toISOString()) : String(x == null ? '' : x).trim().slice(0, 30); }
/** setup: the Yes / No drop-downs on the feature columns (any other value is still taken: TRUE / FALSE, a ticked box). */
function permSetup_() {
  var t = permTab_(true), yn = SpreadsheetApp.newDataValidation().requireValueInList(['Yes', 'No'], true).build();
  PERM_FEATS.forEach(function (f) { var c = t.col[f[0]]; if (c >= 0) t.sh.getRange(colA1_(c) + '2:' + colA1_(c)).setDataValidation(yn); });
  if (t.col.email >= 0) t.sh.getRange(colA1_(t.col.email) + ':' + colA1_(t.col.email)).setNumberFormat('@'); // emails as typed
}
/** A phone's read (pv=1 with its email): { on (true, false, or null: blank, as the company list says), row: its features (only the cells
    filled in), at } or { on } (not listed). With company keys, a row whose Company is another company's does not count for this phone.
    With User permissions = Yes, a user not in the tab yet is added (Email, Company; the feature cells blank) so that the admin sees everyone.
    null: no email. */
function permOf_(p, s) {
  var e = permEmail_(p.email); if (!e) return null;
  var on = permOn_(s), out = { on: on }, t = permTab_(false);
  var own = keyOwner_(companyKeys_(), p.ckey), co = own ? own.name : permText_(p.company, 100), nc = normCo_(co);
  var hit = null;
  if (t && t.col.email >= 0) for (var i = 0; i < t.rows.length; i++) if (t.rows[i].e === e) { hit = t.rows[i]; break; }
  if (hit) {
    var rc = t.col.company >= 0 ? String(hit.v[t.col.company] || '').trim() : '';
    if (rc && own && normCo_(rc) !== nc) return out; // that email is listed for another company: as a user not listed
    out.row = permFeats_(hit.v, t.col); var at = permAt_(hit.v, t.col); if (at) out.at = at;
    if (/@/.test(permBy_(hit, t))) { var cap = permCap_(t, rc ? normCo_(rc) : nc); Object.keys(out.row).forEach(function (k) { if (out.row[k] === true && cap[k] === false) out.row[k] = false; }); } // v2.43.8: a coordinator's Yes only within what the admin allows the company
    return out;
  }
  if (on === true && nc && !(own && own.all) && seeAll_().indexOf(nc) < 0 && (!t || t.rows.length < PERM_MAX)) permAdd_(e, co); // the admin company has everything: not added
  return out;
}
/** A new row for a user at their first sync (blank feature cells). Not when another request holds the lock (the next sync adds it). */
function permAdd_(e, co) {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    var t = permTab_(true); if (t.col.email < 0) return;
    for (var i = 0; i < t.rows.length; i++) if (t.rows[i].e === e) return;
    var row = []; for (var c = 0; c < t.lc; c++) row.push('');
    row[t.col.email] = e; if (t.col.company >= 0) row[t.col.company] = permText_(co, 100);
    if (t.col.notes >= 0) row[t.col.notes] = 'Added by G-eSAA ' + iso_().slice(0, 10) + ' (first sync)';
    t.sh.getRange(Math.max(2, t.sh.getLastRow() + 1), 1, 1, t.lc).setNumberFormat('@').setValues([row]);
  } finally { lock.releaseLock(); }
}
/** The whole tab, for the admin phone (Administration → User permissions): [{ e, c, f, at, n }], PERM_MAX at most. */
function permList_() {
  var t = permTab_(false); if (!t || t.col.email < 0) return [];
  return t.rows.slice(0, PERM_MAX).map(function (x) {
    var o = { e: x.e, c: t.col.company >= 0 ? String(x.v[t.col.company] || '').trim().slice(0, 100) : '', f: permFeats_(x.v, t.col), at: permAt_(x.v, t.col), n: t.col.notes >= 0 ? String(x.v[t.col.notes] || '').trim().slice(0, 120) : '' };
    var b = permBy_(x, t); if (b) o.b = b; // v2.43.8: who set it (admin, or a coordinator's email)
    return o;
  });
}
/** Settings → User permissions = Yes or No (the row added when it is missing). */
function permSetOn_(on) {
  var st = book_().getSheetByName('Settings'); if (!st) return;
  var v = st.getLastRow() >= 2 ? st.getRange(2, 1, st.getLastRow() - 1, 1).getValues() : [];
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim() === PERM_TAB) { st.getRange(i + 2, 2).setValue(on ? 'Yes' : 'No'); return; }
  var d = DEFAULT_SETTINGS.filter(function (x) { return x[0] === PERM_TAB; })[0];
  st.getRange(st.getLastRow() + 1, 1, 1, 3).setNumberFormat('@').setValues([[PERM_TAB, on ? 'Yes' : 'No', d ? d[2] : '']]);
}
/** The admin phone (Admin key, checked by doPost): users [{ e, c, f: { kmz: true, plan: false, … } }] written in their rows (a new email
    gets a row; only the cells that change are written; Updated: now); gone [emails]: their feature cells cleared (what a user not listed
    has); on (true / false): Settings → User permissions. 500 users at most a request. */
function setPerms_(body) {
  var users = (Array.isArray(body.users) ? body.users : []).slice(0, 500), gone = (Array.isArray(body.gone) ? body.gone : []).slice(0, 500);
  var by = permText_(body.by, 120), lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
  try {
    var t = permTab_(true), now = iso_(), n = 0, at = {}, next = Math.max(2, t.sh.getLastRow() + 1), note = 'Set in G-eSAA' + (by ? ' by ' + by : '');
    if (t.col.email < 0) return json_({ ok: false, error: 'no Email column' });
    t.rows.forEach(function (x) { at[x.e] = x; });
    var put = function (r, c, v) { if (c >= 0) t.sh.getRange(r, c + 1).setNumberFormat('@').setValue(v); };
    users.forEach(function (u) {
      var e = permEmail_(u && u.e), f = u && u.f && typeof u.f === 'object' ? u.f : {}; if (!e) return;
      var x = at[e];
      if (!x) { // a new row, written at once
        var row = []; for (var c = 0; c < t.lc; c++) row.push('');
        row[t.col.email] = e; if (t.col.company >= 0) row[t.col.company] = permText_(u.c, 100);
        PERM_FEATS.forEach(function (k) { if (t.col[k[0]] >= 0 && typeof f[k[0]] === 'boolean') row[t.col[k[0]]] = f[k[0]] ? 'Yes' : 'No'; });
        if (t.col.updated >= 0) row[t.col.updated] = now; if (t.col.notes >= 0) row[t.col.notes] = note; if (t.col.setby >= 0) row[t.col.setby] = 'admin'; // (v2.43.8: the admin's row)
        t.sh.getRange(next, 1, 1, t.lc).setNumberFormat('@').setValues([row]); at[e] = { r: next, e: e, v: row }; next++; n++; return;
      }
      var did = false;
      PERM_FEATS.forEach(function (k) {
        var c = t.col[k[0]]; if (c < 0 || typeof f[k[0]] !== 'boolean' || permCell_(x.v[c]) === f[k[0]]) return;
        put(x.r, c, f[k[0]] ? 'Yes' : 'No'); x.v[c] = f[k[0]] ? 'Yes' : 'No'; did = true;
      });
      if (t.col.company >= 0 && u.c && !String(x.v[t.col.company] || '').trim()) { put(x.r, t.col.company, permText_(u.c, 100)); did = true; }
      if (t.col.setby >= 0 && String(x.v[t.col.setby] || '').trim() !== 'admin') did = true; // v2.43.8: the admin takes the row over (a coordinator cannot change it then)
      if (did) { put(x.r, t.col.updated, now); put(x.r, t.col.notes, note); put(x.r, t.col.setby, 'admin'); n++; }
    });
    gone.forEach(function (g) {
      var x = at[permEmail_(g)]; if (!x) return;
      var did = false;
      PERM_FEATS.forEach(function (k) { var c = t.col[k[0]]; if (c >= 0 && permCell_(x.v[c]) !== null) { put(x.r, c, ''); x.v[c] = ''; did = true; } });
      if (t.col.setby >= 0 && String(x.v[t.col.setby] || '').trim()) { put(x.r, t.col.setby, ''); did = true; } // (v2.43.8: free for the coordinators again)
      if (did) { put(x.r, t.col.updated, now); put(x.r, t.col.notes, 'Back to what a user not listed has, in G-eSAA' + (by ? ' by ' + by : '')); n++; }
    });
    if (typeof body.on === 'boolean' && body.on !== permOn_(settings_())) permSetOn_(body.on); // (blank before: written as Yes or No)
    console.log('User permissions: ' + n + ' row(s) written by the admin phone' + (by ? ' (' + by + ')' : '') + (typeof body.on === 'boolean' ? ', on: ' + body.on : ''));
    return json_({ ok: true, n: n, on: permOn_(settings_()) });
  } finally { lock.releaseLock(); }
}
/** Run from the editor: what the phones get from the User permissions tab, in the execution log. */
function testPermissions() {
  var s = settings_(), t = permTab_(false);
  var on = permOn_(s); console.log('Settings → User permissions: ' + (on === true ? 'Yes (the phones follow the tab)' : on === false ? 'No (every user has every feature, as before)' : 'blank (as the admin phone set it in Administration; off until turned on there)'));
  if (!t) { console.log('No tab named "' + PERM_TAB + '": run setup.'); return; }
  if (t.col.email < 0) { console.log('The tab has no Email column (row 1).'); return; }
  PERM_FEATS.forEach(function (f) { if (t.col[f[0]] < 0) console.log('No column "' + f[1] + '": every user has what a user not listed has (' + (f[2] ? 'allowed' : 'blocked') + ').'); });
  console.log(t.rows.length + ' user(s). A user not listed: ' + PERM_FEATS.filter(function (f) { return f[2]; }).map(function (f) { return f[1]; }).join(', ') + ' (and Survey).');
  t.rows.slice(0, 50).forEach(function (x) {
    var f = permFeats_(x.v, t.col);
    console.log(x.e + ': ' + PERM_FEATS.filter(function (k) { return f[k[0]] === undefined ? k[2] : f[k[0]]; }).map(function (k) { return k[1]; }).concat(['Survey']).join(', '));
  });
}
/* ==== end of v2.43.5 (User permissions) ==== */

/* ==== v2.43.8 (beta 7.24, team setup) ==== Sign in with Google, the Coordinator and Field partner links, the company's main coordinator
   (CompanyKeys → Coordinator), and a coordinator managing the features of their company's users (see the note at the top). */
var GSI_S = 600; // a Google sign-in waits 10 minutes for its phone (as the email codes)
var GSI_ISS = ['accounts.google.com', 'https://accounts.google.com'];
var GSI_NONCE = /^[A-Za-z0-9_-]{22,64}$/; // the one-time nonce the phone makes (random, never reused)
var GSI_TOKENINFO = 'https://oauth2.googleapis.com/tokeninfo?id_token=';
var TEAM_V3 = 3; // the app's team version that knows the links, the first user and the coordinator's features (G-eSAA beta 7.24 sends 3)
/** Settings → "Google sign-in Client ID": the OAuth Client ID of the admin's Google Cloud project ('' when blank or not one). */
function gsiClient_(s) { var c = String((s || settings_())['Google sign-in Client ID'] || '').trim(); return /^[A-Za-z0-9._-]{6,120}\.apps\.googleusercontent\.com$/.test(c) ? c : ''; }
/** The sign-in page (vendor/signin/signin.html on the app's website, in the phone's own browser) sends Google's ID token and the phone's
    nonce. The token is checked by Google (tokeninfo): made for this Client ID, by Google, not expired, the email verified, the same nonce
    inside. Then nonce → email is kept 10 minutes (once) for the phone that asks with that nonce (gcheck). No key: the token is the proof. */
function gsignin_(body, s) {
  var nonce = String(body.nonce == null ? '' : body.nonce), tok = String(body.idToken == null ? '' : body.idToken);
  if (!GSI_NONCE.test(nonce)) return json_({ ok: false, error: 'nonce' });
  var cid = gsiClient_(s); if (!cid) return json_({ ok: false, error: 'off' });
  if (tok.length < 40 || tok.length > 6000 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(tok)) return json_({ ok: false, error: 'token' });
  var info;
  try {
    var r = UrlFetchApp.fetch(GSI_TOKENINFO + encodeURIComponent(tok), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return json_({ ok: false, error: 'token' });
    info = JSON.parse(r.getContentText());
  } catch (err) { console.log('gsignin (Google): ' + (err && err.message || err)); return json_({ ok: false, error: 'google' }); }
  if (!info || String(info.aud) !== cid) return json_({ ok: false, error: 'aud' }); // made for another app: never taken
  if (GSI_ISS.indexOf(String(info.iss)) < 0) return json_({ ok: false, error: 'token' });
  if (!(Number(info.exp) * 1000 > Date.now())) return json_({ ok: false, error: 'expired' });
  if (String(info.email_verified) !== 'true') return json_({ ok: false, error: 'unverified' });
  if (String(info.nonce == null ? '' : info.nonce) !== nonce) return json_({ ok: false, error: 'nonce' }); // a token of another sign-in
  var e = teamEmail_(info.email); if (!e) return json_({ ok: false, error: 'email' });
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return json_({ ok: false, error: 'busy' });
  try {
    var cache = CacheService.getScriptCache(), k = 'gsn:' + hash_(nonce);
    if (cache.get(k)) return json_({ ok: false, error: 'used' });
    cache.put(k, JSON.stringify({ e: e, n: teamText_(info.name, 80), x: Date.now() + GSI_S * 1000 }), GSI_S);
  } finally { lock.releaseLock(); }
  return json_({ ok: true, email: e });
}
/** The phone asks with its nonce (the Read key or its company key): 'wait' until the sign-in page has sent the token, then once: the
    email Google confirmed, a team token for it (its company key, Team on; with tv 3 the link's role or the first user's Coordinator
    applied) and, when the email is on the Admin users tab, that row and an admin token (as adminVerify gives). */
function gcheck_(body, s) {
  if (!readOk_(body, s)) return json_({ ok: false, error: 'key' });
  var nonce = String(body.nonce == null ? '' : body.nonce);
  if (!GSI_NONCE.test(nonce)) return json_({ ok: false, error: 'nonce' });
  var owner = keyOwner_(companyKeys_(), body.ckey), tv = Number(body.tv) || 1;
  if (owner && owner.team) { teamMigrate_(); coordApply_(owner); }
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return json_({ ok: false, error: 'busy' });
  try {
    var cache = CacheService.getScriptCache(), k = 'gsn:' + hash_(nonce), raw = cache.get(k), g = raw ? JSON.parse(raw) : null;
    if (!g || Date.now() > g.x) return json_({ ok: false, error: 'wait' });
    cache.remove(k); // once
    var out = { ok: true, email: g.e, name: g.n || '' };
    if (owner && owner.team) {
      out.tok = teamToken_(owner.company, g.e, true);
      if (tv >= TEAM_V3) { var me = teamConfirmed_(owner, g.e, body, g.n); if (me) out.me = me; }
    }
    var ar = adminRowOf_(g.e); if (ar) out.admin = { token: adminToken_(g.e), user: ar };
    console.log('Google sign-in: ' + g.e + (owner ? ' (' + owner.name + ')' : ''));
    return json_(out);
  } finally { lock.releaseLock(); }
}
/** The admin phone (Admin key) sets Settings → Google sign-in Client ID ('' clears it); the row added when it is missing. */
function setGsi_(body) {
  var c = String(body.cid == null ? '' : body.cid).trim();
  if (c && !/^[A-Za-z0-9._-]{6,120}\.apps\.googleusercontent\.com$/.test(c)) return json_({ ok: false, error: 'client id' });
  var st = book_().getSheetByName('Settings'); if (!st) return json_({ ok: false, error: 'no Settings tab' });
  var v = st.getLastRow() >= 2 ? st.getRange(2, 1, st.getLastRow() - 1, 1).getValues() : [], done = false;
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim() === 'Google sign-in Client ID') { st.getRange(i + 2, 2).setNumberFormat('@').setValue(c); done = true; break; }
  if (!done) { var d = DEFAULT_SETTINGS.filter(function (x) { return x[0] === 'Google sign-in Client ID'; })[0]; st.getRange(st.getLastRow() + 1, 1, 1, 3).setNumberFormat('@').setValues([['Google sign-in Client ID', c, d ? d[2] : '']]); }
  return json_({ ok: true, gcid: gsiClient_(settings_()) });
}

/* ---- the company's main coordinator: CompanyKeys → "Coordinator (email)" (added the first time one is named) ---- */
/** The 0-based column of CompanyKeys → Coordinator (found by its header), or -1. make: added after the last header (no row touched). */
function coordCol_(make) {
  var sh = book_().getSheetByName('CompanyKeys'); if (!sh || sh.getLastRow() < 1) return -1;
  var n = Math.max(3, sh.getLastColumn()), head = sh.getRange(1, 1, 1, n).getValues()[0];
  for (var i = 0; i < head.length; i++) if (/^coordinator\b/.test(normHead_(head[i]))) return i;
  if (!make) return -1;
  var c = 4; while (c < head.length && String(head[c]).trim()) c++;
  sh.getRange(1, c + 1).setValue('Coordinator (email)').setFontWeight('bold');
  return c;
}
/** Writes a company's Coordinator cell (and remembers it as applied, so it is not applied again). */
function coordCellSet_(company, e) {
  var sh = book_().getSheetByName('CompanyKeys'); if (!sh || sh.getLastRow() < 2) return;
  var cc = coordCol_(true), v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) if (normCo_(v[i][0]) === company) { sh.getRange(i + 2, cc + 1).setNumberFormat('@').setValue(e); break; }
  var pk = 'tco.' + hash_(company); if (e) PropertiesService.getScriptProperties().setProperty(pk, e); else PropertiesService.getScriptProperties().deleteProperty(pk);
}
/** A coordinator approved by the links or as the first user: the company's main coordinator when it has none yet. */
function coordFirst_(owner, e) { if (!teamEmail_(owner.coord)) coordCellSet_(owner.company, e); }
/** Whether the company has an approved coordinator in the Team tab. */
function teamHasCoord_(team, company) { return !!teamFind_(team, company, function (v) { return coordOk_(v); }); }
/** The super admin replaces a coordinator (the cell typed in the sheet, or Administration): the new one is Coordinator, approved (a row
    added when they have none yet: it counts once they confirm their email); the one before (when named) becomes a Field Partner in the
    new one's team, and the field partners of the one before move to the new one (as they were: in, asked…). Under the script lock. */
function coordReplace_(company, name, was, to, by) {
  var team = teamTab_('Team', true), links = teamTab_('TeamLinks', true), now = iso_();
  var nr = teamFind_(team, company, function (v) { return v.email.toLowerCase() === to; });
  teamPut_(team, nr ? nr.r : 0, nr ? { role: 'Coordinator', approved: 'Yes', updated: now } : { company: name, email: to, name: '', role: 'Coordinator', regions: '', updated: now, approved: 'Yes' });
  var moved = 0;
  if (was && was !== to) {
    var or = teamFind_(team, company, function (v) { return v.email.toLowerCase() === was; });
    if (or && roleOf_(or.v.role) === 'Coordinator') teamPut_(team, or.r, { role: 'Field Partner', approved: '', updated: now });
    teamOf_(links, company).forEach(function (x) {
      if (x.v.coord.toLowerCase() !== was) return;
      var m = x.v.member.toLowerCase();
      if (m === to) { teamPut_(links, x.r, { status: 'removed', updated: now }); return; } // the new coordinator leaves the team they led
      var have = linkFind_(links, company, to, m);
      if (have) { if (statusOf_(have.v.status) !== 'in') teamPut_(links, have.r, { status: x.v.status, updated: now }); teamPut_(links, x.r, { status: 'removed', updated: now }); }
      else teamPut_(links, x.r, { coord: to, updated: now });
      moved++;
    });
    links = teamTab_('TeamLinks', true);
    var back = linkFind_(links, company, to, was); // the one before: a field partner in the new one's team
    teamPut_(links, back ? back.r : 0, back ? { status: 'in', updated: now } : { company: name, coord: to, member: was, status: 'in', updated: now });
  }
  console.log('Team: ' + (by || 'the admin') + ' made ' + to + ' the coordinator of ' + name + (was && was !== to ? ' instead of ' + was + ' (' + moved + ' field partner link(s) moved)' : ''));
  return { from: was || '', to: to, moved: moved };
}
/** A Coordinator cell the admin typed (it differs from the one applied last): applied at the company's next team request. */
function coordApply_(owner) {
  var want = teamEmail_(owner.coord), P = PropertiesService.getScriptProperties(), pk = 'tco.' + hash_(owner.company), was = P.getProperty(pk) || '';
  if (!want) { if (was && !String(owner.coord || '').trim()) P.deleteProperty(pk); return; } // cleared: nobody's role changes
  if (want === was) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return; // (the next request applies it)
  try {
    if ((P.getProperty(pk) || '') === want) return;
    coordReplace_(owner.company, owner.name, was, want, 'the sheet (CompanyKeys → Coordinator)');
    P.setProperty(pk, want);
  } finally { lock.releaseLock(); }
}

/* ---- the Coordinator and Field partner links (Invites → "Role (Coordinator / Field partner)", added with the first such link) ---- */
/** The 0-based column of Invites → Role, or -1. make: added after the last header. */
function inviteRoleCol_(sh, make) {
  if (!sh || sh.getLastRow() < 1) return -1;
  var n = Math.max(8, sh.getLastColumn()), head = sh.getRange(1, 1, 1, n).getValues()[0];
  for (var i = 0; i < head.length; i++) if (/^role\b/.test(normHead_(head[i]))) return i;
  if (!make) return -1;
  var c = 8; while (c < head.length && String(head[c]).trim()) c++;
  sh.getRange(1, c + 1).setValue('Role (Coordinator / Field partner)').setFontWeight('bold');
  return c;
}
/** A Role cell: { role: 'coord' | 'fp', coord: the coordinator whose team a Field partner link joins ('' = none) }, or null. */
function inviteRoleOf_(cell) {
  var t = String(cell == null ? '' : cell).trim(); if (!t) return null;
  if (/^coord/i.test(t)) return { role: 'coord', coord: '' };
  if (/^(field|partner)/i.test(t)) { var m = /team of\s+([^\s)]+)/i.exec(t); return { role: 'fp', coord: m ? teamEmail_(m[1]) : '' }; }
  return null;
}
/** The role of an invite (its code) for a user of owner's company: { role, coord } when the invite is active, still valid, names that
    company (or any vendor) and has a role; else null. Its uses are not counted here (the key was handed out with redeemInvite). */
function inviteRoleFor_(code0, owner) {
  var code = String(code0 || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24); if (code.length < 8 || !owner) return null;
  var sh = book_().getSheetByName('Invites'), rc = inviteRoleCol_(sh, false); if (rc < 0) return null;
  var ir = inviteRow_(sh, code); if (ir.error && ir.error !== 'used') return null;
  if (ir.error) { // used up after this user took their key: the row itself still names the role
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues(), at = -1;
    for (var i = 0; i < rows.length; i++) if (String(rows[i][0]).toUpperCase().replace(/[^A-Z0-9]/g, '') === code) { at = i; break; }
    if (at < 0) return null; ir = { at: at, row: rows[at] };
  }
  var any = /^\s*\*/.test(String(ir.row[1]));
  if (any ? (owner.all || seeAll_().indexOf(owner.company) >= 0) : inviteCos_(ir.row[1]).indexOf(owner.company) < 0) return null;
  var kd = invKind_(sh, ir.at).kind; if (kd && kd !== 'fp') return null; // v2.43.13: only through joinDone
  return inviteRoleOf_(sh.getRange(ir.at + 2, rc + 1).getValue());
}
/** v2.43.13: someone who joined with a coordinator's Field partner link and tapped Later: that role once they confirm the email they typed, also after the link ended. */
function laterFp_(owner, e) {
  var x = joinLog_().filter(function (y) { return y.e === e && y.kind === 'fp later' && !y.undone && normCo_(y.co) === owner.company; }).pop(); if (!x) return null;
  var sh = book_().getSheetByName('Invites'), rows = sh && sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues() : [], r = rows.filter(function (y) { return invNorm_(y[0]) === x.code; })[0];
  return { role: 'fp', coord: r ? teamEmail_(strip_(r[7]).split('\u00b7')[0]) : '' };
}
/** The answer's role of an invite row (inviteInfo_, redeemInvite_): { role, tc } added to out when the row has one. */
function inviteRoleOut_(out, sh, at) {
  var rc = inviteRoleCol_(sh, false); if (rc < 0) return out;
  var r = inviteRoleOf_(sh.getRange(at + 2, rc + 1).getValue()); if (!r) return out;
  out.role = r.role; if (r.coord) { out.tc = r.coord; var cr = teamFind_(teamTab_('Team'), normCo_(inviteCos_(sh.getRange(at + 2, 2).getValue())[0] || ''), function (v) { return v.email.toLowerCase() === r.coord; }); if (cr && cr.v.name) out.tcName = cr.v.name; }
  return out;
}

/** A confirmed email (Google, or the code) of an app that knows the links (tv 3), under the script lock: a Field partner link makes a
    Field Partner (in the team of the coordinator who made it, if any); a Coordinator link: the role the joiner chose (Coordinator approved
    at once, or Field Partner); no link: the company's first user (no approved coordinator, none named in CompanyKeys), or the one named
    there, becomes its Coordinator, approved. Someone already in the Team tab keeps their role. Returns their role as teamInfo_'s me. */
function teamConfirmed_(owner, e, body, gname) {
  var team = teamTab_('Team', true), now = iso_(), company = owner.company;
  var mine = teamFind_(team, company, function (v) { return v.email.toLowerCase() === e; });
  var link = inviteRoleFor_(body.inv, owner) || laterFp_(owner, e), nm = teamText_(body.name || gname, 80), named = teamEmail_(owner.coord);
  var asFp = !!link && (link.role === 'fp' || roleOf_(body.role) === 'Field Partner');
  var why = asFp ? '' : link ? 'Coordinator link' : named ? (named === e ? 'named in CompanyKeys' : '') : ''; // (v2.43.13: no longer the company's first user)
  var put = function (o) { if (mine) teamPut_(team, mine.r, o); else { o.company = owner.name; o.email = e; o.name = nm; o.regions = teamText_(body.regions, 60); teamPut_(team, 0, o); } team = teamTab_('Team', true); mine = teamFind_(team, company, function (v) { return v.email.toLowerCase() === e; }); };
  if (asFp) {
    if (!mine || roleOf_(mine.v.role) === 'On my own') put({ role: 'Field Partner', updated: now });
    var co = link.coord || named, cr = co ? teamFind_(team, company, function (v) { return v.email.toLowerCase() === co; }) : null;
    if (cr && coordOk_(cr.v) && co !== e) { // the coordinator's own link: in their team at once; the admin's link: asking to join the main coordinator's team
      var lt = teamTab_('TeamLinks', true), l = linkFind_(lt, company, co, e), st = link.coord ? 'in' : 'asked';
      if (!l || (statusOf_(l.v.status) !== 'in' && statusOf_(l.v.status) !== st)) teamPut_(lt, l ? l.r : 0, l ? { status: st, updated: now } : { company: owner.name, coord: co, member: e, status: st, updated: now });
    }
  } else if (why && !(mine && coordOk_(mine.v))) {
    put({ role: 'Coordinator', approved: 'Yes', updated: now }); coordFirst_(owner, e);
    console.log('Team: ' + e + ' is a coordinator of ' + owner.name + ' (' + why + ')');
  }
  if (!mine) return null;
  var ok = coordOk_(mine.v);
  return { role: roleEff_(mine.v), regions: mine.v.regions, name: mine.v.name, ask: roleOf_(mine.v.role) === 'Coordinator' && !ok ? (apprOf_(mine.v) === 'no' ? 'declined' : 'asked') : '' };
}

/* ---- a coordinator manages the features of their company's users (the tab User permissions; the admin sees and overrides) ---- */
/** Settings-like company row of User permissions (Email "*"): what the company's coordinators may give: { feature: false } where No. */
function permCap_(t, company) { var x = t && t.cos ? t.cos[company] : null; return x ? permFeats_(x.v, t.col) : {}; }
/** A row's Set by: '' (blank), 'admin', or the email of the coordinator who set it. */
function permBy_(x, t) { return t.col.setby >= 0 ? String(x.v[t.col.setby] == null ? '' : x.v[t.col.setby]).trim().slice(0, 120) : ''; }
/** The admin's row (a coordinator cannot change it): Set by "admin", or blank with a feature cell filled (Administration or typed by hand). */
function permLocked_(x, t) {
  var b = permBy_(x, t); if (/@/.test(b)) return false; if (/admin/i.test(b)) return true;
  return Object.keys(permFeats_(x.v, t.col)).length > 0;
}
/** The tab's "Set by" column (0-based; added after the last header the first time a coordinator writes). */
function permSetByCol_(t) {
  if (t.col.setby >= 0) return t.col.setby;
  var c = Math.max(1, t.sh.getLastColumn()); t.sh.getRange(1, c + 1).setValue('Set by').setFontWeight('bold'); t.col.setby = c; t.lc = c + 1;
  return c;
}
/** What a coordinator's team page shows: { on (Settings → User permissions), cap, users: [{ e, n, role, f, by, locked, at }] }: the people of
    the company's Team tab and the tab's rows of that company (300 at most). */
function permTeam_(owner, s) {
  var t = permTab_(false), team = teamOf_(teamTab_('Team'), owner.company), users = {}, out = [];
  team.forEach(function (x) { var em = x.v.email.toLowerCase(); if (!em || users[em]) return; users[em] = { e: em, n: x.v.name, role: roleEff_(x.v), f: {}, by: '', locked: false }; });
  if (t && t.col.email >= 0) t.rows.forEach(function (x) {
    var rc = t.col.company >= 0 ? String(x.v[t.col.company] || '').trim() : '';
    if (rc ? normCo_(rc) !== owner.company : !users[x.e]) return;
    var u = users[x.e] || (users[x.e] = { e: x.e, n: '', role: '', f: {}, by: '', locked: false });
    u.f = permFeats_(x.v, t.col); u.by = permBy_(x, t); u.locked = permLocked_(x, t); var at = permAt_(x.v, t.col); if (at) u.at = at;
  });
  Object.keys(users).sort().slice(0, 300).forEach(function (k) { if (!adminRowOf_(k)) out.push(users[k]); });
  return { on: permOn_(s), cap: t ? permCap_(t, owner.company) : {}, users: out };
}
/** teamPermSet (an approved coordinator, under the script lock): { who, f: { kmz: true, plan: false, … } } written in who's row (Set by:
    the coordinator), within what the admin allows the company (its row "*"); not the coordinator's own row, nor a row the admin set. */
function teamPermSet_(owner, e, body, s) {
  var who = teamEmail_(body.who); if (!who) return { ok: false, error: 'link' };
  if (who === e) return { ok: false, error: 'self' };
  if (adminRowOf_(who)) return { ok: false, error: 'locked' };
  var t = permTab_(true); if (t.col.email < 0) return { ok: false, error: 'no Email column' };
  var x = null; for (var i = 0; i < t.rows.length; i++) if (t.rows[i].e === who) { x = t.rows[i]; break; }
  if (x) {
    var rc = t.col.company >= 0 ? String(x.v[t.col.company] || '').trim() : '';
    if (rc && normCo_(rc) !== owner.company) return { ok: false, error: 'link' };
    if (permLocked_(x, t)) return { ok: false, error: 'locked' };
  } else if (!teamFind_(teamTab_('Team'), owner.company, function (v) { return v.email.toLowerCase() === who; })) return { ok: false, error: 'link' };
  var f = body.f && typeof body.f === 'object' ? body.f : {}, cap = permCap_(t, owner.company), over = [];
  PERM_FEATS.forEach(function (k) { if (k[0] !== 'tpl' && f[k[0]] === true && cap[k[0]] === false) over.push(k[1]); });
  if (over.length) return { ok: false, error: 'cap', feats: over };
  var sb = permSetByCol_(t), now = iso_(), row;
  if (x) { row = x.v.slice(); while (row.length < t.lc) row.push(''); } else { row = []; for (var c = 0; c < t.lc; c++) row.push(''); row[t.col.email] = who; }
  if (t.col.company >= 0) row[t.col.company] = owner.name;
  PERM_FEATS.forEach(function (k) { var c = t.col[k[0]]; if (c >= 0 && k[0] !== 'tpl' && typeof f[k[0]] === 'boolean') row[c] = f[k[0]] ? 'Yes' : 'No'; });
  row[sb] = e; if (t.col.updated >= 0) row[t.col.updated] = now; if (t.col.notes >= 0) row[t.col.notes] = 'Set by the coordinator ' + e;
  row = row.map(function (v) { return v instanceof Date ? v.toISOString() : String(v == null ? '' : v); });
  t.sh.getRange(x ? x.r : Math.max(2, t.sh.getLastRow() + 1), 1, 1, t.lc).setNumberFormat('@').setValues([row.slice(0, t.lc)]);
  console.log('User permissions: ' + e + ' (coordinator, ' + owner.name + ') set ' + who);
  return { ok: true, perms: permTeam_(owner, s) };
}
/** The admin phone (Admin key): what a company's coordinators may give: { company, f: { plan: false, … } } (true or false: Yes / No; null:
    blank, they may give it) in the company's row of User permissions (Email "*"; made when missing). */
function teamCap_(body) {
  var co = normCo_(body.company), keys = companyKeys_(); if (!co || !keys[co]) return json_({ ok: false, error: 'company' });
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
  try {
    var t = permTab_(true); if (t.col.email < 0) return json_({ ok: false, error: 'no Email column' });
    var f = body.f && typeof body.f === 'object' ? body.f : {}, x = t.cos[co], row;
    if (x) { row = x.v.slice(); while (row.length < t.lc) row.push(''); } else { row = []; for (var c = 0; c < t.lc; c++) row.push(''); row[t.col.email] = '*'; }
    if (t.col.company >= 0) row[t.col.company] = keys[co].name;
    PERM_FEATS.forEach(function (k) { var c = t.col[k[0]]; if (c >= 0 && k[0] !== 'tpl' && k[0] in f) row[c] = f[k[0]] === true ? 'Yes' : f[k[0]] === false ? 'No' : ''; });
    if (t.col.updated >= 0) row[t.col.updated] = iso_(); if (t.col.notes >= 0) row[t.col.notes] = 'What the coordinators of ' + keys[co].name + ' may give (No = not)';
    row = row.map(function (v) { return v instanceof Date ? v.toISOString() : String(v == null ? '' : v); });
    t.sh.getRange(x ? x.r : Math.max(2, t.sh.getLastRow() + 1), 1, 1, t.lc).setNumberFormat('@').setValues([row.slice(0, t.lc)]);
    return json_({ ok: true, cap: permCap_(permTab_(false), co) });
  } finally { lock.releaseLock(); }
}
/** The admin phone (Admin key): replace a company's coordinator { company, to, from (optional: the coordinator replaced) }. */
function teamCoordReplace_(body) {
  var co = normCo_(body.company), keys = companyKeys_(), to = teamEmail_(body.to), from = teamEmail_(body.from);
  if (!co || !keys[co]) return json_({ ok: false, error: 'company' });
  if (!to) return json_({ ok: false, error: 'email' });
  teamMigrate_();
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
  try {
    var was = from || teamEmail_(keys[co].coord) || PropertiesService.getScriptProperties().getProperty('tco.' + hash_(co)) || '';
    var r = coordReplace_(co, keys[co].name, was, to, 'the admin (Administration)');
    coordCellSet_(co, to);
    return json_({ ok: true, from: r.from, to: r.to, moved: r.moved });
  } finally { lock.releaseLock(); }
}
/** teamCoords for an app of team version 3: each company of CompanyKeys (not those that see all tasks): its Team switch, main coordinator,
    its people (Team tab) and what its coordinators may give. */
function teamCos_(keys, team) {
  var pt = permTab_(false);
  return Object.keys(keys).filter(function (c) { return !keys[c].all; }).sort().slice(0, 200).map(function (c) {
    var seen = {}, users = [];
    teamOf_(team, c).forEach(function (x) { var em = x.v.email.toLowerCase(); if (!em || seen[em]) return; seen[em] = 1; users.push({ email: em, name: x.v.name, role: roleEff_(x.v) }); });
    return { company: keys[c].name, teamOn: !!keys[c].team, coord: teamEmail_(keys[c].coord), users: users.slice(0, 200), cap: pt ? permCap_(pt, c) : {} };
  });
}
/* ==== end of v2.43.8 (team setup) ==== */

/* ==== v2.43.9 (beta 7.27, team roles) ==== */
/** teamPromote (an approved coordinator, under the script lock): { who } a field partner in this coordinator's team (TeamLinks: in) becomes a
    Coordinator of the company, approved at once; they leave the teams they were in (left) and start their own. The company's main
    coordinator (CompanyKeys → Coordinator) is not changed. */
function teamPromote_(owner, e, body, team, now) {
  var who = teamEmail_(body.who); if (!who) return { ok: false, error: 'link' };
  if (who === e) return { ok: false, error: 'self' };
  var links = teamTab_('TeamLinks', true), l = linkFind_(links, owner.company, e, who);
  if (!l || statusOf_(l.v.status) !== 'in') return { ok: false, error: 'member' }; // only someone in this coordinator's team
  var wr = teamFind_(team, owner.company, function (v) { return v.email.toLowerCase() === who; });
  teamPut_(team, wr ? wr.r : 0, wr ? { role: 'Coordinator', approved: 'Yes', updated: now } : { company: owner.name, email: who, name: '', role: 'Coordinator', regions: '', updated: now, approved: 'Yes' });
  teamOf_(links, owner.company).forEach(function (x) { if (x.v.member.toLowerCase() === who && /^(in|asked)$/.test(statusOf_(x.v.status))) teamPut_(links, x.r, { status: 'left', updated: now }); });
  console.log('Team: ' + e + ' made ' + who + ' a coordinator of ' + owner.name);
  return { ok: true, status: 'coordinator' };
}
/* ==== end of v2.43.9 ==== */

/* ==== v2.43.10 (beta 7.59: invites that end and can be stopped in the app, the Lists tab) ==== */
/** A phone's text for a cell: one line, at most n characters, kept as text: a value that starts with =, +, -, @ or a tab gets a ' in
    front, so the sheet never reads it as a formula. The cells v2.43.10 writes from a phone's request go through it. */
function cellSafe_(v, n) {
  var t = String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').replace(/^ +| +$/g, '').slice(0, n || 100);
  return /^[=+\-@\t]/.test(t) ? "'" + t : t;
}
/** The Invites column "Made by name" (0-based, found by its header), or -1. make: add it when missing, in the first column after
    "Made by" whose header is blank (after a Role column when there is one), without touching any row. */
function inviteNameCol_(sh, make) {
  if (!sh || sh.getLastRow() < 1) return -1;
  var n = Math.max(8, sh.getLastColumn()), head = sh.getRange(1, 1, 1, n).getValues()[0];
  for (var i = 0; i < head.length; i++) if (normHead_(head[i]) === 'made by name') return i;
  if (!make) return -1;
  var c = 8; while (c < head.length && String(head[c]).trim()) c++;
  sh.getRange(1, c + 1).setValue(INV_NAME).setFontWeight('bold');
  return c;
}
/** The name of who made the invite of row at (0-based, below the header): '' when none was kept. Never the email. */
function inviteByName_(sh, at) {
  var c = inviteNameCol_(sh, false); if (c < 0 || at < 0) return '';
  return String(sh.getRange(at + 2, c + 1).getValue() == null ? '' : sh.getRange(at + 2, c + 1).getValue()).replace(/^'/, '').trim().slice(0, 80);
}
/** Invite a coworker with the Read key, on a sheet without company keys: an invite for the user's own company only (a company of the
    Companies tab that is not an admin company). Made by: the user's email and " · user" (listInvites_ and stopInvite_ find it so). */
function makeInviteRead_(body, s) {
  if (!s['Read key'] || String(body.rkey || '') !== s['Read key']) return json_({ ok: false, error: 'key' });
  return no_(SAY_COWORKER, { code13: 'update' }); // v2.43.13
}
/** Who asks to list or stop invites: the Admin key (every invite), or a company key, or the Read key on a sheet without company keys,
    with the user's email (the invites they made with that key). null: none of these. */
function inviteAsker_(body, s, ad) {
  var e = teamEmail_(body.email); if (ad) return { admin: true, email: ad.e }; // v2.43.13: an admin phone
  var cq = coordAsk_(body); if (cq) return { email: cq.e, co: cq.own.company, tail: '· key:' + keyPrint_(companyKeys_()[cq.own.company].key) }; // a confirmed coordinator: the links of their company's coordinators
  if (s['Admin key'] && String(body.key || '') === s['Admin key']) return { admin: true, email: e };
  if (!e) return null;
  var keys = companyKeys_(), own = keyOwner_(keys, body.ckey);
  if (own) return { email: e, tail: '· key:' + keyPrint_(keys[own.company].key) };
  if (!Object.keys(keys).length && s['Read key'] && String(body.rkey || '') === s['Read key']) return { email: e, tail: '· user' };
  return null;
}
/** Made by (the email, then " · key:…" or " · user" when a user made it): whether the asker made this invite. */
function inviteMine_(madeBy, a) {
  var t = String(madeBy == null ? '' : madeBy).replace(/^'/, '').trim(), at = t.indexOf('·'), em = (at >= 0 ? t.slice(0, at) : t).trim().toLowerCase();
  if (!a.email || em !== a.email) return false;
  return a.admin ? true : (at >= 0 ? t.slice(at).trim() : '') === a.tail;
}
/** An invite row's state, as inviteRow_ checks it: open, stopped (Active No, or its company key replaced), ended (Valid until passed) or
    used (Max uses reached); with its uses, max (0: no limit), end date (YYYY-MM-DD) and end time (ms; 0: none, -1: not a date). */
function inviteState_(row, raw, keys, made) {
  var uses = Number(row[5]) || 0, max = String(row[6]).trim() === '' ? 0 : Number(row[6]) || 0, until = '', end = 0, t = String(raw == null ? '' : raw).trim();
  end = linkEnd_(made, raw) || -1; until = end > 0 ? iso_(end).slice(0, 10) : t.slice(0, 10); // v2.43.13
  var kp = /· key:([A-Za-z0-9_-]{8})\s*$/.exec(String(row[7])), kk = kp ? keys[normCo_(String(row[1]).split('|')[0])] : null;
  var state = /^n/i.test(String(row[4]).trim()) || (kp && (!kk || keyPrint_(kk.key) !== kp[1])) ? 'stopped' : end && end < Date.now() ? 'ended' : max && uses >= max ? 'used' : 'open';
  return { state: state, uses: uses, max: max, until: until, end: end };
}
var INV_DAYS = 30, INV_LIST = 200, INV_LOG = 50; // listInvites: the days looked back, the invites and the joined users sent at most
/** listInvites: the Admin key: every invite that is open or ended less than 30 days ago (newest first), and who joined in the last 30
    days (the Invite log, newest first, at most 50: name, company, when, and the name of who made the invite; never an email or a mobile).
    A user (company key, or the Read key without company keys, and their email): only the invites they made, no log. */
function listInvites_(body, s, ad) {
  var a = inviteAsker_(body, s, ad); if (!a) return json_({ ok: false, error: 'key' });
  var ss = book_(), sh = ss.getSheetByName('Invites'), keys = companyKeys_(), since = Date.now() - INV_DAYS * 86400000;
  var out = { ok: true, invites: [], days: INV_DAYS, now: iso_() }, made = {};
  if (sh && sh.getLastRow() >= 2) {
    var n = sh.getLastRow() - 1, w = Math.max(8, sh.getLastColumn()), rows = sh.getRange(2, 1, n, w).getDisplayValues(), raws = sh.getRange(2, 3, n, 2).getValues();
    var nc = inviteNameCol_(sh, false), rc = inviteRoleCol_(sh, false), C = invCols_(sh, false);
    for (var i = rows.length - 1; i >= 0; i--) {
      var row = rows[i], code = String(row[0]).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length < 8) continue;
      var by = nc >= 0 ? String(row[nc]).replace(/^'/, '').trim().slice(0, 80) : '', kd = C.kind >= 0 ? strip_(row[C.kind]).toLowerCase() : '', mine = inviteMine_(row[7], a) || (!!kd && !!a.email && strip_(row[7]).toLowerCase() === a.email), ours = !!a.co && (kd === 'coord' || kd === 'fp') && normCo_(row[1]) === a.co;
      if (!made[code]) made[code] = { by: by, mine: mine };
      if ((!a.admin && !mine && !ours) || out.invites.length >= INV_LIST) continue;
      var st = inviteState_(row, raws[i][1], keys, raws[i][0]), at = Date.parse(String(row[2])) || 0;
      if (st.state !== 'open' && (st.end > 0 ? st.end < since : at < since)) continue;
      var cell = String(row[1]), x = { code: code, made: String(row[2]).slice(0, 30), until: st.until, state: st.state, joined: st.uses, max: st.max, by: by, mine: mine };
      if (/^\s*\*/.test(cell)) x.any = true; else x.cos = cell.split('|').map(function (c) { return String(c).replace(/\s+/g, ' ').trim().replace(/^'/, ''); }).filter(String).slice(0, 50);
      var ro = rc >= 0 ? inviteRoleOf_(row[rc]) : null; if (ro) x.role = ro.role; if (st.end > 0) x.end = iso_(st.end); if (kd) { x.kind = kd; if (a.admin && C.mail >= 0 && strip_(row[C.mail])) x.for = strip_(row[C.mail]); } // v2.43.13
      out.invites.push(x);
    }
  }
  if (a.admin) {
    out.joined = [];
    var log = ss.getSheetByName('Invite log');
    if (log && log.getLastRow() >= 2) {
      var L = log.getRange(2, 1, log.getLastRow() - 1, 3).getDisplayValues(), N = log.getRange(2, 4, log.getLastRow() - 1, 1).getDisplayValues();
      for (var j = L.length - 1; j >= 0 && out.joined.length < INV_LOG; j--) {
        var when = Date.parse(String(L[j][0])) || 0; if (when < since) continue;
        var c2 = String(L[j][1]).toUpperCase().replace(/[^A-Z0-9]/g, ''), m = made[c2] || { by: '', mine: false };
        out.joined.push({ at: String(L[j][0]).slice(0, 30), name: String(N[j][0]).replace(/^'/, '').trim().slice(0, 100), company: String(L[j][2]).replace(/^'/, '').trim().slice(0, 100), by: m.by, mine: m.mine });
      }
    }
  }
  return json_(out);
}
/** stopInvite: { code }: the Admin key stops any invite; a user (company key, or the Read key without company keys, and their email)
    the invites they made with it. Active becomes No, as when it is typed in the tab: the QR code and the link no longer work. */
function stopInvite_(body, s, ad) {
  var a = inviteAsker_(body, s, ad); if (!a) return json_({ ok: false, error: 'key' });
  var code = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24); if (code.length < 8) return json_({ ok: false, error: 'invite' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = book_().getSheetByName('Invites'); if (!sh || sh.getLastRow() < 2) return json_({ ok: false, error: 'invite' });
    var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues();
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][0]).toUpperCase().replace(/[^A-Z0-9]/g, '') !== code) continue;
      var kc = invKind_(sh, i).kind, ours = !!a.co && (kc === 'coord' || kc === 'fp') && normCo_(rows[i][1]) === a.co; // v2.43.13: a coordinator stops their company's own links
      if (!a.admin && !ours && !inviteMine_(rows[i][7], a)) return json_({ ok: false, error: 'mine' });
      sh.getRange(i + 2, 5).setNumberFormat('@').setValue('No');
      console.log('Invites: an invite stopped from ' + (a.admin ? 'the admin phone' : 'the phone that made it'));
      return json_({ ok: true, code: code, state: 'stopped' });
    }
    return json_({ ok: false, error: 'invite' });
  } finally { lock.releaseLock(); }
}
/** A column name of the Lists tab, compared without case, spaces or punctuation, singular or plural. */
function listNorm_(t) { var x = String(t == null ? '' : t).toLowerCase().replace(/[^a-z0-9]+/g, ''); return /(ss|sh|ch|x)es$/.test(x) ? x.slice(0, -2) : /[^s]s$/.test(x) ? x.slice(0, -1) : x; }
/** The category of a deficiency column ("Deficiency: Pole": 'Pole'), '' when the column is not one, null when it has no category. */
function defCatOf_(head) {
  var m = /^\s*(?:deficienc(?:y|ies)|defects?)\s*[:\-\u2013\u2014]\s*(.*)$/i.exec(String(head == null ? '' : head).replace(/^'/, ''));
  return m ? m[1].replace(/\s+/g, ' ').trim().slice(0, DEF_CAT_LEN).trim() || null : '';
}
/** A list's caps: [choices, characters]. */
function listCap_(d) { return [d[3] || LIST_MAX, d[4] || LIST_LEN]; }
/** The cells of a column (rows from 1), blanks and repeats dropped, spaces tidied, at most max of len characters. */
function listCells_(v, c, max, len) {
  var seen = {}, L = [];
  for (var r = 1; r < v.length && L.length < max; r++) { var t = String(v[r][c]).replace(/\s+/g, ' ').trim().replace(/^'/, '').slice(0, len).trim(), lk = t.toLowerCase(); if (t && !seen[lk]) { seen[lk] = 1; L.push(t); } }
  return L;
}
/** The list (LIST_DEFS) a column name is, or ''. */
function listKeyOf_(head) {
  var h = listNorm_(head); if (!h) return '';
  for (var i = 0; i < LIST_DEFS.length; i++) { var d = LIST_DEFS[i]; if (listNorm_(d[1]) === h || d[2].some(function (x) { return listNorm_(x) === h; })) return d[0]; }
  return '';
}
/** The Lists tab: { lists: { list: [choices], defects: { category: [defects] } } (only the lists and categories with choices; blank cells
    and repeats dropped; at most 100 choices of 60 characters, or a list's own caps (LIST_DEFS, DEF_*)), bad: [column names that are no
    list's name] }. No tab: no lists. */
function lists_() {
  var sh = book_().getSheetByName('Lists'), out = {}, bad = [], seenCol = {}, defs = {}, nDef = 0;
  if (!sh || sh.getLastRow() < 1 || sh.getLastColumn() < 1) return { lists: out, bad: bad };
  var w = Math.min(sh.getLastColumn(), 50), v = sh.getRange(1, 1, Math.min(sh.getLastRow(), LIST_MAX * 4 + 1), w).getDisplayValues();
  for (var c = 0; c < w; c++) {
    var head = String(v[0][c]).replace(/\s+/g, ' ').trim(); if (!head) continue;
    var dc = defCatOf_(head);
    if (dc) { // a category of the deficiency checklist (the first column of a category counts; at most 20 categories with defects)
      var dk = 'd:' + listNorm_(dc); if (seenCol[dk] || nDef >= DEF_CATS) continue; seenCol[dk] = 1;
      var D = listCells_(v, c, DEF_MAX, DEF_LEN); if (D.length) { defs[dc] = D; nDef++; } continue;
    }
    var k = dc === null ? '' : listKeyOf_(head); if (!k) { if (bad.length < 20) bad.push(head.replace(/^'/, '').slice(0, 60)); continue; }
    if (seenCol[k]) continue; seenCol[k] = 1; // (the first column of a list counts)
    var d = LIST_DEFS.filter(function (x) { return x[0] === k; })[0], cap = listCap_(d), L = listCells_(v, c, cap[0], cap[1]);
    if (L.length) out[k] = L;
  }
  if (nDef) out.defects = defs;
  return { lists: out, bad: bad };
}
/** putLists (Admin key; the admin phone's "Copy these lists into the sheet"): { lists: { list: [choices], defects: { category: [defects] } } }
    written into the Lists tab, each list and each category of the deficiency checklist in its column (added with its name when missing),
    as text, only where that column has no choice yet: what is typed in the sheet is never overwritten. Makes the tab when there is none. */
function putLists_(body) {
  var want = body && body.lists && typeof body.lists === 'object' ? body.lists : null; if (!want) return json_({ ok: false, error: 'lists' });
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ss = book_(), sh = ss.getSheetByName('Lists');
    if (!sh) { sh = ss.insertSheet('Lists'); sh.getRange(1, 1, 1, TABS.Lists[0].length).setValues(TABS.Lists).setFontWeight('bold'); sh.setFrozenRows(1); sh.getRange('A:' + colA1_(TABS.Lists[0].length - 1)).setNumberFormat('@'); }
    var put = [], kept = [];
    /* one column: L (the phone's choices, at most max of len characters), the column whose name is is(name), else a new one called name */
    function one(id, L, max, len, is, name) {
      var seen = {}, vals = [];
      L.slice(0, 1000).forEach(function (x) { var t = String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, len).trim(), k = t.toLowerCase(); if (t && !seen[k] && vals.length < max) { seen[k] = 1; vals.push([cellSafe_(t, len)]); } });
      if (!vals.length) return;
      var w = Math.max(1, sh.getLastColumn()), head = sh.getRange(1, 1, 1, w).getValues()[0], c = -1;
      for (var i = 0; i < head.length; i++) if (is(head[i])) { c = i; break; }
      if (c < 0) { c = 0; while (c < head.length && String(head[c]).trim()) c++; sh.getRange(1, c + 1).setNumberFormat('@').setValue(cellSafe_(name, 60)).setFontWeight('bold'); }
      var n = sh.getLastRow(), has = n >= 2 && sh.getRange(2, c + 1, n - 1, 1).getDisplayValues().some(function (r) { return String(r[0]).trim(); });
      if (has) { kept.push(id); return; }
      var rg = sh.getRange(2, c + 1, vals.length, 1); rg.setNumberFormat('@'); rg.setValues(vals);
      put.push(id);
    }
    LIST_DEFS.forEach(function (d) {
      var L = Array.isArray(want[d[0]]) ? want[d[0]] : null, cap = listCap_(d); if (!L) return;
      one(d[0], L, cap[0], cap[1], function (h) { return listKeyOf_(h) === d[0]; }, d[1]);
    });
    var W = want.defects && typeof want.defects === 'object' && !Array.isArray(want.defects) ? want.defects : {};
    Object.keys(W).slice(0, DEF_CATS).forEach(function (cat) { // the deficiency checklist: a column per category
      var nm = String(cat).replace(/\s+/g, ' ').trim().slice(0, DEF_CAT_LEN).trim(), L = Array.isArray(W[cat]) ? W[cat] : null; if (!nm || !L) return;
      one('Deficiency: ' + nm, L, DEF_MAX, DEF_LEN, function (h) { var x = defCatOf_(h); return !!x && listNorm_(x) === listNorm_(nm); }, 'Deficiency: ' + nm);
    });
    console.log('Lists: ' + put.length + ' list(s) written from the admin phone, ' + kept.length + ' kept as typed'); // (counts only: no choice, no category)
    return json_({ ok: true, put: put, kept: kept });
  } finally { lock.releaseLock(); }
}
/* ==== end of v2.43.10 ==== */

/* ==== v2.43.13 (beta 7.85): links that work 30 minutes, an invite by role, admin phones, looks and rules kept here ====
   Every answer of a refusal has error, a code for the app or a plain sentence an older app can show, and code13 where the sentence stands in for one. All that a phone sends and a cell keeps goes through cellSafe_ or teamText_. The time is
   Date.now() everywhere (the tests move that clock). */
var LINK_MS = 30 * 60000, WRONG_NAMES = 20, JOIN_LOG_DAYS = 30, CHANGES_MAX = 200, CELL_MAX = 45000, RULE_MAX = 49500 /* (a cell holds 50,000 characters) */, PASS_ROW = 'Admin phones must be confirmed';
var KINDS = { vendor: 'Coordinator', vendors: 'Coordinator', admin: 'Admin', coord: 'Coordinator', fp: 'Field partner' }, KIND_MAX = { vendor: 1, vendors: 50, admin: 1, coord: 1, fp: 50 };
/** The rules an admin phone may change here (setRule): the fields of the company list's rules that only say how the work is done. Never the ones of Setup (list name, sheet, admin company, PIN, reopen secret, KMZ password, Drive key, area source). */
var RULE_ITEMS = ['form', 'logos', 'cefLogo', 'defects', 'maxSpan', 'angleDeg', 'autoGap', 'mloopLen', 'quality', 'inspTypes', 'poleTypes', 'vendorRecords', 'siteRequired', 'userTpl', 'boqLists', 'detailItems'];
var SAY_UPDATE = 'Update G-eSAA, then open the invite link again.', SAY_COWORKER = 'Your coordinator makes the invites now: ask them for one, or update G-eSAA (coordinators: Settings, Invite).', SAY_ADMIN = 'Update G-eSAA on this phone: an invite for this is made in Settings, Invite, by an admin who confirmed their email.';
function iso_(ms) { return new Date(ms === undefined ? Date.now() : ms).toISOString(); }
function no_(error, more) { var o = { ok: false, error: error, now: iso_() }; for (var k in more || {}) if (more[k] !== undefined && more[k] !== '') o[k] = more[k]; return json_(o); }
function strip_(v) { return String(v == null ? '' : v).replace(/^'/, '').trim(); }

/* ---- the guard: a script attached to one sheet never works on another ---- */
/** setup, makeCompanyKeys and fillTestData: stops when the script is attached to a sheet that is not the one of SHEET_ID (a copy pasted into a test sheet would change the real one). Attached to nothing, or SHEET_ID blank: goes on. */
function rightBook_() {
  var id = String(SHEET_ID || '').trim(), at = null; if (!id) return;
  try { at = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) { at = null; }
  if (at && String(at.getId()) !== id) throw new Error('Stopped, nothing was changed: this script is attached to the sheet "' + at.getName() + '", but its SHEET_ID is another sheet. For a test sheet use the TEST file (its SHEET_ID is blank). For the real sheet paste it in the script of the real sheet.');
}

/* ---- the tabs of this version, their columns found by the header ---- */
var COLS13 = { 'Admin phones': ['phone', 'email', 'pass', 'pub', 'name', 'confirmed', 'seen', 'active'], 'Plan styles': ['company', 'updated', 'by', 'style'], Rules: ['item', 'value', 'v', 'by', 'phone', 'at'], Changes: ['at', 'item', 'was', 'by', 'phone', 'v'] };
/** One of these tabs: { sh, col: { field: 0-based column }, w, rows: [{ r (sheet row), v: { field: text } }] }; make: made when missing. A header the admin renamed: its usual place. */
function tab13_(name, make) {
  var ss = book_(), sh = ss.getSheetByName(name), F = COLS13[name], H = TABS[name][0], out = { sh: sh, col: {}, w: H.length, rows: [] };
  if (!sh && make) { sh = out.sh = ss.insertSheet(name); sh.getRange(1, 1, 1, H.length).setValues(TABS[name]).setFontWeight('bold'); sh.setFrozenRows(1); }
  F.forEach(function (f, i) { out.col[f] = i; }); if (!sh || sh.getLastRow() < 1) return out;
  out.w = Math.max(H.length, sh.getLastColumn()); var v = sh.getRange(1, 1, sh.getLastRow(), out.w).getValues(), head = v[0].map(normHead_);
  F.forEach(function (f, i) { var k = head.indexOf(normHead_(H[i])); if (k >= 0) out.col[f] = k; });
  for (var r = 1; r < v.length; r++) { var o = {}; F.forEach(function (f) { o[f] = strip_(teamCell_(v[r][out.col[f]])); }); out.rows.push({ r: r + 1, v: o }); }
  return out;
}
/** These fields of one row (r: its sheet row, 0: a new one at the end), as text. */
function put13_(t, r, o) { if (!r) r = Math.max(2, t.sh.getLastRow() + 1); Object.keys(o).forEach(function (f) { t.sh.getRange(r, t.col[f] + 1).setNumberFormat('@').setValue(String(o[f] == null ? '' : o[f])); }); return r; }
/** A column of a tab by its header (0-based), or -1; make: added after the last header (never before column from). */
function colOf_(sh, header, from, make) {
  if (!sh || sh.getLastRow() < 1) return -1; var n = Math.max(from, sh.getLastColumn()), head = sh.getRange(1, 1, 1, n).getValues()[0], want = normHead_(header);
  for (var i = 0; i < head.length; i++) if (normHead_(head[i]) === want) return i;
  if (!make) return -1; var c = from; while (c < head.length && String(head[c]).trim()) c++; sh.getRange(1, c + 1).setValue(header).setFontWeight('bold'); return c;
}
function cellAt_(sh, r, c) { return c < 0 ? '' : strip_(sh.getRange(r, c + 1).getValue()); }

/* ---- a pass for each admin phone (the tab Admin phones) ---- */
/** A phone's pass (aem: the email, pass): { e, n (name), phone, r } of an Active phone whose email is on the Admin users tab at this moment; else { error: 'pass', why: 'gone' (no longer an admin) | 'out' (signed out, or not a pass) }. */
function passOf_(p) {
  var e = teamEmail_(p.aem), t = String(p.pass || ''), bad = { error: 'pass', why: 'out' }; if (!e || t.length < 24) return bad;
  var T = tab13_('Admin phones'), h = hash_('pass|' + t), hit = null; T.rows.forEach(function (x) { if (!hit && x.v.pass === h && x.v.email.toLowerCase() === e) hit = x; });
  if (!hit || !yes_(hit.v.active)) return bad;
  var u = adminRowOf_(e); if (!u) return { error: 'pass', why: 'gone' };
  if (!(Date.now() - (Date.parse(hit.v.seen) || 0) < 3600000)) put13_(T, hit.r, { seen: iso_() }); // (an hour at most between two writes)
  return { e: e, n: u.n || hit.v.name || e, phone: hit.v.phone, r: hit.r, u: u };
}
/** A new pass for a phone whose user's email is confirmed: { pass, phone }. body: device (what the phone is), pub (its approval key, optional). */
function passNew_(e, name, body) {
  var T = tab13_('Admin phones', true), pass = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), id = 'P' + companyKeyNew_().replace(/-/g, '').slice(0, 5), dev = teamText_(body.device, 40);
  put13_(T, 0, { phone: id + (dev ? ' \u00b7 ' + dev : ''), email: e, pass: hash_('pass|' + pass), pub: pub_(body.pub), name: cellSafe_(name, 80), confirmed: iso_(), seen: iso_(), active: 'Yes' });
  return { pass: pass, phone: id + (dev ? ' \u00b7 ' + dev : '') };
}
function pub_(v) { var t = String(v || ''); return /^[A-Za-z0-9_-]{80,100}$/.test(t) ? t : ''; }
/** adminPass: the 6 digits of adminCode, then a pass of this phone alone. (With the owner's company key, as an admin link gives it: the phone that has just made the list has no invite.) */
function adminPass_(body, s) {
  if (!readOk_(body, s)) return no_('key'); var e = String(body.email || '').trim().toLowerCase();
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { var bad = adminDigits_(e, body.code); if (bad) return json_(bad); var u = adminRowOf_(e); if (!u) return no_('expired'); var p = passNew_(e, u.n || body.name, body), K = companyKeys_(), own = seeAll_().filter(function (c) { return K[c]; })[0]; return json_({ ok: true, pass: p.pass, phone: p.phone, user: u, ckey: own ? K[own].key : '', company: own ? K[own].name : '', now: iso_() }); } finally { lock.releaseLock(); }
}
/** adminPub: this phone's approval key, sent once by a phone that got its pass before it had one. */
function adminPub_(body, ad) { var k = pub_(body.pub); if (!k) return no_('pub'); put13_(tab13_('Admin phones'), ad.r, { pub: k }); return json_({ ok: true }); }
/** adminPhones: every admin and their phones (never the pass): People. */
function adminPhones_(ad) {
  return json_({ ok: true, now: iso_(), must: yes_(settings_()[PASS_ROW]), admins: adminUsers_(), phones: tab13_('Admin phones').rows.filter(function (x) { return x.v.phone; }).map(function (x) { return { phone: x.v.phone, email: x.v.email.toLowerCase(), name: x.v.name, confirmed: x.v.confirmed, seen: x.v.seen, active: yes_(x.v.active), me: x.r === ad.r, qr: !!x.v.pub }; }) });
}
/** phoneOut: signs one admin phone out: its pass opens nothing from now on. */
function phoneOut_(body) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var T = tab13_('Admin phones'), w = String(body.phone || ''), x = T.rows.filter(function (y) { return y.v.phone === w; })[0]; if (!w || !x) return no_('phone'); put13_(T, x.r, { active: 'No' }); return json_({ ok: true, phone: w }); } finally { lock.releaseLock(); }
}
/** The approval keys of the confirmed, active admin phones whose email is on the Admin users tab: [{ i: the phone, k: its public key }]. */
function approvalKeys_() { var on = {}; adminUsers_().forEach(function (u) { on[u.e] = 1; }); return tab13_('Admin phones').rows.filter(function (x) { return x.v.pub && yes_(x.v.active) && on[x.v.email.toLowerCase()]; }).map(function (x) { return { i: x.v.phone.split(' ')[0], k: x.v.pub }; }).slice(0, 100); }
/** What an admin phone's pass opens (else the Admin key, as before); setList, addCompanies and setGsi are Setup's: never. */
var PASS_ACTIONS = /^(setPacks|setCredit|teamCoords|teamCoordSet|teamCoordReplace|teamCap|setPerms|publishTemplate|putLists)$/;
/** The owner's company key alone, once "Admin phones must be confirmed" is Yes. */
function mustConfirm_(p, s) { if (!yes_(s[PASS_ROW]) || isAdmin_(p, s)) return false; var own = keyOwner_(companyKeys_(), p.ckey); return !!own && (own.all || seeAll_().indexOf(own.company) >= 0); }

/* ---- the invites by role (the tab Invites: Kind, For email, Tools) ---- */
function invCols_(sh, make) { return { kind: colOf_(sh, 'Kind', 8, make), mail: colOf_(sh, 'For email', 8, make), tools: colOf_(sh, 'Tools', 8, make) }; }
/** The kind of the invite of row at (0-based under the header), its email and tools. '' = made by an older app. */
function invKind_(sh, at) { var c = invCols_(sh, false), k = cellAt_(sh, at + 2, c.kind).toLowerCase(); return { kind: KINDS[k] ? k : '', mail: teamEmail_(cellAt_(sh, at + 2, c.mail)), tools: cellAt_(sh, at + 2, c.tools).slice(0, 200) }; }
/** When a link ends: 30 minutes after Made, or earlier when Valid until says so; 0: over (no Made, one that is not a time, or one still to come). */
function linkEnd_(made, until) {
  var m = made instanceof Date ? made.getTime() : Date.parse(strip_(made)); if (!isFinite(m) || m > Date.now() + 120000) return 0; var end = m + LINK_MS, t = until instanceof Date ? until : strip_(until);
  if (t !== '') { var u = t instanceof Date ? t.getTime() : Date.parse(t + (/^\d{4}-\d{2}-\d{2}$/.test(t) ? 'T23:59:59' : '')); if (!isFinite(u)) return 0; end = Math.min(end, u); } return end;
}
/** An approved coordinator of the company of this company key, with a confirmed email: { own, e, n }, or null. */
function coordAsk_(body) {
  var own = keyOwner_(companyKeys_(), body.ckey), e = teamEmail_(body.email); if (!own || !e || !teamTokOk_(own, e, body.tok)) return null;
  var r = teamFind_(teamTab_('Team'), own.company, function (v) { return v.email.toLowerCase() === e; }); return r && coordOk_(r.v) ? { own: own, e: e, n: r.v.name || e } : null;
}
/** The company of the admins whose key an admin link gives: the one named (when it sees all sites), else the first of CompanyKeys that does. */
function ownerCo_(want) { var K = companyKeys_(), A = seeAll_(), is = function (c) { return !!K[c] && (K[c].all || A.indexOf(c) >= 0); }, w = normCo_(want); if (w && is(w)) return K[w]; for (var c in K) if (is(c)) return K[c]; return null; }
function isOwnerCo_(c, K) { return !!(K[c] && K[c].all) || seeAll_().indexOf(c) >= 0; }
/** The name of a company's coordinator (its main one first), or ''. */
function coordName_(company, K) { var T = teamOf_(teamTab_('Team'), company).filter(function (x) { return coordOk_(x.v); }), m = K && K[company] ? teamEmail_(K[company].coord) : ''; T.sort(function (a, b) { return (b.v.email.toLowerCase() === m) - (a.v.email.toLowerCase() === m); }); return T.length ? T[0].v.name || T[0].v.email : ''; }
/** invite2: { kind, company (vendor, admin), for (admin: the email) } with an admin phone's pass (vendor, vendors, admin) or a confirmed coordinator's key, email and tok (coord, fp). */
function invite2_(body, s, ad) {
  var kind = String(body.kind || ''), K = companyKeys_(); if (!KINDS[kind]) return no_('kind'); if (!Object.keys(K).length) return no_('run makeCompanyKeys');
  var who, co, mail = '', has = '';
  if (kind === 'coord' || kind === 'fp') { who = ad ? null : coordAsk_(body); if (!who) return no_('role'); co = who.own.name; }
  else {
    if (!ad) return no_('admin'); who = ad;
    if (kind === 'vendor') { var c = normCo_(body.company); if (!c || !K[c]) return no_('company'); if (isOwnerCo_(c, K)) return no_('owner'); co = K[c].name; has = coordName_(c, K); }
    if (kind === 'admin') { mail = teamEmail_(body.for); if (!mail || !adminRowOf_(mail)) return no_('not listed'); var o = ownerCo_(body.company); if (!o) return no_('run makeCompanyKeys'); co = o.name; }
  }
  var code = invCode_(), at = Date.now(), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = invTab_(), r = sh.getLastRow() + 1; sh.getRange(r, 1, 1, 8).setNumberFormat('@').setValues([[code, kind === 'vendors' ? '* (any vendor)' : cellSafe_(co, 100), iso_(at), iso_(at + LINK_MS), 'Yes', '0', String(KIND_MAX[kind]), cellSafe_(who.e, 120)]]);
    var C = invCols_(sh, true), put = function (c, v) { if (v) sh.getRange(r, c + 1).setNumberFormat('@').setValue(v); };
    put(inviteNameCol_(sh, true), cellSafe_(who.n, 80)); put(inviteRoleCol_(sh, true), KINDS[kind] + (kind === 'fp' ? ' (team of ' + who.e + ')' : '')); put(C.kind, kind); put(C.mail, mail);
  } finally { lock.releaseLock(); }
  return json_({ ok: true, code: code, kind: kind, company: kind === 'vendors' ? '' : co, for: mail, has: has, max: KIND_MAX[kind], until: iso_(at + LINK_MS).slice(0, 10), end: iso_(at + LINK_MS), now: iso_(), inv: 1 });
}
function invTab_() { var ss = book_(), sh = ss.getSheetByName('Invites'); if (!sh) { sh = ss.insertSheet('Invites'); sh.getRange(1, 1, 1, 8).setValues(TABS.Invites).setFontWeight('bold'); sh.setFrozenRows(1); } return sh; }
function invCode_() { var A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ', hex = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), code = ''; for (var i = 0; i < 14; i++) code += A.charAt(parseInt(hex.substr(i * 2, 2), 16) % A.length); return code; }
function invNorm_(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24); }

/* ---- joining: joinStart checks and emails 6 digits, joinDone checks again and gives the company key and the role together ---- */
/** An invite of this version for this person: { sh, at, row, I (kind, mail, tools), co (a CompanyKeys entry), c (its normalized name), by (who made it) }, or { no: the refusal }. late: the link was in time when they started. */
function joinCheck_(body, e, late) {
  var sh = book_().getSheetByName('Invites'), code = invNorm_(body.code), r = inviteRow_(sh, code, late), K = companyKeys_(), by = r.at >= 0 ? inviteByName_(sh, r.at) : ''; if (r.error) return { no: no_(r.error, { by: by, max: r.max }) };
  var I = invKind_(sh, r.at), maker = teamEmail_(r.row[7]), out = { sh: sh, at: r.at, row: r.row, uses: r.uses, I: I, by: by, maker: maker, code: code }; if (!I.kind) return { no: no_('invite') };
  if (I.kind === 'admin') { if (e !== I.mail) return { no: no_('email', { by: by }) }; if (!adminRowOf_(e)) return { no: no_('closed', { by: by }) }; }
  if (I.kind === 'vendors') {
    var want = normCo_(body.company), co = companies_(settings_()), known = !!want && co.names.some(function (n) { return normCo_(n) === want; }) && !!K[want] && !isOwnerCo_(want, K);
    if (!known) { var ck = 'ivw:' + code, cache = CacheService.getScriptCache(), n = Number(cache.get(ck) || 0) + 1; cache.put(ck, String(n), 7200); if (n >= WRONG_NAMES) { sh.getRange(r.at + 2, 5).setNumberFormat('@').setValue('No'); return { no: no_('closed', { by: by }) }; } return { no: no_('company', { by: by }) }; }
    var has = coordName_(want, K); if (has) return { no: no_('has coordinator', { coord: has, by: by }) }; out.c = want;
  } else out.c = normCo_(r.row[1]);
  out.co = K[out.c]; if (!out.co) return { no: no_('closed', { by: by }) };
  if (I.kind === 'coord' || I.kind === 'fp') { var m = teamFind_(teamTab_('Team'), out.c, function (v) { return v.email.toLowerCase() === maker; }); if (!m || !coordOk_(m.v)) return { no: no_('closed', { by: by }) }; }
  return out;
}
/** joinName: { code, company }: all vendors: whether the name typed can join with this link (before the details are asked): never a name back. */
function joinName_(body) { var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return no_('busy'); try { var J = joinCheck_(body, ''); return J.no ? J.no : J.I.kind === 'vendors' ? json_({ ok: true, now: iso_() }) : no_('invite'); } finally { lock.releaseLock(); } }
/** joinStart: { code, name, mobile, email, company (typed, for all vendors) }: nothing is given out here. */
function joinStart_(body, s) {
  var e = teamEmail_(body.email); if (!e) return no_('bad email'); var J, cache = CacheService.getScriptCache(), nk = 'tcn:' + hash_(e), n = Number(cache.get(nk) || 0), lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return no_('busy');
  try {
    J = joinCheck_(body, e); if (J.no) return J.no; if (n >= CODE_SENDS) return no_('wait'); var left = MailApp.getRemainingDailyQuota(), keep = parseInt(s['Emails kept for admin codes'], 10), max = parseInt(s['Team codes per company per day'], 10); if (!(keep >= 0)) keep = 20; if (!(max >= 0)) max = 30;
    if (left < 1 || (J.I.kind !== 'admin' && left <= keep)) return no_('mailday', { by: J.by });
    if (J.I.kind !== 'admin') { var P = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(Date.now()), Session.getScriptTimeZone(), 'yyyy-MM-dd'), pk = 'tcd.' + hash_(J.c), cur = String(P.getProperty(pk) || '').split('|'), used = cur[0] === day ? Number(cur[1]) || 0 : 0; if (used >= max) return no_('mailday', { by: J.by }); P.setProperty(pk, day + '|' + (used + 1)); }
  } finally { lock.releaseLock(); }
  var six = ('00000' + (parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1000000)).slice(-6);
  try { MailApp.sendEmail({ to: e, subject: 'G-eSAA code ' + six, name: s['List name'] || 'G-eSAA', body: 'Your G-eSAA code is ' + six + '\n\nType it in G-eSAA to finish joining. It works for 10 minutes.\n\nIf you did not ask for this code, ignore this email.' }); }
  catch (err) { console.log('joinStart mail: ' + (err && err.message || err)); return no_('mailday', { by: J.by }); }
  cache.put('jnc:' + hash_(J.code + '|' + e), JSON.stringify({ h: hash_(six + '|' + J.code + '|' + e), t: 0, x: Date.now() + CODE_S * 1000, c: J.c, n: teamText_(body.name, 80), m: teamText_(body.mobile, 40) }), CODE_S); cache.put(nk, String(n + 1), CODE_S);
  return json_({ ok: true, sent: true, kind: J.I.kind, mins: CODE_S / 60, now: iso_() });
}
/** joinDone: { code, email, digits, device, pub }: the company key, the role and (an admin) the phone's pass, once. */
function joinDone_(body, s) {
  var e = teamEmail_(body.email), code = invNorm_(body.code), six = String(body.digits || '').replace(/\D/g, ''); if (!e) return no_('bad email'); var J, c, out, tell = null, lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return no_('busy');
  try {
    var cache = CacheService.getScriptCache(), ck = 'jnc:' + hash_(code + '|' + e), raw = cache.get(ck); c = raw ? JSON.parse(raw) : null; if (!c || Date.now() > c.x) return no_('code expired');
    if (six.length !== 6 || hash_(six + '|' + code + '|' + e) !== c.h) { c.t = (c.t || 0) + 1; if (c.t >= CODE_TRIES) { cache.remove(ck); return no_('code', { left: 0 }); } cache.put(ck, JSON.stringify(c), Math.max(1, Math.round((c.x - Date.now()) / 1000))); return json_({ ok: false, error: 'code', left: CODE_TRIES - c.t }); }
    J = joinCheck_({ code: code, company: c.c }, e, true); if (J.no) return J.no; cache.remove(ck);
    J.sh.getRange(J.at + 2, 6).setNumberFormat('@').setValue(String(J.uses + 1)); inviteLog_(book_(), code, J.co.name, { name: c.n, mobile: c.m, email: e }, J.I.kind);
    out = { ok: true, kind: J.I.kind, key: J.co.key, you: J.co.name, tok: teamToken_(J.c, e, true), tools: J.I.tools, now: iso_() };
    if (J.I.kind === 'admin') { var u = adminRowOf_(e), p = passNew_(e, u.n || c.n, body); out.pass = p.pass; out.phone = p.phone; out.user = u; }
    else { teamOnSet_(J.c); out.me = roleGive_({ company: J.c, name: J.co.name, coord: J.co.coord }, e, c.n, J.I.kind === 'fp' ? 'fp' : 'coord', J.maker); if (J.I.kind === 'vendor' || J.I.kind === 'vendors') tell = J.maker; }
  } finally { lock.releaseLock(); }
  if (tell) try { MailApp.sendEmail({ to: tell, subject: 'G-eSAA: ' + (c.n || e) + ' joined ' + out.you, name: s['List name'] || 'G-eSAA', body: (c.n || 'Someone') + ' (' + e + ') joined ' + out.you + ' as its coordinator, with the invite you made.\n\nNot right? In G-eSAA: Settings, Invite, Just joined, Undo.' }); } catch (err) { console.log('join mail: ' + (err && err.message || err)); } // (they have joined all the same)
  return json_(out);
}
/** CompanyKeys: Team = Yes for a company (its coordinator works with it). */
function teamOnSet_(company) { var sh = book_().getSheetByName('CompanyKeys'), tc = teamCol_(true); if (!sh || sh.getLastRow() < 2) return; sh.getRange(2, 1, sh.getLastRow() - 1, tc + 1).getValues().forEach(function (r, i) { if (normCo_(r[0]) === company && !yes_(r[tc])) sh.getRange(i + 2, tc + 1).setNumberFormat('@').setValue('Yes'); }); }
/** A person's role in a company (under the lock): 'coord' (approved; they lead their own team now), 'fp' (in the team of coord, an email) or '' (taken away: out of the teams, their open links stopped). Returns me as teamInfo_ gives it. */
function roleGive_(owner, e, name, role, coord) {
  teamMigrateIn_(); var T = teamTab_('Team', true), now = iso_(), mine = teamFind_(T, owner.company, function (v) { return v.email.toLowerCase() === e; }), nm = name || (mine ? mine.v.name : ''), L = teamTab_('TeamLinks', true);
  var o = { name: nm, role: role === 'coord' ? 'Coordinator' : role === 'fp' ? 'Field Partner' : 'Removed', approved: role === 'coord' ? 'Yes' : '', updated: now }; if (!mine) { o.company = owner.name; o.email = e; o.regions = ''; } if (mine || role) teamPut_(T, mine ? mine.r : 0, o);
  teamOf_(L, owner.company).forEach(function (x) { var m = x.v.member.toLowerCase() === e, c = x.v.coord.toLowerCase() === e, st = statusOf_(x.v.status); if (!/^(in|asked)$/.test(st)) return; if (role === 'coord' ? m : role === '' ? m || c : false) teamPut_(L, x.r, { status: role === 'coord' ? 'left' : 'removed', updated: now }); });
  if (role === 'fp' && coord && coord !== e) { var l = linkFind_(teamTab_('TeamLinks', true), owner.company, coord, e); teamPut_(L, l ? l.r : 0, l ? { status: 'in', updated: now } : { company: owner.name, coord: coord, member: e, status: 'in', updated: now }); }
  if (role === 'coord') coordFirst_(owner, e);
  if (role === '') { stopLinksOf_(e, owner.company); if (teamEmail_(owner.coord) === e) { var next = teamOf_(teamTab_('Team'), owner.company).filter(function (x) { return coordOk_(x.v); })[0]; coordCellSet_(owner.company, next ? next.v.email.toLowerCase() : ''); } }
  return role ? { role: role === 'coord' ? 'Coordinator' : 'Field Partner', regions: mine ? mine.v.regions : '', name: nm, ask: '' } : null;
}
/** The Approved column of an older Team tab, when the lock is already held (teamMigrate_ takes it itself). */
function teamMigrateIn_() { var t = teamTab_('Team', true); if (t.col.approved >= 0) return; var c = Math.max(t.sh.getLastColumn(), 1); t.sh.getRange(1, c + 1).setValue(TABS.Team[0][6]).setFontWeight('bold'); PropertiesService.getScriptProperties().setProperty('team.approved', iso_()); t.rows.forEach(function (x) { if (roleOf_(x.v.role) === 'Coordinator') t.sh.getRange(x.r, c + 1).setNumberFormat('@').setValue('Yes'); }); }
/** The open links a person made for a company: stopped. */
function stopLinksOf_(e, company) {
  var sh = book_().getSheetByName('Invites'); if (!sh || sh.getLastRow() < 2) return 0; var n = 0;
  sh.getRange(2, 1, sh.getLastRow() - 1, 8).getDisplayValues().forEach(function (r, i) { var by = strip_(r[7]).split('\u00b7')[0].trim().toLowerCase(); if (by !== e || normCo_(String(r[1]).split('|')[0]) !== company || /^n/i.test(String(r[4]).trim())) return; sh.getRange(i + 2, 5).setNumberFormat('@').setValue('No'); n++; }); return n;
}

/* ---- Just joined, with Undo ---- */
/** The Invite log with its columns Kind and Undone: [{ r, at, code, co, n, m, e, kind, undone, id }], the newest last. */
function joinLog_() {
  var sh = book_().getSheetByName('Invite log'); if (!sh || sh.getLastRow() < 2) return []; var kc = colOf_(sh, 'Kind', 6, false), uc = colOf_(sh, 'Undone', 6, false), w = Math.max(6, sh.getLastColumn());
  return sh.getRange(2, 1, sh.getLastRow() - 1, w).getValues().map(function (r, i) { var o = { r: i + 2, at: strip_(teamCell_(r[0])), code: invNorm_(r[1]), co: strip_(r[2]), n: strip_(r[3]), m: strip_(r[4]), e: strip_(r[5]).toLowerCase(), kind: kc >= 0 ? strip_(r[kc]).toLowerCase() : '', undone: uc >= 0 ? strip_(r[uc]) : '' }; o.id = hash_(o.at + '|' + o.code + '|' + o.e).slice(0, 16); return o; });
}
/** The vendors' first people who joined in the last 30 days, the newest first (50 at most), for an admin. */
function justJoined_() {
  var sh = book_().getSheetByName('Invites'), by = {}; if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().forEach(function (r, i) { by[invNorm_(r[0])] = i; });
  return json_({ ok: true, now: iso_(), joined: joinLog_().filter(function (x) { return (x.kind === 'vendor' || x.kind === 'vendors') && Date.now() - (Date.parse(x.at) || 0) < JOIN_LOG_DAYS * 86400000; }).reverse().slice(0, 50).map(function (x) { return { id: x.id, at: x.at, name: x.n, email: x.e, company: x.co, kind: x.kind, by: x.code in by ? inviteByName_(sh, by[x.code]) : '', undone: x.undone }; }) });
}
/** The other people of a company (the Team tab and who joined with a link): their emails. */
function others_(company, e) { var S = {}; teamOf_(teamTab_('Team'), company).forEach(function (x) { if (!/^removed/i.test(x.v.role)) S[x.v.email.toLowerCase()] = x.v.name; }); joinLog_().forEach(function (x) { if (normCo_(x.co) === company && x.e && !x.undone && !(x.e in S)) S[x.e] = x.n; }); teamOf_(teamTab_('Team'), company).forEach(function (x) { if (/^removed/i.test(x.v.role)) delete S[x.v.email.toLowerCase()]; }); delete S[e]; delete S['']; return Object.keys(S).map(function (k) { return S[k] || k; }); }
/** undoJoin: { id }: how many others of that vendor must join again; with go: that person's role taken away, a new key for the vendor, their open links stopped. */
function undoJoin_(body, ad) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var x = joinLog_().filter(function (y) { return y.id === String(body.id || ''); })[0]; if (!x) return no_('join'); var c = normCo_(x.co), K = companyKeys_(), O = others_(c, x.e); if (x.undone) return json_({ ok: true, done: true, company: x.co });
    if (!K[c]) return no_('company'); if (body.go !== true) return json_({ ok: true, others: O.length, names: O.slice(0, 5), company: K[c].name, name: x.n || x.e });
    roleGive_({ company: c, name: K[c].name, coord: K[c].coord }, x.e, x.n, ''); var ks = book_().getSheetByName('CompanyKeys');
    ks.getRange(2, 1, ks.getLastRow() - 1, 1).getValues().forEach(function (r, i) { if (normCo_(r[0]) === c) ks.getRange(i + 2, 2).setNumberFormat('@').setValue(companyKeyNew_()); });
    var lg = book_().getSheetByName('Invite log'); lg.getRange(x.r, colOf_(lg, 'Undone', 6, true) + 1).setNumberFormat('@').setValue(cellSafe_(iso_() + ' ' + ad.n, 120));
    return json_({ ok: true, done: true, others: O.length, company: K[c].name });
  } finally { lock.releaseLock(); }
}
/** addVendor: { name }: its row in the companies tab, its key and Team = Yes. */
function addVendor_(body, s) {
  var name = teamText_(body.name, 100), c = normCo_(name), lock = LockService.getScriptLock(); if (!c) return no_('company'); lock.waitLock(20000);
  try {
    var K = companyKeys_(), co = companies_(s), sh = book_().getSheetByName(co.tab || 'Companies'); if (!Object.keys(K).length) return no_('run makeCompanyKeys'); if (isOwnerCo_(c, K)) return no_('owner'); if (!sh) return no_('no companies tab');
    var had = co.names.filter(function (n) { return normCo_(n) === c; })[0]; if (had) name = had; else { var r = sh.getLastRow() + 1; sh.getRange(r, co.nameCol + 1).setNumberFormat('@').setValue(cellSafe_(name, 100)); if (co.authCol >= 0) sh.getRange(r, co.authCol + 1).setValue('USER'); }
    if (!K[c]) { var ks = book_().getSheetByName('CompanyKeys'); ks.getRange(ks.getLastRow() + 1, 1, 1, 3).setNumberFormat('@').setValues([[cellSafe_(name, 100), companyKeyNew_(), 'No']]); } teamOnSet_(c);
    return json_({ ok: true, company: name, has: coordName_(c, K), was: !!had });
  } finally { lock.releaseLock(); }
}

/* ---- a coordinator's people (My team), an admin's (People) ---- */
/** Everyone of a company: the Team tab, and who joined with a link and has no role yet: [{ e, n, role: 'coord' | 'fp' | '', lead (their coordinator's email), at }]. */
function people_(company) {
  var P = {}, lead = {}; teamOf_(teamTab_('TeamLinks'), company).forEach(function (x) { if (statusOf_(x.v.status) === 'in') lead[x.v.member.toLowerCase()] = x.v.coord.toLowerCase(); });
  teamOf_(teamTab_('Team'), company).forEach(function (x) { var e = x.v.email.toLowerCase(), r = roleEff_(x.v); if (!e || P[e]) return; P[e] = { e: e, n: x.v.name, role: r === 'Coordinator' ? 'coord' : r === 'Field Partner' ? 'fp' : '', lead: lead[e] || '', at: x.v.updated, out: /^removed/i.test(x.v.role) }; });
  joinLog_().forEach(function (x) { if (normCo_(x.co) !== company || !x.e || x.undone) return; if (!P[x.e] || (P[x.e].out && Date.parse(x.at) > (Date.parse(P[x.e].at) || 0))) P[x.e] = { e: x.e, n: x.n, role: '', lead: '', at: x.at }; });
  return Object.keys(P).sort().map(function (k) { return P[k]; }).filter(function (x) { return !x.out; }).slice(0, 300);
}
/** teamPeople, teamSetRole { who, role: 'coord' | 'fp' | '' }: by a confirmed coordinator for their own company; by an admin phone for any. A coordinator is only taken away by an admin. */
function peopleDo_(body, owner, e, ad) {
  if (body.action === 'teamPeople') return { ok: true, now: iso_(), company: owner.name, people: people_(owner.company), main: teamEmail_(owner.coord) };
  var who = teamEmail_(body.who), role = String(body.role || ''), x = people_(owner.company).filter(function (y) { return y.e === who; })[0]; if (!/^(coord|fp|)$/.test(role)) return { ok: false, error: 'role' }; if (!who || !x) return { ok: false, error: 'link' }; if (!ad && who === e) return { ok: false, error: 'self' }; if (!ad && x.role === 'coord') return { ok: false, error: 'coord' };
  var lead = ad ? x.lead || teamEmail_(owner.coord) : e; roleGive_(owner, who, x.n, role, lead === who ? '' : lead); console.log('Team: ' + (ad ? 'the admin ' + ad.e : e) + ' set ' + who + ' to ' + (role || 'removed') + ' (' + owner.name + ')'); return { ok: true, people: people_(owner.company) };
}
function peopleAdmin_(body, ad) {
  var c = normCo_(body.company), K = companyKeys_(); if (!K[c]) return no_('company'); var owner = { company: c, name: K[c].name, coord: K[c].coord }, act = { action: body.action === 'personRole' ? 'teamSetRole' : 'teamPeople', who: body.who, role: body.role };
  if (act.action === 'teamPeople') return json_(peopleDo_(act, owner, '', ad)); var lock = LockService.getScriptLock(); lock.waitLock(20000); try { return json_(peopleDo_(act, owner, '', ad)); } finally { lock.releaseLock(); }
}

/* ---- a vendor's plan style (the tab Plan styles) ---- */
/** Who may set a vendor's logo and style: a confirmed coordinator (their own company), an admin phone or the Admin key (the company named). { co, by } or null. */
function lookOf_(body, s, ad) { var K = companyKeys_(); if (ad || (s['Admin key'] && body.key === s['Admin key'])) { var n = teamText_(body.company, 100), c = normCo_(n); return c ? { co: K[c] ? K[c].name : n, by: ad ? ad.n : 'Admin' } : null; } var q = coordAsk_(body); return q ? { co: q.own.name, by: q.n } : null; }
function setStyle_(body, s, ad) {
  var w = lookOf_(body, s, ad), t = String(body.style || ''); if (!w) return no_('coord'); if (t && (t.length > CELL_MAX || !/^\{[\s\S]*\}$/.test(t))) return no_('style'); if (t) try { JSON.parse(t); } catch (err) { return no_('style'); }
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var T = tab13_('Plan styles', true), x = T.rows.filter(function (y) { return normCo_(y.v.company) === normCo_(w.co); })[0], at = iso_(); put13_(T, x ? x.r : 0, { company: cellSafe_(w.co, 100), updated: at, by: cellSafe_(w.by, 80), style: t }); return json_({ ok: true, company: w.co, at: at }); } finally { lock.releaseLock(); }
}
function styleFor_(company) { var c = normCo_(company); if (!c) return null; var x = tab13_('Plan styles').rows.filter(function (y) { return normCo_(y.v.company) === c; })[0]; return x ? { at: x.v.updated, by: x.v.by, j: x.v.style } : null; }

/* ---- the rules and looks kept here (the tabs Rules and Changes) ---- */
/** setRule: { item, value (null: back to the company list's), was (the version the admin had) }. changed: someone else changed it since. */
function setRule_(body, ad) {
  var it = String(body.item || ''), val = body.value === null || body.value === undefined ? '' : JSON.stringify(body.value); if (RULE_ITEMS.indexOf(it) < 0) return no_('item'); if (val.length > RULE_MAX) return no_('too long');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var T = tab13_('Rules', true), x = T.rows.filter(function (y) { return y.v.item === it; })[0], v = x ? Number(x.v.v) || 0 : 0; if ((Number(body.was) || 0) !== v) return json_({ ok: false, error: 'changed', by: x ? x.v.by : '', at: x ? x.v.at : '', v: v, value: ruleVal_(x) });
    return json_(ruleWrite_(T, x, it, val, v, ad));
  } finally { lock.releaseLock(); }
}
function ruleVal_(x) { if (!x || !x.v.value) return null; try { return JSON.parse(x.v.value); } catch (err) { return null; } }
function ruleWrite_(T, x, it, val, v, ad) {
  var C = tab13_('Changes', true), at = iso_(); put13_(C, 0, { at: at, item: it, was: x ? x.v.value : '', by: cellSafe_(ad.n, 80), phone: ad.phone, v: String(v + 1) });
  var n = C.sh.getLastRow() - 1; if (n > CHANGES_MAX) { var keep = C.sh.getRange(2 + n - CHANGES_MAX, 1, CHANGES_MAX, C.w).getValues(); C.sh.getRange(2, 1, CHANGES_MAX, C.w).setNumberFormat('@').setValues(keep); C.sh.getRange(2 + CHANGES_MAX, 1, n - CHANGES_MAX, C.w).clearContent(); }
  put13_(T, x ? x.r : 0, { item: it, value: cellSafe_(val, RULE_MAX + 1), v: String(v + 1), by: cellSafe_(ad.n, 80), phone: ad.phone, at: at }); return { ok: true, item: it, v: v + 1, at: at, by: ad.n };
}
/** undoRule: { item, was }: the value it had before its last change. */
function undoRule_(body, ad) {
  var it = String(body.item || ''), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var T = tab13_('Rules'), x = T.rows.filter(function (y) { return y.v.item === it; })[0], v = x ? Number(x.v.v) || 0 : 0; if (!x) return no_('item'); if ((Number(body.was) || 0) !== v) return json_({ ok: false, error: 'changed', by: x.v.by, at: x.v.at, v: v, value: ruleVal_(x) });
    var c = tab13_('Changes').rows.filter(function (y) { return y.v.item === it && Number(y.v.v) === v; })[0]; if (!c) return no_('no undo'); var o = ruleWrite_(T, x, it, c.v.was, v, ad); o.value = ruleVal_({ v: { value: c.v.was } }); return json_(o); } finally { lock.releaseLock(); }
}
/** What the phones get: { item: value }; admin: with who, when and the version of each. */
function rules_(admin) {
  var out = { v: {}, who: {} }; tab13_('Rules').rows.forEach(function (x) { if (RULE_ITEMS.indexOf(x.v.item) < 0) return; var y = ruleVal_(x); if (y !== null) out.v[x.v.item] = y; out.who[x.v.item] = { v: Number(x.v.v) || 0, by: x.v.by, at: x.v.at }; }); if (!admin) delete out.who; return out;
}
/** The read of an app of this version (s13=1): the approval keys, the rules, the company's style, each only when it changed; an admin phone: who it is. */
function read13_(out, p, s, ad, company) {
  out.now = iso_(); out.apk = approvalKeys_(); var R = rules_(!!ad), h = hash_(JSON.stringify(R)).slice(0, 16); if (String(p.rh || '') === h) out.rulesSame = h; else { out.rules = R.v; if (R.who) out.rulesWho = R.who; out.rulesH = h; }
  var st = styleFor_(company); out.styleAt = st ? st.at : ''; if (st && String(p.styleat || '') !== st.at) out.style = st; if (setupKeyIs_()) out.ke13 = true; if (ad) out.admin = { e: ad.e, n: ad.n, phone: ad.phone, u: ad.u }; if (mustConfirm_({ ckey: p.ckey }, s)) out.mustConfirm = true;
}
/** setupKey: the list's admin key, locked with the Setup PIN, for a confirmed admin phone where Setup is opened. */
function setupKeyIs_() { var P = PropertiesService.getScriptProperties(); return !!P.getProperty('list.ke') && Number(P.getProperty('list.kerev') || -1) === Number(P.getProperty('list.rev') || 0); }
function setupKey_() { var P = PropertiesService.getScriptProperties(), t = P.getProperty('list.ke'), rev = Number(P.getProperty('list.rev') || 0); if (!setupKeyIs_()) return no_('none'); return json_({ ok: true, ke: JSON.parse(t), rev: rev }); }
/** The actions of an admin phone alone (its pass). */
var ADMIN13 = /^(justJoined|undoJoin|addVendor|adminPhones|phoneOut|adminPub|setRule|undoRule|setupKey|people|personRole|credits)$/;
function admin13_(body, s, ad) {
  var a = body.action; if (a === 'justJoined') return justJoined_(); if (a === 'undoJoin') return undoJoin_(body, ad); if (a === 'addVendor') return addVendor_(body, s); if (a === 'adminPhones') return adminPhones_(ad); if (a === 'phoneOut') return phoneOut_(body); if (a === 'adminPub') return adminPub_(body, ad);
  if (a === 'setRule') return setRule_(body, ad); if (a === 'undoRule') return undoRule_(body, ad); if (a === 'setupKey') return setupKey_(); if (a === 'credits') return creditList_(s); return peopleAdmin_(body, ad);
}
/* ==== end of v2.43.13 ==== */

/* ==== the TEST file only ==== */
/** Run once in an EMPTY test sheet, after setup: a made-up owner, three made-up vendors, six made-up sites and the company keys. It stops, and changes nothing, when SHEET_ID is not blank or the sheet already has another company. */
function fillTestData() {
  rightBook_(); if (String(SHEET_ID || '').trim()) throw new Error('Stopped, nothing was changed: SHEET_ID is not blank. fillTestData is for a test sheet only.');
  var OWN = 'DEMO OWNER', V = ['DEMO VENDOR A', 'DEMO VENDOR B', 'DEMO VENDOR C'], ours = [OWN].concat(V).map(normCo_), ss = book_(); if (!ss.getSheetByName('Settings')) setup();
  var s = settings_(), co = companies_(s), other = co.names.concat(rows_('CompanyKeys', 1).map(function (r) { return String(r[0]).trim(); })).filter(function (n) { return n && ours.indexOf(normCo_(n)) < 0; });
  if (other.length) throw new Error('Stopped, nothing was changed: this sheet already has a company (' + other[0] + '). fillTestData is for an empty test sheet only.');
  var c = ss.getSheetByName(co.tab || 'Companies'); if (co.names.length) throw new Error('Stopped, nothing was changed: the test data is already here.');
  c.getRange(1, 1, 5, 2).setNumberFormat('@').setValues([['Company', 'Authorization'], [OWN, 'ADMIN']].concat(V.map(function (n) { return [n, 'USER']; })));
  var t = ss.getSheetByName('Tasks') || ss.insertSheet('Tasks'); if (t.getLastRow() < 1) t.getRange(1, 1, 1, TABS.Tasks[0].length).setValues(TABS.Tasks).setFontWeight('bold');
  var S = [['TEST SITE 1', V[0]], ['TEST SITE 2', V[0]], ['TEST SITE 3', V[1]], ['TEST SITE 4', V[1]], ['TEST SITE 5', V[2]], ['TEST SITE 6', '']];
  t.getRange(t.getLastRow() + 1, 1, S.length, 9).setNumberFormat('@').setValues(S.map(function (x, i) { return ['T-TEST' + (i + 1), x[0], 'Survey', 'Test cluster', x[1], 'Test representative', x[1], 'Active', 'Made up, for testing']; }));
  makeCompanyKeys(); V.concat([OWN]).forEach(function (n) { teamOnSet_(normCo_(n)); });
  console.log('Done: ' + OWN + ' (the admins), ' + V.join(', ') + ', six made-up sites and their company keys. Next: type your own email in the tab Admin users, then Deploy, New deployment, Web app.');
}
