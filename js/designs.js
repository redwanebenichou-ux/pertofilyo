/* Page: UI Designs */
(function () {
  const grid = document.getElementById('designsGrid');
  if (!grid) return;
  const esc = (s) => R1.esc(s);
  async function load() {
    let items = window.DEFAULT_DATA.designs || [];
    try {
      const remote = await DB.getAll('designs', { publishedOnly:true, orderBy:'sort_order', asc:true });
      if (remote && remote.length) items = remote;
    } catch (e) { console.warn('designs fallback', e); }
    grid.innerHTML = items.length ? items.map((d, i) => {
      const title = I18n.pick(d.title);
      return `<article class="design-row ${i % 2 ? 'reverse' : ''} reveal visible">
        <div class="design-visual">${R1.designDevice(d, title)}</div>
        <div class="design-copy"><span class="chip">${esc(d.category || 'UI')}</span>
          <h3>${esc(title)}</h3><p>${esc(I18n.pick(d.description))}</p></div>
      </article>`;
    }).join('') : `<div class="empty-state"><h3>${esc(I18n.t('designs.empty'))}</h3><p class="muted">${esc(I18n.t('designs.desc'))}</p></div>`;
    if (window.R1) R1.refresh();
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
