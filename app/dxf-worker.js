/* G-eSAA v2.42.26: builds the plan DXF off the screen's thread with the same dxftpl.js, so the app keeps answering taps while the
   plan is made. The app sends { id, seed, job } and gets { id, ok, out } back (out: { text, report }), or { id, ok: false, err }.
   (beta 7.8, Drawing photos) only: 'report': out is { report } (the Drawing's preview of where the plan puts the photos needs no DXF).
   (beta 7.9, Drawing preview) only: 'plan': out is { report, plan }: plan, the plan's model space as its PDF prints it (dxfpdf.js's planList: the
   same drawing code as the PDF), for the Drawing to draw; what is on or near its GEO sheets, their grid left out (the Drawing draws the
   sheets itself); its arrays sent, not copied. plan null (perr: why) when it cannot be made: the report still comes. (beta 7.10, Drawing labels) plan.own:
   each item's index in report.movable (the label, number, pole details or photo it draws), sent too. */
importScripts('modules/cef/20_isokit.js', 'dxftpl.js'); // ((beta 7.19, riser detail) the CEF's isometric model first: the riser detail is drawn with it)
self.onmessage = (ev) => {
  const { id, seed, job, only } = ev.data || {};
  try {
    const tb = Date.now(), out = self.GeDxfTpl.build(seed, job), bms = Date.now() - tb; // ((beta 7.20, Drawing) how long the plan took to make, for the Drawing's timings)
    if (only === 'plan') {
      let plan = null, perr = '';
      try { // (the plan's photo places come back even when its drawing cannot be made: the Drawing as before then)
        if (!self.GeDxfPdf) importScripts('reports.js', 'modules/fonts/fontdata.js', 'modules/fonts/gefonts.js', 'dxfpdf.js'); // ((beta 7.57, the template's fonts) the one font map and the fonts' measures first: dxfpdf.js lays the texts out with them)
        const t0 = Date.now(); plan = self.GeDxfPdf.planList(out.text, out.report);
        if (plan) plan.ms = Date.now() - t0;
      } catch (e) { plan = null; perr = String((e && e.message) || e); }
      self.postMessage({ id, ok: true, out: { report: out.report, plan, perr, bms } }, plan ? [plan.pts.buffer, plan.subs.buffer, plan.items.buffer, plan.boxes.buffer, plan.own.buffer, ...(plan.lead ? [plan.lead.buffer] : []), ...(plan.et ? [plan.et.buffer] : [])] : []); // ((beta 7.21, fast edits) plan.lead too)
      return;
    }
    self.postMessage({ id, ok: true, out: only === 'report' ? { report: out.report } : out });
  } catch (e) { self.postMessage({ id, ok: false, err: String((e && e.message) || e), stack: String((e && e.stack) || '') }); }
};
