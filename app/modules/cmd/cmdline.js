/* (beta 7.22, command line) G-eSAA's command line, as CAD has one: the owner: "allow to use a commands by typing the command and appear the text on
   cursor+selectables list of function related to what was typed,. same as any cad does its work. example. typing 'cop' allow the user to select "Copy"
   command as first o the list or the other below. add more command based on the tool available for faster edit. this is for advanced user that is an
   engineer. example of common commands: Copy, Move, Scale, Rotate, and other helping commands. this is for the all plans includes Asplan, asbuilt and CEF."

   One piece shared by the Drawing (index.html, app.js) and the CEF editor (modules/cef/cef.html, ui.js): each page attaches it to its plan with what
   its plan can do (GeCmd.attach(host)), and the commands are the ones its operations allow. On a computer, a letter typed on the plan (no field being
   typed in) opens the line: what is typed shows at the pointer with the matching commands under it (a name or an alias starting with it first: "cop"
   gives COPY, then the others), ↑ ↓ to go through them, Tab to complete, Enter or Space to run one, Esc to cancel; Space or Enter on the plan runs
   the last command again. A command asks step by step, in CAD's words ("Select objects:", "Base point:", "Second point or <use first point as
   displacement>:", "Scale factor or [Reference]:", "Rotation angle or [Reference]:"); a click on the plan answers (a point, or what is under it), or
   a value typed: a distance in metres along the pointer's direction ("5"), a displacement "5,3" (east, north; @ the same, # from the plan's own
   origin), "5<30" (5 m at 30°), a factor ("1.5" or "150%"), an angle in degrees (counter-clockwise), an option by its first letters; Enter takes the
   default; a right-click is Enter. What is selected before the command is what it works on; else it asks. A phone: the host's Command button opens
   the same list to search or scroll (no typing needed), and the bar at the foot of the plan shows the question with its options as buttons.
   Every command is one Undo step (the host folds the steps it made into one). Nothing here is loaded from the internet; nothing is kept. */
