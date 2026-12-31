  /* ================= v2.43 beta 2: projects through the company mailbox =================
     A coordinator assigns a survey to one or more field partners (New project → Assign to, or Send on a project); each partner's
     phone downloads it from the mailbox; the partner sends back the whole project ((beta 7.57, no merge) only the changes is gone); the
     coordinator downloads and opens it (Replace, Keep both or Cancel: never put together with this phone's), asks for fixes, or accepts. Each send is its own transfer in the receiver's box (the receiver's email). The
     sender's phone keeps its copy, so Resend is one tap. Bytes go straight to Google, 4 MB at a time, at an upload address the
     mailbox script opens (in pieces through the script when Google refuses that phone); they come back through the script in
     2 MB ranges, 4 at once, and are checked (SHA-256) before anything is opened. A project is matched on both phones by its
     task key (tk), so each phone keeps its own project name. */
  const MBX_CHUNK = 4 * 1048576, MBX_PIECE = 2 * 1048576, MBX_PAR = 4, MBX_DAY = 86400000;
  let mbxIn = null, mbxInAt = 0, mbxInErr = '', mbxNoDirect = false, mbxSend = null, npAssign = new Set();
  const mbxOn = () => !!(tmOn() && S.mbx && S.mbx.url && S.mbx.key && tmVerified() && ['Coordinator', 'Field Partner'].includes(tmRole())); // (beta 3.2: and Team on)
  const tmTeam = (name) => (S.meta && S.meta[name] && S.meta[name].team) || null;
  const setTeam = (name, T) => { S.meta = S.meta || {}; S.meta[name] = { ...pmeta(name), team: T }; };
  const mbxTid = () => `g${Date.now().toString(36)}${mbxRid(10)}`;
  const mbxMB = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(n >= 10485760 ? 0 : 1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} bytes`);
  const pl2 = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  const dec = (u8) => new TextDecoder().decode(u8);
  function tmNameOf(email, fb) {
    const e = String(email || '').toLowerCase(), t = tmSnap();
    if (!e) return fb || '';
    if (e === tmEmail()) return (S.user && S.user.name) || e;
    const hit = t && [...(t.coordinators || []), ...(t.members || [])].find((x) => x.email === e);
    return (hit && hit.name) || fb || e;
  }
  const tmFirst = (email, fb) => String(tmNameOf(email, fb) || 'them').split(/[\s@]+/)[0];
  const tmPartners = () => (((tmSnap() || {}).members) || []).filter((m) => m.status === 'in');
  const mbxStopErr = () => { const e = new Error('stopped'); e.code = 'stop'; return e; };
  /** One call to the company mailbox, with the key; network trouble and a busy mailbox are tried again; a changed key is fetched
      from the online sheet once. beta 3.3 (QA-10): Google's limits (rate, busy, an answer that is not JSON) are tried again after
      2, 5, 10 and 20 s, whatever tries says; x (a transfer's { par }) then goes from 4 calls at once to 2, then 1. */
  const MBX_SLOW = ['rate', 'busy', 'nojson'], MBX_WAITS = [2000, 5000, 10000, 20000];
  async function mbxCall(action, body, ms, tries, x) {
    let rekeyed = false, slow = 0;
    for (let i = 0; ; i++) {
      if (!S.mbx) throw new Error(`no team mailbox on this ${DEV} (Settings → Team)`);
      try { return await mbxPost(S.mbx.url, action, { k: S.mbx.key, ...(body || {}) }, ms); }
      catch (e) {
        if (cancelFlag) throw mbxStopErr();
        if (e.code === 'key' && !rekeyed) { rekeyed = true; const k0 = S.mbx.key; await tmLoad().catch(() => null); if (S.mbx && S.mbx.key !== k0) { i--; continue; } throw e; }
        if (MBX_SLOW.includes(e.code)) {
          if (x && x.par > 1) { x.par = x.par > 2 ? 2 : 1; LOG.info('mbx.slower', { par: x.par, code: e.code }); }
          if (slow >= MBX_WAITS.length) throw e;
          LOG.info('mbx.retry', { action, code: e.code, wait: MBX_WAITS[slow] / 1000 });
          if (x && x.note) x.note(`${e.code === 'rate' ? 'Google is slowing the mailbox down' : 'Google is busy'}: trying again in ${MBX_WAITS[slow] / 1000} s`);
          await mbxSleep(MBX_WAITS[slow++]); i--; continue;
        }
        if ((e.code && !['drive', 'server'].includes(e.code)) || i >= (tries == null ? 2 : tries)) throw e;
        await mbxSleep(1200 * (i + 1));
      }
    }
  }
  /** A wait that Stop ends at once. */
  async function mbxSleep(ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (cancelFlag) throw mbxStopErr(); await sleep(Math.min(250, ms - (Date.now() - t0))); } }
  /** jobs, at most x.par at once (4; fewer after Google said it is busy: see mbxCall). */
  async function mbxPool(jobs, fn, x) {
    const X = x || { par: MBX_PAR }; let next = 0, err = null;
    const worker = async (w) => { while (!err && next < jobs.length) { if (w >= X.par) return; const j = jobs[next++]; try { await fn(j); } catch (e) { err = err || e; } } };
    await Promise.all(Array.from({ length: Math.min(MBX_PAR, jobs.length) }, (_, w) => worker(w)));
    if (err) throw err;
  }
  /** The bytes straight to Google, 4 MB at a time. true: Google has them all; 'unsure': the last answer was lost (done checks). */
  async function mbxUpDirect(box, tid, data, prog, note, x) {
    const size = data.length, s = await mbxCall('session', { box, tid, size, origin: location.origin }, undefined, undefined, x);
    const upTo = (r) => { const m = /(\d+)\s*$/.exec((r && r.headers.get('Range')) || ''); return m ? +m[1] + 1 : null; };
    let start = 0, fails = 0;
    while (start < size) {
      if (cancelFlag) throw mbxStopErr();
      const end = Math.min(size, start + MBX_CHUNK);
      let r;
      try { r = await withTimeout(fetch(s.url, { method: 'PUT', headers: { 'Content-Range': `bytes ${start}-${end - 1}/${size}` }, body: data.subarray(start, end) }), 120000, 'Google did not answer'); }
      catch (e) { // the connection dropped: ask Google how much it has, and go on from there
        if (cancelFlag) throw mbxStopErr();
        if (++fails > 3) throw e;
        let q = null;
        try { q = await withTimeout(fetch(s.url, { method: 'PUT', headers: { 'Content-Range': `bytes */${size}` } }), 30000, 'Google did not answer'); } catch (x) { q = null; }
        if (q && q.ok) return true;
        const at = q && q.status === 308 ? upTo(q) : null;
        if (at == null) { if (end >= size) return 'unsure'; throw e; }
        LOG.info('mbx.resume', { at: Math.round(at / 1024), of: Math.round(size / 1024) });
        if (note) note(`Signal dropped: carrying on from ${mbxMB(at)}`);
        start = at; prog(start / size); continue;
      }
      if (r.status === 308) { const at = upTo(r); start = at == null ? end : at; }
      else if (r.ok) { if (end < size) throw new Error('Google closed the upload early'); start = size; }
      else throw new Error(`Google answered HTTP ${r.status}`);
      prog(start / size);
    }
    return true;
  }
  /** The fallback: 2 MB pieces through the mailbox script, 4 at once (slower, but it arrives). */
  async function mbxUpPieces(box, tid, data, prog, x) {
    const n = Math.max(1, Math.ceil(data.length / MBX_PIECE)), X = x || { par: MBX_PAR };
    if (n > 999) throw new Error('the file is too big for the mailbox (over 2 GB)');
    let sent = 0;
    await mbxPool(Array.from({ length: n }, (_, i) => i), async (i) => {
      const a = i * MBX_PIECE, b = Math.min(data.length, a + MBX_PIECE);
      await mbxCall('put', { box, tid, n: i + 1, data: mbxB64(data.subarray(a, b)) }, 90000, 3, X);
      sent += b - a; prog(sent / data.length);
    }, X);
  }
  /** The screen-wide wait as a progress reporter, for sends started outside the Send screen. */
  function mbxBusyUi(label) {
    return { pack: (t, f) => busy(t, f, true), stage: (k, t) => busy(`${label} · ${t}`, null, true), prog: (f, a, b) => busy(`${label} · ${Math.round(f * 100)}% · ${mbxMB(a)} of ${mbxMB(b)}`, f, true), note: (t) => busy(`${label} · ${t}`, null, true) };
  }
  /** One transfer into box: the bytes, then the manifest (it shows in the box only once complete). { tid, how }
      ui (beta 2.1): stage(key, text), prog(frac, bytes, size), note(text); the Send screen's own, or the screen-wide wait. */
  async function mbxSendBytes(box, data, meta, label, ui0) {
    const ui = ui0 || mbxBusyUi(label), size = data.length, M = { ...meta, sha256: await mbxSha(data), size }, first = tmFirst(box);
    const prog = (f) => ui.prog(f, Math.round(f * size), size);
    const X = { par: MBX_PAR, note: ui.note }; // beta 3.3 (QA-10): this transfer's calls at once, and its "trying again" line
    let tid = mbxTid(), how = 'script';
    // beta 3.3 (QA-10): room in the mailbox's Drive first: stop with the reason when the file won't fit
    ui.stage('send', 'Checking the mailbox’s space');
    let sp = null; try { sp = await mbxCall('space', {}, 30000, 1, X); } catch (e) { if (e.code === 'stop') throw e; LOG.info('mbx.space.skip', { code: e.code || '' }); }
    if (sp && sp.limit) {
      const free = sp.limit - (sp.usage || 0), need = Math.round(size * 1.05) + 1048576;
      LOG.info('mbx.space', { freeMB: Math.round(free / 1048576), needMB: Math.round(need / 1048576) });
      if (free < need) { const e = new Error(`${mbxWhy('full')}. It has ${mbxMB(Math.max(0, free))} free and this send needs ${mbxMB(need)}`); e.code = 'full'; throw e; }
    }
    ui.stage('send', 'Sending straight to Google'); prog(0);
    if (!mbxNoDirect) {
      try {
        const r = await mbxUpDirect(box, tid, data, prog, ui.note, X);
        if (r === true) how = 'direct';
        else { // Google's last answer was lost: done() finds the file at its full size, or says it is not there
          try { ui.stage('save', `Saving in ${first}’s mailbox`); await mbxCall('done', { box, tid, meta: M, size }, 60000, undefined, X); return { tid, how: 'direct' }; }
          catch (e) { if (e.code !== 'parts') throw e; }
        }
      } catch (e) { if (e.code === 'stop' || MBX_SLOW.includes(e.code) || e.code === 'full') throw e; LOG.warn('mbx.direct', { msg: String(e.message || e).slice(0, 120) }); } // (beta 3.3: Google's limits are not a reason to switch to pieces)
      if (how !== 'direct') { mbxNoDirect = true; await mbxCall('cancel', { box, tid }).catch(() => {}); tid = mbxTid(); }
    }
    if (how !== 'direct') { ui.stage('send', 'Sending through the mailbox script (slower)'); prog(0); await mbxUpPieces(box, tid, data, prog, X); }
    ui.stage('save', `Saving in ${first}’s mailbox`);
    await mbxCall('done', { box, tid, meta: M, size }, 60000, undefined, X);
    return { tid, how };
  }
  /** A transfer back from the mailbox: 2 MB ranges, 4 at once, checked against the sender's SHA-256. */
  let mbxFake = null; // (tests: an item put in the list with its file, with no mailbox behind it: mbxTestHooks.fake)
  async function mbxDownload(it, prog, onCheck) {
    if (mbxFake && mbxFake.has(it.tid)) { if (onCheck) onCheck(); return mbxFake.get(it.tid); }
    const parts = (it.parts || []).slice().sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const total = parts.reduce((t, p) => t + Number(p.size || 0), 0);
    if (!total || (it.size && total !== it.size)) throw new Error('the file in the mailbox is not complete');
    const jobs = []; let off = 0;
    parts.forEach((p) => { const sz = Number(p.size); for (let a = 0; a < sz; a += MBX_PIECE) jobs.push({ id: p.id, a, b: Math.min(sz, a + MBX_PIECE) - 1, at: off + a }); off += sz; });
    const out = new Uint8Array(total); let got = 0;
    const X = { par: MBX_PAR }; // beta 3.3 (QA-10): 4 at once, fewer once Google says it is busy
    prog(0, 0, total, X);
    await mbxPool(jobs, async (j) => {
      if (cancelFlag) throw mbxStopErr();
      const g = await mbxCall('get', { id: j.id, start: j.a, end: j.b }, 90000, 3, X), u = b64ToBytes(g.data);
      if (u.length !== j.b - j.a + 1) throw new Error('a piece came back the wrong size: try again');
      out.set(u, j.at); got += u.length; prog(got / total, got, total, X);
    }, X);
    if (onCheck) onCheck();
    if (it.meta && it.meta.sha256 && (await mbxSha(out)) !== it.meta.sha256) throw new Error('the file arrived damaged: try again');
    return out;
  }
  /** What every transfer says about itself (≤ 8 KB: the mailbox lists it without opening the file). */
  const mbxMeta = (kind, name, to, x) => ({ v: 1, kind, tk: (tmTeam(name) || {}).tk || '', project: name, from: tmEmail(), fromName: (S.user && S.user.name) || tmEmail(), fromRole: tmRole(), to, at: new Date().toISOString(), ...(x || {}) });
  function mbxOutAdd(o) { S.mbxOut = [o, ...(S.mbxOut || []).filter((x) => x.tid !== o.tid)].slice(0, 80); persist(); }
  /** A send that will not arrive (taken back, not picked up in 7 days, not sent): the next one to that person is the whole project. */
  function mbxGap(o) {
    if (!o || !['task', 'update'].includes(o.kind)) return;
    const name = mbxLocalByTk(o.tk) || (allProjects().includes(o.project) ? o.project : ''); if (!name) return;
    const T = tmTeam(name); if (!T || !T.sent || !T.sent[o.to]) return;
    setTeam(name, { ...T, sent: { ...T.sent, [o.to]: { ...T.sent[o.to], gap: true } } }); persist();
  }
  const mbxLocalByTk = (tk) => (tk ? allProjects().find((n) => (tmTeam(n) || {}).tk === tk) || '' : '');
  /** The changes of a project since a time (what changed since the last send, said by the team mailbox). */
  function mbxChanges(name, since, who) {
    const m = pmeta(name), all = points.filter((p) => p.project === name);
    const E = (who && ((tmTeam(name) || {}).echo || {})[who]) || null; // beta 2.1: what came from that person, unchanged since, does not go back
    const echo = (p) => !!(E && E.p && E.p[p.id] && E.p[p.id] === String(p.updated || p.created || ''));
    const ch = since ? all.filter((p) => String(p.updated || p.created || '') > since && !echo(p)) : all;
    const gone = since ? Object.entries(m.gone || {}).filter(([id, t]) => t > since && !(E && E.g && E.g[id] === t)).length : 0;
    const route = !!(since && ((m.linksAt && m.linksAt > since && !(E && E.l && E.l === m.linksAt)) || (m.xcAt && m.xcAt > since))), nNew = since ? ch.filter((p) => String(p.created || '') > since).length : 0; // ((stage 11, existing cable) an existing cable changed since: the route goes, as Share's)
    return { all, ch, gone, route, nNew, nph: new Set(ch.flatMap(allPids)).size, cef: since && cefHooks.changed ? cefHooks.changed(name, since) : 0, spl: since && splHooks.changed ? splHooks.changed(name, since) : 0, drw: since ? drwSince(name, since) : 0 }; // (v2.44: + the CEF plans saved since; beta 4.6: the splicing details) ((beta 7.24, Drawing edits shared) the Drawing's edits made since)
  }
  async function mbxBytes(name, U, ref, say) { const blob = await bundleZip([name], { update: U, ref, say }); return new Uint8Array(await blob.arrayBuffer()); }
  /** The coordinator sends the project to each field partner. To one who has not got it (or missed a send): the whole project
      with its KMZ reference (a task). To one who has, with what = 'delta' (beta 2.1, the default): only the changes since the
      last send to that partner, with the KMZ reference when it changed since. opt: { what, ui, of } */
  async function mbxSendTask(name, emails, note, opt) {
    const o = opt || {}, me = tmEmail(), at = new Date().toISOString();
    let T = tmTeam(name) || {};
    T = { ...T, role: 'co', tk: T.tk || uid(), by: T.by || me, byName: T.byName || (S.user && S.user.name) || me, to: [...new Set([...(T.to || []), ...emails])], names: { ...(T.names || {}), ...Object.fromEntries(emails.map((e) => [e, tmNameOf(e)])) }, accepted: null };
    setTeam(name, T); S.meta[name] = { ...pmeta(name), phSet: phMine() }; persist(); // beta 3.5: photos per pin and in documents, for his field partners' phones
    cancelFlag = false;
    const all = points.filter((p) => p.project === name), nph = new Set(all.flatMap(allPids)).size, ref = refInfo(name);
    let whole = null; // the whole project's bytes: made once, for every partner who gets it whole
    const done = [], bad = [];
    for (let i = 0; i < emails.length; i++) {
      const to = emails[i], led = (tmTeam(name).sent || {})[to] || {}, n = (led.n || 0) + 1, first = tmFirst(to);
      const of = emails.length > 1 ? ` · ${first} (${i + 1} of ${emails.length})` : '';
      const ui = o.ui ? o.ui(of) : mbxBusyUi(`Sending to ${first}`);
      /* ((beta 7.57, no merge) always the whole project: a file of only the changes cannot be opened without putting two copies together) */
      let bytes, meta, kind;
      try {
        if (!whole) whole = await mbxBytes(name, { n: 1, full: true, since: '', at, pts: null, route: true, sender: `mbx:${me}`, nGone: Object.keys(pmeta(name).gone || {}).length }, true, (t, f) => ui.pack(t, f));
        bytes = whole; kind = mbxHasIt(name, to) ? 'update' : 'task'; meta = mbxMeta(kind, name, to, { n, full: true, note: note || '', recs: all.length, photos: nph, ref: !!ref, ...(kind === 'update' ? { by: T.by, byName: T.byName } : {}) }); // (to a partner who has it: an update, the whole project again; they choose Replace or Keep both)
        const r = await mbxSendBytes(to, bytes, meta, `Sending to ${first}`, ui);
        const T2 = tmTeam(name); setTeam(name, { ...T2, sent: { ...(T2.sent || {}), [to]: { n, at } } });
        (S.mbxOut || []).filter((x) => x.to === to && x.tk === T.tk && x.st === 'waiting' && ['task', 'update'].includes(x.kind) && !/^x/.test(x.tid)).forEach((x) => { // the whole project replaces what still waits for them
          x.st = 'replaced'; x.stAt = at; mbxCall('cancel', { box: to, tid: x.tid }).catch(() => {});
        });
        mbxOutAdd({ tid: r.tid, to, toName: tmNameOf(to), kind, project: name, tk: T.tk, n, full: true, size: bytes.length, at, st: 'waiting', stAt: at, how: r.how, note: note || '', recs: meta.recs });
        done.push(to); LOG.info(kind === 'update' ? 'mbx.co.update' : 'mbx.task', { n, mb: +(bytes.length / 1048576).toFixed(2), how: r.how, recs: meta.recs });
      } catch (e) {
        if (e.code === 'stop') { busy(false); return { done, bad: emails.filter((x) => !done.includes(x)), stopped: true }; }
        bad.push([to, e.message || String(e)]); LOG.warn('mbx.task.fail', { code: e.code || '', msg: String(e.message || e).slice(0, 120) });
        mbxOutAdd({ tid: `x${mbxRid(10)}`, to, toName: tmNameOf(to), kind: kind || 'task', project: name, tk: T.tk, n, full: true, size: bytes ? bytes.length : 0, at, st: 'failed', stAt: at, why: String(e.message || e).slice(0, 120), note: note || '' });
      }
    }
    persist(); busy(false);
    return { done, bad };
  }
  function mbxSaidSent(r, name) {
    const nm = (x) => tmFirst(x);
    if (r.stopped) toast('Stopped: not sent.');
    else if (r.done.length) toast(`“${name}” sent to ${r.done.map(nm).join(' and ')}${r.bad.length ? `; not to ${r.bad.map(([e]) => nm(e)).join(', ')} (${r.bad[0][1]})` : ''}.`, 6000);
    else if (r.bad.length) toast(`Not sent: ${r.bad[0][1]}. Try again from the project (Send).`, 7000);
  }
  /** A small message (fixes, accepted, a note): all of it is in the manifest; the file is a stub. */
  async function mbxSendSmall(kind, name, to, x, label, ui, body) {
    const at = new Date().toISOString(), meta = mbxMeta(kind, name, to, x);
    const r = await mbxSendBytes(to, new TextEncoder().encode(JSON.stringify(body || { kind, at })), meta, label, ui);
    mbxOutAdd({ tid: r.tid, to, toName: tmNameOf(to), kind, project: name, tk: meta.tk, size: 0, at, st: 'waiting', stAt: at, note: (x && x.note) || '' });
    LOG.info('mbx.small', { kind });
    return r;
  }

  /* ---- the Send sheet: a field partner to a coordinator (only the changes, or the whole project), a coordinator to his field
     partners (the task), or a coordinator asking for fixes (a note) ---- */
  function mbxModeOf(name) { const T = tmTeam(name); return T && T.role === 'fp' ? 'fp' : T && T.role === 'co' ? 'co' : tmRole() === 'Coordinator' ? 'co' : 'fp'; }
  function mbxCoordList(name) {
    const t = tmSnap() || {}, T = tmTeam(name) || {}, mine = new Set((t.myTeams || []).filter((x) => x.status === 'in').map((x) => x.coordinator));
    return (t.coordinators || []).filter((c) => c.email !== tmEmail()).map((c) => ({ email: c.email, name: c.name || c.email,
      why: c.email === T.by ? 'sent you this task' : mine.has(c.email) ? 'your team' : 'another coordinator of your company: takes it over if yours is away' }))
      .sort((a, b) => (a.email === T.by ? -1 : b.email === T.by ? 1 : 0) || (mine.has(b.email) - mine.has(a.email)));
  }
  function openMbxSend(name, mode) {
    if (!permGate('kmz', 'mailbox')) return; // (beta 7.16, Permissions) the team mailbox goes with KMZ export
    const T = tmTeam(name) || {};
    mbxSend = { name, mode: mode || mbxModeOf(name), to: new Set(), what: '' };
    const s = mbxSend;
    if (s.mode === 'fp') { const L = mbxCoordList(name), d = (T.to && T.to[0]) || T.by || (L[0] && L[0].email); if (d && L.some((c) => c.email === d)) s.to.add(d); }
    else if (s.mode === 'co') (T.to || []).filter((e) => tmPartners().some((m) => m.email === e)).forEach((e) => s.to.add(e));
    else (T.to || []).forEach((e) => s.to.add(e)); // fix: the field partners of this project
    $('mbxSendT').textContent = s.mode === 'fix' ? `Ask for fixes · “${name}”` : `Send “${name}”`;
    /** @type {HTMLTextAreaElement} */ ($('mbxNote')).value = '';
    $('mbxNoteLbl').textContent = s.mode === 'fix' ? 'WHAT TO FIX' : 'NOTE (optional)';
    /** @type {HTMLTextAreaElement} */ ($('mbxNote')).placeholder = s.mode === 'fix' ? 'For example: CC-1007 owner name; CC-1011 clamp size' : 'Optional';
    $('mbxSendErr').hidden = true;
    mbxProgShow(false);
    openSheet('mbxSendSheet'); renderMbxSend();
  }
  /** beta 2.1: this field partner has the project: downloaded the task, or sent an update of it (only the changes can go to them). */
  function mbxHasIt(name, email) {
    if ((pmeta(name).recv || {})[`mbx:${email}`]) return true;
    const T = tmTeam(name) || {}, o = (S.mbxOut || []).find((x) => x.kind === 'task' && x.to === email && ((T.tk && x.tk === T.tk) || x.project === name) && x.st !== 'failed');
    return !!o && o.st === 'picked';
  }
  function mbxWhatFor(name, to) {
    const T = tmTeam(name) || {}, led = (T.sent || {})[to], since = led && !led.gap ? led.at : '';
    return { led, since, c: mbxChanges(name, since, to) };
  }
  function renderMbxSend() {
    const s = mbxSend; if (!s) return;
    const name = s.name, T = tmTeam(name) || {}, box = $('mbxTo'); box.innerHTML = '';
    const row = (type, email, title, sub, on) => {
      const l = document.createElement('label'), cb = document.createElement('input'); cb.type = type; cb.name = 'mbxTo'; cb.checked = on; cb.value = email;
      cb.addEventListener('change', () => { if (type === 'radio') s.to = new Set([email]); else if (cb.checked) s.to.add(email); else s.to.delete(email); s.what = ''; renderMbxSend(); });
      const d = document.createElement('div'), b = document.createElement('b'); b.textContent = title; const sp = document.createElement('span'); sp.className = 's'; sp.textContent = sub; d.append(b, sp); l.append(cb, d); box.appendChild(l);
    };
    if (s.mode === 'fp') {
      const L = mbxCoordList(name);
      L.forEach((c) => row('radio', c.email, c.name, c.why, s.to.has(c.email)));
      if (!L.length) box.innerHTML = '<p class="hint" style="margin:0">No coordinator in your company yet.</p>';
    } else {
      const P = s.mode === 'fix' ? (T.to || []).map((e) => ({ email: e, name: tmNameOf(e, (T.names || {})[e]) })) : tmPartners().map((m) => ({ email: m.email, name: m.name || m.email }));
      P.forEach((m) => { const st = mbxTaskState(name, m.email); row('checkbox', m.email, m.name, s.mode === 'fix' ? st : (T.to || []).includes(m.email) ? `has this project · ${st}` : 'Field partner in your team', s.to.has(m.email)); });
      if (!P.length) box.innerHTML = `<p class="hint" style="margin:0">${s.mode === 'fix' ? 'Nobody has this project from you yet.' : 'No field partner in your team yet: they ask to join from their phones (Settings → Team).'}</p>`;
    }
    const wb = $('mbxWhat'); wb.innerHTML = '';
    const changesText = (c, led, since) => [c.ch.length - c.nNew && `${pl2(c.ch.length - c.nNew, 'record')} changed`, c.nNew && `${c.nNew} new`, c.gone && `${c.gone} deleted`, c.route && 'the route', c.cef && 'the CEF plan', c.spl && 'the splicing details', c.drw && `the Drawing (${pl2(c.drw, 'edit')})`, c.nph && pl2(c.nph, 'photo')].filter(Boolean).join(' · '); // ((beta 7.24, Drawing edits shared))
    let info = ''; const whatOn = false; // ((beta 7.57, no merge) “Only the changes / The whole project” is no longer asked)
    if (s.mode === 'fp' && s.to.size) { // ((beta 7.57, no merge) always the whole project: nothing to choose)
      const to = [...s.to][0], W = mbxWhatFor(name, to), c = W.c, first = tmFirst(to), nAns = fxAnswers(name).length; // beta 3: the fix answers go with it
      s.what = 'full';
      const since = W.since ? [changesText(c), nAns && `${nAns === 1 ? '1 fix answer' : `${nAns} fix answers`}`].filter(Boolean).join(' · ') : '';
      info = `The whole project goes to ${first}: ${pl2(c.all.length, 'record')} · ${pl2(projPhotos(name), 'photo')}.${W.since ? ` Since ${W.led.n ? `update ${W.led.n}` : 'the task arrived'} (${fmtTime(W.since)}): ${since || 'nothing changed'}.` : ''} ${first} chooses: replace their copy with yours, or keep both. Nothing is put together.`;
    } else if (s.mode === 'co' && s.to.size) {
      const sel = [...s.to], has = sel.filter((e) => mbxHasIt(name, e)), fresh = sel.filter((e) => !has.includes(e)), ref = refInfo(name);
      s.what = 'full';
      const waitT = fresh.filter((e) => (S.mbxOut || []).some((x) => x.to === e && x.tk === T.tk && x.st === 'waiting'));
      info = [`The whole project: ${pl2(points.filter((p) => p.project === name).length, 'record')} · ${pl2(projPhotos(name), 'photo')}${ref ? ' · the KMZ reference' : ''}.`,
        fresh.length && `${fresh.map((e) => tmFirst(e)).join(' and ')} ${fresh.length === 1 ? 'has' : 'have'} not ${waitT.length ? 'downloaded' : 'got'} it yet${waitT.length ? ': this one takes the place of the one still waiting' : ''}.`,
        has.length && `${has.map((e) => tmFirst(e)).join(' and ')} ${has.length === 1 ? 'has' : 'have'} it: ${has.length === 1 ? 'they choose' : 'each chooses'} to replace their copy with yours, or to keep both. Nothing is put together.`].filter(Boolean).join(' ');
    } else if (s.mode === 'fix') info = 'A short note through the mailbox. Their phone shows it on the project until they send again.';
    $('mbxWhatBox').hidden = !whatOn;
    $('mbxSendInfo').textContent = info;
    const go = $('mbxGo'), n = s.to.size;
    go.disabled = !n || ((s.mode === 'fp' || whatOn) && !s.what);
    go.textContent = s.mode === 'fix' ? (n === 1 ? `Send to ${tmFirst([...s.to][0])}` : 'Send') : s.mode === 'co' ? (n > 1 ? `Send to ${n} field partners` : n ? `Send to ${tmFirst([...s.to][0])}` : 'Send') : n ? `Send to ${tmFirst([...s.to][0])}` : 'Send';
  }
  /* beta 2.1: the Send screen shows the send itself: a percentage, the MB, one line of what it is doing, the stages, Cancel */
  const MBX_STAGES = [['pack', 'Packing'], ['send', 'Sending'], ['save', 'Saving in the mailbox'], ['sent', 'Sent']];
  function mbxProgShow(on) {
    $('mbxProg').hidden = !on; $('mbxSendFoot').hidden = on;
    $('mbxSendSheet').querySelectorAll('.body input, .body textarea').forEach((x) => { x.disabled = on; });
    if (!on) renderMbxSend();
  }
  function mbxSheetUi(prefix) {
    let cur = 'pack', nt = '', ntAt = 0; // a note (the signal dropped) stays readable for a few seconds
    const steps = () => { const i = MBX_STAGES.findIndex(([k]) => k === cur); $('mbxSteps').innerHTML = MBX_STAGES.map(([k, t], j) => `<span class="${j < i ? 'done' : j === i ? 'on' : ''}">${t}</span>`).join(''); };
    const pct = (f) => { $('mbxPct').textContent = `${Math.round(f * 100)}%`; $('mbxBar').style.width = `${Math.round(f * 1000) / 10}%`; };
    return {
      pack: (t, f) => { cur = 'pack'; $('mbxLine').textContent = `${String(t).replace(/^Packing photos (\d+) \/ (\d+)$/, 'Packing the photos: $1 of $2')}${prefix || ''}`; $('mbxSub').textContent = ''; if (f != null) pct(f * 0.1); steps(); },
      stage: (k, t) => { cur = k; $('mbxLine').textContent = `${t}${prefix || ''}`; if (k === 'save') { pct(1); $('mbxSub').textContent = 'It shows for them once it is complete'; } steps(); },
      prog: (f, a, b) => { pct(f); $('mbxSub').textContent = `${mbxMB(a)} of ${mbxMB(b)}${mbxNoDirect ? ' · 2 MB pieces' : ' · 4 MB pieces'}${Date.now() - ntAt < 5000 ? ` · ${nt}` : ''}`; },
      note: (t) => { nt = t; ntAt = Date.now(); $('mbxSub').textContent = t; },
    };
  }
  function mbxProgStart(text) {
    $('mbxPct').textContent = '0%'; $('mbxBar').style.width = '0'; $('mbxLine').textContent = text; $('mbxSub').textContent = ''; $('mbxSteps').innerHTML = '';
    $('mbxProgIco').className = 'mbxspin'; $('mbxProgIco').textContent = ''; $('mbxProgActs').innerHTML = '<button class="btn sm" type="button" id="mbxStop">Cancel</button>';
    mbxProgShow(true);
  }
  function mbxProgEnd(ok, line, sub) {
    $('mbxProgIco').className = ok ? 'mbxtick' : 'mbxfail'; $('mbxProgIco').textContent = ok ? '✓' : '!';
    $('mbxLine').textContent = line; $('mbxSub').textContent = sub || '';
    if (ok) { $('mbxPct').textContent = '100%'; $('mbxBar').style.width = '100%'; $('mbxSteps').innerHTML = MBX_STAGES.map(([, t]) => `<span class="done">${t}</span>`).join(''); }
    $('mbxProgActs').innerHTML = ok ? '<button class="btn sm primary" type="button" id="mbxDone">Done</button>' : '<button class="btn sm" type="button" id="mbxBack">Back</button>';
  }
  $('mbxProgActs').addEventListener('click', (ev) => {
    if (ev.target.closest('#mbxStop')) { cancelFlag = true; $('mbxLine').textContent = 'Stopping…'; }
    else if (ev.target.closest('#mbxDone')) { mbxSend = null; closeSheet().then(() => renderProjects()); }
    else if (ev.target.closest('#mbxBack')) mbxProgShow(false);
  });
  $('mbxSendCancel').addEventListener('click', () => { mbxSend = null; closeSheet(); });
  $('mbxGo').addEventListener('click', () => guard(async () => {
    const s = mbxSend; if (!s || !s.to.size) return;
    const note = /** @type {HTMLTextAreaElement} */ ($('mbxNote')).value.trim().slice(0, 600), name = s.name;
    if (s.mode === 'fix' && !note) { $('mbxSendErr').textContent = 'Write what to fix.'; $('mbxSendErr').hidden = false; return; }
    if (navigator.onLine === false) { toast('No internet: try again with signal.'); return; }
    if (!mbxOn()) { toast(`The team mailbox is not on this ${DEV} (Settings → Team).`); return; }
    $('mbxSendErr').hidden = true; cancelFlag = false;
    const fail = (e) => { LOG.warn('mbx.send.fail', { code: e.code || '', msg: String(e.message || e).slice(0, 120) }); if (e.code === 'stop') { mbxProgShow(false); toast('Stopped: not sent.'); } else mbxProgEnd(false, `Not sent: ${e.message || e}`, `Your copy is on this ${DEV}: try again with Back, then Send.`); };
    if (s.mode === 'co') {
      mbxProgStart('Packing…');
      const r = await mbxSendTask(name, [...s.to], note, { ui: (of) => mbxSheetUi(of) });
      if (r.stopped) { mbxProgShow(false); toast('Stopped: not sent.'); return; }
      if (!r.done.length) { mbxProgEnd(false, `Not sent: ${r.bad.length ? r.bad[0][1] : 'no answer'}`, `Your copy is on this ${DEV}: try again with Back, then Send.`); return; }
      const who = r.done.map((x) => tmFirst(x)).join(' and ');
      mbxProgEnd(true, `Sent to ${who}. Waiting for ${r.done.length === 1 ? 'the download' : 'their downloads'}.`, `${tmWhen(new Date().toISOString())}${r.bad.length ? ` · not to ${r.bad.map(([e]) => tmFirst(e)).join(', ')} (${r.bad[0][1]})` : ''} · under Sent by you`);
      mbxSaidSent(r, name); return;
    }
    if (s.mode === 'fix') {
      mbxProgStart('Sending the note…'); const ok = [];
      try { for (const to of s.to) { await mbxSendSmall('fix', name, to, { note }, `Sending to ${tmFirst(to)}`, mbxSheetUi(s.to.size > 1 ? ` · ${tmFirst(to)}` : '')); ok.push(to); } }
      catch (e) { if (!ok.length) { fail(e); return; } }
      const T = tmTeam(name) || {}; setTeam(name, { ...T, accepted: null, fixAsked: { at: new Date().toISOString(), note } }); persist();
      mbxProgEnd(true, `Sent back for fixes to ${ok.map((x) => tmFirst(x)).join(' and ')}.`, tmWhen(new Date().toISOString()));
      toast(`Sent back for fixes to ${ok.map((x) => tmFirst(x)).join(' and ')}.`, 5000); return;
    }
    // a field partner: to one coordinator, the whole project
    const to = [...s.to][0], ui = { ...mbxSheetUi(''), start: (t) => mbxProgStart(t) };
    let r;
    try { r = await mbxSendFpUpdate(name, to, true, note, ui); } catch (e) { fail(e); return; }
    mbxProgEnd(true, `Sent to ${r.first}. Waiting for the download.`, `${r.full ? `The whole project (update ${r.n})` : `Update ${r.n}`} · ${pl2(r.recs, 'record')}${r.gone ? `, ${r.gone} deleted` : ''} · ${mbxMB(r.size)}${r.how === 'script' ? ' · through the mailbox script' : ''}`);
    toast(`${r.full ? `The whole project (update ${r.n})` : `Update ${r.n}`} sent to ${r.first}: ${pl2(r.recs, 'record')}${r.gone ? `, ${r.gone} deleted` : ''} · ${mbxMB(r.size)}${r.how === 'script' ? ' · through the mailbox script' : ''}.`, 6000);
  }, 'Not sent'));

  /** A field partner's update to his coordinator: only the changes since his last send (or the whole project), with the fix answers
      not sent yet. ui: the Send screen's (with start(text)) or the screen-wide wait. Throws when not sent (a failed send is listed
      under Sent by you). beta 3.4: the Send screen and Sync both send this way. */
  async function mbxSendFpUpdate(name, to, full0, note, ui) {
    const W = mbxWhatFor(name, to), full = true || full0, at = new Date().toISOString(), me = tmEmail(), first = tmFirst(to); // ((beta 7.57, no merge) always the whole project)
    let T = tmTeam(name) || {};
    if (!T.tk) T = { ...T, role: 'fp', tk: uid(), by: T.by || to, byName: T.byName || tmNameOf(to) }; // his own project, sent to a coordinator for the first time
    setTeam(name, T); persist();
    const c = W.c, n = ((W.led && W.led.n) || 0) + 1, gone = full ? Object.keys(pmeta(name).gone || {}).length : c.gone;
    const fxAns = fxAnswers(name); // beta 3: the fix answers not sent yet
    const U = { n, full, since: full ? '' : W.since, at, pts: full ? null : c.ch, route: full || c.route, sender: `mbx:${me}`, nGone: gone, fixAns: fxAns };
    const recs = full ? c.all.length : c.ch.length, photos = full ? projPhotos(name) : c.nph;
    if (ui.start) ui.start(`Packing ${pl2(recs, 'record')} and ${pl2(photos, 'photo')}…`);
    let bytes, r;
    try {
      bytes = await mbxBytes(name, U, false, (t, f) => ui.pack(t, f));
      const meta = mbxMeta('update', name, to, { n, full, note: note || '', recs, photos, gone, route: !!U.route, by: T.by || to, byName: T.byName || '', ...(fxAns.length ? { fixAns: fxAns.length } : {}) });
      r = await mbxSendBytes(to, bytes, meta, `Sending to ${first}`, ui);
    } catch (e) {
      if (e.code !== 'stop') mbxOutAdd({ tid: `x${mbxRid(10)}`, to, toName: tmNameOf(to), kind: 'update', project: name, tk: T.tk, n, full, size: bytes ? bytes.length : 0, at, st: 'failed', stAt: at, why: String(e.message || e).slice(0, 120) });
      throw e;
    }
    const T2 = tmTeam(name) || {};
    setTeam(name, { ...T2, to: [to], fix: null, sent: { ...(T2.sent || {}), [to]: { n, at } } });
    fxMarkSent(name, fxAns);
    mbxOutAdd({ tid: r.tid, to, toName: tmNameOf(to), kind: 'update', project: name, tk: T.tk, n, full, size: bytes.length, at, st: 'waiting', stAt: at, how: r.how, recs, note: note || '' });
    LOG.info('mbx.update', { n, full, mb: +(bytes.length / 1048576).toFixed(2), how: r.how, recs, gone });
    return { n, full, recs, gone, size: bytes.length, how: r.how, first, ans: fxAns.length };
  }

  /* ---- beta 3.4: Sync brings in and sends ---- */
  let MBX_AUTO_BIG = 20 * 1048576; // (2.44.13: no longer a limit; kept for the tests' hook)
  /** The project on this phone that a mailbox item is for ('' when none). */
  function mbxHereFor(M) {
    const byTk = mbxLocalByTk(M.tk); if (byTk) return byTk;
    if (!allProjects().includes(M.project)) return '';
    const T = tmTeam(M.project); return T && (!T.tk || !M.tk || T.tk === M.tk) ? M.project : '';
  }
  /** What Sync brings in by itself: updates, fix lists, answers (with the updates), Accept and notes for a project already on this
      phone. A new task (the first notice of a survey) stays in the mailbox for Download, and so does an update that came after you
      accepted (it asks first). 2.44.13: an update of any size comes in on mobile data (LTE) too: it no longer waits for Wi-Fi. */
  function mbxAutoOk(it) {
    const M = (it && it.meta) || {}, here = mbxHereFor(M); if (!here) return false;
    return ['fix', 'accept', 'note'].includes(M.kind); // ((beta 7.57, no merge) a task or an update is a whole project: it waits in the mailbox until you open it and choose Replace or Keep both. Never by Sync alone)
  }
  const mbxWaitsWifi = () => false; // 2.44.13: nothing waits for Wi-Fi (it was: an update over 20 MB on mobile data)
  let mbxAutoRun = null, mbxNoAuto = false; // (mbxNoAuto: the tests of the manual path, beta 3.3's, turn Sync's bringing in off)
  /** Brings in what is listed (mbxRefresh first), one at a time, oldest first. Returns { n, said: [...], notes: [...], wifi, err }. */
  async function mbxAutoIn(o) { // (o.ownBusy: the caller shows the busy screen itself: beta 7.9, the Team mailbox's Check brings in again)
    if (!mbxOn() || navigator.onLine === false || !mbxIn || mbxNoAuto) return null;
    if (mbxAutoRun) return mbxAutoRun;
    mbxAutoRun = (async () => {
      const res = { n: 0, said: [], notes: [], wifi: 0, held: 0, err: '', ask: mbxIn.filter((it) => ['task', 'update'].includes((it.meta || {}).kind) && mbxHereFor(it.meta || {})).length }, hold = reloadBlocked(o && o.ownBusy); // (ask: projects waiting for your choice) (a record or the camera open: nothing opened under it)
      const items = mbxIn.filter(mbxAutoOk).sort((a, b) => String(a.created || '').localeCompare(String(b.created || '')));
      for (const it of items) {
        if (mbxJob && !['done', 'fail'].includes(mbxJob.stage)) break; // a download you started: the rest come at the next Sync
        if (mbxWaitsWifi(it)) { res.wifi++; continue; }
        if (hold && ['task', 'update'].includes((it.meta || {}).kind)) { res.held++; continue; }
        try {
          const r = await mbxOpenItem(it.tid, true);
          if (r) { res.n++; if (r.said) res.said.push(r.said); if (r.note) res.notes.push(`${tmFirst(it.meta.from, it.meta.fromName)}: “${String(r.note).slice(0, 160)}”`); }
        } catch (e) { res.err = e.message || String(e); mbxJob = null; LOG.warn('mbx.auto.fail', { kind: (it.meta || {}).kind, msg: String(e.message || e).slice(0, 120) }); }
      }
      LOG.info('mbx.auto', { n: res.n, wifi: res.wifi, err: !!res.err });
      return res;
    })();
    try { return await mbxAutoRun; } finally { mbxAutoRun = null; if (!$('projects').hidden) renderProjects(); else mbxMarks(); }
  }
  /** What a field partner's project has to send: changes since his last send (or since the task came), or fix answers. */
  function mbxFpHas(name) {
    const T = tmTeam(name) || {}, to = (T.to && T.to[0]) || T.by; if (!to) return null;
    const W = mbxWhatFor(name, to), c = W.since ? W.c : mbxChanges(name, T.got || '', to), ans = fxAnswers(name).length;
    return c.ch.length || c.gone || c.route || c.cef || c.spl || c.drw || ans ? { to, recs: c.ch.length, ans } : null;
  }
  /** beta 3.4: Sync sends a field partner's work: for each of his team projects (not accepted, or opened again for fixes), only the
      changes since his last send, with his fix answers. Returns { n, said: [...], err }. */
  async function mbxAutoSend() {
    if (!mbxOn() || navigator.onLine === false || tmRole() !== 'Field Partner' || mbxNoAuto) return null;
    if (!permOk('kmz')) { LOG.info('perm.refused', { k: 'kmz', how: 'mailbox.auto' }); return null; } // (beta 7.16, Permissions) nothing sent by itself at Sync (Send says why)
    const res = { n: 0, said: [], err: '', wait: [] };
    for (const name of allProjects()) { // ((beta 7.57, no merge) a send is the whole project now, photos and all: not at every Sync by itself. Sync says which projects have work not sent)
      const T = tmTeam(name);
      if (!T || T.role !== 'fp' || !T.by || T.leftAt || (T.accepted && !T.reopen) || pmeta(name).sample) continue;
      const h = mbxFpHas(name); if (h) res.wait.push({ name, to: h.to });
    }
    if (res.wait.length) LOG.info('mbx.autosend.wait', { n: res.wait.length });
    return res;
  }
  /** The team mailbox checked, and what is for projects here brought in (the mailbox's Check, Projects, the start). */
  async function mbxCheck(o) { const ok = await mbxRefresh(); const a = ok ? await mbxAutoIn(o) : null; if (a && a.n) await mbxRefresh(); return { ok, a }; }
  const mbxAutoSay = (a, s) => [a && a.n ? `brought in: ${a.said.join('; ')}` : '', a && a.ask ? `${pl2(a.ask, 'project')} from your team waiting in Projects: open ${a.ask === 1 ? 'it' : 'each'} and choose Replace or Keep both` : '',
    s && s.wait && s.wait.length ? `not sent yet: your work on ${s.wait.slice(0, 3).map((w) => `“${w.name}”`).join(', ')}${s.wait.length > 3 ? ` and ${s.wait.length - 3} more` : ''} (Projects → Send to ${tmFirst(s.wait[0].to)})` : '', a && a.wifi ? `${pl2(a.wifi, 'big update')} waiting for Wi-Fi (Projects → Get it now)` : '',
    a && a.held ? `${pl2(a.held, 'update')} at the next Sync (a record was open)` : '', a && a.err ? `not brought in: ${a.err}` : '', s && s.err ? `not sent: ${s.err}` : ''].filter(Boolean).join(' · ');

  /* ---- receiving: the inbox on the Projects screen ---- */
  /** Where a received project goes on this phone: the one with its task key, the same project by name, or a new name. */
  function mbxLocalFor(M, meta) {
    const byTk = mbxLocalByTk(M.tk); if (byTk) return { name: byTk, here: true };
    const nm = String(M.project || meta.project || 'Project').slice(0, 100);
    if (!allProjects().includes(nm)) return { name: nm, here: false };
    const T0 = tmTeam(nm), same = meta.points.some((p) => points.some((x) => x.id === p.id && x.project === nm));
    if (same && !(T0 && T0.tk && M.tk && T0.tk !== M.tk)) return { name: nm, here: true };
    const who = tmFirst(M.from, M.fromName); let k = 2, n2 = `${nm} (${who})`;
    while (allProjects().includes(n2)) n2 = `${nm} (${who} ${k++})`;
    return { name: n2, here: false };
  }
  /** The KMZ reference that came with a task: kept as this project's reference (as Projects → KMZ does). */
  async function mbxRefIn(z, proj) {
    const raw = await z.get('ref.json'); if (!raw) return false;
    let R = null; try { R = JSON.parse(dec(raw)); } catch (e) { R = null; }
    if (!R || !R.geo || !Array.isArray(R.geo.points)) return false;
    const old = refInfo(proj);
    if (old && old.name === R.name && old.at === R.at) return false; // the same KMZ as before
    const id = uid(); await dbPut('packs', { k: refKey(id), geo: R.geo });
    if (old) await dbDel('packs', refKey(old.id)).catch(() => {});
    S.refs = { ...(S.refs || {}), [proj]: { id, name: String(R.name || 'reference').slice(0, 120), at: R.at || new Date().toISOString(), n: R.n || {} } };
    S.refHidden = { ...(S.refHidden || {}), [proj]: refAsp(proj) };
    if (refFor === proj) { refGeo = null; refFor = null; }
    persist(); return true;
  }
  async function mbxPicked(tid) {
    if (mbxFake && mbxFake.has(tid)) { mbxFake.delete(tid); mbxIn = (mbxIn || []).filter((x) => x.tid !== tid); return; }
    try { await mbxCall('picked', { box: tmEmail(), tid }); } catch (e) { LOG.warn('mbx.picked.fail', { code: e.code || '' }); } // left there: the clean-up takes it after 7 days ((beta 7.57, no merge) opening it again asks again: Replace, Keep both or Cancel)
    mbxIn = (mbxIn || []).filter((x) => x.tid !== tid);
  }
  /** beta 2.1: the download in progress (or its result), shown in its inbox row and on the project's card. */
  let mbxJob = null; // { tid, stage: down | check | merge | done | fail, frac, got, total, line, sub, proj, kind }
  const MBX_DSTAGES = [['down', 'Downloading'], ['check', 'Checking'], ['merge', 'Opening'], ['done', 'Done']]; // ((beta 7.57, no merge) 'merge': the stage's old name; the project is opened as it was sent)
  function mbxJobHtml(j) {
    const i = MBX_DSTAGES.findIndex(([k]) => k === j.stage), end = j.stage === 'done' || j.stage === 'fail';
    const steps = MBX_DSTAGES.map(([k, t], x) => `<span class="${x < i || j.stage === 'done' ? 'done' : x === i ? 'on' : ''}">${k === 'done' ? (j.kind === 'task' ? 'Loaded' : 'Opened') : t}</span>`).join('');
    return `<div class="mbxjob" data-job="${tmEsc(j.tid)}"><div class="ln"><span class="${j.stage === 'done' ? 'mbxtick' : j.stage === 'fail' ? 'mbxfail' : 'mbxspin'}">${j.stage === 'done' ? '✓' : j.stage === 'fail' ? '!' : ''}</span><span class="tx">${tmEsc(j.line || '')}</span>${j.stage === 'down' ? `<span class="pct">${Math.round((j.frac || 0) * 100)}%</span>` : ''}</div>`
      + `${end ? '' : `<div class="mbxbar"><i style="width:${Math.round((j.stage === 'down' ? j.frac || 0 : 1) * 1000) / 10}%"></i></div>`}<div class="sub">${tmEsc(j.sub || '')}</div>${j.stage === 'fail' ? '' : `<div class="mbxsteps">${steps}</div>`}`
      + `<div class="acts">${end ? `${j.stage === 'done' && j.chgN ? `<button class="btn sm primary" type="button" data-jobchg="1">What changed (${j.chgN})</button>` : ''}${j.stage === 'done' ? `<button class="btn sm${j.chgN ? '' : ' primary'}" type="button" data-jobgo="1">${j.kind === 'task' ? 'Start surveying' : 'Show on the map'}</button>` : ''}<button class="btn sm" type="button" data-jobx="1">${j.stage === 'done' ? 'OK' : 'Close'}</button>` : j.stage === 'down' ? '<button class="btn sm" type="button" data-jobstop="1">Cancel</button>' : ''}</div></div>`;
  }
  function mbxJobPaint() { // only the job's own boxes: the rest of the screen stays as it is
    if (!mbxJob) return;
    const els = document.querySelectorAll('.mbxjob'); if (!els.length) { if (!$('projects').hidden) renderMbx(); return; }
    els.forEach((el) => { el.outerHTML = mbxJobHtml(mbxJob); });
  }
  document.addEventListener('click', (ev) => {
    const t = ev.target; if (!(t instanceof Element) || !t.closest('.mbxjob')) return;
    if (t.closest('[data-jobstop]')) { cancelFlag = true; if (mbxJob) { mbxJob.line = 'Stopping…'; mbxJobPaint(); } }
    else if (t.closest('[data-jobx]')) { mbxJob = null; renderProjects(); }
    else if (t.closest('[data-jobchg]')) { const p = mbxJob && mbxJob.proj; if (p) chgOpen(p); }
    else if (t.closest('[data-jobgo]')) { const p = mbxJob && mbxJob.proj; mbxJob = null; closeAll().then(() => { if (p && p === S.project) fitProject(); }); }
  });
  /** Download and check one transfer (a task or an update: a whole project), then open it as a shared file is opened: what it holds first; a project
      that is already on this phone: Replace, Keep both or Cancel ((beta 7.57, no merge) the owner: "two users' edits are never merged". Before it a
      task or an update was merged into the project, by Sync too). Or read a small one (fixes, accepted, a note; auto: Sync reads those by itself).
      A project is never opened by Sync alone: it waits in the mailbox. Cancel leaves it there. */
  async function mbxOpenItem(tid, auto) {
    const it = (mbxIn || []).find((x) => x.tid === tid); if (!it) return null;
    const M = it.meta || {}, who = M.fromName || M.from || 'a colleague', first = tmFirst(M.from, M.fromName);
    if (!['task', 'update'].includes(M.kind)) return mbxOpenSmall(it, auto);
    if (auto) return null; // (never by Sync alone)
    if (navigator.onLine === false) { toast('No internet: try again with signal.'); return null; }
    if (mbxJob && !['done', 'fail'].includes(mbxJob.stage)) { toast('One download at a time: this one starts when the other is done.', 4000); return null; }
    const onlyChanges = async () => { // (sent by an app before beta 7.57: it cannot be opened without putting two copies together)
      LOG.info('mbx.changes.refused', { n: M.n || 0 });
      const rm = await ask('Only the changes', `This update from ${who} holds only the changes of “${M.project || 'the project'}”, not the project. Changes are no longer added to a project on this ${DEV}. Ask ${first} to update G-eSAA and send the project again (Projects → Send), then open that one.`,
        [{ label: 'Remove it from the mailbox', value: true }, { label: 'Close', value: false, primary: true }]);
      mbxJob = null; if (rm) { await mbxPicked(it.tid); persist(); } renderProjects(); return null;
    };
    if (M.kind === 'update' && !M.full) return onlyChanges();
    cancelFlag = false;
    mbxJob = { tid, kind: M.kind, stage: 'down', frac: 0, line: `Downloading from ${first}`, sub: `0 of ${mbxMB(it.size || 0)}` };
    renderProjects();
    let data;
    try {
      data = await mbxDownload(it, (f, got, total, X) => { if (!mbxJob || mbxJob.tid !== tid) return; mbxJob.frac = f; const k = X ? X.par : MBX_PAR; mbxJob.sub = `${mbxMB(got)} of ${mbxMB(total)} · through the mailbox, ${k === 1 ? 'one piece at a time (Google is busy)' : `${k} pieces at once`}`; mbxJobPaint(); },
        () => { if (mbxJob) { mbxJob.stage = 'check'; mbxJob.line = 'Checking the file'; mbxJob.sub = 'Comparing it with what was sent'; mbxJobPaint(); } });
    } catch (e) {
      if (e.code === 'stop') { mbxJob = null; renderProjects(); toast('Stopped: it stays in the mailbox.'); return; }
      mbxJob = { tid, kind: M.kind, stage: 'fail', line: `Not downloaded: ${e.message || e}`, sub: 'It stays in the mailbox: try again.' }; renderProjects(); throw e;
    }
    const z = await zipReader(new Blob([data]));
    let b = null; try { b = JSON.parse(dec(await z.get('bundle.json'))); } catch (e) { b = null; }
    const raw = b && b.kind === 'bundle' && Array.isArray(b.projects) && b.projects.length === 1 ? await z.get(b.projects[0].file) : null;
    const meta = raw ? JSON.parse(dec(raw)) : null;
    if (!meta || !Array.isArray(meta.points)) { mbxJob = { tid, kind: M.kind, stage: 'fail', line: 'Not a G-eSAA project file', sub: '' }; renderProjects(); throw new Error('this is not a G-eSAA project file'); }
    if (fileNewer(b.exportedBy)) { mbxJob = null; renderProjects(); await fileLocked(b.exportedBy); return null; } // ((beta 7.57, version lock) made with a newer G-eSAA: it stays in the mailbox until this phone is updated (an older app left out what the newer one added))
    if ((b.update && b.update.full === false) || (meta.update && meta.update.full === false)) return onlyChanges(); // (the file itself says so)
    const L = mbxLocalFor(M, meta), TA = L.here ? tmTeam(L.name) : null, from = b.exportedBy || {};
    const late = M.kind === 'update' && TA && TA.role === 'co' && TA.accepted ? `\n\n⚠ You accepted “${L.name}” ${tmWhen(TA.accepted.at)}. ${first} sent update ${M.n || ''} too (it may have been sent before ${first} saw your acceptance).` : ''; // beta 3.3 (QA-09)
    const H = fileHolds(meta, { who, first, company: from.company || '', at: M.at || b.exported || it.created || '', by: from, n: M.kind === 'update' ? M.n || 0 : 0, sender: M.kind === 'update' && M.from ? `mbx:${M.from}` : '', tplHere: await tplHashHere(), cefHere: await cefHashHere(), has: (pid) => z.has(`photos/${pid}.jpg`) || z.has(`thumbs/${pid}.jpg`) });
    if (L.name !== meta.project) { meta.project = L.name; meta.points = meta.points.map((p) => ({ ...p, project: L.name })); }
    mbxJob.stage = 'check'; mbxJob.line = 'Downloaded'; mbxJob.sub = L.here ? `It is already on this ${DEV}: Replace, Keep both or Cancel` : 'What it holds'; mbxJobPaint();
    const mode = await openAsk(L.name, H, late); // ('' | 'new' | 'replace' | 'both')
    if (!mode) { mbxJob = null; renderProjects(); LOG.info('mbx.open.cancel', { kind: M.kind, n: M.n || 0, here: L.here }); toast('Nothing changed: it stays in the team mailbox.', 3500); return null; }
    if (L.here && late) LOG.info('mbx.late', { mode, n: M.n || 0 });
    mbxJob.stage = 'merge'; mbxJob.line = `${mode === 'replace' ? 'Replacing' : 'Opening'} ${L.name}${z.names.includes('ref.json') ? ' and its KMZ reference' : ''}`; mbxJob.sub = 'As it was sent: nothing is put together'; mbxJobPaint();
    const o = { quiet: true, shared: true, mode, who: first, update: { n: M.n || 1, full: true, sender: `mbx:${M.from}`, from: who, at: M.at || it.created } };
    const snap = mode === 'replace' && M.kind === 'update' ? chgSnapAll(L.name) : null; // beta 3: the project before, for what changed
    let proj;
    try { busy(mbxJob.line); proj = (await restoreMeta(z, meta, '', o)) || L.name; } catch (e) { mbxJob = { tid, kind: M.kind, stage: 'fail', line: String(e.message || e), sub: '' }; renderProjects(); throw e; } finally { busy(false); } // ((beta 7.83) what it could not do is on its row too)
    const R2 = o.result || {}, now = new Date().toISOString(), me = tmEmail(), T0 = tmTeam(proj) || {};
    const refNew = await mbxRefIn(z, proj); // (the KMZ reference that came with it)
    let chgN = 0, ans = [];
    if (mode !== 'both') { // (a copy kept beside is a project of its own: the team's task stays with the one that was here)
      if (M.kind === 'task') {
        setTeam(proj, { ...T0, role: 'fp', tk: M.tk || T0.tk || uid(), by: M.from, byName: who, to: [M.from], got: now, accepted: null,
          sent: { ...(T0.sent || {}), [M.from]: (T0.sent || {})[M.from] || { n: 0, at: now } }, ...(M.note ? { taskNote: { note: M.note, at: M.at || now } } : {}) });
      } else if (T0.role === 'fp') { // beta 2.1: the coordinator's project on a field partner's phone
        setTeam(proj, { ...T0, coUpd: { n: M.n, at: now, from: M.from, fromName: who }, ...(M.note ? { taskNote: { note: M.note, at: M.at || now } } : {}) });
      } else {
        const took = !T0.tk && M.by && M.by !== me ? { from: M.by, fromName: M.byName || tmNameOf(M.by), at: now } : T0.takenOver || null;
        setTeam(proj, { ...T0, role: T0.role || 'co', tk: M.tk || T0.tk || uid(), by: T0.by || (took ? took.from : me), byName: T0.byName || (took ? took.fromName : (S.user && S.user.name) || me),
          to: [...new Set([...(T0.to || []), M.from])], names: { ...(T0.names || {}), [M.from]: who }, ...(took ? { takenOver: took } : {}),
          ...(M.left ? { left: { ...(T0.left || {}), [M.from]: now } } : {}), ...(M.note ? { lastNote: { from: M.from, fromName: who, note: M.note, at: M.at || now } } : {}) });
      }
      chgN = snap ? chgStore(proj, snap, M, who) : 0; // beta 3: what it changed against the copy that was here
      ans = M.kind === 'update' && meta.update && Array.isArray(meta.update.fixAns) ? meta.update.fixAns : [];
      if (ans.length && (tmTeam(proj) || {}).role !== 'fp') fxApplyAnswers(proj, ans, M, who);
      { // beta 2.1: what came from them, as it is here now
        const T1 = tmTeam(proj) || {}, ec = T1.echo || {}, P = {}, mm = meta.meta || {};
        meta.points.forEach((p) => { if (p && p.id) P[p.id] = String(p.updated || p.created || ''); });
        const la = pmeta(proj).linksAt || '';
        setTeam(proj, { ...T1, echo: { ...ec, [M.from]: { p: P, g: { ...(mm.gone || {}) }, l: la && mm.linksAt === la ? la : '' } } });
      }
    }
    persist();
    await mbxPicked(it.tid);
    LOG.info('mbx.open', { kind: M.kind, n: M.n, mode, records: R2.recs == null ? meta.points.length : R2.recs, mb: +(data.length / 1048576).toFixed(2), isNew: !L.here, ref: refNew });
    const said = `${holdsLine(H)}${refNew ? ' · the KMZ reference' : ''}`;
    const ansSaid = ans.length ? ` · ${ans.length === 1 ? '1 fix answer' : `${ans.length} fix answers`} to check` : '';
    mbxJob = { tid, kind: M.kind, stage: 'done', proj, chgN, ans: ans.length, line: `${mode === 'replace' ? 'Replaced' : mode === 'both' ? 'Kept beside yours' : M.kind === 'task' ? 'Loaded' : 'Opened'}: ${proj} is open`, sub: `${said}${ansSaid} · deleted from the mailbox for good` };
    S.project = proj; persist(); renderPoles(); fitProject(); renderProjects(); // (renderPoles draws a new KMZ reference)
    toast(M.kind === 'task' && mode === 'new' ? `Task from ${first}: “${proj}” · ${said}` : `${openedSay(mode, proj, H)}${ansSaid}`, 6500, `Project ${mode === 'replace' ? 'replaced' : mode === 'both' ? 'kept beside' : 'opened'} from the team mailbox`);
    if (M.note) await ask(`${M.kind === 'task' ? 'Task' : 'Update'} from ${who}`, M.note, [{ label: 'OK', value: true, primary: true }]);
    return { kind: M.kind, proj, said, mode };
  }
  async function mbxOpenSmall(it, auto) {
    const M = it.meta || {}, who = M.fromName || M.from || 'a colleague', first = tmFirst(M.from, M.fromName), now = new Date().toISOString();
    const proj = mbxLocalByTk(M.tk) || (allProjects().includes(M.project) ? M.project : '');
    if (auto && !proj) return null; // (beta 3.4: Sync brings in only what is for a project on this phone)
    if (M.kind === 'fix' && proj && M.fixes > 0) { // beta 3: a fix list (each pole, what to do): the panel over the map
      const data = await mbxDownload(it, (f) => busy(`Downloading the fix list… ${Math.round(f * 100)}%`, f));
      let B = null; try { B = JSON.parse(dec(data)); } catch (e) { B = null; }
      busy(false);
      if (!B || !Array.isArray(B.items)) throw new Error('the fix list could not be read: ask for it again');
      const T = tmTeam(proj) || {};
      setTeam(proj, { ...T, fix: { note: String(M.note || ''), at: M.at || now, from: M.from, fromName: who } });
      const late = fxReceive(proj, B, M, who);
      await mbxPicked(it.tid);
      LOG.info('mbx.open', { kind: 'fixlist', n: B.items.length, auto: !!auto, late: !!late });
      if (auto) { if (fx && fx.mode === 'fp' && fx.name === proj) { fxRender(); fxDraw(); } renderProjects(); return { kind: 'fix', proj, said: `${nFix(B.items.length)} from ${first} for “${proj}”${late ? ' (after Accept)' : ''}` }; }
      renderProjects(); fxOpenFp(proj);
      toast(`${who} asked for ${B.items.length === 1 ? '1 fix' : `${B.items.length} fixes`}: follow the numbered pins.`, 6000);
      return { kind: 'fix', proj, said: '' };
    }
    if (M.kind === 'fix' || M.kind === 'accept') {
      if (proj) {
        const T = tmTeam(proj) || {};
        setTeam(proj, M.kind === 'fix' ? { ...T, accepted: null, reopen: null, fix: { note: String(M.note || ''), at: M.at || now, from: M.from, fromName: who } }
          : { ...T, fix: null, reopen: null, accepted: { at: M.at || now, by: M.from, byName: who } }); // (beta 3.4: Accept again closes the fixes sent after Accept)
        persist();
      }
      busy(false);
      await mbxPicked(it.tid);
      LOG.info('mbx.open', { kind: M.kind, here: !!proj, auto: !!auto });
      if (auto) { if (M.kind === 'accept' && fx && fx.mode === 'fp' && fx.name === proj) fxClose(); renderProjects(); return { kind: M.kind, proj, said: M.kind === 'fix' ? `fixes asked by ${first} for “${proj}”` : `${first} accepted “${proj}”`, note: M.kind === 'fix' ? M.note || '' : '' }; }
      if (proj && proj !== S.project) openTask(proj); else renderProjects();
      if (M.kind === 'fix') await ask(`Fixes for “${M.project}”`, `${who} asks:\n\n${M.note || ''}${proj ? '' : `\n\n(This project is not on this ${DEV}.)`}\n\nFix them, then Send to coordinator.`, [{ label: 'OK', value: true, primary: true }]);
      else toast(`${first} accepted your survey of “${M.project}”: it is done on this ${DEV}.`, 6500);
      return { kind: M.kind, proj, said: '' };
    }
    if (auto && M.kind !== 'note') return null; // (anything else stays in the mailbox)
    await mbxPicked(it.tid);
    LOG.info('mbx.open', { kind: M.kind || 'other', auto: !!auto });
    if (auto) { const T = tmTeam(proj) || {}; setTeam(proj, { ...T, lastNote: { from: M.from, fromName: who, note: String(M.note || '').slice(0, 600), at: M.at || now } }); persist(); renderProjects(); return { kind: 'note', proj, said: `a note from ${first} for “${proj}”`, note: M.note || '' }; }
    renderProjects();
    if (M.kind === 'note') await ask(`From ${who}`, String(M.note || ''), [{ label: 'OK', value: true, primary: true }]);
    else toast('Removed from the mailbox.');
  }
  /** Read the inbox, and the state of what this phone sent (waiting, picked up, not picked up in 7 days). */
  async function mbxRefresh() {
    if (!mbxOn() || navigator.onLine === false) return false;
    try {
      const L = await mbxCall('list', { box: tmEmail() }, 30000, 1);
      mbxIn = (L.items || []).filter((x) => x && x.tid && x.meta && x.meta.kind !== 'check'); mbxInAt = Date.now(); mbxInErr = '';
      const out = S.mbxOut || [], now = Date.now();
      out.forEach((o) => { if (o.st === 'sending' && now - Date.parse(o.at) > 15 * 60000) { o.st = 'failed'; o.stAt = new Date().toISOString(); } });
      const wait = out.filter((o) => o.st === 'waiting' && !/^x/.test(o.tid)).slice(0, 100);
      if (wait.length) {
        const st = await mbxCall('status', { tids: wait.map((o) => o.tid) }, 30000, 1);
        wait.forEach((o) => { const v = st.status && st.status[o.tid]; if (v && v !== 'waiting' && v !== 'unknown' && v !== o.st) { o.st = v; o.stAt = (st.at && st.at[o.tid]) || new Date().toISOString(); if (v === 'expired' || v === 'cancelled') mbxGap(o); } });
      }
      S.mbxOut = out.filter((o) => !(o.st === 'picked' && now - Date.parse(o.stAt || o.at) > 30 * MBX_DAY)); persist();
      if (mbxJob && ['done', 'fail'].includes(mbxJob.stage)) mbxJob = null; // a new check: the last result is read
      LOG.info('mbx.list', { in: mbxIn.length, out: wait.length });
      return true;
    } catch (e) { mbxInErr = e.message || String(e); LOG.warn('mbx.list.fail', { code: e.code || '', msg: String(e.message || e).slice(0, 120) }); return false; }
    finally { if (!$('projects').hidden) renderProjects(); else mbxMarks(); }
  }
  const MBX_ST = { waiting: 'waiting', picked: 'picked up', expired: 'not picked up in 7 days: removed from the mailbox', cancelled: 'taken back', failed: 'not sent', resent: 'sent again', replaced: 'replaced by a newer send' };
  function mbxStText(o) {
    if (o.st === 'waiting') { const d = Math.floor((Date.now() - Date.parse(o.at)) / MBX_DAY); return `waiting since ${tmWhen(o.at)}${d >= 3 ? ` · not picked up for ${d} days` : ''}`; }
    if (o.st === 'picked') return `picked up ${tmWhen(o.stAt)}`;
    return `${MBX_ST[o.st] || o.st}${o.st === 'failed' && o.why ? ` (${o.why})` : ''}`;
  }
  /** One field partner's state on a coordinator's project: has it, waiting, not picked up, and the last update opened (Replace or Keep both). */
  function mbxTaskState(name, email) {
    const T = tmTeam(name) || {}, o = (S.mbxOut || []).find((x) => x.kind === 'task' && x.to === email && ((T.tk && x.tk === T.tk) || x.project === name));
    const u = (pmeta(name).recv || {})[`mbx:${email}`];
    const a = !o ? '' : o.st === 'picked' ? `has it (${tmWhen(o.stAt)})` : o.st === 'waiting' ? `task waiting since ${tmWhen(o.at)}` : `task ${MBX_ST[o.st] || o.st}`;
    return [a, u && `update ${u.n} opened ${tmWhen(u.at)}`, T.left && T.left[email] && 'left the team'].filter(Boolean).join(' · ') || 'not sent yet';
  }
  /** What waits in this phone's mailbox for one project (beta 2.1: its icon, and the Accept rule). */
  function mbxWaitsFor(name) {
    const T = tmTeam(name);
    return (mbxIn || []).filter((it) => it.meta && ((T && T.tk && it.meta.tk) ? it.meta.tk === T.tk : it.meta.project === name));
  }
  /** beta 2.2: the Projects pane's Check the team mailbox (a computer): shown on a team mailbox phone, with what waits. */
  function ppMbxMark() {
    const b = $('ppMbx'); if (!b) return;
    const on = mbxOn(), n = (mbxIn || []).length; b.hidden = !on;
    $('ppMbxN').hidden = !n; $('ppMbxN').textContent = String(n); b.classList.toggle('wait', !!n);
    const t = !on ? '' : n ? `Team mailbox: ${n} waiting · click to check again and open it` : mbxInAt ? `Team mailbox: nothing waiting (checked ${tmWhen(new Date(mbxInAt).toISOString())}) · click to check` : 'Check the team mailbox';
    b.title = t; b.setAttribute('aria-label', t || 'Check the team mailbox');
  }
  /** The dot on Projects (something waits) and the pane's icons. */
  function mbxMarks() {
    try { ppMbxMark(); renderSyncBtn(); } catch (e) { /* not shown */ } // (Sync's label: and the team mailbox)
    $('mbxDot').hidden = !(mbxOn() && (mbxIn || []).length);
    if (typeof deskOn === 'function' && deskOn() && ppState().open) ppRows();
  }
  function renderMbx() {
    const on = mbxOn(); $('mbxBox').hidden = !on;
    if (on) {
      const items = mbxIn || [], box = $('mbxIn');
      const rows = items.map((it) => {
        const M = it.meta || {}, who = tmEsc(M.fromName || M.from || 'a colleague'), old = Date.now() - Date.parse(it.created) >= 3 * MBX_DAY;
        const head = M.kind === 'task' ? `Task from ${who}` : M.kind === 'update' ? `${M.full ? `Update ${M.n} (the whole project)` : `Update ${M.n}`} from ${who}${M.left ? ' · left the team' : ''}`
          : M.kind === 'fix' ? `Fixes asked by ${who}` : M.kind === 'accept' ? `${who} accepted your survey` : M.kind === 'note' ? `Note from ${who}` : `A file from ${who}`;
        const sub = [M.project, ['task', 'update'].includes(M.kind) && M.recs != null && pl2(M.recs, 'record'), ['task', 'update'].includes(M.kind) && mbxMB(it.size || 0), tmWhen(it.created), mbxWaitsWifi(it) && mbxAutoOk(it) && 'waits for Wi-Fi'].filter(Boolean).map((x) => tmEsc(x)).join(' · ');
        const wifi = mbxWaitsWifi(it) && mbxAutoOk(it); // beta 3.4: Sync left it for Wi-Fi
        const btn = wifi ? 'Get it now' : M.kind === 'task' ? 'Download' : M.kind === 'update' ? 'Download' : ['fix', 'accept', 'note'].includes(M.kind) ? 'Open' : 'Remove';
        const job = mbxJob && mbxJob.tid === it.tid ? mbxJobHtml(mbxJob) : '';
        const busyOther = mbxJob && mbxJob.tid !== it.tid && !['done', 'fail'].includes(mbxJob.stage) && ['task', 'update'].includes(M.kind);
        return `<div class="tmrow${old ? ' old' : ''}${job ? ' jobrow' : ''}"><span class="t"><b>${head}</b><small>${sub}${old ? ' · waiting 3 days or more' : ''}</small>${job}</span>${job && mbxJob.stage !== 'fail' ? '' : `<span class="b"><button class="btn sm primary" type="button" data-mbxopen="${tmEsc(it.tid)}"${busyOther ? ' disabled title="One download at a time"' : ''}>${mbxJob && mbxJob.tid === it.tid && mbxJob.stage === 'fail' ? 'Try again' : btn}</button></span>`}</div>`;
      });
      if (mbxJob && mbxJob.stage === 'done' && !items.some((it) => it.tid === mbxJob.tid)) rows.unshift(`<div class="tmrow jobrow"><span class="t">${mbxJobHtml(mbxJob)}</span></div>`); // the result stays until read
      box.innerHTML = rows.join('') || `<p class="hint" style="padding:8px 10px;margin:0">${mbxIn ? 'Nothing new waiting. Tasks and updates from your team show here: you open each one yourself.' : 'Not checked yet.'}</p>`;
      const out = (S.mbxOut || []).slice(0, 12);
      $('mbxOutBox').hidden = !out.length;
      $('mbxOutSum').textContent = `Sent by you · ${out.filter((o) => o.st === 'waiting').length} waiting`;
      $('mbxOut').innerHTML = out.map((o) => {
        const what = o.kind === 'task' ? 'Task' : o.kind === 'update' ? (o.full ? `Update ${o.n} (whole)` : `Update ${o.n}`) : o.kind === 'fix' ? 'Fixes' : o.kind === 'accept' ? 'Accepted' : 'Note';
        const b = ['expired', 'cancelled', 'failed'].includes(o.st) ? `<button class="btn sm primary" type="button" data-mbxresend="${tmEsc(o.tid)}">Resend</button>` : o.st === 'waiting' && !/^x/.test(o.tid) ? `<button class="btn sm" type="button" data-mbxback="${tmEsc(o.tid)}">Take back</button>` : '';
        return `<div class="tmrow"><span class="t"><b>${tmEsc(`${what} → ${o.toName || o.to}`)}</b><small>${tmEsc(`${o.project} · ${mbxStText(o)}`)}</small></span><span class="b">${b}</span></div>`;
      }).join('');
      $('mbxBoxInfo').textContent = mbxInErr ? `Not checked: ${mbxInErr}` : mbxInAt ? `Checked ${tmWhen(new Date(mbxInAt).toISOString())}` : '';
    }
    renderCurTeam(); mbxMarks();
  }
  /** The open project's team line: who has it, what came back, fixes, accepted; and its buttons. */
  function renderCurTeam() {
    const el = $('curTeam'), name = S.project, T = name ? tmTeam(name) : null;
    el.hidden = !(T && T.role && tmOn()); if (el.hidden) { el.innerHTML = ''; return; } // (beta 3.2: Team off hides the card; its state is kept)
    const H = [], first = (e, n) => tmEsc(tmFirst(e, n));
    if (T.role === 'fp') {
      H.push(`<p class="tl"><b>Task from ${tmEsc(T.byName || tmNameOf(T.by))}</b>${T.got ? ` · got ${tmEsc(tmWhen(T.got))}` : ''}</p>`);
      if (T.taskNote && T.taskNote.note) H.push(`<p class="tnote">${tmEsc(T.taskNote.note)}</p>`);
      if (T.coUpd) H.push(`<p class="tl">Update ${tmEsc(T.coUpd.n)} from ${first(T.coUpd.from, T.coUpd.fromName)} opened ${tmEsc(tmWhen(T.coUpd.at))}</p>`);
      const FL = T.fixList, flOpen = FL ? FL.items.filter((x) => x.status === 'open').length : 0, flUnsent = FL ? FL.items.filter((x) => x.status !== 'open' && !x.sent).length : 0;
      if (FL && FL.items.length) H.push(`<div class="ctwait fxline"><span class="tx"><b>Fixes from ${first(FL.from, FL.fromName)} · ${FL.items.length - flOpen} of ${FL.items.length} done</b>${tmEsc(flOpen ? `${flOpen} to do${flUnsent ? ` · ${flUnsent} to send` : ''}` : flUnsent ? `${flUnsent} to send` : 'all sent')}</span><button class="btn sm primary" type="button" data-ct="fxopen">Open the fix list</button></div>`);
      else if (T.fix) H.push(`<p class="tfix"><b>Fixes asked by ${first(T.fix.from, T.fix.fromName)}</b> (${tmEsc(tmWhen(T.fix.at))}): ${tmEsc(T.fix.note)}</p>`);
      if (pmeta(name).chg) H.push(`<p class="tl">Last update from ${first(pmeta(name).chg.from, pmeta(name).chg.fromName)}: ${tmEsc(chgSay(pmeta(name).chg))} · <button class="linkbtn" type="button" data-ct="chg">What changed</button></p>`);
      if (T.lastNote && T.lastNote.note) H.push(`<p class="tnote">${first(T.lastNote.from, T.lastNote.fromName)}: ${tmEsc(T.lastNote.note)}</p>`);
      if (T.accepted) H.push(`<p class="okline">✓ Accepted by ${tmEsc(T.accepted.byName || T.accepted.by)} on ${tmEsc(tmWhen(T.accepted.at))}${T.reopen ? '' : `: this task is done on this ${DEV}.`}</p>`);
      if (T.accepted && T.reopen) H.push(`<p class="tfix"><b>${first(T.accepted.by, T.accepted.byName)} sent more fixes after accepting.</b> Only those poles can change until they are done.</p>`); // beta 3.4
      const o = (S.mbxOut || []).find((x) => x.kind === 'update' && x.tk === T.tk);
      if (o) H.push(`<p class="tl">Last sent: ${tmEsc(`${o.full ? `update ${o.n} (whole)` : `update ${o.n}`} to ${tmFirst(o.to, o.toName)} · ${mbxStText(o)}`)}</p>`);
      if ((!T.accepted || T.reopen) && mbxOn()) H.push(`<div class="row"><button class="btn${T.fix ? ' primary' : ''} grow" type="button" data-ct="send">Send to coordinator</button></div><p class="tl hint">It sends the whole project with your fix answers. Sync does not send it by itself: it says when you have work not sent.</p>`);
      if (!T.leftAt) { $('doneBtn').hidden = true; $('noDefBtn').hidden = true; $('doneHint').textContent = T.accepted ? '' : `${tmFirst(T.by, T.byName)} marks this task complete after accepting it.`; } // the coordinator completes it (the dates go to the online sheet once)
    } else {
      const to = T.to || [], waits = mbxWaitsFor(name).filter((it) => it.meta.kind === 'update');
      const merged = Object.keys(pmeta(name).recv || {}).some((k) => k.startsWith('mbx:'));
      H.push(`<p class="tl"><b>${to.length ? 'Assigned to' : 'Not assigned yet'}</b>${T.takenOver ? ` · taken over from ${tmEsc(T.takenOver.fromName || T.takenOver.from)}` : ''}</p>`);
      to.forEach((e) => H.push(`<p class="tl">${tmEsc(tmNameOf(e, (T.names || {})[e]))}: ${tmEsc(mbxTaskState(name, e))}</p>`));
      // beta 2.1: what waits for this project shows here, with its own Download (and its progress)
      waits.forEach((it) => {
        const M = it.meta, job = mbxJob && mbxJob.tid === it.tid ? mbxJobHtml(mbxJob) : '';
        H.push(job ? `<div class="ctwait job">${job}</div>` : `<div class="ctwait"><span class="tx"><b>${tmEsc(`${M.full ? `Update ${M.n} (the whole project)` : `Update ${M.n}`} from ${tmFirst(M.from, M.fromName)} ${mbxWaitsWifi(it) ? '(waits for Wi-Fi)' : 'is waiting'}`)}</b>${tmEsc([M.recs != null && pl2(M.recs, 'record'), mbxMB(it.size || 0), tmWhen(it.created)].filter(Boolean).join(' · '))}</span><button class="btn sm primary" type="button" data-ct="dl" data-tid="${tmEsc(it.tid)}">${mbxWaitsWifi(it) ? 'Get it now' : 'Download'}</button></div>`);
      });
      if (mbxJob && mbxJob.stage === 'done' && mbxJob.proj === name && !waits.some((it) => it.tid === mbxJob.tid)) H.push(`<div class="ctwait job">${mbxJobHtml(mbxJob)}</div>`);
      if (T.lastNote && T.lastNote.note) H.push(`<p class="tnote">${first(T.lastNote.from, T.lastNote.fromName)}: ${tmEsc(T.lastNote.note)}</p>`);
      const si = pmeta(name).syncIn; // beta 3.4: what Sync brought in last
      if (si) H.push(`<div class="ctwait ctsync"><span class="tx"><b>${tmEsc(`${si.full ? `The whole project (update ${si.n})` : `Update ${si.n}`} from ${tmFirst(si.from, si.fromName)}: ${si.said || 'brought in'}${si.ans ? ` · ${pl2(si.ans, 'fix answer')}` : ''}`)}</b>${tmEsc(`Brought in by Sync on an older G-eSAA · ${tmWhen(si.at)}`)}</span>${si.chgN && pmeta(name).chg ? '<button class="btn sm" type="button" data-ct="chg">What changed</button>' : ''}</div>`);
      else if (pmeta(name).chg) H.push(`<p class="tl">Last update from ${first(pmeta(name).chg.from, pmeta(name).chg.fromName)}: ${tmEsc(chgSay(pmeta(name).chg))} · <button class="linkbtn" type="button" data-ct="chg">What changed</button></p>`);
      if (T.fixOut && T.fixOut.items.length && !T.accepted) H.push(fxReviewHtml(name)); // beta 3: each fix answer, what changed, OK or Not yet
      else if (T.fixAsked && !T.accepted) H.push(`<p class="tl">Fixes asked ${tmEsc(tmWhen(T.fixAsked.at))}: ${tmEsc(T.fixAsked.note)}</p>`);
      if (T.accepted) H.push(`<p class="okline">✓ Accepted on ${tmEsc(tmWhen(T.accepted.at))}${pmeta(name).completedAt ? '' : ': mark the task complete below.'}</p>`);
      if (T.accepted && !pmeta(name).completedAt && mbxOn() && to.length) { // beta 3.4: a late check found something: more fixes, until the task is complete
        const nD = fxDraft(name).length, names = to.map((e) => tmFirst(e, (T.names || {})[e])).join(' and ');
        H.push(`<div class="row"><button class="btn grow fxlate" type="button" data-ct="fix">${nD ? `Continue the fix list (${nD})` : '+ More fixes, found later'}</button></div><p class="tl hint">${tmEsc(`${names}’s phone opens the project again for these fixes only. Accept again when they are OK.`)}</p>`);
      }
      if (mbxOn() && to.length && !T.accepted) {
        // beta 2.1: Accept only once an update is opened (Replace or Keep both) and nothing for this project waits in the mailbox
        const names = to.map((e) => tmFirst(e, (T.names || {})[e])).join(' and ');
        const nDraft = fxDraft(name).length, why = coAcceptWhy(name);
        H.push(`<div class="row"><button class="btn grow${nDraft ? ' primary' : ''}" type="button" data-ct="fix">${nDraft ? `Continue the fix list (${nDraft})` : 'Ask for fixes'}</button>${merged || waits.length ? `<button class="btn primary grow" type="button" data-ct="accept"${why ? ' disabled' : ''}>Accept</button>` : ''}</div>`);
        if (why) H.push(`<p class="tl hint">${tmEsc(why)}</p>`);
      }
    }
    el.innerHTML = H.join('');
  }
  $('curTeam').addEventListener('click', (ev) => {
    const r = ev.target.closest('[data-fxr]'); if (r && S.project && !r.disabled) { guard(() => fxReview(S.project, r.dataset.k, r.dataset.fxr), 'Not saved'); return; }
    const b = ev.target.closest('[data-ct]'); if (!b || !S.project || b.disabled) return;
    const name = S.project, k = b.dataset.ct;
    if (k === 'send') openMbxSend(name, 'fp');
    else if (k === 'fix') fxStart(name); // beta 3: the fix list on the map
    else if (k === 'fxopen') fxOpenFp(name);
    else if (k === 'chg') chgOpen(name);
    else if (k === 'accept') guard(() => mbxAccept(name), 'Not accepted');
    else if (k === 'dl') guard(() => mbxOpenItem(b.dataset.tid), 'Not opened');
  });
  /** Accept: each field partner's phone is told, and the task there is done; a coordinator who took it over tells the one who sent it. */
  async function mbxAccept(name) {
    const T = tmTeam(name) || {}, to = T.to || [], me = tmEmail();
    const names = to.map((e) => tmFirst(e, (T.names || {})[e])).join(' and ');
    if (!(await ask(`Accept “${name}”?`, `${names}’s phone${to.length === 1 ? ' is' : 's are'} told, and the task there is done. Then mark the task complete as today.${T.by && T.by !== me ? `\n\n${tmFirst(T.by, T.byName)} sent this task: he is told that you took it over.` : ''}`, [{ label: 'Cancel', value: false }, { label: 'Accept', value: true, primary: true }]))) return;
    if (navigator.onLine === false) { toast('No internet: try again with signal.'); return; }
    cancelFlag = false;
    for (const e of to) await mbxSendSmall('accept', name, e, {}, `Telling ${tmFirst(e)}`);
    if (T.by && T.by !== me) await mbxSendSmall('note', name, T.by, { note: `${(S.user && S.user.name) || me} took over “${name}” and accepted it.` }, `Telling ${tmFirst(T.by)}`).catch((e) => LOG.warn('mbx.takeover.note', { code: e.code || '' }));
    const at = new Date().toISOString(); setTeam(name, { ...tmTeam(name), accepted: { at, by: me } }); persist();
    busy(false); renderProjects(); toast(`Accepted on ${tmWhen(at)}. ${names} ${to.length === 1 ? 'is' : 'are'} told. Mark the task complete when ready.`, 6000);
  }
  $('mbxIn').addEventListener('click', (ev) => { const b = ev.target.closest('[data-mbxopen]'); if (b) guard(() => mbxOpenItem(b.dataset.mbxopen), 'Not opened'); });
  $('mbxOut').addEventListener('click', (ev) => {
    const r = ev.target.closest('[data-mbxresend]'), k = ev.target.closest('[data-mbxback]');
    if (r) guard(() => mbxResend(r.dataset.mbxresend), 'Not sent');
    else if (k) guard(async () => {
      const o = (S.mbxOut || []).find((x) => x.tid === k.dataset.mbxback); if (!o) return;
      if (!(await ask('Take it back?', `It is deleted from the mailbox before ${tmFirst(o.to, o.toName)} downloads it. Your copy stays on this ${DEV}.`, [{ label: 'Cancel', value: false }, { label: 'Take back', value: true, primary: true }]))) return;
      busy('Taking it back…');
      try { await mbxCall('cancel', { box: o.to, tid: o.tid }); o.st = 'cancelled'; }
      catch (e) { if (e.code === 'picked') { o.st = 'picked'; toast(`Too late: ${tmFirst(o.to, o.toName)} already has it.`); } else throw e; }
      finally { busy(false); }
      o.stAt = new Date().toISOString(); if (o.st === 'cancelled') { mbxGap(o); if (o.kind === 'fix') fxTakenBack(o); } persist(); renderProjects();
    }, 'Not taken back');
  });
  /** Resend: a task or an update goes again as the whole project (it fills any gap); fixes, accepted and notes as they were. */
  async function mbxResend(tid) {
    const o = (S.mbxOut || []).find((x) => x.tid === tid); if (!o) return;
    const name = mbxLocalByTk(o.tk) || (allProjects().includes(o.project) ? o.project : '');
    if (!name) { toast(`“${o.project}” is no longer on this ${DEV}.`); return; }
    if (navigator.onLine === false) { toast('No internet: try again with signal.'); return; }
    if (o.kind === 'task') { const r = await mbxSendTask(name, [o.to], o.note || ''); if (r.done.length) { o.st = 'resent'; persist(); } renderProjects(); mbxSaidSent(r, name); return; }
    if (o.kind === 'update') { const T = tmTeam(name) || {}; if (T.sent && T.sent[o.to]) setTeam(name, { ...T, sent: { ...T.sent, [o.to]: { ...T.sent[o.to], gap: true } } }); openMbxSend(name, 'fp'); mbxSend.to = new Set([o.to]); mbxSend.what = 'full'; renderMbxSend(); o.st = 'resent'; persist(); return; }
    cancelFlag = false;
    await mbxSendSmall(o.kind, name, o.to, o.note ? { note: o.note } : {}, `Sending to ${tmFirst(o.to, o.toName)}`);
    o.st = 'resent'; persist(); busy(false); renderProjects(); toast(`Sent again to ${tmFirst(o.to, o.toName)}.`);
  }
  $('mbxCheckIn').addEventListener('click', () => guard(async () => { // beta 3.4: Sync (until 7.79: Check) brings in what is for projects here, as Sync does
    let a = null; busy('Checking the mailbox…'); try { ({ a } = await mbxCheck({ ownBusy: true })); } finally { busy(false); } // (beta 7.9: its own busy screen no longer holds the updates back as "a record was open")
    const t = mbxAutoSay(a, null); if (t) toast(`Team mailbox: ${t}`, 6000);
  }, 'Not checked'));

  /* ---- New project → Assign to (a coordinator with field partners): Me, or one or more of them ---- */
  function npAssignRender() {
    const on = mbxOn() && tmRole() === 'Coordinator' && tmPartners().length > 0 && /** @type {HTMLSelectElement} */ ($('npCat')).value === 'survey';
    $('npAssignBox').hidden = !on;
    if (!on) { npAssign.clear(); $('npCreate').textContent = 'Create project'; return; }
    const box = $('npAssign'); box.innerHTML = '';
    const chip = (v, label) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.dataset.v = v; b.textContent = label; b.setAttribute('aria-pressed', String(v ? npAssign.has(v) : !npAssign.size)); box.appendChild(b); };
    chip('', 'Me'); tmPartners().forEach((m) => chip(m.email, m.name || m.email));
    const n = npAssign.size;
    $('npAssignInfo').textContent = !n ? 'You survey it yourself: nothing goes through the mailbox.' : n === 1 ? `${tmFirst([...npAssign][0])} gets it through the mailbox when you tap Create and send.` : `${n} field partners get it: they all survey the route, and each sends back to you.`;
    $('npCreate').textContent = n ? 'Create and send' : 'Create project';
  }
  $('npAssign').addEventListener('click', (ev) => { const b = ev.target.closest('.chip'); if (!b) return; const v = b.dataset.v; if (!v) npAssign.clear(); else if (npAssign.has(v)) npAssign.delete(v); else npAssign.add(v); npAssignRender(); });
  $('npCat').addEventListener('change', npAssignRender);
  async function npAssignSend(name) {
    if (!npAssign.size) return;
    if (!permOk('kmz')) { npAssign.clear(); toast(`“${name}” created, not sent: ${permAsk('kmz')} (the team mailbox).`, 7000); LOG.info('perm.refused', { k: 'kmz', how: 'assign' }); return; } // (beta 7.16, Permissions)
    const to = [...npAssign]; npAssign.clear();
    if (navigator.onLine === false) { toast(`“${name}” created. No internet: send it from the project (Send) when you have signal.`, 7000); return; }
    try { const r = await mbxSendTask(name, to, ''); mbxSaidSent(r, name); }
    catch (e) { busy(false); toast(`“${name}” created, but not sent: ${e.message || e}. Send it from the project (Send).`, 8000); LOG.warn('mbx.assign.fail', { msg: String(e.message || e).slice(0, 120) }); }
    if (!$('projects').hidden) renderProjects();
  }

  /* ---- hooks into the rest of the app ---- */
  tmHooks.projects = renderMbx;
  tmHooks.openProjects = () => { if (mbxOn() && Date.now() - mbxInAt > 60000) mbxCheck().then(({ a }) => { const t = mbxAutoSay(a, null); if (t) toast(`Team mailbox: ${t}`, 6000); }, () => {}); }; // (beta 3.4: and brings in)
  /** beta 3.4: the Fixes (wrench) and Accept fixes (check) icons of a project, each with its count; the project's mailbox icon
      is gone (Sync brings in what is for projects on this phone; the mailbox keeps only new tasks). */
  function coAcceptWhy(name) {
    const T = tmTeam(name) || {}, to = T.to || [], waits = mbxWaitsFor(name).filter((it) => it.meta.kind === 'update');
    const merged = Object.keys(pmeta(name).recv || {}).some((k) => k.startsWith('mbx:')), names = to.map((e) => tmFirst(e, (T.names || {})[e])).join(' and '), fxN = fxPendingN(T);
    return waits.length ? 'Open the waiting update first (Replace or Keep both): Accept turns on after.' : fxN ? `Check each fix answer first: ${fxN} not OK yet.` : mbxIn === null ? (mbxInErr ? `The mailbox was not checked (${mbxInErr}): Accept waits for it.` : 'Checking the mailbox first…') : !merged ? `Waiting for ${names}’s first update. Accept comes after you open it.` : '';
  }
  function fxIconsOf(name) {
    const T = tmTeam(name); if (!T || !T.role) return [];
    if (T.role === 'fp') {
      const FL = T.fixList; if (!FL || !FL.items.length || (T.accepted && !T.reopen)) return [];
      const n = FL.items.filter((x) => x.status === 'open').length, who = tmFirst(FL.from, FL.fromName);
      return [{ kind: 'fix', label: 'Fixes', n, ok: !n, title: n ? `${nFix(n)} to do, from ${who}` : `Fixes from ${who}: all done`, go: () => fxOpenFp(name) }];
    }
    if (!(T.to || []).length || pmeta(name).completedAt) return [];
    const O = T.fixOut, I = O ? O.items : [], D = fxDraft(name).length, outN = I.filter((x) => x.status === 'out' && !x.dropped && x.review !== 'ok').length, n = D + outN;
    const R = [{ kind: 'fix', label: 'Fixes', n, ok: !n && I.length > 0, title: n ? [D && `${D} not sent yet`, outN && `${outN} with ${fxWithWho(T)}`].filter(Boolean).join(' · ') : T.accepted ? 'More fixes, found later' : 'Ask for fixes', go: () => fxGoCo(name) }];
    if (I.length && !T.accepted) {
      const chk = I.filter((x) => x.status !== 'out' && !x.review).length, ready = !fxPendingN(T) && !coAcceptWhy(name);
      R.push({ kind: 'accfix', label: 'Accept fixes', n: ready ? 0 : chk, ok: ready, ready, title: ready ? 'All fixes OK: tap to Accept' : chk ? `${pl2(chk, 'fix answer')} to check` : `Waiting for ${fxWithWho(T)}’s answers`, go: () => (ready ? mbxAccept(name) : fxShowReview(name)) });
    }
    return R;
  }
  function fxIconDeco(b, x) {
    b.classList.toggle('ready', !!x.ready); b.classList.toggle('zero', !x.n && !x.ready);
    if (x.n) b.insertAdjacentHTML('beforeend', `<span class="bdg">${x.n}</span>`); else if (x.ok) b.insertAdjacentHTML('beforeend', '<span class="okd">✓</span>');
    b.title = `${x.label}: ${x.title}`; b.dataset.tip = x.n ? `${x.label} · ${x.n}` : x.label; b.dataset.n = String(x.n || 0);
  }
  /** The coordinator's Fixes: the fix screen on the map (the project opens first). */
  function fxGoCo(name) { if (S.project !== name) openTask(name, { keepView: true }); fxStart(name); }
  /** Accept fixes, not ready yet: the answers to check, on the project's card. */
  async function fxShowReview(name) {
    if (S.project !== name) openTask(name, { keepView: true });
    if ($('projects').hidden) { await closeAll(); openProjects(); }
    await sleep(250); const el = document.querySelector('#curTeam .fxrev') || $('curTeam'); if (!el || el.hidden) return;
    el.scrollIntoView({ block: 'start' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  tmHooks.tools = (name, mk) => {
    if (!mbxOn() || isAcc(name) || pmeta(name).sample) return;
    const T = tmTeam(name), mode = mbxModeOf(name);
    fxIconsOf(name).forEach((x) => { const b = mk(x.kind, x.label, () => x.go(), x.title); if (b) fxIconDeco(b, x); });
    if (T && T.role === 'fp' && T.accepted && !T.reopen) return;
    mk('send', 'Send', (n) => openMbxSend(n, mode), mode === 'fp' ? 'Send to your coordinator through the team mailbox: only the changes, or the whole project' : 'Send this project to your field partners through the team mailbox');
  };
  tmHooks.ppIcons = (name) => { // the Projects pane on a computer: Fixes, Accept fixes and Send, per project
    if (!mbxOn() || isAcc(name) || pmeta(name).sample) return [];
    const out = [], T = tmTeam(name), mode = mbxModeOf(name);
    fxIconsOf(name).forEach((x) => { const b = ppIcon(x.kind, x.label, `${x.label} · ${name}`); fxIconDeco(b, x); b.addEventListener('click', (e) => { e.stopPropagation(); guard(() => x.go(), `${x.label} failed`); }); out.push(b); });
    if (!(T && T.role === 'fp' && T.accepted && !T.reopen)) { const b = ppIcon('send', 'Send', mode === 'fp' ? `Send ${name} to your coordinator` : `Send ${name} to your field partners`); b.addEventListener('click', (e) => { e.stopPropagation(); openMbxSend(name, mode); }); permMark(b, 'kmz'); out.push(b); } // ((beta 7.16, Permissions) 🔒 when KMZ export is locked)
    return out;
  };
  /** Projects opened at the Team mailbox (what waits there), from the pane's icon. */
  async function mbxShowBox() {
    if ($('projects').hidden) { await closeAll(); await openProjects(); }
    await sleep(300); const el = $('mbxBox'); if (!el || el.hidden) return;
    el.scrollIntoView({ block: 'start' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  }
  $('ppMbx').addEventListener('click', () => guard(async () => {
    const b = $('ppMbx'); if (b.classList.contains('spin')) return;
    if (navigator.onLine === false) { toast('No internet: the team mailbox is checked when there is signal.', 4000); return; }
    b.classList.add('spin'); let ok = false, a = null;
    try { ({ ok, a } = await mbxCheck()); } finally { b.classList.remove('spin'); mbxMarks(); } // (beta 3.4: and brings in what is for projects here)
    LOG.info('mbx.check.pane', { ok, n: (mbxIn || []).length });
    if (!ok) { toast(`Team mailbox not checked: ${mbxInErr || 'no answer'}`, 5000); return; }
    const n = (mbxIn || []).length, said = mbxAutoSay(a, null);
    if (!n) { toast(said ? `Team mailbox: ${said}` : 'Team mailbox: nothing waiting for you.', said ? 6000 : 3500); return; }
    toast(`Team mailbox: ${said ? `${said} · ` : ''}${n === 1 ? 'one thing waits' : `${n} things wait`} for you.`, said ? 6000 : 3500);
    await mbxShowBox();
  }, 'Not checked'));
  tmHooks.mbxOn = () => mbxOn();
  /** v2.43 beta 3.2 (QA-17): the sheet switched Team on or off for this company: every Team part follows at once. Off: Settings → Team,
      Assign to, the mailbox (box, icons, Sync, the pane), the team card and the fix list hide; the role rule in New project stops.
      On again: they come back as they were (the role, the teams, the mailbox and each project's team state were kept), then the team
      is read again and the mailbox checked. */
  function tmSwitched() {
    const on = tmOn(); LOG.info('team.switch', { on });
    try { if (!on && fx) fxClose(); } catch (e) { /* the fix list is not set up yet */ }
    renderTeamRow(); mbxMarks(); renderMbx(); renderCurTeam(); npAssignRender();
    try { renderProjects(); } catch (e) { /* not open */ }
    if (on && tmVerified() && navigator.onLine !== false) tmLoad().then(() => { renderTeamRow(); mbxStartCheck().catch(() => {}); }, () => {});
  }
  tmHooks.switched = tmSwitched;
  tmHooks.on = () => tmOn();
  tmHooks.syncMbx = async () => { // beta 3.4: Sync brings in what is for projects here, and a field partner's work goes to his coordinator
    if (!mbxOn()) return null;
    let ok = await mbxRefresh(), a = null, sd = null;
    if (ok) { a = await mbxAutoIn(); sd = await mbxAutoSend(); if (a && a.n) ok = await mbxRefresh(); }
    if (a && a.notes.length) await ask('Notes that came with Sync', a.notes.join('\n\n'), [{ label: 'OK', value: true, primary: true }]);
    return { ok, n: (mbxIn || []).length, why: mbxInErr || 'no answer', say: mbxAutoSay(a, sd) };
  };
  try { ppMbxMark(); renderSyncBtn(); } catch (e) { /* not shown */ }
  tmHooks.locked = (rid, what) => { // what: 'capture' (a new record), 'edit' (the record rid), or nothing (the route, a pin by hand)
    const T = S.project ? tmTeam(S.project) : null; if (!(T && T.role === 'fp' && T.accepted)) return '';
    const co = tmFirst(T.accepted.by, T.accepted.byName), R = T.reopen;
    if (!R) return `“${S.project}” was accepted by ${T.accepted.byName || T.accepted.by}: it is done on this ${DEV}. If more is needed, ${co} sends it back for fixes.`;
    if (what === 'capture' && R.spot) return ''; // beta 3.4: a fix at a spot (a missing pole) after Accept
    if (what === 'edit' && rid) { const p = points.find((x) => x.id === rid); if ((R.rids || []).includes(rid) || (p && R.spot && String(p.created || '') > String(R.at || ''))) return ''; }
    return `“${S.project}” was accepted by ${T.accepted.byName || T.accepted.by}. Only the poles of ${co}’s later fixes can change now (Fixes, on the project).`;
  };
  tmHooks.npReset = () => { npAssign.clear(); npAssignRender(); };
  tmHooks.created = npAssignSend;
  /** A field partner in a team gets his surveys from his coordinator (the approved demo: only coordinators make projects);
      PAT, defect cleanup and FAT start as before. Out of every team, he makes surveys again. */
  const tmFpTeam = () => tmOn() && tmVerified() && tmRole() === 'Field Partner' && (((tmSnap() || {}).myTeams) || []).some((x) => x.status === 'in'); // (beta 3.2: and Team on)
  tmHooks.npCats = (cat) => {
    const fp = tmFpTeam(), o = cat.querySelector('option[value="survey"]');
    if (o) { if (fp) o.disabled = true; o.textContent = fp ? 'Survey (from your coordinator)' : 'Survey'; }
    $('npFpInfo').hidden = !fp;
  };
  tmHooks.npCheck = (k) => { if (k === 'survey' && tmFpTeam()) { toast('Surveys come from your coordinator: Projects → Team mailbox.', 5000); return false; } return true; };
  tmHooks.refTo = (name) => { const T = tmTeam(name); return !mbxOn() || !T || T.role !== 'co' || !(T.to || []).length || T.accepted ? '' : T.to.map((e) => tmFirst(e)).join(' and '); }; // ((beta 7.76.1) whom a new reference is offered to ('': nobody)
  tmHooks.refAdded = async (name) => { // a new KMZ on a project the coordinator already sent: offer it to his field partners
    const T = tmTeam(name); if (!tmHooks.refTo(name)) return;
    if (!(await ask('Send the new KMZ?', `${(T.to || []).map((e) => tmFirst(e)).join(' and ')} ${T.to.length === 1 ? 'has' : 'have'} this project. Send them the new KMZ reference now? It goes with the whole project; each of them opens it with Replace or Keep both (nothing is merged).`, [{ label: 'Later', value: false }, { label: 'Send', value: true, primary: true }]))) return;
    const r = await mbxSendTask(name, T.to.slice(), '', { what: 'delta' }); mbxSaidSent(r, name);
  };
  /** At start (after the team is read): what waits in the mailbox, with a reminder after 3 days. */
  async function mbxStartCheck() {
    if (!mbxOn()) return;
    const { ok, a } = await mbxCheck(); if (!ok) return; // beta 3.4: what is for projects here comes in by itself
    const n = (mbxIn || []).length, old = (mbxIn || []).filter((it) => Date.now() - Date.parse(it.created) >= 3 * MBX_DAY).length, said = mbxAutoSay(a, null);
    if (said) toast(`Team mailbox: ${said}`, 7000);
    else if (n && $('projects').hidden) toast(`${n === 1 ? 'Something waits' : `${n} things wait`} for you in the team mailbox${old ? ` (${old === 1 ? 'one' : old} for 3 days or more)` : ''}: open Projects.`, 6000);
  }
  /** Leaving a team: the tasks not accepted yet go back to that coordinator first, with what was surveyed (the whole project). */
  async function mbxLeaveSend(coord) {
    const open = allProjects().filter((n) => { const T = tmTeam(n); return T && T.role === 'fp' && T.by === coord && !T.accepted && !(T.leftAt); });
    if (!open.length || !mbxOn()) return true;
    const first = tmFirst(coord);
    const pick = await ask(`Send your tasks back to ${first}?`, `${pl2(open.length, 'task')} from ${first} ${open.length === 1 ? 'is' : 'are'} not accepted yet: ${open.slice(0, 5).map((x) => `“${x}”`).join(', ')}${open.length > 5 ? '…' : ''}. Each goes back as the whole project, with what you surveyed, so nothing is lost. Your copies stay on this ${DEV}.`,
      [{ label: 'Cancel', value: '' }, { label: 'Leave without sending', value: 'no' }, { label: 'Send back and leave', value: 'send', primary: true }]);
    if (!pick) return false;
    if (pick === 'no') return true;
    for (const name of open) {
      const at = new Date().toISOString(), T = tmTeam(name), n = (((T.sent || {})[coord] || {}).n || 0) + 1;
      cancelFlag = false;
      const bytes = await mbxBytes(name, { n, full: true, since: '', at, pts: null, route: true, sender: `mbx:${tmEmail()}`, nGone: Object.keys(pmeta(name).gone || {}).length }, false);
      const meta = mbxMeta('update', name, coord, { n, full: true, left: true, note: `${(S.user && S.user.name) || tmEmail()} left the team: the task comes back with what was surveyed.`, recs: points.filter((p) => p.project === name).length, photos: projPhotos(name), by: T.by, byName: T.byName || '' });
      const r = await mbxSendBytes(coord, bytes, meta, `Sending “${name}” back`);
      setTeam(name, { ...tmTeam(name), leftAt: at, sent: { ...(T.sent || {}), [coord]: { n, at } } });
      mbxOutAdd({ tid: r.tid, to: coord, toName: tmNameOf(coord), kind: 'update', project: name, tk: T.tk, n, full: true, size: bytes.length, at, st: 'waiting', stAt: at, how: r.how });
    }
    busy(false); persist(); LOG.info('mbx.leave.sent', { n: open.length });
    return true;
  }
  /* ---- beta 2.1: a project's site details from the online sheet (OSP build ID, serial, PLA ID, site name…), to copy ---- */
  let siteInfoFor = '';
  /** [label, value] rows: the project, its OSP build ID (the sheet's Task ID), the site's columns (Project Name, Serial Number, PLA ID,
      Site name…) and its territory; empty values left out, each label once. A function declaration: the main code's tools call it. */
  function siteInfoRows(name) {
    if (!name) return [];
    const m = pmeta(name), seen = new Set(), out = [];
    const add = (k, v) => { const key = String(k).trim().toLowerCase().replace(/\s+/g, ' '), val = String(v == null ? '' : v).trim(); if (!val || seen.has(key)) return; seen.add(key); out.push([String(k).trim(), val]); };
    add('Project', name);
    add('OSP Build ID', m.taskId || '');
    siteFieldsOf(name).forEach(([k, v]) => add(k, v));
    { const s3 = site3(name); add('Serial Number', s3.serial); add('PLA ID', s3.plaId); add('Site name', s3.siteName); } add('Territory', m.territory);
    add('Project folder (Drive)', m.siteLink); // beta 3.8 (with Open)
    return out;
  }
  function siteInfoOpen(name) {
    const R = siteInfoRows(name); siteInfoFor = name;
    $('siteInfoT').textContent = 'Site details'; $('siteInfoSub').textContent = `${name}${pmeta(name).taskId ? ' · from the online sheet' : ''}. Tap Copy beside a line, or Copy all.`;
    $('siteInfoList').innerHTML = R.map(([k, v], i) => `<div class="r${/^Project folder/.test(k) ? ' lnk' : ''}"><span class="k">${tmEsc(k)}</span><span class="v">${tmEsc(v)}</span>${/^Project folder/.test(k) ? `<button class="btn sm" type="button" data-open="${i}">Open</button>` : ''}<button class="btn sm" type="button" data-copy="${i}">Copy</button></div>`).join('');
    openSheet('siteInfo'); LOG.info('site.info', { rows: R.length });
  }
  async function siteCopy(text, what, el) {
    try { await navigator.clipboard.writeText(text); toast(`${what} copied`, 2500); }
    catch (e) { if (el) { const r = document.createRange(); r.selectNodeContents(el); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } toast(`Copy is blocked here: the text is selected, copy it with the ${DEV}’s menu`, 4500); }
  }
  $('siteInfoList').addEventListener('click', (ev) => {
    const o = ev.target.closest('[data-open]'); if (o) { const r = siteInfoRows(siteInfoFor)[+o.dataset.open]; if (r && /^https:\/\//.test(r[1])) openExternal(r[1]); return; } // beta 3.8: the Drive folder
    const b = ev.target.closest('[data-copy]'); if (!b) return;
    const R = siteInfoRows(siteInfoFor), row = R[+b.dataset.copy]; if (!row) return;
    siteCopy(String(row[1]), row[0], b.parentElement.querySelector('.v'));
  });
  $('siteInfoAll').addEventListener('click', () => siteCopy(siteInfoRows(siteInfoFor).map(([k, v]) => `${k}: ${v}`).join('\n'), 'Site details', $('siteInfoList')));
  $('siteInfoClose').addEventListener('click', () => closeSheet());
  /* ---- beta 2.1: a QR button answers the tap at once (Making the QR…), and a second tap does nothing until it is done ---- */
  const QR_BTNS = { inviteBtn: 'Invite a coworker', moveBtn: `Move to another ${DEVO}`, admInvMake: '', teamShare: '', inviteVendor: '', inviteAdminStaff: '', apprShowBtn: '' };
  document.addEventListener('click', (ev) => {
    const b = ev.target instanceof Element ? ev.target.closest('button') : null; if (!b || !(b.id in QR_BTNS)) return;
    if (b.getAttribute('aria-busy') === 'true') { ev.stopImmediatePropagation(); ev.preventDefault(); return; }
    const html = b.innerHTML; b.setAttribute('aria-busy', 'true'); b.classList.add('qrbusy'); b.innerHTML = '<span class="mbxspin"></span>Making the QR…';
    if (QR_BTNS[b.id] && navigator.onLine !== false && !(b.id === 'inviteBtn' && invNew())) qrBegin(QR_BTNS[b.id]); // ((beta 7.59) not before the Invite screen) // the QR screen opens at once, saying what it waits for
    setTimeout(() => { Promise.resolve(lastGuard).catch(() => {}).finally(() => { b.innerHTML = html; b.removeAttribute('aria-busy'); b.classList.remove('qrbusy'); qrEnd(); }); }, 0);
  }, true);
  /* ---- beta 2.1: the Projects pane's width: drag its edge (or the arrow keys); double-click goes back to 292 px ---- */
  { const g = $('ppGrip'); let drag = null;
    const apply = (w) => { const st = ppState(); st.w = ppWidth(w); document.body.style.setProperty('--ppw', `${st.w}px`); };
    g.addEventListener('pointerdown', (e) => { if (!deskOn()) return; drag = { x: e.clientX, w: $('projPane').offsetWidth }; g.setPointerCapture(e.pointerId); g.classList.add('drag'); document.body.classList.add('ppdrag'); e.preventDefault(); });
    g.addEventListener('pointermove', (e) => { if (drag) apply(drag.w + e.clientX - drag.x); });
    const end = () => { if (!drag) return; drag = null; g.classList.remove('drag'); document.body.classList.remove('ppdrag'); persist(); map.invalidateSize({ animate: false }); LOG.info('pane.width', { w: ppState().w }); };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('dblclick', () => { const st = ppState(); delete st.w; persist(); deskLayout(); map.invalidateSize({ animate: false }); });
    g.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); apply($('projPane').offsetWidth + (e.key === 'ArrowRight' ? 16 : -16)); persist(); map.invalidateSize({ animate: false }); });
    window.addEventListener('resize', () => { const st = ppState(); if (st.w && deskOn()) deskLayout(); }); }
  /* ---- beta 3.9: a record on a computer: the map and its pin on the left, the form on the right; the line between them moves (drag,
     or the arrow keys), and a double-click puts back the usual width; the width is kept on this computer ---- */
  { const g = $('edGrip'), E = $('editor'); let dragE = null;
    const edW = (w) => Math.round(Math.max(360, Math.min(Number(w) || 560, Math.min(980, innerWidth - 360))));
    const apply = (w) => { S.edW = edW(w); E.style.setProperty('--edw', `${S.edW}px`); };
    if (S.edW) E.style.setProperty('--edw', `${edW(S.edW)}px`);
    const formW = () => E.querySelector('.edbody').offsetWidth;
    g.addEventListener('pointerdown', (e) => { if (!deskOn()) return; dragE = { x: e.clientX, w: formW() }; g.setPointerCapture(e.pointerId); g.classList.add('drag'); document.body.classList.add('ppdrag'); e.preventDefault(); });
    g.addEventListener('pointermove', (e) => { if (dragE) apply(dragE.w - (e.clientX - dragE.x)); });
    const end = () => { if (!dragE) return; dragE = null; g.classList.remove('drag'); document.body.classList.remove('ppdrag'); persist(); LOG.info('editor.width', { w: S.edW }); };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('dblclick', () => { delete S.edW; E.style.removeProperty('--edw'); persist(); });
    g.addEventListener('keydown', (e) => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); apply(formW() + (e.key === 'ArrowLeft' ? 16 : -16)); persist(); });
    window.addEventListener('resize', () => { if (S.edW) E.style.setProperty('--edw', `${edW(S.edW)}px`); }); }
  /* ---- beta 2.1: on a phone, a long press on an icon shows its name (and does not press it) ---- */
  { let t = 0, shown = null;
    const hide = () => { if (shown) { shown.remove(); shown = null; } };
    document.addEventListener('pointerdown', (e) => {
      const b = e.target instanceof Element ? e.target.closest('.tmtool[data-tip], .ppi[data-tip]') : null; if (!b || e.pointerType === 'mouse') return;
      clearTimeout(t); t = setTimeout(() => { hide(); const r = b.getBoundingClientRect(); shown = document.createElement('div'); shown.className = 'tiplong'; shown.textContent = b.dataset.tip; shown.style.left = `${r.left + r.width / 2}px`; shown.style.top = `${r.top - 6}px`; document.body.appendChild(shown); b.dataset.long = '1'; setTimeout(hide, 1600); }, 450);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((k) => document.addEventListener(k, () => clearTimeout(t)));
    document.addEventListener('click', (e) => { const b = e.target instanceof Element ? e.target.closest('[data-long="1"]') : null; if (b) { delete b.dataset.long; e.stopPropagation(); e.preventDefault(); } }, true);
    document.addEventListener('contextmenu', (e) => { if (e.target instanceof Element && e.target.closest('.tmtool, .ppi')) e.preventDefault(); }); }
  /* ---- beta 2.1: asking to scan the pole ID after each photo is off by default; phones that had the old default turn it off once ---- */
  if (!S.readIdOff243) { S.readIdOff243 = true; if (S.readId !== false) { S.readId = false; LOG.info('settings.readId', { off: 'once, the new default' }); } persist(); }
