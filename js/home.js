/* ==========================================
   Page: Home
   ========================================== */
(async function () {
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  function iconArrow(){ return '<svg class="icon arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'; }
  function isMobileProject(p){
    const t = (p.type || p.category || '').toLowerCase();
    return t === 'mobile' || t === 'app';
  }
  function catLabel(cat) {
    const map = { web: I18n.t('projects.filter_web'), mobile: I18n.t('projects.filter_mobile'), software: I18n.t('projects.filter_software'), automation: I18n.t('projects.filter_automation') };
    return map[cat] || cat || 'Project';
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
  /* Dual preview: Desktop + Mobile side by side when both images exist (like louci​f.me) */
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

  function projectCard(p) {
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
  }

  let allProjects = [];
  let homeFilter = 'featured';

  function renderProjects() {
    const wrap = document.getElementById('featuredProjects');
    if (!wrap) return;
    let list = [];
    if (homeFilter === 'latest') {
      list = [...allProjects].sort((a,b)=> (b.sort_order ?? 0) - (a.sort_order ?? 0) || String(b.id).localeCompare(String(a.id))).slice(0,3);
    } else {
      list = allProjects.filter(p => p.featured).sort((a,b)=> (a.sort_order ?? 999) - (b.sort_order ?? 999));
      if (!list.length) list = [...allProjects].slice(0,3);
      else list = list.slice(0,3);
    }
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><h3>${esc(I18n.t('projects.empty'))}</h3><p class="muted">${esc(I18n.t('home.featured_desc'))}</p></div>`;
      return;
    }
    wrap.innerHTML = list.map(p => projectCard(p)).join('');
  }

  function renderServices(services) {
    const wrap = document.getElementById('homeServices');
    if (!wrap) return;
    const icons = {
      code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/></svg>',
      smartphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10 17h4"/></svg>',
      layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m12 2 9 5-9 5-9-5 9-5Zm9 10-9 5-9-5m18 5-9 5-9-5"/></svg>',
      bot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v3M8 5h8M7 9h10a2 2 0 0 1 2 2v5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-5a2 2 0 0 1 2-2Z"/><path d="M9 13h.01M15 13h.01"/></svg>',
      palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3a9 9 0 1 0 0 18h.8a2.2 2.2 0 0 0 0-4.4h-1a2.4 2.4 0 1 1 0-4.8H14a3 3 0 0 0 3-3A5.8 5.8 0 0 0 12 3Z"/><path d="M7.5 10h.01M9 7h.01M14.5 7h.01M16.5 10h.01"/></svg>'
    };
    const list = (services || []).slice(0,4);
    wrap.innerHTML = list.map((s) => `
      <article class="card service-card reveal visible">
        <div class="service-icon">${icons[s.icon] || icons.code}</div>
        <h3>${esc(I18n.pick(s.title))}</h3>
        <p>${esc(I18n.pick(s.description))}</p>
      </article>
    `).join('');
  }

  function renderTech(tech) {
    const wrap = document.getElementById('homeTech');
    if (!wrap) return;
    const list = (tech || []).slice(0, 10);
    wrap.innerHTML = list.map(t => `<span class="tech-tag reveal visible">${esc(t.name)}</span>`).join('');
  }

  function renderAbout(about) {
    const text = document.getElementById('homeAboutText');
    if (text && about) {
      const body = I18n.pick(about.body) || '';
      text.textContent = body.length > 260 ? body.slice(0, 257) + '...' : body;
    }
    const stats = document.getElementById('homeStats');
    if (stats && about && Array.isArray(about.highlights) && about.highlights.length) {
      stats.innerHTML = about.highlights.map(h => {
        const raw = String(h.value || '');
        const m = raw.match(/^(\d+)(.*)$/);
        const num = m ? m[1] : raw;
        const suf = m ? m[2] : '';
        return `<div class="stat"><span class="num">${esc(num)}<span>${esc(suf)}</span></span><span class="lbl">${esc(I18n.pick(h.label))}</span></div>`;
      }).join('');
    }
  }

  function renderHero(settings, about) {
    const nameEl = document.getElementById('heroName');
    const roleEl = document.getElementById('heroRole');
    const descEl = document.getElementById('heroDesc');
    const brandName = (typeof settings.site_name === 'object' ? I18n.pick(settings.site_name) : settings.site_name) || settings.owner_name || 'Redouane Benichou';
    if (nameEl) nameEl.textContent = brandName;
    if (roleEl) {
      const prefix = I18n.t('hero.role_prefix');
      roleEl.innerHTML = `${esc(prefix)} <span class="accent">${esc(settings.studio_name || 'Red1 Studio')}</span>`;
    }
    if (descEl) {
      const t = I18n.pick(settings.tagline) || I18n.pick(about?.subtitle) || '';
      descEl.textContent = t;
    }
    // primary CTA is WhatsApp (wired by data-wa-link/main), secondary to projects
  }

  async function load() {
    let settings = window.SITE_SETTINGS || window.DEFAULT_DATA.settings;
    let projects = window.DEFAULT_DATA.projects;
    let services = window.DEFAULT_DATA.services;
    let tech = window.DEFAULT_DATA.technologies;
    let about = window.DEFAULT_DATA.about;
    try {
      const [p, s, t, a] = await Promise.all([
        DB.getAll('projects', { publishedOnly: true, orderBy: 'sort_order', asc: true }),
        DB.getAll('services', { orderBy: 'sort_order', asc: true }),
        DB.getAll('technologies', { orderBy: 'sort_order', asc: true }),
        DB.getSingleton('about')
      ]);
      if (p && p.length) projects = p;
      if (s && s.length) services = s;
      if (t && t.length) tech = t;
      if (a) about = a;
    } catch (e) { console.warn('Home data fallback', e); }

    allProjects = projects;
    renderHero(settings, about);
    renderProjects();
    renderServices(services);
    renderTech(tech);
    renderAbout(about);
  }

  function setupTabs(){
    document.querySelectorAll('[data-home-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-home-filter]').forEach(b=>b.classList.remove('active'));
        btn.classList.add('active');
        homeFilter = btn.getAttribute('data-home-filter') || 'featured';
        renderProjects();
      });
    });
  }

  document.addEventListener('app:ready', () => { setupTabs(); load(); });
  document.addEventListener('langchange', () => {
    renderHero(window.SITE_SETTINGS || window.DEFAULT_DATA.settings, window.DEFAULT_DATA.about);
    renderProjects();
  });
})();
