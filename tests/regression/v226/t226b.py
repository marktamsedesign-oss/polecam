"""v2.26: short invites (the list from the online sheet): a small QR code, and the invited user joins straight from the link;
an Android browser offers to open the link in the G-eSAA app; the APK takes a gesaa:// link.
(beta 7.59 / 2.45.60, changed on purpose: one kind of invite) The invites are made the 7.59 way, against the real online sheet script
v2.43.10 (sheetsrv24310.cjs: company keys, made up): the admin's Admin settings › People and invites › Invite people (FADI, 7 days) and
the user's Invite a coworker give the short …#i=<sheet>.<code>.<key print> link the sheet keeps, with no key in it; the invited phone says
whom it joins and who invited it (Welcome to G-eSAA, Continue), then joins straight from the link and gets FADI's key from the sheet at
Save. An old v2.26 link (#jq=… &ci=…, the company key masked) still opens and joins (the owner: "so not to disrupt the old process")."""
import asyncio, sys, os, shutil, json, re, base64, subprocess, time, urllib.request
import os as _os; S = _os.environ.get('GESAA_WS') or _os.path.abspath(__file__).split('/tests/regression/')[0] + '/tests/regression'; APP = _os.environ.get('GESAA_APP') or _os.path.dirname(_os.path.dirname(S)) + '/app'; PRIV = _os.environ.get('GESAA_PRIVATE') or '/nonexistent-private'  # (tests/run_all.py sets these)
sys.path.insert(0, S + '/v17')
from common import launch, admin_btn
from playwright.async_api import async_playwright
D = os.path.dirname(os.path.abspath(__file__)); OUT = D + '/out'; os.makedirs(OUT, exist_ok=True)
checks = []
def check(name, ok, info=''):
    checks.append(bool(ok)); print(('PASS ' if ok else 'FAIL ') + name, '|', str(info)[:400])
READ, AKEY = 'READ-KEY-TEST', 'ADMIN-KEY-TEST'
KEYS = {'GLOBE': ('ZYTP-EE6P-3QY2', True), 'FADI': ('7SPB-8BF2-6NTW', False)}  # (the CompanyKeys tab of sheetsrv24310.cjs)
FKEY = KEYS['FADI'][0]; FN = re.sub('[^A-Z0-9]', '', FKEY)
nk = lambda k: re.sub('[^A-Z0-9]', '', str(k).upper())
SITE = 'https://example.test/g/'
# (beta 7.59) the real sheet script v2.43.10 behind a local server, at a web-app address of the usual length (made up)
DEP = 'AKfycbT226bDemoSheetDeployment0000000000000000000000000000'
URL = f'https://script.google.com/macros/s/{DEP}/exec'
SRV = 'http://127.0.0.1:8793'
def dump(): return json.loads(urllib.request.urlopen(SRV + '/dump').read())
async def to_sheet(route):
    req = route.request; q = req.url.split('?', 1)[1] if '?' in req.url else ''
    try:
        resp = await route.fetch(url=f'{SRV}/exec?{q}', method=req.method, post_data=req.post_data if req.method == 'POST' else None)
        await route.fulfill(response=resp)
    except Exception: await route.abort()
# what each phone was told and asked (the toasts and the questions' titles), from its first page on
REC = """() => { window.__toasts = []; window.__asks = [];
  const t = document.getElementById('toast'); if (t) new MutationObserver(() => { if (t.textContent) window.__toasts.push(t.textContent); }).observe(t, { childList: true, characterData: true, subtree: true });
  const b = document.getElementById('askBox'), h = document.getElementById('askTitle'), f = () => { if (!b.hidden && h.textContent && window.__asks[window.__asks.length - 1] !== h.textContent) window.__asks.push(h.textContent); };
  if (b && h) { new MutationObserver(f).observe(b, { attributes: true, attributeFilter: ['hidden'] }); new MutationObserver(f).observe(h, { childList: true, characterData: true, subtree: true }); } }"""
REC_JS = f"document.addEventListener('DOMContentLoaded', {REC});"  # (every page it opens; the page open now: phone())
ANDROID_JS = "Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Mobile Safari/537.36' });"
async def phone(p, tag, android=False):
    shutil.rmtree(f'{D}/ud_{tag}', ignore_errors=True)
    r = await launch(p, f'{D}/ud_{tag}', S + '/v17/vid/h_cc.mjpeg', project=False)
    if android: await r[0].add_init_script(ANDROID_JS)
    await r[0].add_init_script(REC_JS); await r[1].evaluate(REC)
    await r[0].route('https://script.google.com/**', to_sheet)
    await r[1].evaluate(f"window.POLECAM_SITE = '{SITE}'")
    return r