(function (root) {
  'use strict';
  const CANCEL = { cancel: true };
  const NUM = '[-+]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)';
  const RE_XY = new RegExp(`^(${NUM}),(${NUM})$`), RE_POL = new RegExp(`^(${NUM})<(${NUM})$`), RE_N = new RegExp(`^(${NUM})$`), RE_PCT = new RegExp(`^(${NUM})%$`);
  const r2 = (v) => Math.round(v * 100) / 100;
  const fmt = (v, dp) => { const k = Math.pow(10, dp == null ? 2 : dp), x = Math.round(v * k) / k; return String(Object.is(x, -0) ? 0 : x); };
  const deg = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const norm360 = (a) => { const x = ((a % 360) + 360) % 360; return Math.abs(x - 360) < 1e-9 ? 0 : x; };

  /* ---------- the parts that need no page (tests/command-line.test.cjs runs them in Node) ---------- */

  /** The commands matching what is typed (q), best first: its name or an alias exactly, then a name starting with it, an alias starting with it, a word
   *  of its caption starting with it, a name or a caption holding it; below them the others like it (the owner: "'cop' … "Copy" command as first o the
   *  list or the other below"): a name sharing its first letters (the more the higher), then one holding its letters in order. Among equals, the host's
   *  order (the most used first). */
  function match(cmds, q) {
    const Q = String(q == null ? '' : q).trim().toUpperCase().replace(/\s+/g, ''); const out = [];
    const pre = (a) => { let k = 0; while (k < a.length && k < Q.length && a[k] === Q[k]) k++; return k; };
    const inOrder = (a) => { let k = 0; for (const ch of a) if (ch === Q[k]) k++; return k === Q.length; };
    cmds.forEach((c, i) => {
      const N = c.name, A = c.alias || [], W = String(c.words || '').toUpperCase(); let s = null;
      if (!Q) s = 9; else if (N === Q || A.includes(Q)) s = 0; else if (N.startsWith(Q)) s = 1; else if (A.some((a) => a.startsWith(Q))) s = 2;
      else if (W.split(/[^A-Z0-9]+/).some((w) => w && w.startsWith(Q))) s = 3; else if (Q.length < 2) s = null; // (one letter: what starts with it only)
      else if (N.includes(Q)) s = 4; else if (W.replace(/[^A-Z0-9]+/g, '').includes(Q)) s = 5;
      else { const k = Math.max(pre(N), ...A.map(pre)); if (k >= 1) s = 7 - Math.min(k, 6) / 10; else if (inOrder(N)) s = 8; }
      if (s != null) out.push({ c, s, i });
    });
    return out.sort((a, b) => a.s - b.s || a.i - b.i).map((x) => x.c);
  }
  /** A number typed ("1.5", "150%": 1.5), or null. */
  function parseNum(s) { const t = String(s == null ? '' : s).trim().replace(/\s+/g, ''); let m = RE_N.exec(t); if (m) return +m[1]; m = RE_PCT.exec(t); return m ? +m[1] / 100 : null; }
  /** A point typed, as CAD's dynamic input takes it (o.base: the point before, so what is typed is from there; o.cursor: where the pointer is):
   *  "x,y" (from the base, else the plan's own coordinates), "@x,y" (from the base), "#x,y" (the plan's own), "d<a" (d metres at a degrees), "d" (d
   *  metres from the base towards the pointer: CAD's direct distance). [x, y], or null. */
  function parsePoint(s, o) {
    o = o || {}; let t = String(s == null ? '' : s).trim().replace(/\s+/g, ''); if (!t) return null;
    let rel = !!o.base, abs = false; if (t[0] === '@') { rel = true; t = t.slice(1); } else if (t[0] === '#') { rel = false; abs = true; t = t.slice(1); }
    const B = rel && o.base ? o.base : [0, 0]; let m = RE_XY.exec(t);
    if (m) return [B[0] + +m[1], B[1] + +m[2]];
    m = RE_POL.exec(t); if (m) { const d = +m[1], a = +m[2] * Math.PI / 180; return [B[0] + d * Math.cos(a), B[1] + d * Math.sin(a)]; }
    m = RE_N.exec(t); if (m && o.base && !abs) { const d = +m[1], c = o.cursor; let u = [1, 0]; if (c) { const dx = c[0] - o.base[0], dy = c[1] - o.base[1], l = Math.hypot(dx, dy); if (l > 1e-9) u = [dx / l, dy / l]; } return [o.base[0] + d * u[0], o.base[1] + d * u[1]]; }
    return null;
  }
  /** An option typed: the option whose name starts with it (or whose capitals spell it), or null. */
  function pickOpt(opts, s) { const t = String(s == null ? '' : s).trim().toUpperCase(); if (!t || !opts || !opts.length) return null; const nm = (o) => String(o.name || o).toUpperCase();
    return opts.find((o) => nm(o) === t) || opts.find((o) => (o.key || '').toUpperCase() === t) || opts.find((o) => nm(o).startsWith(t)) || null; }

  /* (stage 32, item 91) a selection box's look, the same on the Drawing, the CEF editor and the splicing drawings: a window (left to right)
     a solid blue outline and a light blue fill, a crossing (right to left) a dashed green outline and a light green fill (dash in px) */
  const boxStyle = { w: { stroke: 'rgba(28,126,214,.95)', fill: 'rgba(28,126,214,.10)', dash: [] }, c: { stroke: 'rgba(47,158,68,.95)', fill: 'rgba(47,158,68,.10)', dash: [6, 4] } };

  /* ---------- the page's part ---------- */
  const CSS = `
.gecmd-bar{position:absolute;left:12px;right:calc(var(--tap,48px) + 24px);bottom:12px;z-index:30;display:flex;flex-direction:column;gap:2px;padding:6px 8px;background:var(--surface,var(--panel,#fff));color:var(--ink,#17202b);border:1px solid var(--line,#cfd7e0);border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,.2);font:500 13px/1.3 var(--sans,var(--f-ui,system-ui,sans-serif))}
.gecmd-bar[hidden],.gecmd-tip[hidden],.gecmd-sheet[hidden]{display:none!important}
.gecmd-hist{display:flex;flex-direction:column;max-height:3.9em;overflow:hidden;color:var(--muted,#5a6675);font:500 12px/1.3 ui-monospace,Menlo,Consolas,monospace}
.gecmd-hist div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gecmd-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.gecmd-p{flex:none;max-width:100%;font:600 13px/1.3 ui-monospace,Menlo,Consolas,monospace;white-space:normal}
.gecmd-in{flex:1 1 90px;min-width:70px;height:32px;padding:0 8px;border:1px solid var(--line,#cfd7e0);border-radius:8px;background:var(--bg,var(--surf,#fff));color:inherit;font:600 14px ui-monospace,Menlo,Consolas,monospace;text-transform:uppercase}
.gecmd-in:focus{outline:2px solid var(--accent,#1c7ed6);outline-offset:0}
.gecmd-opts{display:contents}
.gecmd-b{flex:none;min-height:32px;padding:0 10px;border:1px solid var(--line,#cfd7e0);border-radius:8px;background:none;color:inherit;font:600 12.5px var(--sans,var(--f-ui,system-ui,sans-serif));cursor:pointer}
.gecmd-b:hover{background:rgba(127,127,127,.14)}.gecmd-b.ok{background:var(--accent,#1c7ed6);border-color:var(--accent,#1c7ed6);color:#fff}
.gecmd-tip{position:fixed;z-index:10050;min-width:180px;max-width:min(360px,calc(100vw - 16px));padding:5px 6px;background:var(--surface,var(--panel,#fff));color:var(--ink,#17202b);border:1px solid var(--accent,#1c7ed6);border-radius:8px;box-shadow:0 8px 22px rgba(0,0,0,.22);font:500 12.5px/1.3 var(--sans,var(--f-ui,system-ui,sans-serif));pointer-events:auto}
.gecmd-tt{font:600 12px/1.3 ui-monospace,Menlo,Consolas,monospace;color:var(--muted,#5a6675)}.gecmd-tv{font:700 14px/1.4 ui-monospace,Menlo,Consolas,monospace;min-height:1.4em}
.gecmd-tv:after{content:'';display:inline-block;width:1px;height:1.1em;margin-left:1px;vertical-align:-2px;background:currentColor;animation:gecmdblink 1s steps(1) infinite}@keyframes gecmdblink{50%{opacity:0}}
.gecmd-ro{font:600 12px ui-monospace,Menlo,Consolas,monospace;color:var(--accent,#1c7ed6)}
.gecmd-list{display:flex;flex-direction:column;max-height:260px;overflow:auto;margin-top:3px}
.gecmd-list .gecmd-g{padding:8px 6px 2px;font:700 11px var(--sans,system-ui,sans-serif);letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#5a6675)}
.gecmd-it{display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:baseline;width:100%;padding:4px 6px;border:0;border-radius:6px;background:none;color:inherit;text-align:left;cursor:pointer;font:inherit}
.gecmd-it b{font:700 12.5px ui-monospace,Menlo,Consolas,monospace}.gecmd-it i{font:500 11px ui-monospace,Menlo,Consolas,monospace;font-style:normal;color:var(--muted,#5a6675);justify-self:end}
.gecmd-it span{grid-column:1/-1;color:var(--muted,#5a6675);font-size:11.5px}
.gecmd-it[aria-selected=true],.gecmd-it:hover{background:var(--accent,#1c7ed6);color:#fff}.gecmd-it[aria-selected=true] i,.gecmd-it[aria-selected=true] span,.gecmd-it:hover i,.gecmd-it:hover span{color:#fff}
.gecmd-sheet{position:absolute;left:8px;right:8px;bottom:8px;top:8px;z-index:31;display:flex;flex-direction:column;gap:6px;padding:8px 10px;background:var(--surface,var(--panel,#fff));color:var(--ink,#17202b);border:1px solid var(--line,#cfd7e0);border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.25);font:500 14px/1.3 var(--sans,var(--f-ui,system-ui,sans-serif))}
.gecmd-sh{display:flex;align-items:center;gap:8px}.gecmd-sh b{flex:1;font-size:15px}
.gecmd-sheet .gecmd-q{height:40px;padding:0 10px;border:1px solid var(--line,#cfd7e0);border-radius:9px;background:var(--bg,var(--surf,#fff));color:inherit;font:600 15px ui-monospace,Menlo,Consolas,monospace;text-transform:uppercase}
.gecmd-sheet .gecmd-list{flex:1;min-height:0;max-height:none;gap:2px}.gecmd-sheet .gecmd-it{min-height:44px;padding:6px 8px;row-gap:1px}.gecmd-sheet .gecmd-b{min-height:40px;min-width:44px}
.gecmd-ov{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6}
.gecmd-pick,.gecmd-pick *{cursor:crosshair!important}
@media (max-width:699px){.gecmd-bar{left:6px;right:6px;bottom:6px}.gecmd-b{min-height:40px;min-width:44px}.gecmd-in{height:40px}}
`;
  function cssIn(doc) { if (doc.getElementById('gecmd-css')) return; const s = doc.createElement('style'); s.id = 'gecmd-css'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* The commands every host may have: shown when its operation (host.ops[op]) is there. name, alias (CAD's), words (the list's caption), group, need
     ('edit': the plan is changed), sel (it works on what is selected: noun then verb), run (the steps). Their order: the most used first. */
  const GROUPS = ['Edit', 'Look', 'Plan'];
  function stdCmds(H) {
    const O = H.ops || {}, has = (k) => typeof O[k] === 'function', L = [];
    const add = (c) => { if (!c.op || has(c.op)) L.push(c); };
    const words = H.words || {};
    add({ name: 'COPY', alias: ['CO', 'CP'], words: words.COPY || 'Copy', group: 'Edit', need: 'edit', sel: true, op: 'copy', run: runCopy });
    add({ name: 'MOVE', alias: ['M'], words: words.MOVE || 'Move', group: 'Edit', need: 'edit', sel: true, op: 'move', run: runMove });
    add({ name: 'ROTATE', alias: ['RO'], words: words.ROTATE || 'Rotate (turn)', group: 'Edit', need: 'edit', sel: true, op: 'rotate', run: runRotate });
    add({ name: 'SCALE', alias: ['SC'], words: words.SCALE || 'Scale (size)', group: 'Edit', need: 'edit', sel: true, op: 'scale', run: runScale });
    add({ name: 'ERASE', alias: ['E', 'DELETE', 'DEL'], words: words.ERASE || 'Erase (delete)', group: 'Edit', need: 'edit', sel: true, op: 'erase', run: (c) => runSel(c, 'erase') });
    add({ name: 'HIDE', alias: ['HI'], words: words.HIDE || 'Hide (leave off the plan)', group: 'Edit', need: 'edit', sel: true, op: 'hide', run: (c) => runSel(c, 'hide') });
    add({ name: 'SHOW', alias: ['UNHIDE', 'SH'], words: words.SHOW || 'Show what is hidden', group: 'Edit', need: 'edit', sel: true, op: 'show', run: runShow });
    add({ name: 'TEXT', alias: ['T', 'DTEXT', 'MTEXT'], words: words.TEXT || 'Text: a new text of yours', group: 'Edit', need: 'edit', op: 'text', run: runText });
    add({ name: 'COLOR', alias: ['COL', 'COLOUR'], words: words.COLOR || 'Colour', group: 'Edit', need: 'edit', sel: true, op: 'color', run: runColor });
    add({ name: 'DRAWORDER', alias: ['DR'], words: words.DRAWORDER || 'Draw order: front or back', group: 'Edit', need: 'edit', sel: true, op: 'order', run: runOrder });
    add({ name: 'MATCHPROP', alias: ['MA'], words: words.MATCHPROP || 'Match properties: the style of one onto others', group: 'Edit', need: 'edit', op: 'match', run: runMatch });
    add({ name: 'SELECTSIMILAR', alias: ['SELSIM', 'SIMILAR', 'ALLLIKE'], words: words.SELECTSIMILAR || 'Select all like it', group: 'Edit', need: 'edit', sel: true, op: 'similar', run: (c) => runSel(c, 'similar') });
    add({ name: 'RESET', alias: ['BACK'], words: words.RESET || 'Back to automatic', group: 'Edit', need: 'edit', sel: true, op: 'reset', run: runReset });
    add({ name: 'UNDO', alias: ['U'], words: 'Undo', group: 'Edit', need: 'edit', op: 'undo', fold: false, run: (c) => c.op('undo') });
    add({ name: 'REDO', alias: [], words: 'Redo', group: 'Edit', need: 'edit', op: 'redo', fold: false, run: (c) => c.op('redo') });
    add({ name: 'ZOOM', alias: ['Z'], words: words.ZOOM || 'Zoom: extents, window, selection', group: 'Look', op: 'zoom', run: runZoom });
    add({ name: 'PAN', alias: ['P'], words: 'Pan: move the view', group: 'Look', op: 'pan', run: runPan });
    add({ name: 'DIST', alias: ['DI'], words: 'Distance: measure in metres', group: 'Look', run: runDist });
    add({ name: 'ID', alias: [], words: words.ID || 'ID point: its coordinates', group: 'Look', run: runId });
    add({ name: 'REGEN', alias: ['RE', 'UPDATE'], words: words.REGEN || 'Update now (regenerate)', group: 'Plan', op: 'regen', run: (c) => c.op('regen') });
    add({ name: 'AUTOMATIC', alias: ['AUTO'], words: words.AUTOMATIC || 'Automatic: on or off', group: 'Plan', need: 'edit', op: 'auto', run: runAuto });
    add({ name: 'REARRANGE', alias: ['RA'], words: words.REARRANGE || 'Re-arrange automatically', group: 'Plan', need: 'edit', op: 'rearrange', run: (c) => c.op('rearrange') });
    add({ name: 'EXPORT', alias: ['EXP'], words: words.EXPORT || 'Export the plan', group: 'Plan', op: 'exportPlan', run: (c) => c.op('exportPlan') });
    add({ name: 'PLANSTYLE', alias: ['PS', 'STYLE'], words: words.PLANSTYLE || 'Plan style', group: 'Plan', op: 'planStyle', run: (c) => c.op('planStyle') });
    for (const c of H.more || []) L.push(c);
    return L.map((c, i) => [c, i]).sort((a, b) => (GROUPS.indexOf(a[0].group) - GROUPS.indexOf(b[0].group)) || a[1] - b[1]).map((x) => x[0]); // (the host's own commands in their group)
  }

  /* ---------- the commands' steps (c: the command's context, below) ---------- */
  async function selOrSay(c, o) { const ids = await c.sel(o); if (!ids.length) { c.say('Nothing selected'); return null; } return ids; }
  /** The first point, and the second: a displacement. typedBase: the base was typed (then Enter at the second point uses it as the displacement). */
  async function twoPoints(c, ids, o) {
    const b = await c.ask({ kind: 'point', prompt: 'Base point or [Displacement] <Displacement>:', opts: ['Displacement'], enter: true });
    if (b.enter || b.opt) { const d = await c.ask({ kind: 'point', prompt: 'Displacement <0,0>:', base: [0, 0], abs0: true, enter: true }); return d.pt ? [d.pt[0], d.pt[1]] : null; }
    const s = await c.ask({ kind: 'point', prompt: 'Second point or <use first point as displacement>:', base: b.pt, ghost: c.ghostMove(ids, b.pt), enter: true, esc: o && o.esc });
    if (s.pt) return [s.pt[0] - b.pt[0], s.pt[1] - b.pt[1], b.pt];
    if (s.enter && b.typed) return [b.pt[0], b.pt[1]];
    return null;
  }
  async function runMove(c) {
    const ids = await selOrSay(c); if (!ids) return;
    const d = await twoPoints(c, ids); if (!d) { c.say('Not moved'); return; }
    await c.op('move', ids, [d[0], d[1]]);
  }
  async function runCopy(c) {
    let ids = await selOrSay(c); if (!ids) return;
    if (c.has('copyCheck')) { const k = await c.op('copyCheck', ids); ids = (k && k.ids) || []; if (!ids.length) return; }
    const b = await c.ask({ kind: 'point', prompt: 'Base point or [Displacement] <Displacement>:', opts: ['Displacement'], enter: true });
    if (b.enter || b.opt) { const d = await c.ask({ kind: 'point', prompt: 'Displacement <0,0>:', base: [0, 0], enter: true }); if (d.pt) await c.op('copy', ids, [d.pt[0], d.pt[1]]); return; }
    let n = 0;
    for (;;) { // (CAD: copies until Enter or Esc; each one kept)
      const s = await c.ask({ kind: 'point', prompt: n ? 'Second point or <exit>:' : 'Second point or <use first point as displacement>:', base: b.pt, ghost: c.ghostMove(ids, b.pt), enter: true, esc: 'end' });
      if (s.pt) { await c.op('copy', ids, [s.pt[0] - b.pt[0], s.pt[1] - b.pt[1]]); n++; continue; }
      if (s.enter && !s.esc && !n && b.typed) await c.op('copy', ids, [b.pt[0], b.pt[1]]); // (Enter: the first point as the displacement; Esc: no copy)
      return;
    }
  }
  /** ROTATE and SCALE: about a base point (each item's place goes round it or from it, as CAD's), or Enter: each one about its own middle (as the
   *  toolbar's Turn and Size do). ROTATE of several picked (stage 32, item 96: a group is one unit): Enter turns the group about its middle (the
   *  hosts take no base point for a group so), and the prompt and the ghost say so. */
  async function baseOrOwn(c, grp) { const b = await c.ask({ kind: 'point', prompt: grp ? 'Base point or <about the group\'s middle>:' : 'Base point or <each about its own middle>:', enter: true }); return b.pt || null; }
  async function runRotate(c) {
    const ids = await selOrSay(c); if (!ids) return; const grp = ids.length > 1, base = await baseOrOwn(c, grp), piv = base || c.mid(ids), own = !base && !grp;
    const a = await c.ask({ kind: 'angle', prompt: 'Rotation angle or [Reference] <0>:', base: piv, opts: ['Reference'], enter: true, ghost: c.ghostTurn(ids, piv, own) });
    let d = 0;
    if (a.opt) { const r = await c.ask({ kind: 'angle', prompt: 'Reference angle <0>:', base: piv, enter: true }); const n = await c.ask({ kind: 'angle', prompt: 'New angle:', base: piv, ghost: c.ghostTurn(ids, piv, own, r.num || 0) }); d = (n.num || 0) - (r.num || 0); }
    else d = a.num || 0;
    if (Math.abs(((d + 540) % 360) - 180) < 1e-9) { c.say('Not turned (0°)'); return; }
    await c.op('rotate', ids, d, base);
  }
  async function runScale(c) {
    const ids = await selOrSay(c); if (!ids) return; const base = await baseOrOwn(c);
    const a = await c.ask({ kind: 'number', prompt: 'Scale factor or [Reference] <1>:', opts: ['Reference'], enter: true, min: 1e-6 });
    let f = 1;
    if (a.opt) { const r = await c.ask({ kind: 'number', prompt: 'Reference length <1>:', enter: true, min: 1e-6 }); const n = await c.ask({ kind: 'number', prompt: 'New length:', min: 1e-6 }); f = n.num / (r.num || 1); }
    else f = a.enter ? 1 : a.num;
    if (!(f > 0) || Math.abs(f - 1) < 1e-9) { c.say('Not sized (1)'); return; }
    await c.op('scale', ids, f, base);
  }
  async function runSel(c, op) { const ids = await selOrSay(c); if (!ids) return; await c.op(op, ids); }
  async function runShow(c) { const ids = c.pre(); await c.op('show', ids.length ? ids : null); }
  async function runReset(c) { const ids = c.pre(); await c.op('reset', ids.length ? ids : null); }
  async function runText(c) { const p = await c.ask({ kind: 'point', prompt: 'Text position:' }); await c.op('text', p.pt); }
  const COLS = [['Plan', 0], ['Red', 1], ['Yellow', 2], ['Green', 3], ['Cyan', 4], ['Blue', 5], ['Magenta', 6], ['Black', 7], ['Grey', 8]];
  async function runColor(c) {
    const ids = await selOrSay(c); if (!ids) return;
    const a = await c.ask({ kind: 'number', prompt: 'Colour [Red/Yellow/Green/Cyan/Blue/Magenta/Black/Grey/Plan] or 0–8 <Red>:', opts: COLS.map(([n, v]) => ({ name: n, key: n === 'Grey' ? 'GR' : n === 'Green' ? 'G' : n === 'Black' ? 'BL' : n === 'Blue' ? 'B' : '' , v })), enter: true, int: [0, 8] });
    const v = a.opt ? a.opt.v : a.enter ? 1 : a.num; await c.op('color', ids, v);
  }
  async function runOrder(c) {
    const ids = await selOrSay(c); if (!ids) return;
    const a = await c.ask({ kind: 'choice', prompt: 'Draw order [Front/Back/Forward/backWard] <Front>:', opts: [{ name: 'Front', v: 'front' }, { name: 'Back', v: 'back' }, { name: 'Forward', v: 'forward' }, { name: 'Backward', key: 'W', v: 'backward' }], enter: true });
    await c.op('order', ids, a.opt ? a.opt.v : 'front');
  }
  async function runMatch(c) {
    const src = await c.sel({ prompt: 'Select source object:', one: true, fresh: true }); if (!src.length) { c.say('Nothing selected'); return; }
    const to = await c.sel({ prompt: 'Select destination objects:', fresh: true, keep: src }); if (!to.length) { c.say('Nothing selected'); return; }
    await c.op('match', src[0], to);
  }
  async function runZoom(c) {
    const a = await c.ask({ kind: 'number', prompt: 'Zoom [Extents/Window/Selection/In/Out] or a factor <Extents>:', opts: [{ name: 'Extents', v: 'e' }, { name: 'Window', v: 'w' }, { name: 'Selection', key: 'S', v: 's' }, { name: 'In', v: 'in' }, { name: 'Out', v: 'out' }], enter: true, min: 1e-6 });
    const k = a.opt ? a.opt.v : a.enter ? 'e' : null;
    if (k === 'w') { const p = await c.ask({ kind: 'point', prompt: 'First corner:' }); const q = await c.ask({ kind: 'point', prompt: 'Opposite corner:', base: p.pt, ghost: (cur) => ({ polys: [[p.pt, [cur[0], p.pt[1]], cur, [p.pt[0], cur[1]]]] }) }); await c.op('zoom', 'w', p.pt, q.pt); return; }
    if (k === 's') { const ids = c.pre().length ? c.pre() : await c.sel(); if (!ids.length) { c.say('Nothing selected'); return; } await c.op('zoom', 's', ids); return; }
    if (k) { await c.op('zoom', k); return; }
    await c.op('zoom', 'f', a.num);
  }
  async function runPan(c) {
    const p = await c.ask({ kind: 'point', prompt: 'Base point:' });
    const q = await c.ask({ kind: 'point', prompt: 'Second point:', base: p.pt, ghost: (cur) => ({ lines: [[p.pt, cur]] }) });
    await c.op('pan', [q.pt[0] - p.pt[0], q.pt[1] - p.pt[1]]);
  }
  async function runDist(c) {
    const p = await c.ask({ kind: 'point', prompt: 'First point:' });
    const q = await c.ask({ kind: 'point', prompt: 'Second point:', base: p.pt, ghost: (cur) => ({ lines: [[p.pt, cur]] }) });
    const dx = q.pt[0] - p.pt[0], dy = q.pt[1] - p.pt[1];
    c.say(`Distance = ${fmt(Math.hypot(dx, dy))} m, angle ${fmt(norm360(deg(p.pt, q.pt)), 1)}°, ΔX (east) = ${fmt(dx)} m, ΔY (north) = ${fmt(dy)} m`, true);
  }
  async function runId(c) { const p = await c.ask({ kind: 'point', prompt: 'Point:' }); c.say(c.has('idSay') ? await c.op('idSay', p.pt) : `X = ${fmt(p.pt[0])}  Y = ${fmt(p.pt[1])}`, true); }
  async function runAuto(c) {
    const on = c.has('autoNow') ? !!(await c.op('autoNow')) : null;
    const a = await c.ask({ kind: 'choice', prompt: `Automatic [On/Off] <${on === null ? 'On' : on ? 'Off' : 'On'}>:${on === null ? '' : ` (now ${on ? 'On' : 'Off'})`}`, opts: [{ name: 'On', v: true }, { name: 'Off', v: false }], enter: true });
    await c.op('auto', a.opt ? a.opt.v : on === null ? true : !on);
  }

  /* ---------- attach: the line on one plan ---------- */
  /** host: { name, bar (the element the bar sits in, positioned), ov (the element the guide lines are drawn over: the plan), on() (the line can work now),
   *  keyOk(e) (a key on the page may open it), keep(k) (a letter the page keeps for itself now), phone(), toWorld(x, y) (screen → plan metres),
   *  toScreen(p), sel(), selSet(ids, keep) (the host shows them selected), pick(p, e) (the id under a click, or null), all() (every id), outline(id)
   *  ({ pts, closed } in plan metres), selDraw (the host draws a selection itself), edit() (Edit on: true, or false with why said), mark() / merge(mark,
   *  what) (the Undo steps made meanwhile folded into one), alive() (the plan still there: else a command is cancelled; default on()), ops { … }, more [commands],
   *  words { NAME: caption }, say(t) (a message the page shows),
   *  log(what, o), inBox(p0, p1, mode) (optional: the ids in the box from corner p0 to p1, plan units; mode 'w' a window: only what is wholly
   *  inside, 'c' a crossing: what is inside or touched) }. Returns the controller: open(text), list(), run(name), cancel(), wants(), tap(p, e),
   *  enter(), state(), cmds(), boxSel(ids, remove).
   *  (stage 32, item 91, the owner: "if clicked and drag from left to right creates a selection box that selects only objects completely inside
   *  the box, while dragging from right to left creates a selection box that selects anything inside or touched by the box") with inBox, "Select
   *  objects:" offers All / Window / Crossing (typed A, W, C, or a button): Window and Crossing ask for the box's two corners and add what is in it;
   *  a box the host draws itself (a drag) while "Select objects:" waits is handed over with boxSel(ids, remove): added to what the command will
   *  work on, or taken from it (remove: Shift held); false when no "Select objects:" waits (the host selects as it does). GeCmd.boxStyle: the
   *  box's look, the same on every plan (window: a solid blue outline, a light blue fill; crossing: a dashed green outline, a light green fill). */
  function attach(H) {
    const bar0 = H.bar, doc = bar0.ownerDocument, win = doc.defaultView; cssIn(doc);
    const st = { open: false, run: null, wait: null, last: null, hist: [], hi: 0, list: [], sel: [], cur: null, curPx: null, sheet: false, flash: 0, raf: 0 };
    const cmds = () => stdCmds(H);
    const byName = (n) => { const N = String(n || '').toUpperCase(); return cmds().find((c) => c.name === N || (c.alias || []).includes(N)) || null; };
    const isPhone = () => (H.phone ? !!H.phone() : !!(win.matchMedia && win.matchMedia('(hover: none) and (pointer: coarse)').matches));
    const log = (w, o) => { try { if (H.log) H.log(w, o); } catch (e) { /* (the log is the page's) */ } };
    // the bar at the foot of the plan
    const bar = doc.createElement('div'); bar.className = 'gecmd-bar'; bar.hidden = true; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Command line');
    bar.innerHTML = '<div class="gecmd-hist" aria-live="polite"></div><div class="gecmd-row"><label class="gecmd-p"></label><input class="gecmd-in" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" aria-label="Command or value"><span class="gecmd-opts"></span><button type="button" class="gecmd-b ok" data-k="enter" title="Enter (or Space, or a right-click on the plan)">Enter</button><button type="button" class="gecmd-b" data-k="esc" aria-label="Cancel (Esc)" title="Cancel (Esc)">✕</button></div>';
    bar0.appendChild(bar);
    const inp = bar.querySelector('.gecmd-in'), lbl = bar.querySelector('.gecmd-p'), opts = bar.querySelector('.gecmd-opts'), histEl = bar.querySelector('.gecmd-hist');
    lbl.id = `gecmd-p-${H.name || 'x'}`; inp.setAttribute('aria-describedby', lbl.id);
    // what is typed, at the pointer, and the list under it (a computer)
    const tip = doc.createElement('div'); tip.className = 'gecmd-tip'; tip.hidden = true; tip.innerHTML = '<div class="gecmd-tt"></div><div class="gecmd-tv"></div><div class="gecmd-ro"></div><div class="gecmd-list" role="listbox" aria-label="Commands"></div>'; doc.body.appendChild(tip);
    const tipT = tip.querySelector('.gecmd-tt'), tipV = tip.querySelector('.gecmd-tv'), tipR = tip.querySelector('.gecmd-ro'), tipL = tip.querySelector('.gecmd-list');
    // the list to search or scroll (a phone's Command button; a computer's too)
    const sheet = doc.createElement('div'); sheet.className = 'gecmd-sheet'; sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Commands');
    sheet.innerHTML = '<div class="gecmd-sh"><b>Commands</b><button type="button" class="gecmd-b" data-k="close" aria-label="Close the commands">✕</button></div><input class="gecmd-q" type="search" placeholder="Search: COPY, CO, move…" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Search the commands"><div class="gecmd-list" role="listbox" aria-label="Commands"></div>';
    bar0.appendChild(sheet); const shQ = sheet.querySelector('.gecmd-q'), shL = sheet.querySelector('.gecmd-list');
    // the guide lines (rubber band, what moves) over the plan
    const ov = doc.createElement('canvas'); ov.className = 'gecmd-ov'; ov.setAttribute('aria-hidden', 'true'); (H.ov || bar0).appendChild(ov);

    const histAdd = (t) => { st.hist.push(String(t)); if (st.hist.length > 60) st.hist.shift(); histDraw(); };
    const histDraw = () => { histEl.innerHTML = st.hist.slice(-3).map((t) => `<div>${esc(t)}</div>`).join(''); };
    const say = (t, keep) => { histAdd(t); if (H.say && (keep || !st.open)) H.say(t); };

    /* the list of commands for what is typed */
    function listItems(q, el, hi, grouped) {
      const L = match(cmds(), q); let html = '', g = null;
      L.forEach((c, k) => { if (grouped && !String(q || '').trim() && c.group !== g) { g = c.group; html += `<div class="gecmd-g">${esc(g || '')}</div>`; }
        html += `<button type="button" class="gecmd-it" role="option" data-n="${esc(c.name)}" aria-selected="${k === hi}"><b>${esc(c.name)}</b><i>${esc((c.alias || []).join(', '))}</i><span>${esc(c.words || '')}</span></button>`; });
      el.innerHTML = html || '<div class="gecmd-g">No command like that</div>'; return L;
    }
    function tipPlace() {
      if (tip.hidden) return; const r = tip.getBoundingClientRect(), W = win.innerWidth, Hh = win.innerHeight; let x, y;
      if (st.curPx) { x = st.curPx[0] + 16; y = st.curPx[1] + 18; } else { const b = inp.getBoundingClientRect(); x = b.left; y = b.top - r.height - 8; }
      if (x + r.width > W - 8) x = Math.max(8, (st.curPx ? st.curPx[0] - 16 : W) - r.width); if (y + r.height > Hh - 8) y = Math.max(8, (st.curPx ? st.curPx[1] - 12 : Hh) - r.height);
      tip.style.left = `${Math.round(x)}px`; tip.style.top = `${Math.round(y)}px`;
    }
    /* the bar and the tip as they are now */
    function render() {
      const W = st.wait, t = inp.value;
      lbl.textContent = W ? `${st.run ? st.run.cmd.name : ''} ${W.prompt}${W.kind === 'select' && st.sel.length && !W.one ? ` (${st.sel.length} selected)` : ''}`.trim() : 'Command:';
      let ob = '';
      if (W) { for (const o of W.opts || []) { const n = o.name || o; ob += `<button type="button" class="gecmd-b" data-o="${esc(n)}">${esc(n)}</button>`; } }
      opts.innerHTML = ob; bar.querySelector('[data-k="enter"]').textContent = W && W.kind === 'select' && !W.one ? (st.sel.length ? `Done (${st.sel.length})` : 'Done') : 'Enter';
      // the tip: a computer, while the line is open
      const showTip = st.open && !isPhone() && !st.sheet;
      tip.hidden = !showTip;
      if (showTip) {
        tipT.textContent = lbl.textContent; tipV.textContent = t.toUpperCase(); tipR.textContent = st.ro || '';
        if (!W) { st.list = listItems(t, tipL, st.hi, false); tipL.hidden = !t.trim(); }
        else { const O = (W.opts || []).filter((o) => !t.trim() || String(o.name || o).toUpperCase().startsWith(t.trim().toUpperCase())); tipL.hidden = !O.length || !t.trim(); st.list = [];
          tipL.innerHTML = O.map((o) => `<button type="button" class="gecmd-it" role="option" data-o="${esc(o.name || o)}"><b>${esc(o.name || o)}</b><i></i></button>`).join(''); }
        tipPlace();
      }
    }
    function open(text, how) {
      if (!H.on()) return false;
      const was = st.open; st.open = true; bar.hidden = false; if (H.bar.classList) H.bar.classList.add('gecmd-on');
      if (text != null) inp.value = text; st.hi = 0; render(); loop();
      if (how !== 'list' && !isPhone()) { try { inp.focus({ preventScroll: true }); const n = inp.value.length; inp.setSelectionRange(n, n); } catch (e) { /* not focusable yet */ } }
      if (!was) log('cmd.open', { how: how || 'key' }); return true;
    }
    function close() {
      st.open = false; bar.hidden = true; tip.hidden = true; inp.value = ''; st.list = []; st.ro = ''; if (H.bar.classList) H.bar.classList.remove('gecmd-on');
      if (doc.activeElement === inp) inp.blur(); ovClear();
    }
    function listOpen() { // (a phone's Command button; a computer's too)
      if (!H.on()) return false; if (st.run) cancel(); st.sheet = true; sheet.hidden = false; shQ.value = ''; listItems('', shL, -1, true); tip.hidden = true; loop();
      if (!isPhone()) try { shQ.focus({ preventScroll: true }); } catch (e) { /* */ }
      log('cmd.list', {}); return true;
    }
    function listClose() { st.sheet = false; sheet.hidden = true; if (doc.activeElement === shQ) shQ.blur(); }

    /* a command run: its steps, one at a time; the Undo steps it made folded into one */
    async function exec(c, how) {
      if (st.run) cancel(); listClose();
      if (!H.on()) return;
      if (c.need === 'edit' && H.edit && !(await H.edit(c))) { close(); return; }
      const run = { cmd: c, pre: c.sel ? (H.sel() || []).slice() : [], dead: false }; st.run = run; st.last = c.name; st.sel = run.pre.slice();
      open('', how === 'list' ? 'list' : 'run'); inp.value = ''; histAdd(`Command: ${c.name}`); log('cmd.run', { cmd: c.name, how: how || 'typed', pre: run.pre.length });
      if (H.bar.classList) H.bar.classList.add('gecmd-run');
      const mark = c.fold !== false && H.mark ? H.mark() : null;
      try { await c.run(ctx(run)); }
      catch (e) { if (e === CANCEL) histAdd('*Cancel*'); else { histAdd(`Not done: ${(e && e.message) || e}`); log('cmd.fail', { cmd: c.name, err: String((e && e.message) || e) }); if (H.say) H.say(`${c.name}: not done (${(e && e.message) || e})`); } }
      finally {
        if (c.fold !== false && H.merge) { try { H.merge(mark, c.name); } catch (e) { log('cmd.merge', { err: String(e) }); } }
        if (st.run === run) { st.run = null; st.wait = null; st.ghost = null; st.ro = ''; if (H.bar.classList) H.bar.classList.remove('gecmd-run', 'gecmd-pick'); close(); }
      }
    }
    function cancel() { const W = st.wait; if (!st.run) { close(); return; } st.run.dead = true; if (W) { st.wait = null; if (W.esc === 'end') W.res({ enter: true, esc: true }); else W.rej(CANCEL); } }

    /* what a command asks with (c) */
    function ctx(run) {
      const alive = () => { if (run.dead || st.run !== run) throw CANCEL; };
      const c = {
        has: (k) => !!(H.ops && typeof H.ops[k] === 'function'),
        pre: () => run.pre.slice(),
        say: (t, keep) => say(t, keep),
        async op(k, ...a) { alive(); const r = await H.ops[k](...a); if (r && r.say) say(r.say, true); alive(); return r; },
        ask(spec) { alive(); return new Promise((res, rej) => { st.wait = { ...spec, res, rej }; inp.value = ''; st.ro = ''; st.ghost = spec.ghost || null; if (H.bar.classList) H.bar.classList.toggle('gecmd-pick', spec.kind !== 'choice'); render(); }).then((v) => { histAdd(`${spec.prompt} ${v.say != null ? v.say : ''}`.trim()); st.ghost = null; return v; }); },
        async sel(o) {
          o = o || {};
          if (!o.fresh && run.pre.length) { const ids = run.pre.filter((id) => !H.has || H.has(id)); if (ids.length) { histAdd(`${ids.length} selected`); return ids; } }
          st.sel = []; H.selSet(o.keep ? o.keep.slice() : []);
          for (;;) {
            const bx = !o.one && typeof H.inBox === 'function';
            const r = await c.ask({ kind: 'select', prompt: o.prompt || 'Select objects:', one: !!o.one, opts: o.one ? [] : bx ? ['All', 'Window', 'Crossing'] : ['All'], enter: true, keep: o.keep });
            if (r.sel) return r.sel;
            if (bx && (r.opt === 'Window' || r.opt === 'Crossing')) { // (item 91) the box's two corners, then what is in it
              const mode = r.opt === 'Window' ? 'w' : 'c', a = await c.ask({ kind: 'point', prompt: 'First corner:' });
              const b = await c.ask({ kind: 'point', prompt: 'Other corner:', base: a.pt, ghost: (cur) => ({ box: { a: a.pt, b: cur, mode }, ro: mode === 'w' ? 'Window: what is wholly inside' : 'Crossing: what is inside or touched' }) });
              boxAdd(H.inBox(a.pt, b.pt, mode) || [], false, o.keep); continue;
            }
            if (r.opt) { st.sel = (H.all ? H.all() : []).slice(); H.selSet(st.sel); histAdd(`${st.sel.length} found`); render(); continue; }
            return st.sel.slice();
          }
        },
        /** the middle of what is selected (plan metres) */
        mid(ids) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const id of ids) { const o = H.outline(id); for (const p of (o && o.pts) || []) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } } return x1 >= x0 ? [(x0 + x1) / 2, (y0 + y1) / 2] : [0, 0]; },
        ghostMove: (ids, b) => (cur) => { const dx = cur[0] - b[0], dy = cur[1] - b[1]; return { lines: [[b, cur]], polys: outl(ids).map((o) => ({ ...o, pts: o.pts.map((p) => [p[0] + dx, p[1] + dy]) })), ro: `${fmt(Math.hypot(dx, dy))} m < ${fmt(norm360(deg(b, cur)), 1)}°` }; },
        ghostTurn: (ids, piv, own, ref) => (cur) => { const a = deg(piv, cur) - (ref || 0), r = a * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
          const rot = (p, o) => { const x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * cs - y * sn, o[1] + x * sn + y * cs]; };
          return { lines: [[piv, cur]], polys: outl(ids).map((o) => { const m = own ? midOf(o.pts) : piv; return { ...o, pts: o.pts.map((p) => rot(p, m)) }; }), ro: `${fmt(norm360(a), 1)}°` }; },
      };
      return c;
    }
    const outl = (ids) => ids.map((id) => H.outline(id)).filter((o) => o && o.pts && o.pts.length);
    const midOf = (P) => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return [(x0 + x1) / 2, (y0 + y1) / 2]; };

    /* an answer: typed (Enter, Space), a click on the plan (tap), an option's button, Enter's button */
    function answer(v) { const W = st.wait; if (!W) return; st.wait = null; inp.value = ''; W.res(v); }
    function submit() {
      const W = st.wait, t = inp.value.trim();
      if (st.sheet) return;
      if (!W) { // the command line itself: the command typed (its name or alias), else the one lit in the list; nothing typed: the last one again
        if (!t) { if (st.last && byName(st.last)) { exec(byName(st.last), 'repeat'); return; } close(); return; }
        const c = byName(t) || (st.list.length ? st.list[Math.min(st.hi, st.list.length - 1)] : match(cmds(), t)[0]);
        if (!c) { histAdd(`Unknown command "${t.toUpperCase()}": type a part of its name, the list shows the commands like it`); inp.value = ''; render(); return; }
        exec(c, 'typed'); return;
      }
      if (!t) { if (W.enter || W.kind === 'select') { answer({ enter: true, say: '' }); return; } histAdd(`${W.prompt} (a value or a click on the plan)`); return; }
      const o = pickOpt(W.opts, t); if (o && !(W.kind === 'number' && parseNum(t) != null)) { answer({ opt: o, say: o.name || o }); return; }
      if (W.kind === 'point') { const p = parsePoint(t, { base: W.abs0 ? [0, 0] : W.base, cursor: st.cur }); if (p) { answer({ pt: p, typed: true, say: t.toUpperCase() }); return; } }
      else if (W.kind === 'angle') { const n = parseNum(t); if (n != null) { answer({ num: n, say: `${t}°` }); return; } }
      else if (W.kind === 'number') { const n = parseNum(t); if (n != null && (!W.int || (Number.isInteger(n) && n >= W.int[0] && n <= W.int[1])) && (W.min == null || n >= W.min)) { answer({ num: n, say: t }); return; } }
      else if (W.kind === 'select' && /^ALL$/i.test(t)) { answer({ opt: 'All', say: 'ALL' }); return; }
      histAdd(`${t.toUpperCase()}: not understood. ${W.kind === 'point' ? 'Click the plan, or type x,y or a distance' : W.kind === 'angle' ? 'Type an angle in degrees, or click the plan' : W.kind === 'number' ? (W.int ? `Type ${W.int[0]} to ${W.int[1]}, or an option` : 'Type a number, or an option') : W.kind === 'select' ? 'Click what to select, then Enter' : 'Type an option'}`);
      inp.value = ''; render();
    }
    /** A click on the plan while a command waits (p: plan metres; e: the event): true when taken. */
    function tap(p, e) {
      const W = st.wait; if (!W || !p) return false;
      if (W.kind === 'select') {
        const id = H.pick(p, e); if (!id) { histAdd('Nothing there: click on what to select'); render(); return true; }
        if (W.one) { H.selSet([...(W.keep || []), id]); answer({ sel: [id], say: '1 selected' }); return true; }
        const k = st.sel.indexOf(id); if (k >= 0) st.sel.splice(k, 1); else st.sel.push(id); H.selSet([...(W.keep || []), ...st.sel]); render(); return true;
      }
      if (W.kind === 'point') { answer({ pt: [p[0], p[1]], say: '' }); return true; }
      if (W.kind === 'angle' && W.base) { const a = deg(W.base, p); answer({ num: a, say: `${fmt(norm360(a), 1)}°` }); return true; }
      return true; // (a number or a choice: a click does not answer; typed, or a button)
    }
    /** Whether a command waits for an answer: the page's own clicks on the plan are then the command's (a drag still pans, two fingers still zoom). */
    const wants = () => !!st.wait;
    /** (item 91) what a box took: added to what is being selected (remove: taken from it) */
    function boxAdd(ids, remove, keep) {
      let n = 0; for (const id of ids || []) { const k = st.sel.indexOf(id); if (remove) { if (k >= 0) { st.sel.splice(k, 1); n++; } } else if (k < 0 && !(keep || []).includes(id)) { st.sel.push(id); n++; } }
      H.selSet([...(keep || []), ...st.sel]); histAdd(remove ? `${n} removed, ${st.sel.length} selected` : `${n} found, ${st.sel.length} selected`); render(); log('cmd.box', { n, remove: !!remove });
    }
    /** A box the host drew (a drag) while "Select objects:" waits: true when taken. */
    function boxSel(ids, remove) {
      const W = st.wait; if (!W || W.kind !== 'select') return false;
      if (W.one) { const id = (ids || [])[0]; if (!id) { histAdd('Nothing in the box: click on what to select'); render(); return true; } H.selSet([...(W.keep || []), id]); answer({ sel: [id], say: '1 selected' }); return true; }
      boxAdd(ids, remove, W.keep); return true;
    }

    /* the keys: typed into the line (its field focused, or the plan's: the field takes them) */
    function key(e) {
      const k = e.key, W = st.wait;
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); if (st.run) cancel(); else close(); return true; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); e.stopPropagation(); submit(); return true; }
      if (!W && (k === 'ArrowDown' || k === 'ArrowUp')) { e.preventDefault(); e.stopPropagation(); if (st.list.length) { st.hi = (st.hi + (k === 'ArrowDown' ? 1 : -1) + st.list.length) % st.list.length; render(); } return true; }
      if (k === 'Tab') { e.preventDefault(); e.stopPropagation(); if (!W && st.list.length) { inp.value = st.list[Math.min(st.hi, st.list.length - 1)].name; st.hi = 0; render(); } else if (W && W.opts && W.opts.length) { const o = pickOpt(W.opts, inp.value) || W.opts[0]; inp.value = String(o.name || o); render(); } return true; }
      if (k === 'Backspace' && !inp.value && !st.run) { e.preventDefault(); e.stopPropagation(); close(); return true; }
      return false;
    }
    inp.addEventListener('keydown', (e) => { if (e.isComposing) return; if (!key(e)) e.stopPropagation(); }); // (the page's own keys never see what is typed here)
    inp.addEventListener('input', () => { st.hi = 0; render(); });
    bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault();
      if (b.dataset.k === 'esc') { if (st.run) cancel(); else close(); return; }
      if (b.dataset.k === 'enter') { submit(); return; }
      if (b.dataset.o != null) { const W = st.wait; if (!W) return; const o = pickOpt(W.opts, b.dataset.o); if (o) answer({ opt: o, say: o.name || o }); } });
    bar.addEventListener('contextmenu', (e) => e.stopPropagation());
    tip.addEventListener('mousedown', (e) => e.preventDefault()); // (the field keeps the keys)
    tip.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault();
      if (b.dataset.n) { const c = byName(b.dataset.n); if (c) exec(c, 'list'); } else if (b.dataset.o != null && st.wait) { const o = pickOpt(st.wait.opts, b.dataset.o); if (o) answer({ opt: o, say: o.name || o }); } });
    sheet.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault();
      if (b.dataset.k === 'close') { listClose(); return; } if (b.dataset.n) { const c = byName(b.dataset.n); if (c) exec(c, 'list'); } });
    shQ.addEventListener('input', () => listItems(shQ.value, shL, shQ.value.trim() ? 0 : -1, true));
    shQ.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); listClose(); } else if (e.key === 'Enter') { e.preventDefault(); const L = match(cmds(), shQ.value); if (L[0]) exec(L[0], 'list'); } });
    // a key on the page (capture: before the page's own keys)
    win.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (st.sheet) { if (e.key === 'Escape' && !sheet.contains(e.target)) { e.preventDefault(); e.stopPropagation(); listClose(); } return; }
      if (e.target === inp) return;
      if (st.open) { // (the line open, its field not focused: a click on the plan took it; the keys still go to the line)
        if (!H.on() || !H.keyOk(e, true)) return;
        if (key(e)) return;
        if (e.key.length === 1) { e.preventDefault(); e.stopPropagation(); inp.value += e.key; st.hi = 0; render(); if (!isPhone()) try { inp.focus({ preventScroll: true }); } catch (x) { /* */ } }
        else if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); inp.value = inp.value.slice(0, -1); render(); }
        return;
      }
      if (!H.on() || !H.keyOk(e)) return;
      const k = e.key;
      if (k.length === 1 && /[A-Za-z]/.test(k)) { if (H.keep && H.keep(k.toLowerCase(), e)) return; e.preventDefault(); e.stopPropagation(); open(k, 'key'); return; }
      if ((k === ' ' || k === 'Enter') && st.last && byName(st.last) && H.keyOk(e, 'repeat')) { e.preventDefault(); e.stopPropagation(); exec(byName(st.last), 'repeat'); }
    }, true);
    // the pointer: where it is (the tip follows it; a point typed as a distance goes its way); a right-click while a command waits: Enter
    win.addEventListener('pointermove', (e) => { st.curPx = [e.clientX, e.clientY]; if (!st.open && !st.run) return; try { st.cur = H.toWorld(e.clientX, e.clientY); } catch (x) { st.cur = null; } if (!tip.hidden) tipPlace(); }, { passive: true, capture: true });
    win.addEventListener('contextmenu', (e) => { if (!st.wait || !H.ov.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); if (st.wait.kind === 'select' || st.wait.enter) answer({ enter: true, say: '' }); }, true);

    /* the guides over the plan: what is selected (when the host does not draw it), the base point, the rubber band to the pointer, what would move there */
    function ovClear() { const g = ov.getContext('2d'); g.clearRect(0, 0, ov.width, ov.height); }
    function loop() { if (st.raf) return; const step = () => { st.raf = 0; if (!st.open && !st.run && !st.sheet) { ovClear(); return; } if (!(H.alive ? H.alive() : H.on())) { if (st.run) cancel(); if (st.sheet) listClose(); if (!st.run && st.open) close(); } try { ovDraw(); } catch (e) { /* (the plan being drawn anew: the next frame) */ } st.raf = win.requestAnimationFrame(step); }; st.raf = win.requestAnimationFrame(step); } // (the plan gone (closed, another screen over it): the command cancelled, the line and the list put away)
    function ovDraw() {
      const host = H.ov || bar0, R = host.getBoundingClientRect(), d = win.devicePixelRatio || 1, w = Math.round(R.width * d), h = Math.round(R.height * d);
      if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
      const g = ov.getContext('2d'); g.clearRect(0, 0, w, h); const W = st.wait;
      const P = (p) => { const s = H.toScreen(p); return [(s[0] - R.left) * d, (s[1] - R.top) * d]; };
      const path = (pts, closed) => { g.beginPath(); pts.forEach((p, i) => { const q = P(p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); if (closed) g.closePath(); g.stroke(); };
      g.lineWidth = 1.5 * d; g.lineJoin = 'round';
      if (!H.selDraw && st.run) { g.strokeStyle = 'rgba(201,106,0,.95)'; g.setLineDash([5 * d, 3 * d]); for (const o of outl(st.sel.length ? st.sel : (st.run.pre || []))) path(o.pts, o.closed !== false); }
      st.ro = '';
      if (W && W.base && st.cur && W.kind !== 'select') {
        const G = W.ghost ? W.ghost(st.cur) : { lines: [[W.base, st.cur]] };
        if (G.box) { const A = G.box.a, B = G.box.b, y = boxStyle[G.box.mode === 'c' ? 'c' : 'w']; g.setLineDash(y.dash.map((v) => v * d)); g.fillStyle = y.fill; g.strokeStyle = y.stroke; g.beginPath(); [[A[0], A[1]], [B[0], A[1]], [B[0], B[1]], [A[0], B[1]]].forEach((p, i) => { const q = P(p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); g.stroke(); }
        st.ro = G.ro || (W.kind === 'point' ? `${fmt(Math.hypot(st.cur[0] - W.base[0], st.cur[1] - W.base[1]))} m < ${fmt(norm360(deg(W.base, st.cur)), 1)}°` : W.kind === 'angle' ? `${fmt(norm360(deg(W.base, st.cur)), 1)}°` : '');
        g.setLineDash([6 * d, 4 * d]); g.strokeStyle = 'rgba(28,126,214,.95)'; for (const L of G.lines || []) path(L, false);
        g.setLineDash([]); g.strokeStyle = 'rgba(230,73,128,.95)'; for (const o of G.polys || []) path(o.pts || o, o.closed !== false);
        const b = P(W.base); g.setLineDash([]); g.strokeStyle = 'rgba(28,126,214,1)'; g.beginPath(); g.moveTo(b[0] - 6 * d, b[1]); g.lineTo(b[0] + 6 * d, b[1]); g.moveTo(b[0], b[1] - 6 * d); g.lineTo(b[0], b[1] + 6 * d); g.stroke();
      }
      if (!tip.hidden && tipR.textContent !== (st.ro || '')) tipR.textContent = st.ro || '';
    }

    log('cmd.attach', { n: cmds().length });
    return {
      boxSel,
      open: (t) => open(t == null ? '' : t, 'api'), list: listOpen, listClose, cancel, close, wants, tap, enter: () => { if (st.wait) answer({ enter: true, say: '' }); else submit(); },
      run: (n) => { const c = byName(n); if (c) exec(c, 'api'); return !!c; }, cmds: () => cmds().map((c) => ({ name: c.name, alias: (c.alias || []).slice(), words: c.words, group: c.group })),
      busy: () => !!st.run,
      state: () => ({ open: st.open, cmd: st.run ? st.run.cmd.name : null, prompt: st.wait ? st.wait.prompt : st.open ? 'Command:' : null, kind: st.wait ? st.wait.kind : null, text: inp.value, list: st.open && !st.wait && !tip.hidden && !tipL.hidden ? st.list.map((c) => c.name) : [], hi: st.hi, hist: st.hist.slice(), sel: st.sel.slice(), last: st.last, sheet: st.sheet, sheetList: st.sheet ? [...shL.querySelectorAll('.gecmd-it')].map((b) => b.dataset.n) : [], tip: !tip.hidden, bar: !bar.hidden, wants: wants(), ro: st.ro || '' }),
    };
  }

  root.GeCmd = { attach, match, parsePoint, parseNum, pickOpt, boxStyle, version: 1 };
})(typeof window !== 'undefined' ? window : globalThis);
