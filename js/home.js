/* Page: Home (editorial redesign, data-driven) */
(function () {
  const esc = (s) => window.R1 ? R1.esc(s) : String(s ?? '');
  const clean = (v) => String(v ?? '').trim();
  const realUrl = (u, opts) => (window.R1Empty ? R1Empty.realUrl(u, opts) : clean(u));
  const toggleSection = (id, has) => {
    const el = document.getElementById(id);
    if (el) el.hidden = !has;
  };
  let state = { settings:null, about:null, projects:[], services:[], tech:[], experiences:[], designs:[] };

  function renderHero() {
    const settings = state.settings || (window.DB && DB.isConfigured() ? {} : window.DEFAULT_DATA.settings);
    // Keep the owner name in Arabic across all interface languages.
    const name = (window.App && App.arabicOwnerName)
      ? App.arabicOwnerName(settings)
      : 'رضوان بن يشو';
    const nameEl = document.getElementById('heroName');
    if (nameEl) {
      nameEl.lang = 'ar';
      nameEl.dir = 'rtl';
      nameEl.style.unicodeBidi = 'isolate';
      nameEl.innerHTML = `${esc(name.replace(/\.\s*$/,''))}<span class="red-dot">.</span>`;
    }
    const tagline = clean(I18n.pick(settings.tagline)) || clean(I18n.pick(state.about && state.about.subtitle)) || '';
    const tagEl = document.getElementById('heroTagline');
    if (tagEl) {
      const parts = tagline.split(/(?<=[.!؟])\s+/).filter(Boolean);
      tagEl.innerHTML = parts.length > 1
        ? `<span class="muted-part">${esc(parts[0])}</span> <span class="accent-part">${esc(parts.slice(1).join(' '))}</span>`
        : `<span class="muted-part">${esc(tagline)}</span>`;
    }
    const roleEl = document.getElementById('heroRole');
    if (roleEl) roleEl.innerHTML = clean(settings.studio_name) ? `${esc(I18n.t('hero.role_prefix'))} <span class="accent">${esc(clean(settings.studio_name))}</span>` : '';
    const catEl = document.getElementById('heroCategories');
    if (catEl) {
      catEl.innerHTML = I18n.t('hero.categories').split('|')
        .map(c => `<b>${esc(c.trim())}</b>`).join('<span class="sep">|</span>');
    }
    const cv = document.getElementById('cvBtn');
    if (cv) {
      const cvUrl = realUrl(settings.cv_url, { externalOnly: true }) || realUrl(settings.cv_url);
      cv.hidden = !cvUrl;
      if (cvUrl) {
        cv.href = cvUrl; cv.removeAttribute('aria-disabled');
        cv.innerHTML = `<span>${esc(I18n.t('home.cv'))}</span>`;
      } else cv.removeAttribute('href');
    }
    if (tagEl) tagEl.hidden = !clean(tagline);
    if (roleEl) roleEl.hidden = !clean(settings.studio_name);
  }

  function renderAbout() {
    const about = state.about || {};
    const body = clean(I18n.pick(about.body)) || clean(I18n.pick(about.subtitle));
    const text = document.getElementById('homeAboutText');
    if (text) { text.textContent = body; text.hidden = !body; }
    const highlights = (Array.isArray(about.highlights) ? about.highlights : [])
      .map(h => ({ value: clean(h && h.value), label: clean(I18n.pick(h && h.label)) }))
      .filter(h => h.value && h.label && !(window.R1Empty && (R1Empty.isBlank(h.value) || R1Empty.isBlank(h.label))));
    const stats = document.getElementById('homeStats');
    if (stats) {
      stats.hidden = !highlights.length;
      stats.innerHTML = highlights.map(h => {
        const m = h.value.match(/^(\d+)(.*)$/);
        return `<div class="stat"><span class="num">${esc(m ? m[1] : h.value)}<span>${esc(m ? m[2] : '')}</span></span><span class="lbl">${esc(h.label)}</span></div>`;
      }).join('');
    }
    const settings = state.settings || {};
    const hasCv = !!(realUrl(settings.cv_url, { externalOnly: true }) || realUrl(settings.cv_url));
    toggleSection('about-preview', !!(body || highlights.length || hasCv));
  }
  function renderServices() {
    const wrap = document.getElementById('homeServices');
    if (!wrap) return;
    const services = (state.services || [])
      .map(svc => ({ title: clean(I18n.pick(svc.title)), desc: clean(I18n.pick(svc.description)), img: realUrl(svc.image_url || svc.image, { image: true }) }))
      .filter(svc => svc.title || svc.desc);
    toggleSection('services-preview', services.length > 0);
    wrap.innerHTML = services.map((svc, i) => `
      <article class="service-row reveal visible" tabindex="0" role="button" aria-expanded="false">
        <span class="service-num">${String(i + 1).padStart(2,'0')}</span>
        <div>${svc.title ? `<h3>${esc(svc.title)}</h3>` : ''}${svc.desc ? `<p>${esc(svc.desc)}</p>` : ''}</div>
        ${svc.img ? `<span class="service-preview"><img src="${esc(svc.img)}" alt="" loading="lazy" onerror="this.closest('.service-preview').remove()"></span>` : ''}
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
    const items = (state.experiences || [])
      .map(item => ({ year: clean(item.year), title: clean(I18n.pick(item.title)), place: clean(I18n.pick(item.place)), desc: clean(I18n.pick(item.description)) }))
      .filter(item => item.year || item.title || item.place || item.desc);
    toggleSection('journey-preview', items.length > 0);
    wrap.innerHTML = '<span class="journey-progress"></span>' + items.map(item => `
      <article class="journey-item reveal visible">
        ${item.year ? `<div class="journey-year">${esc(item.year)}</div>` : ''}
        ${item.title ? `<h3>${esc(item.title)}</h3>` : ''}
        ${item.place ? `<div class="journey-place">${esc(item.place)}</div>` : ''}
        ${item.desc ? `<p>${esc(item.desc)}</p>` : ''}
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
    toggleSection('projects-preview', state.projects.length > 0);
    wrap.innerHTML = list.map((p, i) => R1.projectRow(p, i)).join('');
    const remaining = Math.max(state.projects.length - list.length, 0);
    const count = document.getElementById('moreProjectsCount');
    if (count) count.textContent = `(${remaining})`;
    const btn = document.getElementById('moreProjectsBtn');
    if (btn) btn.hidden = remaining <= 0;
  }

  function renderDesigns() {
    const wrap = document.getElementById('homeDesigns');
    if (!wrap) return;
    const designs = (state.designs || [])
      .map(d => ({ d, title: clean(I18n.pick(d.title)), desc: clean(I18n.pick(d.description)), cat: clean(d.category) }))
      .filter(x => x.title || x.desc)
      .slice(0, 2);
    toggleSection('designs-preview', designs.length > 0);
    wrap.innerHTML = designs.map((x, i) => {
      const visual = R1.designDevice(x.d, x.title);
      const catLabel = R1.catLabel(x.cat.toLowerCase()) || (x.cat.toLowerCase() === 'ui' ? 'UI' : (window.R1Empty && R1Empty.isBlank(x.cat) ? '' : x.cat));
      return `<article class="design-row ${i % 2 ? 'reverse' : ''} reveal visible${visual ? '' : ' no-visual'}">
        ${visual ? `<div class="design-visual">${visual}</div>` : ''}
        <div class="design-copy">
          ${catLabel ? `<span class="chip">${esc(catLabel)}</span>` : ''}
          ${x.title ? `<h3>${esc(x.title)}</h3>` : ''}
          ${x.desc ? `<p>${esc(x.desc)}</p>` : ''}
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
    (state.tech || []).filter(t => clean(t && t.name) && !(window.R1Empty && R1Empty.isBlank(t.name))).forEach(t => {
      const k = techCategoryKey(t.category);
      (groups[k] = groups[k] || []).push(t);
    });
    const order = ['frontend','backend','mobile_data','tools_design','other'];
    toggleSection('tech-preview', order.some(k => groups[k] && groups[k].length));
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
    state.settings = window.SITE_SETTINGS || (DB.isConfigured() ? {} : window.DEFAULT_DATA.settings);
    state.about = DB.isConfigured() ? {} : window.DEFAULT_DATA.about;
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
      if (res.status === 'fulfilled') {
        // Even an empty admin list wins over demo data when configured.
        state[key] = Array.isArray(res.value) ? res.value : (res.value || (key === 'about' ? {} : res.value));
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
