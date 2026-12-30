/* The zoom of every page: the Map, the Drawing, the CEF plan and both splicing pages (beta 7.80, the owner: "Map and drawing (plan, cef and splicing) zoom in and zoom out problem is not smooth and most of the time does
   not zoom on the point i am zooming in"). It only times the steps; each page zooms itself, about the point it is given.
     GeZoom.stepOf(e, notch)  what one wheel event asks for, in doublings (log2): a mouse's notch is `notch` (0.22: ×1.16); a trackpad's pinch (ctrlKey) as far as the fingers moved, however many events it sends
     GeZoom.glide(o)          → { by(dz, x, y, now), stop() }: a notch glides in over some frames, a pinch goes with the fingers, one step a frame at most. o.step(dz, x, y): zoom by 2^dz about (x, y), as the
                              pointer gave it; o.end(): the wheel at rest (what is slow to draw is drawn then)
     GeZoom.frame(fn)         a function that calls fn with its latest arguments, once a frame
   Tests: tests/regression/zoom-stays-on-the-point.spec.cjs, zoom-steps.test.cjs. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.GeZoom = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var EASE = 55, REST = 130, TINY = 0.004; // (ms: how fast a notch glides in; how long after the last step it is at rest)
  var raf = typeof requestAnimationFrame === 'function' ? function (f) { return requestAnimationFrame(f); } : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  var still = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  function stepOf(e, notch) {
    var d = (+e.deltaY || 0) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); if (!d) return 0;
    if (e.ctrlKey && Math.abs(d) < 50) return -d * 0.0144; /* (a trackpad's pinch: many small ones; ×1.01 for each px) */
    return -Math.max(-240, Math.min(240, d)) / 100 * (notch || 0.22);
  }
  /* A button pressed (Fit, +, −), a finger or the mouse put down, a key: what a wheel still had to glide stops there, or Fit ends a little off (435 instead of 436 on the CEF plan's sheets). */
  var all = [], stopAll = function () { all.forEach(function (g) { g.stop(); }); };
  if (typeof window !== 'undefined' && window.addEventListener) { ['pointerdown', 'click'].forEach(function (k) { window.addEventListener(k, stopAll, true); }); window.addEventListener('keydown', function (e) { if (!/^(Control|Shift|Alt|Meta)$/.test(e.key)) stopAll(); }, true); }
  function glide(o) {
    var rem = 0, x = 0, y = 0, on = false, t0 = 0, now = false, tm = 0, moved = false;
    function tick(t) {
      on = false; var dt = Math.max(1, Math.min(60, t - t0 || 16)); t0 = t; var part = now || Math.abs(rem) < TINY || still() ? rem : rem * (1 - Math.exp(-dt / EASE)); rem -= part; if (part) { moved = true; o.step(part, x, y); }
      if (Math.abs(rem) > 0) go(); else rest();
    }
    function go() { if (on) return; on = true; raf(tick); }
    function rest() { clearTimeout(tm); tm = setTimeout(function () { if (moved && !on) { moved = false; if (o.end) o.end(); } }, REST); }
    var G = {
      by: function (dz, cx, cy, atOnce) { if (!dz) return; if (rem && dz * rem < 0) rem = 0; /* (turned the other way: at once) */ rem += dz; x = cx; y = cy; now = !!atOnce; clearTimeout(tm); if (!on) t0 = 0; go(); },
      stop: function () { rem = 0; }
    };
    all.push(G); return G;
  }
  function frame(fn) { var on = false, a = null; return function () { a = arguments; if (on) return; on = true; raf(function () { on = false; fn.apply(null, a); }); }; }
  return { stepOf: stepOf, glide: glide, frame: frame, stopAll: stopAll };
});
