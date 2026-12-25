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
    return `<span class="tech-tag">${techLogo(name)}<span>${esc(name)}</span></span>`;
  }
  function isMobile(p) {
    const t = String((p && (p.type || p.category)) || '').toLowerCase();
    return t === 'mobile' || t === 'app';
  }
  function imgOf(p) {
    // Return first cover image for display, or fallback
    const covers = p && p.cover_images && p.cover_images.length ? p.cover_images : (p && (p.image || p.image_url || p.cover_image) ? [p.image || p.image_url || p.cover_image] : []);
    return covers[0] || '/assets/images/logo.png';
  }
  function getCoverImages(p) {
    const covers = p && p.cover_images && p.cover_images.length ? p.cover_images : (p && (p.image || p.image_url || p.cover_image) ? [p.image || p.image_url || p.cover_image] : []);
    return covers.length ? covers : ['/assets/images/logo.png'];
  }
  function phone(img, title, cls) {
    return `<div class="device-mockup device-phone ${cls || ''}"><div class="phone-frame"><span class="phone-island"></span><div class="phone-viewport"><img class="device-viewport-img" src="${esc(img)}" alt="${esc(title)}" loading="lazy"></div></div></div>`;
  }
  function laptop(img, title, cls) {
    return `<div class="device-mockup device-laptop ${cls || ''}"><div class="laptop-frame"><div class="laptop-camera"></div><div class="laptop-viewport"><img class="device-viewport-img" src="${esc(img)}" alt="${esc(title)}" loading="lazy"></div></div></div>`;
  }
  function device(p, title) {
    const covers = getCoverImages(p);
    const displayMode = p.cover_display_mode || 'auto'; // 'phone', 'laptop', 'both', 'auto'
    const isMobileType = isMobile(p);
    const ms = (p.mockup_settings && typeof p.mockup_settings === 'object' && !Array.isArray(p.mockup_settings)) ? p.mockup_settings : {};
    const type = ms.type || 'auto';
    const tablet = (img, t) => `<div class="device-mockup device-tablet"><div class="tablet-frame"><div class="tablet-viewport"><img class="device-viewport-img" src="${esc(img)}" alt="${esc(t)}" loading="lazy"></div></div></div>`;
    const browser = (img, t) => `<div class="device-mockup device-browser"><div class="browser-frame"><div class="browser-bar"><span></span><span></span><span></span></div><div class="browser-viewport"><img class="device-viewport-img" src="${esc(img)}" alt="${esc(t)}" loading="lazy"></div></div></div>`;

    // Build the device HTML based on data-driven mockup settings (or legacy display mode)
    let deviceHtml = '';
    if (type === 'tablet') deviceHtml = tablet(covers[0], title);
    else if (type === 'browser') deviceHtml = browser(covers[0], title);
    else if (type === 'laptop') deviceHtml = laptop(covers[0], title);
    else if (type === 'phone') deviceHtml = phone(covers[0], title);
    else if (type === 'combined' || displayMode === 'both') deviceHtml = phone(covers[0], title) + laptop(covers[1] || covers[0], title);
    else if (type === 'custom') deviceHtml = `<div class="device-mockup device-custom"><img class="device-viewport-img" src="${esc(covers[0])}" alt="${esc(title)}" loading="lazy"></div>`;
    else if (displayMode === 'phone' || (displayMode === 'auto' && isMobileType)) deviceHtml = phone(covers[0], title);
    else deviceHtml = laptop(covers[0], title);

    const style = [];
    if (ms.background_type === 'color' && ms.bg_color) style.push(`background:${ms.bg_color}`);
    else if (ms.background_type === 'gradient' && ms.background_value) style.push(`background:${ms.background_value}`);
    else if (ms.background_type === 'image' && ms.background_value) style.push(`background-image:url("${ms.background_value}");background-size:cover;background-position:center`);
    const cls = ['device-stage', isMobileType || type === 'phone' || type === 'tablet' ? 'device-solo-phone' : '', 'cs-size-' + (ms.device_size || 'md'), 'cs-pos-' + (ms.device_position || 'center')].filter(Boolean).join(' ');

    // Carousel for multiple cover images
    const carouselHtml = covers.length > 1 ? `
      <div class="cover-carousel" data-covers='${esc(JSON.stringify(covers))}' data-current="0">
        <button class="carousel-btn prev" aria-label="Previous image">‹</button>
        <button class="carousel-btn next" aria-label="Next image">›</button>
      </div>
    ` : '';

    return `<div class="${cls}"${style.length ? ` style="${esc(style.join(';'))}"` : ''}>${deviceHtml}${carouselHtml}</div>`;
  }
  function designDevice(d, title) {
    const img = imgOf(d);
    const cat = String(d.category || '').toLowerCase();
    if (cat === 'mobile' || cat === 'app') {
      return `<div class="device-stage device-solo-phone">${phone(img, title)}</div>`;
    }
    return `<div class="device-stage"><div class="design-laptop">${laptop(img, title)}</div></div>`;
  }
  function catLabel(cat) {
    const map = { web: 'projects.filter_web', mobile: 'projects.filter_mobile', software: 'projects.filter_software', automation: 'projects.filter_automation' };
    return window.I18n && map[cat] ? I18n.t(map[cat]) : (cat || 'Project');
  }
  function actionBtn(url, label, primary) {
    if (url) return `<a class="btn ${primary ? 'btn-primary' : 'btn-outline'}" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
    return `<span class="btn btn-outline" aria-disabled="true" title="${esc(I18n.t('project.coming_soon'))}">${esc(label)} · ${esc(I18n.t('project.coming_soon'))}</span>`;
  }
  function projectActions(p, includeDetails) {
    const url = `/projects/${encodeURIComponent(p.slug || p.id)}`;
    return `<div class="project-actions">
      ${actionBtn(p.live_url, I18n.t('project.live'))}
      ${actionBtn(p.download_url, I18n.t('project.download'))}
      ${p.video_url ? `<a class="btn btn-outline" href="${url}#video">${esc(I18n.t('project.video'))}</a>` : `<span class="btn btn-outline" aria-disabled="true">${esc(I18n.t('project.video'))} · ${esc(I18n.t('project.coming_soon'))}</span>`}
      ${p.github_url ? actionBtn(p.github_url, 'GitHub') : ''}
    </div>`;
  }
  function projectRow(p, index) {
    const title = I18n.pickProject(p.title);
    const summary = I18n.pickProject(p.summary || p.short_description);
    const url = `/projects/${encodeURIComponent(p.slug || p.id)}`;
    const tech = (p.tech || p.tech_stack || []).slice(0, 5);
    const projectLogo = p.logo ? `<img class="project-logo" src="${esc(p.logo)}" alt="" loading="lazy">` : '';
    // Determine project type badge
    const typeKey = p.project_type === 'prototype' ? 'projects.type_prototype' : p.project_type === 'mvp' ? 'projects.type_mvp' : 'projects.type_full';
    const typeLabel = window.I18n && I18n.t ? I18n.t(typeKey) : (p.project_type === 'prototype' ? 'Prototype' : p.project_type === 'mvp' ? 'MVP' : 'Completed project');
    const typeClass = p.project_type === 'prototype' ? 'type-prototype' : p.project_type === 'mvp' ? 'type-mvp' : 'type-full';
    return `<article class="project-row ${index % 2 ? 'reverse' : ''} reveal visible">
      <a class="project-visual" href="${url}" aria-label="${esc(title)}">
        ${device(p, title)}
      </a>
      <div class="project-copy">
        <span class="chip">${esc(catLabel(p.category))}</span>
        <span class="chip type-badge ${typeClass}">${esc(typeLabel)}</span>
        <h3>${projectLogo}${esc(title)}</h3>
        <p>${esc(summary)}</p>
        <div class="project-tech">${tech.map(techTag).join('')}</div>
        ${projectActions(p, false)}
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
    wrap.className = 'side-quick';
    wrap.innerHTML = `<nav class="side-quick-panel" aria-label="Quick navigation">
        <a href="#about-preview" data-spy="about-preview"></a>
        <a href="#services-preview" data-spy="services-preview"></a>
        <a href="#projects-preview" data-spy="projects-preview"></a>
        <a href="#contact-preview" data-spy="contact-preview"></a>
      </nav>
      <button class="side-quick-toggle" type="button" aria-label="Quick navigation" aria-expanded="false"><span></span></button>`;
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
    toggle.addEventListener('click', () => {
      const open = wrap.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    wrap.querySelectorAll('a').forEach(a => a.addEventListener('click', (e) => {
      const el = document.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      wrap.classList.remove('open');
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
    const splashImg = (s.profile_image_url && !legacy(s.profile_image_url)) ? s.profile_image_url
      : (legacy(s.logo_url) ? '/assets/images/profile.webp' : (s.logo_url || '/assets/images/profile.webp'));
    overlay.innerHTML = `<img src="${esc(splashImg)}" alt="" fetchpriority="high">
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
    if (introOverlay && window.SITE_SETTINGS && SITE_SETTINGS.logo_url) {
      const img = introOverlay.querySelector('img');
      const raw = SITE_SETTINGS.logo_url;
      const legacy = /1797793494503-Thoughtful-Workspace-Portrait-with-Lapto|1797613730821-Thoughtful-Workspace-Portrait-with-Lapto/.test(String(raw));
      if (img) img.src = legacy ? '/assets/images/profile.webp' : raw;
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

  window.R1 = { esc, techLogo, techTag, isMobile, imgOf, phone, laptop, device, designDevice, catLabel, actionBtn, projectActions, projectRow, refresh, setupJourneyProgress };
})();
