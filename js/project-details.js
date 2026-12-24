/* Page: Project details — unified dynamic Case Study template.
 * Editorial layout inspired by loucif.me case studies; all content comes from
 * the project record and empty sections are never rendered.
 * Keeps the phone / laptop / both device frame from R1.device.
 */
(function () {
  const root = document.getElementById('projectDetail');
  if (!root) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const t = (k) => (window.I18n && I18n.t ? I18n.t(k) : k);
  const pick = (v) => (window.I18n && I18n.pickProject ? I18n.pickProject(v) : (typeof v === 'string' ? v : ''));
  const clean = (s) => String(s ?? '').trim();
  const unique = (arr) => Array.from(new Set((arr || []).map(clean).filter(Boolean)));
  const canonicalBase = 'https://red1studio-portfolio.vercel.app';
  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lightboxList = [];
  let lightboxIndex = 0;
  let lightboxBound = false;
  let spyObserver = null;
  let carouselState = { index: 0, imgs: [] };

  const FEATURE_ICONS = [
    '<path d="m5 12 4 4 10-10"/>',
    '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11"/>',
    '<path d="M13 2 4 14h7l-1 8 10-12h-7l1-8Z"/>',
    '<path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3Z"/>',
    '<path d="M4 7h16M4 17h16M9 4v6M15 14v6"/>',
    '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'
  ];
  const TECH_GROUPS = [
    { key: 'case.tech_frontend', words: ['html', 'html5', 'css', 'css3', 'javascript', 'js', 'typescript', 'react', 'nextjs', 'vue', 'nuxt', 'svelte', 'tailwind', 'vite', 'bootstrap', 'angular'] },
    { key: 'case.tech_backend', words: ['node', 'nodejs', 'express', 'nestjs', 'python', 'django', 'fastapi', 'php', 'laravel', 'go', 'rust', 'java', 'spring', 'supabase', 'firebase', 'api', 'graphql', 'websocket', 'rest'] },
    { key: 'case.tech_database', words: ['postgresql', 'postgres', 'mysql', 'mongodb', 'redis', 'sqlite', 'database', 'sql', 'prisma'] },
    { key: 'case.tech_design', words: ['figma', 'ui', 'ux', 'adobe', 'photoshop', 'xd', 'design'] },
    { key: 'case.tech_mobile', words: ['flutter', 'dart', 'react native', 'swift', 'kotlin', 'android', 'ios', 'mobile'] },
    { key: 'case.tech_deployment', words: ['docker', 'kubernetes', 'aws', 'gcp', 'azure', 'vercel', 'netlify', 'nginx', 'linux', 'deployment'] },
    { key: 'case.tech_tools', words: ['git', 'github', 'gitlab', 'postman', 'vscode', 'tools', 'automation', 'bot', 'e-commerce', 'pos', 'desktop'] }
  ];

  function videoEmbed(url) {
    if (!url) return '';
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
    if (yt) return `<iframe src="https://www.youtube-nocookie.com/embed/${esc(yt[1])}" title="Project video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    const vm = url.match(/vimeo\.com\/(\d+)/);
    if (vm) return `<iframe src="https://player.vimeo.com/video/${esc(vm[1])}" title="Project video" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    if (/\.(mp4|webm|ogg)(\?|#|$)/i.test(url)) return `<video controls preload="metadata" src="${esc(url)}"></video>`;
    return '';
  }

  function linesOf(v) {
    if (Array.isArray(v)) return v.map(clean).filter(Boolean);
    if (typeof v === 'string') return v.split('\n').map(clean).filter(Boolean);
    if (v && typeof v === 'object') {
      const lang = (window.I18n && I18n.lang) || 'ar';
      return linesOf(v[lang] || v.ar || v.en || v.fr || []);
    }
    return [];
  }
  function paragraphs(text) { return clean(text).split(/\n+/).map(clean).filter(Boolean); }
  function parasHtml(text) { return paragraphs(text).map(p => `<p>${esc(p)}</p>`).join(''); }
  function imageUrls(p) {
    return unique([
      ...(Array.isArray(p.cover_images) ? p.cover_images : []),
      p.image, p.image_url, p.cover_image,
      ...(Array.isArray(p.solution_images) ? p.solution_images : []),
      ...(Array.isArray(p.gallery) ? p.gallery : [])
    ]).filter(u => /^https?:\/\/|^assets\//i.test(u));
  }
  function shot(img, title, idx) {
    return `<button type="button" class="cs-shot" data-cs-img="${Math.max(0, lightboxList.indexOf(img))}" aria-label="${esc(title)} — ${idx + 1}">
      <img src="${esc(img)}" alt="${esc(title)} — ${idx + 1}" loading="lazy" decoding="async">
    </button>`;
  }

  function metaItems(p) {
    const items = [];
    if (p.category) items.push({ k: t('case.category'), v: R1.catLabel(p.category) });
    const platMap = { web: 'case.platform_web', mobile: 'case.platform_mobile', desktop: 'case.platform_desktop', saas: 'case.platform_saas' };
    let plat = p.case_platform;
    if (!plat) {
      if (p.type === 'mobile' || p.category === 'mobile') plat = 'mobile';
      else if (p.category === 'software') plat = 'desktop';
      else if (p.category) plat = 'web';
    }
    if (plat && platMap[plat]) items.push({ k: t('case.platform'), v: t(platMap[plat]) });
    const statusMap = { live: 'case.status_live', in_development: 'case.status_in_development', prototype: 'case.status_prototype' };
    let status = p.case_status;
    if (!status) {
      if (p.project_type === 'prototype') status = 'prototype';
      else if (p.live_url) status = 'live';
    }
    if (status && statusMap[status]) items.push({ k: t('case.status'), v: t(statusMap[status]) });
    let year = p.case_year;
    if (!year) {
      const m = String(p.deadline || p.start_date || '').match(/\b(20\d{2})\b/);
      if (m) year = Number(m[1]);
    }
    if (year) items.push({ k: t('case.year'), v: String(year) });
    return items;
  }

  function techGroups(tech) {
    const catalog = (window.DEFAULT_DATA && DEFAULT_DATA.technologies) || [];
    const catMap = {
      frontend: 'case.tech_frontend', backend: 'case.tech_backend', database: 'case.tech_database',
      design: 'case.tech_design', mobile: 'case.tech_mobile', deployment: 'case.tech_deployment', tools: 'case.tech_tools'
    };
    const groups = new Map();
    for (const name of unique(tech)) {
      const key = name.toLowerCase();
      let groupKey = 'case.tech_other';
      const cat = catalog.find(x => clean(x.name).toLowerCase() === key && x.category);
      if (cat && catMap[String(cat.category).toLowerCase()]) groupKey = catMap[String(cat.category).toLowerCase()];
      else {
        const found = TECH_GROUPS.find(g => g.words.some(w => key.includes(w)));
        if (found) groupKey = found.key;
      }
      if (!groups.has(groupKey)) groups.set(groupKey, []);
      groups.get(groupKey).push(name);
    }
    return Array.from(groups.entries()).map(([key, names]) => `
      <div class="cs-tech-group">
        <h4>${esc(t(key))}</h4>
        <div class="cs-tech-items">${names.map(n => `<span class="cs-tech-item">${R1.techLogo(n)}<span>${esc(n)}</span></span>`).join('')}</div>
      </div>`).join('');
  }

  function featureGroups(rawFeatures) {
    const lines = linesOf(rawFeatures);
    if (!lines.length) return '';
    const out = [];
    let cur = { name: '', items: [] };
    let iconIdx = 0;
    for (const line of lines) {
      if (line.startsWith('##')) {
        if (cur.items.length || cur.name) out.push(cur);
        cur = { name: line.replace(/^#+\s*/, '').trim(), items: [] };
        continue;
      }
      const m = line.match(/^([^:：]{1,90})[:：]\s*(.+)$/);
      const name = m ? m[1].trim() : line;
      const desc = m ? m[2].trim() : '';
      const icon = FEATURE_ICONS[iconIdx++ % FEATURE_ICONS.length];
      cur.items.push(`<li class="cs-feature">
        <span class="cs-feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icon}</svg></span>
        <div><h4>${esc(name)}</h4>${desc ? `<p>${esc(desc)}</p>` : ''}</div>
      </li>`);
    }
    if (cur.items.length || cur.name) out.push(cur);
    return `<div class="cs-feature-groups">${out.map(g => `
      <div class="cs-feature-group">
        ${g.name ? `<h3 class="cs-group-name">${esc(g.name)}</h3>` : ''}
        ${g.items.length ? `<ul class="cs-feature-list">${g.items.join('')}</ul>` : ''}
      </div>`).join('')}</div>`;
  }

  function pointCards(points) {
    const arr = (points || []).map(clean).filter(Boolean);
    if (!arr.length) return '';
    return `<div class="cs-points">${arr.map((s, i) => `
      <div class="cs-point"><span class="cs-point-num">${String(i + 1).padStart(2, '0')}</span><span class="cs-point-text">${esc(s)}</span></div>`).join('')}</div>`;
  }

  function secHead(index, label, center) {
    return `<div class="cs-sec-head ${center ? 'center' : ''}">
      <div class="cs-pills"><span class="cs-pill cs-pill-accent">${String(index).padStart(2, '0')}. ${esc(t(label))}</span></div>
      <h2 class="cs-sec-title">${esc(t(label))}</h2>
    </div>`;
  }

  function seo(title, summary, heroImg) {
    document.title = title ? `${title} | Redouane Benichou` : 'Project | Redouane Benichou';
    const desc = clean(summary).slice(0, 160);
    const setMeta = (attr, key, val) => {
      if (!val) return;
      let el = document.querySelector(`meta[${attr}="${key}"]`);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.content = val;
    };
    setMeta('name', 'description', desc || 'Project case study — Red1 Studio.');
    setMeta('property', 'og:type', 'article');
    setMeta('property', 'og:title', title ? `${title} | Red1 Studio` : 'Red1 Studio');
    setMeta('property', 'og:description', desc);
    if (heroImg && /^https?:\/\/|^assets\//i.test(heroImg)) setMeta('property', 'og:image', heroImg);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = canonicalBase + '/project.html' + location.search;
  }

  function render(p) {
    if (!p) {
      root.classList.add('case-study');
      root.innerHTML = `<div class="cs-topbar"><div class="cs-topbar-inner"><div class="cs-topbar-group">
          <a href="projects.html">← ${esc(t('project.back'))}</a>
        </div></div></div>
        <div class="cs-wrap"><section class="cs-overview">
          <div class="cs-pills"><span class="cs-pill cs-pill-accent">Red1 Studio</span></div>
          <div class="cs-hero-title"><h1 class="cs-display">${esc(t('project.not_found'))}</h1>
          <p class="cs-lead">${esc(t('project.not_found_desc'))}</p></div>
          <div class="cs-actions"><a class="btn btn-primary" href="projects.html">${esc(t('project.back'))}</a></div>
        </section></div>`;
      seo(t('project.not_found'), t('project.not_found_desc'), '');
      return;
    }

    const title = clean(pick(p.title)) || 'Project';
    const summary = clean(pick(p.summary || p.short_description));
    const full = clean(pick(p.full_description));
    const problem = clean(pick(p.problem));
    const solution = clean(pick(p.solution));
    const role = clean(pick(p.role));
    const result = clean(pick(p.results || p.result));
    const future = clean(pick(p.future_plans));
    const features = linesOf(p.features);
    const challengePoints = linesOf(p.challenge_points);
    const tech = unique((Array.isArray(p.tech) ? p.tech : []).concat(Array.isArray(p.tech_stack) ? p.tech_stack : []));
    const covers = unique(Array.isArray(p.cover_images) ? p.cover_images : [p.image, p.image_url, p.cover_image].filter(Boolean));
    const gallery = unique(Array.isArray(p.gallery) ? p.gallery : []);
    const solImages = unique(Array.isArray(p.solution_images) ? p.solution_images : []);
    const carouselImgs = unique([...gallery, ...covers]);
    lightboxList = imageUrls(p);
    carouselState = { index: 0, imgs: carouselImgs };
    const embed = videoEmbed(p.video_url || '');
    const meta = metaItems(p);
    const isPhoneProject = p.type === 'mobile' || p.category === 'mobile';

    seo(title, summary, covers[0] || gallery[0] || '');

    // ---- Top bar (loucif-style breadcrumb) ----
    const topbar = `<div class="cs-topbar"><div class="cs-topbar-inner">
      <div class="cs-topbar-group">
        <a href="projects.html">← ${esc(t('project.back'))}</a>
        <span class="sep">|</span>
        <a href="projects.html">${esc(t('nav.projects'))}</a>
        <span class="sep">/</span>
        <span class="cs-crumb-current">${esc(title)}</span>
      </div>
      ${p.live_url ? `<div class="cs-topbar-group"><a href="${esc(p.live_url)}" target="_blank" rel="noopener">${esc(t('project.live'))} ↗</a></div>` : ''}
    </div></div>`;

    // ---- 01. Overview / Hero ----
    const pillValues = unique(meta.map(m => m.v));
    const heroPills = [
      `<span class="cs-pill cs-pill-accent">01. ${esc(t('case.overview'))}</span>`,
      pillValues.map((v, i) => `<span class="cs-pill ${i ? 'cs-pill-highlight' : ''}">${esc(v)}</span>`).join('')
    ].filter(Boolean).join('');
    const heroChips = [
      ...meta.map(m => `<div class="cs-chip"><span class="k">${esc(m.k)}</span><span class="v">${esc(m.v)}</span></div>`)
    ].join('');
    const heroActions = [
      p.live_url ? `<a class="btn btn-primary" href="${esc(p.live_url)}" target="_blank" rel="noopener">${esc(t('project.live'))} ↗</a>` : '',
      carouselImgs.length ? `<a class="btn btn-outline" href="#case-gallery">${esc(t('case.screenshots'))}</a>` : '',
      p.download_url ? `<a class="btn btn-outline" href="${esc(p.download_url)}" target="_blank" rel="noopener">${esc(t('project.download'))}</a>` : '',
      p.github_url ? `<a class="btn btn-outline" href="${esc(p.github_url)}" target="_blank" rel="noopener">GitHub</a>` : '',
      p.video_url ? (embed
        ? `<a class="btn btn-outline" href="#case-video">${esc(t('project.video'))}</a>`
        : `<a class="btn btn-outline" href="${esc(p.video_url)}" target="_blank" rel="noopener">${esc(t('project.video'))}</a>`) : ''
    ].filter(Boolean).join('');

    const overviewBody = [
      `<div class="cs-pills">${heroPills}</div>`,
      `<div class="cs-hero-title">
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          ${p.logo ? `<img src="${esc(p.logo)}" alt="" class="cs-hero-logo" loading="lazy" decoding="async">` : ''}
          <h1 class="cs-display">${esc(title)}</h1>
        </div>
        ${summary ? `<p class="cs-lead">${esc(summary)}</p>` : ''}
      </div>`,
      heroChips ? `<div class="cs-chips">${heroChips}</div>` : '',
      covers.length ? `<div class="cs-stage-card reveal visible">
        <div class="cs-stage-glow" aria-hidden="true"></div>
        <div class="cs-stage-body"><div class="project-visual">${R1.device(p, title)}</div></div>
        <div class="cs-stage-foot">
          <span>${esc(t('case.preview_label'))}</span>
          <span><b>${covers.length}</b> ${esc(t('case.screens_label'))}</span>
        </div>
      </div>` : '',
      heroActions ? `<div class="cs-actions">${heroActions}</div>` : ''
    ].filter(Boolean).join('');

    const blocks = [{ id: 'case-overview', label: 'case.overview', head: false, body: overviewBody }];

    // 02. Challenge
    const problemLines = paragraphs(problem);
    const mainProblem = problemLines[0] || '';
    const derivedPoints = problemLines.slice(1);
    blocks.push({
      id: 'case-challenge', label: 'case.challenge',
      body: [
        mainProblem ? `<div class="cs-text">${parasHtml(mainProblem)}</div>` : '',
        pointCards(challengePoints.length ? challengePoints : derivedPoints)
      ].filter(Boolean).join('')
    });

    // 03. Solution
    blocks.push({
      id: 'case-solution', label: 'case.solution',
      body: [
        solution ? `<div class="cs-text">${parasHtml(solution)}</div>` : '',
        solImages.length ? `<div class="cs-media-row">${solImages.map((img, i) => shot(img, title, i)).join('')}</div>` : ''
      ].filter(Boolean).join('')
    });

    // 04. Key features
    blocks.push({ id: 'case-features', label: 'case.features', body: featureGroups(features) });

    // 05. Final design — 3-up carousel like the reference
    const carouselBody = carouselImgs.length ? `
      <div class="cs-final">
        <div class="cs-final-head">
          <div class="cs-pills">
            <span class="cs-filter-pill active">${esc(t('case.all_images'))} <span class="count">${carouselImgs.length}</span></span>
          </div>
        </div>
        <div class="cs-carousel ${isPhoneProject ? 'phone' : 'wide'}" data-cs-carousel tabindex="0" aria-label="${esc(title)} — ${esc(t('case.design'))}">
          <div class="cs-carousel-viewport">
            ${carouselImgs.map((img, i) => `<button type="button" class="cs-slide" data-cs-slide="${i}" data-cs-img="${Math.max(0, lightboxList.indexOf(img))}" aria-label="${esc(title)} — ${i + 1}">
              <span class="cs-slide-frame"><img src="${esc(img)}" alt="${esc(title)} — ${i + 1}" loading="lazy" decoding="async"></span>
            </button>`).join('')}
          </div>
        </div>
        <div class="cs-carousel-ctrl">
          <button type="button" class="cs-carousel-arrow" data-cs-step="-1" aria-label="${esc(t('case.previous'))}">‹</button>
          <span class="cs-carousel-count"><b>1</b> / ${carouselImgs.length}</span>
          <button type="button" class="cs-carousel-arrow" data-cs-step="1" aria-label="${esc(t('case.next'))}">›</button>
        </div>
        <p class="muted" style="font-size:12px;margin:0">${esc(t('case.click_zoom'))}</p>
      </div>` : '';
    blocks.push({ id: 'case-gallery', label: 'case.design', center: true, body: carouselBody });

    // Video (only when a real video exists)
    blocks.push({
      id: 'case-video', label: 'project.video', center: true,
      body: embed
        ? `<div class="cs-video-shell" id="video">${embed}</div>`
        : (p.video_url ? `<div class="cs-actions" style="justify-content:center"><a class="btn btn-outline" href="${esc(p.video_url)}" target="_blank" rel="noopener">${esc(t('project.video'))} ↗</a></div>` : '')
    });

    // 06. Technologies & tools
    blocks.push({ id: 'case-tech', label: 'case.tech', body: tech.length ? `<div class="cs-tech-groups">${techGroups(tech)}</div>` : '' });

    // 07. My role
    const roleLines = paragraphs(role);
    blocks.push({
      id: 'case-role', label: 'case.role',
      body: roleLines.length > 1
        ? `<p class="cs-role-line">${esc(roleLines[0])}</p>${pointCards(roleLines.slice(1))}`
        : (role ? `<p class="cs-role-line">${esc(role)}</p>` : '')
    });

    // 08. Project outcome
    blocks.push({
      id: 'case-outcome', label: 'case.outcome',
      body: [
        result ? `<div class="cs-text">${parasHtml(result)}</div>` : '',
        future ? `<div class="cs-subblock"><h4>${esc(t('case.future'))}</h4><div class="cs-text">${parasHtml(future)}</div></div>` : ''
      ].filter(Boolean).join('')
    });

    const visible = blocks.filter(b => clean(b.body));
    const sectionsHtml = visible.map((b, i) => `
      <section class="cs-section ${b.center ? 'cs-final' : ''} reveal" id="${b.id}">
        ${b.head === false ? '' : secHead(i + 1, b.label, !!b.center)}
        ${b.body}
      </section>`).join('');

    const navHtml = visible.length >= 3
      ? `<div class="cs-nav-wrap"><div class="cs-section-nav" aria-label="Case study sections">
          ${visible.map((b, i) => `<a href="#${b.id}">${String(i + 1).padStart(2, '0')} · ${esc(t(b.label))}</a>`).join('')}
        </nav></div>`
      : '';

    // ---- J. Project navigation ----
    const pagerHtml = `<div class="cs-pager"><div class="cs-pager-grid">${prevNextHtml(p, title)}</div>
      <div class="cs-pager-foot"><a class="btn btn-outline" href="projects.html">${esc(t('case.all_projects'))}</a></div>
    </div>`;

    root.classList.add('case-study');
    root.innerHTML = topbar + `<div class="cs-wrap">` + navHtml + sectionsHtml + pagerHtml + `</div>` +
      `<div class="cs-lightbox" id="csLightbox" role="dialog" aria-modal="true" aria-hidden="true" aria-label="${esc(title)}">
        <button type="button" class="cs-lb-btn cs-lb-close" aria-label="Close">×</button>
        <button type="button" class="cs-lb-btn cs-lb-prev" aria-label="Previous">‹</button>
        <img src="" alt="">
        <button type="button" class="cs-lb-btn cs-lb-next" aria-label="Next">›</button>
        <span class="cs-lb-count"></span>
      </div>`;

    if (window.R1) R1.refresh();
    setupCarousel();
    setupSectionNav();
    bindLightboxOnce();
    if (location.hash === '#video' && document.getElementById('video')) {
      setTimeout(() => document.getElementById('video').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' }), 120);
    }
  }

  function setupCarousel() {
    const wrap = root.querySelector('[data-cs-carousel]');
    if (!wrap || !carouselImgs().length) return;
    carouselState.index = 0;
    paint();
    wrap.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    });
    const ctrl = root.querySelector('.cs-carousel-ctrl');
    if (ctrl) ctrl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cs-step]');
      if (btn) step(Number(btn.dataset.csStep));
    });
    wrap.addEventListener('click', (e) => {
      const slide = e.target.closest('[data-cs-slide]');
      if (!slide) return;
      const i = Number(slide.dataset.csSlide);
      if (i === carouselState.index) {
        const idx = lightboxList.indexOf(carouselImgs()[i]);
        if (idx >= 0 && window.csOpenLightbox) window.csOpenLightbox(idx);
      } else {
        carouselState.index = i;
        paint();
      }
    });
    function carouselImgs() { return carouselState.imgs; }
    function paint() {
      const imgs = carouselImgs();
      const n = imgs.length;
      wrap.querySelectorAll('[data-cs-slide]').forEach((el, i) => {
        el.classList.remove('pos-center', 'pos-prev', 'pos-next');
        const diff = (i - carouselState.index + n) % n;
        if (diff === 0) el.classList.add('pos-center');
        else if (diff === n - 1) el.classList.add('pos-prev');
        else if (diff === 1) el.classList.add('pos-next');
        el.setAttribute('aria-hidden', diff === 0 ? 'false' : 'true');
      });
      const count = root.querySelector('.cs-carousel-count');
      if (count) count.innerHTML = `<b>${carouselState.index + 1}</b> / ${n}`;
    }
    function step(d) {
      const n = carouselImgs().length;
      if (!n) return;
      carouselState.index = (carouselState.index + d + n) % n;
      paint();
    }
  }

  function prevNextHtml(p) {
    const list = window.__R1_PUBLIC_PROJECTS || [];
    const idx = list.findIndex(x => String(x.slug || x.id) === String(p.slug || p.id));
    if (idx < 0 || list.length < 2) return '';
    const prev = idx > 0 ? list[idx - 1] : null;
    const next = idx < list.length - 1 ? list[idx + 1] : null;
    const card = (item, kind) => {
      if (!item) return '';
      const name = clean(pick(item.title)) || 'Project';
      const img = (Array.isArray(item.cover_images) && item.cover_images[0]) || item.image || item.image_url || item.logo || '';
      const rtl = (document.documentElement.getAttribute('dir') || 'ltr') === 'rtl';
      const arrow = kind === 'prev' ? (rtl ? '→' : '←') : (rtl ? '←' : '→');
      return `<a class="cs-pager-card ${kind}" href="project.html?slug=${encodeURIComponent(item.slug || item.id)}">
        <span class="cs-pager-thumb">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : ''}</span>
        <span><span class="cs-pager-label">${arrow} ${esc(t(kind === 'prev' ? 'case.previous' : 'case.next'))}</span>
        <span class="cs-pager-name">${esc(name)}</span></span>
      </a>`;
    };
    return card(prev, 'prev') + card(next, 'next');
  }

  function setupSectionNav() {
    if (spyObserver) { spyObserver.disconnect(); spyObserver = null; }
    const nav = root.querySelector('.cs-section-nav');
    if (!nav) return;
    const links = Array.from(nav.querySelectorAll('a'));
    links.forEach(a => a.addEventListener('click', (e) => {
      const el = root.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', a.getAttribute('href'));
    }));
    const sections = links.map(a => root.querySelector(a.getAttribute('href'))).filter(Boolean);
    if (!sections.length) return;
    spyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id));
      });
    }, { rootMargin: '-28% 0px -60% 0px' });
    sections.forEach(s => spyObserver.observe(s));
  }

  function bindLightboxOnce() {
    if (lightboxBound) return;
    lightboxBound = true;
    const lb = () => document.getElementById('csLightbox');
    const paint = () => {
      const el = lb(); if (!el || !lightboxList.length) return;
      const src = lightboxList[lightboxIndex];
      el.querySelector('img').src = src;
      el.querySelector('img').alt = document.title;
      el.querySelector('.cs-lb-count').textContent = `${lightboxIndex + 1} / ${lightboxList.length}`;
    };
    const open = (idx) => {
      const el = lb(); if (!el || !lightboxList.length) return;
      lightboxIndex = Math.max(0, Math.min(lightboxList.length - 1, idx));
      paint(); el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      const closeBtn = el.querySelector('.cs-lb-close'); if (closeBtn) closeBtn.focus();
    };
    window.csOpenLightbox = open;
    const close = () => {
      const el = lb(); if (!el) return;
      el.classList.remove('open'); el.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };
    const step = (d) => {
      if (!lightboxList.length) return;
      lightboxIndex = (lightboxIndex + d + lightboxList.length) % lightboxList.length;
      paint();
    };
    document.addEventListener('click', (e) => {
      const el = lb();
      const shotEl = e.target.closest('[data-cs-img]');
      if (shotEl) {
        open(Number(shotEl.dataset.csImg));
        return;
      }
      const heroImg = e.target.closest('.cs-stage-body .device-viewport-img');
      if (heroImg) {
        const i = lightboxList.indexOf(heroImg.getAttribute('src'));
        open(i >= 0 ? i : 0);
        return;
      }
      if (!el || !el.classList.contains('open')) return;
      if (e.target.closest('.cs-lb-close') || e.target === el) close();
      else if (e.target.closest('.cs-lb-prev')) step(-1);
      else if (e.target.closest('.cs-lb-next')) step(1);
    });
    document.addEventListener('keydown', (e) => {
      const el = lb();
      if (!el || !el.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
    });
  }

  function isPublic(p) {
    return !!(p && p.published !== false && p.is_completed === true);
  }
  function sortProjects(list) {
    return (list || []).filter(isPublic).sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0) || String(a.title?.ar || a.slug || '').localeCompare(String(b.title?.ar || b.slug || '')));
  }

  async function load() {
    const params = new URLSearchParams(location.search);
    const slug = params.get('slug') || params.get('id');
    let project = null;
    let list = [];
    try {
      if (DB.isConfigured()) {
        const raw = await DB.getAll('projects');
        list = sortProjects(raw);
      } else {
        list = sortProjects(window.DEFAULT_DATA.projects || []);
      }
      window.__R1_PUBLIC_PROJECTS = list;
      if (slug) {
        project = list.find(x => String(x.slug || x.id) === String(slug)) || null;
        if (!project) {
          project = await DB.getBySlug('projects', slug);
          if (!project) project = await DB.getById('projects', slug);
        }
      }
    } catch (e) { console.warn('detail load error', e); }
    if (!isPublic(project)) project = null;
    if (!project && slug && !DB.isConfigured()) {
      project = (window.DEFAULT_DATA.projects || []).find(p => p.slug === slug || String(p.id) === String(slug)) || null;
      if (project && DB.normalizeProject) project = DB.normalizeProject(project);
    }
    if (project && !list.some(x => String(x.slug || x.id) === String(project.slug || project.id))) {
      list = sortProjects(list.concat(project));
      window.__R1_PUBLIC_PROJECTS = list;
    }
    render(project);
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
