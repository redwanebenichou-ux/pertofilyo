/* Page: Project details — reference-style presentation templates.
 * Mobile, web and software/other projects share Red's data/actions while
 * using the presentation sequence appropriate to each project type.
 * All content is driven by project data; empty sections/fields are never rendered.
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
  let carouselState = { index: 0, items: [], filter: '__all__' };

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
  function normUrl(u) { return clean(u); }
  function isImg(u) { return /^https?:\/\/|^assets\//i.test(u); }

  const FRAME_TYPES = ['auto', 'browser', 'laptop', 'phone', 'tablet', 'combined', 'custom'];
  const SIZE_MAP = { sm: 0.78, md: 1, lg: 1.18 };
  const POSITIONS = ['center', 'left', 'right', 'offset'];
  const FITS = ['contain', 'cover'];

  function settingsOf(p) {
    const s = (p.mockup_settings && typeof p.mockup_settings === 'object' && !Array.isArray(p.mockup_settings)) ? p.mockup_settings : {};
    return {
      ...s,
      type: FRAME_TYPES.includes(s.type) ? s.type : 'auto',
      frame: FRAME_TYPES.includes(s.frame) ? s.frame : 'auto',
      size: SIZE_MAP[s.size || s.device_size] ? (s.size || s.device_size) : 'md',
      position: POSITIONS.includes(s.position || s.device_position) ? (s.position || s.device_position) : 'center',
      fit: FITS.includes(s.fit) ? s.fit : (((FRAME_TYPES.includes(s.type)?s.type:'auto') === 'phone' || (FRAME_TYPES.includes(s.type)?s.type:'auto') === 'three-phones') ? 'cover' : 'contain'),
      background_type: ['default', 'color', 'gradient', 'image'].includes(s.background_type) ? s.background_type : 'default',
      background_value: clean(s.background_value || ''),
      bg_color: clean(s.bg_color || ''),
      gallery_layout: ['coverflow', 'grid', 'editorial', 'mosaic'].includes(s.gallery_layout) ? s.gallery_layout : 'coverflow',
      scenes: Array.isArray(s.scenes) ? s.scenes : [],
      scene_devices: Array.isArray(s.scene_devices) ? s.scene_devices : []
    };
  }

  function templateOf(p) {
    const platform = clean(p.case_platform).toLowerCase();
    const category = clean(p.category).toLowerCase();
    const type = clean(p.type).toLowerCase();
    const style = clean(p.mockup_style).toLowerCase();
    if (platform === 'mobile' || category === 'mobile' || type === 'mobile' || type === 'app' || style.includes('phone')) return 'mobile';
    if (platform === 'desktop' || platform === 'saas' || ['software', 'desktop', 'automation', 'saas'].includes(category)) return 'software';
    if (platform === 'web' || category === 'web' || type === 'web') return 'web';
    return 'software';
  }
  function heroImages(p, items) {
    const pool = [];
    const seen = new Set();
    const add = (entry) => {
      if (!entry?.url || seen.has(entry.url)) return;
      seen.add(entry.url); pool.push(entry);
    };
    (items || []).forEach(it => {
      if (Array.isArray(it.devices)) it.devices.forEach(d => add({ url: clean(d.image || d.url), frame: d.frame || d.device || '', fit: d.fit || it.fit, caption: it.caption }));
      if (Array.isArray(it.scene)) it.scene.forEach(d => add({ url: clean(d.image || d.url), frame: d.frame || d.device || '', fit: d.fit || it.fit, caption: it.caption }));
      add(it);
    });
    if (window.R1 && R1.projectImages) R1.projectImages(p).forEach(add);
    return pool;
  }
  function heroEntry(pool, kind, used) {
    const isPhone = (x) => ['phone', 'mobile', 'smartphone'].includes(clean(x.frame).toLowerCase());
    const isWide = (x) => ['browser', 'laptop', 'desktop', 'web', 'tablet', 'combined'].includes(clean(x.frame).toLowerCase());
    return pool.find(x => !used.has(x.url) && (kind === 'phone' ? isPhone(x) : isWide(x)))
      || pool.find(x => !used.has(x.url))
      || pool[0]
      || null;
  }
  function heroPanel(p, title, template, items) {
    const pool = heroImages(p, items);
    const used = new Set();
    const take = (kind) => {
      const entry = heroEntry(pool, kind, used);
      if (entry) used.add(entry.url);
      return entry;
    };
    if (!pool.length) {
      return `<div class="cs-hero-panel cs-hero-empty" aria-hidden="true"><span class="cs-hero-empty-mark">${esc(title.slice(0, 1).toUpperCase() || 'R')}</span><span>Red<span>1</span> Studio</span></div>`;
    }
    if (template === 'mobile') {
      const entries = [take('phone'), take('phone'), take('phone')];
      const classes = ['is-side is-start', 'is-center', 'is-side is-end'];
      return `<div class="cs-hero-panel cs-hero-mobile" role="img" aria-label="${esc(title)}">
        <div class="cs-hero-phones">${entries.map((entry, i) => `<div class="cs-hero-phone ${classes[i]}">${frameHtml('phone', entry?.url || pool[0].url, entry?.caption || title, entry?.fit || 'cover', title)}</div>`).join('')}</div>
      </div>`;
    }
    if (template === 'web') {
      const main = take('wide');
      const secondary = take('wide');
      return `<div class="cs-hero-panel cs-hero-web" role="img" aria-label="${esc(title)}">
        <div class="cs-hero-browser is-secondary">${frameHtml('browser', secondary?.url || main.url, secondary?.caption || title, secondary?.fit || 'cover', title)}</div>
        <div class="cs-hero-browser is-main">${frameHtml('browser', main.url, main.caption || title, main.fit || 'cover', title)}</div>
      </div>`;
    }
    const main = take('wide') || pool[0];
    return `<figure class="cs-hero-panel cs-hero-flat">
      <button type="button" class="cs-hero-flat-button" data-cs-img="${Math.max(0, lightboxList.indexOf(main.url))}" aria-label="${esc(main.caption || title)}">
        <img src="${esc(main.url)}" alt="${esc(main.caption || title)}" class="fit-${main.fit || 'cover'}" loading="eager" decoding="async">
      </button>
      ${main.caption ? `<figcaption>${esc(main.caption)}</figcaption>` : ''}
    </figure>`;
  }

  function itemOpts(raw, s) {
    const o = (raw && typeof raw === 'object') ? raw : {};
    const typeFrame = { browser: 'browser', laptop: 'laptop', phone: 'phone', tablet: 'tablet', combined: 'combined', custom: 'none' }[s.type] || '';
    const explicitFrame = o.frame || o.device || (s.frame !== 'auto' ? s.frame : '');
    const frame = explicitFrame === 'none' || explicitFrame === 'custom' ? 'none'
      : (['browser', 'laptop', 'phone', 'tablet', 'combined'].includes(explicitFrame) ? explicitFrame
        : (typeFrame || 'auto'));
    const bgVal = clean(o.background_value || o.background || '');
    const bgType = o.background_type || (bgVal ? (/^https?:\/\//i.test(bgVal) ? 'image' : 'gradient') : s.background_type);
    const devices = Array.isArray(o.devices) ? o.devices.filter(d => d && isImg(clean(d.image || d.url || ''))) : [];
    return {
      frame,
      fit: FITS.includes(o.fit) ? o.fit : s.fit,
      size: SIZE_MAP[o.size] ? o.size : s.size,
      position: POSITIONS.includes(o.position) ? o.position : s.position,
      background_type: bgType,
      background_value: bgVal || s.background_value,
      bg_color: clean(o.bg_color || s.bg_color),
      devices,
      scene: Array.isArray(o.scene) ? o.scene : (Array.isArray(s.scene_devices) ? s.scene_devices : [])
    };
  }

  function showcaseItems(p) {
    const s = settingsOf(p);
    const add = (raw, fallbackCat = '', fallbackCap = '') => {
      if (!raw) return;
      if (typeof raw === 'string') {
        const url = normUrl(raw);
        if (isImg(url)) items.push({ url, category: clean(fallbackCat), caption: clean(fallbackCap), ...itemOpts({}, s) });
        return;
      }
      const url = normUrl(raw.url || raw.image || raw.src || '');
      if (!isImg(url)) return;
      const cat = clean(pick(raw.category) || (typeof raw.category === 'string' ? raw.category : '') || fallbackCat || pick(raw.group));
      const caption = clean(pick(raw.caption) || pick(raw.title) || pick(raw.label) || fallbackCap);
      items.push({ url, category: cat, caption, ...itemOpts(raw, s) });
    };
    const items = [];

    // 1) Explicit multi-device scenes from mockup_settings.scenes
    s.scenes.forEach(sc => add(sc));

    // 2) Per-project showcase_screens (existing admin repeater)
    if (!items.length && Array.isArray(p.showcase_screens)) p.showcase_screens.forEach(it => add(it));

    // 3) Gallery manager items (main image first, then order)
    if (!items.length && Array.isArray(p.gallery_items) && p.gallery_items.length) {
      [...p.gallery_items]
        .sort((a, b) => (b && b.is_main ? 1 : 0) - (a && a.is_main ? 1 : 0) || Number(a?.order || 0) - Number(b?.order || 0))
        .forEach(it => add(it));
    }

    if (items.length) return items;

    // 4) Fallback to legacy arrays (no categories => single "All" filter)
    const legacy = unique([
      ...(Array.isArray(p.cover_images) ? p.cover_images : []),
      p.image, p.image_url, p.cover_image,
      ...(Array.isArray(p.gallery) ? p.gallery : [])
    ]).filter(isImg);
    const sceneDevices = s.scene_devices.length ? s.scene_devices.map(d => ({ image: clean(d.image || d.url || ''), device: d.device || d.frame || '', size: d.size, position: d.position })) : [];
    return legacy.map(url => ({ url, category: '', caption: '', ...itemOpts(sceneDevices.length ? { scene: sceneDevices } : {}, s) }));
  }

  function imageUrls(p) { return unique(showcaseItems(p).map(i => i.url)); }
  function shot(img, title, idx) {
    return `<button type="button" class="cs-shot" data-cs-img="${Math.max(0, lightboxList.indexOf(img))}" aria-label="${esc(title)} — ${idx + 1}">
      <img src="${esc(img)}" alt="${esc(title)} — ${idx + 1}" loading="lazy" decoding="async">
    </button>`;
  }

  function metaItems(p) {
    const items = [];
    const role = clean(pick(p.role));
    // context: prefer explicit context, then category label
    const context = clean(pick(p.context) || pick(p.project_context));
    const timeline = clean(pick(p.timeline) || p.case_year || (String(p.deadline || p.start_date || '').match(/\b(20\d{2})\b/) || [,''])[1]);
    const team = clean(pick(p.team));
    const platMap = { web: 'case.platform_web', mobile: 'case.platform_mobile', desktop: 'case.platform_desktop', saas: 'case.platform_saas' };
    let plat = p.case_platform;
    if (!plat) {
      if (p.type === 'mobile' || p.category === 'mobile') plat = 'mobile';
      else if (p.category === 'software') plat = 'desktop';
      else if (p.category === 'web') plat = 'web';
    }
    let status = p.case_status;
    if (!status) {
      if (p.project_type === 'prototype') status = 'prototype';
      else if (p.live_url) status = 'live';
    }
    const statusMap = { live: 'case.status_live', in_development: 'case.status_in_development', prototype: 'case.status_prototype' };

    if (role) items.push({ k: t('case.my_role'), v: role });
    if (context) items.push({ k: t('case.context'), v: context });
    if (timeline) items.push({ k: t('case.timeline'), v: String(timeline) });
    if (team) items.push({ k: t('case.team'), v: team });
    if (status && statusMap[status]) items.push({ k: t('case.status'), v: t(statusMap[status]) });
    if (plat && platMap[plat]) items.push({ k: t('case.platform'), v: t(platMap[plat]) });
    return items;
  }

  function techGroups(tech) {
    const catalog = (window.DEFAULT_DATA && DEFAULT_DATA.technologies) || [];
    const catMap = { frontend: 'case.tech_frontend', backend: 'case.tech_backend', database: 'case.tech_database', design: 'case.tech_design', mobile: 'case.tech_mobile', deployment: 'case.tech_deployment', tools: 'case.tech_tools' };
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

  function secHead(index, label, center, kicker, labelOverride) {
    const title = labelOverride || (label ? t(label) : '');
    const pillText = kicker ? t(kicker) : title;
    return `<div class="cs-sec-head ${center ? 'center' : ''}">
      <div class="cs-pills"><span class="cs-pill cs-pill-accent">${String(index).padStart(2, '0')}. ${esc(pillText)}</span></div>
      <h2 class="cs-sec-title">${esc(title)}</h2>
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
    if (heroImg && isImg(heroImg)) setMeta('property', 'og:image', heroImg);
    const canonical = document.querySelector('link[rel="canonical"]');
    const slugParam = new URLSearchParams(location.search).get('slug');
    const pathSlug = (location.pathname || '').match(/^\/projects\/([^/]+)\/?$/);
    let slugForCanonical = '';
    if (pathSlug) {
      try { slugForCanonical = decodeURIComponent(pathSlug[1]); } catch { slugForCanonical = pathSlug[1]; }
    }
    const canonicalPath = pathSlug ? `/projects/${encodeURIComponent(slugForCanonical)}` : (slugParam ? `/project.html?slug=${encodeURIComponent(slugParam)}` : '/project.html');
    if (canonical) canonical.href = canonicalBase + canonicalPath;
  }

  function render(p) {
    if (!p) {
      root.classList.add('case-study');
      root.innerHTML = `<div class="cs-topbar"><div class="cs-topbar-inner"><div class="cs-topbar-group">
          <a href="/projects.html">← ${esc(t('project.back'))}</a></div></div></div>
        <div class="cs-wrap"><section class="cs-section" id="case-overview">
          <div class="cs-pills"><span class="cs-pill cs-pill-accent">Red1 Studio</span></div>
          <div class="cs-hero-title"><h1 class="cs-display">${esc(t('project.not_found'))}</h1>
          <p class="cs-lead">${esc(t('project.not_found_desc'))}</p></div>
          <div class="cs-actions"><a class="btn btn-primary" href="/projects.html">${esc(t('project.back'))}</a></div>
        </section></div>`;
      seo(t('project.not_found'), t('project.not_found_desc'), '');
      return;
    }

    const title = clean(pick(p.title)) || 'Project';
    const subtitle = clean(pick(p.subtitle) || pick(p.tagline));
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
    const covers = unique(Array.isArray(p.cover_images) ? p.cover_images : [p.image, p.image_url, p.cover_image].filter(Boolean)).filter(isImg);
    const solImages = unique(Array.isArray(p.solution_images) ? p.solution_images : []).filter(isImg);
    const allItems = showcaseItems(p);
    const s = settingsOf(p);
    lightboxList = unique([...heroImages(p, allItems).map(i => i.url), ...solImages]).filter(isImg);
    carouselState = { index: 0, items: allItems, filter: '__all__' };
    const embed = videoEmbed(p.video_url || '');
    const meta = metaItems(p);
    const template = templateOf(p);
    const isPhoneProject = template === 'mobile';
    const defaultFrame = template === 'mobile' ? 'phone' : template === 'web' ? 'browser' : 'none';
    const platformLabel = (p.case_platform && ({web:t('case.platform_web'),mobile:t('case.platform_mobile'),desktop:t('case.platform_desktop'),saas:t('case.platform_saas')}[p.case_platform]))
      || (template === 'mobile' ? t('case.platform_mobile') : template === 'web' ? t('case.platform_web') : (p.category === 'automation' ? R1.catLabel(p.category) : t('case.platform_desktop')));

    seo(title, summary, allItems[0]?.url || covers[0] || '');

    const projectLinks = [
      { label: t('project.live'), url: p.live_url || p.preview_url },
      { label: 'GitHub', url: p.github_url },
      { label: t('project.download'), url: p.download_url },
      { label: 'Behance', url: p.behance_url },
      { label: 'Figma', url: p.figma_url },
      { label: t('case.link_app_store') || 'App Store', url: p.app_store_url },
      { label: t('case.link_play_store') || 'Play Store', url: p.play_store_url },
      ...(Array.isArray(p.custom_links) ? p.custom_links.filter(x => x && clean(x.url)).map(x => ({ label: clean(pick(x.label)) || clean(x.type) || 'Link', url: clean(x.url) })) : [])
    ].filter(x => clean(x.url) && /^https?:\/\//i.test(clean(x.url)));

    const topLinks = [
      ...projectLinks,
      ...(p.video_url ? [{ label: t('project.video'), url: embed ? '#video' : p.video_url, internal: !!embed }] : [])
    ].filter((link, i, arr) => arr.findIndex(x => clean(x.url) === clean(link.url)) === i);
    const topbar = `<div class="cs-topbar"><div class="cs-topbar-inner">
      <a class="cs-back-pill" href="/projects.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg><span>${esc(t('project.back'))}</span></a>
      ${topLinks.length ? `<div class="cs-topbar-group cs-top-links">${topLinks.map(l => `<a class="cs-external-pill" href="${esc(l.url)}"${l.internal ? '' : ' target="_blank" rel="noopener"'}><span>${esc(l.label)}</span><span aria-hidden="true">↗</span></a>`).join('')}</div>` : ''}
    </div></div>`;
    const heroPills = [
      p.category ? `<span class="cs-pill cs-pill-highlight">${esc(R1.catLabel(p.category))}</span>` : '',
      platformLabel ? `<span class="cs-pill">${esc(platformLabel)}</span>` : ''
    ].filter(Boolean).join('');
    const heroChips = meta.map(m => `<div class="cs-chip"><span class="k">${esc(m.k)}</span><span class="v">${esc(m.v)}</span></div>`).join('');
    const oneSentence = clean(subtitle || summary).split(/(?<=[.!؟?])\s+/)[0] || clean(subtitle || summary);
    const overviewText = clean(full && full !== summary ? full : (summary && summary !== oneSentence ? summary : ''));
    const overviewBody = [
      `<div class="cs-pills">${heroPills}</div>`,
      `<div class="cs-hero-title">
        <div class="cs-title-row">
          ${p.logo ? `<img src="${esc(p.logo)}" alt="" class="cs-hero-logo" loading="lazy" decoding="async">` : ''}
          <h1 class="cs-display">${esc(title)}</h1>
        </div>
        ${oneSentence ? `<p class="cs-lead">${esc(oneSentence)}</p>` : ''}
      </div>`,
      heroChips ? `<div class="cs-chips">${heroChips}</div>` : '',
      heroPanel(p, title, template, allItems)
    ].filter(Boolean).join('');

    const blocks = [{ id: 'case-overview', key: 'overview', label: 'case.project_overview', kicker: null, head: false, body: overviewBody }];
    if (overviewText) {
      blocks.push({
        id: 'case-overview-text', key: 'overview-text', label: 'case.overview', kicker: null,
        center: template !== 'software',
        body: template === 'software'
          ? `<div class="cs-overview-card"><div class="cs-text">${parasHtml(overviewText)}</div></div>`
          : `<div class="cs-overview-copy"><div class="cs-text">${parasHtml(overviewText)}</div></div>`
      });
    }

    const problemLines = paragraphs(problem);
    const mainProblem = problemLines[0] || '';
    const derivedPoints = problemLines.slice(1);
    const challengeInner = [mainProblem ? `<div class="cs-text">${parasHtml(mainProblem)}</div>` : '', pointCards(challengePoints.length ? challengePoints : derivedPoints)].filter(Boolean).join('');
    const solutionInner = [solution ? `<div class="cs-text">${parasHtml(solution)}</div>` : '', solImages.length ? `<div class="cs-media-row">${solImages.map((img, i) => shot(img, title, i)).join('')}</div>` : ''].filter(Boolean).join('');
    if (template === 'software') {
      const cards = [
        challengeInner ? `<article class="cs-narrative-card is-challenge"><span class="cs-card-eyebrow">${esc(t('case.the_problem'))}</span><h3>${esc(t('case.challenge'))}</h3>${challengeInner}</article>` : '',
        solutionInner ? `<article class="cs-narrative-card is-solution"><span class="cs-card-eyebrow">${esc(t('case.the_approach'))}</span><h3>${esc(t('case.solution'))}</h3>${solutionInner}</article>` : ''
      ].filter(Boolean).join('');
      blocks.push({ id: 'case-challenge-solution', key: 'challenge', label: 'case.challenge', kicker: null, head: false, body: cards ? `<div class="cs-narrative-pair">${cards}</div>` : '' });
    } else {
      blocks.push({ id: 'case-challenge', key: 'challenge', label: 'case.challenge', kicker: 'case.the_problem', body: challengeInner });
      blocks.push({ id: 'case-solution', key: 'solution', label: 'case.solution', kicker: 'case.the_approach', body: solutionInner });
    }

    blocks.push({ id: 'case-features', key: 'features', label: 'case.features', kicker: null, body: featureGroups(features) });

    const showcaseBody = allItems.length && (template !== 'software' || allItems.length > 1) ? buildShowcase(allItems, s, title, defaultFrame, template) : '';
    blocks.push({
      id: 'case-gallery', key: 'showcase',
      label: template === 'software' ? 'case.gallery' : 'case.final_design',
      kicker: null, center: true, body: showcaseBody
    });

    blocks.push({ id: 'case-video', key: 'video', label: 'project.video', kicker: null, center: true, body: embed ? `<div class="cs-video-shell" id="video">${embed}</div>` : (p.video_url ? `<div class="cs-actions" style="justify-content:center"><a class="btn btn-outline" href="${esc(p.video_url)}" target="_blank" rel="noopener">${esc(t('project.video'))} ↗</a></div>` : '') });

    blocks.push({ id: 'case-tech', key: 'tech', label: 'case.tech', kicker: null, body: tech.length ? (template === 'software' ? `<div class="cs-tech-pills">${tech.map(n => `<span class="cs-tech-item">${R1.techLogo(n)}<span>${esc(n)}</span></span>`).join('')}</div>` : `<div class="cs-tech-groups">${techGroups(tech)}</div>`) : '' });

    const roleLines = paragraphs(role);
    blocks.push({ id: 'case-role', key: 'role', label: 'case.role', kicker: 'case.my_role', body: roleLines.length > 1 ? `<p class="cs-role-line">${esc(roleLines[0])}</p>${pointCards(roleLines.slice(1))}` : (role ? `<p class="cs-role-line">${esc(role)}</p>` : '') });

    blocks.push({ id: 'case-outcome', key: 'outcome', label: 'case.outcome', kicker: 'case.results_label', body: [result ? `<div class="cs-text">${parasHtml(result)}</div>` : '', future ? `<div class="cs-subblock"><h4>${esc(t('case.future'))}</h4><div class="cs-text">${parasHtml(future)}</div></div>` : ''].filter(Boolean).join('') });

    blocks.push({ id: 'case-links', key: 'links', label: 'project.links', kicker: null, body: projectLinks.length
      ? `<div class="cs-links-grid">${projectLinks.map(l => `<a class="cs-link-card" href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span><span aria-hidden="true">↗</span></a>`).join('')}</div>`
      : '' });

    // Custom sections from Case Study Builder (3-language titles/body)
    (Array.isArray(p.sections_config) ? p.sections_config : []).forEach((cfg, idx) => {
      if (!cfg || typeof cfg !== 'object') return;
      const body = clean(pick(cfg.body));
      const titleCustom = clean(pick(cfg.title));
      blocks.push({
        id: 'case-custom-' + clean(cfg.id || idx),
        key: 'custom:' + clean(cfg.id || idx),
        label: 'custom',
        customLabel: titleCustom,
        kicker: null,
        body: body ? `<div class="cs-text">${parasHtml(body)}</div>` : ''
      });
    });

    // CTA (loucif-style collaboration block)
    const wa = (window.R1 && R1.CONTACT && R1.CONTACT.whatsapp) || 'https://wa.me/213558939414';
    blocks.push({ id: 'case-cta', key: 'cta', label: 'case.cta_title', kicker: null, head: false, body: `
      <div class="cs-cta"><div class="cs-cta-card">
        <div class="cs-cta-copy">
          <span class="cs-kicker">${esc(t('case.cta_kicker'))}</span>
          <h2 class="cs-cta-title">${esc(t('case.cta_title'))}</h2>
          <p class="cs-cta-desc">${esc(t('case.cta_desc'))}</p>
        </div>
        <div class="cs-cta-actions">
          <a class="btn btn-primary" href="${esc(wa)}" target="_blank" rel="noopener">${esc(t('case.cta_btn'))}</a>
          <a class="btn btn-outline" href="/projects.html">${esc(t('case.back_portfolio'))}</a>
        </div>
      </div></div>` });

    // Builder order/visibility wins when explicit. Otherwise use the
    // reference sequence for the detected template.
    const order = Array.isArray(p.sections_order) ? p.sections_order : [];
    const vis = (p.sections_visibility && typeof p.sections_visibility === 'object') ? p.sections_visibility : {};
    const keyOf = (b) => b.key || b.id.replace(/^case-/, '');
    const defaultOrder = template === 'software'
      ? ['overview', 'overview-text', 'challenge', 'solution', 'features', 'showcase', 'video', 'outcome', 'tech', 'role', 'links', 'cta']
      : ['overview', 'overview-text', 'showcase', 'challenge', 'solution', 'features', 'video', 'tech', 'role', 'outcome', 'links', 'cta'];
    const rank = (b) => {
      const key = keyOf(b);
      if (key === 'overview') return -100;
      if (key === 'overview-text') return -90;
      // The requested presentation sequence places Final Design directly
      // after the short overview for mobile/web. Builder visibility is
      // still respected, and Builder order governs the narrative below.
      if (template !== 'software' && key === 'showcase') return -80;
      const explicit = order.indexOf(key);
      if (explicit >= 0) return explicit;
      if (key.startsWith('custom:')) return 109.5;
      const fallback = defaultOrder.indexOf(key);
      return fallback >= 0 ? 100 + fallback : 500;
    };
    const customVisible = {};
    (Array.isArray(p.sections_config) ? p.sections_config : []).forEach(cfg => {
      if (cfg && cfg.id) customVisible['custom:' + cfg.id] = cfg.visible !== false;
    });
    const isVisible = (b) => {
      const key = keyOf(b);
      if (!clean(b.body) || customVisible[key] === false) return false;
      if (key === 'overview-text') return vis.overview !== false;
      if (b.id === 'case-challenge-solution') return vis.challenge !== false || vis.solution !== false;
      return vis[key] !== false;
    };
    // In the combined software pair, respect each half's visibility too.
    const combined = blocks.find(b => b.id === 'case-challenge-solution');
    if (combined) {
      if (vis.challenge === false) combined.body = combined.body.replace(/<article class="cs-narrative-card is-challenge">[\s\S]*?<\/article>/, '');
      if (vis.solution === false) combined.body = combined.body.replace(/<article class="cs-narrative-card is-solution">[\s\S]*?<\/article>/, '');
      if (!combined.body.includes('cs-narrative-card')) combined.body = '';
    }
    blocks.sort((a, b) => rank(a) - rank(b));
    const visible = blocks.filter(isVisible);
    const numbered = visible.filter(b => b.head !== false);
    const sectionsHtml = visible.map((b) => `
      <section class="cs-section ${b.center ? 'cs-final' : ''} reveal" id="${b.id}">
        ${b.head === false ? '' : secHead(Math.max(1, numbered.findIndex(x => x.id === b.id) + 1), b.customLabel || '', !!b.center, b.kicker, b.customLabel)}
        ${b.body}
      </section>`).join('');

    root.classList.add('case-study', 'cs-template-' + template);
    root.dataset.projectTemplate = template;
    root.innerHTML = topbar + `<div class="cs-wrap">` + sectionsHtml + `</div>` +
      `<div class="cs-lightbox" id="csLightbox" role="dialog" aria-modal="true" aria-hidden="true" aria-label="${esc(title)}">
        <button type="button" class="cs-lb-btn cs-lb-close" aria-label="Close">×</button>
        <button type="button" class="cs-lb-btn cs-lb-prev" aria-label="Previous">‹</button>
        <img src="" alt="">
        <button type="button" class="cs-lb-btn cs-lb-next" aria-label="Next">›</button>
        <span class="cs-lb-count"></span>
      </div>`;
    if (window.R1) R1.refresh();
    setupCarousel();
    bindLightboxOnce();
    if (location.hash === '#video' && document.getElementById('video')) {
      setTimeout(() => document.getElementById('video').scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' }), 120);
    }
  }

  function frameHtml(frame, url, alt, fit, label) {
    const img = url
      ? `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" decoding="async" class="cs-frame-img fit-${fit}">`
      : `<div class="cs-screen-empty">${esc(label)}</div>`;
    if (frame === 'browser') return `<div class="cs-browser">
        <div class="cs-browser-bar"><div class="cs-browser-dots"><span></span><span></span><span></span></div><div class="cs-browser-url">${esc(label)}</div></div>
        <div class="cs-browser-screen">${img}</div>
      </div>`;
    if (frame === 'laptop') return `<div class="cs-laptop">
        <div class="cs-laptop-lid"><span class="cs-laptop-cam"></span><div class="cs-laptop-screen">${img}</div></div>
        <div class="cs-laptop-base"><span></span></div>
      </div>`;
    if (frame === 'tablet') return `<div class="cs-tablet"><span class="cs-tablet-cam"></span><div class="cs-tablet-screen">${img}</div></div>`;
    if (frame === 'phone') return `<div class="cs-phone"><span class="cs-phone-island" aria-hidden="true"></span><div class="cs-phone-screen">${img}</div></div>`;
    return `<div class="cs-custom-frame">${img}</div>`;
  }

  function deviceComposition(it, title, i, defaultFrame, template) {
    const cap = clean(it.caption);
    const alt = cap || title;
    const frame = template === 'mobile' ? 'phone' : template === 'web' ? 'browser' : (it.frame === 'auto' ? defaultFrame : it.frame);
    const fit = it.fit || 'contain';
    const capt = clean(it.caption);
    const sceneDevices = (it.scene && it.scene.length ? it.scene : (it.devices && it.devices.length ? it.devices : []))
      .map(d => ({ ...itemOpts(d, settingsOf({})), url: clean(d.image || d.url || '') }));

    if (template !== 'mobile' && template !== 'web' && (frame === 'combined' || sceneDevices.length > 1)) {
      const pair = sceneDevices.length
        ? sceneDevices
        : [
            { url: it.url, frame: 'laptop', size: 'md', position: 'left', fit },
            { url: (it.scene && it.scene[0]?.url) || '', frame: 'phone', size: 'sm', position: 'right', fit }
          ];
      const laptop = pair.find(d => d.frame === 'laptop' || d.frame === 'browser' || d.frame === 'tablet') || pair[0];
      const phone = pair.find(d => d !== laptop && (d.frame === 'phone' || d.frame === 'tablet')) || pair.find(d => d !== laptop);
      return `<div class="cs-combined-scene">
        <div class="cs-combined-main cs-pos-${laptop.position || 'left'} cs-size-${laptop.size || 'md'}">${frameHtml(laptop.frame === 'auto' ? 'laptop' : laptop.frame, laptop.url || it.url, alt, laptop.fit || fit, alt)}</div>
        ${phone ? `<div class="cs-combined-alt cs-pos-${phone.position || 'right'} cs-size-${phone.size || 'sm'}">${frameHtml(phone.frame === 'auto' ? 'phone' : phone.frame, phone.url, alt, phone.fit || fit, alt)}</div>` : ''}
      </div>`;
    }
    return frameHtml(frame, it.url, alt, fit, alt);
  }

  function sceneStyle(it) {
    const bg = [];
    if (it.background_type === 'color' && it.bg_color) bg.push(`background:${esc(it.bg_color)}`);
    else if (it.background_type === 'image' && isImg(clean(it.background_value))) bg.push(`background-image:url("${esc(clean(it.background_value))}")`);
    else if (it.background_type === 'gradient' && clean(it.background_value)) bg.push(`background:${esc(clean(it.background_value))}`);
    else if (it.bg_color) bg.push(`background:${esc(it.bg_color)}`);
    return bg.length ? ` style="${bg.join(';')}"` : '';
  }

  function buildShowcase(items, s, title, defaultFrame, template) {
    const cats = [];
    const seen = new Set();
    items.forEach(it => {
      const c = clean(it.category);
      if (c && !seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); cats.push(c); }
    });
    const hasRealCategories = cats.length > 1 || (cats.length === 1 && items.some(it => !clean(it.category)));
    const pills = hasRealCategories ? `
      <div class="cs-filter-pills" id="csFilterPills" role="group" aria-label="${esc(t('case.final_design'))}">
        <button type="button" class="cs-filter-pill active" data-filter="__all__" aria-pressed="true">${esc(t('case.all_images'))} <span class="count">${items.length}</span></button>
        ${cats.map(c => {
          const n = items.filter(it => clean(it.category).toLowerCase() === c.toLowerCase()).length;
          return `<button type="button" class="cs-filter-pill" data-filter="${esc(c)}" aria-pressed="false">${esc(c)} <span class="count">${n}</span></button>`;
        }).join('')}
      </div>` : '';

    const layout = template === 'software'
      ? (['grid', 'editorial', 'mosaic'].includes(s.gallery_layout) ? s.gallery_layout : 'editorial')
      : 'coverflow';
    const slides = items.map((it, i) => {
      const lb = Math.max(0, lightboxList.indexOf(it.url));
      const cap = clean(it.caption);
      const stageStyle = sceneStyle(it);
      const frame = template === 'mobile' ? 'phone' : template === 'web' ? 'browser' : (it.frame === 'auto' ? defaultFrame : it.frame);
      const classes = ['cs-slide', 'cs-frame-' + frame, 'cs-size-' + it.size, 'cs-pos-' + it.position];
      return `<button type="button" class="${classes.join(' ')}" data-cs-slide="${i}" data-cs-img="${lb}" data-category="${esc(clean(it.category))}" data-caption="${esc(cap)}" aria-label="${esc(cap || title)} — ${i + 1}">
        <span class="cs-slide-stage"${stageStyle}>${deviceComposition(it, title, i, defaultFrame, template)}</span>
        ${template === 'software' && cap ? `<span class="cs-slide-caption">${esc(cap)}</span>` : ''}
      </button>`;
    }).join('');

    const label = template === 'software' ? t('case.gallery') : t('case.final_design');
    const carousel = `<div class="cs-carousel ${template === 'mobile' ? 'phone' : 'wide'} layout-coverflow" data-cs-carousel tabindex="0" aria-label="${esc(title)} — ${esc(label)}">
        <div class="cs-carousel-viewport">${slides}</div>
      </div>
      <p class="cs-carousel-caption" aria-live="polite">${esc(clean(items[0]?.caption))}</p>
      <div class="cs-carousel-ctrl">
        <button type="button" class="cs-carousel-arrow" data-cs-step="-1" aria-label="${esc(t('case.previous'))}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
        <span class="cs-carousel-count"><b>1</b> / ${items.length}</span>
        <button type="button" class="cs-carousel-arrow" data-cs-step="1" aria-label="${esc(t('case.next'))}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
      </div>`;

    return `<div class="cs-showcase cs-showcase-${template}">
      ${pills ? `<div class="cs-final-head">${pills}</div>` : ''}
      ${template === 'software'
        ? `<div class="cs-gallery-grid layout-${layout}" data-cs-carousel tabindex="0" aria-label="${esc(title)} — ${esc(label)}">${slides}</div>`
        : carousel}
      <p class="cs-click-zoom">${esc(t('case.click_zoom'))}</p>
    </div>`;
  }

  function setupCarousel() {
    const wrap = root.querySelector('[data-cs-carousel]');
    if (!wrap) return;
    const all = carouselState.items || [];
    if (!all.length) return;
    const getVisible = () => {
      const f = carouselState.filter;
      if (!f || f === '__all__') return all.map((_, i) => i);
      return all.map((it, i) => ({it,i})).filter(x => clean(x.it.category).toLowerCase() === clean(f).toLowerCase()).map(x => x.i);
    };
    const paint = () => {
      const vis = getVisible();
      const slides = Array.from(wrap.querySelectorAll('[data-cs-slide]'));
      const grid = !wrap.classList.contains('cs-carousel');
      slides.forEach(el => { el.classList.remove('pos-center','pos-prev','pos-next','pos-hide'); el.style.display='none'; el.setAttribute('aria-hidden','true'); el.tabIndex = -1; });
      if (!vis.length) {
        const count = root.querySelector('.cs-carousel-count'); if (count) count.innerHTML = `<b>0</b> / 0`;
        return;
      }
      if (carouselState.index >= vis.length) carouselState.index = 0;
      if (carouselState.index < 0) carouselState.index = vis.length - 1;
      const cur = carouselState.index;
      const n = vis.length;
      const prev = (cur - 1 + n) % n;
      const next = (cur + 1) % n;
      vis.forEach((itemIdx, pos) => {
        const el = slides[itemIdx];
        if (!el) return;
        el.style.display = '';
        if (grid) {
          el.setAttribute('aria-hidden', 'false');
          el.tabIndex = 0;
          return;
        }
        let cls = 'pos-hide';
        if (pos === cur) cls = 'pos-center';
        else if (pos === prev) cls = 'pos-prev';
        else if (pos === next) cls = 'pos-next';
        el.classList.add(cls);
        el.setAttribute('aria-hidden', cls === 'pos-hide' ? 'true' : 'false');
        el.tabIndex = cls === 'pos-hide' ? -1 : 0;
      });
      const count = root.querySelector('.cs-carousel-count');
      if (count) count.innerHTML = `<b>${cur + 1}</b> / ${n}`;
      const caption = root.querySelector('.cs-carousel-caption');
      if (caption) caption.textContent = clean(all[vis[cur]]?.caption);
      // show/hide arrows when only 1
      root.querySelectorAll('.cs-carousel-arrow').forEach(btn => { btn.style.visibility = n > 1 ? '' : 'hidden'; });
    };
    const step = (d) => {
      const vis = getVisible();
      if (!vis.length) return;
      carouselState.index = (carouselState.index + d + vis.length) % vis.length;
      paint();
    };

    // filter pills
    root.querySelectorAll('[data-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        carouselState.filter = btn.getAttribute('data-filter') || '__all__';
        carouselState.index = 0;
        root.querySelectorAll('[data-filter]').forEach(b => { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
        paint();
      });
    });

    // arrows
    const ctrl = root.querySelector('.cs-carousel-ctrl');
    if (ctrl) ctrl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cs-step]');
      if (btn) step(Number(btn.dataset.csStep));
    });

    // click: center opens lightbox, side navigates (grid opens directly)
    wrap.addEventListener('click', (e) => {
      const slide = e.target.closest('[data-cs-slide]');
      if (!slide) return;
      const imgIdx = Number(slide.dataset.csImg);
      if (imgIdx < 0) return;
      if (!wrap.classList.contains('cs-carousel')) {
        if (window.csOpenLightbox) window.csOpenLightbox(imgIdx);
        return;
      }
      const itemIdx = Number(slide.dataset.csSlide);
      const vis = getVisible();
      const pos = vis.indexOf(itemIdx);
      if (pos < 0) return;
      if (pos === carouselState.index) {
        if (window.csOpenLightbox) window.csOpenLightbox(imgIdx);
      } else {
        carouselState.index = pos;
        paint();
      }
    });

    // keyboard
    wrap.addEventListener('keydown', (e) => {
      const rtl = document.documentElement.dir === 'rtl';
      if (e.key === 'ArrowRight') { e.preventDefault(); step(rtl ? -1 : 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(rtl ? 1 : -1); }
      else if (e.key === 'Home') { e.preventDefault(); carouselState.index = 0; paint(); }
      else if (e.key === 'End') { e.preventDefault(); carouselState.index = Math.max(0, getVisible().length - 1); paint(); }
    });

    // touch swipe
    let touchX = null;
    wrap.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0] ? e.changedTouches[0].clientX : null; }, { passive: true });
    wrap.addEventListener('touchend', (e) => {
      if (touchX == null) return;
      const endX = e.changedTouches[0] ? e.changedTouches[0].clientX : touchX;
      const dx = endX - touchX;
      touchX = null;
      if (Math.abs(dx) < 35) return;
      const rtl = (document.documentElement.getAttribute('dir') || 'ltr') === 'rtl';
      const goNext = rtl ? dx > 0 : dx < 0;
      step(goNext ? 1 : -1);
    }, { passive: true });

    paint();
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
      if (shotEl) { open(Number(shotEl.dataset.csImg)); return; }
      const heroImg = e.target.closest('.cs-hero-flat img');
      if (heroImg) { const i = lightboxList.indexOf(heroImg.getAttribute('src')); open(i >= 0 ? i : 0); return; }
      if (!el || !el.classList.contains('open')) return;
      if (e.target.closest('.cs-lb-close') || e.target === el) close();
      else if (e.target.closest('.cs-lb-prev')) step(-1);
      else if (e.target.closest('.cs-lb-next')) step(1);
    });
    document.addEventListener('keydown', (e) => {
      const el = lb();
      if (!el || !el.classList.contains('open')) return;
      const rtl = document.documentElement.dir === 'rtl';
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(rtl ? -1 : 1);
      else if (e.key === 'ArrowLeft') step(rtl ? 1 : -1);
    });
  }

  function isPublic(p) { return !!(p && p.published !== false && p.is_completed === true); }
  function sortProjects(list) {
    return (list || []).filter(isPublic).sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0) || String(a.title?.ar || a.slug || '').localeCompare(String(b.title?.ar || b.slug || '')));
  }

  async function load() {
    const params = new URLSearchParams(location.search);
    const pathSlug = ((location.pathname || '').match(/^\/projects\/([^/]+)\/?$/) || [])[1];
    const slug = params.get('slug') || params.get('id') || (pathSlug ? decodeURIComponent(pathSlug) : '');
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
