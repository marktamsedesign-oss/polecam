/* (stage 37, item 138, Edit text) The owner, on the splicing details' labels and the CEF plan's: "can you allow text edit same as the asplan ? do this
   for CEF only and includes highlighter and a shadow color shading" (both the Splicing details, single line and detailed, and the CEF plan).

   The As-Plan Drawing's Edit text dialog (app.js drwTxtOpen, index.html #drawTxtBox: its look and its controls), shared by the splicing details' page
   (modules/splice/page/edit.js) and the CEF editor (modules/cef/ui.js), as the command line (cmdline.js) and the box selection (boxsel.js) are:
   - the text, one line per line (the host says which lines come from a record);
   - its format over it: align left / centre / right, wrap at a width, line spacing − 1× +, the font (as the drawing, or a few fonts every PDF and CAD
     program has), bold, italic, underline, size A− 1× A+, colour;
   - Highlight (a fill behind the text: the Drawing's palette and any colour) and Shadow (a copy of the letters a little down and to the right, in its
     colour, behind them; Off, its colours and any colour);
   - This one / All like it (the host says what "like it" is: "every closure's name").
   The host gives the values as the label is drawn and gets back only what was changed; it keeps and prints them. Esc or Cancel: nothing; Ctrl+Enter or
   Save: saved. A phone's tap that opened it does not reach its buttons. Nothing here is loaded from the internet; nothing is kept. */
