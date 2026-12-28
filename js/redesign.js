/* Red1 Studio redesign helpers: devices, tech logos, actions, motion, quick nav */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
  let introOverlay = null;
  const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/';
  const LOGOS = {
    'html': DEVICON + 'html5/html5-original.svg',
    'html5': DEVICON + 'html5/html5-original.svg',
    'css': DEVICON + 'css3/css3-original.svg',
    'css3': DEVICON + 'css3/css3-original.svg',
    'javascript': DEVICON + 'javascript/javascript-original.svg',
    'js': DEVICON + 'javascript/javascript-original.svg',
    'react': DEVICON + 'react/react-original.svg',
    'node.js': DEVICON + 'nodejs/nodejs-original.svg',
    'nodejs': DEVICON + 'nodejs/nodejs-original.svg',
    'node': DEVICON + 'nodejs/nodejs-original.svg',
    'python': DEVICON + 'python/python-original.svg',
    'supabase': DEVICON + 'supabase/supabase-original.svg',
    'postgresql': DEVICON + 'postgresql/postgresql-original.svg',
    'postgres': DEVICON + 'postgresql/postgresql-original.svg',
    'flutter': DEVICON + 'flutter/flutter-original.svg',
    'git': DEVICON + 'git/git-original.svg',
    'github': DEVICON + 'github/github-original.svg',
    'figma': DEVICON + 'figma/figma-original.svg',
    'firebase': DEVICON + 'firebase/firebase-plain.svg',
    'mysql': DEVICON + 'mysql/mysql-original.svg',
    'mongodb': DEVICON + 'mongodb/mongodb-original.svg',
    'typescript': DEVICON + 'typescript/typescript-original.svg',
    'tailwind': DEVICON + 'tailwindcss/tailwindcss-original.svg',
    'tailwind css': DEVICON + 'tailwindcss/tailwindcss-original.svg'
  };
  function techLogo(name) {
    const key = String(name || '').trim().toLowerCase();
    const src = LOGOS[key];
    if (src) return `<img class="tech-logo" src="${src}" alt="" aria-hidden="true" loading="lazy" onerror="this.outerHTML='<span class=&quot;tech-logo-fallback&quot; aria-hidden=&quot;true&quot;>${esc(String(name||'?').slice(0,1).toUpperCase())}</span>'">`;
    if (key.includes('api')) return `<svg class="tech-logo" viewBox="0 0 24 24" fill="none" stroke="#D1001F" stroke-width="1.9" aria-hidden="true"><path d="M9 7V3M15 7V3M7 7h10v4a5 5 0 0 1-10 0V7Z"/><path d="M12 16v5"/></svg>`;
    if (key.includes('ui') || key.includes('ux')) return `<svg class="tech-logo" viewBox="0 0 24 24" fill="none" stroke="#D1001F" stroke-width="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M8 9v11"/></svg>`;
    if (key.includes('database') || key.includes('pos') || key.includes('desktop') || key.includes('bot') || key.includes('automation') || key.includes('e-commerce')) {
      return `<span class="tech-logo-fallback" aria-hidden="true">${esc(String(name || '?').slice(0,1).toUpperCase())}</span>`;
    }
    return `<span class="tech-logo-fallback" aria-hidden="true">${esc(String(name || '?').slice(0,1).toUpperCase())}</span>`;
  }
  function techTag(name) {
    const label = String(name ?? '').trim();
    if (!label || (window.R1Empty && R1Empty.isBlank(label))) return '';
    return `<span class="tech-tag">${techLogo(label)}<span>${esc(label)}</span></span>`;
  }
  const realUrl = (u, opts) => (window.R1Empty ? R1Empty.realUrl(u, opts) : String(u ?? '').trim());
  const cleanList = (list) => Array.from(new Set((Array.isArray(list) ? list : [])
    .map(v => String(v ?? '').trim()).filter(v => v && !(window.R1Empty && R1Empty.isBlank(v)))));
  function isMobile(p) {
    const t = String((p && (p.type || p.category)) || '').toLowerCase();
    return t === 'mobile' || t === 'app';
  }
  const cleanUrl = (u) => String(u ?? '').trim();
  const isImageUrl = (u) => /^(https?:\/\/|\/|\.\.?\/|assets\/|data:image\/)/i.test(cleanUrl(u));
  const pickText = (v) => {
    if (!v) return '';
    if (typeof v === 'string') return v.trim();
    return String((window.I18n && I18n.pickProject ? I18n.pickProject(v) : (v.ar || v.en || v.fr || '')) || '').trim();
  };
  function mockupSettings(p) {
    return (p && p.mockup_settings && typeof p.mockup_settings === 'object' && !Array.isArray(p.mockup_settings)) ? p.mockup_settings : {};
  }

  // ---- Projects-list display modes (homepage rows + projects page) ----
  // Exact choice lives in mockup_settings.list_display_mode; the legacy
  // cover_display_mode column (auto/phone/laptop/both) is only a fallback
  // for projects saved before the selector existed, and a legacy mirror
  // written alongside the exact mode for older readers.
  const LIST_DISPLAY_MODES = ['auto', 'laptop-phone', 'laptop', 'phone', 'three-phones', 'dual-laptop', 'flat', 'collage'];
  const LEGACY_COVER_TO_LIST = { auto: 'auto', phone: 'phone', laptop: 'laptop', both: 'laptop-phone' };
  const LIST_TO_LEGACY_COVER = {
    auto: 'auto', 'laptop-phone': 'both', laptop: 'laptop', phone: 'phone',
    'three-phones': 'phone', 'dual-laptop': 'both', flat: 'both', collage: 'both'
  };
  // Requested setting: exact mode if stored, else the legacy cover mode
  // mapped across, else 'auto'. Never returns a resolved auto target.
  function listDisplayModeSetting(p) {
    const exact = String(mockupSettings(p).list_display_mode || '').trim().toLowerCase();
    if (LIST_DISPLAY_MODES.includes(exact)) return exact;
    const legacy = String((p && p.cover_display_mode) || '').trim().toLowerCase();
    return LEGACY_COVER_TO_LIST[legacy] || 'auto';
  }
  function autoListDisplayMode(p) {
    const category = String((p && p.category) || '').trim().toLowerCase();
    if (category === 'mobile' || category === 'app') return 'three-phones';
    if (['web', 'software', 'automation', 'desktop', 'saas'].includes(category)) return 'laptop-phone';
    const type = String((p && (p.type || p.case_platform)) || '').trim().toLowerCase();
    return (type === 'mobile' || type === 'app') ? 'three-phones' : 'laptop-phone';
  }
  // Concrete mode to render: explicit exact/legacy choices are honoured;
  // 'auto' resolves by project category/type (mobile -> three phones,
  // everything else keeps the editorial laptop + phone composite).
  function resolveListDisplayMode(p) {
    const setting = listDisplayModeSetting(p);
    return setting === 'auto' ? autoListDisplayMode(p) : setting;
  }
  function imageEntry(raw, source, p, inherited) {
    if (!raw) return null;
    const settings = mockupSettings(p);
    const obj = typeof raw === 'string' ? { url: raw } : raw;
    const url = realUrl(obj.url || obj.image || obj.src || obj.image_url || '', { image: true });
    if (!url || !isImageUrl(url)) return null;
    const frame = String(obj.frame || obj.device || inherited?.frame || '').toLowerCase();
    const fit = ['cover', 'contain'].includes(obj.fit) ? obj.fit
      : (['cover', 'contain'].includes(inherited?.fit) ? inherited.fit
        : (['cover', 'contain'].includes(settings.fit) ? settings.fit : ''));
    return {
      url,
      source,
      frame,
      fit,
      category: pickText(obj.category || obj.group),
      caption: pickText(obj.caption || obj.title || obj.label),
      isMain: !!(obj.is_main || obj.main),
      order: Number(obj.order || 0)
    };
  }
  function projectImages(p) {
    if (!p) return [];
    const settings = mockupSettings(p);
    const out = [];
    const seen = new Set();
    const add = (raw, source, inherited) => {
      const entry = imageEntry(raw, source, p, inherited);
      if (!entry) return;
      const key = entry.url + '|' + entry.frame;
      if (seen.has(key)) return;
      seen.add(key);
      out.push(entry);
    };
    const addMany = (list, source, inherited) => (Array.isArray(list) ? list : []).forEach(x => add(x, source, inherited));

    // Builder scenes may contain either one image or explicit device images.
    (Array.isArray(settings.scenes) ? settings.scenes : []).forEach(scene => {
      if (scene && Array.isArray(scene.devices) && scene.devices.length) {
        scene.devices.forEach(d => add(d, 'scene-device', scene));
      }
      add(scene, 'scene');
    });
    (Array.isArray(settings.scene_devices) ? settings.scene_devices : []).forEach(d => add(d, 'scene-device'));
    addMany(p.showcase_screens, 'showcase');
    if (Array.isArray(p.gallery_items)) {
      [...p.gallery_items]
        .sort((a, b) => Number(a?.order || 0) - Number(b?.order || 0))
        .forEach(x => add(x, 'gallery-item'));
    }
    addMany(p.cover_images, 'cover');
    add(p.image || p.image_url || p.cover_image, 'cover');
    addMany(p.gallery, 'gallery');
    addMany(p.solution_images, 'solution');
    return out;
  }
  function chosenMockupEntry(p, images) {
    const chosen = cleanUrl(mockupSettings(p).mockup_image);
    if (!chosen) return null;
    return (images || projectImages(p)).find(x => x.url === chosen) || { url: chosen, source: 'chosen-mockup', frame: '', fit: '', category: '', caption: '', isMain: false, order: 0 };
  }
  function imgOf(p) {
    const images = projectImages(p);
    return chosenMockupEntry(p, images)?.url || images.find(x => x.isMain)?.url || images[0]?.url || '';
  }
  function getCoverImages(p) {
    return projectImages(p).map(x => x.url);
  }
  function frameKind(entry) {
    const f = String(entry?.frame || '').toLowerCase();
    if (['phone', 'mobile', 'smartphone'].includes(f)) return 'phone';
    if (['browser', 'laptop', 'desktop', 'web', 'tablet', 'combined'].includes(f)) return 'wide';
    const hint = `${entry?.category || ''} ${entry?.caption || ''} ${entry?.url || ''}`.toLowerCase();
    if (/(phone|mobile|smartphone|iphone|android|تطبيق|هاتف)/.test(hint)) return 'phone';
    if (/(browser|laptop|desktop|web|website|dashboard|متصفح|حاسوب|موقع)/.test(hint)) return 'wide';
    return '';
  }
  function chooseProjectImages(p) {
    const images = projectImages(p);
    if (!images.length) return { laptop: null, phone: null, images };
    const settings = mockupSettings(p);
    const chosen = chosenMockupEntry(p, images);
    const main = chosen || images.find(x => x.isMain) || images[0];
    let laptop = images.find(x => frameKind(x) === 'wide') || null;
    let phone = images.find(x => frameKind(x) === 'phone') || null;
    if (chosen) {
      const kind = frameKind(chosen);
      const cat = String(p.category || p.type || '').toLowerCase();
      if (kind === 'phone' || (!kind && (cat === 'mobile' || cat === 'app'))) phone = chosen;
      else laptop = chosen;
    }
    const category = String(p.category || '').toLowerCase();
    const type = String(p.type || '').toLowerCase();
    const displayMode = String(p.cover_display_mode || '').toLowerCase();
    const mockupType = String(settings.type || settings.frame || p.mockup_style || '').toLowerCase();

    if (!phone && (category === 'mobile' || type === 'mobile' || displayMode === 'phone' || mockupType.includes('phone'))) phone = main;
    if (!laptop && (category === 'web' || type === 'web' || displayMode === 'laptop' || ['browser', 'laptop', 'combined'].includes(mockupType))) laptop = main;
    if (!laptop) laptop = images.find(x => x !== phone) || main;
    if (!phone) phone = images.find(x => x !== laptop) || main;
    return { laptop, phone, images };
  }
  function deviceImage(entry, title, fallbackFit, decorative) {
    if (!entry?.url) return '';
    const fit = entry.fit || fallbackFit || 'cover';
    const alt = decorative ? '' : esc(entry.caption || title);
    return `<img class="device-viewport-img fit-${fit}" src="${esc(entry.url)}" alt="${alt}" loading="lazy" decoding="async">`;
  }
  function phone(img, title, cls, entry) {
    const item = entry || (img ? { url: img, fit: 'cover' } : null);
    return `<div class="device-mockup device-phone ${cls || ''}"><div class="phone-frame"><span class="phone-island"></span><div class="phone-viewport">${deviceImage(item, title, 'cover', item && item.decorative)}</div></div></div>`;
  }
  function laptop(img, title, cls, entry) {
    const item = entry || (img ? { url: img, fit: 'cover' } : null);
    return `<div class="device-mockup device-laptop ${cls || ''}"><div class="laptop-frame"><div class="laptop-camera"></div><div class="laptop-viewport">${deviceImage(item, title, 'cover', item && item.decorative)}</div></div><div class="laptop-base" aria-hidden="true"><span></span></div></div>`;
  }
  // Pick `count` entries for a mode: frame-appropriate images first
  // (main image first within its kind), then any remaining images, then
  // reuse cyclically so a mode never renders an empty device just
  // because the project has fewer screenshots than slots.
  function pickListEntries(p, kind, count, mainIndex = 0) {
    const images = projectImages(p);
    if (!images.length || !count) return [];
    const main = chosenMockupEntry(p, images) || images.find(x => x.isMain) || images[0];
    if (kind !== 'phone' && kind !== 'wide') {
      const orderedAny = [main, ...images.filter(x => x !== main)];
      const pickedAny = Array.from({ length: count }, (_, i) => orderedAny[i % orderedAny.length]);
      if (mainIndex > 0 && pickedAny.length > mainIndex) { const [m] = pickedAny.splice(0,1); pickedAny.splice(mainIndex,0,m); }
      return pickedAny.map((entry,i)=> i === mainIndex ? entry : { ...entry, decorative: true });
    }
    const preferred = images.filter(x => frameKind(x) === kind);
    const rest = images.filter(x => frameKind(x) !== kind);
    const ordered = [];
    const push = (x) => { if (x && !ordered.includes(x)) ordered.push(x); };
    push(main);
    preferred.forEach(push);
    push(main);
    rest.forEach(push);
    const picked = Array.from({ length: count }, (_, i) => ordered[i % ordered.length]);
    if (mainIndex > 0 && picked.length > mainIndex) { const [m] = picked.splice(0,1); picked.splice(mainIndex,0,m); }
    return picked.map((entry,i)=> i === mainIndex ? entry : { ...entry, decorative: true });
  }
  function listPlaceholder(mode, title) {
    const initial = esc(String(title || 'R').trim().slice(0, 1).toUpperCase() || 'R');
    if (mode === 'laptop-phone') {
      return `<div class="project-device-composite project-list-display mode-laptop-phone is-empty" data-list-display-mode="laptop-phone" aria-hidden="true">
        <div class="project-placeholder-laptop"><span class="project-placeholder-mark">${initial}</span><span class="project-placeholder-brand">Red<span>1</span> Studio</span></div>
        <div class="project-placeholder-phone"><span>${initial}</span></div>
      </div>`;
    }
    return `<div class="project-device-composite project-list-display mode-${mode} is-empty" data-list-display-mode="${mode}" aria-hidden="true">
      <div class="project-list-placeholder"><span class="project-placeholder-mark">${initial}</span><span class="project-placeholder-brand">Red<span>1</span> Studio</span></div>
    </div>`;
  }
  function projectComposite(p, title, modeOverride) {
    const requested = LIST_DISPLAY_MODES.includes(modeOverride) ? modeOverride : listDisplayModeSetting(p);
    const mode = requested === 'auto' ? autoListDisplayMode(p) : requested;
    const images = projectImages(p);
    if (!images.length) return listPlaceholder(mode, title);
    const wrap = (inner) => `<div class="project-device-composite project-list-display mode-${mode}" data-list-display-mode="${mode}" data-list-display-setting="${requested}">${inner}</div>`;
    if (mode === 'laptop') {
      const [entry] = pickListEntries(p, 'wide', 1);
      return wrap(laptop(entry.url, title, 'project-list-laptop', entry));
    }
    if (mode === 'phone') {
      const [entry] = pickListEntries(p, 'phone', 1);
      return wrap(phone(entry.url, title, 'project-list-phone', entry));
    }
    if (mode === 'three-phones') {
      const [left, center, right] = pickListEntries(p, 'phone', 3, 1);
      return wrap(
        phone(left.url, title, 'project-list-phone-side is-start', left) +
        phone(center.url, title, 'project-list-phone-center', center) +
        phone(right.url, title, 'project-list-phone-side is-end', right)
      );
    }
    if (mode === 'dual-laptop') {
      const [back, front] = pickListEntries(p, 'wide', 2, 1);
      return wrap(
        laptop(back.url, title, 'project-list-laptop-back', back) +
        laptop(front.url, title, 'project-list-laptop-front', front)
      );
    }
    if (mode === 'flat') {
      const [entry] = pickListEntries(p, 'wide', 1);
      return wrap(`<figure class="project-list-flat">${deviceImage(entry, title, 'cover')}</figure>`);
    }
    if (mode === 'collage') {
      const entries = pickListEntries(p, '', 4);
      return wrap(`<div class="project-list-collage">${entries.map((entry, i) =>
        `<figure class="project-list-collage-item${i === 0 ? ' is-main' : ''}">${deviceImage(entry, title, 'cover', i > 0)}</figure>`).join('')}</div>`);
    }
    // laptop-phone (default / legacy 'both')
    const { laptop: laptopEntry, phone: phoneEntry } = chooseProjectImages(p);
    return wrap(
      laptop(laptopEntry?.url, title, 'project-composite-laptop', laptopEntry) +
      phone(phoneEntry?.url, title, 'project-composite-phone', phoneEntry)
    );
  }
  function device(p, title) {
    // Kept for home/design compatibility; renders the project's chosen
    // list display mode (auto resolves by category/type).
    return `<div class="device-stage project-device-stage">${projectComposite(p, title)}</div>`;
  }
  function designDevice(d, title) {
    const img = imgOf(d);
    if (!img) return '';
    const cat = String(d.category || '').toLowerCase();
    if (cat === 'mobile' || cat === 'app') {
      return `<div class="device-stage device-solo-phone">${phone(img, title)}</div>`;
    }
    return `<div class="device-stage"><div class="design-laptop">${laptop(img, title)}</div></div>`;
  }
  const CATEGORY_KEYS = { web: 'projects.filter_web', mobile: 'projects.filter_mobile', software: 'projects.filter_software', automation: 'projects.filter_automation' };
  const TYPE_KEYS = { prototype: 'projects.type_prototype', mvp: 'projects.type_mvp', full: 'projects.type_full' };
  // Localized label only for a category/type the admin actually set;
  // blank, placeholder or unknown values render no pill at all.
  function catLabel(cat) {
    const key = String(cat ?? '').trim().toLowerCase();
    return CATEGORY_KEYS[key] && window.I18n ? I18n.t(CATEGORY_KEYS[key]) : '';
  }
  function typeLabel(type) {
    const key = String(type ?? '').trim().toLowerCase();
    return TYPE_KEYS[key] && window.I18n ? I18n.t(TYPE_KEYS[key]) : '';
  }
  function projectLogoTile(p, title) {
    const logo = realUrl(p && p.logo, { image: true });
    if (!logo) return '';
    return `<span class="project-logo-tile" aria-hidden="true"><img class="project-logo" src="${esc(logo)}" alt="" loading="lazy" decoding="async" onerror="this.closest('.project-logo-tile').remove()"></span>`;
  }
  function actionBtn(url, label, primary) {
    url = realUrl(url, { externalOnly: true });
    if (!url) return '';
    return `<a class="btn ${primary ? 'btn-primary' : 'btn-outline'}" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  }
  const LINK_ICONS = {
    live: '<path d="M7 17 17 7M9 7h8v8"/><path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6"/>',
    github: '<path d="M9 19c-4 1.2-4-2-6-3"/><path d="M15 21v-3.2c0-.8.3-1.5.8-2C19 15.4 20 13 20 10.2c0-1.3-.5-2.4-1.3-3.2.1-.3.6-1.6-.1-3.3 0 0-1.1-.3-3.5 1.3a12.6 12.6 0 0 0-6.2 0C6.5 3.4 5.4 3.7 5.4 3.7c-.7 1.7-.2 3-.1 3.3C4.5 7.8 4 8.9 4 10.2c0 2.8 1 5.2 4.2 5.6.5.5.8 1.2.8 2V21"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
    video: '<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4Z"/>',
    details: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
  };
  function textLink(url, label, icon, external) {
    const href = external ? realUrl(url, { externalOnly: true }) : realUrl(url);
    if (!href) return '';
    const attrs = external ? ' target="_blank" rel="noopener"' : '';
    return `<a class="project-text-link" href="${esc(href)}"${attrs}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINK_ICONS[icon] || LINK_ICONS.live}</svg><span>${esc(label)}</span></a>`;
  }
  function projectActions(p, includeDetails) {
    const url = `/projects/${encodeURIComponent(p.slug || p.id)}`;
    const links = [
      textLink(p.live_url || p.preview_url, I18n.t('project.live'), 'live', true),
      textLink(p.github_url, 'GitHub', 'github', true),
      textLink(p.download_url, I18n.t('project.download'), 'download', true),
      textLink(realUrl(p.video_url, { externalOnly: true }) ? `${url}#video` : '', I18n.t('project.video'), 'video', false),
      includeDetails === false ? '' : textLink(url, I18n.t('projects.view'), 'details', false)
    ].filter(Boolean).join('');
    return links ? `<div class="project-actions project-text-links">${links}</div>` : '';
  }
  function projectRow(p, index) {
    const title = String(I18n.pickProject(p.title) || '').trim();
    const summary = String(I18n.pickProject(p.summary || p.short_description) || '').trim();
    const url = `/projects/${encodeURIComponent(p.slug || p.id)}`;
    const tech = cleanList(p.tech || p.tech_stack);
    const category = String(p.category || '').trim().toLowerCase();
    const type = String(p.project_type || '').trim().toLowerCase();
    const cat = catLabel(category);
    const typ = typeLabel(type);
    const year = p.case_year || (String(p.deadline || p.start_date || '').match(/\b(20\d{2})\b/) || [])[1] || '';
    const metaParts = [
      projectLogoTile(p, title),
      cat ? `<span class="chip project-category-pill project-pill-category-${esc(category)}">${esc(cat)}</span>` : '',
      typ ? `<span class="chip project-type-pill type-${esc(type)}"><span class="project-type-dot" aria-hidden="true"></span>${esc(typ)}</span>` : '',
      year ? `<span class="project-quiet-meta">${esc(year)}</span>` : ''
    ].filter(Boolean).join('');
    return `<article class="project-row reveal" data-project-category="${esc(cat ? category : '')}" data-project-type="${esc(typ ? type : '')}" data-list-display-mode="${esc(resolveListDisplayMode(p))}">
      <a class="project-visual" href="${url}" aria-label="${esc(title || I18n.t('projects.view'))}">
        ${projectComposite(p, title)}
      </a>
      <div class="project-copy">
        ${metaParts ? `<div class="project-row-meta">${metaParts}</div>` : ''}
        ${title ? `<h3><a href="${url}">${esc(title)}</a></h3>` : ''}
        ${summary ? `<p>${esc(summary)}</p>` : ''}
        ${projectActions(p, true)}
        ${tech.length ? `<div class="project-tech" aria-label="${esc(I18n.t('project.tech'))}">${tech.map(techTag).join('')}</div>` : ''}
      </div>
    </article>`;
  }
  function setupTilt() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover)').matches) return;
    document.querySelectorAll('.project-visual,.design-visual').forEach(el => {
      if (el.dataset.tiltBound) return; el.dataset.tiltBound = '1';
      const stage = el.querySelector('.device-stage,.phone-fan');
      if (!stage) return;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        stage.style.transform = `rotateY(${x * 4}deg) rotateX(${-y * 3}deg) translateY(-3px)`;
      });
      el.addEventListener('pointerleave', () => { stage.style.transform = ''; });
    });
  }
  function setupReveal() {
    const items = document.querySelectorAll('.reveal:not(.visible)');
    if (!items.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach(el => el.classList.add('visible')); return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          entry.target.style.transitionDelay = Math.min(i * 70, 280) + 'ms';
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: .1, rootMargin: '0px 0px -40px 0px' });
    items.forEach(el => io.observe(el));
  }
  function refresh() { setupReveal(); setupTilt(); setupCoverCarousels(); }
  function setupCoverCarousels() {
    document.querySelectorAll('.cover-carousel').forEach(carousel => {
      if (carousel.dataset.bound) return;
      carousel.dataset.bound = '1';
      const covers = JSON.parse(carousel.dataset.covers || '[]');
      let current = 0;
      const stage = carousel.closest('.device-stage');
      const viewports = stage ? stage.querySelectorAll('.device-viewport-img') : [];
      const update = () => {
        viewports.forEach((vp, i) => {
          const idx = (current + i) % covers.length;
          vp.src = covers[idx];
        });
      };
      carousel.querySelector('.prev').addEventListener('click', (e) => {
        e.stopPropagation();
        current = (current - 1 + covers.length) % covers.length;
        update();
      });
      carousel.querySelector('.next').addEventListener('click', (e) => {
        e.stopPropagation();
        current = (current + 1) % covers.length;
        update();
      });
      // Auto-rotate every 4 seconds
      let autoTimer = setInterval(() => {
        current = (current + 1) % covers.length;
        update();
      }, 4000);
      stage.addEventListener('mouseenter', () => clearInterval(autoTimer));
      stage.addEventListener('mouseleave', () => {
        autoTimer = setInterval(() => {
          current = (current + 1) % covers.length;
          update();
        }, 4000);
      });
    });
  }

  function setupQuickNav() {
    if (!document.getElementById('home')) return;
    if (document.querySelector('.side-quick')) return;
    const labels = () => ({
      about: I18n.t('nav.about'), services: I18n.t('nav.services'),
      projects: I18n.t('nav.projects'), contact: I18n.t('nav.contact')
    });
    const wrap = document.createElement('div');
    wrap.className = 'side-quick dock-left';
    wrap.innerHTML = `<nav class="side-quick-panel" aria-label="Quick navigation">
        <a href="#about-preview" data-spy="about-preview"></a>
        <a href="#services-preview" data-spy="services-preview"></a>
        <a href="#projects-preview" data-spy="projects-preview"></a>
        <a href="#contact-preview" data-spy="contact-preview"></a>
      </nav>
      <button class="side-quick-toggle" type="button" aria-label="Quick navigation" aria-expanded="false" title="اسحبني لأي مكان">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11.5V5.8a1.8 1.8 0 0 1 3.6 0v4.7"/><path d="M12.6 10.2a1.7 1.7 0 0 1 3.4.3v1"/><path d="M16 11.2a1.7 1.7 0 0 1 3.4.4v3.1c0 3.8-2.7 6.3-6.6 6.3-3 0-4.7-1.2-6.4-3.7L4.6 14.6c-.5-.8-.4-1.8.3-2.4.6-.5 1.5-.4 2.1.2L9 14.2"/><path d="M12.6 10.5V7.4"/></svg>
      </button>`;
    document.body.appendChild(wrap);
    const paint = () => {
      const l = labels();
      wrap.querySelector('[data-spy="about-preview"]').textContent = l.about;
      wrap.querySelector('[data-spy="services-preview"]').textContent = l.services;
      wrap.querySelector('[data-spy="projects-preview"]').textContent = l.projects;
      wrap.querySelector('[data-spy="contact-preview"]').textContent = l.contact;
    };
    paint();
    document.addEventListener('langchange', paint);
    const toggle = wrap.querySelector('.side-quick-toggle');

    // Reference-style draggable finger handle: drag anywhere, release to
    // snap to the nearest left/right edge at the dropped height, and
    // remember that side + height for the next visit.
    const STORAGE_KEY = 'red1_quick_nav_pos';
    const EDGE = 10;
    let side = 'left';
    let yRatio = null;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && (saved.side === 'left' || saved.side === 'right')) side = saved.side;
      if (saved && Number.isFinite(saved.yRatio)) yRatio = Math.min(0.92, Math.max(0.08, saved.yRatio));
    } catch {}
    const clampY = (y) => Math.max(76, Math.min(window.innerHeight - 64, y));
    const place = (animate) => {
      const size = wrap.offsetWidth || 48;
      const x = side === 'left' ? EDGE : Math.max(EDGE, window.innerWidth - size - EDGE);
      const y = clampY(yRatio === null ? 92 : yRatio * window.innerHeight);
      wrap.classList.toggle('dock-left', side === 'left');
      wrap.classList.toggle('dock-right', side === 'right');
      wrap.classList.toggle('snapping', !!animate);
      wrap.style.left = x + 'px';
      wrap.style.top = y + 'px';
      wrap.style.right = 'auto';
      wrap.style.bottom = 'auto';
    };
    place(false);
    window.addEventListener('resize', () => place(false), { passive: true });

    let drag = null;
    let suppressClick = false;
    toggle.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const rect = wrap.getBoundingClientRect();
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top, moved: false };
      try { toggle.setPointerCapture(e.pointerId); } catch {}
    });
    toggle.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 7) return;
      if (!drag.moved) {
        drag.moved = true;
        wrap.classList.add('dragging');
        wrap.classList.remove('open', 'snapping');
        toggle.setAttribute('aria-expanded', 'false');
      }
      const size = wrap.offsetWidth || 48;
      const x = Math.max(4, Math.min(window.innerWidth - size - 4, e.clientX - drag.offsetX));
      const y = clampY(e.clientY - drag.offsetY);
      wrap.style.left = x + 'px';
      wrap.style.top = y + 'px';
      e.preventDefault();
    });
    const finishDrag = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const wasMoved = drag.moved;
      drag = null;
      wrap.classList.remove('dragging');
      if (!wasMoved) return;
      suppressClick = true;
      const rect = wrap.getBoundingClientRect();
      side = (rect.left + rect.width / 2) < window.innerWidth / 2 ? 'left' : 'right';
      yRatio = Math.min(0.92, Math.max(0.08, rect.top / Math.max(1, window.innerHeight)));
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ side, yRatio })); } catch {}
      place(true);
      setTimeout(() => { suppressClick = false; }, 250);
    };
    toggle.addEventListener('pointerup', finishDrag);
    toggle.addEventListener('pointercancel', finishDrag);
    toggle.addEventListener('click', (e) => {
      if (suppressClick) { e.preventDefault(); return; }
      const open = wrap.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('pointerdown', (e) => {
      if (!wrap.contains(e.target)) { wrap.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
    });
    wrap.querySelectorAll('a').forEach(a => a.addEventListener('click', (e) => {
      const el = document.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      wrap.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 88, behavior: 'smooth' });
    }));
    const sections = ['about-preview','services-preview','projects-preview','contact-preview']
      .map(id => document.getElementById(id)).filter(Boolean);
    const spy = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          wrap.querySelectorAll('a').forEach(a => a.classList.toggle('active', a.dataset.spy === entry.target.id));
        }
      });
    }, { rootMargin: '-38% 0px -52% 0px' });
    sections.forEach(s => spy.observe(s));
  }

  function setupJourneyProgress() {
    const journey = document.querySelector('.journey');
    const bar = document.querySelector('.journey-progress');
    if (!journey || !bar) return;
    const update = () => {
      const r = journey.getBoundingClientRect();
      const total = Math.max(r.height, 1);
      const passed = Math.min(Math.max(window.innerHeight * .62 - r.top, 0), total);
      bar.style.height = passed + 'px';
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  function setupIntro() {
    // Public pages only; admin and the secret tracking page must stay quiet.
    if (location.pathname.includes('/admin/') || /track\.html/.test(location.pathname)) return;
    const force = new URLSearchParams(location.search).get('splash') === '1';
    let seen = false;
    try { seen = sessionStorage.getItem('r1_intro_seen') === '1'; } catch {}
    if (seen && !force) return;
    try { sessionStorage.setItem('r1_intro_seen', '1'); } catch {}

    const overlay = document.createElement('div');
    overlay.className = 'intro-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Red1 Studio');
    // Use the local optimized profile/logo so the splash paints instantly.
    const s = window.SITE_SETTINGS || {};
    const legacy = (x) => /1797793494503-Thoughtful-Workspace-Portrait-with-Lapto|1797613730821-Thoughtful-Workspace-Portrait-with-Lapto/.test(String(x || ''));
    const splashImg = realUrl((s.profile_image_url && !legacy(s.profile_image_url)) ? s.profile_image_url
      : (legacy(s.logo_url) ? '' : s.logo_url), { image: true });
    overlay.innerHTML = `${splashImg ? `<img src="${esc(splashImg)}" alt="" fetchpriority="high">` : ''}
      <div class="intro-typed" dir="auto" aria-live="polite"></div>`;
    document.body.appendChild(overlay);
    introOverlay = overlay;

    const textEl = overlay.querySelector('.intro-typed');
    const full = window.I18n && I18n.lang === 'ar'
      ? 'مرحبًا، أنا رضوان.'
      : (window.I18n && I18n.lang === 'fr' ? 'Bonjour, je suis Redouane.' : "Hi, I'm Redouane.");
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = 0, closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      overlay.classList.add('done');
      if (introOverlay === overlay) introOverlay = null;
      setTimeout(() => overlay.remove(), reduce ? 60 : 650);
    };
    // No skip button: clicking anywhere on the splash dismisses it.
    overlay.addEventListener('click', close);

    if (reduce) {
      textEl.textContent = full;
      setTimeout(close, 1500);
      return;
    }
    const tick = () => {
      if (closed) return;
      textEl.textContent = full.slice(0, ++i);
      if (i < full.length) setTimeout(tick, 55);
      else setTimeout(close, 1100);
    };
    tick();
    setTimeout(close, 4200);
  }

  const afterDom = () => { setupQuickNav(); setupIntro(); refresh(); };
  const afterApp = () => {
    setupQuickNav();
    setupJourneyProgress();
    if (introOverlay && window.SITE_SETTINGS) {
      const raw = SITE_SETTINGS.profile_image_url || SITE_SETTINGS.logo_url || '';
      const legacy = /1797793494503-Thoughtful-Workspace-Portrait-with-Lapto|1797613730821-Thoughtful-Workspace-Portrait-with-Lapto/.test(String(raw));
      const src = legacy ? '' : realUrl(raw, { image: true });
      let img = introOverlay.querySelector('img');
      if (src && !img) {
        img = document.createElement('img');
        img.alt = '';
        introOverlay.prepend(img);
      }
      if (img && src) img.src = src;
      else if (img) img.remove();
    }
    refresh();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', afterDom);
    document.addEventListener('app:ready', afterApp);
  } else {
    afterDom();
    afterApp();
  }
  new MutationObserver(() => refresh()).observe(document.documentElement, { childList: true, subtree: true });

  window.R1 = { esc, techLogo, techTag, catLabel, typeLabel, projectLogoTile, cleanList, isMobile, imgOf, projectImages, chooseProjectImages, projectComposite, phone, laptop, device, designDevice, actionBtn, projectActions, projectRow, refresh, setupJourneyProgress, LIST_DISPLAY_MODES, LIST_TO_LEGACY_COVER, listDisplayModeSetting, autoListDisplayMode, resolveListDisplayMode, pickListEntries };
})();
