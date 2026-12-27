/* Page: UI Designs */
(function () {
  const grid = document.getElementById('designsGrid');
  if (!grid) return;
  const esc = (s) => R1.esc(s);
  async function load() {
    let items = DB.isConfigured() ? [] : (window.DEFAULT_DATA.designs || []);
    try {
      const remote = await DB.getAll('designs', { publishedOnly:true, orderBy:'sort_order', asc:true });
      if (Array.isArray(remote)) items = remote;
    } catch (e) { console.warn('designs fallback', e); }
    items = items
      .map(d => ({ d, title: String(I18n.pick(d.title) || '').trim(), desc: String(I18n.pick(d.description) || '').trim(), cat: String(d.category || '').trim() }))
      .filter(x => x.title || x.desc);
    grid.innerHTML = items.length ? items.map((x, i) => {
      const visual = R1.designDevice(x.d, x.title);
      const catLabel = R1.catLabel(x.cat.toLowerCase()) || (x.cat.toLowerCase() === 'ui' ? 'UI' : (window.R1Empty && R1Empty.isBlank(x.cat) ? '' : x.cat));
      return `<article class="design-row ${i % 2 ? 'reverse' : ''} reveal visible${visual ? '' : ' no-visual'}">
        ${visual ? `<div class="design-visual">${visual}</div>` : ''}
        <div class="design-copy">${catLabel ? `<span class="chip">${esc(catLabel)}</span>` : ''}
          ${x.title ? `<h3>${esc(x.title)}</h3>` : ''}${x.desc ? `<p>${esc(x.desc)}</p>` : ''}</div>
      </article>`;
    }).join('') : `<div class="empty-state"><h3>${esc(I18n.t('designs.empty'))}</h3><p class="muted">${esc(I18n.t('designs.desc'))}</p></div>`;
    if (window.R1) R1.refresh();
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
