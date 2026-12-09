/* ==========================================
   Page: UI Designs
   ========================================== */
(async function(){
  const grid = document.getElementById('designsGrid');
  if(!grid) return;
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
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
    grid.innerHTML = items.map(d => {
      const title = esc(I18n.pick(d.title));
      const desc = esc(I18n.pick(d.description));
      const img = esc(d.image_url || d.image || 'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=1200&q=80');
      const cat = esc(d.category || 'UI');
      return `
        <article class="card project-card reveal visible">
          <div class="project-media plain" style="aspect-ratio: 4/3; padding:0;">
            <img src="${img}" alt="${title}" loading="lazy" style="position:relative; width:100%; height:100%; object-fit:cover;">
          </div>
          <div class="project-body">
            <div class="project-meta"><span class="chip muted">${cat}</span></div>
            <h3 class="project-title">${title}</h3>
            <p class="project-desc">${desc}</p>
          </div>
        </article>`;
    }).join('');
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
