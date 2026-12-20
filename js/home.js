/* Page: Home (editorial redesign, data-driven) */
(function () {
  const esc = (s) => window.R1 ? R1.esc(s) : String(s ?? '');
  let state = { settings:null, about:null, projects:[], services:[], tech:[], experiences:[], designs:[] };

  function renderHero() {
    const settings = state.settings || window.DEFAULT_DATA.settings;
    // Keep the owner name in Arabic across all interface languages.
    const name = (typeof settings.site_name === 'object'
      ? (settings.site_name.ar || settings.site_name.en || settings.site_name.fr)
      : settings.site_name)
      || settings.owner_name || 'رضوان بن يشو';
    const nameEl = document.getElementById('heroName');
    if (nameEl) { nameEl.lang = 'ar'; nameEl.innerHTML = `${esc(name.replace(/\.\s*$/,''))}<span class="red-dot">.</span>`; }
    const tagline = I18n.pick(settings.tagline) || I18n.pick(state.about && state.about.subtitle) || '';
    const tagEl = document.getElementById('heroTagline');
    if (tagEl) {
      const parts = tagline.split(/(?<=[.!؟])\s+/).filter(Boolean);
      tagEl.innerHTML = parts.length > 1
        ? `<span class="muted-part">${esc(parts[0])}</span> <span class="accent-part">${esc(parts.slice(1).join(' '))}</span>`
        : `<span class="muted-part">${esc(tagline)}</span>`;
    }
    const roleEl = document.getElementById('heroRole');
    if (roleEl) roleEl.innerHTML = `${esc(I18n.t('hero.role_prefix'))} <span class="accent">${esc(settings.studio_name || 'Red1 Studio')}</span>`;
    const catEl = document.getElementById('heroCategories');
    if (catEl) {
      catEl.innerHTML = I18n.t('hero.categories').split('|')
        .map(c => `<b>${esc(c.trim())}</b>`).join('<span class="sep">|</span>');
    }
    const cv = document.getElementById('cvBtn');
    if (cv) {
      if (settings.cv_url) {
        cv.href = settings.cv_url; cv.removeAttribute('aria-disabled');
        cv.innerHTML = `<span>${esc(I18n.t('home.cv'))}</span>`;
      } else {
        cv.href = '#'; cv.setAttribute('aria-disabled','true');
        cv.innerHTML = `<span>${esc(I18n.t('home.cv_soon'))}</span>`;
      }
    }
  }

  function renderAbout() {
    const about = state.about || window.DEFAULT_DATA.about;
    const text = document.getElementById('homeAboutText');
    if (text) text.textContent = I18n.pick(about.body) || I18n.pick(about.subtitle) || '';
    const stats = document.getElementById('homeStats');
    if (stats && Array.isArray(about.highlights)) {
      stats.innerHTML = about.highlights.map(h => {
        const raw = String(h.value || '');
        const m = raw.match(/^(\d+)(.*)$/);
        return `<div class="stat"><span class="num">${esc(m ? m[1] : raw)}<span>${esc(m ? m[2] : '')}</span></span><span class="lbl">${esc(I18n.pick(h.label))}</span></div>`;
      }).join('');
    }
  }

  const SERVICE_PREVIEWS = {
    code:'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80',
    smartphone:'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80',
    layers:'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80',
    bot:'https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=800&q=80',
    palette:'https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=800&q=80'
  };
  function renderServices() {
    const wrap = document.getElementById('homeServices');
    if (!wrap) return;
    wrap.innerHTML = (state.services || []).map((s, i) => `
      <article class="service-row reveal visible" tabindex="0" role="button" aria-expanded="false">
        <span class="service-num">${String(i + 1).padStart(2,'0')}</span>
        <div><h3>${esc(I18n.pick(s.title))}</h3><p>${esc(I18n.pick(s.description))}</p></div>
        <span class="service-preview"><img src="${esc(s.image_url || s.image || SERVICE_PREVIEWS[s.icon] || SERVICE_PREVIEWS.code)}" alt="" loading="lazy"></span>
        <span class="service-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
      </article>`).join('');
    wrap.querySelectorAll('.service-row').forEach(row => {
      const toggle = () => {
        const open = row.classList.toggle('open');
        row.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
  }

  function renderJourney() {
    const wrap = document.getElementById('homeJourney');
    if (!wrap) return;
    wrap.innerHTML = '<span class="journey-progress"></span>' + (state.experiences || []).map(item => `
      <article class="journey-item reveal visible">
        <div class="journey-year">${esc(item.year || '')}</div>
        <h3>${esc(I18n.pick(item.title))}</h3>
        <div class="journey-place">${esc(I18n.pick(item.place))}</div>
        <p>${esc(I18n.pick(item.description))}</p>
      </article>`).join('');
    if (window.R1) R1.setupJourneyProgress();
  }

  function featuredList() {
    const sorted = [...state.projects].sort((a,b)=>(a.sort_order ?? 999)-(b.sort_order ?? 999));
    const featured = sorted.filter(p => p.featured);
    return (featured.length ? featured : sorted).slice(0, 3);
  }
  function renderProjects() {
    const wrap = document.getElementById('featuredProjects');
    if (!wrap) return;
    const list = featuredList();
    wrap.innerHTML = list.length
      ? list.map((p, i) => R1.projectRow(p, i)).join('')
      : `<div class="empty-state"><h3>${esc(I18n.t('projects.empty'))}</h3></div>`;
    const remaining = Math.max(state.projects.length - list.length, 0);
    const count = document.getElementById('moreProjectsCount');
    if (count) count.textContent = `(${remaining})`;
    const btn = document.getElementById('moreProjectsBtn');
    if (btn) btn.style.display = state.projects.length ? '' : 'none';
  }

  function renderDesigns() {
    const wrap = document.getElementById('homeDesigns');
    if (!wrap) return;
    wrap.innerHTML = (state.designs || []).slice(0, 2).map((d, i) => {
      const title = I18n.pick(d.title);
      return `<article class="design-row ${i % 2 ? 'reverse' : ''} reveal visible">
        <div class="design-visual">${R1.designDevice(d, title)}</div>
        <div class="design-copy">
          <span class="chip">${esc(d.category || 'UI')}</span>
          <h3>${esc(title)}</h3>
          <p>${esc(I18n.pick(d.description))}</p>
        </div>
      </article>`;
    }).join('');
  }

  function techCategoryKey(cat) {
    const c = String(cat || '').toLowerCase();
    if (c.includes('front')) return 'frontend';
    if (c.includes('back')) return 'backend';
    if (c.includes('mobile') || c.includes('data') || c.includes('database')) return 'mobile_data';
    if (c.includes('tool') || c.includes('design')) return 'tools_design';
    return 'other';
  }
  function renderTech() {
    const wrap = document.getElementById('homeTech');
    if (!wrap) return;
    const groups = {};
    (state.tech || []).forEach(t => {
      const k = techCategoryKey(t.category);
      (groups[k] = groups[k] || []).push(t);
    });
    const order = ['frontend','backend','mobile_data','tools_design','other'];
    wrap.innerHTML = order.filter(k => groups[k] && groups[k].length).map(k => `
      <div class="tech-category reveal visible">
        <h3>${esc(I18n.t('tech.' + k))}</h3>
        <p>${esc(I18n.t('tech.' + k + '_desc'))}</p>
        <div class="tech-tags">${groups[k].map(t => R1.techTag(t.name)).join('')}</div>
      </div>`).join('');
  }

  function renderAll() {
    renderHero(); renderAbout(); renderServices(); renderJourney();
    renderProjects(); renderDesigns(); renderTech();
    if (window.R1) R1.refresh();
  }

  async function load() {
    state.settings = window.SITE_SETTINGS || window.DEFAULT_DATA.settings;
    state.about = window.DEFAULT_DATA.about;
    // Local demo fallback only — when Supabase is configured the public site
    // shows exactly what is published there (never the sample data).
    const localMode = !DB.isConfigured();
    state.projects = localMode ? (window.DEFAULT_DATA.projects || []) : [];
    state.services = localMode ? (window.DEFAULT_DATA.services || []) : [];
    state.tech = localMode ? (window.DEFAULT_DATA.technologies || []) : [];
    state.experiences = localMode ? (window.DEFAULT_DATA.experiences || []) : [];
    state.designs = localMode ? (window.DEFAULT_DATA.designs || []) : [];
    const jobs = [
      ['projects', DB.getAll('projects', { publishedOnly:true, completedOnly:true, orderBy:'sort_order', asc:true })],
      ['services', DB.getAll('services', { publishedOnly:true, orderBy:'sort_order', asc:true })],
      ['tech', DB.getAll('technologies', { publishedOnly:true, orderBy:'sort_order', asc:true })],
      ['experiences', DB.getAll('experiences', { publishedOnly:true, orderBy:'sort_order', asc:true })],
      ['designs', DB.getAll('designs', { publishedOnly:true, orderBy:'sort_order', asc:true })],
      ['about', DB.getContent('about')]
    ];
    const results = await Promise.allSettled(jobs.map(j => j[1]));
    results.forEach((res, i) => {
      const key = jobs[i][0];
      if (res.status === 'fulfilled' && res.value && (!Array.isArray(res.value) || res.value.length)) {
        state[key] = res.value;
      } else if (res.status === 'rejected') {
        console.warn('Home fallback for', key, res.reason);
      }
    });
    if (window.SITE_SETTINGS) state.settings = window.SITE_SETTINGS;
    renderAll();
  }

  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', renderAll);
})();
