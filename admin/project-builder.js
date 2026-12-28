/* ==========================================
   Red1 Studio — Admin Project Builder
   Data-driven mockup settings + preview, case-study section builder,
   gallery manager and extended project links.
   Writes are performed by admin.js auto-save (blocked in preview mode).
   ========================================== */
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const clean = (s) => String(s ?? '').trim();
  const uid = () => 's' + Math.random().toString(36).slice(2, 9);
  const FIXED_KEYS = ['overview', 'challenge', 'solution', 'features', 'showcase', 'video', 'tech', 'role', 'outcome', 'links', 'cta'];
  const FIXED_LABELS = {
    overview: 'نظرة عامة / الترويسة', challenge: 'التحدي / المشكلة', solution: 'الحل', features: 'المميزات الأساسية',
    showcase: 'عرض النماذج', video: 'الفيديو', tech: 'التقنيات', role: 'دوري',
    outcome: 'النتائج', links: 'روابط المشروع', cta: 'دعوة للتعاون'
  };
  const TYPES = [
    ['auto', 'تلقائي (حسب نوع المشروع)'], ['browser', 'متصفح مكتبي'], ['laptop', 'حاسوب محمول'],
    ['phone', 'هاتف ذكي'], ['tablet', 'جهاز لوحي'], ['combined', 'حاسوب + هاتف معًا'], ['custom', 'عرض مخصص للقطة']
  ];
  const LANG = ['ar', 'en', 'fr'];

  function mount(opts) {
    const root = typeof opts.mount === 'string' ? document.getElementById(opts.mount) : opts.mount;
    if (!root) return { collect: () => ({}) };
    const p = opts.project || {};
    const s = (p.mockup_settings && typeof p.mockup_settings === 'object' && !Array.isArray(p.mockup_settings)) ? p.mockup_settings : {};
    const notify = () => { if (opts.onChange) opts.onChange(); };
    const confirmDelete = opts.confirmDelete || (() => Promise.resolve(true));

    const state = {
      settings: {
        type: TYPES.some(x => x[0] === s.type) ? s.type : 'auto',
        frame: ['auto', 'browser', 'laptop', 'phone', 'tablet', 'combined', 'none'].includes(s.frame) ? s.frame : 'auto',
        background_type: ['default', 'color', 'gradient', 'image'].includes(s.background_type) ? s.background_type : 'default',
        background_value: clean(s.background_value || ''),
        bg_color: clean(s.bg_color || ''),
        device_size: ['sm', 'md', 'lg'].includes(s.device_size) ? s.device_size : 'md',
        device_position: ['center', 'left', 'right', 'offset'].includes(s.device_position) ? s.device_position : 'center',
        fit: ['contain', 'cover'].includes(s.fit) ? s.fit : 'contain',
        gallery_layout: ['coverflow', 'grid', 'editorial', 'mosaic'].includes(s.gallery_layout) ? s.gallery_layout : 'coverflow',
        detail_hero_image: clean(s.detail_hero_image || ''),
        mockup_image: clean(s.mockup_image || ''),
        scenes: Array.isArray(s.scenes) ? s.scenes.slice() : [],
        scene_devices: Array.isArray(s.scene_devices) ? s.scene_devices.slice() : [],
        // Preserve the projects-list display choice (owned by the admin
        // selector in admin.js); collect() rebuilds mockup_settings from
        // this state, so dropping it here would erase the saved mode.
        ...(['auto', 'laptop-phone', 'laptop', 'phone', 'three-phones', 'dual-laptop', 'flat', 'collage'].includes(s.list_display_mode)
          ? { list_display_mode: s.list_display_mode } : {})
      },
      showcase: (Array.isArray(p.showcase_screens) ? p.showcase_screens : []).map(normShowcase).filter(x => x.url),
      gallery: (Array.isArray(p.gallery_items) ? p.gallery_items : []).map(normGalleryItem).sort((a,b)=>a.order-b.order),
      sections: (Array.isArray(p.sections_config) ? p.sections_config : []).map(normSection),
      order: Array.isArray(p.sections_order) && p.sections_order.length ? p.sections_order.slice() : FIXED_KEYS.slice(),
      visibility: (p.sections_visibility && typeof p.sections_visibility === 'object') ? { ...p.sections_visibility } : {},
      links: (Array.isArray(p.custom_links) ? p.custom_links : []).map(normLink),
      app_store_url: p.app_store_url || '',
      play_store_url: p.play_store_url || ''
    };
    let activeTab = 'mockup';

    function normShowcase(x) {
      if (typeof x === 'string') return { url: x, category: { ar: '', en: '', fr: '' }, caption: { ar: '', en: '', fr: '' }, frame: 'auto', fit: '', size: '', position: '' };
      const obj = x || {};
      const langObj = (v) => (v && typeof v === 'object') ? { ar: v.ar || '', en: v.en || '', fr: v.fr || '' } : { ar: String(v || ''), en: '', fr: '' };
      return {
        url: clean(obj.url || obj.image || obj.src || ''),
        category: langObj(obj.category), caption: langObj(obj.caption || obj.title),
        frame: obj.frame || obj.device || 'auto', fit: obj.fit || '', size: obj.size || '', position: obj.position || ''
      };
    }
    function normGalleryItem(x) {
      const o = (x && typeof x === 'object') ? x : { url: String(x || '') };
      const cap = (o.caption && typeof o.caption === 'object') ? o.caption : { ar: String(o.caption || ''), en: '', fr: '' };
      return { url: clean(o.url || o.image || ''), caption: { ar: cap.ar || '', en: cap.en || '', fr: cap.fr || '' }, is_main: !!o.is_main, order: Number(o.order || 0) };
    }
    function normSection(x) {
      const o = x || {};
      const t = (o.title && typeof o.title === 'object') ? o.title : { ar: String(o.title || ''), en: '', fr: '' };
      const b = (o.body && typeof o.body === 'object') ? o.body : { ar: String(o.body || ''), en: '', fr: '' };
      return { id: clean(o.id) || uid(), title: { ar: t.ar || '', en: t.en || '', fr: t.fr || '' }, body: { ar: b.ar || '', en: b.en || '', fr: b.fr || '' }, visible: o.visible !== false, order: Number(o.order || 0) };
    }
    function normLink(x) {
      const o = x || {};
      const l = (o.label && typeof o.label === 'object') ? o.label : { ar: String(o.label || ''), en: '', fr: '' };
      return { type: clean(o.type || 'custom'), label: { ar: l.ar || '', en: l.en || '', fr: l.fr || '' }, url: clean(o.url || '') };
    }

    const imagePool = () => Array.from(new Set([
        ...(typeof opts.getExternalImages === 'function' ? (opts.getExternalImages() || []) : []),
        ...(Array.isArray(p.cover_images) ? p.cover_images : []),
        clean(p.image_url || p.image || ''),
        ...(Array.isArray(p.gallery) ? p.gallery : []),
        ...(Array.isArray(p.solution_images) ? p.solution_images : []),
        ...state.showcase.map(x => x.url),
        ...state.gallery.map(x => x.url),
        clean(state.settings.detail_hero_image),
        clean(state.settings.mockup_image)
      ].map(clean).filter(x => /^https?:\/\//i.test(x))));

    function frameMarkup(frame, url, fit) {
      const im = url ? `<img src="${esc(url)}" alt="" class="cs-frame-img fit-${fit || state.settings.fit}">` : '<div class="cs-screen-empty">معاينة</div>';
      if (frame === 'browser') return `<div class="cs-browser"><div class="cs-browser-bar"><div class="cs-browser-dots"><span></span><span></span><span></span></div><div class="cs-browser-url">red1studio-portfolio.vercel.app</div></div><div class="cs-browser-screen">${im}</div></div>`;
      if (frame === 'laptop') return `<div class="cs-laptop"><div class="cs-laptop-lid"><span class="cs-laptop-cam"></span><div class="cs-laptop-screen">${im}</div></div><div class="cs-laptop-base"><span></span></div></div>`;
      if (frame === 'tablet') return `<div class="cs-tablet"><span class="cs-tablet-cam"></span><div class="cs-tablet-screen">${im}</div></div>`;
      if (frame === 'phone') return `<div class="cs-phone"><span class="cs-phone-island"></span><div class="cs-phone-screen">${im}</div></div>`;
      return `<div class="cs-custom-frame">${im}</div>`;
    }

    function previewHtml() {
      const pool = imagePool();
      const st = state.settings;
      const first = clean(st.mockup_image) || pool[0] || '';
      const second = pool.find(u => u !== first) || first;
      const frame = st.type === 'auto' ? (p.type === 'mobile' || p.cover_display_mode === 'phone' ? 'phone' : 'browser')
        : ({ browser: 'browser', laptop: 'laptop', phone: 'phone', tablet: 'tablet', combined: 'combined', custom: 'none' }[st.type] || 'browser');
      const devices = st.scene_devices.filter(d => clean(d.image || d.url));
      const style = [];
      if (st.background_type === 'color' && st.bg_color) style.push(`background:${esc(st.bg_color)}`);
      if (st.background_type === 'gradient' && st.background_value) style.push(`background:${esc(st.background_value)}`);
      if (st.background_type === 'image' && st.background_value) style.push(`background-image:url("${esc(st.background_value)}");background-size:cover;background-position:center`);
      const inner = frame === 'combined' || devices.length > 1
        ? `<div class="cs-combined-scene"><div class="cs-combined-main">${frameMarkup('laptop', devices[0]?.image || devices[0]?.url || first, st.fit)}</div><div class="cs-combined-alt">${frameMarkup('phone', devices[1]?.image || devices[1]?.url || second, st.fit)}</div></div>`
        : frameMarkup(frame, first, st.fit);
      return `<div class="pb-preview-stage cs-size-${st.device_size} cs-pos-${st.device_position}" style="${style.join(';')}">${inner}</div>`;
    }

    function render() {
      const tabBtn = (id, label) => `<button type="button" class="pb-tab ${activeTab === id ? 'active' : ''}" data-pb-tab="${id}">${esc(label)}</button>`;
      root.innerHTML = `<div class="pb-root" data-pb-root>
        <div class="pb-tabs">${tabBtn('mockup', 'إعدادات النموذج والمعاينة')}${tabBtn('sections', 'منشئ دراسة الحالة')}${tabBtn('gallery', 'إدارة المعرض')}${tabBtn('links', 'روابط المشروع')}</div>
        <div class="pb-panel">${activeTab === 'mockup' ? renderMockup() : activeTab === 'sections' ? renderSections() : activeTab === 'gallery' ? renderGallery() : renderLinks()}</div>
      </div>`;
      bind();
    }

    function imageChoicePanel() {
      const pool = imagePool();
      const picker = (key, title, hint) => `<div class="pb-image-choice">
        <div class="pb-image-choice-head"><strong>${esc(title)}</strong><small>${esc(hint)}</small></div>
        <div class="pb-image-grid" role="radiogroup" aria-label="${esc(title)}">
          <button type="button" class="pb-image-option pb-image-auto ${!state.settings[key] ? 'selected' : ''}" data-pb-image-choice="${key}" data-url="" role="radio" aria-checked="${!state.settings[key]}"><span>تلقائي</span><small>حسب ترتيب الصور</small></button>
          ${pool.map((u,i)=>`<button type="button" class="pb-image-option ${state.settings[key]===u?'selected':''}" data-pb-image-choice="${key}" data-url="${esc(u)}" role="radio" aria-checked="${state.settings[key]===u}" title="اختيار الصورة ${i+1}"><img src="${esc(u)}" alt=""><span>${i+1}</span></button>`).join('')}
        </div>
        ${pool.length ? '' : '<p class="muted" style="font-size:12px;margin:0">ارفع صور الغلاف أو المعرض أولًا، ثم اختر منها هنا.</p>'}
      </div>`;
      return `<div class="pb-image-choices">
        ${picker('detail_hero_image','صورة أول صفحة التفاصيل','الصورة الكبيرة التي تظهر في بداية صفحة المشروع')}
        ${picker('mockup_image','صورة الموكاب','الصورة الأساسية داخل الهاتف أو الحاسوب في القائمة والرئيسية')}
      </div>`;
    }

    function renderMockup() {
      const st = state.settings;
      const sel = (id, label, opts, val) => `<div class="field"><label>${esc(label)}</label><select class="input" data-pb="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
      return `<div class="pb-stack">
        <div class="pb-preview">${previewHtml()}<div class="pb-preview-note">معاينة مباشرة — تُطبق الإعدادات على هذا المشروع فقط.</div></div>
        ${imageChoicePanel()}
        <div class="form-grid">
          ${sel('type', 'نوع النموذج', TYPES, st.type)}
          ${sel('frame', 'تجاوز الإطار', [['auto', 'تلقائي'], ['browser', 'متصفح'], ['laptop', 'حاسوب محمول'], ['phone', 'هاتف ذكي'], ['tablet', 'جهاز لوحي'], ['combined', 'حاسوب + هاتف'], ['none', 'بدون إطار']], st.frame)}
          ${sel('device_size', 'حجم الجهاز', [['sm', 'صغير'], ['md', 'متوسط'], ['lg', 'كبير']], st.device_size)}
          ${sel('device_position', 'موضع الجهاز', [['center', 'في الوسط'], ['left', 'يسار'], ['right', 'يمين'], ['offset', 'مزاح']], st.device_position)}
          ${sel('fit', 'ملاءمة الصورة', [['contain', 'إظهار كاملة دون قص'], ['cover', 'ملء الإطار مع قص']], st.fit)}
          ${sel('background_type', 'الخلفية', [['default', 'المظهر الافتراضي'], ['color', 'لون ثابت'], ['gradient', 'تدرّج لوني'], ['image', 'صورة مرفوعة']], st.background_type)}
          ${sel('gallery_layout', 'تخطيط المعرض', [['coverflow', 'عرض ثلاثي متحرك'], ['grid', 'شبكة'], ['editorial', 'عرض تحريري'], ['mosaic', 'فسيفساء']], st.gallery_layout)}
          ${st.background_type === 'color' ? `<div class="field"><label>لون الخلفية</label><input type="color" class="input" data-pb="bg_color" value="${esc(st.bg_color || '#161513')}"></div>` : ''}
          ${st.background_type === 'gradient' ? `<div class="field full"><label>كود التدرّج اللوني</label><input class="input" data-pb="background_value" value="${esc(st.background_value)}" placeholder="radial-gradient(circle, rgba(209,0,31,.25), #161513)"></div>` : ''}
          ${st.background_type === 'image' ? `<div class="field full"><label>صورة الخلفية (رفع من الجهاز)</label><div id="pb_bg_upload"></div>${st.background_value ? `<button type="button" class="btn btn-outline btn-sm" data-pb-clear-bg style="margin-top:8px">إزالة الخلفية</button>` : ''}</div>` : ''}
        </div>
        <div class="pb-subhead"><strong>عدة أجهزة في مشهد واحد</strong><button type="button" class="btn btn-outline btn-sm" data-pb-add-device>+ إضافة جهاز</button></div>
        <div class="pb-rows" data-pb-devices>${st.scene_devices.map((d, i) => `
          <div class="pb-row" draggable="true" data-pb-dev="${i}">
            <span class="pb-drag" title="اسحب لإعادة الترتيب">⋮⋮</span>
            <select class="input" data-dev-frame="${i}">${[['laptop','حاسوب محمول'],['browser','متصفح'],['phone','هاتف ذكي'],['tablet','جهاز لوحي']].map(([v,l]) => `<option value="${v}" ${(d.device||d.frame||'phone')===v?'selected':''}>${l}</option>`).join('')}</select>
            <select class="input" data-dev-pos="${i}">${[['left','يسار'],['right','يمين'],['center','وسط']].map(([v,l]) => `<option value="${v}" ${(d.position||'right')===v?'selected':''}>${l}</option>`).join('')}</select>
            <select class="input" data-dev-size="${i}">${[['sm','صغير'],['md','متوسط'],['lg','كبير']].map(([v,l]) => `<option value="${v}" ${(d.size||'sm')===v?'selected':''}>${l}</option>`).join('')}</select>
            <select class="input" data-dev-img="${i}"><option value="">— اختر صورة مرفوعة —</option>${imagePool().map(u => `<option value="${esc(u)}" ${(d.image||d.url)===u?'selected':''}>${esc(u.split('/').pop().slice(0,36))}</option>`).join('')}</select>
            <button type="button" class="btn btn-danger btn-sm" data-pb-dev-del="${i}" aria-label="إزالة الجهاز" title="إزالة الجهاز">✕</button>
          </div>`).join('') || '<p class="muted" style="font-size:12px">اختياري. أضف لقطتين مرفوعتين أو أكثر لتركيب مشهد حاسوب + هاتف.</p>'}</div>
        <div class="pb-subhead"><strong>شاشات العرض (تصنيف وإطار لكل شاشة)</strong><button type="button" class="btn btn-outline btn-sm" data-pb-fill-screens>ملء من الصور المرفوعة</button></div>
        <div class="pb-rows">${state.showcase.map((row, i) => `
          <div class="pb-row pb-card" draggable="true" data-pb-sc="${i}">
            <span class="pb-drag" title="اسحب لإعادة الترتيب">⋮⋮</span>
            <div class="pb-card-grid">
              <div><label class="pb-lbl">الصورة المرفوعة</label><select class="input" data-sc-pick="${i}"><option value="">— اختر —</option>${Array.from(new Set([row.url, ...imagePool()])).filter(Boolean).map(u => `<option value="${esc(u)}" ${row.url===u?'selected':''}>${esc(u.split('/').pop().slice(0,36))}</option>`).join('')}</select></div>
              <div><label class="pb-lbl">الإطار</label><select class="input" data-sc-frame="${i}">${[['auto','تلقائي'],['browser','متصفح'],['laptop','حاسوب محمول'],['phone','هاتف ذكي'],['tablet','جهاز لوحي'],['combined','مدمج'],['none','بدون إطار']].map(([v,l])=>`<option value="${v}" ${(row.frame||'auto')===v?'selected':''}>${l}</option>`).join('')}</select></div>
              <div><label class="pb-lbl">التصنيف بالعربية</label><input class="input" data-sc-cat-ar="${i}" value="${esc(row.category.ar)}"></div>
              <div><label class="pb-lbl">التعليق بالعربية</label><input class="input" data-sc-cap-ar="${i}" value="${esc(row.caption.ar)}"></div>
              <div><label class="pb-lbl">التصنيف بالإنجليزية / الفرنسية</label><div class="pb-inline"><input class="input" data-sc-cat-en="${i}" value="${esc(row.category.en)}" placeholder="بالإنجليزية"><input class="input" data-sc-cat-fr="${i}" value="${esc(row.category.fr)}" placeholder="بالفرنسية"></div></div>
              <div><label class="pb-lbl">التعليق بالإنجليزية / الفرنسية</label><div class="pb-inline"><input class="input" data-sc-cap-en="${i}" value="${esc(row.caption.en)}" placeholder="بالإنجليزية"><input class="input" data-sc-cap-fr="${i}" value="${esc(row.caption.fr)}" placeholder="بالفرنسية"></div></div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-pb-sc-del="${i}" title="إزالة" aria-label="إزالة شاشة العرض">✕</button>
          </div>`).join('') || '<p class="muted" style="font-size:12px">اختياري. اتركه فارغًا لاستخدام صور المعرض أو الغلاف تلقائيًا.</p>'}</div>
      </div>`;
    }

    function renderSections() {
      const allKeys = Array.from(new Set([...state.order.filter(k => FIXED_KEYS.includes(k)), ...FIXED_KEYS, ...state.sections.map(x => 'custom:' + x.id)]));
      return `<div class="pb-stack">
        <div class="pb-subhead"><strong>ترتيب الأقسام وظهورها</strong><span class="muted" style="font-size:12px">اسحب ⋮⋮ أو استخدم الأسهم ↑ ↓. الأقسام المخفية أو الفارغة لا تظهر أبدًا.</span></div>
        <div class="pb-rows" data-pb-order>${allKeys.map(k => {
          const isCustom = k.startsWith('custom:');
          const label = isCustom ? (state.sections.find(x => 'custom:' + x.id === k)?.title.ar || 'قسم مخصص') : (FIXED_LABELS[k] || k);
          const vis = isCustom ? (state.sections.find(x => 'custom:' + x.id === k)?.visible !== false) : (state.visibility[k] !== false);
          return `<div class="pb-row" draggable="true" data-pb-key="${esc(k)}">
            <span class="pb-drag">⋮⋮</span>
            <span class="pb-row-label">${esc(label)}</span>
            <button type="button" class="btn btn-outline btn-sm" data-pb-vis="${esc(k)}">${vis ? 'ظاهر' : 'مخفي'}</button>
            <button type="button" class="btn btn-outline btn-sm" data-pb-move="${esc(k)}" data-dir="-1" aria-label="تحريك لأعلى">↑</button>
            <button type="button" class="btn btn-outline btn-sm" data-pb-move="${esc(k)}" data-dir="1" aria-label="تحريك لأسفل">↓</button>
          </div>`;
        }).join('')}</div>
        <div class="pb-subhead"><strong>أقسام مخصصة لدراسة الحالة</strong><button type="button" class="btn btn-primary btn-sm" data-pb-add-section>+ إضافة قسم مخصص</button></div>
        <div class="pb-rows">${state.sections.map((sec, i) => `
          <div class="pb-section-card" data-pb-sec="${esc(sec.id)}">
            <div class="pb-card-head"><strong>${esc(sec.title.ar || 'قسم مخصص ' + (i + 1))}</strong>
              <div><button type="button" class="btn btn-outline btn-sm" data-pb-sec-vis="${esc(sec.id)}">${sec.visible !== false ? 'ظاهر' : 'مخفي'}</button>
              <button type="button" class="btn btn-danger btn-sm" data-pb-sec-del="${esc(sec.id)}">حذف</button></div>
            </div>
            <div class="form-grid">
              ${LANG.map(l => `<div class="field"><label>${l === 'ar' ? 'العنوان بالعربية' : l === 'en' ? 'العنوان بالإنجليزية' : 'العنوان بالفرنسية'}</label><input class="input" data-sec-title="${esc(sec.id)}" data-lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}" value="${esc(sec.title[l] || '')}"></div>`).join('')}
              ${LANG.map(l => `<div class="field full"><label>${l === 'ar' ? 'المحتوى بالعربية' : l === 'en' ? 'المحتوى بالإنجليزية' : 'المحتوى بالفرنسية'}</label><textarea class="textarea" rows="3" data-sec-body="${esc(sec.id)}" data-lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}">${esc(sec.body[l] || '')}</textarea></div>`).join('')}
            </div>
          </div>`).join('') || '<p class="muted" style="font-size:12px">لا توجد أقسام مخصصة بعد. أضف قسمًا لإدراج نصوص إضافية بأي لغة.</p>'}</div>
      </div>`;
    }

    function renderGallery() {
      const items = state.gallery.slice();
      return `<div class="pb-stack">
        <div class="pb-subhead"><strong>إدارة المعرض وترتيب الصور</strong><div class="pb-inline"><button type="button" class="btn btn-outline btn-sm" data-pb-import-gallery>إضافة كل صور المشروع</button>
          <label class="btn btn-outline btn-sm" for="pb_gallery_input">رفع صور</label>
          <input type="file" id="pb_gallery_input" accept="image/*" multiple class="file-input" style="display:none">
          <select class="input" data-pb="gallery_layout">${[['coverflow','عرض ثلاثي متحرك'],['grid','شبكة'],['editorial','عرض تحريري'],['mosaic','فسيفساء']].map(([v,l]) => `<option value="${v}" ${state.settings.gallery_layout===v?'selected':''}>${l}</option>`).join('')}</select>
        </div></div>
        <p class="muted" style="font-size:12px;margin:0">رتّب بالسحب أو بالأسهم ↑ ↓. هذا هو الترتيب الذي يظهر في معرض صفحة التفاصيل، والصورة الأولى في صفحة التفاصيل لا تتكرر داخل المعرض.</p>
        <div class="pb-rows" data-pb-gallery>${items.map((it, i) => {
          const actual = state.gallery.indexOf(it);
          return `<div class="pb-row pb-card" draggable="true" data-pb-gal="${actual}">
            <span class="pb-drag">⋮⋮</span>
            <div class="pb-gallery-thumb-wrap"><img class="pb-thumb" src="${esc(it.url)}" alt=""><span class="pb-gallery-pos">${i+1}</span>${state.settings.detail_hero_image===it.url?'<span class="pb-gallery-badge">أول الصفحة</span>':''}${state.settings.mockup_image===it.url?'<span class="pb-gallery-badge mockup">الموكاب</span>':''}</div>
            <div class="pb-card-grid">
              ${LANG.map(l => `<div><label class="pb-lbl">${l === 'ar' ? 'التعليق بالعربية' : l === 'en' ? 'التعليق بالإنجليزية' : 'التعليق بالفرنسية'}</label><input class="input" data-gal-cap="${actual}" data-lang="${l}" dir="${l==='ar'?'rtl':'ltr'}" value="${esc(it.caption[l] || '')}"></div>`).join('')}
            </div>
            <div class="pb-inline">
              <button type="button" class="btn btn-outline btn-sm" data-pb-gal-move="${actual}" data-dir="-1" ${i===0?'disabled':''} aria-label="نقل الصورة لأعلى">↑</button>
              <button type="button" class="btn btn-outline btn-sm" data-pb-gal-move="${actual}" data-dir="1" ${i===items.length-1?'disabled':''} aria-label="نقل الصورة لأسفل">↓</button>
              <button type="button" class="btn ${state.settings.detail_hero_image===it.url ? 'btn-primary' : 'btn-outline'} btn-sm" data-pb-main="${actual}">${state.settings.detail_hero_image===it.url ? '★ أول صفحة التفاصيل' : 'تعيين كأول الصفحة'}</button>
              <button type="button" class="btn ${state.settings.mockup_image===it.url ? 'btn-primary' : 'btn-outline'} btn-sm" data-pb-mockup-main="${actual}">${state.settings.mockup_image===it.url ? '★ صورة الموكاب' : 'تعيين للموكاب'}</button>
              <button type="button" class="btn btn-danger btn-sm" data-pb-gal-del="${actual}" aria-label="إزالة الصورة" title="إزالة الصورة">✕</button>
            </div>
          </div>`;
        }).join('') || '<p class="muted" style="font-size:12px">ارفع لقطات من جهازك فقط. تُستخدم الصورة الرئيسية كغلاف للمشروع.</p>'}</div>
      </div>`;
    }

    function renderLinks() {
      return `<div class="pb-stack">
        <div class="form-grid">
          <div class="field"><label>رابط متجر التطبيقات</label><input class="input" data-pb-link="app_store_url" value="${esc(state.app_store_url)}" placeholder="https://apps.apple.com/..."></div>
          <div class="field"><label>رابط متجر Play</label><input class="input" data-pb-link="play_store_url" value="${esc(state.play_store_url)}" placeholder="https://play.google.com/..."></div>
        </div>
        <div class="pb-subhead"><strong>روابط مخصصة للمشروع</strong><button type="button" class="btn btn-outline btn-sm" data-pb-add-link>+ إضافة رابط مخصص</button></div>
        <div class="pb-rows">${state.links.map((lk, i) => `
          <div class="pb-row pb-card" data-pb-linkrow="${i}">
            <div class="pb-card-grid">
              <div><label class="pb-lbl">الرابط</label><input class="input" data-lk-url="${i}" value="${esc(lk.url)}" placeholder="https://..."></div>
              ${LANG.map(l => `<div><label class="pb-lbl">${l === 'ar' ? 'نص الرابط بالعربية' : l === 'en' ? 'نص الرابط بالإنجليزية' : 'نص الرابط بالفرنسية'}</label><input class="input" data-lk-label="${i}" data-lang="${l}" value="${esc(lk.label[l] || '')}"></div>`).join('')}
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-pb-lk-del="${i}" aria-label="إزالة الرابط" title="إزالة الرابط">✕</button>
          </div>`).join('') || '<p class="muted" style="font-size:12px">اختياري (مثل Figma أو التوثيق أو ملف دراسة الحالة).</p>'}</div>
      </div>`;
    }

    function bind() {
      root.querySelectorAll('[data-pb-tab]').forEach(btn => btn.addEventListener('click', () => { activeTab = btn.dataset.pbTab; render(); }));
      root.querySelectorAll('[data-pb]').forEach(el => el.addEventListener('change', () => {
        const k = el.dataset.pb;
        state.settings[k] = el.type === 'checkbox' ? el.checked : el.value;
        if (k === 'gallery_layout') state.settings.gallery_layout = el.value;
        render(); notify();
      }));
      root.querySelectorAll('[data-pb-image-choice]').forEach(btn => btn.addEventListener('click', () => {
        const key = btn.dataset.pbImageChoice;
        state.settings[key] = btn.dataset.url || '';
        if (key === 'detail_hero_image') state.gallery.forEach(x => { x.is_main = !!btn.dataset.url && x.url === btn.dataset.url; });
        render(); notify();
      }));
      root.querySelectorAll('[data-pb-link]').forEach(el => el.addEventListener('input', () => { state[el.dataset.pbLink] = el.value.trim(); notify(); }));
      const clearBg = root.querySelector('[data-pb-clear-bg]');
      if (clearBg) clearBg.addEventListener('click', () => { state.settings.background_value = ''; state.settings.background_type = 'default'; render(); notify(); });
      const bgInput = root.querySelector('#pb_bg_upload');
      if (bgInput && opts.uploadImage) {
        bgInput.innerHTML = `<label class="btn btn-outline btn-sm" for="pb_bg_file">رفع صورة خلفية</label><input type="file" id="pb_bg_file" accept="image/*" class="file-input" style="display:none">`;
        bgInput.querySelector('#pb_bg_file').addEventListener('change', async (e) => {
          const f = e.target.files && e.target.files[0]; e.target.value = '';
          if (!f) return;
          try { state.settings.background_value = await opts.uploadImage(f, 'projects/backgrounds'); state.settings.background_type = 'image'; render(); notify(); }
          catch (err) { if (opts.onError) opts.onError(err); }
        });
      }

      // Scene devices
      root.querySelectorAll('[data-dev-frame],[data-dev-pos],[data-dev-size],[data-dev-img]').forEach(el => {
        el.addEventListener('change', () => {
          const i = Number(el.getAttribute('data-dev-frame') || el.getAttribute('data-dev-pos') || el.getAttribute('data-dev-size') || el.getAttribute('data-dev-img'));
          const d = state.settings.scene_devices[i]; if (!d) return;
          if (el.dataset.devFrame) d.device = el.value;
          if (el.dataset.devPos) d.position = el.value;
          if (el.dataset.devSize) d.size = el.value;
          if (el.dataset.devImg) d.image = el.value;
          const prev = root.querySelector('.pb-preview-stage'); if (prev) prev.outerHTML = previewHtml();
          notify();
        });
      });
      root.querySelectorAll('[data-pb-dev-del]').forEach(btn => btn.addEventListener('click', async () => {
        if (!(await confirmDelete('إزالة هذا الجهاز من المشهد؟'))) return;
        state.settings.scene_devices.splice(Number(btn.dataset.pbDevDel), 1); render(); notify();
      }));
      const addDev = root.querySelector('[data-pb-add-device]');
      if (addDev) addDev.addEventListener('click', () => {
        state.settings.scene_devices.push({ device: state.settings.scene_devices.length ? 'phone' : 'laptop', position: state.settings.scene_devices.length ? 'right' : 'left', size: 'md', image: imagePool()[state.settings.scene_devices.length] || imagePool()[0] || '' });
        render(); notify();
      });

      // Showcase rows
      root.querySelectorAll('[data-sc-pick],[data-sc-frame],[data-sc-cat-ar],[data-sc-cat-en],[data-sc-cat-fr],[data-sc-cap-ar],[data-sc-cap-en],[data-sc-cap-fr]').forEach(el => {
        const evt = el.tagName === 'SELECT' ? 'change' : 'input';
        el.addEventListener(evt, () => {
          const row = state.showcase[Number(el.dataset.scPick ?? el.dataset.scFrame ?? el.dataset.scCatAr ?? el.dataset.scCatEn ?? el.dataset.scCatFr ?? el.dataset.scCapAr ?? el.dataset.scCapEn ?? el.dataset.scCapFr)];
          if (!row) return;
          if (el.dataset.scPick !== undefined) row.url = el.value;
          else if (el.dataset.scFrame !== undefined) row.frame = el.value;
          else if (el.dataset.scCatAr !== undefined) row.category.ar = el.value;
          else if (el.dataset.scCatEn !== undefined) row.category.en = el.value;
          else if (el.dataset.scCatFr !== undefined) row.category.fr = el.value;
          else if (el.dataset.scCapAr !== undefined) row.caption.ar = el.value;
          else if (el.dataset.scCapEn !== undefined) row.caption.en = el.value;
          else if (el.dataset.scCapFr !== undefined) row.caption.fr = el.value;
          notify();
        });
      });
      root.querySelectorAll('[data-pb-sc-del]').forEach(btn => btn.addEventListener('click', async () => {
        if (!(await confirmDelete('إزالة شاشة العرض هذه؟'))) return;
        state.showcase.splice(Number(btn.dataset.pbScDel), 1); render(); notify();
      }));
      const fillScreens = root.querySelector('[data-pb-fill-screens]');
      if (fillScreens) fillScreens.addEventListener('click', () => {
        const seen = new Set(state.showcase.map(x => x.url));
        imagePool().forEach(u => { if (!seen.has(u)) { seen.add(u); state.showcase.push(normShowcase({ url: u })); } });
        render(); notify();
      });

      // Fixed sections order & visibility
      root.querySelectorAll('[data-pb-vis]').forEach(btn => btn.addEventListener('click', () => {
        const k = btn.dataset.pbVis; state.visibility[k] = state.visibility[k] === false ? true : false; render(); notify();
      }));
      root.querySelectorAll('[data-pb-move]').forEach(btn => btn.addEventListener('click', () => {
        const k = btn.dataset.pbMove, d = Number(btn.dataset.dir);
        const idx = state.order.indexOf(k); if (idx < 0) return;
        const target = Math.max(0, Math.min(state.order.length - 1, idx + d));
        state.order.splice(target, 0, state.order.splice(idx, 1)[0]); render(); notify();
      }));
      // Drag-and-drop reorder for order list, scene devices, showcase rows and gallery
      let dragFromIndex = null;
      root.querySelectorAll('[draggable="true"]').forEach(row => {
        row.addEventListener('dragstart', (e) => {
          dragFromIndex = row.parentElement ? Array.from(row.parentElement.children).indexOf(row) : 0;
          row.dataset.dragFrom = String(dragFromIndex);
          e.dataTransfer.effectAllowed = 'move';
          try { e.dataTransfer.setData('text/plain', row.dataset.dragFrom); } catch {}
        });
        row.addEventListener('dragover', (e) => { e.preventDefault(); row.classList.add('pb-drop'); });
        row.addEventListener('dragleave', () => row.classList.remove('pb-drop'));
        row.addEventListener('drop', (e) => {
          e.preventDefault(); row.classList.remove('pb-drop');
          const parent = row.parentElement; if (!parent) return;
          const from = dragFromIndex === null ? Number(e.dataTransfer && e.dataTransfer.getData('text/plain')) : dragFromIndex;
          const to = Array.from(parent.children).indexOf(row);
          if (!Number.isFinite(from) || from === to || from < 0) return;
          const host = parent.closest('[data-pb-order]') ? 'order'
            : parent.closest('[data-pb-devices]') ? 'devices'
            : parent.closest('[data-pb-gallery]') ? 'gallery' : 'showcase';
          const arr = host === 'order' ? state.order : host === 'devices' ? state.settings.scene_devices : host === 'gallery' ? sortedGallery() : state.showcase;
          if (from >= arr.length || to >= arr.length) return;
          const key = host === 'order' ? state.order[from] : null;
          arr.splice(to, 0, arr.splice(from, 1)[0]);
          if (host === 'order' && key) { state.order = arr.slice(); }
          if (host === 'gallery') state.gallery = arr.slice();
          render(); notify();
        });
      });

      // Custom sections
      const addSec = root.querySelector('[data-pb-add-section]');
      if (addSec) addSec.addEventListener('click', () => {
        const sec = normSection({ id: uid(), title: { ar: '', en: '', fr: '' }, body: { ar: '', en: '', fr: '' }, visible: true });
        state.sections.push(sec); state.order.push('custom:' + sec.id); render(); notify();
      });
      root.querySelectorAll('[data-pb-sec-vis]').forEach(btn => btn.addEventListener('click', () => {
        const sec = state.sections.find(x => x.id === btn.dataset.pbSecVis); if (sec) { sec.visible = sec.visible === false; render(); notify(); }
      }));
      root.querySelectorAll('[data-pb-sec-del]').forEach(btn => btn.addEventListener('click', async () => {
        if (!(await confirmDelete('حذف هذا القسم المخصص وترجماته؟'))) return;
        const id = btn.dataset.pbSecDel;
        state.sections = state.sections.filter(x => x.id !== id);
        state.order = state.order.filter(k => k !== 'custom:' + id); render(); notify();
      }));
      root.querySelectorAll('[data-sec-title],[data-sec-body]').forEach(el => el.addEventListener('input', () => {
        const sec = state.sections.find(x => x.id === (el.dataset.secTitle || el.dataset.secBody)); if (!sec) return;
        if (el.dataset.secTitle) sec.title[el.dataset.lang] = el.value; else sec.body[el.dataset.lang] = el.value;
        notify();
      }));

      // Gallery manager
      const galInput = root.querySelector('#pb_gallery_input');
      if (galInput && opts.uploadImage) galInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []); e.target.value = '';
        for (const f of files) {
          try { const url = await opts.uploadImage(f, 'projects/gallery'); state.gallery.push(normGalleryItem({ url, caption: { ar: '', en: '', fr: '' }, is_main: !state.gallery.some(x => x.is_main), order: state.gallery.length })); }
          catch (err) { if (opts.onError) opts.onError(err); }
        }
        render(); notify();
      });
      root.querySelectorAll('[data-gal-cap]').forEach(el => el.addEventListener('input', () => {
        const it = state.gallery[Number(el.dataset.galCap)]; if (it) { it.caption[el.dataset.lang] = el.value; notify(); }
      }));
      const importGallery = root.querySelector('[data-pb-import-gallery]');
      if (importGallery) importGallery.addEventListener('click', () => {
        const seen = new Set(state.gallery.map(x => x.url));
        imagePool().forEach(u => { if (!seen.has(u)) { seen.add(u); state.gallery.push(normGalleryItem({ url:u, caption:{ar:'',en:'',fr:''}, is_main:false, order:state.gallery.length })); } });
        render(); notify();
      });
      root.querySelectorAll('[data-pb-gal-move]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pbGalMove), dir = Number(btn.dataset.dir), target = idx + dir;
        if (target < 0 || target >= state.gallery.length) return;
        const [item] = state.gallery.splice(idx, 1); state.gallery.splice(target, 0, item);
        state.gallery.forEach((x,i)=>{ x.order=i; }); render(); notify();
      }));
      root.querySelectorAll('[data-pb-main]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pbMain); const url = state.gallery[idx]?.url || '';
        state.settings.detail_hero_image = state.settings.detail_hero_image === url ? '' : url;
        state.gallery.forEach(x => { x.is_main = !!state.settings.detail_hero_image && x.url === state.settings.detail_hero_image; });
        render(); notify();
      }));
      root.querySelectorAll('[data-pb-mockup-main]').forEach(btn => btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pbMockupMain); const url = state.gallery[idx]?.url || '';
        state.settings.mockup_image = state.settings.mockup_image === url ? '' : url;
        render(); notify();
      }));
      root.querySelectorAll('[data-pb-gal-del]').forEach(btn => btn.addEventListener('click', async () => {
        if (!(await confirmDelete('إزالة صورة المعرض هذه؟'))) return;
        state.gallery.splice(Number(btn.dataset.pbGalDel), 1); render(); notify();
      }));

      // Custom links
      const addLk = root.querySelector('[data-pb-add-link]');
      if (addLk) addLk.addEventListener('click', () => { state.links.push(normLink({ type: 'custom', url: '', label: { ar: '', en: '', fr: '' } })); render(); notify(); });
      root.querySelectorAll('[data-lk-url],[data-lk-label]').forEach(el => el.addEventListener('input', () => {
        const lk = state.links[Number(el.dataset.lkUrl ?? el.dataset.lkLabel)]; if (!lk) return;
        if (el.dataset.lkUrl !== undefined) lk.url = el.value.trim(); else lk.label[el.dataset.lang] = el.value;
        notify();
      }));
      root.querySelectorAll('[data-pb-lk-del]').forEach(btn => btn.addEventListener('click', async () => {
        if (!(await confirmDelete('إزالة هذا الرابط المخصص؟'))) return;
        state.links.splice(Number(btn.dataset.pbLkDel), 1); render(); notify();
      }));
    }

    function sortedGallery() {
      return state.gallery.slice();
    }

    function collect() {
      const gallery = sortedGallery().map((x, i) => ({ ...x, order: i }));
      const sections = state.sections.map((x, i) => ({ ...x, order: i }));
      const links = state.links.filter(x => clean(x.url)).map(x => ({ ...x, label: { ar: clean(x.label.ar) || clean(x.url), en: clean(x.label.en) || clean(x.label.ar) || clean(x.url), fr: clean(x.label.fr) || clean(x.label.ar) || clean(x.url) } }));
      return {
        mockup_settings: {
          ...state.settings,
          scenes: state.showcase.map((row, i) => ({
            image: row.url, url: row.url, category: row.category, caption: row.caption,
            frame: row.frame, fit: row.fit || state.settings.fit,
            size: row.size || state.settings.device_size,
            position: row.position || state.settings.device_position,
            background_type: state.settings.background_type,
            background_value: state.settings.background_value,
            bg_color: state.settings.bg_color,
            order: i
          }))
        },
        showcase_screens: state.showcase,
        gallery_items: gallery,
        sections_config: sections,
        sections_order: state.order,
        sections_visibility: state.visibility,
        custom_links: links,
        app_store_url: state.app_store_url,
        play_store_url: state.play_store_url
      };
    }

    render();
    return { collect, getState: () => state, refreshImages: () => render() };
  }

  window.Red1Builder = { mount };
})();
