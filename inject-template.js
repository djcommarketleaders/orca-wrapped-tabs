// Orca tab wrap: style + per-pane header height. Safe to run repeatedly.
// Height = bottom of the (max-height capped, top-anchored) strip, so it can't feed on itself.
// Fail-safe: more than 40 changes in 2 seconds switches the whole thing off.
(() => {
  const VERSION = 28, NARROW = 340, MAX_ROWS = 5, GAP = 6, TAB_MIN = 120, TAB_MAX = 220;
  const CSS = __CSS__;
  if (window.__orcaTabWrap?.tripped) return 'tripped';
  let s = document.getElementById('orca-tab-wrap');
  if (s && s.textContent === CSS && window.__orcaTabWrap?.v === VERSION) return 'present';
  window.__orcaTabWrap?.stop?.();
  document.documentElement.style.removeProperty('--app-header-height');
  if (!s) { s = document.createElement('style'); s.id = 'orca-tab-wrap'; (document.head || document.documentElement).appendChild(s); }
  s.textContent = CSS;
  let changes = [], queued = false;
  // Title width from the text itself (canvas), never from the tab's box, which grows when it fills a row.
  const ctx = document.createElement('canvas').getContext('2d'); const tw = new Map();
  const textWidth = el => {
    if (!el) return 80;
    const cs = getComputedStyle(el), font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, key = font + '|' + el.textContent;
    if (!tw.has(key)) { ctx.font = font; tw.set(key, Math.ceil(ctx.measureText(el.textContent).width)); }
    return tw.get(key);
  };
  const setVar = (el, h) => {
    if (el.style.getPropertyValue('--app-header-height') === h) return false;
    el.style.setProperty('--app-header-height', h); return true;
  };
  const setPx = (el, prop, v) => { const m = v ? v + 'px' : ''; if (el.style.getPropertyValue(prop) !== m) m ? el.style.setProperty(prop, m, 'important') : el.style.removeProperty(prop); };
  // Keep each pane's drag band clear of the logo block (left) and the right-sidebar toggle, sliding the tab rows back
  // under them. Neither depends on the tabs, so this can't loop.
  const adjustHeader = g => {
    // Slide the tab rows under Orca's logo-block spacer (spacer width never depends on tabs: no loop).
    const hdr = g.querySelector(':scope > .border-b'), sp = hdr?.querySelector(':scope > .shrink-0:empty:first-child');
    const row = hdr?.querySelector(':scope > :not(.shrink-0) > *');
    const band = hdr?.querySelector(':scope > :not(.shrink-0)');
    // Same on the right: the pane's drag band stops short of the right-sidebar toggle; the tab rows reach back under it.
    const tog = document.querySelector('.right-sidebar-header-no-drag:is(.absolute, .fixed):has(> button.sidebar-toggle)') || document.querySelector('button[aria-label="Toggle right sidebar"]')?.parentElement;
    let cut = 0;
    if (band && tog) { const t = tog.getBoundingClientRect(), b = hdr.getBoundingClientRect(); if (t.width && t.left < b.right && t.right > b.left) cut = Math.ceil(b.right - t.left); }
    if (band) setPx(band, 'margin-right', cut);
    const tl = document.querySelector('.titlebar-left')?.getBoundingClientRect(), b = hdr?.getBoundingClientRect();
    const under = r => r && r.width && b && r.left < b.right - 1 && r.right > b.left + 1;
    // Every pane gets the top bar band. To limit it, use under(tl) or under(the toggle's box) here instead.
    const needBand = !!b;
    if (needBand !== g.hasAttribute('data-otw-band')) needBand ? g.setAttribute('data-otw-band', '') : g.removeAttribute('data-otw-band');
    if (row) { setPx(row, 'margin-left', sp ? -sp.getBoundingClientRect().width : 0); setPx(row, 'margin-right', needBand ? -cut : 0); }
  };
  const fit = () => {
    queued = false;
    let changed = false, min = Infinity;
    const shells = new Set();
    for (const strip of document.querySelectorAll('[data-tab-strip-scroller]')) {
      // Mark the last tab of each row that has another row after it (row breaks don't depend on growth, so this is stable).
      const slots = [...strip.querySelectorAll(':scope > [data-tab-strip-slot]')];
      slots.forEach((t, i) => {
        const n = slots[i + 1];
        const was = t.hasAttribute('data-otw-last-in-row');
        // Natural width is only read while the tab isn't stretched; a stretched tab keeps it as a fixed starting
        // width, so stretching can never change which row it lands on (no loop).
        if (!was) t.dataset.otwW = t.getBoundingClientRect().width;
        const last = !!n && n.offsetTop !== t.offsetTop && !strip.closest('[data-otw-nowrap]');
        if (last !== was) {
          if (last) { t.style.setProperty('flex-basis', t.dataset.otwW + 'px', 'important'); t.setAttribute('data-otw-last-in-row', ''); }
          else { t.removeAttribute('data-otw-last-in-row'); t.style.removeProperty('flex-basis'); }
        }
        if (!seen.has(t)) { seen.add(t); ro.observe(t); }
      });
      const g = strip.closest('[data-split-group], [data-single-group-frame]'); if (!g) continue;
      adjustHeader(g);
      // Decide wrap vs single scrolling row from things wrapping never changes (pane width, full title widths),
      // so it can't flip back and forth. Too narrow, or more than MAX_ROWS rows needed -> single row.
      const avail = (strip.parentElement?.parentElement?.parentElement?.clientWidth || g.clientWidth) - 44;
      let rows = 1, used = 0;
      for (const t of slots) {
        const w = Math.min(TAB_MAX, Math.max(TAB_MIN, textWidth(t.querySelector('.tab-label')) + 60));
        if (used && used + GAP + w > avail) { rows++; used = w; } else used += (used ? GAP : 0) + w;
      }
      const narrow = g.clientWidth < NARROW || rows > MAX_ROWS;
      if (window.__orcaTabWrapDebug) (window.__orcaTabWrapLog ||= []).push(['fit', Math.round(performance.now()), g.clientWidth, avail, rows, narrow, strip.offsetHeight, strip.clientWidth, slots.map(t => t.offsetTop + ':' + t.getBoundingClientRect().width.toFixed(1) + (t.hasAttribute('data-otw-last-in-row') ? '*' + (+t.dataset.otwW).toFixed(1) : '')).join(' ')].join(' '));
      if (narrow !== g.hasAttribute('data-otw-nowrap')) narrow ? g.setAttribute('data-otw-nowrap', '') : g.removeAttribute('data-otw-nowrap');
      if (!seen.has(g)) { seen.add(g); ro.observe(g); }
      // Bar bottom = the lowest of the strip (when it has tabs) and any pinned Home tab beside it.
      let bottom = strip.children.length ? strip.getBoundingClientRect().bottom : 0;
      for (const t of g.querySelectorAll(':scope > [data-shell-top-strip] [data-pinned-home-slot]')) { const r = t.getBoundingClientRect(); if (r.height) bottom = Math.max(bottom, r.bottom + 4); }
      if (!bottom) bottom = strip.getBoundingClientRect().bottom;
      const px = Math.max(g.hasAttribute('data-otw-band') ? 48 : 36, Math.ceil(bottom - g.getBoundingClientRect().top) + 5);
      min = Math.min(min, px);
      changed = setVar(g, px + 'px') || changed;
      const sh = g.closest('[data-workspace-shell-content]'); if (sh) shells.add(sh);
    }
    // Panes without a normal tab strip (the bot view shows only a pinned Home tab): size the bar from its tab slots.
    for (const g of document.querySelectorAll('[data-split-group], [data-single-group-frame]')) {
      const hdr = g.querySelector(':scope > [data-shell-top-strip]');
      if (!hdr || hdr.querySelector('[data-tab-strip-scroller]')) continue;
      let bottom = 0;
      for (const t of hdr.querySelectorAll('[data-tab-strip-slot], [data-pinned-home-slot]')) { const r = t.getBoundingClientRect(); if (r.height) bottom = Math.max(bottom, r.bottom); }
      if (!bottom) continue;
      adjustHeader(g);
      if (!seen.has(g)) { seen.add(g); ro.observe(g); }
      const px = Math.max(g.hasAttribute('data-otw-band') ? 48 : 36, Math.ceil(bottom - g.getBoundingClientRect().top) + 9);
      min = Math.min(min, px);
      changed = setVar(g, px + 'px') || changed;
      const sh = g.closest('[data-workspace-shell-content]'); if (sh) shells.add(sh);
    }
    if (min < Infinity) for (const sh of shells) changed = setVar(sh, min + 'px') || changed;
    for (const strip of document.querySelectorAll('[data-tab-strip-scroller]')) {
      const a = strip.querySelector('[data-tab-strip-slot]:has([data-active="true"])');
      if (a && (a.offsetTop < strip.scrollTop || a.offsetTop + a.offsetHeight > strip.scrollTop + strip.clientHeight)) strip.scrollTop = a.offsetTop - 4;
    }
    if (!changed) return;
    const now = Date.now(); changes = changes.filter(t => now - t < 2000); changes.push(now);
    if (changes.length > 40) { off(); window.__orcaTabWrap = { v: VERSION, tripped: true }; }
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(fit); } };
  const ro = new ResizeObserver(schedule);
  const seen = new WeakSet();
  const watch = () => { for (const e of document.querySelectorAll('[data-tab-strip-scroller], [data-shell-top-strip]')) if (!seen.has(e)) { seen.add(e); ro.observe(e); } schedule(); };
  const mo = new MutationObserver(watch);
  const stop = () => { mo.disconnect(); ro.disconnect(); removeEventListener('resize', schedule); };
  const off = () => { stop(); s.remove(); for (const e of document.querySelectorAll('[style*="--app-header-height"]')) e.style.removeProperty('--app-header-height'); };
  mo.observe(document.body, { childList: true, subtree: true }); watch();
  addEventListener('resize', schedule);
  window.__orcaTabWrap = { v: VERSION, fit, stop, off };
  return 'installed';
})()
