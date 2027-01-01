"""v2.43.0 beta 3 (synthetic data only; from t2432c, beta 2.2): the fixes now go as a fix list over the map: projects through the company mailbox, end to end, on four phones of DEMO CONTRACTOR:
Juan and Ana (coordinators), Pedro and Maria (field partners). The app talks to the REAL v2.43 sheet script and the REAL mailbox
Code.gs on their in-memory stand-ins (e2e/servers.js); direct uploads go to the local upload server, which answers as Google's
resumable upload does (308 and Range per 4 MB piece) and can drop a connection mid-piece or refuse the direct send.
Beta 7.57 (the owner, 14 Dec 2026: "two users' edits are never merged"): a task or an update is always the whole project. Sync brings in
by itself only fixes, Accept and notes; a project waits in the team mailbox until it is opened from Projects, where what it holds is
shown first: Open, or (already on the phone) Replace / Keep both / Cancel. Here each update is opened with Replace: the copy becomes
the one sent, identical to the sender's. Before 7.57 the updates were "only the changes", merged (by Sync since beta 3.4)."""
import asyncio, sys, os, json, shutil, subprocess, urllib.request, urllib.parse, time, re
import os as _os; S = _os.environ.get('GESAA_WS') or _os.path.abspath(__file__).split('/tests/regression/')[0] + '/tests/regression'; APP = _os.environ.get('GESAA_APP') or _os.path.dirname(_os.path.dirname(S)) + '/app'; PRIV = _os.environ.get('GESAA_PRIVATE') or '/nonexistent-private'  # (tests/run_all.py sets these)
sys.path.insert(0, S + '/v17')
import common
from playwright.async_api import async_playwright
BASE = 'http://localhost:8765'; E2E = 'http://127.0.0.1:8781'; OUT = S + '/v243/out_c3'
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
SHEET_ID = 'TEST'; MBX_URL = 'https://script.google.com/macros/s/AKfycbE2EMailboxDemoContractor01/exec'
CKEY = 'DMCA7KQ4MX2P'; JUAN = 'juan@demo-contractor.example'; PEDRO = 'pedro@demo-contractor.example'
MARIA = 'maria@demo-contractor.example'; ANA = 'ana@demo-contractor.example'; PROJ = 'DEMO SITE MINTAL'
W = lambda pg, ms: pg.wait_for_timeout(ms)
checks = []
def check(name, ok, info=''):
    checks.append((name, bool(ok))); print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else f'  ← {str(info)[:500]}'), flush=True)
def e2e(path, body=None):
    req = urllib.request.Request(E2E + path, data=(json.dumps(body).encode() if body is not None else None), method='POST' if body is not None else 'GET')
    return json.loads(urllib.request.urlopen(req, timeout=30).read().decode())
TEAM_ACTIONS = {'teamCode', 'teamVerify', 'team', 'teamRole', 'teamJoin', 'teamAnswer', 'teamRemove', 'teamLeave', 'mailboxSet', 'mailboxKey', 'teamApprove', 'teamCoords', 'teamCoordSet'}  # (beta 3.3: approvals)
def sheet_read(url, mock):  # beta 3.2 (QA-17): the REAL sheet script's answer to this read says whether Team is on; merged into the mock
    q = url.split('?', 1)[1] if '?' in url else ''
    try: r = json.loads(urllib.request.urlopen(E2E + '/sheet?' + q, timeout=20).read().decode())
    except Exception: r = {}
    if isinstance(r.get('teamOn'), bool): mock['teamOn'] = r['teamOn']
    return mock
async def google(route):
    rq = route.request; url = rq.url
    if '/macros/s/' + SHEET_ID + '/' in url:
        if rq.method == 'POST':
            body = json.loads(rq.post_data or '{}')
            if body.get('action') in TEAM_ACTIONS:
                r = urllib.request.urlopen(urllib.request.Request(E2E + '/sheet', data=rq.post_data.encode(), method='POST'), timeout=20).read()
                return await route.fulfill(status=200, content_type='application/json', body=r, headers={'Access-Control-Allow-Origin': '*'})
            return await route.fulfill(status=200, content_type='application/json', body='{"ok":true}', headers={'Access-Control-Allow-Origin': '*'})
        return await route.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps(sheet_read(url, {'ok': True, 'name': 'Test sheet', 'companies': common.SHEET_MOCK['companies'], 'admins': common.SHEET_MOCK['admins'], 'tasks': [], 'packs': [], 'scope': 'all', 'strict': False})))
    if url.startswith(MBX_URL):
        r = urllib.request.urlopen(urllib.request.Request(E2E + '/mbx', data=(rq.post_data or '{}').encode(), method='POST'), timeout=60).read()
        return await route.fulfill(status=200, content_type='application/json', body=r, headers={'Access-Control-Allow-Origin': '*'})
    return await route.fulfill(status=404, body='{}')
async def new_ctx(p, udir, w=412):
    ctx = await p.chromium.launch_persistent_context(udir, executable_path=common.CHROME, viewport={'width': w, 'height': 900}, service_workers='block')
    await ctx.route('https://script.google.com/**', google)
    for u in ('https://tile.openstreetmap.org/**', 'https://*.tile.openstreetmap.org/**', 'https://basemaps.cartocdn.com/**', '**/World_Street_Map/**', 'https://server.arcgisonline.com/**', 'https://overpass-api.de/**', 'https://build.protomaps.com/**'): await ctx.route(u, lambda r: r.abort())
    for js in (common.NO_DRAFT_JS, common.NO_SAVECHECK_JS, common.NO_SAMPLE_JS, common.ADM_OPEN_JS): await ctx.add_init_script(js)
    await ctx.add_init_script("window.GESAA_CHANNEL='beta'")
    pg = ctx.pages[0]; errs = []; pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    return ctx, pg, errs
async def close_sheets(pg):
    for _ in range(8):
        # (changed on purpose in beta 7.83, the owner's gap N11: Back on New project with something typed asks "Leave without making the project?"; this helper leaves)
        if await pg.locator('#askBox:not([hidden]):has-text("Leave without making the project?")').count(): await pg.locator('#askBox button:text-is("Leave")').click(); await W(pg, 250); continue
        if await pg.locator('#askBox:not([hidden])').count(): await pg.locator('#askBox button').first.click(); await W(pg, 250); continue
        if await pg.locator('section.sheet:not([hidden])').count() == 0: break
        await pg.go_back(); await W(pg, 250)
async def setup(pg, name, email):
    await pg.goto(BASE + '/index.html'); await W(pg, 1500)
    await pg.click('#pfCreateBox summary'); await pg.fill('#pfName', name); await pg.fill('#pfMobile', '09171234567'); await pg.fill('#pfEmail', email)  # (B1, join first: a new phone opens on step 1; the organisation's box opened first shows the details)
    await pg.click('#pfCreate'); await W(pg, 400); await pg.fill('#admPin', '1234'); await pg.fill('#admPin2', '1234'); await pg.click('#admUnlock'); await W(pg, 600)
    await pg.fill('#admName', 'Globe OSP'); await common.sheet_companies(pg, ['GLOBE', 'DEMO CONTRACTOR'], admins=['GLOBE'])
    await pg.click('#admSave'); await pg.wait_for_selector('#askBox:not([hidden]), #qrShow:not([hidden])', timeout=30000); await W(pg, 500)
    if await pg.locator('#qrShow:not([hidden])').count(): await pg.click('#qrClose'); await W(pg, 300)
    for _ in range(3):
        if not await pg.locator('#askBox:not([hidden])').count(): break
        b = pg.locator('#askBox button:has-text("OK")'); await (b.first if await b.count() else pg.locator('#askBox button').first).click(); await W(pg, 500)
    await pg.select_option('#pfCompany', 'GLOBE'); await pg.click('#pfSave'); await W(pg, 900); await close_sheets(pg)
    await pg.evaluate("(k) => __polecam.team.patchS({ companyKey: k, keyCompany: 'DEMO CONTRACTOR' })", CKEY)
    await pg.evaluate("() => __polecam.team.sync()"); await W(pg, 300)  # beta 3.2 (QA-17): the sheet says Team is on for DEMO CONTRACTOR
async def answer(pg, label, ms=15000):
    await pg.wait_for_selector('#askBox:not([hidden])', timeout=ms); await W(pg, 200)
    await pg.locator('#askBox button', has_text=label).first.click(); await W(pg, 400)