async def W(pg, ms): await pg.wait_for_timeout(ms)
async def leaks(pg):
    """Every place a person could read the key: the page text, every field, the QR note."""
    return await pg.evaluate("""k => { const n = k.replace(/-/g, ''), seen = [];
      const txt = document.body.innerText; if (txt.includes(k) || txt.includes(n)) seen.push('text');
      document.querySelectorAll('input, textarea, select').forEach(e => { const v = String(e.value || ''); if (v.toUpperCase().replace(/[^A-Z0-9]/g, '').includes(n)) seen.push('field ' + (e.id || e.name)); });
      return seen; }""", FKEY)
def link_has_key(link): return FN in nk(link) or FKEY in link
async def open_link(p_, link):
    await p_.goto('http://localhost:8765/index.html' + link[link.index('#'):]); await W(p_, 2500)
    await p_.evaluate(f"window.POLECAM_SITE = '{SITE}'")
async def close_sheets(p_):
    for _ in range(6):
        if await p_.locator('section.sheet:not([hidden])').count() == 0: break
        await p_.go_back(); await W(p_, 300)
async def details(p_, n, m, e):
    await p_.fill('#pfName', n); await p_.fill('#pfMobile', m); await p_.fill('#pfEmail', e)
async def sync(p_):
    await close_sheets(p_); await p_.click('#settingsBtn'); await W(p_, 400)
    if await p_.is_visible('#cloudSyncBtn'): await p_.click('#cloudSyncBtn')
    else: await p_.evaluate("document.getElementById('cloudSyncBtn').click()")
    await W(p_, 2500); await close_sheets(p_)
async def welcome(p_):
    """(beta 7.59) an invite the sheet keeps: the joining phone first says whom it joins and who invited it; Continue. Its title and text."""
    try: await p_.wait_for_selector('#askBox:not([hidden])', timeout=15000)
    except Exception: return {'title': '', 'text': ''}
    a = await p_.evaluate("({ title: document.getElementById('askTitle').textContent, text: document.getElementById('askText').textContent, btns: [...document.querySelectorAll('#askBox button')].map(b => b.textContent.trim()) })")
    if a['title'] == 'Welcome to G-eSAA': await p_.click('#askBox button:has-text("Continue")'); await W(p_, 2500)
    for _ in range(2):  # (a question after it, if any, answered as a person joining does)
        if not await p_.is_visible('#askBox'): break
        await p_.click('#askBox button.primary'); await W(p_, 800)
    return a
JOINED_JS = "({ prof: !document.getElementById('profile').hidden, team: !!__polecam.S.team, co: __polecam.S.inviteCo, code: __polecam.S.inviteCode, sel: document.getElementById('pfCompany').value, scan: !document.getElementById('pfJoin').hidden, toasts: (window.__toasts || []).join(' | '), asks: window.__asks || [], web: !!__polecam.S.linkWeb })"
# an old v2.26 invite (#jq=<the sheet, its read key, the list and its key's print> &ci=<the company key, masked>), as G-eSAA 2.26 made it
OLD_LINK_JS = """async (k) => { const t = __polecam.S.team, src = t.src, m = /\\/macros\\/s\\/([A-Za-z0-9_-]+)\\/exec$/.exec(src.url);
  const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  const f = b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(t.key))))).slice(0, 16);
  return `${window.POLECAM_SITE}#jq=${b64u(new TextEncoder().encode(JSON.stringify({ s: m[1], r: src.key || '', i: t.id, f })))}&ci=${__polecam.invites.hideKey(k)}`; }"""
def short_inv(link): return re.match(r'^https://example\.test/g/#i=' + DEP + r'\.([A-Za-z0-9]{8,24})\.([A-Za-z0-9_-]{12,24})$', link or '')

async def main():
    sheet = subprocess.Popen(['node', D + '/sheetsrv24310.cjs', '8793', READ, AKEY], stdout=subprocess.DEVNULL, stderr=open(OUT + '/sheet.err', 'w')); time.sleep(1.5)
    try: await run()
    finally: sheet.terminate()

