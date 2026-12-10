/* ==========================================
   Page: Project details
   ========================================== */
import { RED1_MOCKUPS } from './mockups.js';

(async function () {
  const root = document.getElementById('projectDetail');
  if (!root) return;

  function esc(s){ return String(s ?? '').replace(/[&<>\"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[m])); }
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
  function narrativeOf(p){
    const problem = I18n.pick(p.problem) || '';
    const solution = I18n.pick(p.solution) || '';
    const both = (problem + ' ' + solution).trim();
    return both || I18n.pick(p.summary) || '';
  }
  function linkIcon(kind){
    const paths = {
      live: '<path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"/><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"/>',\n      github: '<path d=\"M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49v-1.72c-2.78.62-3.37-1.37-3.37-1.37-.46-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.73 0 0 .84-.27 2.75 1.05A9.36 9.36 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.32 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9v2.82c0 .27.18.59.69.49A10.02 10.02 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z\"/>',\n      linkedin: '<path d=\"M6.94 8.5A1.56 1.56 0 1 0 6.94 5.38a1.56 1.56 0 0 0 0 3.12ZM5.6 9.75h2.68v8.62H5.6V9.75Zm4.34 0h2.57v1.18h.04c.36-.68 1.24-1.4 2.56-1.4 2.74 0 3.25 1.8 3.25 4.14v4.7h-2.68v-4.17c0-1-.02-2.28-1.39-2.28-1.4 0-1.61 1.08-1.61 2.2v4.25H9.94V9.75Z\"/>'\n    };\n    return `<svg viewBox=\"0 0 24 24\" fill=\"currentColor\">${paths[kind] || paths.live}</svg>`;
  }

  function render(p) {
    if (!p) {
      root.innerHTML = `
        <section class=\"page-hero\"><div class=\"container\">
          <div class=\"breadcrumb\"><a href=\"index.html\">${esc(I18n.t('nav.home'))}</a><span class=\"sep\">/</span><a href=\"projects.html\">${esc(I18n.t('nav.projects'))}</a></div>
          <h1 class=\"section-title\">${esc(I18n.t('project.not_found'))}</h1>
          <p class=\"section-desc\">${esc(I18n.t('project.not_found_desc'))}</p>
          <div style=\"margin-top:24px\"><a class=\"btn btn-primary\" href=\"projects.html\">${esc(I18n.t('project.back'))}</a></div>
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

    const showcase = RED1_MOCKUPS.renderShowcase(p);

    root.innerHTML = `
      <section class=\"project-hero\">
        <div class=\"container\">
          <div class=\"breadcrumb\">
            <a href=\"index.html\">${esc(I18n.t('nav.home'))}</a><span class=\"sep\">/</span>
            <a href=\"projects.html\">${esc(I18n.t('nav.projects'))}</a><span class=\"sep\">/</span>
            <span>${esc(title)}</span>
          </div>
          <span class=\"section-label\">${esc(catLabel(p.category))}</span>
          <h1>${esc(title)}</h1>
          <p class=\"lead\">${esc(summary)}</p>
          <div class=\"project-hero-meta\">
            <span class=\"chip\">${esc(catLabel(p.category))}</span>
            ${businessLabel(p) ? `<span class=\"chip business\">${esc(businessLabel(p))}</span>` : ''}
            ${tech.slice(0,4).map(t=>`<span class=\"chip muted\">${esc(t)}</span>`).join('')}
          </div>
          <div class=\"project-hero-actions\">
            ${p.live_url ? `<a class=\"btn btn-primary\" href=\"${esc(p.live_url)}\" target=\"_blank\" rel=\"noopener\">${esc(I18n.t('project.live'))}</a>` : ''}
            ${p.github_url ? `<a class=\"btn btn-outline\" href=\"${esc(p.github_url)}\" target=\"_blank\" rel=\"noopener\">${esc(I18n.t('project.github'))}</a>` : ''}
            <a class=\"btn btn-ghost\" href=\"projects.html\">${esc(I18n.t('project.back'))}</a>
          </div>
        </div>
      </section>

      <section class=\"section\">
        <div class=\"container detail-layout\">
          <div class=\"detail-main\">
            <div class=\"detail-cover reveal visible showcase-stack\" style=\"padding:28px; display:flex; justify-content:center; align-items:center;\">
              ${showcase}
              <div class=\"showcase-glow\" aria-hidden=\"true\"></div>
              <div class=\"showcase-shadow\" aria-hidden=\"true\"></div>
            </div>

            ${problem ? `<div class=\"card detail-card reveal visible\"><h3>${esc(I18n.t('project.problem'))}</h3><p>${esc(problem)}</p></div>` : ''}
            ${solution ? `<div class=\"card detail-card reveal visible\"><h3>${esc(I18n.t('project.solution'))}</h3><p>${esc(solution)}</p></div>` : ''}

            ${features.length ? `
            <div class=\"card detail-card reveal visible\">
              <h3>${esc(I18n.t('project.features'))}</h3>
              <ul class=\"feature-list\">
                ${features.map(f=>`<li><span class=\"check\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\"><path d=\"m5 12 4 4 10-10\"/></svg></span><span>${esc(f)}</span></li>`).join('')}
              </ul>
            </div>` : ''}

            ${gallery.length ? `
            <div class=\"card detail-card reveal visible\">
              <h3>${esc(I18n.t('project.gallery'))}</h3>
              <div class=\"gallery-grid\">
                ${gallery.map((g,i)=>`<img src=\"${esc(g)}\" alt=\"${esc(title)} ${i+1}\" loading=\"lazy\">`).join('')}
              </div>
            </div>` : ''}
          </div>

          <aside class=\"detail-aside\">
            <div class=\"card detail-card reveal visible\">
              <h3>${esc(I18n.t('project.links'))}</h3>
              <div class=\"detail-kv\">
                <div class=\"kv\"><span class=\"k\">${esc(I18n.t('projects.title'))}</span><span class=\"v\">${esc(title)}</span></div>
                <div class=\"kv\"><span class=\"k\">Category</span><span class=\"v\">${esc(catLabel(p.category))}</span></div>
                ${businessLabel(p) ? `<div class=\"kv\"><span class=\"k\">${esc(I18n.t('project.business_type'))}</span><span class=\"v\">${esc(businessLabel(p))}</span></div>` : ''}
                ${role ? `<div class=\"kv\"><span class=\"k\">${esc(I18n.t('project.role'))}</span><span class=\"v\">${esc(role)}</span></div>` : ''}
                ${results ? `<div class=\"kv\"><span class=\"k\">${esc(I18n.t('project.results'))}</span><span class=\"v\">${esc(results)}</span></div>` : ''}
              </div>
            </div>

            <div class=\"card detail-card reveal visible\">
              <h3>${esc(I18n.t('project.tech'))}</h3>
              <div class=\"tech-tags\">
                ${tech.map(t=>`<span class=\"tech-tag\">${esc(t)}</span>`).join('') || '<span class=\"muted\">-</span>'}
              </div>
            </div>

            <div class=\"card detail-card reveal visible\" style=\"background: linear-gradient(135deg, rgba(var(--accent-rgb),0.12), transparent 60%);\">
              <h3>${esc(I18n.t('home.cta_title'))}</h3>
              <p style=\"margin-bottom:16px;\">${esc(I18n.t('home.cta_desc'))}</p>
              <a class=\"btn btn-primary\" data-wa-link href=\"${esc((window.SITE_SETTINGS&&window.SITE_SETTINGS.whatsapp)||'#')}\" target=\"_blank\" rel=\"noopener\">${esc(I18n.t('hero.start_chat'))}</a>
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