async def ask_text(pg, ms=15000):
    await pg.wait_for_selector('#askBox:not([hidden])', timeout=ms); await W(pg, 150)
    return (await pg.text_content('#askTitle') or '') + ' | ' + (await pg.text_content('#askText') or '')
async def idle(pg, ms=30000):
    t = time.time(); await W(pg, 120)
    while time.time() - t < ms / 1000:
        if not await pg.locator('#busy:not([hidden])').count(): return
        await W(pg, 150)
async def open_team(pg):
    await close_sheets(pg); await pg.click('#settingsBtn'); await W(pg, 500)
    await pg.click('#goTeam'); await W(pg, 800); await idle(pg)
async def open_mbx(pg):  # beta 3.4: the company mailbox has its own page (Settings → Field work → Team Mailbox); Team keeps a line pointing there
    await close_sheets(pg); await pg.click('#settingsBtn'); await W(pg, 500)
    await pg.click('#goMbx'); await W(pg, 800); await idle(pg)
async def confirm_email(pg, email):
    await pg.click('#tmSend'); await idle(pg); await W(pg, 300)
    code = e2e('/mail?to=' + email)['code']
    await pg.fill('#tmCode', code); await pg.click('#tmVerify'); await idle(pg); await W(pg, 400)
async def role(pg, r):
    await pg.click(f'#tmRole .chip[data-v="{r}"]'); await idle(pg); await W(pg, 300)
    if r == 'Coordinator':  # beta 3.3 (QA-08): a coordinator is approved first: the admin types Yes in the Team tab; the phone reads its team again
        em = await pg.evaluate("() => (__polecam.S.user || {}).email || ''")
        e2e('/teamyes?email=' + urllib.parse.quote(em)); await pg.click('#tmRefresh'); await idle(pg); await W(pg, 300)
async def txt(pg, sel): return (await pg.text_content(sel) or '').strip()
async def mbx(pg, fn, *a): return await pg.evaluate(f"(a) => __polecam.team.mbx.{fn}(...a)", list(a))
async def projects(pg, check_mail=True):
    await close_sheets(pg); await pg.click('#projectBtn'); await W(pg, 400)
    if check_mail: await pg.click('#mbxCheckIn'); await idle(pg); await W(pg, 300)
async def inbox(pg): return await pg.eval_on_selector_all('#mbxIn .tmrow', "(d) => d.map((x) => x.textContent)")
async def open_in(pg, i=0): await pg.locator('#mbxIn [data-mbxopen]').nth(i).click(); await W(pg, 300)
async def toast(pg): return await txt(pg, '#toast')
async def open_proj(pg, name):
    if await pg.evaluate("__polecam.S.project") != name: await common.pick_project(pg, name)
async def send_sheet(pg): await pg.click('#curTeam [data-ct="send"]'); await W(pg, 500)
PROG_JS = """() => ({ prog: !document.getElementById('mbxProg').hidden, pct: document.getElementById('mbxPct').textContent, line: document.getElementById('mbxLine').textContent,
  sub: document.getElementById('mbxSub').textContent, steps: document.getElementById('mbxSteps').textContent, done: !!document.getElementById('mbxDone'), back: !!document.getElementById('mbxBack'), err: !document.getElementById('mbxSendErr').hidden })"""
async def send_go(pg, ms=60000):
    """Send in the Send screen (beta 2.1): its progress shows there; wait for Done (or Back), note what it showed, tap Done."""
    t = time.time(); seen = []; await pg.click('#mbxGo'); st = {}
    while time.time() - t < ms / 1000:
        st = await pg.evaluate(PROG_JS); seen.append((st['pct'], st['line'], st['sub']))
        if st['done'] or st['back'] or (st['err'] and not st['prog']): break
        if not st['prog'] and time.time() - t > 3: break
        await W(pg, 80)
    st['seen'] = seen
    if st.get('done'): await pg.click('#mbxDone'); await W(pg, 400)
    return st
DL_ASKED = []  # beta 7.57: what each download asked (title | text), in order
async def dl(pg, i=0, ms=60000, card=False, choose='Replace'):
    """Download and open (beta 2.1; beta 7.57: nothing is merged): from the inbox, or from the project's card; its progress shows in
    place. Since beta 7.57 (the owner, 14 Dec 2026: "two users' edits are never merged") what the file holds is shown first: a project
    not on this phone gets Open; one that is gets Replace / Keep both / Cancel (choose: the button; 'Replace' is the old merge's
    nearest: the copy here becomes the one sent). What was asked is kept in DL_ASKED. The job at the end."""
    if card: await pg.locator('#curTeam [data-ct="dl"]').nth(i).click()
    else: await pg.locator('#mbxIn [data-mbxopen]').nth(i).click()
    t = time.time(); stages = set(); j = None
    while time.time() - t < ms / 1000:
        j = await pg.evaluate("() => __polecam.team.mbx.job()")
        if j: stages.add(j['stage'])
        if not j or j['stage'] in ('done', 'fail'): break
        if j['stage'] == 'check' and await pg.locator('#askBox:not([hidden])').count():
            a = await ask_text(pg); DL_ASKED.append(a)
            await answer(pg, choose if 'is already on this computer' in a else 'Open'); continue
        await W(pg, 60)
    await idle(pg, 20000); await W(pg, 300)
    return j, stages
async def sync_now(pg, ms=150000):
    """beta 7.8: Sync (top bar). Since beta 7.57 (no merge) it brings in by itself only what came for a project on this phone that is
    not a project: a fix list, Accept, a note. A task or an update (a whole project) waits in the team mailbox, and Sync says so
    ("N project(s) from your team waiting in Projects: open it and choose Replace or Keep both"); a field partner's Sync sends nothing
    and says which work is not sent yet. (Beta 3.4 to 7.56: Sync merged an update by itself and sent a field partner's changes.)
    Waits until Sync is done (a note that came with it is shown: OK); returns (its toast, the notes shown)."""
    await close_sheets(pg); await pg.click('#syncBtn'); await W(pg, 200); notes = []; t = time.time()
    while time.time() - t < ms / 1000:
        if await pg.locator('#askBox:not([hidden])').count(): notes.append(await ask_text(pg)); await answer(pg, 'OK'); continue
        if not await pg.evaluate("document.getElementById('syncBtn').classList.contains('spin')"): break
        await W(pg, 150)
    await W(pg, 300)
    return await toast(pg), notes
ACC_JS = "() => { const b = document.querySelector('#curTeam [data-ct=\"accept\"]'); return b ? b.disabled : null; }"
FIX_ICON_JS = "() => { const b = document.querySelector('#curTools .tmtool[data-tool=\"fix\"]'); return b ? [(b.querySelector('.bdg') || {}).textContent || '', !!b.querySelector('.okd'), b.classList.contains('zero')] : null; }"  # beta 7.8: the project's Fixes icon (the wrench): its count, ✓, nothing asked yet
DOT_JS = "() => !document.getElementById('mbxDot').hidden"
FXJ = "(a) => __polecam.team.mbx.fx[a[0]](...a.slice(1))"
async def fxh(pg, fn, *a): return await pg.evaluate(FXJ, [fn, *a])
async def fxclick(pg, k): await pg.click(f'#fxBody [data-fx="{k}"]'); await W(pg, 250)
async def fxitem(pg, pid, why, note):
    """beta 7.8: the coordinator's fix list as it is since the 12 Nov 2026 upload (beta 3.4): a tap on the pole ticks it, a tap on what is
    wrong adds the fix at once (with Undo); its note: tap the fix on the list, type the note, Save."""
    await fxh(pg, 'tap', pid); await W(pg, 300); await pg.click(f'#fxBody .fx-tile[data-fx="add"][data-w="{why}"]'); await W(pg, 300)
    if note:
        await pg.locator('#fxBody .fx-lbtn', has_text=f'Pole {pid}').first.click(); await W(pg, 300)
        await pg.fill('#fxItemNote', note); await fxclick(pg, 'save')
def drive_names(prefix=''): return [f for f in e2e('/drive') if f.startswith(prefix)]

