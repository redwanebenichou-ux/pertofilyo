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
        <div class="laptop-viewport"><img src="${img}" alt="${title} — Desktop Preview" loading="lazy"></div>
      </div>
      <div class="laptop-base"></div>
    </div>`;
  }
  function phoneMockup(img, title){
    return `<div class="device-mockup device-phone"><div class="phone-frame"><div class="phone-notch"></div><div class="phone-viewport"><img src="${img}" alt="${title} — Mobile Preview" loading="lazy"></div></div></div>`;
  }
  /* Ahmed-style showcase: laptop fills frame, phone overlaps bottom-right corner */
  function deviceMockup(p){
    const title = esc(I18n.pick(p.title));
    const desktop = esc(p.desktop_image || p.image || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80');
    const mobile = esc(p.mobile_image || '');
    if (desktop && mobile && desktop !== mobile) {
      return `<div class="showcase-visual"><div class="showcase-glow"></div><div class="showcase-shadow"></div><div class="showcase-laptop">${laptopMockup(desktop, title)}</div><div class="showcase-phone">${phoneMockup(mobile, title)}</div></div>`;
    }
    if (isMobileProject(p)) return `<div class="showcase-single">${phoneMockup(desktop, title)}</div>`;
    return `<div class="showcase-single">${laptopMockup(desktop, title)}</div>`;
  }
  function narrativeOf(p){
    const problem = I18n.pick(p.problem) || '';
    const solution = I18n.pick(p.solution) || '';
    const both = (problem + ' ' + solution).trim();
    return both || I18n.pick(p.summary) || '';
  }
  function linkIcon(kind){
    const paths = {
      live: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
      github: '<path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49v-1.72c-2.78.62-3.37-1.37-3.37-1.37-.46-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.73 0 0 .84-.27 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9v2.82c0 .27.18.59.69.49A10.02 10.02 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z"/>',
      linkedin: '<path d="M6.94 8.5A1.56 1.56 0 1 0 6.94 5.38a1.56 1.56 0 0 0 0 3.12ZM5.6 9.75h2.68v8.62H5.6V9.75Zm4.34 0h2.57v1.18h.04c.36-.68 1.24-1.4 2.56-1.4 2.74 0 3.25 1.8 3.25 4.14v4.7h-2.68v-4.17c0-1-.02-2.28-1.39-2.28-1.4 0-1.61 1.08-1.61 2.2v4.25H9.94V9.75Z"/>'
    };
    return `<svg viewBox="0 0 24 24" fill="currentColor">${paths[kind] || paths.live}</svg>`;
  }

  function projectCard(p) {
    const title = esc(I18n.pick(p.title));
    const narrative = esc(narrativeOf(p));
    const badge = businessLabel(p) || catLabel(p.category || '');
    const tech = (p.tech || []).slice(0,5).map(t=>`<span>${esc(t)}</span>`).join('');
    const url = `project.html?slug=${encodeURIComponent(p.slug || p.id)}`;
    const links = [
      p.live_url ? `<a href="${esc(p.live_url)}" target="_blank" rel="noopener">${linkIcon('live')}<span>${esc(I18n.t('project.live'))}</span></a>` : '',
      p.github_url ? `<a href="${esc(p.github_url)}" target="_blank" rel="noopener">${linkIcon('github')}<span>${esc(I18n.t('project.github'))}</span></a>` : '',
      p.linkedin_url ? `<a href="${esc(p.linkedin_url)}" target="_blank" rel="noopener">${linkIcon('linkedin')}<span>LinkedIn</span></a>` : ''
    ].filter(Boolean).join('');
    return `
      <article class="project-showcase reveal visible">
        <div class="showcase-visual-wrap">
          <a href="${url}" aria-label="${title}">${deviceMockup(p)}</a>
        </div>
        <div class="project-story">
          <span class="badge-pill">${esc(badge)}</span>
          <h3 class="project-title"><a href="${url}">${title}</a></h3>
          <p class="project-narrative">${narrative}</p>
          ${links ? `<div class="project-links-row">${links}</div>` : ''}
          ${tech ? `<div class="tech-row-line">${tech}</div>` : ''}
        </div>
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
