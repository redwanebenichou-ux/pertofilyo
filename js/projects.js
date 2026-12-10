/* ==========================================
   Page: Projects listing (with device mockups)
   ========================================== */
(async function () {
  const wrap = document.getElementById('projectsGrid');
  if (!wrap) return;
  let all = [];

  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  function catLabel(cat) {
    const map = { web: I18n.t('projects.filter_web'), mobile: I18n.t('projects.filter_mobile'), software: I18n.t('projects.filter_software'), automation: I18n.t('projects.filter_automation') };
    return map[cat] || cat || 'Project';
  }
  function isMobileProject(p){
    const t = (p.type || p.category || '').toLowerCase();
    return t === 'mobile' || t === 'app';
  }
  function businessLabel(p){
    const map = { personal: I18n.t('project.business_personal'), startup: I18n.t('project.business_startup'), client: I18n.t('project.business_client'), founder: I18n.t('project.business_founder') };
    return map[p.business_type] || '';
  }
  function laptopMockup(img, title){
    return `<div class="device-mockup device-laptop">
      <div class="laptop-screen">
        <div class="laptop-topbar"><span class="laptop-dot"></span><span class="laptop-dot"></span><span class="laptop-dot"></span></div>
        <div class="laptop-viewport"><img src="${img}" alt="${title}" loading="lazy"></div>
      </div>
      <div class="laptop-base"></div>
    </div>`;
  }
  function phoneMockup(img, title){
    return `<div class="device-mockup device-phone"><div class="phone-frame"><div class="phone-notch"></div><div class="phone-viewport"><img src="${img}" alt="${title}" loading="lazy"></div></div></div>`;
  }
  function deviceMockup(p){
    const title = esc(I18n.pick(p.title));
    const desktop = esc(p.desktop_image || p.image || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80');
    const mobile = esc(p.mobile_image || '');
    if (desktop && mobile && desktop !== mobile) {
      return `<div class="dual-preview">${laptopMockup(desktop, title)}${phoneMockup(mobile, title)}</div>`;
    }
    if (isMobileProject(p)) return phoneMockup(desktop, title);
    return laptopMockup(desktop, title);
  }

  function render(filter='all') {
    const list = filter === 'all' ? all : all.filter(p => p.category === filter);
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>${esc(I18n.t('projects.empty'))}</h3><p class="muted">${esc(I18n.t('projects.desc'))}</p></div>`;
      return;
    }
    wrap.innerHTML = list.map(p => {
      const title = esc(I18n.pick(p.title));
      const summary = esc(I18n.pick(p.summary));
      const cat = esc(p.category || '');
      const tech = (p.tech || []).slice(0,3).map(t=>`<span>${esc(t)}</span>`).join('');
      const url = `project.html?slug=${encodeURIComponent(p.slug || p.id)}`;
      return `
      <article class="card project-card reveal visible">
        <a class="card-link" href="${url}">
          <div class="project-media">
            ${deviceMockup(p)}
          </div>
          <div class="project-body">
            <div class="project-meta"><span class="chip muted">${esc(catLabel(cat))}</span>${businessLabel(p) ? `<span class="chip business">${esc(businessLabel(p))}</span>` : ''}</div>
            <h3 class="project-title">${title}</h3>
            <p class="project-desc">${summary}</p>
            <div class="project-tags">${tech}</div>
          </div>
        </a>
      </article>`;
    }).join('');
  }

  async function load() {
    all = window.DEFAULT_DATA.projects;
    try {
      const p = await DB.getAll('projects', { publishedOnly: true, orderBy: 'sort_order', asc: true });
      if (p && p.length) all = p;
    } catch(e) { console.warn('projects fallback', e); }
    const active = document.querySelector('.filter-btn.active');
    render(active ? active.dataset.filter : 'all');
  }

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render(btn.dataset.filter);
    });
  });

  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', () => {
    const active = document.querySelector('.filter-btn.active');
    render(active ? active.dataset.filter : 'all');
  });
})();