KML = """<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>AS-PLAN</name>
<Placemark><name>Route</name><LineString><coordinates>125.6,7.07,0 125.602,7.072,0 125.604,7.074,0</coordinates></LineString></Placemark>
<Placemark><name>P1</name><Point><coordinates>125.6,7.07,0</coordinates></Point></Placemark>
<Placemark><name>P2</name><Point><coordinates>125.604,7.074,0</coordinates></Point></Placemark></Document></kml>"""
KML2 = KML.replace('<name>AS-PLAN</name>', '<name>AS-PLAN REV 2</name>').replace('</Document>', '<Placemark><name>Spur</name><LineString><coordinates>125.602,7.072,0 125.603,7.0705,0</coordinates></LineString></Placemark></Document>')

async def main():
    open(OUT + '/asplan.kml', 'w').write(KML); open(OUT + '/asplan2.kml', 'w').write(KML2)
    srv = subprocess.Popen(['node', S + '/v243/e2e/servers.js'], stdout=subprocess.PIPE, stderr=subprocess.STDOUT); time.sleep(1.5)
    try:
        async with async_playwright() as p:
            ca, A, ea = await new_ctx(p, OUT + '/ud_juan'); await setup(A, 'Juan Dela Cruz', JUAN)
            cb, B, eb = await new_ctx(p, OUT + '/ud_pedro'); await setup(B, 'Pedro Santos', PEDRO)
            cm, M, em = await new_ctx(p, OUT + '/ud_maria'); await setup(M, 'Maria Garcia', MARIA)
            cn, N, en = await new_ctx(p, OUT + '/ud_ana'); await setup(N, 'Ana Reyes', ANA)
            # ---------- the team, as in beta 1
            await open_team(A); await confirm_email(A, JUAN); await role(A, 'Coordinator')
            await open_mbx(A); await A.click('#tmMbxSetup'); await W(A, 500); await A.fill('#mbxUrl', MBX_URL); await A.click('#mbxSave'); await idle(A, 40000); await W(A, 400)
            await open_team(N); await confirm_email(N, ANA); await role(N, 'Coordinator')
            for pg, em_ in ((B, PEDRO), (M, MARIA)):
                await open_team(pg); await confirm_email(pg, em_); await role(pg, 'Field Partner')
                await pg.locator('#tmCoList .tmrow', has_text='Juan Dela Cruz').locator('[data-join]').click(); await idle(pg)
            await open_team(A)
            for _ in range(2): await A.locator('#tmMemList [data-accept]').first.click(); await idle(A); await W(A, 300)
            for pg in (B, M, N): await pg.click('#tmRefresh') if await pg.is_visible('#tmRefresh') else None; await idle(pg)
            st = [await pg.evaluate("() => __polecam.team.state()") for pg in (A, B, M, N)]
            check('S1 four phones: Juan has the mailbox and two field partners; Pedro, Maria and Ana have the mailbox', all(x['mbx'] and x['mbx']['url'] == MBX_URL for x in st) and len([m for m in st[0]['snap']['members'] if m['status'] == 'in']) == 2, [bool(x['mbx']) for x in st])
            # ---------- 0. a field partner in a team does not start surveys
            await close_sheets(B); await B.click('#projectBtn'); await W(B, 300); await B.click('#newProjBtn'); await W(B, 300)
            so = await B.evaluate("() => { const o = document.querySelector('#npCat option[value=survey]'); return [o.disabled, o.textContent]; }")
            check('N1 Pedro (field partner in Juan\'s team): Survey is off, from your coordinator; the screen says so', so == [True, 'Survey (from your coordinator)'] and await B.is_visible('#npFpInfo') and await B.evaluate("() => !document.querySelector('#npCat option[value=Cleanup]').disabled"), so)
            await B.evaluate("() => { const o = document.querySelector('#npCat option[value=survey]'); o.disabled = false; document.getElementById('npCat').value = 'survey'; }"); await B.fill('#npName', 'PEDRO OWN'); await B.click('#npCreate'); await W(B, 400)
            check('N2 and Create refuses a survey even if picked', 'Surveys come from your coordinator' in await toast(B) and 'PEDRO OWN' not in await B.evaluate("__polecam.S.projects"), await toast(B))
            await close_sheets(B)
            # ---------- 1. Juan: New project → Assign to Pedro and Maria, with an As-Plan KMZ
            await close_sheets(A); await A.click('#projectBtn'); await W(A, 300); await A.click('#newProjBtn'); await W(A, 300)
            check('A0 Assign to is hidden until the category is Survey', not await A.is_visible('#npAssignBox'))
            await A.select_option('#npCat', 'survey'); await W(A, 200)
            chips = await A.eval_on_selector_all('#npAssign .chip', "(d) => d.map((x) => [x.textContent, x.getAttribute('aria-pressed')])")
            check('A1 Assign to: Me (chosen), Pedro Santos, Maria Garcia; the button says Create project', chips == [['Me', 'true'], ['Pedro Santos', 'false'], ['Maria Garcia', 'false']] and await txt(A, '#npCreate') == 'Create project', chips)
            await A.select_option('#npPurpose', 'As-plan'); await A.fill('#npName', PROJ); await A.set_input_files('#npKmzInput', OUT + '/asplan.kml'); await W(A, 300)
            await A.click('#npAssign .chip:has-text("Pedro Santos")'); await A.click('#npAssign .chip:has-text("Maria Garcia")'); await W(A, 200)
            check('A2 two partners chosen: Me off, Create and send', await A.get_attribute('#npAssign .chip:has-text("Me")', 'aria-pressed') == 'false' and await txt(A, '#npCreate') == 'Create and send' and '2 field partners' in await txt(A, '#npAssignInfo'), await txt(A, '#npAssignInfo'))
            await A.screenshot(path=f'{OUT}/a_newproj.png')
            await A.click('#npCreate'); await idle(A, 40000); await W(A, 600)
            out = await mbx(A, 'out')
            check('A3 sent: two tasks waiting (Pedro, Maria), with the project\'s KMZ', sorted(o['to'] for o in out if o['kind'] == 'task' and o['st'] == 'waiting') == sorted([PEDRO, MARIA]) and 'sent to Pedro and Maria' in await toast(A), (out, await toast(A)))
            files = e2e('/drive'); man = [f for f in files if f.endswith('.json') and f.startswith('g')]
            check('A4 the mailbox holds one complete transfer per partner (whole file + manifest)', len(man) == 2 and len([f for f in files if f.endswith('.gesaa')]) == 2, files)
            refsA = await mbx(A, 'refs')
            check('A5 Juan\'s project keeps its KMZ (1 line, 2 pins)', PROJ in refsA and refsA[PROJ]['n']['lines'] == 1 and refsA[PROJ]['n']['pins'] == 2, refsA)
            await close_sheets(A); await A.click('#projectBtn'); await W(A, 400)
            ct = await txt(A, '#curTeam')
            check('A6 Juan\'s project: Assigned to Pedro and Maria, task waiting; Ask for fixes; no Accept before an update is opened, and it says so', 'Assigned to' in ct and 'Pedro Santos: task waiting' in ct and 'Maria Garcia: task waiting' in ct and await A.is_visible('#curTeam [data-ct="fix"]') and not await A.is_visible('#curTeam [data-ct="accept"]') and 'Waiting for Pedro and Maria’s first update' in ct, ct)
            # (beta 7.8: the project's mailbox icon went in the 12 Nov 2026 upload (beta 3.4). The Fixes icon (the wrench) comes first;
            # nothing waiting shows as no dot on Projects)
            tools = await A.eval_on_selector_all('#curTools .tmtool', "(d) => d.map((x) => x.dataset.tool)"); fi = await A.evaluate(FIX_ICON_JS); dot = await A.evaluate(DOT_JS)
            # (beta 7.80, interface fix 13, changed on purpose: one Delete for a project, in its More menu; the bin only while there is no folder)
            # (beta 7.67: a new project is filed in its folder as it is made, so its More icon (pfmove) is there the first time Projects opens; in 7.66 from the second)
            check('A7 the project tools (icons): Fixes (nothing asked yet), Send, Share, KMZ, More (with Delete task… in it); no mailbox icon, and no dot on Projects (nothing waiting)', tools == ['fix', 'send', 'share', 'ref', 'pfmove'] and fi == ['', False, True] and not dot, (tools, fi, dot))
            # ---------- 2. Pedro downloads his task
            await projects(B)
            ib = await inbox(B); await B.screenshot(path=f'{OUT}/p_inbox.png')
            check('P1 Pedro\'s Team mailbox: Task from Juan Dela Cruz, with Download', len(ib) == 1 and 'Task from Juan Dela Cruz' in ib[0] and 'Download' in ib[0] and PROJ in ib[0], ib)
            await dl(B, ms=40000); await W(B, 500)
            tB = await mbx(B, 'team', PROJ); refsB = await mbx(B, 'refs')
            check('P2 the task is on Pedro\'s phone, open, from Juan, with the KMZ reference (beta 7.57: what it holds was asked first: Project from Juan Dela Cruz, Open)', await B.evaluate("__polecam.S.project") == PROJ and tB and tB['role'] == 'fp' and tB['by'] == JUAN and PROJ in refsB and refsB[PROJ]['n']['lines'] == 1
                  and len(DL_ASKED) == 1 and DL_ASKED[0].startswith('Project from Juan Dela Cruz | ' + PROJ), (tB, refsB, await toast(B), DL_ASKED))
            check('P3 its mailbox copy is deleted for good (Maria\'s is still there)', len([f for f in e2e('/drive') if f.endswith('.json') and f.startswith('g')]) == 1, e2e('/drive'))
            ct = await txt(B, '#curTeam')
            check('P4 Pedro\'s card: Task from Juan Dela Cruz, Send to coordinator; Juan marks it complete', 'Task from Juan Dela Cruz' in ct and await B.is_visible('#curTeam [data-ct="send"]') and not await B.is_visible('#doneBtn') and 'Juan marks this task complete' in await txt(B, '#doneHint'), (ct, await txt(B, '#doneHint')))
            # ---------- 3. Pedro surveys 3 poles and sends the whole project (update 1; beta 7.57: Send no longer offers "Only the changes")
            await mbx(B, 'seed', PROJ, 3, {})
            await send_sheet(B)
            to = await B.eval_on_selector_all('#mbxTo label', "(d) => d.map((x) => [x.textContent, x.querySelector('input').checked])")
            what = await B.eval_on_selector_all('#mbxWhat label', "(d) => d.map((x) => [x.textContent, x.querySelector('input').checked, x.querySelector('input').disabled])")
            check('U1 To: Juan (sent you this task) chosen; Ana listed as another coordinator who takes it over', len(to) == 2 and 'Juan Dela Cruz' in to[0][0] and 'sent you this task' in to[0][0] and to[0][1] and 'Ana Reyes' in to[1][0] and 'takes it over' in to[1][0], to)
            await B.screenshot(path=f'{OUT}/p_send.png')
            info = await txt(B, '#mbxSendInfo')
            check('U2 nothing to choose (no Only the changes / The whole project): the whole project goes to Juan (3 records · 3 photos), what changed since the task arrived (3 new), and Juan chooses Replace or Keep both: nothing is put together',
                  not what and await B.is_hidden('#mbxWhatBox') and 'The whole project goes to Juan: 3 records · 3 photos' in info and 'Since the task arrived' in info and '3 new' in info and 'Nothing is put together' in info, (what, info))
            sg = await send_go(B, 40000); await W(B, 400)
            tb = await toast(B); outB = await mbx(B, 'out')
            check('S1 the Send screen showed the send: the stages, 100 %, then Sent to Juan with Done', 'Sent to Juan' in sg['line'] and sg['pct'] == '100%' and any('Packing' in x[1] or 'Sending' in x[1] for x in sg['seen']) and 'Saving in the mailbox' in sg['steps'], {k: v for k, v in sg.items() if k != 'seen'})
            check('U3 the whole project (update 1) sent to Juan straight to Google', 'The whole project (update 1) sent to Juan: 3 records' in tb and outB[0]['kind'] == 'update' and outB[0]['n'] == 1 and outB[0]['full'] and outB[0]['how'] == 'direct' and outB[0]['st'] == 'waiting', (tb, outB[:1]))
            # ---------- beta 2.2: on a computer, the Projects pane checks the team mailbox
            await close_sheets(A); await A.set_viewport_size({'width': 1440, 'height': 900}); await W(A, 800)
            vis = await A.is_visible('#ppMbx'); await A.click('#ppMbx'); await W(A, 300)
            for _ in range(80):
                if not await A.evaluate("document.getElementById('ppMbx').classList.contains('spin')"): break
                await W(A, 200)
            await W(A, 700)
            st = await A.evaluate("() => ({ n: document.getElementById('ppMbxN').textContent, nh: document.getElementById('ppMbxN').hidden, wait: document.getElementById('ppMbx').classList.contains('wait'), proj: !document.getElementById('projects').hidden, box: !document.getElementById('mbxBox').hidden })")
            tA = await toast(A); await A.screenshot(path=f'{OUT}/j_pane_mbx.png')
            # (beta 7.57, no merge: the check brings nothing of a project in by itself; update 1 waits for Juan's choice: the toast says so and
            # the Team mailbox opens with it. Beta 3.4 to 7.56: the check merged it at once)
            check('H1 Juan on a computer: Check the team mailbox in the Projects pane does not bring update 1 in: it says 1 project from his team waits in Projects (open it, Replace or Keep both); the pane shows 1 waiting and the Team mailbox opens',
                  vis and st['n'] == '1' and not st['nh'] and st['wait'] and st['proj'] and st['box'] and '1 project from your team waiting in Projects: open it and choose Replace or Keep both' in tA and len(await mbx(A, 'recs', PROJ)) == 0, (vis, st, tA))
            await close_sheets(A); await A.set_viewport_size({'width': 412, 'height': 900}); await W(A, 600)
            # ---------- 4. Juan opens update 1 from Projects and chooses Replace (beta 7.57: his copy becomes the one Pedro sent, exactly;
            # before, Sync and the team mailbox checks merged it by themselves and the card said Merged by Sync)
            await projects(A)
            ia = await inbox(A); tI = await toast(A)
            check('J1 Juan\'s Team mailbox lists it: Update 1 (the whole project) from Pedro Santos, 3 records, with Download; its Check said it waits',
                  len(ia) == 1 and 'Update 1 (the whole project) from Pedro Santos' in ia[0] and '3 records' in ia[0] and 'Download' in ia[0] and 'waiting in Projects' in tI, (ia, tI))
            ct = await txt(A, '#curTeam'); acc = await A.evaluate(ACC_JS); dot = await A.evaluate(DOT_JS)
            await A.locator('#wfBox').screenshot(path=f'{OUT}/j_card_waiting.png')
            check('G1 Juan\'s card: Update 1 (the whole project) from Pedro is waiting, with Download; Accept is off while it waits; the dot on Projects',
                  'Update 1 (the whole project) from Pedro is waiting' in ct and await A.is_visible('#curTeam [data-ct="dl"]') and acc is True and dot, (ct, acc, dot))
            n0 = len(DL_ASKED); j, _ = await dl(A, card=True, ms=60000, choose='Replace'); tR = await toast(A); asked = DL_ASKED[n0:]
            check('G2 Download on the card: what it holds is shown first; the project is on this phone, so Replace / Keep both / Cancel (from Pedro Santos, update 1, Survey · 3 records · 3 photos)',
                  len(asked) == 1 and asked[0].startswith(f'{PROJ} is already on this computer | ') and 'From Pedro Santos' in asked[0] and 'update 1' in asked[0] and 'Survey · 3 records · 3 photos' in asked[0] and 'Keep both:' in asked[0] and 'Cancel: nothing changes' in asked[0], asked)
            ct = await txt(A, '#curTeam'); acc = await A.evaluate(ACC_JS); dot = await A.evaluate(DOT_JS)
            await A.locator('#wfBox').screenshot(path=f'{OUT}/j_card_replaced.png')
            check('G2b Replace: the card says Replaced, the toast names the one from Pedro (update 1); nothing waits (no Download, no dot); Accept is on',
                  j and j['stage'] == 'done' and 'Replaced' in ct and f'“{PROJ}” replaced with the one from Pedro (update 1)' in tR and not await A.is_visible('#curTeam [data-ct="dl"]') and 'is waiting' not in ct and not dot and acc is False, (j, ct, tR, dot, acc))
            await A.click('#curTeam [data-ct="chg"]'); await W(A, 500)
            sub = await txt(A, '#chgSub'); cl = await txt(A, '#chgList'); await A.screenshot(path=f'{OUT}/j_chg.png')
            check('G3 What changed on the card shows what Replace changed: 3 new poles, the whole project (update 1) from Pedro', await A.is_visible('#chgSheet') and cl.count('New') == 3 and '(update 1) from Pedro Santos' in sub, (sub, cl[:200]))
            await close_sheets(A)
            recsA = await mbx(A, 'recs', PROJ); recsB = await mbx(B, 'recs', PROJ); ph = await mbx(A, 'photo', recsA[0]['id']) if recsA else 0
            same = lambda X: sorted((r['id'], r['poleId'], r['updated']) for r in X)
            check('J2 Replace: Juan\'s copy is the one Pedro sent: 3 records with their photos, the same records as on Pedro\'s phone (ids, pole IDs, saved times)', len(recsA) == 3 and ph > 0 and same(recsA) == same(recsB), (same(recsA), same(recsB), ph))
            await A.click('#projectBtn'); await W(A, 400)
            ct = await txt(A, '#curTeam'); await A.locator('#wfBox').screenshot(path=f'{OUT}/j_card.png')
            check('J3 Juan\'s card: Pedro has it, update 1; Maria\'s task still waiting', re.search(r'Pedro Santos: has it \(.*?\) · update 1\b', ct) and 'Maria Garcia: task waiting' in ct, ct)
            acc = await A.evaluate(ACC_JS); fi = await A.evaluate(FIX_ICON_JS); dot = await A.evaluate(DOT_JS)
            tools = await A.eval_on_selector_all('#curTools .tmtool', "(d) => d.map((x) => x.dataset.tool)")
            check('G4 opened: Accept is on; the project\'s Fixes icon shows nothing asked yet (no mailbox icon); no dot on Projects', acc is False and fi == ['', False, True] and 'mbx' not in tools and not dot, (acc, fi, tools, dot))
            await close_sheets(A); await A.set_viewport_size({'width': 1440, 'height': 900}); await W(A, 800)
            row = await A.evaluate("(n) => { const r = [...document.querySelectorAll('#ppRows .pp-row')].find((x) => x.dataset.name === n); return r ? [r.querySelector('.pp-meta').textContent, [...r.querySelectorAll('.ppi')].map((b) => b.classList[1])] : null; }", PROJ)
            check('H2 on the computer, the project\'s row in the pane shows the poles Replace brought (3 poles), with Fixes and Send (no mailbox icon)', row and '3 poles' in row[0] and 'fix' in row[1] and 'send' in row[1] and 'mbx' not in row[1], row)
            await close_sheets(A); await A.set_viewport_size({'width': 412, 'height': 900}); await W(A, 600); await A.click('#projectBtn'); await W(A, 400)
            # ---------- 5. Ask for fixes
            await A.click('#curTeam [data-ct="fix"]'); await W(A, 800)
            await fxitem(A, 'CC-1001', 'Owner', 'CC-1001: owner name'); await fxitem(A, 'CC-1003', 'Delete it', 'wrong pole, delete it')
            chips = await A.eval_on_selector_all('#fxBody .fx-to .chip', "(d) => d.map((x) => [x.textContent, x.getAttribute('aria-pressed')])")
            await A.screenshot(path=f'{OUT}/j_fix.png')
            check('F1 Ask for fixes: the fix list over the map; To: Pedro (has it) ticked, Maria (no project yet) not', await A.is_visible('#fixPanel') and len(await fxh(A, 'draft', PROJ)) == 2 and chips == [['Pedro Santos', 'true'], ['Maria Garcia (no project yet)', 'false']], chips)
            await fxclick(A, 'send'); await idle(A, 60000); await W(A, 400)
            check('F2 sent: 2 fixes to Pedro', '2 fixes sent to Pedro' in await toast(A) and not await A.is_visible('#fixPanel'), await toast(A))
            await close_sheets(B); sb = await B.is_visible('#syncBtn'); lbl = await B.get_attribute('#syncBtn', 'aria-label') or ''
            tb, _ = await sync_now(B); dot = await B.evaluate(DOT_JS)
            # (beta 7.8: since the 12 Nov 2026 upload (beta 3.4) Sync brings the fix list in by itself: it goes on Pedro's card, where
            # "Open the fix list" opens it; nothing is left waiting in his Team mailbox)
            check('Y1 Pedro\'s Sync (top bar) checks the team mailbox too and brings Juan\'s 2 fixes in by itself; nothing left waiting, no dot on Projects', sb and 'check the team mailbox' in lbl and f'team mailbox: brought in: 2 fixes from Juan for “{PROJ}”' in tb and not dot, (sb, lbl, tb, dot))
            await projects(B); ib = await inbox(B); ct = await txt(B, '#curTeam')
            check('F3 Pedro: the fixes are on his card (Fixes from Juan · 0 of 2 done, Open the fix list); nothing left in his Team mailbox', not ib and 'Fixes from Juan · 0 of 2 done' in ct and await B.is_visible('#curTeam [data-ct="fxopen"]'), (ib, ct))
            await B.click('#curTeam [data-ct="fxopen"]'); await idle(B, 30000); await W(B, 800)
            t = await txt(B, '#fxBody')
            await close_sheets(B); await B.click('#projectBtn'); await W(B, 400)
            check('F4 Open: the fix list opens over the map with Juan’s note; the card keeps it until it is done', 'CC-1001: owner name' in t and 'Fixes from Juan · 0 of 2 done' in await txt(B, '#curTeam'), (t, await txt(B, '#curTeam')))
            # ---------- 6. Pedro fixes (one edited, one deleted) and sends update 2 (the whole project)
            await mbx(B, 'edit', PROJ, 'CC-1001', 'CC-1001A'); await mbx(B, 'del', PROJ, 'CC-1003'); await W(B, 200)
            await send_sheet(B)
            what = await B.eval_on_selector_all('#mbxWhat label', "(d) => d.map((x) => [x.textContent, x.querySelector('input').checked])"); info = await txt(B, '#mbxSendInfo')
            check('U4 the Send screen: the whole project (2 records), with what changed since update 1 (1 record changed · 1 deleted); nothing to choose', not what and 'The whole project goes to Juan: 2 records' in info and 'Since update 1' in info and '1 record changed' in info and '1 deleted' in info, (what, info))
            sg = await send_go(B, 40000); await W(B, 400)
            # (beta 7.8: the fixes come as a fix list (the 12 Nov 2026 upload): each fix is answered on the list (✓ Done, Can't do) and its
            # answer goes with the next send; a send clears the fixes note, and the list stays on the card until each fix is answered)
            tb = await toast(B); ct = await txt(B, '#curTeam'); tmB = await mbx(B, 'team', PROJ)
            check('U5 update 2 (the whole project) sent; the fixes note is cleared on Pedro\'s card (the fix list stays there until each fix is answered: Fixes from Juan · 0 of 2 done)', 'The whole project (update 2) sent to Juan' in tb and not tmB.get('fix') and 'Fixes asked' not in ct and 'Fixes from Juan · 0 of 2 done' in ct, (tb, ct, tmB.get('fix')))
            ids0 = sorted(r['poleId'] for r in await mbx(A, 'recs', PROJ))
            tA, _ = await sync_now(A)  # (beta 7.57: Sync leaves it waiting and says so)
            ids1 = sorted(r['poleId'] for r in await mbx(A, 'recs', PROJ))
            check('J4 Juan\'s Sync does not bring update 2 in: his copy is as it was (CC-1001, CC-1002, CC-1003) and Sync says 1 project from his team waits in Projects', ids0 == ids1 == ['CC-1001', 'CC-1002', 'CC-1003'] and '1 project from your team waiting in Projects: open it and choose Replace or Keep both' in tA, (ids0, ids1, tA))
            await projects(A); n0 = len(DL_ASKED); await dl(A, ms=60000, choose='Replace')
            recsA = await mbx(A, 'recs', PROJ); recsB = await mbx(B, 'recs', PROJ)
            check('J4b Juan opens it from Projects and chooses Replace: his copy is Pedro\'s (CC-1001A changed, CC-1003 deleted), the same records as on Pedro\'s phone',
                  sorted(r['poleId'] for r in recsA) == ['CC-1001A', 'CC-1002'] and same(recsA) == same(recsB) and len(DL_ASKED) == n0 + 1 and 'update 2' in DL_ASKED[-1] and 'is already on this computer' in DL_ASKED[-1], (same(recsA), same(recsB), DL_ASKED[n0:]))
            # ---------- 6b. Juan adds a pole and a new KMZ: the whole project to Pedro (an update) and to Maria (her waiting task is replaced)
            await mbx(A, 'seed', PROJ, 1, {'from': 60, 'prefix': 'JD-'})
            mt0 = [o for o in await mbx(A, 'out') if o['to'] == MARIA and o['kind'] == 'task'][0]
            await close_sheets(A); await A.click('#projectBtn'); await W(A, 300); await close_sheets(A)
            await A.set_input_files('#refInput', OUT + '/asplan2.kml'); t = await ask_text(A, 20000)
            check('C1 a new KMZ on a sent project: Juan is asked to send it to Pedro and Maria', 'Send the new KMZ' in t and 'Pedro and Maria' in t, t)
            await answer(A, 'Send'); await idle(A, 60000); await W(A, 400)
            out = await mbx(A, 'out'); toP = [o for o in out if o['to'] == PEDRO][0]; toM = [o for o in out if o['to'] == MARIA]
            check('C2 to Pedro: the whole project as update 2 (3 records, with the KMZ); to Maria: the whole project again, the waiting task replaced', toP['kind'] == 'update' and toP['full'] and toP['n'] == 2 and toP['recs'] == 3 and toM[0]['kind'] == 'task' and toM[0]['full'] and [o['st'] for o in toM if o['tid'] == mt0['tid']] == ['replaced'], (toP, toM[:2]))
            check('C3 the replaced task left the mailbox', not [f for f in e2e('/drive') if f.startswith(mt0['tid'])], e2e('/drive'))
            # (beta 7.57: Pedro's Sync leaves Juan's update in the team mailbox and says so; Pedro opens it from Projects and chooses Replace.
            # Before, his Sync merged it by itself and his card said merged by Sync)
            tb, _ = await sync_now(B); ib = await mbx(B, 'inbox')
            check('C4 Pedro\'s Sync does not bring Juan\'s update 2 in: it waits in his team mailbox, and Sync says so', '1 project from your team waiting in Projects' in tb and len(ib) == 1 and ib[0]['meta']['kind'] == 'update' and ib[0]['meta']['n'] == 2 and not any(r['poleId'] == 'JD-1061' for r in await mbx(B, 'recs', PROJ)), (tb, ib))
            await projects(B); n0 = len(DL_ASKED); await dl(B, ms=60000, choose='Replace'); tR = await toast(B)
            await B.locator('#wfBox').screenshot(path=f'{OUT}/p_replaced.png')
            refsB = await mbx(B, 'refs'); tB = await mbx(B, 'team', PROJ); ct = await txt(B, '#curTeam'); recsA = await mbx(A, 'recs', PROJ); recsB = await mbx(B, 'recs', PROJ)
            check('C5 Replace on Pedro\'s phone: his copy is Juan\'s (JD-1061 and the new KMZ with 2 lines, the same records as Juan\'s); still his task from Juan; asked first (from Juan Dela Cruz, update 2)',
                  same(recsB) == same(recsA) and any(r['poleId'] == 'JD-1061' for r in recsB) and refsB[PROJ]['n']['lines'] == 2 and tB['role'] == 'fp' and tB['by'] == JUAN
                  and len(DL_ASKED) == n0 + 1 and DL_ASKED[-1].startswith(f'{PROJ} is already on this computer | From Juan Dela Cruz') and 'update 2' in DL_ASKED[-1] and f'“{PROJ}” replaced with the one from Juan (update 2)' in tR, (same(recsB), same(recsA), refsB.get(PROJ), tB and tB.get('role'), DL_ASKED[n0:], tR))
            check('C6 the card says it in place: Update 2 from Juan opened (not "merged by Sync")', re.search(r'Update 2 from Juan opened ', ct) and 'by Sync' not in ct and 'merged' not in ct, ct)
            cg = await fxh(B, 'chg', PROJ); ct = await txt(B, '#curTeam')
            check('C6b what changed works both ways: Pedro sees what Juan\'s update 2 changed (JD-1061 new) on his card', cg and cg['n'] == 2 and any(x['kind'] == 'new' and 'JD-1061' in str(x) for x in cg['items']) and 'Last update from Juan' in ct and 'What changed' in ct, (cg, ct))
            await mbx(A, 'seed', PROJ, 1, {'from': 61, 'prefix': 'JD-'})
            await close_sheets(A); await A.click('#projectBtn'); await W(A, 300); await A.click('#curTools .tmtool[data-tool="send"]'); await W(A, 500)
            to = await A.eval_on_selector_all('#mbxTo label', "(d) => d.map((x) => [x.textContent, x.querySelector('input').checked])")
            what = await A.eval_on_selector_all('#mbxWhat label', "(d) => d.map((x) => [x.textContent, x.querySelector('input').checked, x.querySelector('input').disabled])")
            info = await txt(A, '#mbxSendInfo'); await A.screenshot(path=f'{OUT}/j_send_whole.png')
            check('C7 Juan\'s Send: Pedro and Maria chosen; nothing to choose: the whole project (4 records, the KMZ); Maria\'s takes the place of the one still waiting; Pedro has it and chooses Replace or Keep both',
                  len(to) == 2 and all(x[1] for x in to) and not what and await A.is_hidden('#mbxWhatBox') and 'The whole project: 4 records' in info and 'the KMZ reference' in info and 'Maria has not downloaded it yet' in info
                  and 'takes the place of the one still waiting' in info and 'Pedro has it' in info and 'replace their copy with yours, or to keep both' in info and 'Nothing is put together' in info, (to, what, info))
            await A.locator('#mbxTo label', has_text='Maria Garcia').locator('input').uncheck(); await W(A, 200)
            sg = await send_go(A, 60000)
            check('C8 sent in the Send screen: Sent to Pedro, Done', 'Sent to Pedro' in sg['line'] and sg['pct'] == '100%', {k: v for k, v in sg.items() if k != 'seen'})
            tb, _ = await sync_now(B)  # (beta 7.57: Sync leaves it waiting)
            await projects(B); n0 = len(DL_ASKED); await dl(B, ms=60000, choose='Replace')
            recsA = await mbx(A, 'recs', PROJ); recsB = await mbx(B, 'recs', PROJ)
            check('C9 Pedro opens update 3 from Juan from Projects (Sync said it waits) and chooses Replace: JD-1062; his copy is Juan\'s', 'waiting in Projects' in tb and any(r['poleId'] == 'JD-1062' for r in recsB) and same(recsB) == same(recsA) and 'update 3' in DL_ASKED[-1], (tb, same(recsB), same(recsA), DL_ASKED[n0:]))
            await close_sheets(B); await B.click('#projectBtn'); await W(B, 400)
            # ---------- 7. A bigger update, 4 MB pieces, the line drops in the middle of the second piece
            await mbx(B, 'seed', PROJ, 4, {'noise': True, 'px': 1100, 'from': 10})
            e2e('/chunks?reset=1&drop=2')
            await send_sheet(B); sg = await send_go(B, 90000); await W(B, 400)
            ch = e2e('/chunks'); outB = await mbx(B, 'out'); big = outB[0]
            pcts = [int(x[0].rstrip('%')) for x in sg['seen'] if x[0].endswith('%')]
            check('B0 the Send screen counted it up (between 0 and 100 %) and said the signal dropped and it carried on', any(0 < v < 100 for v in pcts) and any('Signal dropped: carrying on from' in x[2] for x in sg['seen']) and sg['done'], (sorted(set(pcts))[:12], [x[2] for x in sg['seen'] if 'Signal' in x[2]][:2]))
            check('B1 update 3 (about %.1f MB) went straight to Google in 4 MB pieces, and carried on after the dropped piece' % (big['size'] / 1048576), big['n'] == 3 and big['how'] == 'direct' and big['size'] > 5 * 1048576 and ch['puts'] >= 3 and ch['dropAt'] == 0 and ch['probes'] >= 1, (big, ch))
            tA, _ = await sync_now(A)  # (beta 7.57: Sync leaves it waiting and says so; Juan opens it from Projects. Before, Sync downloaded and merged it)
            await projects(A); j, stg = await dl(A, ms=180000, choose='Replace')
            recsA = await mbx(A, 'recs', PROJ); recsB = await mbx(B, 'recs', PROJ)
            szA = [await mbx(A, 'photo', r['id']) for r in recsA if r['poleId'] in ('CC-1011', 'CC-1014')]; szB = [await mbx(B, 'photo', r['id']) for r in recsB if r['poleId'] in ('CC-1011', 'CC-1014')]
            check('B2 Juan opens it from Projects (Sync said it waits): downloaded in 2 MB ranges, checked, and Replace gives Pedro\'s copy: 8 records, the same photos, byte for byte',
                  '1 project from your team waiting in Projects' in tA and j and j['stage'] == 'done' and {'down', 'check'} <= stg and len(recsA) == 8 and same(recsA) == same(recsB) and szA == szB and min(szA) > 300000, (len(recsA), szA, szB, tA, j, stg))
            # ---------- 8. Google refuses the direct send on Pedro's phone: in pieces through the script
            e2e('/direct?on=0'); await mbx(B, 'edit', PROJ, 'CC-1002', 'CC-1002A')
            await send_sheet(B); sg = await send_go(B, 60000); await W(B, 400)
            outB = await mbx(B, 'out')
            check('D1 refused: update 4 goes through the mailbox script and says so', outB[0]['n'] == 4 and outB[0]['how'] == 'script' and 'through the mailbox script' in await toast(B), (outB[0], await toast(B)))
            e2e('/direct?on=1'); await mbx(B, 'noDirect', False)
            # Google's Range header hidden from the page and a dropped piece: Pedro cannot tell what arrived, so the script takes over
            e2e('/chunks?reset=1&drop=2&range=0'); await mbx(B, 'edit', PROJ, 'CC-1011', 'CC-1011A'); await mbx(B, 'seed', PROJ, 3, {'noise': True, 'px': 1100, 'from': 20})
            await send_sheet(B); sg = await send_go(B, 120000); await W(B, 400)
            outB = await mbx(B, 'out'); ch = e2e('/chunks?range=1&drop=0&reset=1')
            check('D2 a dropped piece with no Range to read: the send starts again through the script and arrives', outB[0]['n'] == 5 and outB[0]['how'] == 'script' and outB[0]['st'] == 'waiting' and ch['probes'] >= 1, (outB[0], ch))
            await mbx(B, 'noDirect', False)
            tA, _ = await sync_now(A)  # (beta 7.57: Sync leaves both waiting and says so. Before, one Sync merged both, oldest first)
            await projects(A); ia = await inbox(A); n0 = len(DL_ASKED)
            j4, _ = await dl(A, ms=120000, choose='Replace'); ids4 = sorted(r['poleId'] for r in await mbx(A, 'recs', PROJ))
            j5, _ = await dl(A, ms=180000, choose='Replace'); ids = sorted(r['poleId'] for r in await mbx(A, 'recs', PROJ))
            check('D3 Juan\'s Sync says 2 projects wait; he opens them from Projects, oldest first (update 4, then 5), each with Replace: his copy is Pedro\'s latest, identical to Pedro\'s project',
                  '2 projects from your team waiting in Projects: open each and choose Replace or Keep both' in tA and len(ia) == 2 and 'Update 4 (the whole project)' in ia[0] and 'Update 5 (the whole project)' in ia[1]
                  and 'CC-1002A' in ids4 and 'CC-1011A' not in ids4 and [('update 4' in a, 'update 5' in a) for a in DL_ASKED[n0:]] == [(True, False), (False, True)]
                  and same(await mbx(A, 'recs', PROJ)) == same(await mbx(B, 'recs', PROJ)) and 'CC-1002A' in ids and 'CC-1011A' in ids and 'JD-1062' in ids and len(ids) == 11, (ids4, ids, tA, ia, DL_ASKED[n0:]))
            check('D4 nothing of Pedro\'s left in the mailbox (pieces, whole files, manifests)', not [f for f in e2e('/drive') if f.startswith('g') and not any(f.startswith(o['tid']) for o in await mbx(A, 'out') if o['to'] == MARIA)], e2e('/drive'))
            # ---------- 9. Juan is away: Pedro sends to Ana, who takes it over and accepts
            await send_sheet(B); await B.locator('#mbxTo label', has_text='Ana Reyes').locator('input').check(); await W(B, 300)
            what = await B.eval_on_selector_all('#mbxWhat label', "(d) => d.map((x) => [x.textContent, x.querySelector('input').checked])"); info = await txt(B, '#mbxSendInfo')
            check('T1 to Ana: the whole project goes to her (11 records), as to anyone since beta 7.57: nothing to choose', not what and await B.is_hidden('#mbxWhatBox') and 'The whole project goes to Ana: 11 records' in info, (what, info))
            sg = await send_go(B, 60000); await W(B, 300)
            await projects(N); ib = await inbox(N)
            check('T2 Ana: Update 1 (the whole project) from Pedro Santos', len(ib) == 1 and 'Update 1 (the whole project) from Pedro Santos' in ib[0], ib)
            n0 = len(DL_ASKED); await dl(N, ms=60000); await W(N, 400)
            ct = await txt(N, '#curTeam')
            check('T3 Ana has the project (11 records; not on her phone before, so asked with Open: Project from Pedro Santos), taken over from Juan Dela Cruz, with Accept (on: the update is opened)', len(await mbx(N, 'recs', PROJ)) == 11 and 'taken over from Juan Dela Cruz' in ct and await N.is_visible('#curTeam [data-ct="accept"]') and await N.evaluate(ACC_JS) is False
                  and len(DL_ASKED) == n0 + 1 and DL_ASKED[-1].startswith(f'Project from Pedro Santos | {PROJ}'), (ct, DL_ASKED[n0:]))
            await N.click('#curTeam [data-ct="accept"]'); t = await ask_text(N); await answer(N, 'Accept'); await idle(N, 30000); await W(N, 300)
            check('T4 Accept tells Pedro, and Juan that Ana took it over; the card says Accepted on the date and time', 'Pedro' in t and 'Juan' in t and 'took it over' in t and re.search(r'Accepted on \w{3} \d{1,2}, \d{1,2}:\d{2}', await txt(N, '#curTeam')), (t, await txt(N, '#curTeam')))
            # (beta 7.8: since the 12 Nov 2026 upload (beta 3.4) Sync brings an acceptance and a note in by itself; a note is shown as
            # "Notes that came with Sync", where each waited in the Team mailbox with Open)
            tb, _ = await sync_now(B)
            check('T5 Pedro\'s Sync brings in Ana\'s acceptance by itself (Ana accepted “DEMO SITE MINTAL”)', f'brought in: Ana accepted “{PROJ}”' in tb, tb)
            await B.click('#projectBtn'); await W(B, 400)
            ct = await txt(B, '#curTeam'); tools = await B.eval_on_selector_all('#curTools .tmtool', "(d) => d.map((x) => x.dataset.tool)")
            check('T6 Pedro\'s task: accepted by Ana Reyes (with the date and time), done; no Send, no Mark task complete (the coordinator completes it)', re.search(r'Accepted by Ana Reyes on \w{3} \d{1,2}, \d{1,2}:\d{2}', ct) and 'send' not in tools and not await B.is_visible('#curTeam [data-ct="send"]') and not await B.is_visible('#doneBtn'), (ct, tools))
            await close_sheets(B); await B.click('#captureBtn'); await W(B, 400)
            check('T7 the camera does not open on an accepted task', 'was accepted by Ana Reyes' in await toast(B) and await B.is_hidden('#camera'), await toast(B))
            tA, notes = await sync_now(A); t = notes[0] if notes else ''
            check('T8 Juan\'s Sync brings in the note from Ana by itself and shows it (Notes that came with Sync)', f'brought in: a note from Ana for “{PROJ}”' in tA and len(notes) == 1 and 'Notes that came with Sync' in t, (tA, notes))
            check('T9 the note says Ana took it over and accepted it', 'took over' in t and PROJ in t, t)
            # ---------- 10. Maria never downloads: 7 days later, Juan resends
            mt = [o for o in await mbx(A, 'out') if o['to'] == MARIA and o['kind'] == 'task'][0]
            e2e(f"/age?tid={mt['tid']}&days=8")
            await projects(A); await A.click('#mbxOutBox summary'); await W(A, 300)
            ot = await A.eval_on_selector_all('#mbxOut .tmrow', "(d) => d.map((x) => x.textContent)")
            row = [r for r in ot if 'Task → Maria Garcia' in r]; await A.locator('#mbxBox').screenshot(path=f'{OUT}/j_sent.png')
            check('E1 Juan\'s Sent: Maria\'s task not picked up in 7 days, removed, with Resend', row and 'not picked up in 7 days' in row[0] and 'Resend' in row[0], ot)
            check('E2 the mailbox removed it (clean-up)', not [f for f in e2e('/drive') if f.startswith(mt['tid'])], e2e('/drive'))
            await A.locator('#mbxOut .tmrow', has_text='Task → Maria Garcia').locator('[data-mbxresend]').click(); await idle(A, 60000); await W(A, 300)
            await projects(M); ib = await inbox(M)
            check('E3 Resend: Maria gets the task again (now the whole project, 11 records)', len(ib) == 1 and 'Task from Juan Dela Cruz' in ib[0] and '11 records' in ib[0], ib)
            # ---------- 11. Maria downloads, surveys one pole, then leaves Juan's team: the task goes back first
            await dl(M, ms=60000); await W(M, 400)
            await mbx(M, 'seed', PROJ, 1, {'from': 40, 'prefix': 'MG-'})
            await open_team(M); await M.locator('#tmCoList .tmrow', has_text='Juan Dela Cruz').locator('[data-leave]').click()
            await answer(M, 'Leave the team'); t = await ask_text(M)
            check('L1 leaving: the app offers to send the unfinished task back to Juan first', 'Send your tasks back to Juan' in t and PROJ in t, t)
            await answer(M, 'Send back and leave'); await idle(M, 60000); await W(M, 500)
            stM = await M.evaluate("() => __polecam.team.state()")
            check('L2 Maria left the team (the sheet says so), after sending', 'Left' in await txt(M, '#tmCoList') and (await mbx(M, 'out'))[0]['kind'] == 'update', await txt(M, '#tmCoList'))
            await close_sheets(M); await M.click('#projectBtn'); await W(M, 300); await M.click('#newProjBtn'); await W(M, 300)
            check('N3 Maria, out of every team, can start a survey again', await M.evaluate("() => !document.querySelector('#npCat option[value=survey]').disabled") and not await M.is_visible('#npFpInfo'))
            await close_sheets(M)
            # (beta 7.57: Juan's Sync leaves Maria's project in the team mailbox and says so; he opens it from Projects and chooses Replace,
            # and her note shows then. Before, his Sync merged it by itself and showed her note as "Notes that came with Sync")
            tA, notes = await sync_now(A, 60000)
            await projects(A); ia = await inbox(A); n0 = len(DL_ASKED); j, _ = await dl(A, ms=60000, choose='Replace')
            try: t = await ask_text(A, 15000); await answer(A, 'OK')
            except Exception: t = ''
            check('L3 Juan\'s Sync does not bring Maria\'s whole project in (1 project waits; no note yet); his Team mailbox lists it (from Maria Garcia · left the team); opened with Replace, her note shows: she left the team',
                  '1 project from your team waiting in Projects' in tA and not notes and len(ia) == 1 and 'Update 1 (the whole project) from Maria Garcia · left the team' in ia[0]
                  and DL_ASKED[n0:] and DL_ASKED[-1].startswith(f'{PROJ} is already on this computer | From Maria Garcia') and t.startswith('Update from Maria Garcia | ') and 'left the team' in t, (tA, notes, ia, DL_ASKED[n0:], t))
            await close_sheets(A); await A.click('#projectBtn'); await W(A, 400); ct = await txt(A, '#curTeam'); recsA = await mbx(A, 'recs', PROJ); recsM = await mbx(M, 'recs', PROJ)
            check('L4 Replace: Juan\'s copy is the one Maria sent back (MG-1041 too: 12 records, the same as on her phone); the card says Maria left the team', any(r['poleId'] == 'MG-1041' for r in recsA) and len(recsA) == 12 and same(recsA) == same(recsM) and 'left the team' in ct, (ct, len(recsA), same(recsA) == same(recsM)))
            # ---------- 12. Take back, and the start-up reminder (beta 7.8: since the 12 Nov 2026 upload Pedro's start check would bring the
            # fix in by itself, so Juan takes it back before Pedro's phone checks; the start-up check comes after, with the fix sent again)
            await A.click('#curTeam [data-ct="fix"]'); await W(A, 800)
            await fxitem(A, 'CC-1002A', 'New photo', 'One more photo, please.'); await fxclick(A, 'send'); await idle(A, 60000); await W(A, 300)
            await projects(A, check_mail=False)
            if not await A.evaluate("document.getElementById('mbxOutBox').open"): await A.click('#mbxOutBox summary'); await W(A, 200)
            await A.locator('#mbxOut .tmrow', has_text='Fixes → Pedro Santos').first.locator('[data-mbxback]').click(); await answer(A, 'Take back'); await idle(A); await W(A, 300)
            ot = await A.eval_on_selector_all('#mbxOut .tmrow', "(d) => d.map((x) => x.textContent)")
            await mbx(B, 'refresh'); ib = await mbx(B, 'inbox'); await close_sheets(B); await mbx(B, 'startCheck'); await W(B, 400); fl = await fxh(B, 'list', PROJ)
            check('K1 Take back: the fixes are gone from Pedro\'s mailbox (his start check brings nothing in); Juan\'s Sent says taken back', ib == [] and fl and len(fl['items']) == 2 and any('Fixes → Pedro Santos' in r and 'taken back' in r for r in ot), (ib, fl and [x['why'] for x in fl['items']], ot))
            dr = await fxh(A, 'draft', PROJ); fo = await fxh(A, 'out', PROJ)
            check('K2 the taken-back fix goes back to Juan\'s draft (New photo); the fixes Pedro has stay, round 1', len(dr) == 1 and dr[0]['why'] == ['New photo'] and fo and fo['round'] == 1 and len(fo['items']) == 2 and not any(x['k'] == dr[0]['k'] for x in fo['items']), (dr, fo))
            ct = await txt(A, '#curTeam'); nd = await A.locator('#curTeam [data-fxr="drop"]').count()
            for _ in range(nd): await A.locator('#curTeam [data-fxr="drop"]').first.click(); await answer(A, 'Not needed'); await W(A, 300)
            ct2 = await txt(A, '#curTeam'); fo = await fxh(A, 'out', PROJ)
            await A.screenshot(path=f'{OUT}/k_notneeded.png')
            check('K3 Not needed: the 2 fixes still with Pedro stop holding up Accept', nd == 2 and all(x['review'] == 'ok' and x.get('dropped') for x in fo['items']) and ct2.count('Not needed') == 2 and 'Check each fix answer first' not in ct2, (nd, ct, ct2))
            # (beta 7.8: at start the app brings in what waits for a project on the phone and says so, since the 12 Nov 2026 upload)
            await A.click('#curTeam [data-ct="fix"]'); await W(A, 800); await fxclick(A, 'send'); await idle(A, 60000); await W(A, 300)
            await close_sheets(B); await mbx(B, 'startCheck'); await W(B, 400)
            check('R1 at start, what waits for Pedro in the team mailbox comes in, and he is told (Team mailbox: brought in: 1 fix from Juan…)', f'Team mailbox: brought in: 1 fix from Juan for “{PROJ}”' in await toast(B), await toast(B))
            # ---------- 13. Me: a coordinator surveys himself, nothing through the mailbox
            n0 = len(await mbx(A, 'out'))
            await common.newproj(A, name='DEMO SITE TORIL'); await idle(A); await W(A, 400)
            check('M1 Assign to → Me: no transfer, no team line', len(await mbx(A, 'out')) == n0 and await mbx(A, 'team', 'DEMO SITE TORIL') is None)
            # ---------- 14. layout, errors
            for pg, nm in ((A, 'juan'), (B, 'pedro')):
                await projects(pg); ov = await pg.evaluate("() => document.documentElement.scrollWidth - innerWidth")
                await pg.screenshot(path=f'{OUT}/{nm}_projects.png', full_page=False)
                check(f'W1 {nm}: Projects with the team mailbox fits the phone width', ov <= 0, ov)
            await open_proj(B, PROJ)
            check('Z1 no page errors', not (ea + eb + em + en), ea + eb + em + en)
            for c in (ca, cb, cm, cn): await c.close()
    finally:
        srv.terminate()
    bad = [n for n, ok in checks if not ok]
    print(f'{len(checks) - len(bad)} passed, {len(bad)} failed' + (f': {bad}' if bad else ''))
asyncio.run(main())
