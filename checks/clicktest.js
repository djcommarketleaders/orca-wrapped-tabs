// Every button in the top bar (top 36px): must show dragAreasLaterInPage=0, or Windows swallows its clicks.
(() => [...document.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.top >= 0 && r.top + r.height / 2 < 36; }).map(b => {
  const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const after = [...document.querySelectorAll('*')].filter(e => getComputedStyle(e).getPropertyValue('app-region') === 'drag' && (q => x >= q.left && x <= q.right && y >= q.top && y <= q.bottom)(e.getBoundingClientRect()) && (b.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && !e.contains(b));
  return `${b.getAttribute('aria-label') || b.title || b.className.toString().slice(0, 30)}: dragAreasLaterInPage=${after.length}`;
}))()