async def run():
    async with async_playwright() as p:
        # ===== A: the admin makes the list with the online sheet (company keys)
        ctx, pg, errs, cur, state, task = await phone(p, 'A')
        await pg.click('#pfCreateBox summary'); await details(pg, 'Mark Tamse', '09171234567', 'mark@example.com')  # (B1, join first: a new phone opens on step 1; the organisation's box opened first shows the details)
        await pg.click('#pfCreate'); await W(pg, 400); await pg.fill('#admPin', '1234'); await pg.fill('#admPin2', '1234'); await pg.click('#admUnlock'); await W(pg, 600)
        await pg.fill('#admName', 'Globe OSP Mindanao'); await pg.fill('#admUrl', URL); await pg.fill('#admReadKey', READ); await pg.fill('#admWriteKey', AKEY)
        await pg.click('#admCoRefresh'); await W(pg, 1200)
        await pg.click('#admSave'); await pg.wait_for_selector('#askBox:not([hidden]), #qrShow:not([hidden])', timeout=20000); await W(pg, 800)  # v2.28: with the sheet, no QR after Save
        if await pg.is_visible('#askBox'): await pg.click('#askBox button:has-text("OK")'); await W(pg, 300)
        if await pg.is_visible('#qrShow'): await pg.click('#qrClose'); await W(pg, 300)
        await pg.select_option('#pfCompany', 'GLOBE'); await pg.click('#pfSave'); await W(pg, 1200)
        await close_sheets(pg); await pg.evaluate(f"window.POLECAM_SITE = '{SITE}'"); await sync(pg)
        # (beta 7.59, one kind of invite) Admin settings › People and invites › Invite people: FADI, 7 days (as chosen), Make the invite
        await admin_btn(pg, '#invPeople'); await pg.wait_for_selector('#invBox:not([hidden])', timeout=8000); await W(pg, 300)
        await pg.click('#invCos .chip[data-v="co:FADI"]'); await pg.click('#invMake'); await pg.wait_for_selector('#qrShow:not([hidden])', timeout=15000); await W(pg, 500)
        inv = await pg.evaluate("__polecam.lastQr")
        qr = await pg.evaluate("({ svg: !!document.querySelector('#qrImg svg'), size: +document.getElementById('qrImg').dataset.size || 0, msg: document.getElementById('qrImg').textContent, info: document.getElementById('qrInvInfo').hidden ? '' : document.getElementById('qrInvInfo').textContent })")
        await pg.screenshot(path=f'{OUT}/i1_admin_short_invite.png')
        mA = short_inv(inv); rowA = [r for r in dump()['invites'][1:] if mA and r[0] == mA.group(1)]
        check('admin invite (7.59: Invite people, FADI): the short link the sheet keeps (#i=<sheet>.<code>.<key print>, kept in its Invites tab for FADI), a small QR code (not “too much”), no key in it',
              mA and rowA and rowA[0][1] == 'FADI' and rowA[0][4] == 'Yes' and '&ci=' not in inv and 'co=' not in inv and len(inv) < 500 and qr['svg'] and qr['size'] <= 57 and 'joined so far' in qr['info'] and not link_has_key(inv) and READ not in inv,
              f'len {len(inv)} | {qr} | {inv[:120]} | {rowA[:1]}')
        await pg.click('#qrClose'); await W(pg, 300)
        # an old v2.26 invite of the same list (made as G-eSAA 2.26 made it): kept working (the owner: "so not to disrupt the old process")
        old = await pg.evaluate(OLD_LINK_JS, FKEY)
        check('an old v2.26 invite: a short link (#jq= list from the sheet + &ci= masked key), no key in it', '#jq=' in old and '&ci=k' in old and '#join=' not in old and len(old) < 500 and not link_has_key(old), f'len {len(old)} | {old[:90]}')

        # ===== B: a FADI user opens the invite link: no QR / paste question, straight to the details (7.59: after "Welcome to G-eSAA")
        ctxB, pgB, errsB, curB, stB, taskB = await phone(p, 'B')
        await open_link(pgB, inv); wB = await welcome(pgB)
        stB0 = await pgB.evaluate(JOINED_JS)
        await pgB.screenshot(path=f'{OUT}/i2_invite_received.png')
        check('B: the link alone is enough: “Welcome to G-eSAA · You’re joining FADI · Invited by <the admin>” (Continue), company list downloaded, “Invite received”, the company FADI from the invite, no scan / paste step',
              wB['title'] == 'Welcome to G-eSAA' and 'You’re joining FADI' in wB['text'] and 'Invited by Mark Tamse' in wB['text'] and stB0['prof'] and stB0['team'] and stB0['co'] == 'FADI' and stB0['code'] == (mA.group(1) if mA else '-') and stB0['sel'] == 'FADI' and 'Invite received' in stB0['toasts'] and not stB0['scan'],
              (wB, stB0))
        await details(pgB, 'Rico Lasaya', '09181111111', 'rl@fadi.example'); await pgB.click('#pfSave'); await W(pgB, 2500)
        if await pgB.is_visible('#askBox'): await pgB.click('#askBox button.primary'); await W(pgB, 800)
        sB = await pgB.evaluate("({ co: __polecam.S.keyCompany, user: __polecam.S.user && __polecam.S.user.company, at: !!__polecam.S.sheetListAt, key: __polecam.S.companyKey, code: __polecam.S.inviteCode })")
        logB = [r for r in dump()['log'][1:] if r[2] == 'FADI' and r[5] == 'rl@fadi.example']
        check('B: Save → signed in as FADI (its key from the sheet; the sheet\'s Invite log lists who joined)', sB['co'] == 'FADI' and sB['user'] == 'FADI' and sB['at'] and nk(sB['key']) == FN and not sB['code'] and logB, (sB['co'], sB['user'], sB['at'], sB['code'], logB))
        await pgB.evaluate(f"window.POLECAM_SITE = '{SITE}'"); await sync(pgB)
        await close_sheets(pgB); await pgB.click('#settingsBtn'); await W(pgB, 300); await pgB.click('#inviteBtn')
        await pgB.wait_for_selector('#invBox:not([hidden]), #qrShow:not([hidden])', timeout=8000); scrB = await pgB.is_visible('#invBox')
        if scrB: await pgB.click('#invMake')
        await pgB.wait_for_selector('#qrShow:not([hidden])', timeout=15000); await W(pgB, 400)
        invB = await pgB.evaluate("__polecam.lastQr"); qrB = await pgB.evaluate("!!document.querySelector('#qrImg svg')"); mB = short_inv(invB)
        check('B: Invite a coworker is short too (7.59: the Invite screen, then the sheet\'s #i= link for FADI, no key in it; QR code drawn)', scrB and mB and '&ci=' not in invB and not link_has_key(invB) and len(invB) < 500 and qrB, f'len {len(invB)} | screen {scrB} | {invB[:120]}')
        await pgB.click('#qrClose'); await W(pgB, 300)

        # ===== C: Android browser: “Open in the G-eSAA app?” → Continue in this browser → invite received
        ctxC, pgC, errsC, curC, stC, taskC = await phone(p, 'C', android=True)
        await pgC.goto('about:blank'); await pgC.goto('http://localhost:8765/index.html' + invB[invB.index('#'):]); await W(pgC, 2000)
        askC = await pgC.evaluate("[!document.getElementById('askBox').hidden, document.getElementById('askTitle').textContent, [...document.querySelectorAll('#askBox button')].map(b => b.textContent)]")
        await pgC.screenshot(path=f'{OUT}/i3_android_ask.png')
        await pgC.click('#askBox button:has-text("Continue in this browser")'); await W(pgC, 1000); wC = await welcome(pgC)
        stC0 = await pgC.evaluate(JOINED_JS)
        check('C (Android browser): asks “Open in the G-eSAA app?”; Continue in this browser → Welcome (You’re joining FADI) → Invite received',
              askC[0] and askC[1] == 'Open in the G-eSAA app?' and sorted(askC[2]) == ['Continue in this browser', 'Open in the G-eSAA app'] and wC['title'] == 'Welcome to G-eSAA' and 'You’re joining FADI' in wC['text'] and stC0['co'] == 'FADI' and 'Invite received' in stC0['toasts'] and stC0['web'], (askC, wC, stC0))
        await details(pgC, 'Ana Cruz', '09182222222', 'ac@fadi.example'); await pgC.click('#pfSave'); await W(pgC, 2500)
        if await pgC.is_visible('#askBox'): await pgC.click('#askBox button.primary'); await W(pgC, 800)
        check('C: Save → FADI', await pgC.evaluate("__polecam.S.keyCompany") == 'FADI')

        # ===== D: Android browser → Open in the G-eSAA app: an intent:// link to the app with the invite, the web page as fallback
        ctxD, pgD, errsD, curD, stD, taskD = await phone(p, 'D', android=True)
        navs = []
        pgD.on('console', lambda m: navs.append(m.text) if 'intent://' in m.text else None)
        pgD.on('framenavigated', lambda f: navs.append(f.url) if 'intent://' in f.url else None)
        cdp = await ctxD.new_cdp_session(pgD); await cdp.send('Page.enable')
        cdp.on('Page.frameRequestedNavigation', lambda e: navs.append(e.get('url', '')))
        await pgD.goto('about:blank'); await pgD.goto('http://localhost:8765/index.html' + invB[invB.index('#'):]); await W(pgD, 2000)
        await pgD.click('#askBox button:has-text("Open in the G-eSAA app")'); await W(pgD, 2500)
        it = next((n for n in navs if 'intent://' in n), '')
        m = re.search(r'intent://open\?h=([^#\s\']+)#Intent;scheme=gesaa;package=com\.marktamse\.polecam;S\.browser_fallback_url=([^;\s\']+);end', it)
        from urllib.parse import unquote
        h = unquote(m.group(1)) if m else ''; fb = unquote(m.group(2)) if m else ''
        print('intent', it[:160])
        codeB = mB.group(1) if mB else '-'
        check('D: Open in the G-eSAA app → intent:// to com.marktamse.polecam carrying the invite; fallback = this page with ?web=1',
              bool(m) and f'i={DEP}.{codeB}.' in h, (h[:120], fb[:140]))
        check('D: the fallback page opens the invite here without asking again', fb.startswith('http://localhost:8765/index.html?web=1#') and f'i={DEP}.{codeB}.' in fb, fb[:140])
        # ===== N: the APK gets gesaa://open?h=… (SharedFile plugin → sharedLink) → the same invite flow
        ctxN, pgN, errsN, curN, stN, taskN = await phone(p, 'N')
        await pgN.evaluate("u => __polecam.linkFromNative({ url: u })", 'gesaa://open?h=' + (m.group(1) if m else '')); wN = await welcome(pgN)
        stN0 = await pgN.evaluate(JOINED_JS)
        check('APK: gesaa://open?h=<invite> → Welcome (You’re joining FADI) → Invite received (no scan / paste)', wN['title'] == 'Welcome to G-eSAA' and 'You’re joining FADI' in wN['text'] and stN0['prof'] and stN0['co'] == 'FADI' and 'Invite received' in stN0['toasts'] and not stN0['scan'], (wN, stN0))
        await pgN.evaluate("u => __polecam.linkFromNative({ url: u })", 'gesaa://open?h=nothing'); await W(pgN, 500)
        tN = await pgN.evaluate("document.getElementById('toast').textContent")
        check('APK: a link without an invite is refused with a hint', 'could not be read' in tN, tN)

        # ===== E: the old v2.26 invite (#jq=… &ci=…) still opens and joins: no scan / paste step, Invite received, Save → FADI
        ctxE, pgE, errsE, curE, stE, taskE = await phone(p, 'E')
        await open_link(pgE, old)
        stE0 = await pgE.evaluate("({ prof: !document.getElementById('profile').hidden, state: document.getElementById('pfKeyState').textContent, team: !!__polecam.S.team, ask: !document.getElementById('askBox').hidden })")
        check('E: an old v2.26 invite link alone is still enough: company list downloaded, “Invite received”, no scan / paste step, no question',
              stE0['prof'] and stE0['team'] and 'Invite received' in stE0['state'] and not stE0['ask'], stE0)
        await details(pgE, 'Lito Ramos', '09183333333', 'lr@fadi.example'); await pgE.click('#pfSave'); await W(pgE, 2500)
        if await pgE.is_visible('#askBox'): await pgE.click('#askBox button.primary'); await W(pgE, 800)
        sE = await pgE.evaluate("({ co: __polecam.S.keyCompany, user: __polecam.S.user && __polecam.S.user.company, key: __polecam.S.companyKey })")
        check('E: Save → signed in as FADI (with the old link\'s company key)', sE['co'] == 'FADI' and sE['user'] == 'FADI' and nk(sE['key']) == FN, (sE['co'], sE['user']))
        # ===== a desktop browser is never asked
        asksAB = (await pg.evaluate("window.__asks || []")) + (await pgB.evaluate("window.__asks || []")) + (await pgE.evaluate("window.__asks || []"))
        check('desktop / iPhone browser (A, B, E): never asked to open the app', 'Open in the G-eSAA app?' not in asksAB, asksAB)
        allerr = {'A': errs[:3], 'B': errsB[:3], 'C': errsC[:3], 'D': [e for e in errsD if 'intent://' not in e][:3], 'N': errsN[:3], 'E': errsE[:3]}
        print('errors', allerr)
        check('no page errors', not any(allerr.values()), allerr)
        for t in (task, taskB, taskC, taskD, taskN, taskE): t.cancel()
        for c in (ctx, ctxB, ctxC, ctxD, ctxN, ctxE): await c.close()
        print(f'\n{sum(checks)}/{len(checks)} checks passed')
asyncio.run(main())
