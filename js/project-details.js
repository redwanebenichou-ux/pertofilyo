/* Page: Project details */
(function () {
  const root = document.getElementById('projectDetail');
  if (!root) return;
  const esc = (s) => R1.esc(s);

  function videoEmbed(url) {
    if (!url) return '';
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${esc(yt[1])}" title="Project video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    const vm = url.match(/vimeo\.com\/(\d+)/);
    if (vm) return `<iframe src="https://player.vimeo.com/video/${esc(vm[1])}" title="Project video" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    if (/\.(mp4|webm|ogg)(\?|#|$)/i.test(url)) return `<video controls preload="metadata" src="${esc(url)}"></video>`;
    return '';
  }

  function render(p) {
    if (!p) {
      root.innerHTML = `<section class="page-hero"><div class="container">
        <div class="breadcrumb"><a href="index.html">${esc(I18n.t('nav.home'))}</a><span class="sep">/</span><a href="projects.html">${esc(I18n.t('nav.projects'))}</a></div>
        <h1 class="section-title">${esc(I18n.t('project.not_found'))}</h1>
        <p class="section-desc">${esc(I18n.t('project.not_found_desc'))}</p>
        <div style="margin-top:24px"><a class="btn btn-primary" href="projects.html">${esc(I18n.t('project.back'))}</a></div>
      </div></section>`;
      return;
    }
    const title = I18n.pickProject(p.title);
    const summary = I18n.pickProject(p.summary || p.short_description);
    const full = I18n.pickProject(p.full_description);
    const problem = I18n.pickProject(p.problem);
    const solution = I18n.pickProject(p.solution);
    const role = I18n.pickProject(p.role);
    const results = I18n.pickProject(p.results || p.result);
    const features = I18n.pickProjectArray(p.features);
    const tech = p.tech || p.tech_stack || [];
    const gallery = (p.gallery || []).filter(Boolean);
    const embed = videoEmbed(p.video_url || '');

    root.innerHTML = `
      <section class="project-hero">
        <div class="container">
          <div class="breadcrumb">
            <a href="index.html">${esc(I18n.t('nav.home'))}</a><span class="sep">/</span>
            <a href="projects.html">${esc(I18n.t('nav.projects'))}</a><span class="sep">/</span>
            <span>${esc(title)}</span>
          </div>
          <span class="section-label">${esc(R1.catLabel(p.category))}</span>
          <h1>${esc(title)}</h1>
          <p class="lead">${esc(summary)}</p>
          <div class="project-hero-meta"><span class="chip">${esc(R1.catLabel(p.category))}</span></div>
          ${R1.projectActions(p, false)}
          <div class="project-actions"><a class="btn btn-ghost" href="projects.html">← ${esc(I18n.t('project.back'))}</a></div>
        </div>
      </section>
      <section class="section">
        <div class="container detail-layout">
          <div class="detail-main">
            <div class="detail-cover reveal visible"><div class="project-visual" style="border:0;background:transparent;padding:8px">${R1.device(p, title)}</div></div>
            ${full && full !== summary ? `<div class="detail-card reveal visible"><p>${esc(full)}</p></div>` : ''}
            ${problem ? `<div class="detail-card reveal visible"><h3>${esc(I18n.t('project.problem'))}</h3><p>${esc(problem)}</p></div>` : ''}
            ${solution ? `<div class="detail-card reveal visible"><h3>${esc(I18n.t('project.solution'))}</h3><p>${esc(solution)}</p></div>` : ''}
            ${features.length ? `<div class="detail-card reveal visible"><h3>${esc(I18n.t('project.features'))}</h3>
              <ul class="feature-list">${features.map(f => `<li><span class="check"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m5 12 4 4 10-10"/></svg></span><span>${esc(f)}</span></li>`).join('')}</ul></div>` : ''}
            <div class="detail-card reveal visible" id="video">
              <h3>${esc(I18n.t('project.video'))}</h3>
              <div class="video-shell">${embed || `<div class="video-placeholder">
                <span class="video-play"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
                <p>${esc(I18n.t('project.video_soon'))}</p></div>`}
              </div>
              ${p.video_url && !embed ? `<div class="project-actions">${R1.actionBtn(p.video_url, I18n.t('project.video'))}</div>` : ''}
            </div>
            ${gallery.length ? `<div class="detail-card reveal visible"><h3>${esc(I18n.t('project.gallery'))}</h3>
              <div class="gallery-grid">${gallery.map((g,i)=>`<img src="${esc(g)}" alt="${esc(title)} ${i+1}" loading="lazy">`).join('')}</div></div>` : ''}
          </div>
          <aside class="detail-aside">
            <div class="detail-card reveal visible">
              <h3>${esc(I18n.t('project.links'))}</h3>
              <div class="detail-kv">
                <div class="kv"><span class="k">${esc(I18n.t('projects.title'))}</span><span class="v">${esc(title)}</span></div>
                <div class="kv"><span class="k">${esc(R1.catLabel(p.category))}</span><span class="v">${esc(R1.catLabel(p.category))}</span></div>
                ${role ? `<div class="kv"><span class="k">${esc(I18n.t('project.role'))}</span><span class="v">${esc(role)}</span></div>` : ''}
                ${results ? `<div class="kv"><span class="k">${esc(I18n.t('project.results'))}</span><span class="v">${esc(results)}</span></div>` : ''}
              </div>
              ${R1.projectActions(p, false)}
            </div>
            <div class="detail-card reveal visible">
              <h3>${esc(I18n.t('project.tech'))}</h3>
              <div class="project-tech">${tech.map(t => R1.techTag(t)).join('') || '<span class="muted">-</span>'}</div>
            </div>
            <div class="detail-card reveal visible">
              <h3>${esc(I18n.t('home.cta_title'))}</h3>
              <p style="margin-bottom:16px">${esc(I18n.t('home.cta_desc'))}</p>
              <a class="btn btn-primary" data-wa-link href="${esc((window.SITE_SETTINGS && window.SITE_SETTINGS.whatsapp) || '#')}" target="_blank" rel="noopener">${esc(I18n.t('hero.start_chat'))}</a>
            </div>
          </aside>
        </div>
      </section>`;
    document.title = `${title} | Redouane Benichou`;
    if (window.R1) R1.refresh();
    if (location.hash === '#video') {
      const v = document.getElementById('video');
      if (v) setTimeout(() => v.scrollIntoView({ behavior:'smooth', block:'center' }), 120);
    }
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
    // Public safety net (RLS is the first layer): a project that is not
    // published AND completed never renders, even if someone has the link.
    if (project && (project.published === false || project.is_completed === false)) {
      project = null;
    }
    if (!project && slug && !DB.isConfigured()) {
      project = (window.DEFAULT_DATA.projects || []).find(p => p.slug === slug || String(p.id) === String(slug)) || null;
      if (project && DB.normalizeProject) project = DB.normalizeProject(project);
    }
    render(project);
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