(function (root) {
  'use strict';
  /* the icons (the Drawing's ce-al … ce-txtp, ce-hl), drawn here so that a page needs no symbol of its own */
  const ICO = {
    al: 'M3 4.5h14M3 8.2h9M3 11.8h14M3 15.5h9', ac: 'M3 4.5h14M5.5 8.2h9M3 11.8h14M5.5 15.5h9', ar: 'M3 4.5h14M8 8.2h9M3 11.8h14M8 15.5h9',
    wrap: 'M2.5 4.5h15M2.5 9.5h12.5a2.5 2.5 0 0 1 0 5H10M12 12.5l-2 2 2 2M2.5 14.5h4.5', lsp: 'M8 4.5h9.5M8 10h9.5M8 15.5h9.5M4 3v14M2.2 5L4 3l1.8 2M2.2 15L4 17l1.8-2',
    bold: 'M6 3.5h4.8a3 3 0 0 1 0 6H6zM6 9.5h5.6a3.25 3.25 0 0 1 0 6.5H6z', ital: 'M9 3.5h6M5 16.5h6M12 3.5l-4 13', uline: 'M6 3.5v6a4 4 0 0 0 8 0v-6M4.5 17h11',
    txtm: 'M1.5 16l4.2-11h1.1l4.2 11M3.2 12.2h6.1M13 10.5h5.5', txtp: 'M1.5 16l4.2-11h1.1l4.2 11M3.2 12.2h6.1M15.75 7.75v5.5M13 10.5h5.5',
    hl: 'M6.5 12.6l1.6-3.4 6.2-6.7 2.6 2.4-6.2 6.7-3.4 1.6zM6.5 12.6l-1.6 1.2M8.1 9.2l2.6 2.4', sh: 'M5 14.5l4-10h1l4 10M6.4 11h6.2'
  };
  const svg = (k, w) => `<svg class="gti" viewBox="0 0 20 20" aria-hidden="true"><path d="${ICO[k]}" fill="none" stroke="currentColor" stroke-width="${w || 1.6}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  /* the colours of a text (the AutoCAD colours the DXF writes; 0: as the drawing draws it), the Drawing's highlights, the shadows */
  const COLS = [[0, 'As the drawing', ''], [1, 'Red', '#e03131'], [2, 'Yellow', '#f2c500'], [3, 'Green', '#2b8a3e'], [4, 'Cyan', '#0aa5c8'], [5, 'Blue', '#1f5fd6'], [6, 'Magenta', '#c2255c'], [7, 'Black', '#111111'], [8, 'Grey', '#7a8691']];
  const HLS = [['#FFFF00', 'Yellow'], ['#FFF3A0', 'Light yellow'], ['#C8F7C5', 'Light green'], ['#CDE8FF', 'Light blue'], ['#FFD1E8', 'Pink'], ['#FFD8A8', 'Light orange'], ['#FFFFFF', 'White']];
  const SHS = [['#9E9E9E', 'Grey'], ['#CED4DA', 'Light grey'], ['#000000', 'Black'], ['#FFD43B', 'Yellow'], ['#74C0FC', 'Light blue'], ['#FFA8A8', 'Pink']];
  /* the fonts: as the drawing, or one every PDF reader and CAD program has (the PDF's own Helvetica, Times and Courier; arialn, times, cour in CAD) */
  const FONTS = [['', 'As the drawing (Arial)'], ['narrow', 'Arial Narrow'], ['times', 'Times New Roman'], ['courier', 'Courier New']];
  const CSSF = { '': 'Arial, Helvetica, sans-serif', narrow: "'Arial Narrow', Arial, Helvetica, sans-serif", times: "'Times New Roman', Times, serif", courier: "'Courier New', Courier, monospace" };
  const SPC = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3], SIZES = [0.5, 0.6, 0.75, 0.9, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const HEX = /^#[0-9a-f]{6}$/i, hex = (v) => (typeof v === 'string' && HEX.test(v.trim()) ? v.trim().toUpperCase() : '');
  const KEYS = ['align', 'wrap', 'spacing', 'font', 'bold', 'italic', 'underline', 'size', 'color', 'hl', 'sh'];
  const D0 = { align: '', wrap: 0, spacing: 1, font: '', bold: false, italic: false, underline: false, size: 1, color: 0, hl: '', sh: '' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fx = (x) => String(+(+x).toFixed(2));
  /** The step of A nearest v, moved dir steps (the Drawing's stepOf). */
  const stepOf = (A, v, dir) => { let k = 0, best = Infinity; A.forEach((x, j) => { const d = Math.abs(Math.log(x / (+v || 1))); if (d < best) { best = d; k = j; } }); return A[Math.max(0, Math.min(A.length - 1, k + dir))]; };
  /** The values as given, each one checked (v: the host's; anything else: as the drawing). */
  function norm(v) {
    v = v || {}; const o = Object.assign({}, D0);
    if (/^[lcr]$/.test(v.align)) o.align = v.align; if (+v.wrap > 0) o.wrap = +(+v.wrap).toFixed(2); if (+v.spacing > 0) o.spacing = +v.spacing;
    if (FONTS.some((f) => f[0] === v.font)) o.font = v.font; ['bold', 'italic', 'underline'].forEach((k) => { o[k] = !!v[k]; });
    if (+v.size > 0) o.size = +v.size; if (COLS.some((c) => c[0] === +v.color)) o.color = +v.color; o.hl = hex(v.hl); o.sh = hex(v.sh); return o;
  }
  /** What was changed (the fields whose value is not the one it was opened with). */
  function diff(v, v0) { const set = {}; KEYS.forEach((k) => { if (JSON.stringify(v[k]) !== JSON.stringify(v0[k])) set[k] = v[k]; }); return set; }

  const CSS = `
.getxt{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:12px;background:rgba(10,18,32,.45);font:400 14px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:var(--ink,#132033)}
.getxt .gtp{display:flex;flex-direction:column;gap:10px;width:min(540px,100%);max-height:calc(100% - 8px);overflow:auto;background:var(--surface,var(--panel,#fff));border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.35);padding:16px;box-sizing:border-box}
.getxt h3{margin:0;font-size:19px;line-height:1.25}.getxt .gtsub{margin:0;color:var(--muted,#566175);font-size:13px}
.getxt .gtmark{margin:0;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px;padding:6px 8px;border-radius:8px;background:#fff4d6;color:#5c4400;border:1px solid #f0c96a}.getxt .gtmark span{flex:1 1 200px}.getxt .gtmark button{min-height:36px;border-radius:8px;border:1px solid #c99a2e;background:#fff;color:#5c4400;font-weight:600;padding:0 10px;cursor:pointer}
.getxt .gtfmt{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}.getxt [hidden]{display:none!important}
.getxt .fg{display:inline-flex;align-items:center;border:1px solid var(--line,#d2d9e4);border-radius:9px;overflow:hidden;flex:none}
.getxt .gtfmt button{display:inline-grid;place-items:center;min-width:38px;min-height:38px;padding:0 6px;border:0;background:var(--surface,var(--panel,#fff));color:var(--ink,#132033);font:600 12.5px/1 system-ui,Arial,sans-serif;cursor:pointer}
.getxt .fg>*+*{border-left:1px solid var(--line,#d2d9e4)!important}.getxt .fi{display:inline-grid;place-items:center;min-width:32px;color:var(--muted,#566175)}
.getxt .gti{width:20px;height:20px}.getxt .gtfmt button[aria-pressed=true]{background:var(--ink,#132033);color:var(--surface,var(--panel,#fff))}.getxt .gtfmt button[disabled]{opacity:.35;cursor:default}
.getxt output{min-width:40px;text-align:center;font:700 12.5px/1 system-ui,Arial,sans-serif;color:var(--muted,#566175);padding:0 4px}
.getxt .fwrap input{width:58px;min-height:38px;border:0;padding:0 4px;background:var(--surface,var(--panel,#fff));color:var(--ink,#132033);font:600 13px system-ui,Arial,sans-serif;text-align:right;box-sizing:border-box}.getxt .fwrap input:disabled{color:var(--muted,#566175);background:var(--soft,var(--line2,#eef1f6))}.getxt .fwrap span{padding:0 7px 0 3px;color:var(--muted,#566175);font-weight:600}
.getxt select{min-height:38px;max-width:190px;border:1px solid var(--line,#d2d9e4);border-radius:9px;background:var(--surface,var(--panel,#fff));color:var(--ink,#132033);font:600 13px system-ui,Arial,sans-serif;padding:0 6px}
.getxt .fcol{border:1px solid var(--line,#d2d9e4)!important;border-radius:9px;gap:5px;grid-auto-flow:column}.getxt .sw{display:inline-block;width:22px;height:22px;border-radius:50%;box-shadow:0 0 0 1.5px var(--muted,#566175);box-sizing:border-box}
.getxt .sw.mix{background:conic-gradient(#e03131,#f59f00,#2f9e44,#1098ad,#1c7ed6,#ae3ec9,#e03131)}.getxt .sw.off{background:repeating-linear-gradient(135deg,transparent 0 5px,var(--muted,#566175) 5px 6.5px)}
.getxt .fcol .lb{font:600 12px system-ui,Arial,sans-serif;padding-right:2px}
.getxt .fpal{display:flex;flex-wrap:wrap;gap:6px;flex-basis:100%;align-items:center}.getxt .fpal b{flex-basis:100%;font:600 12px system-ui,Arial,sans-serif;color:var(--muted,#566175)}
.getxt .fpal button{width:32px;min-width:32px;height:32px;min-height:32px;padding:0;border-radius:50%;border:2px solid var(--surface,var(--panel,#fff));box-shadow:0 0 0 1.5px var(--line,#d2d9e4)}
.getxt .fpal button[aria-pressed=true]{box-shadow:0 0 0 3px var(--accent,#1c7ed6)}.getxt .fpal button.asplan{background:conic-gradient(#e03131,#f59f00,#2f9e44,#1098ad,#1c7ed6,#ae3ec9,#e03131);position:relative}.getxt .fpal button.asplan::after{content:'';position:absolute;inset:8px;border-radius:50%;background:var(--surface,var(--panel,#fff))}
.getxt .fpal button.off{background:repeating-linear-gradient(135deg,var(--surface,#fff) 0 5px,var(--muted,#566175) 5px 6.5px)}
.getxt .fpal label{display:inline-grid;place-items:center;width:32px;height:32px;border-radius:50%;background:conic-gradient(#e03131,#f59f00,#2f9e44,#1098ad,#1c7ed6,#ae3ec9,#e03131);box-shadow:0 0 0 1.5px var(--line,#d2d9e4);cursor:pointer;position:relative;overflow:hidden}
.getxt .fpal label input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0}
.getxt .fscope button{padding:0 10px}.getxt .fscope small{padding:0 8px;color:var(--muted,#566175);font-size:12px;border:0!important}
.getxt textarea{width:100%;min-height:96px;resize:vertical;padding:8px 10px;border:1px solid var(--line,#d2d9e4);border-radius:10px;background:var(--surface,var(--panel,#fff));color:var(--ink,#132033);font:600 15px/1.35 ui-monospace,Menlo,Consolas,monospace;box-sizing:border-box}
.getxt .gtrow{display:flex;gap:8px;flex-wrap:wrap}.getxt .gtrow button{flex:1 1 auto;min-height:46px;border-radius:10px;border:1px solid var(--line,#d2d9e4);background:var(--surface,var(--panel,#fff));color:var(--ink,#132033);font:600 15px system-ui,Arial,sans-serif;cursor:pointer;padding:0 14px}
.getxt .gtrow .pri{background:var(--accent,#1b3a6b);border-color:var(--accent,#1b3a6b);color:var(--accent-ink,#fff)}.getxt .gtrow .pri[disabled]{opacity:.45;cursor:default}
@media (max-width:420px){.getxt{padding:6px;align-items:flex-end}.getxt .gtp{padding:12px;border-radius:16px 16px 12px 12px}.getxt select{max-width:150px}}
`;
  function css(doc) { if (doc.getElementById('getxtCss')) return; const s = doc.createElement('style'); s.id = 'getxtCss'; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); }

  /** The dialog opened (o: { doc, title, sub, lines, v (the values as the label is drawn: KEYS), upper (letters made capitals, as the drawing writes
   *  them), units ('mm' | 'm': the wrap width's), wrapDef (the width Wrap starts at), sizes, scope (null: This one only; else what "All like it" is:
   *  'every closure's name'), scope0 ('one' | 'kind'), auto (Automatic offered), ok, need (a line needed), onSave(lines, { scope, set }), onAuto(),
   *  onCancel(), cols (the colours: [[id, name, css]]), ro (the text cannot be retyped: a length the app measured), only (the KEYS offered; the
   *  others greyed: a text of a sheet is one line, so it has no wrap, line spacing or alignment), mark ((beta 7.57, E22) a small notice over the
   *  text with a button: { say, btn, lines }: the button puts these lines in and saves) }). Its controller: { el, close(how), state }. */
  function open(o) {
    const doc = o.doc || root.document; css(doc); close(doc, 'gone');
    const v0 = norm(o.v), st = { v: Object.assign({}, v0), v0, pal: '', scope: o.scope && o.scope0 === 'kind' ? 'kind' : 'one', at: Date.now(), wrapLast: 0 };
    const cols = o.cols || COLS, sizes = o.sizes || SIZES, unit = o.units || 'mm', no = (k) => !!o.only && o.only.indexOf(k) < 0;
    const el = doc.createElement('div'); el.className = 'getxt'; el.id = 'geTxt';
    const fg = (lab, inner, cls) => `<div class="fg${cls ? ' ' + cls : ''}" role="group" aria-label="${esc(lab)}">${inner}</div>`;
    const bt = (f, inner, t, x) => `<button type="button" data-f="${f}"${x || ''} title="${esc(t)}" aria-label="${esc(t)}">${inner}</button>`;
    el.innerHTML = `<div class="gtp" role="dialog" aria-modal="true" aria-labelledby="gtTitle" aria-describedby="gtSub"><h3 id="gtTitle">${esc(o.title || 'Edit text')}</h3><p class="gtsub" id="gtSub">${esc(o.sub || '')}</p>
<div class="gtfmt" role="group" aria-label="Format of the text">
${fg('Align', bt('align', svg('al'), 'Align left: the lines\' left edges in line', ' data-v="l"') + bt('align', svg('ac'), 'Centre: the lines\' middles in line', ' data-v="c"') + bt('align', svg('ar'), 'Align right: the lines\' right edges in line', ' data-v="r"'))}
${fg('Wrap', bt('wrap', svg('wrap'), 'Wrap: lines wider than the width broken at spaces') + `<input type="number" id="gtWrap" min="0.5" max="999" step="0.5" inputmode="decimal" aria-label="Wrap width in ${unit === 'm' ? 'metres on the plan' : 'mm on the sheet'}" title="Wrap width in ${unit === 'm' ? 'metres on the plan' : 'mm on the sheet'}" disabled><span aria-hidden="true">${esc(unit)}</span>`, 'fwrap')}
${fg('Line spacing', `<span class="fi" title="Line spacing" aria-hidden="true">${svg('lsp')}</span>` + bt('spc-', '−', 'Line spacing: closer') + '<output id="gtSpc" title="Line spacing (1×: as the drawing spaces them)">1×</output>' + bt('spc+', '+', 'Line spacing: wider'))}
<select id="gtFont" aria-label="Font" title="Font">${FONTS.map((f) => `<option value="${f[0]}">${esc(f[1])}</option>`).join('')}</select>
${fg('Bold, italic, underline', bt('bold', svg('bold', 2.3), 'Bold') + bt('italic', svg('ital', 1.8), 'Italic') + bt('underline', svg('uline', 1.8), 'Underline'))}
${fg('Size', bt('h-', svg('txtm'), 'Smaller text') + '<output id="gtSize" title="Text size (1×: as the drawing)">1×</output>' + bt('h+', svg('txtp'), 'Larger text'))}
<button type="button" class="fcol" data-f="color" aria-haspopup="true" aria-expanded="false" title="Colour" aria-label="Colour"><span class="sw" id="gtColSw"></span></button>
<button type="button" class="fcol" data-f="hl" aria-haspopup="true" aria-expanded="false" title="Highlight: a fill behind the text" aria-label="Highlight: a fill behind the text">${svg('hl')}<span class="sw" id="gtHlSw"></span></button>
<button type="button" class="fcol" data-f="sh" aria-haspopup="true" aria-expanded="false" title="Shadow: a coloured shade behind the letters" aria-label="Shadow: a coloured shade behind the letters">${svg('sh')}<span class="sw" id="gtShSw"></span></button>
<div class="fpal" id="gtPal" role="group" aria-label="Colours" hidden></div>
${fg('The format for this one or for all like it', bt('scope', 'This one', 'The format for this one only', ' data-v="one"') + bt('scope', 'All like it', 'The format for ' + (o.scope || 'every one like it') + ' (its text stays this one\'s)', ' data-v="kind"'), 'fscope')}
</div>
${o.mark ? `<p class="gtmark" id="gtMark" role="status"><span>${esc(o.mark.say || '')}</span><button type="button" id="gtUse" data-g="use">${esc(o.mark.btn || 'Use the new value')}</button></p>` : ''}
<textarea id="gtArea" rows="${Math.max(3, Math.min(8, (o.lines || []).length + 1))}" spellcheck="false" autocomplete="off" aria-label="The text, one line per line"></textarea>
<div class="gtrow"><button type="button" id="gtAuto" data-g="auto"${o.auto ? '' : ' hidden'} title="Back to the drawing's own words and format">Automatic</button><button type="button" id="gtNo" data-g="no">Cancel</button><button type="button" class="pri" id="gtYes" data-g="ok">${esc(o.ok || 'Save')}</button></div></div>`;
    (o.mount || doc.body).appendChild(el);
    const $ = (id) => el.querySelector('#' + id), ta = $('gtArea'); ta.value = (o.lines || []).join('\n'); el.querySelector('.fscope').hidden = !o.scope; if (o.ro) { ta.readOnly = true; ta.setAttribute('aria-readonly', 'true'); }
    const ctl = { el, state: st, o, close: (how) => end(how) };
    const lines = () => { const L = ta.value.replace(/\r/g, '').split('\n').map((x) => x.replace(/\s+$/, '')).map((x) => (o.upper ? x.toUpperCase() : x)); while (L.length > 1 && !L[L.length - 1].trim()) L.pop(); return L; };
    const check = () => { $('gtYes').disabled = !!(o.need && !lines().some((x) => x.trim())); };
    function render() {
      const v = st.v, B = el.querySelector('.gtfmt'), one = (s) => B.querySelector(s);
      B.querySelectorAll('[data-f="align"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v.align)));
      const wi = $('gtWrap'); one('[data-f="wrap"]').setAttribute('aria-pressed', String(v.wrap > 0)); wi.disabled = !(v.wrap > 0); if (doc.activeElement !== wi) wi.value = v.wrap > 0 ? fx(v.wrap) : '';
      $('gtSpc').textContent = fx(v.spacing) + '×'; one('[data-f="spc-"]').disabled = v.spacing <= SPC[0]; one('[data-f="spc+"]').disabled = v.spacing >= SPC[SPC.length - 1];
      $('gtFont').value = v.font || '';
      ['bold', 'italic', 'underline'].forEach((k) => one(`[data-f="${k}"]`).setAttribute('aria-pressed', String(!!v[k])));
      $('gtSize').textContent = fx(v.size) + '×'; one('[data-f="h-"]').disabled = v.size <= sizes[0] + 1e-9; one('[data-f="h+"]').disabled = v.size >= sizes[sizes.length - 1] - 1e-9;
      [['align', '[data-f="align"]'], ['wrap', '[data-f="wrap"], #gtWrap'], ['spacing', '[data-f="spc-"], [data-f="spc+"]'], ['font', '#gtFont'], ['bold', '[data-f="bold"]'], ['italic', '[data-f="italic"]'], ['underline', '[data-f="underline"]'], ['size', '[data-f="h-"], [data-f="h+"]'], ['color', '[data-f="color"]'], ['hl', '[data-f="hl"]'], ['sh', '[data-f="sh"]']]
        .forEach(([k, q]) => { if (no(k)) B.querySelectorAll(q).forEach((b) => { b.disabled = true; b.title = 'Not for this text'; }); });
      const c = cols.find((x) => x[0] === v.color), cn = v.color > 0 && c ? c[1].toLowerCase() : 'as the drawing';
      const sw = (id, val, mix) => { const s = $(id); s.style.background = val || ''; s.classList.toggle('mix', !val && mix); s.classList.toggle('off', !val && !mix); };
      sw('gtColSw', v.color > 0 && c ? c[2] : '', true); sw('gtHlSw', v.hl, false); sw('gtShSw', v.sh, false);
      const say = (f, t) => { const b = one(`[data-f="${f}"]`); b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-expanded', String(st.pal === f)); };
      say('color', 'Colour: ' + cn); say('hl', 'Highlight: ' + (v.hl ? v.hl : 'off') + ' (a fill behind the text)'); say('sh', 'Shadow: ' + (v.sh ? v.sh : 'off') + ' (a coloured shade behind the letters)');
      const P = $('gtPal'); P.hidden = !st.pal;
      if (st.pal && P.dataset.k !== st.pal) {
        P.dataset.k = st.pal;
        if (st.pal === 'color') P.innerHTML = '<b>Colour</b>' + cols.map((x) => `<button type="button" data-f="pal" data-v="${x[0]}" title="${esc(x[1])}" aria-label="Colour: ${esc(x[1].toLowerCase())}"${x[0] ? ` style="background:${x[2]}"` : ' class="asplan"'}></button>`).join('');
        else { const L = st.pal === 'hl' ? HLS : SHS, w = st.pal === 'hl' ? 'Highlight' : 'Shadow';
          P.innerHTML = `<b>${w}${st.pal === 'hl' ? ': a fill behind the text, the text keeps its colour' : ': a copy of the letters a little down and to the right, behind them'}</b><button type="button" class="off" data-f="${st.pal}pick" data-v="" title="Off" aria-label="${w}: off"></button>` +
            L.map((x) => `<button type="button" data-f="${st.pal}pick" data-v="${x[0]}" style="background:${x[0]}" title="${esc(x[1])}" aria-label="${w}: ${esc(x[1].toLowerCase())}"></button>`).join('') +
            `<label title="Another colour"><input type="color" data-f="${st.pal}any" value="${(v[st.pal] || (st.pal === 'hl' ? '#FFFF00' : '#9E9E9E')).toLowerCase()}" aria-label="${w}: another colour"></label>`; }
      }
      if (!st.pal) P.dataset.k = '';
      P.querySelectorAll('button[data-v]').forEach((b) => { const f = b.dataset.f, x = b.dataset.v; b.setAttribute('aria-pressed', String(f === 'pal' ? +x === v.color : f === 'hlpick' ? x === v.hl : x === v.sh)); });
      el.querySelectorAll('[data-f="scope"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === st.scope)));
      look();
    }
    /* the text box as the drawing will show it, as near as a browser can: its font, its alignment, bold, italic, underline, spacing, colour, its fill and shade */
    function look() {
      const v = st.v, c = cols.find((x) => x[0] === v.color);
      Object.assign(ta.style, { fontFamily: CSSF[v.font] || CSSF[''], fontStretch: v.font === 'narrow' ? 'condensed' : '', textAlign: v.align === 'c' ? 'center' : v.align === 'r' ? 'right' : 'left', fontWeight: v.bold ? '700' : '400',
        fontStyle: v.italic ? 'italic' : 'normal', textDecoration: v.underline ? 'underline' : 'none', lineHeight: String(+(1.3 * v.spacing).toFixed(2)), color: v.color > 0 && c ? c[2] : '',
        backgroundColor: v.hl || '', textShadow: v.sh ? `0.09em 0.09em 0 ${v.sh}` : '', fontSize: fx(Math.max(12, Math.min(22, 15 * Math.sqrt(v.size)))) + 'px', whiteSpace: v.wrap > 0 ? 'pre-wrap' : 'pre', overflowX: 'auto' });
    }
    function end(how) {
      if (!el.isConnected || st.done) return; st.done = true; const L = lines(), F = { scope: st.scope, set: diff(st.v, st.v0) }; el.remove();
      try { if (how === 'save') { if (o.onSave) o.onSave(L, F); } else if (how === 'auto') { if (o.onAuto) o.onAuto(); } else if (how !== 'gone' && o.onCancel) o.onCancel(); } finally { if (o.after) o.after(how); }
    }
    const ghost = () => Date.now() - st.at < 450; /* (opened by a tap: the click a phone sends after it lands here, maybe on a button: not taken) */
    el.addEventListener('click', (e) => {
      if (e.target === el) return; /* (a tap on the shade round it: nothing, as the Drawing's; Cancel or Esc closes it) */
      const g = e.target.closest('[data-g]'); if (g) { if (ghost()) return; if (g.dataset.g === 'use' && o.mark) { ta.value = (o.mark.lines || []).join('\n'); end('save'); return; } end(g.dataset.g === 'ok' ? 'save' : g.dataset.g === 'auto' ? 'auto' : 'no'); return; } /* ((beta 7.57, E22) use: the new value, saved) */
      const b = e.target.closest('button[data-f]'); if (!b || b.disabled || ghost()) return; e.preventDefault(); const f = b.dataset.f, v = st.v;
      if (f === 'align') v.align = v.align === b.dataset.v ? '' : b.dataset.v;
      else if (f === 'wrap') { if (v.wrap > 0) { st.wrapLast = v.wrap; v.wrap = 0; } else v.wrap = st.wrapLast || +(+(o.wrapDef || 20)).toFixed(1); }
      else if (f === 'spc-' || f === 'spc+') v.spacing = stepOf(SPC, v.spacing, f === 'spc+' ? 1 : -1);
      else if (f === 'bold' || f === 'italic' || f === 'underline') v[f] = !v[f];
      else if (f === 'h-' || f === 'h+') v.size = stepOf(sizes, v.size, f === 'h+' ? 1 : -1);
      else if (f === 'color' || f === 'hl' || f === 'sh') st.pal = st.pal === f ? '' : f;
      else if (f === 'pal') { v.color = +b.dataset.v || 0; st.pal = ''; }
      else if (f === 'hlpick' || f === 'shpick') { v[f.slice(0, 2)] = hex(b.dataset.v); st.pal = ''; }
      else if (f === 'scope') st.scope = b.dataset.v === 'kind' ? 'kind' : 'one';
      render();
    });
    el.addEventListener('change', (e) => { const t = e.target; if (t && t.dataset && /^(hl|sh)any$/.test(t.dataset.f || '')) { st.v[t.dataset.f.slice(0, 2)] = hex(t.value); st.pal = ''; render(); } });
    $('gtFont').addEventListener('change', () => { st.v.font = $('gtFont').value; render(); });
    $('gtWrap').addEventListener('input', () => { const x = parseFloat($('gtWrap').value); if (x > 0) { st.v.wrap = Math.min(999, +x.toFixed(2)); st.wrapLast = st.v.wrap; } });
    $('gtWrap').addEventListener('change', render);
    ta.addEventListener('input', check);
    el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); if (st.pal) { st.pal = ''; render(); return; } end('no'); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); end('save'); } });
    render(); check();
    setTimeout(() => { if (!el.isConnected) return; try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) { /* not focusable yet */ } }, 40);
    doc.__geTxt = ctl; return ctl;
  }
  /** The open dialog of doc (or null). */
  const now = (doc) => { const c = (doc || root.document).__geTxt; return c && c.el.isConnected && !c.state.done ? c : null; };
  /** The open dialog closed (how: 'no' Cancel, 'save', 'gone': taken away, nothing said); true when one was open. */
  function close(doc, how) { const c = now(doc); if (!c) return false; c.close(how || 'no'); return true; }
  root.GeTxt = { open, close, isOpen: (doc) => !!now(doc), now, norm, diff, stepOf, COLS, HLS, SHS, FONTS, CSSF, KEYS, D0, SPC, SIZES, version: 1 };
})(typeof window !== 'undefined' ? window : globalThis);
