/**
 * Red1 Studio Admin Dashboard
 * - Supabase Auth (email/password)
 * - CRUD for settings, projects, services, technologies, experiences
 * - Message inbox from contact form
 */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  const uid = () => 'id_' + Math.random().toString(36).slice(2, 10);

  // ---------- State ----------
  const state = {
    user: null,
    settings: null,
    projects: [],
    services: [],
    technologies: [],
    experiences: [],
    designs: [],
    messages: [],
    currentView: 'dashboard',
  };

  // ---------- Elements ----------
  const loginView = $('#loginView');
  const appView = $('#appView');
  const loginForm = $('#loginForm');
  const loginStatus = $('#loginStatus');
  const globalStatus = $('#globalStatus');
  const userPill = $('#userPill');
  const modal = $('#modal');
  const modalTitle = $('#modalTitle');
  const modalBody = $('#modalBody');
  const modalFoot = $('#modalFoot');

  // ---------- UI helpers ----------
  function showGlobalStatus(type, msg) {
    globalStatus.className = 'form-status show ' + (type || '');
    globalStatus.textContent = msg;
    if (type === 'success') setTimeout(() => { if (globalStatus.textContent === msg) globalStatus.className = 'form-status'; }, 3500);
  }
  function clearGlobalStatus() { globalStatus.className = 'form-status'; globalStatus.textContent = ''; }

  function showLoginStatus(type, msg) {
    loginStatus.className = 'form-status show ' + (type || '');
    loginStatus.textContent = msg;
  }

  function openModal(title, bodyHTML, footHTML) {
    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHTML;
    modalFoot.innerHTML = footHTML || '';
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    modal.classList.remove('show');
    document.body.style.overflow = '';
  }
  $('#modalClose').addEventListener('click', closeModal);
  $('#modalBackdrop').addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  function confirmDialog(message) {
    return window.confirm(message);
  }

  function fmtDate(iso) {
    if (!iso) return '-';
    try { return new Date(iso).toLocaleString(); } catch { return iso; }
  }

  function val(id) { const el = document.getElementById(id); return el ? el.value : ''; }
  function checked(id) { const el = document.getElementById(id); return el ? !!el.checked : false; }

  function pick(obj, lang) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.en || obj.fr || obj.ar || '';
  }

  function normalizeProject(p) {
    return {
      id: p.id,
      slug: p.slug || '',
      title: typeof p.title === 'object' ? p.title : { en: p.title || '', fr: p.title || '', ar: p.title || '' },
      category: p.category || 'web',
      type: p.type || (p.category === 'mobile' ? 'mobile' : 'web'),
      short_description: typeof p.short_description === 'object' ? p.short_description : { en: p.short_description || '', fr: '', ar: '' },
      full_description: typeof p.full_description === 'object' ? p.full_description : { en: p.full_description || p.description || '', fr: '', ar: '' },
      problem: typeof p.problem === 'object' ? p.problem : { en: p.problem || '', fr: '', ar: '' },
      solution: typeof p.solution === 'object' ? p.solution : { en: p.solution || '', fr: '', ar: '' },
      role: typeof p.role === 'object' ? p.role : { en: p.role || '', fr: '', ar: '' },
      features: Array.isArray(p.features) ? p.features : (typeof p.features === 'string' ? p.features.split('\n').map(s=>s.trim()).filter(Boolean) : []),
      tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack : (typeof p.tech_stack === 'string' ? p.tech_stack.split(',').map(s=>s.trim()).filter(Boolean) : []),
      image_url: p.image_url || '',
      business_type: p.business_type || '',
      desktop_image: p.desktop_image || p.image_url || '',
      mobile_image: p.mobile_image || '',
      gallery: Array.isArray(p.gallery) ? p.gallery : [],
      live_url: p.live_url || '',
      github_url: p.github_url || '',
      result: typeof p.result === 'object' ? p.result : { en: p.result || '', fr: '', ar: '' },
      featured: !!p.featured,
      published: p.published !== false,
      sort_order: Number(p.sort_order || 0),
    };
  }

  // ---------- Auth ----------
  async function init() {
    bindNav();
    bindLogin();
    bindActions();

    if (!DB.isConfigured()) {
      showLoginStatus('error', 'Supabase is not configured. Open js/config.js and set SUPABASE_URL and SUPABASE_ANON_KEY. You can still preview the public site with local fallback data.');
      // allow local preview of the dashboard shell (no data writes)
      document.getElementById('loginBtn').disabled = false;
    }

    try {
      const { data } = await DB.getSession();
      const session = data ? data.session : null;
      if (session && session.user) {
        await onAuthed(session.user);
      } else {
        showLogin();
      }
    } catch (e) {
      console.warn(e);
      showLogin();
    }

    DB.onAuthStateChange(async (_event, session) => {
      if (session && session.user) {
        await onAuthed(session.user);
      } else {
        showLogin();
      }
    });
  }

  function showLogin() {
    loginView.classList.remove('hidden');
    appView.classList.add('hidden');
    state.user = null;
  }

  async function onAuthed(user) {
    state.user = user;
    loginView.classList.add('hidden');
    appView.classList.remove('hidden');
    userPill.textContent = user.email || 'Admin';
    await refreshAll();
  }

  function bindLogin() {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearGlobalStatus();
      if (!DB.isConfigured()) {
        showLoginStatus('error', 'Supabase is not configured. Set js/config.js first.');
        return;
      }
      const email = $('#loginEmail').value.trim();
      const password = $('#loginPassword').value;
      if (!email || !password) { showLoginStatus('error', 'Enter email and password.'); return; }
      const btn = $('#loginBtn');
      btn.disabled = true; btn.textContent = 'Signing in...';
      try {
        const { data, error } = await DB.signIn(email, password);
        if (error) throw error;
        showLoginStatus('success', 'Signed in.');
        if (data && data.user) await onAuthed(data.user);
      } catch (err) {
        console.error(err);
        showLoginStatus('error', err.message || 'Login failed. Make sure the user exists in Supabase Auth.');
      } finally {
        btn.disabled = false; btn.textContent = 'Sign in';
      }
    });

    $('#logoutBtn').addEventListener('click', async () => {
      try { await DB.signOut(); } catch (e) { console.error(e); }
      showLogin();
    });
  }

  // ---------- Navigation ----------
  function bindNav() {
    $$('#sidebarNav .nav-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    $('#mobileNavToggle').addEventListener('click', () => {
      $('.sidebar').classList.toggle('open');
    });
    // close sidebar on outside click (mobile)
    document.addEventListener('click', (e) => {
      const sb = $('.sidebar');
      const toggle = $('#mobileNavToggle');
      if (window.innerWidth <= 900 && sb.classList.contains('open') && !sb.contains(e.target) && !toggle.contains(e.target)) {
        sb.classList.remove('open');
      }
    });
  }

  function switchView(name) {
    state.currentView = name;
    $$('#sidebarNav .nav-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    $$('.view').forEach(v => v.classList.toggle('hidden', v.id !== 'view-' + name));
    const titles = {
      dashboard: ['Dashboard', 'Manage your portfolio content.'],
      settings: ['Settings', 'Profile, branding, contact links, and about content.'],
      projects: ['Projects', 'Create and manage portfolio projects.'],
      designs: ['UI Designs', 'Manage UI/UX design shots shown on the Designs page.'],
      services: ['Services', 'Manage the services you offer.'],
      technologies: ['Technologies', 'Manage your tools and tech stack.'],
      experience: ['Experience', 'Manage your journey timeline.'],
      messages: ['Messages', 'Messages sent from the contact form.'],
    };
    const t = titles[name] || ['Admin', ''];
    $('#viewTitle').textContent = t[0];
    $('#viewSubtitle').textContent = t[1];
    $('.sidebar').classList.remove('open');
    clearGlobalStatus();
    // lazy load
    if (name === 'messages') loadMessages();
  }

  // ---------- Data loading ----------
  async function refreshAll() {
    await Promise.all([loadSettings(), loadProjects(), loadServices(), loadTech(), loadExperience(), loadDesigns(), loadMessages()]);
    renderDashboard();
  }

  function renderDashboard() {
    $('#statProjects').textContent = state.projects.length;
    $('#statServices').textContent = state.services.length;
    $('#statTech').textContent = state.technologies.length;
    $('#statMessages').textContent = state.messages.length;
    const unread = state.messages.filter(m => !m.is_read).length;
    const badge = $('#msgBadge');
    badge.style.display = unread > 0 ? 'inline-flex' : 'none';
    badge.textContent = String(unread);
  }

  async function loadSettings() {
    try {
      const row = await DB.getSettings();
      const local = window.DEFAULT_DATA.settings;
      state.settings = { ...local, ...(row || {}) };
      // about content lives in site_content
      let about = null;
      try { about = await DB.getContent('about'); } catch (e) {}
      state.about = about || window.DEFAULT_DATA.about;
      populateSettingsForm();
      applyAccentPreview(state.settings.accent_color);
    } catch (e) {
      console.warn('Settings load:', e.message);
      state.settings = { ...window.DEFAULT_DATA.settings };
      state.about = window.DEFAULT_DATA.about;
      populateSettingsForm();
    }
  }

  async function loadProjects() {
    try { state.projects = (await DB.getAll('projects', { publishedOnly: false, orderBy: 'sort_order', asc: true })).map(normalizeProject); }
    catch (e) { console.warn(e); state.projects = (window.DEFAULT_DATA.projects || []).map(normalizeProject); }
    renderProjects();
  }
  async function loadServices() {
    try { state.services = await DB.getAll('services', { publishedOnly: false, orderBy: 'sort_order', asc: true }); }
    catch (e) { console.warn(e); state.services = [...(window.DEFAULT_DATA.services || [])]; }
    renderServices();
  }
  async function loadTech() {
    try { state.technologies = await DB.getAll('technologies', { publishedOnly: false, orderBy: 'sort_order', asc: true }); }
    catch (e) { console.warn(e); state.technologies = [...(window.DEFAULT_DATA.technologies || [])]; }
    renderTech();
  }
  async function loadExperience() {
    try { state.experiences = await DB.getAll('experiences', { publishedOnly: false, orderBy: 'sort_order', asc: true }); }
    catch (e) { console.warn(e); state.experiences = [...(window.DEFAULT_DATA.experiences || [])]; }
    renderExperience();
  }
  async function loadMessages() {
    try { state.messages = await DB.getMessages(); }
    catch (e) { console.warn(e); state.messages = []; }
    renderMessages();
    renderDashboard();
  }
  // ---------- Settings ----------
  function populateSettingsForm() {
    const s = state.settings || {};
    const a = state.about || {};
    const f = $('#settingsForm');
    const set = (name, v) => { const el = f.elements[name]; if (el) el.value = v ?? ''; };
    set('owner_name', s.owner_name);
    set('studio_name', s.studio_name);
    set('accent_color', s.accent_color || '#D1001F');
    set('accent_color_text', s.accent_color || '#D1001F');
    set('default_theme', s.default_theme || 'dark');
    set('logo_url', s.logo_url || '');
    set('profile_image_url', s.profile_image_url || '');
    set('tagline_en', pick(s.tagline, 'en'));
    set('tagline_fr', pick(s.tagline, 'fr'));
    set('tagline_ar', pick(s.tagline, 'ar'));
    set('email', s.email || '');
    set('whatsapp', s.whatsapp || '');
    set('github', s.github || '');
    set('linkedin', s.linkedin || '');
    set('facebook', s.facebook || '');
    set('x_url', s.x_url || '');
    set('behance', s.behance || '');
    set('figma', s.figma || '');
    set('city_en', pick(s.city, 'en'));
    set('city_ar', pick(s.city, 'ar'));
    set('age', s.age || '');
    set('last_update', s.last_update || '');
    set('whatsapp_message_en', pick(s.whatsapp_message, 'en'));
    set('whatsapp_message_ar', pick(s.whatsapp_message, 'ar'));
    set('about_title_en', pick(a.title, 'en'));
    set('about_title_fr', pick(a.title, 'fr'));
    set('about_title_ar', pick(a.title, 'ar'));
    set('about_subtitle_en', pick(a.subtitle, 'en'));
    set('about_subtitle_fr', pick(a.subtitle, 'fr'));
    set('about_subtitle_ar', pick(a.subtitle, 'ar'));
    set('about_body_en', pick(a.body, 'en'));
    set('about_body_fr', pick(a.body, 'fr'));
    set('about_body_ar', pick(a.body, 'ar'));
  }

  function bindActions() {
    // color sync
    const color = document.querySelector('[name="accent_color"]');
    const colorText = document.querySelector('[name="accent_color_text"]');
    color.addEventListener('input', () => { colorText.value = color.value; applyAccentPreview(color.value); });
    colorText.addEventListener('input', () => { if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(colorText.value)) { color.value = colorText.value; applyAccentPreview(colorText.value); } });

    // uploads
    $('#logoFile').addEventListener('change', (e) => handleUpload(e, 'logo_url', 'branding'));
    $('#profileFile').addEventListener('change', (e) => handleUpload(e, 'profile_image_url', 'branding'));

    // settings save
    $('#settingsForm').addEventListener('submit', saveSettings);

    // add buttons
    $('#addProjectBtn').addEventListener('click', () => openProjectModal());
    $('#addServiceBtn').addEventListener('click', () => openServiceModal());
    $('#addTechBtn').addEventListener('click', () => openTechModal());
    $('#addExpBtn').addEventListener('click', () => openExpModal());
    const addDesignBtn = $('#addDesignBtn'); if (addDesignBtn) addDesignBtn.addEventListener('click', () => openDesignModal());
    $('#refreshMessagesBtn').addEventListener('click', loadMessages);
  }

  function applyAccentPreview(color) {
    if (!color) return;
    document.documentElement.style.setProperty('--accent', color);
  }

  async function handleUpload(e, fieldName, folder) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!DB.isConfigured()) { showGlobalStatus('error', 'Configure Supabase first to upload images.'); return; }
    try {
      showGlobalStatus('', 'Uploading image...');
      const url = await DB.uploadImage(file, folder);
      const input = document.querySelector(`[name="${fieldName}"]`);
      if (input) input.value = url;
      showGlobalStatus('success', 'Image uploaded.');
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', 'Upload failed: ' + (err.message || err));
    } finally {
      e.target.value = '';
    }
  }

  async function saveSettings(e) {
    e.preventDefault();
    if (!DB.isConfigured()) { showGlobalStatus('error', 'Supabase is not configured. Set js/config.js first.'); return; }
    const f = $('#settingsForm');
    const g = (name) => (f.elements[name] ? f.elements[name].value.trim() : '');
    const accent = g('accent_color_text') || g('accent_color') || '#D1001F';

    const payload = {
      owner_name: g('owner_name'),
      studio_name: g('studio_name'),
      accent_color: accent,
      default_theme: g('default_theme') || 'dark',
      logo_url: g('logo_url'),
      profile_image_url: g('profile_image_url'),
      email: g('email'),
      whatsapp: g('whatsapp'),
      github: g('github'),
      linkedin: g('linkedin'),
      facebook: g('facebook'),
      x_url: g('x_url'),
      behance: g('behance'),
      figma: g('figma'),
      city: { en: g('city_en'), ar: g('city_ar') },
      age: g('age'),
      last_update: g('last_update'),
      whatsapp_message: { en: g('whatsapp_message_en'), ar: g('whatsapp_message_ar') },
      tagline: { en: g('tagline_en'), fr: g('tagline_fr'), ar: g('tagline_ar') },
    };

    const aboutPayload = {
      key: 'about',
      title: { en: g('about_title_en'), fr: g('about_title_fr'), ar: g('about_title_ar') },
      subtitle: { en: g('about_subtitle_en'), fr: g('about_subtitle_fr'), ar: g('about_subtitle_ar') },
      body: { en: g('about_body_en'), fr: g('about_body_fr'), ar: g('about_body_ar') },
    };

    const btn = $('#saveSettingsBtn');
    btn.disabled = true; btn.textContent = 'Saving...';
    try {
      await DB.upsertSettings(payload);
      await DB.upsertContent(aboutPayload);
      showGlobalStatus('success', 'Settings saved.');
      await loadSettings();
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', 'Save failed: ' + (err.message || err));
    } finally {
      btn.disabled = false; btn.textContent = 'Save settings';
    }
  }

  // ---------- Projects ----------
  function renderProjects() {
    const tb = $('#projectsTbody');
    if (!state.projects.length) { tb.innerHTML = '<tr><td colspan="6" class="muted">No projects yet.</td></tr>'; return; }
    tb.innerHTML = state.projects.map(p => {
      const title = esc(pick(p.title, 'en') || p.slug || 'Untitled');
      return `<tr>
        <td><strong>${title}</strong><div class="muted" style="font-size:12px;">${esc(p.slug || '')}</div></td>
        <td><span class="pill">${esc(p.category || '-')}</span></td>
        <td>${p.featured ? '<span class="pill ok">Yes</span>' : '<span class="pill no">No</span>'}</td>
        <td>${p.published !== false ? '<span class="pill ok">Published</span>' : '<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(p.sort_order ?? 0)}</td>
        <td class="actions">
          <button class="btn-icon" data-edit-project="${esc(p.id)}">Edit</button>
          <button class="btn-icon danger" data-del-project="${esc(p.id)}">Delete</button>
        </td>
      </tr>`;
    }).join('');
    tb.querySelectorAll('[data-edit-project]').forEach(b => b.addEventListener('click', () => {
      const p = state.projects.find(x => String(x.id) === String(b.dataset.editProject));
      if (p) openProjectModal(p);
    }));
    tb.querySelectorAll('[data-del-project]').forEach(b => b.addEventListener('click', () => deleteProject(b.dataset.delProject)));
  }

  function openProjectModal(project) {
    const p = project ? normalizeProject(project) : normalizeProject({ title: {en:'',fr:'',ar:''}, short_description:{en:'',fr:'',ar:''}, full_description:{en:'',fr:'',ar:''}, problem:{en:'',fr:'',ar:''}, solution:{en:'',fr:'',ar:''}, role:{en:'',fr:'',ar:''}, result:{en:'',fr:'',ar:''}, features:[], tech_stack:[], gallery:[], category:'web', featured:false, published:true, sort_order:0 });
    const isEdit = !!project;
    openModal(isEdit ? 'Edit project' : 'Add project', `
      <form id="projectForm" class="stack">
        <div class="form-grid">
          <div class="field"><label>Slug (URL id)</label><input class="input" id="p_slug" value="${esc(p.slug)}" placeholder="my-project"></div>
          <div class="field"><label>Category</label>
            <select class="input" id="p_category">
              ${['web','mobile','software','automation'].map(c => `<option value="${c}" ${p.category===c?'selected':''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Business type</label>
            <select class="input" id="p_business">
              <option value="">— None —</option>
              ${['personal','startup','client','founder'].map(c => `<option value="${c}" ${p.business_type===c?'selected':''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Display type (mockup)</label>
            <select class="input" id="p_type">
              ${['web','mobile'].map(c => `<option value="${c}" ${(p.type || (p.category==='mobile'?'mobile':'web'))===c?'selected':''}>${c === 'mobile' ? 'Mobile (phone frame)' : 'Web/Desktop (laptop frame)'}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Title (EN)</label><input class="input" id="p_title_en" value="${esc(pick(p.title,'en'))}"></div>
          <div class="field"><label>Title (FR)</label><input class="input" id="p_title_fr" value="${esc(pick(p.title,'fr'))}"></div>
          <div class="field full"><label>Title (AR)</label><input class="input" id="p_title_ar" dir="rtl" value="${esc(pick(p.title,'ar'))}"></div>

          <div class="field full"><label>Short description (EN)</label><textarea class="textarea" id="p_short_en" rows="2">${esc(pick(p.short_description,'en'))}</textarea></div>
          <div class="field full"><label>Short description (FR)</label><textarea class="textarea" id="p_short_fr" rows="2">${esc(pick(p.short_description,'fr'))}</textarea></div>
          <div class="field full"><label>Short description (AR)</label><textarea class="textarea" id="p_short_ar" rows="2" dir="rtl">${esc(pick(p.short_description,'ar'))}</textarea></div>

          <div class="field full"><label>Full description (EN)</label><textarea class="textarea" id="p_full_en" rows="4">${esc(pick(p.full_description,'en'))}</textarea></div>
          <div class="field full"><label>Full description (FR)</label><textarea class="textarea" id="p_full_fr" rows="4">${esc(pick(p.full_description,'fr'))}</textarea></div>
          <div class="field full"><label>Full description (AR)</label><textarea class="textarea" id="p_full_ar" rows="4" dir="rtl">${esc(pick(p.full_description,'ar'))}</textarea></div>

          <div class="field full"><label>Problem (EN)</label><textarea class="textarea" id="p_problem_en" rows="2">${esc(pick(p.problem,'en'))}</textarea></div>
          <div class="field full"><label>Problem (FR)</label><textarea class="textarea" id="p_problem_fr" rows="2">${esc(pick(p.problem,'fr'))}</textarea></div>
          <div class="field full"><label>Problem (AR)</label><textarea class="textarea" id="p_problem_ar" rows="2" dir="rtl">${esc(pick(p.problem,'ar'))}</textarea></div>

          <div class="field full"><label>Solution (EN)</label><textarea class="textarea" id="p_solution_en" rows="2">${esc(pick(p.solution,'en'))}</textarea></div>
          <div class="field full"><label>Solution (FR)</label><textarea class="textarea" id="p_solution_fr" rows="2">${esc(pick(p.solution,'fr'))}</textarea></div>
          <div class="field full"><label>Solution (AR)</label><textarea class="textarea" id="p_solution_ar" rows="2" dir="rtl">${esc(pick(p.solution,'ar'))}</textarea></div>

          <div class="field"><label>Role (EN)</label><input class="input" id="p_role_en" value="${esc(pick(p.role,'en'))}"></div>
          <div class="field"><label>Role (FR)</label><input class="input" id="p_role_fr" value="${esc(pick(p.role,'fr'))}"></div>
          <div class="field full"><label>Role (AR)</label><input class="input" id="p_role_ar" dir="rtl" value="${esc(pick(p.role,'ar'))}"></div>

          <div class="field full"><label>Features (one per line)</label><textarea class="textarea" id="p_features" rows="4" placeholder="Feature 1\nFeature 2">${esc((p.features||[]).join('\n'))}</textarea></div>
          <div class="field full"><label>Tech stack (comma separated)</label><input class="input" id="p_stack" value="${esc((p.tech_stack||[]).join(', '))}" placeholder="Flutter, Firebase, Supabase"></div>

          <div class="field full"><label>Image URL (cover)</label><div class="upload-row"><input class="input" id="p_image_url" value="${esc(p.image_url)}" placeholder="https://..."><input type="file" id="p_image_file" accept="image/*" class="file-input"><label for="p_image_file" class="btn btn-outline btn-sm">Upload</label></div></div>
          <div class="field"><label>Desktop preview image URL</label><input class="input" id="p_desktop" value="${esc(p.desktop_image||'')}" placeholder="https://... (laptop)"></div>
          <div class="field"><label>Mobile preview image URL</label><input class="input" id="p_mobile" value="${esc(p.mobile_image||'')}" placeholder="https://... (phone)"></div>
          <div class="field"><label>Live URL</label><input class="input" id="p_live" value="${esc(p.live_url)}" placeholder="https://..."></div>
          <div class="field"><label>GitHub URL</label><input class="input" id="p_github" value="${esc(p.github_url)}" placeholder="https://github.com/..."></div>

          <div class="field full"><label>Result / outcome (EN)</label><textarea class="textarea" id="p_result_en" rows="2">${esc(pick(p.result,'en'))}</textarea></div>
          <div class="field full"><label>Result / outcome (FR)</label><textarea class="textarea" id="p_result_fr" rows="2">${esc(pick(p.result,'fr'))}</textarea></div>
          <div class="field full"><label>Result / outcome (AR)</label><textarea class="textarea" id="p_result_ar" rows="2" dir="rtl">${esc(pick(p.result,'ar'))}</textarea></div>

          <div class="field"><label>Sort order</label><input class="input" id="p_sort" type="number" value="${esc(p.sort_order ?? 0)}"></div>
          <div class="field" style="display:flex; gap:18px; align-items:flex-end; flex-wrap:wrap;">
            <label style="display:flex; gap:8px; align-items:center; margin:0;"><input type="checkbox" id="p_featured" ${p.featured?'checked':''}> Featured (home)</label>
            <label style="display:flex; gap:8px; align-items:center; margin:0;"><input type="checkbox" id="p_published" ${p.published!==false?'checked':''}> Published</label>
          </div>
        </div>
        <div id="p_status" class="form-status"></div>
      </form>
    `, `
      <button class="btn btn-outline" id="p_cancel">Cancel</button>
      <button class="btn btn-primary" id="p_save">${isEdit ? 'Save changes' : 'Create project'}</button>
    `);

    $('#p_cancel').addEventListener('click', closeModal);
    $('#p_image_file').addEventListener('change', (e) => handleUploadToInput(e, 'p_image_url', 'projects'));
    $('#p_save').addEventListener('click', async () => {
      const status = $('#p_status');
      const slug = val('p_slug').trim() || slugify(val('p_title_en') || val('p_title_fr') || 'project');
      const payload = {
        slug,
        category: val('p_category'),
        type: val('p_type') || 'web',
        title: { en: val('p_title_en').trim(), fr: val('p_title_fr').trim(), ar: val('p_title_ar').trim() },
        short_description: { en: val('p_short_en').trim(), fr: val('p_short_fr').trim(), ar: val('p_short_ar').trim() },
        full_description: { en: val('p_full_en').trim(), fr: val('p_full_fr').trim(), ar: val('p_full_ar').trim() },
        problem: { en: val('p_problem_en').trim(), fr: val('p_problem_fr').trim(), ar: val('p_problem_ar').trim() },
        solution: { en: val('p_solution_en').trim(), fr: val('p_solution_fr').trim(), ar: val('p_solution_ar').trim() },
        role: { en: val('p_role_en').trim(), fr: val('p_role_fr').trim(), ar: val('p_role_ar').trim() },
        result: { en: val('p_result_en').trim(), fr: val('p_result_fr').trim(), ar: val('p_result_ar').trim() },
        features: val('p_features').split('\n').map(s => s.trim()).filter(Boolean),
        tech_stack: val('p_stack').split(',').map(s => s.trim()).filter(Boolean),
        image_url: val('p_image_url').trim(),
        business_type: val('p_business').trim(),
        desktop_image: val('p_desktop').trim(),
        mobile_image: val('p_mobile').trim(),
        gallery: val('p_gallery').split('\n').map(s => s.trim()).filter(Boolean),
        live_url: val('p_live').trim(),
        github_url: val('p_github').trim(),
        sort_order: Number(val('p_sort') || 0),
        featured: checked('p_featured'),
        published: checked('p_published'),
      };
      if (!payload.title.en && !payload.title.fr && !payload.title.ar) { status.className='form-status show error'; status.textContent='Title is required (at least one language).'; return; }
      if (!DB.isConfigured()) { status.className='form-status show error'; status.textContent='Supabase is not configured.'; return; }
      $('#p_save').disabled = true;
      try {
        if (isEdit) await DB.update('projects', project.id, payload);
        else await DB.insert('projects', payload);
        closeModal();
        showGlobalStatus('success', isEdit ? 'Project updated.' : 'Project created.');
        await loadProjects(); renderDashboard();
      } catch (err) {
        console.error(err);
        status.className='form-status show error'; status.textContent = 'Save failed: ' + (err.message || err);
      } finally { $('#p_save').disabled = false; }
    });
  }

  async function deleteProject(id) {
    const p = state.projects.find(x => String(x.id) === String(id));
    if (!confirmDialog(`Delete project "${pick(p?.title,'en') || p?.slug || id}"? This cannot be undone.`)) return;
    try { await DB.remove('projects', id); showGlobalStatus('success','Project deleted.'); await loadProjects(); renderDashboard(); }
    catch (err) { console.error(err); showGlobalStatus('error','Delete failed: ' + (err.message||err)); }
  }
  function slugify(s) {
    return String(s || '').toLowerCase().trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || ('project-' + Date.now());
  }

  async function handleUploadToInput(e, inputId, folder) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!DB.isConfigured()) { showGlobalStatus('error', 'Configure Supabase first to upload images.'); return; }
    try {
      showGlobalStatus('', 'Uploading image...');
      const url = await DB.uploadImage(file, folder);
      const input = document.getElementById(inputId);
      if (input) input.value = url;
      showGlobalStatus('success', 'Image uploaded.');
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', 'Upload failed: ' + (err.message || err));
    } finally { e.target.value = ''; }
  }

  // ---------- Services ----------
  function renderServices() {
    const tb = $('#servicesTbody');
    if (!state.services.length) { tb.innerHTML = '<tr><td colspan="5" class="muted">No services yet.</td></tr>'; return; }
    tb.innerHTML = state.services.map(s => `
      <tr>
        <td><strong>${esc(pick(s.title,'en') || 'Untitled')}</strong><div class="muted" style="font-size:12px;">${esc(pick(s.description,'en').slice(0,70))}${pick(s.description,'en').length>70?'…':''}</div></td>
        <td><span class="pill">${esc(s.icon || 'code')}</span></td>
        <td>${s.published !== false ? '<span class="pill ok">Published</span>' : '<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(s.sort_order ?? 0)}</td>
        <td class="actions">
          <button class="btn-icon" data-edit-service="${esc(s.id)}">Edit</button>
          <button class="btn-icon danger" data-del-service="${esc(s.id)}">Delete</button>
        </td>
      </tr>`).join('');
    tb.querySelectorAll('[data-edit-service]').forEach(b => b.addEventListener('click', () => {
      const s = state.services.find(x => String(x.id) === String(b.dataset.editService)); if (s) openServiceModal(s);
    }));
    tb.querySelectorAll('[data-del-service]').forEach(b => b.addEventListener('click', () => deleteRow('services', b.dataset.delService, 'service', loadServices)));
  }

  function openServiceModal(item) {
    const s = item || { title:{en:'',fr:'',ar:''}, description:{en:'',fr:'',ar:''}, icon:'code', published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit service' : 'Add service', `
      <div class="form-grid">
        <div class="field"><label>Icon</label>
          <select class="input" id="s_icon">${['code','smartphone','layers','bot','palette'].map(i=>`<option value="${i}" ${s.icon===i?'selected':''}>${i}</option>`).join('')}</select>
        </div>
        <div class="field"><label>Sort order</label><input class="input" id="s_sort" type="number" value="${esc(s.sort_order ?? 0)}"></div>
        <div class="field"><label>Title (EN)</label><input class="input" id="s_title_en" value="${esc(pick(s.title,'en'))}"></div>
        <div class="field"><label>Title (FR)</label><input class="input" id="s_title_fr" value="${esc(pick(s.title,'fr'))}"></div>
        <div class="field full"><label>Title (AR)</label><input class="input" id="s_title_ar" dir="rtl" value="${esc(pick(s.title,'ar'))}"></div>
        <div class="field full"><label>Description (EN)</label><textarea class="textarea" id="s_desc_en" rows="3">${esc(pick(s.description,'en'))}</textarea></div>
        <div class="field full"><label>Description (FR)</label><textarea class="textarea" id="s_desc_fr" rows="3">${esc(pick(s.description,'fr'))}</textarea></div>
        <div class="field full"><label>Description (AR)</label><textarea class="textarea" id="s_desc_ar" rows="3" dir="rtl">${esc(pick(s.description,'ar'))}</textarea></div>
        <div class="field"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="s_published" ${s.published!==false?'checked':''}> Published</label></div>
      </div>
      <div id="s_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="s_cancel">Cancel</button><button class="btn btn-primary" id="s_save">Save</button>`);
    $('#s_cancel').addEventListener('click', closeModal);
    $('#s_save').addEventListener('click', async () => {
      const payload = {
        icon: val('s_icon'), sort_order: Number(val('s_sort')||0), published: checked('s_published'),
        title: {en:val('s_title_en').trim(), fr:val('s_title_fr').trim(), ar:val('s_title_ar').trim()},
        description: {en:val('s_desc_en').trim(), fr:val('s_desc_fr').trim(), ar:val('s_desc_ar').trim()},
      };
      await saveSimple('services', item, payload, 's_status', 's_save', loadServices);
    });
  }

  // ---------- Technologies ----------
  function renderTech() {
    const tb = $('#techTbody');
    if (!state.technologies.length) { tb.innerHTML = '<tr><td colspan="5" class="muted">No technologies yet.</td></tr>'; return; }
    tb.innerHTML = state.technologies.map(t => `
      <tr>
        <td><strong>${esc(t.name || '')}</strong></td>
        <td><span class="pill">${esc(t.category || '-')}</span></td>
        <td>${t.published !== false ? '<span class="pill ok">Published</span>' : '<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(t.sort_order ?? 0)}</td>
        <td class="actions">
          <button class="btn-icon" data-edit-tech="${esc(t.id)}">Edit</button>
          <button class="btn-icon danger" data-del-tech="${esc(t.id)}">Delete</button>
        </td>
      </tr>`).join('');
    tb.querySelectorAll('[data-edit-tech]').forEach(b => b.addEventListener('click', () => {
      const t = state.technologies.find(x => String(x.id) === String(b.dataset.editTech)); if (t) openTechModal(t);
    }));
    tb.querySelectorAll('[data-del-tech]').forEach(b => b.addEventListener('click', () => deleteRow('technologies', b.dataset.delTech, 'technology', loadTech)));
  }

  function openTechModal(item) {
    const t = item || { name:'', category:'Frontend', icon:'', published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit technology' : 'Add technology', `
      <div class="form-grid">
        <div class="field"><label>Name</label><input class="input" id="t_name" value="${esc(t.name||'')}" placeholder="React"></div>
        <div class="field"><label>Group (frontend / backend / database / design)</label><input class="input" id="t_category" value="${esc(t.category||'')}" placeholder="frontend"></div>
        <div class="field"><label>Sort order</label><input class="input" id="t_sort" type="number" value="${esc(t.sort_order ?? 0)}"></div>
        <div class="field" style="display:flex; align-items:flex-end;"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="t_published" ${t.published!==false?'checked':''}> Published</label></div>
      </div>
      <div id="t_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="t_cancel">Cancel</button><button class="btn btn-primary" id="t_save">Save</button>`);
    $('#t_cancel').addEventListener('click', closeModal);
    $('#t_save').addEventListener('click', async () => {
      const payload = { name: val('t_name').trim(), category: val('t_category').trim(), sort_order: Number(val('t_sort')||0), published: checked('t_published') };
      if (!payload.name) { const s=$('#t_status'); s.className='form-status show error'; s.textContent='Name is required.'; return; }
      await saveSimple('technologies', item, payload, 't_status', 't_save', loadTech);
    });
  }

  // ---------- Experience ----------
  function renderExperience() {
    const tb = $('#expTbody');
    if (!state.experiences.length) { tb.innerHTML = '<tr><td colspan="5" class="muted">No experience entries yet.</td></tr>'; return; }
    tb.innerHTML = state.experiences.map(x => `
      <tr>
        <td><span class="pill">${esc(x.year || '-')}</span></td>
        <td><strong>${esc(pick(x.title,'en') || 'Untitled')}</strong><div class="muted" style="font-size:12px;">${esc(pick(x.place,'en'))}</div></td>
        <td>${x.published !== false ? '<span class="pill ok">Published</span>' : '<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(x.sort_order ?? 0)}</td>
        <td class="actions">
          <button class="btn-icon" data-edit-exp="${esc(x.id)}">Edit</button>
          <button class="btn-icon danger" data-del-exp="${esc(x.id)}">Delete</button>
        </td>
      </tr>`).join('');
    tb.querySelectorAll('[data-edit-exp]').forEach(b => b.addEventListener('click', () => {
      const x = state.experiences.find(i => String(i.id) === String(b.dataset.editExp)); if (x) openExpModal(x);
    }));
    tb.querySelectorAll('[data-del-exp]').forEach(b => b.addEventListener('click', () => deleteRow('experiences', b.dataset.delExp, 'experience entry', loadExperience)));
  }

  function openExpModal(item) {
    const x = item || { year:'', title:{en:'',fr:'',ar:''}, place:{en:'',fr:'',ar:''}, description:{en:'',fr:'',ar:''}, published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit experience' : 'Add experience', `
      <div class="form-grid">
        <div class="field"><label>Year / period</label><input class="input" id="e_year" value="${esc(x.year||'')}" placeholder="2024 - Present"></div>
        <div class="field"><label>Sort order</label><input class="input" id="e_sort" type="number" value="${esc(x.sort_order ?? 0)}"></div>
        <div class="field"><label>Title (EN)</label><input class="input" id="e_title_en" value="${esc(pick(x.title,'en'))}"></div>
        <div class="field"><label>Title (FR)</label><input class="input" id="e_title_fr" value="${esc(pick(x.title,'fr'))}"></div>
        <div class="field full"><label>Title (AR)</label><input class="input" id="e_title_ar" dir="rtl" value="${esc(pick(x.title,'ar'))}"></div>
        <div class="field"><label>Place (EN)</label><input class="input" id="e_place_en" value="${esc(pick(x.place,'en'))}"></div>
        <div class="field"><label>Place (FR)</label><input class="input" id="e_place_fr" value="${esc(pick(x.place,'fr'))}"></div>
        <div class="field full"><label>Place (AR)</label><input class="input" id="e_place_ar" dir="rtl" value="${esc(pick(x.place,'ar'))}"></div>
        <div class="field full"><label>Description (EN)</label><textarea class="textarea" id="e_desc_en" rows="3">${esc(pick(x.description,'en'))}</textarea></div>
        <div class="field full"><label>Description (FR)</label><textarea class="textarea" id="e_desc_fr" rows="3">${esc(pick(x.description,'fr'))}</textarea></div>
        <div class="field full"><label>Description (AR)</label><textarea class="textarea" id="e_desc_ar" rows="3" dir="rtl">${esc(pick(x.description,'ar'))}</textarea></div>
        <div class="field full"><label>Skill tags (comma separated)</label><input class="input" id="e_tags" value="${esc(Array.isArray(x.tags) ? x.tags.join(', ') : (x.tags || ''))}" placeholder="React, Figma, APIs"></div>
        <div class="field"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="e_published" ${x.published!==false?'checked':''}> Published</label></div>
      </div>
      <div id="e_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="e_cancel">Cancel</button><button class="btn btn-primary" id="e_save">Save</button>`);
    $('#e_cancel').addEventListener('click', closeModal);
    $('#e_save').addEventListener('click', async () => {
      const payload = {
        year: val('e_year').trim(), sort_order: Number(val('e_sort')||0), published: checked('e_published'),
        title: {en:val('e_title_en').trim(), fr:val('e_title_fr').trim(), ar:val('e_title_ar').trim()},
        place: {en:val('e_place_en').trim(), fr:val('e_place_fr').trim(), ar:val('e_place_ar').trim()},
        description: {en:val('e_desc_en').trim(), fr:val('e_desc_fr').trim(), ar:val('e_desc_ar').trim()},
        tags: val('e_tags').split(',').map(v => v.trim()).filter(Boolean),
      };
      await saveSimple('experiences', item, payload, 'e_status', 'e_save', loadExperience);
    });
  }

  // ---------- Generic save/delete ----------
  async function saveSimple(table, item, payload, statusId, btnId, reloadFn) {
    if (!DB.isConfigured()) { const s=$('#'+statusId); s.className='form-status show error'; s.textContent='Supabase is not configured.'; return; }
    const btn = $('#'+btnId); btn.disabled = true;
    try {
      if (item && item.id) await DB.update(table, item.id, payload);
      else await DB.insert(table, payload);
      closeModal();
      showGlobalStatus('success', 'Saved.');
      await reloadFn(); renderDashboard();
    } catch (err) {
      console.error(err);
      const s=$('#'+statusId); s.className='form-status show error'; s.textContent = 'Save failed: ' + (err.message || err);
    } finally { btn.disabled = false; }
  }

  async function deleteRow(table, id, label, reloadFn) {
    if (!confirmDialog(`Delete this ${label}? This cannot be undone.`)) return;
    try { await DB.remove(table, id); showGlobalStatus('success', 'Deleted.'); await reloadFn(); renderDashboard(); }
    catch (err) { console.error(err); showGlobalStatus('error', 'Delete failed: ' + (err.message||err)); }
  }
  // ---------- Designs ----------
  async function loadDesigns() {
    try { state.designs = await DB.getAll('designs', { publishedOnly: false, orderBy: 'sort_order', asc: true }); }
    catch (e) { console.warn(e); state.designs = [...((window.DEFAULT_DATA && window.DEFAULT_DATA.designs) || [])]; }
    renderDesigns();
  }
  function renderDesigns() {
    const tb = $('#designsTbody'); if (!tb) return;
    if (!state.designs.length) { tb.innerHTML = '<tr><td colspan="5" class="muted">No designs yet.</td></tr>'; return; }
    tb.innerHTML = state.designs.map(d => `
      <tr>
        <td><strong>${esc(pick(d.title,'en') || 'Untitled')}</strong></td>
        <td><span class="pill">${esc(d.category || '-')}</span></td>
        <td>${d.published !== false ? '<span class="pill ok">Published</span>' : '<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(d.sort_order ?? 0)}</td>
        <td class="actions">
          <button class="btn-icon" data-edit-design="${esc(d.id)}">Edit</button>
          <button class="btn-icon danger" data-del-design="${esc(d.id)}">Delete</button>
        </td>
      </tr>`).join('');
    tb.querySelectorAll('[data-edit-design]').forEach(b => b.addEventListener('click', () => {
      const d = state.designs.find(x => String(x.id) === String(b.dataset.editDesign)); if (d) openDesignModal(d);
    }));
    tb.querySelectorAll('[data-del-design]').forEach(b => b.addEventListener('click', () => deleteRow('designs', b.dataset.delDesign, 'design', loadDesigns)));
  }
  function openDesignModal(item) {
    const d = item || { title:{en:'',fr:'',ar:''}, description:{en:'',fr:'',ar:''}, image_url:'', category:'ui', published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit design' : 'Add design', `
      <div class="form-grid">
        <div class="field"><label>Category</label><input class="input" id="d_category" value="${esc(d.category||'ui')}" placeholder="web / mobile / ui"></div>
        <div class="field"><label>Sort order</label><input class="input" id="d_sort" type="number" value="${esc(d.sort_order ?? 0)}"></div>
        <div class="field"><label>Title (EN)</label><input class="input" id="d_title_en" value="${esc(pick(d.title,'en'))}"></div>
        <div class="field"><label>Title (FR)</label><input class="input" id="d_title_fr" value="${esc(pick(d.title,'fr'))}"></div>
        <div class="field full"><label>Title (AR)</label><input class="input" id="d_title_ar" dir="rtl" value="${esc(pick(d.title,'ar'))}"></div>
        <div class="field full"><label>Description (EN)</label><textarea class="textarea" id="d_desc_en" rows="2">${esc(pick(d.description,'en'))}</textarea></div>
        <div class="field full"><label>Description (FR)</label><textarea class="textarea" id="d_desc_fr" rows="2">${esc(pick(d.description,'fr'))}</textarea></div>
        <div class="field full"><label>Description (AR)</label><textarea class="textarea" id="d_desc_ar" rows="2" dir="rtl">${esc(pick(d.description,'ar'))}</textarea></div>
        <div class="field full"><label>Image URL (cover)</label><div class="upload-row"><input class="input" id="d_image_url" value="${esc(d.image_url||d.image||'')}" placeholder="https://..."><input type="file" id="d_image_file" accept="image/*" class="file-input"><label for="d_image_file" class="btn btn-outline btn-sm">Upload</label></div></div>
        <div class="field"><label>Presentation</label><select class="input" id="d_presentation"><option value="mobile" ${d.presentation!=='web'?'selected':''}>Mobile Presentation</option><option value="web" ${d.presentation==='web'?'selected':''}>Web &amp; Brand Presentation</option></select></div>
        <div class="field"><label>Role (EN)</label><input class="input" id="d_role_en" value="${esc(pick(d.role,'en'))}"></div>
        <div class="field full"><label>Role (AR)</label><input class="input" id="d_role_ar" dir="rtl" value="${esc(pick(d.role,'ar'))}"></div>
        <div class="field"><label>Target (EN)</label><input class="input" id="d_target_en" value="${esc(pick(d.target,'en'))}"></div>
        <div class="field full"><label>Target (AR)</label><input class="input" id="d_target_ar" dir="rtl" value="${esc(pick(d.target,'ar'))}"></div>
        <div class="field"><label>Behance URL</label><input class="input" id="d_behance" value="${esc(d.behance_url||'')}" placeholder="https://behance.net/..."></div>
        <div class="field"><label>Figma URL</label><input class="input" id="d_figma" value="${esc(d.figma_url||'')}" placeholder="https://figma.com/..."></div>
        <div class="field"><label>LinkedIn post URL</label><input class="input" id="d_linkedin" value="${esc(d.linkedin_url||'')}" placeholder="https://linkedin.com/..."></div>
        <div class="field"><label>Showcase image — left</label><input class="input" id="d_img_left" value="${esc(d.image_left||'')}" placeholder="https://..."></div>
        <div class="field"><label>Showcase image — center</label><input class="input" id="d_img_center" value="${esc(d.image_center||'')}" placeholder="https://..."></div>
        <div class="field"><label>Showcase image — right</label><input class="input" id="d_img_right" value="${esc(d.image_right||'')}" placeholder="https://..."></div>
        <div class="field"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="d_published" ${d.published!==false?'checked':''}> Published</label></div>
      </div>
      <div id="d_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="d_cancel">Cancel</button><button class="btn btn-primary" id="d_save">Save</button>`);
    $('#d_cancel').addEventListener('click', closeModal);
    $('#d_image_file').addEventListener('change', (e) => handleUploadToInput(e, 'd_image_url', 'designs'));
    $('#d_save').addEventListener('click', async () => {
      const payload = {
        category: val('d_category').trim() || 'ui',
        sort_order: Number(val('d_sort')||0),
        published: checked('d_published'),
        image_url: val('d_image_url').trim(),
        presentation: val('d_presentation').trim() || 'mobile',
        role: {en:val('d_role_en').trim(), ar:val('d_role_ar').trim()},
        target: {en:val('d_target_en').trim(), ar:val('d_target_ar').trim()},
        behance_url: val('d_behance').trim(),
        figma_url: val('d_figma').trim(),
        linkedin_url: val('d_linkedin').trim(),
        image_left: val('d_img_left').trim(),
        image_center: val('d_img_center').trim(),
        image_right: val('d_img_right').trim(),
        title: {en:val('d_title_en').trim(), fr:val('d_title_fr').trim(), ar:val('d_title_ar').trim()},
        description: {en:val('d_desc_en').trim(), fr:val('d_desc_fr').trim(), ar:val('d_desc_ar').trim()},
      };
      await saveSimple('designs', item, payload, 'd_status', 'd_save', loadDesigns);
    });
  }

  // ---------- Messages ----------
  function renderMessages() {
    const tb = $('#messagesTbody');
    if (!state.messages.length) { tb.innerHTML = '<tr><td colspan="6" class="muted">No messages yet. Messages from the contact form will appear here.</td></tr>'; return; }
    tb.innerHTML = state.messages.map(m => {
      const subj = (m.subject || '(no subject)');
      return `<tr>
        <td style="white-space:nowrap;">${esc(fmtDate(m.created_at))}</td>
        <td><strong>${esc(m.name || '-')}</strong></td>
        <td><a href="mailto:${esc(m.email||'')}" style="color:var(--accent);">${esc(m.email || '-')}</a></td>
        <td>${esc(subj.length > 40 ? subj.slice(0,40)+'…' : subj)}</td>
        <td>${m.is_read ? '<span class="pill">Read</span>' : '<span class="pill warn">New</span>'}</td>
        <td class="actions">
          <button class="btn-icon" data-view-msg="${esc(m.id)}">View</button>
          <button class="btn-icon danger" data-del-msg="${esc(m.id)}">Delete</button>
        </td>
      </tr>`;
    }).join('');
    tb.querySelectorAll('[data-view-msg]').forEach(b => b.addEventListener('click', () => {
      const m = state.messages.find(x => String(x.id) === String(b.dataset.viewMsg)); if (m) openMessage(m);
    }));
    tb.querySelectorAll('[data-del-msg]').forEach(b => b.addEventListener('click', () => deleteMessage(b.dataset.delMsg)));
  }

  async function openMessage(m) {
    openModal('Message', `
      <div class="msg-detail">
        <div class="msg-meta">
          <div class="k">From</div><div><strong>${esc(m.name || '-')}</strong></div>
          <div class="k">Email</div><div><a href="mailto:${esc(m.email||'')}" style="color:var(--accent);">${esc(m.email||'-')}</a></div>
          <div class="k">Phone</div><div>${m.phone ? esc(m.phone) : '<span class="muted">-</span>'}</div>
          <div class="k">Subject</div><div>${esc(m.subject || '(no subject)')}</div>
          <div class="k">Date</div><div>${esc(fmtDate(m.created_at))}</div>
        </div>
        <div>
          <div class="k muted" style="font-size:13px; margin-bottom:8px;">Message</div>
          <div class="msg-body">${esc(m.message || '')}</div>
        </div>
      </div>
    `, `
      <a class="btn btn-outline" href="mailto:${esc(m.email||'')}?subject=${encodeURIComponent('Re: ' + (m.subject || 'Your message'))}">Reply by email</a>
      ${m.is_read ? '' : '<button class="btn btn-primary" id="markReadBtn">Mark as read</button>'}
      <button class="btn btn-outline" id="closeMsgBtn">Close</button>
    `);
    $('#closeMsgBtn').addEventListener('click', closeModal);
    const mark = $('#markReadBtn');
    if (mark) mark.addEventListener('click', async () => {
      mark.disabled = true;
      try { await DB.markMessageRead(m.id, true); closeModal(); await loadMessages(); showGlobalStatus('success','Marked as read.'); }
      catch (err) { console.error(err); showGlobalStatus('error','Failed: '+(err.message||err)); }
    });
    if (!m.is_read) {
      try { await DB.markMessageRead(m.id, true); m.is_read = true; renderMessages(); renderDashboard(); } catch(e) { /* ignore */ }
    }
  }

  async function deleteMessage(id) {
    if (!confirmDialog('Delete this message?')) return;
    try { await DB.remove('messages', id); showGlobalStatus('success','Message deleted.'); await loadMessages(); }
    catch (err) { console.error(err); showGlobalStatus('error','Delete failed: '+(err.message||err)); }
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', init);
})();
