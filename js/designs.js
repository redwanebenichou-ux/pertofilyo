/* ==========================================
   Page: UI Designs — Case Studies (Role + Target + Behance/Figma)
   ========================================== */
(async function(){
  const grid = document.getElementById('designsGrid');
  if(!grid) return;
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  function extLink(url, label){
    if (!url) return '';
    return `<a class="btn btn-outline btn-sm" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  }
  async function load(){
    let items = (window.DEFAULT_DATA && window.DEFAULT_DATA.designs) ? window.DEFAULT_DATA.designs : [];
    try {
      const remote = await DB.getAll('designs', { publishedOnly: true, orderBy: 'sort_order', asc: true });
      if (remote && remote.length) items = remote;
    } catch(e){ console.warn('designs fallback', e); }
    if(!items.length){
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>${esc(I18n.t('designs.empty'))}</h3><p class="muted">${esc(I18n.t('designs.desc'))}</p></div>`;
      return;
    }
    const sorted = items.slice().sort((a,b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    grid.innerHTML = sorted.map(d => {
      const title = esc(I18n.pick(d.title));
      const desc = esc(I18n.pick(d.description));
      const img = esc(d.image_url || d.image || 'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=1200&q=80');
      const left = esc(d.image_left || img);
      const center = esc(d.image_center || img);
      const right = esc(d.image_right || img);
      const role = esc(I18n.pick(d.role) || '');
      const target = esc(I18n.pick(d.target) || '');
      const presentation = (d.presentation === 'web' || d.category === 'web')
        ? I18n.t('designs.presentation_web')
        : I18n.t('designs.presentation_mobile');
      const links = [
        extLink(d.behance_url, I18n.t('designs.behance')),
        extLink(d.figma_url, I18n.t('designs.figma')),
        extLink(d.linkedin_url, I18n.t('designs.linkedin'))
      ].join('');
      return `
        <article class="card design-case reveal visible">
          <div class="design-case-head">
            <span class="section-label">${esc(presentation)}</span>
            <h3 class="project-title">${title}</h3>
            <p class="project-desc" style="-webkit-line-clamp:unset;">${desc}</p>
            ${(role || target) ? `<div class="design-meta">
              ${role ? `<div><strong>${esc(I18n.t('designs.role'))}:</strong> ${role}</div>` : ''}
              ${target ? `<div><strong>${esc(I18n.t('designs.target'))}:</strong> ${target}</div>` : ''}
            </div>` : ''}
            ${links ? `<div class="design-links">${links}</div>` : ''}
          </div>
          <div class="design-showcase">
            <img src="${left}" alt="${title} — left interface" loading="lazy">
            <img src="${center}" alt="${title} — center interface" loading="lazy" class="hero-img">
            <img src="${right}" alt="${title} — right interface" loading="lazy">
          </div>
        </article>`;
    }).join('');
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
