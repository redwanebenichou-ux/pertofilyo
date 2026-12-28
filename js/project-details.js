/* Page: Project details — one unified presentation for every category.
 * Flat hero, then the gallery/showcase directly under the hero (hero
 * image deduped out), then Overview / Problem / Challenge / Solution /
 * Key Features / Outcome / Technologies cards; video, role, links and
 * Builder custom sections are preserved after Technologies, before the bottom
 * back pill and CTA. Empty sections/fields are never rendered, and
 * Builder visibility (sections_visibility / custom visible) always wins.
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

  const BACK_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>';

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
    if (Array.isArray(v)) return v.map(clean).filter(x => x && !(window.R1Empty && R1Empty.isBlank(x)));
    if (typeof v === 'string') return v.split('\n').map(clean).filter(Boolean);
    if (v && typeof v === 'object') {
      const lang = (window.I18n && I18n.lang) || 'ar';
      return linesOf(v[lang] || v.ar || v.en || v.fr || []);
    }
    return [];
  }
  function paragraphs(text) { return clean(text).split(/\n+/).map(clean).filter(Boolean); }
  function parasHtml(text) { return paragraphs(text).map(p => `<p>${esc(p)}</p>`).join(''); }
  const realUrl = (u, opts) => (window.R1Empty ? R1Empty.realUrl(u, opts) : clean(u));
  function normUrl(u) { return realUrl(u, { image: true }); }
  function isImg(u) { return !!realUrl(u, { image: true }) && /^(https?:\/\/|\/|assets\/|data:image\/)/i.test(clean(u)); }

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
  // Explicit Builder fit for a given image URL (per-item fit wins over the
  // global mockup fit); '' when the owner never chose one.
  function explicitFit(p, url) {
    const raw = (p.mockup_settings && typeof p.mockup_settings === 'object' && !Array.isArray(p.mockup_settings)) ? p.mockup_settings : {};
    const pools = [p.showcase_screens, p.gallery_items, raw.scenes, raw.scene_devices];
    for (const pool of pools) {
      if (!Array.isArray(pool)) continue;
      for (const it of pool) {
        if (!it || typeof it !== 'object') continue;
        const candidates = [it, ...(Array.isArray(it.devices) ? it.devices : []), ...(Array.isArray(it.scene) ? it.scene : [])];
        for (const c of candidates) {
          if (c && typeof c === 'object' && clean(c.url || c.image || c.src) === url && FITS.includes(c.fit)) return c.fit;
        }
      }
    }
    return FITS.includes(raw.fit) ? raw.fit : '';
  }
  // Flat hero image for every category: gallery main image first, then the
  // project cover, then the first showcase/legacy image. Fit defaults to
  // cover; an explicit Builder fit (contain/cover) is respected.
  function heroSelection(p, items) {
    const pool = heroImages(p, items);
    const mainItem = (Array.isArray(p.gallery_items) ? p.gallery_items : [])
      .find(x => x && x.is_main && isImg(clean(x.url || x.image)));
    const chosenHero = clean((p.mockup_settings || {}).detail_hero_image);
    const preferred = unique([
      chosenHero,
      mainItem ? clean(mainItem.url || mainItem.image) : '',
      ...(Array.isArray(p.cover_images) ? p.cover_images : []),
      p.image, p.image_url, p.cover_image
    ]).filter(isImg);
    let entry = null;
    if (preferred.length) entry = pool.find(x => x.url === preferred[0]) || { url: preferred[0], caption: '' };
    if (!entry) entry = pool[0] || null;
    if (!entry) return null;
    return { url: entry.url, caption: clean(entry.caption), fit: explicitFit(p, entry.url) || 'cover' };
  }
  function heroFigure(hero, title) {
    if (!hero) {
      return `<div class="cs-hero-panel cs-hero-flat cs-hero-empty" aria-hidden="true"><span class="cs-hero-empty-mark">${esc(title.slice(0, 1).toUpperCase() || 'R')}</span><span>Red<span>1</span> Studio</span></div>`;
    }
    return `<figure class="cs-hero-panel cs-hero-flat">
      <button type="button" class="cs-hero-flat-button" data-cs-img="${Math.max(0, lightboxList.indexOf(hero.url))}" aria-label="${esc(title)} — ${esc(t('case.click_zoom'))}">
        <img src="${esc(hero.url)}" alt="${esc(hero.caption || title)}" class="fit-${hero.fit}" loading="eager" fetchpriority="high" decoding="async">
      </button>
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

    // Gallery manager order is authoritative when present: the admin's
    // up/down/drag order is exactly the detail-gallery order. Showcase
    // metadata for the same URL is merged in, and showcase-only images
    // are appended after the ordered gallery instead of replacing it.
    const orderedGallery = (Array.isArray(p.gallery_items) ? [...p.gallery_items] : [])
      .filter(it => it && isImg(clean(it.url || it.image)))
      .sort((a, b) => Number(a?.order || 0) - Number(b?.order || 0));
    if (orderedGallery.length) {
      const metaByUrl = new Map();
      const collectMeta = (raw) => {
        if (!raw || typeof raw !== 'object') return;
        const url = normUrl(raw.url || raw.image || raw.src || '');
        if (url && !metaByUrl.has(url)) metaByUrl.set(url, raw);
      };
      s.scenes.forEach(collectMeta);
      (Array.isArray(p.showcase_screens) ? p.showcase_screens : []).forEach(collectMeta);
      orderedGallery.forEach(it => {
        const url = clean(it.url || it.image);
        add({ ...(metaByUrl.get(url) || {}), ...it, url });
      });
      s.scenes.forEach(sc => add(sc));
      (Array.isArray(p.showcase_screens) ? p.showcase_screens : []).forEach(it => add(it));
      // Dedupe by URL while preserving the admin gallery order.
      const firstSeen = [];
      const seenFirst = new Set();
      items.forEach(it => { if (!seenFirst.has(it.url)) { seenFirst.add(it.url); firstSeen.push(it); } });
      items.length = 0; items.push(...firstSeen);
    } else {
      // 1) Explicit multi-device scenes from mockup_settings.scenes
      s.scenes.forEach(sc => add(sc));
      // 2) Per-project showcase_screens (existing admin repeater)
      if (!items.length && Array.isArray(p.showcase_screens)) p.showcase_screens.forEach(it => add(it));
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
    // Only metadata the admin actually set: no platform/status is
    // invented from category, type or a (possibly placeholder) link.
    const plat = platMap[p.case_platform] ? p.case_platform : '';
    const status = ['live', 'in_development', 'prototype'].includes(p.case_status) ? p.case_status : '';
    const statusMap = { live: 'case.status_live', in_development: 'case.status_in_development', prototype: 'case.status_prototype' };

    if (role && !(window.R1Empty && R1Empty.isBlank(role))) items.push({ k: t('case.my_role'), v: role });
    if (context) items.push({ k: t('case.context'), v: context });
    if (timeline) items.push({ k: t('case.timeline'), v: String(timeline) });
    if (team) items.push({ k: t('case.team'), v: team });
    if (status && statusMap[status]) items.push({ k: t('case.status'), v: t(statusMap[status]) });
    if (plat && platMap[plat]) items.push({ k: t('case.platform'), v: t(platMap[plat]) });
    return items;
  }

  function featureGroups(rawFeatures) {
    const lines = linesOf(rawFeatures);
    if (!lines.length) return '';
    const out = [];
    let cur = { name: '', items: [] };
    for (const line of lines) {
      if (line.startsWith('##')) {
        if (cur.items.length || cur.name) out.push(cur);
        cur = { name: line.replace(/^#+\s*/, '').trim(), items: [] };
        continue;
      }
      const m = line.match(/^([^:：]{1,90})[:：]\s*(.+)$/);
      const name = m ? m[1].trim() : line;
      const desc = m ? m[2].trim() : '';
      cur.items.push(`<li class="cs-feature">
        <span class="cs-feature-check" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
        <div><h4>${esc(name)}</h4>${desc ? `<p>${esc(desc)}</p>` : ''}</div>
      </li>`);
    }
    if (cur.items.length || cur.name) out.push(cur);
    const groups = out.filter(g => g.items.length);
    if (!groups.length) return '';
    return `<div class="cs-feature-groups">${groups.map(g => `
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

  function secHead(index, eyebrow, heading) {
    return `<div class="cs-sec-head">
      <span class="cs-eyebrow"><span class="cs-eyebrow-num">${String(index).padStart(2, '0')}</span>${eyebrow ? `<span class="cs-eyebrow-sep" aria-hidden="true">·</span><span>${esc(eyebrow)}</span>` : ''}</span>
      ${heading ? `<h2 class="cs-sec-title">${esc(heading)}</h2>` : ''}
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
    setMeta('name', 'twitter:title', title ? `${title} | Red1 Studio` : 'Red1 Studio');
    setMeta('name', 'twitter:description', desc);
    if (heroImg && isImg(heroImg)) {
      const absoluteHero = /^https?:\/\//i.test(clean(heroImg)) ? clean(heroImg) : canonicalBase + '/' + clean(heroImg).replace(/^\/+/, '');
      setMeta('property', 'og:image', absoluteHero);
      setMeta('property', 'og:image:secure_url', absoluteHero);
      setMeta('name', 'twitter:image', absoluteHero);
    }
    const canonical = document.querySelector('link[rel="canonical"]');
    const slugParam = new URLSearchParams(location.search).get('slug');
    const pathSlug = (location.pathname || '').match(/^\/projects\/([^/]+)\/?$/);
    let slugForCanonical = '';
    if (pathSlug) {
      try { slugForCanonical = decodeURIComponent(pathSlug[1]); } catch { slugForCanonical = pathSlug[1]; }
    }
    const canonicalPath = pathSlug ? `/projects/${encodeURIComponent(slugForCanonical)}` : (slugParam ? `/project.html?slug=${encodeURIComponent(slugParam)}` : '/project.html');
    if (canonical) canonical.href = canonicalBase + canonicalPath;
    setMeta('property', 'og:url', canonicalBase + canonicalPath);
  }

  function render(p) {
    if (!p) {
      root.classList.add('case-study');
      root.innerHTML = `<div class="cs-topbar"><div class="cs-topbar-inner"><div class="cs-topbar-start">
          <a class="cs-back-pill" href="/projects.html">${BACK_ARROW}<span>${esc(t('project.back'))}</span></a></div></div></div>
        <div class="cs-wrap"><section class="cs-hero-head" id="case-overview">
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
    const tech = unique((Array.isArray(p.tech) ? p.tech : []).concat(Array.isArray(p.tech_stack) ? p.tech_stack : []))
      .filter(x => !(window.R1Empty && R1Empty.isBlank(x)));
    const solImages = unique(Array.isArray(p.solution_images) ? p.solution_images : []).filter(isImg);
    const seenUrls = new Set();
    const allItems = showcaseItems(p).filter(it => {
      if (!it.url || seenUrls.has(it.url)) return false;
      seenUrls.add(it.url);
      return true;
    });
    const s = settingsOf(p);
    const hero = heroSelection(p, allItems);
    // The gallery sits directly under the hero and never repeats it.
    const galleryItems = hero ? allItems.filter(it => it.url !== hero.url) : allItems;
    const solutionImages = hero ? solImages.filter(u => u !== hero.url) : solImages;
    lightboxList = unique([hero?.url, ...galleryItems.map(i => i.url), ...solutionImages]).filter(isImg);
    carouselState = { index: 0, items: galleryItems, filter: '__all__' };
    const videoUrl = realUrl(p.video_url, { externalOnly: true });
    const embed = videoEmbed(videoUrl);
    const meta = metaItems(p);
    // Category only decides gallery device framing + the platform pill.
    // The core presentation below is identical for every project type.
    const template = templateOf(p);
    const defaultFrame = template === 'mobile' ? 'phone' : template === 'web' ? 'browser' : 'none';
    const platformLabel = ({web:t('case.platform_web'),mobile:t('case.platform_mobile'),desktop:t('case.platform_desktop'),saas:t('case.platform_saas')}[p.case_platform]) || '';

    seo(title, summary, hero?.url || allItems[0]?.url || '');

    const projectLinks = [
      { label: t('project.live'), url: p.live_url || p.preview_url },
      { label: 'GitHub', url: p.github_url },
      { label: t('project.download'), url: p.download_url },
      { label: 'Behance', url: p.behance_url },
      { label: 'Figma', url: p.figma_url },
      { label: t('case.link_app_store') || 'App Store', url: p.app_store_url },
      { label: t('case.link_play_store') || 'Play Store', url: p.play_store_url },
      ...(Array.isArray(p.custom_links) ? p.custom_links.filter(x => x && realUrl(x.url, { externalOnly: true })).map(x => ({ label: clean(pick(x.label)) || clean(x.type) || 'Link', url: realUrl(x.url, { externalOnly: true }) })) : [])
    ].map(x => ({ ...x, url: realUrl(x.url, { externalOnly: true }) })).filter(x => x.url);

    const topLinks = [
      ...projectLinks,
      ...(videoUrl ? [{ label: t('project.video'), url: embed ? '#video' : videoUrl, internal: !!embed }] : [])
    ].filter((link, i, arr) => arr.findIndex(x => clean(x.url) === clean(link.url)) === i);
    const crumbCurrent = R1.catLabel(p.category) || title;
    const topbar = `<div class="cs-topbar"><div class="cs-topbar-inner">
      <div class="cs-topbar-start">
        <a class="cs-back-pill" href="/projects.html">${BACK_ARROW}<span>${esc(t('project.back'))}</span></a>
        <nav class="cs-breadcrumb" aria-label="${esc(t('case.breadcrumb'))}">
          <a href="/projects.html">${esc(t('nav.projects'))}</a>
          <span class="cs-crumb-sep" aria-hidden="true">/</span>
          <span class="cs-crumb-current" aria-current="page">${esc(crumbCurrent)}</span>
        </nav>
      </div>
      ${topLinks.length ? `<div class="cs-topbar-group cs-top-links">${topLinks.map(l => `<a class="cs-external-pill" href="${esc(l.url)}"${l.internal ? '' : ' target="_blank" rel="noopener"'}><span>${esc(l.label)}</span><span class="cs-ext-arrow" aria-hidden="true">↗</span></a>`).join('')}</div>` : ''}
    </div></div>`;

    const heroPills = [
      R1.catLabel(p.category) ? `<span class="cs-pill cs-pill-highlight">${esc(R1.catLabel(p.category))}</span>` : '',
      R1.typeLabel && R1.typeLabel(p.project_type) ? `<span class="cs-pill cs-pill-type type-${esc(String(p.project_type).trim().toLowerCase())}"><span class="project-type-dot" aria-hidden="true"></span>${esc(R1.typeLabel(p.project_type))}</span>` : '',
      platformLabel ? `<span class="cs-pill">${esc(platformLabel)}</span>` : ''
    ].filter(Boolean).join('');
    const heroChips = meta.map(m => `<div class="cs-chip"><span class="k">${esc(m.k)}</span><span class="v">${esc(m.v)}</span></div>`).join('');
    const subtitleText = clean(subtitle);
    const splitSentences = (text) => clean(text).split(/(?<=[.!؟?])\s+/).map(clean).filter(Boolean);
    const oneSentence = splitSentences(subtitleText || summary)[0] || clean(subtitleText || summary);
    // Overview card text: never repeat the hero subtitle sentence.
    let overviewText = '';
    if (full && full !== summary && full !== subtitleText) overviewText = full;
    else if (subtitleText && summary && summary !== subtitleText) overviewText = summary;
    else if (!subtitleText && summary) overviewText = splitSentences(summary).slice(1).join(' ');
    if (!overviewText && subtitleText) overviewText = splitSentences(subtitleText).slice(1).join(' ');

    const heroHeadHtml = `<section class="cs-hero-head reveal" id="case-overview">
      ${heroPills ? `<div class="cs-pills">${heroPills}</div>` : ''}
      <div class="cs-hero-title">
        <div class="cs-title-row">
          ${R1.projectLogoTile ? R1.projectLogoTile(p, title).replace('project-logo-tile', 'project-logo-tile cs-hero-logo-tile') : ''}
          <h1 class="cs-display">${esc(title)}</h1>
        </div>
        ${oneSentence ? `<p class="cs-lead">${esc(oneSentence)}</p>` : ''}
      </div>
      ${heroChips ? `<div class="cs-chips">${heroChips}</div>` : ''}
      ${heroFigure(hero, title)}
    </section>`;

    // Unified core sequence for every category, then the preserved
    // gallery / video / role / links / custom sections after Technologies.
    const blocks = [];
    const addBlock = (b) => { if (clean(b.body)) blocks.push(b); };

    addBlock({
      id: 'case-overview-text', key: 'overview', zone: 'core', card: true,
      eyebrow: 'case.overview', heading: 'case.overview_heading',
      body: overviewText ? `<div class="cs-text">${parasHtml(overviewText)}</div>` : ''
    });

    const problemParas = paragraphs(problem);
    const hasChallengePoints = challengePoints.length > 0;
    const problemText = hasChallengePoints ? problem : (problemParas[0] || '');
    const challengePts = hasChallengePoints ? challengePoints : problemParas.slice(1);
    addBlock({
      id: 'case-problem', key: 'problem', zone: 'core', card: true,
      eyebrow: 'project.problem', heading: 'case.problem_heading',
      body: problemText ? `<div class="cs-text">${parasHtml(problemText)}</div>` : ''
    });
    addBlock({
      id: 'case-challenge', key: 'challenge', zone: 'core', card: true,
      eyebrow: 'case.challenge', heading: 'case.challenge_heading',
      body: pointCards(challengePts)
    });

    const solutionInner = [solution ? `<div class="cs-text">${parasHtml(solution)}</div>` : '', solutionImages.length ? `<div class="cs-media-row">${solutionImages.map((img, i) => shot(img, title, i)).join('')}</div>` : ''].filter(Boolean).join('');
    addBlock({
      id: 'case-solution', key: 'solution', zone: 'core', card: true,
      eyebrow: 'case.the_approach', heading: 'case.solution', body: solutionInner
    });

    addBlock({
      id: 'case-features', key: 'features', zone: 'core', card: true,
      eyebrow: 'project.features', heading: 'case.features', body: featureGroups(features)
    });

    addBlock({
      id: 'case-outcome', key: 'outcome', zone: 'core', card: true,
      eyebrow: 'case.results_label', heading: 'case.outcome',
      body: [result ? `<div class="cs-text">${parasHtml(result)}</div>` : '', future ? `<div class="cs-subblock"><h4>${esc(t('case.future'))}</h4><div class="cs-text">${parasHtml(future)}</div></div>` : ''].filter(Boolean).join('')
    });

    addBlock({
      id: 'case-tech', key: 'tech', zone: 'core', card: true,
      eyebrow: 'case.tech', heading: 'project.tech',
      body: tech.length ? `<div class="cs-tech-pills">${tech.map(n => `<span class="cs-tech-item">${R1.techLogo(n)}<span>${esc(n)}</span></span>`).join('')}</div>` : ''
    });

    // Directly under the hero, hero image deduped out; when nothing is
    // left there is no gallery heading/box at all.
    const showcaseBody = galleryItems.length
      ? buildShowcase(galleryItems, s, title, defaultFrame, template) : '';
    addBlock({
      id: 'case-gallery', key: 'showcase', zone: 'gallery', card: false,
      eyebrow: 'project.gallery', heading: 'case.gallery', body: showcaseBody
    });

    addBlock({
      id: 'case-video', key: 'video', zone: 'extra', card: false,
      eyebrow: 'case.video_eyebrow', heading: 'project.video',
      body: embed ? `<div class="cs-video-shell" id="video">${embed}</div>` : (videoUrl ? `<div class="cs-actions"><a class="btn btn-outline" href="${esc(videoUrl)}" target="_blank" rel="noopener">${esc(t('project.video'))} <span class="cs-ext-arrow" aria-hidden="true">↗</span></a></div>` : '')
    });

    const roleLines = paragraphs(role);
    addBlock({
      id: 'case-role', key: 'role', zone: 'extra', card: true,
      eyebrow: 'case.my_role', heading: 'case.role',
      body: roleLines.length > 1 ? `<p class="cs-role-line">${esc(roleLines[0])}</p>${pointCards(roleLines.slice(1))}` : (role ? `<p class="cs-role-line">${esc(role)}</p>` : '')
    });

    addBlock({
      id: 'case-links', key: 'links', zone: 'extra', card: false,
      eyebrow: 'project.links', heading: 'case.links_heading',
      body: projectLinks.length
        ? `<div class="cs-links-grid">${projectLinks.map(l => `<a class="cs-link-card" href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span><span class="cs-ext-arrow" aria-hidden="true">↗</span></a>`).join('')}</div>`
        : ''
    });

    // Custom sections from Case Study Builder (3-language titles/body)
    (Array.isArray(p.sections_config) ? p.sections_config : []).forEach((cfg, idx) => {
      if (!cfg || typeof cfg !== 'object') return;
      const body = clean(pick(cfg.body));
      addBlock({
        id: 'case-custom-' + clean(cfg.id || idx),
        key: 'custom:' + clean(cfg.id || idx),
        zone: 'extra', card: true, customIndex: idx,
        eyebrowText: '', headingText: clean(pick(cfg.title)),
        body: body ? `<div class="cs-text">${parasHtml(body)}</div>` : ''
      });
    });

    // Builder visibility always wins. The gallery is fixed directly under
    // the hero and the core sequence is fixed for every category; Builder
    // order still governs the preserved sections after Technologies
    // (video / role / links / custom).
    const order = Array.isArray(p.sections_order) ? p.sections_order : [];
    const vis = (p.sections_visibility && typeof p.sections_visibility === 'object') ? p.sections_visibility : {};
    const customVisible = {};
    (Array.isArray(p.sections_config) ? p.sections_config : []).forEach(cfg => {
      if (cfg && cfg.id) customVisible['custom:' + cfg.id] = cfg.visible !== false;
    });
    const isVisible = (b) => {
      if (customVisible[b.key] === false) return false;
      // The Builder has no separate Problem toggle; its Challenge toggle
      // covers the problem/challenge narrative pair.
      if (b.key === 'problem') return vis.challenge !== false && vis.problem !== false;
      return vis[b.key] !== false;
    };
    const extraDefault = ['showcase', 'video', 'role', 'links'];
    const extraRank = (b) => {
      const explicit = order.indexOf(b.key);
      if (explicit >= 0) return explicit;
      if (b.key.startsWith('custom:')) return 1000 + (b.customIndex || 0);
      const fallback = extraDefault.indexOf(b.key);
      return 500 + (fallback >= 0 ? fallback : 50);
    };
    const visible = [
      ...blocks.filter(b => b.zone === 'gallery' && isVisible(b)),
      ...blocks.filter(b => b.zone === 'core' && isVisible(b)),
      ...blocks.filter(b => b.zone === 'extra' && isVisible(b)).sort((a, b) => extraRank(a) - extraRank(b))
    ];
    const sectionsHtml = visible.map((b, i) => `
      <section class="cs-section ${b.card ? 'cs-card' : ''} reveal" id="${b.id}">
        ${secHead(i + 1, b.eyebrowText ?? (b.eyebrow ? t(b.eyebrow) : ''), b.headingText ?? (b.heading ? t(b.heading) : ''))}
        ${b.body}
      </section>`).join('');

    const bottomBack = `<div class="cs-bottom-back"><a class="cs-back-pill" href="/projects.html">${BACK_ARROW}<span>${esc(t('project.back'))}</span></a></div>`;

    // Spacious centered CTA (Builder visibility respected, always last)
    const settings = window.SITE_SETTINGS || {};
    const waRaw = String(settings.whatsapp || '').trim();
    const waDigits = waRaw.replace(/\D/g, '');
    const wa = realUrl(/^https?:\/\//i.test(waRaw) ? waRaw : (waDigits.length >= 9 ? `https://wa.me/${waDigits}` : ''), { externalOnly: true });
    const ctaEmail = window.R1Empty ? R1Empty.realEmail(settings.email) : '';
    const ctaHref = wa || (ctaEmail ? `mailto:${ctaEmail}` : '');
    const ctaHtml = vis.cta === false ? '' : `<section class="cs-cta-section reveal" id="case-cta"><div class="cs-cta-card">
        <span class="cs-kicker">${esc(t('case.cta_kicker'))}</span>
        <h2 class="cs-cta-title">${esc(t('case.cta_title'))}</h2>
        <p class="cs-cta-desc">${esc(t('case.cta_desc'))}</p>
        <div class="cs-cta-actions">
          ${ctaHref ? `<a class="btn btn-primary" href="${esc(ctaHref)}"${wa ? ' target="_blank" rel="noopener"' : ''}>${esc(t('case.cta_btn'))}</a>` : ''}
          <a class="btn btn-outline" href="/projects.html">${esc(t('case.back_portfolio'))}</a>
        </div>
      </div></section>`;

    root.className = root.className.replace(/\bcs-template-\w+/g, '').trim();
    root.classList.add('case-study', 'cs-template-' + template);
    root.dataset.projectTemplate = template;
    root.innerHTML = topbar + `<div class="cs-wrap">` + heroHeadHtml + sectionsHtml + bottomBack + ctaHtml + `</div>` +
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
      <div class="cs-filter-pills" id="csFilterPills" role="group" aria-label="${esc(t('case.gallery'))}">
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

    const label = t('case.gallery');
    const carousel = `<div class="cs-carousel ${template === 'mobile' ? 'phone' : 'wide'} layout-coverflow" data-cs-carousel tabindex="0" aria-label="${esc(title)} — ${esc(label)}">
        <div class="cs-carousel-viewport">${slides}</div>
      </div>
      <p class="cs-carousel-caption" aria-live="polite"${clean(items[0]?.caption) ? '' : ' hidden'}>${esc(clean(items[0]?.caption))}</p>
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
      if (caption) {
        caption.textContent = clean(all[vis[cur]]?.caption);
        caption.hidden = !caption.textContent;
      }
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
