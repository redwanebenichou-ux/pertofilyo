/* ==========================================
   Page: UI Designs — Case Studies (Ahmed-style)
   Text LEFT + Visual RIGHT | 3 phones (mobile) / 2 laptops (web)
   ========================================== */
(async function(){
  const grid = document.getElementById('designsGrid');
  if(!grid) return;
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  function extLink(url, label, icon){
    if (!url) return '';
    return `<a href="${esc(url)}" target="_blank" rel="noopener">${icon}<span>${esc(label)}</span></a>`;
  }
  const ICONS = {
    behance: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.2 10.6c.8-.4 1.3-1.1 1.3-2.1 0-2-1.5-2.7-3.4-2.7H1v12.4h5.4c2.3 0 4.7-1 4.7-3.7 0-1.4-.6-2.5-1.8-3.1l-.1-.8Zm-4.6-3h2c.8 0 1.4.3 1.4 1.1 0 .8-.5 1.1-1.2 1.1H3.6V7.6Zm2.3 8.8H3.6v-2.6h2.5c1 0 1.7.4 1.7 1.4 0 .9-.8 1.2-1.9 1.2Zm10.6-7.4h-3.2v1.5h3.2V9Zm-1.2 2.2c-2.6 0-4.2 1.8-4.2 4.3 0 2.6 1.5 4.4 4.3 4.4 2 0 3.3-.9 3.9-2.6h-2c-.3.6-.9.9-1.7.9-1.2 0-1.9-.7-2-1.9h5.6c.2-2.5-1.2-4.3-3.8-4.3Zm-1.9 3.2c.2-1 .8-1.6 1.9-1.6s1.7.6 1.8 1.6h-3.7Z"/></svg>',
    figma: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8.5 2.5h3.5v5H8.5zM12 2.5h3.5a3.5 3.5 0 0 1 0 7H12zM8.5 9.5H12v5H8.5a2.5 2.5 0 0 1 0-5ZM12 14.5h3.5a3.5 3.5 0 0 1 0 7H12zM8.5 14.5H12v5a2.5 2.5 0 0 1-5 0v-2.5a2.5 2.5 0 0 1 1.5-2.5Z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.94 8.5A1.56 1.56 0 1 0 6.94 5.38a1.56 1.56 0 0 0 0 3.12ZM5.6 9.75h2.68v8.62H5.6V9.75Zm4.34 0h2.57v1.18h.04c.36-.68 1.24-1.4 2.56-1.4 2.74 0 3.25 1.8 3.25 4.14v4.7h-2.68v-4.17c0-1-.02-2.28-1.39-2.28-1.4 0-1.61 1.08-1.61 2.2v4.25H9.94V9.75Z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
  };
  function phoneFrame(img, title, side){
    return `<div class="device-mockup device-phone"><div class="phone-frame"><div class="phone-notch"></div><div class="phone-viewport"><img src="${img}" alt="${title} — ${side} Interface" loading="lazy"></div></div></div>`;
  }
  function laptopFrame(img, title, side){
    return `<div class="device-mockup device-laptop"><div class="laptop-screen"><div class="laptop-topbar"><span class="laptop-dot"></span><span class="laptop-dot"></span><span class="laptop-dot"></span></div><div class="laptop-viewport"><img src="${img}" alt="${title} — ${side} Interface" loading="lazy"></div></div><div class="laptop-base"></div></div>`;
  }
  function visualFor(d, title){
    const img = esc(d.image_url || d.image || 'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=1200&q=80');
    const left = esc(d.image_left || img);
    const center = esc(d.image_center || img);
    const right = esc(d.image_right || img);
    const isWeb = d.presentation === 'web' || d.category === 'web';
    if (isWeb) {
      return `<div class="dual-laptops"><div class="showcase-glow"></div><div class="showcase-shadow"></div><div class="laptop-slot left">${laptopFrame(left, title, 'Left')}</div><div class="laptop-slot right">${laptopFrame(right, title, 'Right')}</div></div>`;
    }
    return `<div class="three-phones"><div class="showcase-glow"></div><div class="showcase-shadow"></div><div class="phone-slot left">${phoneFrame(left, title, 'Left')}</div><div class="phone-slot right">${phoneFrame(right, title, 'Right')}</div><div class="phone-slot center">${phoneFrame(center, title, 'Center')}</div></div>`;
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
      const role = esc(I18n.pick(d.role) || '');
      const target = esc(I18n.pick(d.target) || '');
      const isWeb = d.presentation === 'web' || d.category === 'web';
      const heading = isWeb ? I18n.t('designs.presentation_web') : I18n.t('designs.presentation_mobile');
      const targetLabel = isWeb ? I18n.t('designs.target') : I18n.t('designs.target');
      const exploreHref = d.figma_url || d.behance_url || d.linkedin_url || d.image_url || d.image || '#';
      const ext = [
        extLink(d.behance_url, I18n.t('designs.behance'), ICONS.behance),
        extLink(d.linkedin_url, I18n.t('designs.linkedin'), ICONS.linkedin),
        extLink(d.figma_url, I18n.t('designs.figma'), ICONS.figma)
      ].join('');
      return `
        <article class="design-case-row reveal visible">
          <div class="design-story">
            <h3 class="design-heading"><a href="${esc(exploreHref)}" target="_blank" rel="noopener">${esc(heading)}</a></h3>
            <span class="design-subtitle">${title}</span>
            <p class="project-narrative">${desc}</p>
            ${(role || target) ? `<div class="design-meta-grid">
              ${role ? `<div><span class="k">${esc(I18n.t('designs.role'))}</span><span class="v">${role}</span></div>` : ''}
              ${target ? `<div><span class="k">${esc(targetLabel)}</span><span class="v dim">${target}</span></div>` : ''}
            </div>` : ''}
            <div class="design-actions">
              <a class="btn-explore" href="${esc(exploreHref)}" target="_blank" rel="noopener"><span>${esc(I18n.t('designs.explore'))}</span>${ICONS.arrow}</a>
              ${ext ? `<div class="design-ext-links">${ext}</div>` : ''}
            </div>
          </div>
          <div class="design-visual">
            ${visualFor(d, title)}
          </div>
        </article>`;
    }).join('');
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
