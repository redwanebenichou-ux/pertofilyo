/* ==========================================
   Page: Project details
   ========================================== */
(async function () {
  const root = document.getElementById('projectDetail');
  if (!root) return;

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
    return `<div class="device-mockup device-laptop" style="max-width:860px;">
      <div class="laptop-screen">
        <div class="laptop-topbar"><span class="laptop-dot"></span><span class="laptop-dot"></span><span class="laptop-dot"></span></div>
        <div class="laptop-viewport"><img src="${img}" alt="${title}" loading="lazy"></div>
      </div>
      <div class="laptop-base"></div>
    </div>`;
  }
  function phoneMockup(img, title){
    return `<div class="device-mockup device-phone" style="max-width:260px;"><div class="phone-frame"><div class="phone-notch"></div><div class="phone-viewport"><img src="${img}" alt="${title}" loading="lazy"></div></div></div>`;
  }
  function deviceMockup(p){
    const title = esc(I18n.pick(p.title));
    const desktop = esc(p.desktop_image || p.image || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80');
    const mobile = esc(p.mobile_image || '');
    if (desktop && mobile && desktop !== mobile) {
      return `<div class="showcase-visual"><div class="showcase-glow"></div><div class="showcase-shadow"></div><div class="showcase-laptop">${laptopMockup(desktop, title)}</div><div class="showcase-phone">${phoneMockup(mobile, title)}</div></div>`;
    }
    if (isMobileProject(p)) return phoneMockup(desktop, title);
    return laptopMockup(desktop, title);
  }

  function render(p) {
    if (!p) {
      root.innerHTML = `
        <section class="page-hero"><div class="container">
          <div class="breadcrumb"><a href="index.html">${esc(I18n.t('nav.home'))}</a><span class="sep">/</span><a href="projects.html">${esc(I18n.t('nav.projects'))}</a></div>
          <h1 class="section-title">${esc(I18n.t('project.not_found'))}</h1>
          <p class="section-desc">${esc(I18n.t('project.not_found_desc'))}</p>
          <div style="margin-top:24px"><a class="btn btn-primary" href="projects.html">${esc(I18n.t('project.back'))}</a></div>
        </div></section>`;
      return;
    }
    const title = I18n.pick(p.title);
    const summary = I18n.pick(p.summary);
    const problem = I18n.pick(p.problem);
    const solution = I18n.pick(p.solution);
    const role = I18n.pick(p.role);
    const results = I18n.pick(p.results);
    const features = I18n.pickArray(p.features);
    const tech = p.tech || [];
    const gallery = (p.gallery || []).filter(Boolean);

    root.innerHTML = `
      <section class="project-hero">
        <div class="container">
          <div class="breadcrumb">
            <a href="index.html">${esc(I18n.t('nav.home'))}</a><span class="sep">/</span>
            <a href="projects.html">${esc(I18n.t('nav.projects'))}</a><span class="sep">/</span>
            <span>${esc(title)}</span>
          </div>
          <span class="section-label">${esc(catLabel(p.category))}</span>
          <h1>${esc(title)}</h1>
          <p class="lead">${esc(summary)}</p>
          <div class="project-hero-meta">
            <span class="chip">${esc(catLabel(p.category))}</span>
            ${businessLabel(p) ? `<span class="chip business">${esc(businessLabel(p))}</span>` : ''}
            ${tech.slice(0,4).map(t=>`<span class="chip muted">${esc(t)}</span>`).join('')}
          </div>
          <div class="project-hero-actions">
            ${p.live_url ? `<a class="btn btn-primary" href="${esc(p.live_url)}" target="_blank" rel="noopener">${esc(I18n.t('project.live'))}</a>` : ''}
            ${p.github_url ? `<a class="btn btn-outline" href="${esc(p.github_url)}" target="_blank" rel="noopener">${esc(I18n.t('project.github'))}</a>` : ''}
            <a class="btn btn-ghost" href="projects.html">${esc(I18n.t('project.back'))}</a>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container detail-layout">
          <div class="detail-main">
            <div class="detail-cover reveal visible" style="padding:28px; display:flex; justify-content:center; align-items:center;">
              ${deviceMockup(p)}
            </div>

            ${problem ? `<div class="card detail-card reveal visible"><h3>${esc(I18n.t('project.problem'))}</h3><p>${esc(problem)}</p></div>` : ''}
            ${solution ? `<div class="card detail-card reveal visible"><h3>${esc(I18n.t('project.solution'))}</h3><p>${esc(solution)}</p></div>` : ''}

            ${features.length ? `
            <div class="card detail-card reveal visible">
              <h3>${esc(I18n.t('project.features'))}</h3>
              <ul class="feature-list">
                ${features.map(f=>`<li><span class="check"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 12 4 4 10-10"/></svg></span><span>${esc(f)}</span></li>`).join('')}
              </ul>
            </div>` : ''}

            ${gallery.length ? `
            <div class="card detail-card reveal visible">
              <h3>${esc(I18n.t('project.gallery'))}</h3>
              <div class="gallery-grid">
                ${gallery.map((g,i)=>`<img src="${esc(g)}" alt="${esc(title)} ${i+1}" loading="lazy">`).join('')}
              </div>
            </div>` : ''}
          </div>

          <aside class="detail-aside">
            <div class="card detail-card reveal visible">
              <h3>${esc(I18n.t('project.links'))}</h3>
              <div class="detail-kv">
                <div class="kv"><span class="k">${esc(I18n.t('projects.title'))}</span><span class="v">${esc(title)}</span></div>
                <div class="kv"><span class="k">Category</span><span class="v">${esc(catLabel(p.category))}</span></div>
                ${businessLabel(p) ? `<div class="kv"><span class="k">${esc(I18n.t('project.business_type'))}</span><span class="v">${esc(businessLabel(p))}</span></div>` : ''}
                ${role ? `<div class="kv"><span class="k">${esc(I18n.t('project.role'))}</span><span class="v">${esc(role)}</span></div>` : ''}
                ${results ? `<div class="kv"><span class="k">${esc(I18n.t('project.results'))}</span><span class="v">${esc(results)}</span></div>` : ''}
              </div>
            </div>

            <div class="card detail-card reveal visible">
              <h3>${esc(I18n.t('project.tech'))}</h3>
              <div class="tech-tags">
                ${tech.map(t=>`<span class="tech-tag">${esc(t)}</span>`).join('') || '<span class="muted">-</span>'}
              </div>
            </div>

            <div class="card detail-card reveal visible" style="background: linear-gradient(135deg, rgba(var(--accent-rgb),0.12), transparent 60%);">
              <h3>${esc(I18n.t('home.cta_title'))}</h3>
              <p style="margin-bottom:16px;">${esc(I18n.t('home.cta_desc'))}</p>
              <a class="btn btn-primary" data-wa-link href="${esc((window.SITE_SETTINGS&&window.SITE_SETTINGS.whatsapp)||'#')}" target="_blank" rel="noopener">${esc(I18n.t('hero.start_chat'))}</a>
            </div>
          </aside>
        </div>
      </section>`;
  }

  async function load() {
    const params = new URLSearchParams(location.search);
    const slug = params.get('slug') || params.get('id');
    let project = null;
    try {
      if (slug) {
        project = await DB.getBySlug('projects', slug);
        if (!project) project = await DB.getById('projects', slug);
      }
    } catch (e) { console.warn('detail load error', e); }
    if (!project && slug) {
      const all = window.DEFAULT_DATA.projects;
      project = all.find(p => p.slug === slug || String(p.id) === String(slug)) || null;
    }
    render(project);
    if (project) document.title = `${I18n.pick(project.title)} - Redouane Benichou`;
  }

  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
