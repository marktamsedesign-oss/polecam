/* Shared by the interface tests of beta 7.80 (ui-*.spec.cjs; not a test itself): the text size set as a user does (Settings), and what a finger can tap. Every name in them is made up. */
'use strict';
const R = require('./_app.cjs');
/** A phone of 360 px, one of 390, a tablet and a computer. */
const P360 = { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }, P390 = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, TAB = { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true }, PC = { viewport: { width: 1366, height: 768 } };
/** Settings › Text size: 1 (Normal) to 1.45 (Largest). */
const size = async (page, v) => { await page.evaluate((x) => { const e = document.getElementById('setTextSize'); e.value = String(x); e.dispatchEvent(new Event('change', { bubbles: true })); }, v); await page.waitForTimeout(350); };
/** The controls of a screen a finger can't tap: '<name> <height>' of each visible one (o.sel: buttons, chips, selects, summaries) inside `scope` whose tap area is under 44 px. A smaller look with a larger tap area is
    right: then what is 21 px above and below its middle must be that control too. */
const small = (where, scope, o) => where.evaluate(([q, sel, skip]) => {
  const out = [], seen = new Set(), vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && +c.opacity > 0.05 && c.pointerEvents !== 'none' && !!e.offsetParent | (c.position === 'fixed'); };
  document.querySelectorAll(q).forEach((root) => { [root, ...root.querySelectorAll(sel)].forEach((e) => {
    if (seen.has(e) || !e.matches(sel) || (skip && e.closest(skip)) || !vis(e)) return; seen.add(e); let r = e.getBoundingClientRect(); if (r.height >= 43.5) return; e.scrollIntoView({ block: 'center', inline: 'center' }); r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2, on = (dy) => { const h = document.elementFromPoint(x, y + dy); return !!h && (h === e || e.contains(h) || (h.closest && h.closest('label') && h.closest('label').contains(e))); }; if (on(-21) && on(21)) return;
    out.push(`${e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')} "${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)}" ${Math.round(r.height)}`); }); }); return out;
}, [scope, (o && o.sel) || 'button, select, summary, .chip, [role="button"]', (o && o.skip) || '']);
/** What sticks out of the screen sideways: visible elements of `scope` past the right or left edge (o.sel). [] when it all fits, or scrolls in a row of its own. */
const out = (where, scope, sel) => where.evaluate(([q, s]) => { const W = document.documentElement.clientWidth, L = []; document.querySelectorAll(q).forEach((root) => root.querySelectorAll(s).forEach((e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height || !e.offsetParent) return; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (/auto|scroll|hidden/.test(c.overflowX) && p.scrollWidth > p.clientWidth) return; } if (r.right > W + 0.5 || r.left < -0.5) L.push(`${e.id || e.className} ${Math.round(r.left)}-${Math.round(r.right)}`); })); return L; }, [scope, sel || 'button, select, input, summary']);
/** Does the page itself scroll sideways? */
const wide = (where) => where.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
module.exports = { R, P360, P390, TAB, PC, size, small, out, wide };
