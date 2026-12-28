/**
 * Red1 Studio Admin Dashboard
 * - Supabase Auth (email/password)
 * - CRUD for settings, projects, services, technologies, experiences
 * - Message inbox from contact form
 */
(function () {
  'use strict';

  // Lets the shared DB layer stamp the public settings row after admin saves.
  window.R1_ADMIN_WRITES = true;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  const uid = () => 'id_' + Math.random().toString(36).slice(2, 10);

  // ---------- Category / technology / tracking constants ----------
  const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/';
  const CATEGORY_OPTIONS = [
    { id: 'web', label: 'موقع', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/></svg>' },
    { id: 'mobile', label: 'تطبيق جوال', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>' },
    { id: 'software', label: 'برمجيات', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/></svg>' },
    { id: 'automation', label: 'أتمتة وبوتات', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 4h6M9 13h.01M15 13h.01M9 17h6"/></svg>' }
  ];
  const categoryIcon = (cat) => (CATEGORY_OPTIONS.find(c => c.id === cat) || CATEGORY_OPTIONS[0]).icon;

  // Projects-list display modes: exact choice in mockup_settings.list_display_mode,
  // legacy cover_display_mode kept as a mirror/fallback for older readers.
  const LIST_DISPLAY_OPTIONS = [
    { id: 'auto', label: 'تلقائي حسب نوع المشروع', hint: 'تطبيق جوال: ثلاثة هواتف — غيره: حاسوب + هاتف' },
    { id: 'laptop-phone', label: 'حاسوب + هاتف', hint: 'حاسوب كبير وهاتف متداخل بجانبه' },
    { id: 'laptop', label: 'حاسوب فقط', hint: 'إطار حاسوب محمول واحد في الوسط' },
    { id: 'phone', label: 'هاتف فقط', hint: 'إطار هاتف واحد في الوسط' },
    { id: 'three-phones', label: 'ثلاثة هواتف', hint: 'ثلاث لقطات هاتف متجاورة' },
    { id: 'dual-laptop', label: 'حاسوبان متداخلان', hint: 'لقطتا حاسوب متداخلتان' },
    { id: 'flat', label: 'صورة مسطحة واسعة', hint: 'صورة عريضة واحدة دون إطار جهاز' },
    { id: 'collage', label: 'معرض صور', hint: 'شبكة من أربع صور' }
  ];
  const LIST_TO_LEGACY_COVER = { auto: 'auto', 'laptop-phone': 'both', laptop: 'laptop', phone: 'phone', 'three-phones': 'phone', 'dual-laptop': 'both', flat: 'both', collage: 'both' };
  const LEGACY_COVER_TO_LIST = { auto: 'auto', phone: 'phone', laptop: 'laptop', both: 'laptop-phone' };
  const listDisplaySetting = (proj) => {
    const ms = (proj && proj.mockup_settings && typeof proj.mockup_settings === 'object' && !Array.isArray(proj.mockup_settings)) ? proj.mockup_settings : {};
    const exact = String(ms.list_display_mode || '').trim().toLowerCase();
    if (LIST_DISPLAY_OPTIONS.some(o => o.id === exact)) return exact;
    return LEGACY_COVER_TO_LIST[String((proj && proj.cover_display_mode) || '').trim().toLowerCase()] || 'auto';
  };
  const listDisplayLabel = (proj) => (LIST_DISPLAY_OPTIONS.find(o => o.id === listDisplaySetting(proj)) || LIST_DISPLAY_OPTIONS[0]).label;
  const listDisplayIcon = (mode) => {
    const laptop = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/><path d="M${x - 3} ${y + h + 4}h${w + 6}"/>`;
    const phone = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/><path d="M${x + w / 2 - 3} ${y + 4}h6"/>`;
    const shapes = {
      auto: `<rect x="8" y="8" width="56" height="32" rx="5" stroke-dasharray="4 4"/><circle cx="36" cy="24" r="6"/><path d="M36 21v3l2 2"/>`,
      'laptop-phone': laptop(4, 9, 42, 27) + phone(50, 17, 15, 27),
      laptop: laptop(11, 7, 50, 32),
      phone: phone(28, 4, 16, 40),
      'three-phones': phone(7, 11, 15, 32) + phone(28, 5, 16, 38) + phone(50, 11, 15, 32),
      'dual-laptop': laptop(4, 5, 42, 27) + laptop(27, 15, 42, 27),
      flat: `<rect x="6" y="10" width="60" height="28" rx="4"/><circle cx="18" cy="19" r="3"/><path d="m10 34 14-11 10 8 12-10 16 13"/>`,
      collage: `<rect x="6" y="7" width="34" height="34" rx="4"/><rect x="44" y="7" width="22" height="15" rx="4"/><rect x="44" y="26" width="22" height="15" rx="4"/>`
    };
    return `<svg viewBox="0 0 72 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[mode] || shapes.auto}</svg>`;
  };
  const TECH_LOGOS = {
    html: DEVICON+'html5/html5-original.svg', html5: DEVICON+'html5/html5-original.svg',
    css: DEVICON+'css3/css3-original.svg', css3: DEVICON+'css3/css3-original.svg',
    javascript: DEVICON+'javascript/javascript-original.svg', js: DEVICON+'javascript/javascript-original.svg',
    typescript: DEVICON+'typescript/typescript-original.svg', react: DEVICON+'react/react-original.svg',
    vue: DEVICON+'vuejs/vuejs-original.svg', svelte: DEVICON+'svelte/svelte-original.svg',
    flutter: DEVICON+'flutter/flutter-original.svg', dart: DEVICON+'dart/dart-original.svg',
    node: DEVICON+'nodejs/nodejs-original.svg', nodejs: DEVICON+'nodejs/nodejs-original.svg',
    express: DEVICON+'express/express-original.svg', nestjs: DEVICON+'nestjs/nestjs-original.svg',
    python: DEVICON+'python/python-original.svg', django: DEVICON+'django/django-original.svg',
    fastapi: DEVICON+'fastapi/fastapi-original.svg', php: DEVICON+'php/php-original.svg',
    laravel: DEVICON+'laravel/laravel-original.svg', go: DEVICON+'go/go-original.svg',
    rust: DEVICON+'rust/rust-original.svg', java: DEVICON+'java/java-original.svg',
    spring: DEVICON+'spring/spring-original.svg', postgresql: DEVICON+'postgresql/postgresql-original.svg',
    mysql: DEVICON+'mysql/mysql-original.svg', mongodb: DEVICON+'mongodb/mongodb-original.svg',
    redis: DEVICON+'redis/redis-original.svg', firebase: DEVICON+'firebase/firebase-plain.svg',
    supabase: DEVICON+'supabase/supabase-original.svg', docker: DEVICON+'docker/docker-original.svg',
    kubernetes: DEVICON+'kubernetes/kubernetes-original.svg', aws: DEVICON+'amazonwebservices/amazonwebservices-original.svg',
    gcp: DEVICON+'googlecloud/googlecloud-original.svg', azure: DEVICON+'azure/azure-original.svg',
    git: DEVICON+'git/git-original.svg', figma: DEVICON+'figma/figma-original.svg',
    tailwind: DEVICON+'tailwindcss/tailwindcss-original.svg', nextjs: DEVICON+'nextjs/nextjs-original.svg',
    nuxt: DEVICON+'nuxtjs/nuxtjs-original.svg', vite: DEVICON+'vite/vite-original.svg',
    graphql: DEVICON+'graphql/graphql-original.svg'
  };
  const techIconHTML = (id, label) => {
    const src = TECH_LOGOS[String(id || '').toLowerCase()];
    if (src) return `<img class="tech-chip-logo" src="${esc(src)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;tech-chip-fallback&quot;>${esc((label||id||'?').slice(0,1).toUpperCase())}</span>'"><span>${esc(label)}</span>`;
    if (id === 'rest' || id === 'websocket') return `<span class="tech-chip-logo tech-chip-svg" aria-hidden="true">⚡</span><span>${esc(label)}</span>`;
    return `<span class="tech-chip-fallback" aria-hidden="true">${esc((label || id || '?').slice(0, 1).toUpperCase())}</span><span>${esc(label)}</span>`;
  };
  const TIMELINE_STAGES = [
    'تحليل المتطلبات', 'دراسة وتصميم واجهة وتجربة المستخدم', 'تطوير الواجهات', 'تطوير الخادم الخلفي',
    'ربط قاعدة البيانات', 'الاختبارات', 'النشر والتسليم'
  ];
  const defaultTimeline = () => TIMELINE_STAGES.map(title => ({ title, status: 'pending', date: null }));
  const normalizeTimeline = (list) => {
    if (!Array.isArray(list) || !list.length) return defaultTimeline();
    return TIMELINE_STAGES.map((title, i) => {
      const m = list.find(x => x && (String(x.title || '') === title || Number(x.index) === i)) || list[i] || {};
      return { title, status: ['done','in_progress','pending'].includes(m.status) ? m.status : 'pending', date: m.date || null };
    });
  };
  const MILESTONE_TEMPLATES = {
    custom: [],
    timeline: TIMELINE_STAGES.map(title => ({ title: { ar: title, en: '', fr: '' }, done: false, state: 'pending', due: '' })),
    web: ['اعتماد التصميم', 'تطوير الصفحة الرئيسية', 'تطوير الصفحات الداخلية', 'ربط قاعدة البيانات', 'الاختبارات والنشر'].map(title => ({ title: { ar: title, en: '', fr: '' }, done: false, state: 'pending', due: '' })),
    mobile: ['اعتماد التصميم', 'إعداد المشروع', 'تطوير الشاشات', 'ربط واجهة البرمجة', 'اختبار التطبيق والنشر'].map(title => ({ title: { ar: title, en: '', fr: '' }, done: false, state: 'pending', due: '' }))
  };
  const TRACKING_KINDS = {
    message: 'رسالة', feedback: 'ملاحظة', change_request: 'طلب تعديل',
    bug_report: 'إبلاغ عن مشكلة', design_approval: 'اعتماد التصميم', reply: 'رد المطور'
  };
  const FILE_CATEGORIES = {
    requirements: 'وثيقة المتطلبات', designs: 'التصاميم الأولية', mockups: 'مخططات الواجهات',
    pdf: 'ملفات مستندات', screens: 'صور الواجهات', doc: 'مستندات المشروع', final: 'النسخة النهائية'
  };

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
    mediaFiles: [],
    contentCache: {},
    currentContentKey: 'hero',
    currentView: 'dashboard',
    filters: { projects: {q:'',pub:'',cat:'',status:''}, designs:{q:'',pub:''}, services:{q:'',pub:''}, technologies:{q:'',pub:'',cat:''}, experiences:{q:'',pub:''}, messages:{q:'',status:''}, invoices:{q:'',status:''}, payments:{q:''} },
    previewOnly: { projects:false, services:false, technologies:false, experiences:false, designs:false },
    loadErrors: {},
    settingsLoaded: false,
    contentLoaded: {},
    seedAttempted: false,
    selected: { projects:new Set(), designs:new Set(), services:new Set(), technologies:new Set(), experiences:new Set() },
    invoices: [],
    payments: [],
    portalTokens: [],
    trackingUpdates: [],
    trackingFiles: [],
    trackingMessages: [],
    lastGeneratedLink: null,
    finTab: 'overview',
    projectsTab: 'active',
    missingIsCompleted: false,
    adminLang: 'ar',
  };

  // ---------- واجهة الإدارة: العربية فقط + RTL ----------
  const UI_TEXT = {
    ar: {
      'Dashboard':'لوحة التحكم','Settings':'الإعدادات','Projects':'المشاريع','UI Designs':'التصاميم','Services':'الخدمات','Technologies':'التقنيات','Experience':'الخبرة','Messages':'الرسائل','Site Content':'محتوى الموقع','Media Library':'مكتبة الوسائط','Finance':'المالية','View site':'عرض الموقع','Logout':'تسجيل الخروج','Admin Dashboard':'لوحة الإدارة','Admin':'الإدارة',
      'Sign in':'تسجيل الدخول','Email':'البريد الإلكتروني','Password':'كلمة المرور',
      'Data controls':'أدوات البيانات','Export all (JSON)':'تصدير الكل (JSON)','Import (JSON)':'استيراد (JSON)','Reset preview to defaults':'إعادة تعيين المعاينة','Quick notes':'ملاحظات سريعة',
      'Edit':'تعديل','Delete':'حذف','Save':'حفظ','Save changes':'حفظ التغييرات','Cancel':'إلغاء','Add project':'إضافة مشروع','Edit project':'تعديل مشروع','Create project':'إنشاء مشروع','Published':'منشور','Hidden':'مخفي','Featured':'مميز','Yes':'نعم','No':'لا','Loading...':'جاري التحميل...','Loading files...':'جاري تحميل الملفات...',
      'Finance defaults':'إعدادات مالية افتراضية','Default currency':'العملة الافتراضية','Invoice prefix':'بادئة الفاتورة',
      'Overview':'نظرة عامة','Invoices':'الفواتير','Payments':'المدفوعات','Total income':'إجمالي المدخول','Income this month':'مدخول هذا الشهر','Outstanding (unpaid)':'المستحق غير المدفوع','Active project budgets':'ميزانيات المشاريع النشطة','Income — last 6 months':'المدخول — آخر 6 أشهر','Unpaid invoices':'فواتير غير مدفوعة','View invoices':'عرض الفواتير','Recent payments':'آخر المدفوعات','+ New invoice':'فاتورة جديدة +','+ Record payment':'تسجيل دفعة +','Record payment':'تسجيل دفعة',
      'All statuses':'كل الحالات','Draft':'مسودة','Sent':'مُرسلة','Partially paid':'مدفوعة جزئياً','Paid':'مدفوعة','Overdue':'متأخرة','Cancelled':'ملغاة','Number':'الرقم','Client':'العميل','Project':'المشروع','Total':'الإجمالي','Remaining':'المتبقي','Status':'الحالة','Due':'الاستحقاق','Actions':'إجراءات','Date':'التاريخ','Method':'الطريقة','Amount':'المبلغ','Reference':'المرجع','Print':'طباعة','Client link':'رابط العميل','Invoice':'فاتورة','Payment':'دفعة',
      'Client & finance':'العميل والمالية','Client name':'اسم العميل','Client email':'بريد العميل','Client phone':'هاتف العميل','Company':'الشركة','Budget':'الميزانية','Currency':'العملة','Progress':'التقدم','Preview URL':'رابط المعاينة','Start date':'تاريخ البداية','Deadline':'الموعد النهائي','Internal notes (admin only)':'ملاحظات داخلية (للإدارة فقط)','Milestones':'مراحل المشروع','Add milestone':'إضافة مرحلة','Done':'منجز',
      'Inquiry':'استفسار','Quoted':'تم تقديم عرض','Deposit paid':'تم الدفع الأولي','In progress':'قيد التنفيذ','Delivered':'تم التسليم','Completed':'مكتمل','On hold':'متوقف مؤقتاً','Cancelled':'ملغي',
      'Search projects...':'بحث في المشاريع...','Search designs...':'بحث في التصاميم...','Search services...':'بحث في الخدمات...','Search technologies...':'بحث في التقنيات...','Search experience...':'بحث في الخبرة...','Search messages...':'بحث في الرسائل...','Search number / client / project...':'بحث برقم / عميل / مشروع...','Search client / invoice / method...':'بحث بعميل / فاتورة / طريقة...',
      'No projects yet.':'لا توجد مشاريع بعد.','No invoices yet.':'لا توجد فواتير بعد.','لا توجد مدفوعات بعد.':'لا توجد مدفوعات بعد.',
      'Subtotal':'المجموع الفرعي','Qty':'الكمية','Price':'السعر','Description':'البيان','Tax':'الضريبة','Edit invoice':'تعديل الفاتورة','New invoice':'فاتورة جديدة','Edit payment':'تعديل دفعة','Record payment':'تسجيل دفعة','Add item':'إضافة بند','Items':'البنود','Notes':'ملاحظات',
      'Generate client link':'توليد رابط العميل','Revoke link':'إلغاء الرابط','Copy link':'نسخ الرابط','Open tracking page':'فتح صفحة المتابعة',
      'Daily work':'العمل اليومي','Website':'الموقع','System':'النظام','Quick actions':'إجراءات سريعة','Active projects':'مشاريع جارية','New messages':'رسائل جديدة','View all':'عرض الكل','All work statuses':'كل حالات العمل','Open':'فتح','Preview':'معاينة','Preview only':'معاينة فقط','View':'عرض','+ New project':'+ مشروع جديد','WhatsApp number missing':'رقم الواتساب مفقود','Open settings':'فتح الإعدادات','Site content is not in the database yet':'محتوى الموقع غير موجود في قاعدة البيانات بعد','Import current site content':'استيراد محتوى الموقع الحالي','No active projects. Create one with + New project.':'لا توجد مشاريع جارية. أنشئ واحداً بزر + مشروع جديد.','No unread messages.':'لا توجد رسائل جديدة.','No unpaid invoices.':'لا توجد فواتير مستحقة.','Progress saved.':'تم حفظ التقدم.','Status updated.':'تم تحديث الحالة.','Site content imported':'تم استيراد محتوى الموقع','Import partly failed.':'فشل استيراد بعض الصفوف — تحقق من الصلاحيات.','Preview only — import the current site content into the database first, then you can edit.':'وضع المعاينة فقط — استورد محتوى الموقع الحالي إلى قاعدة البيانات أولاً لتتمكن من التعديل.','Saving...':'جارٍ الحفظ…','Saved':'تم الحفظ','Unsaved changes':'تغييرات غير محفوظة','Auto-saved':'حُفظ تلقائيًا','Save failed — retry':'فشل الحفظ — إعادة المحاولة','All changes are saved automatically.':'كل التغييرات تُحفظ تلقائيًا.','Reset':'إعادة تعيين','All visibility':'كل حالات الظهور','All categories':'كل التصنيفات','Search title / slug / client...':'ابحث بالعنوان / الرابط / العميل...','Select all visible':'تحديد كل الظاهرين','More':'المزيد','Order':'الترتيب','Identity & branding':'الهوية والعلامة','Contact & social':'التواصل والشبكات','Finance defaults':'الإعدادات المالية','About / bio':'النبذة التعريفية','Save now':'حفظ الآن','Close':'إغلاق','Type':'النوع','Required field missing.':'حقل مطلوب ناقص.','Client name or project is required.':'اسم العميل أو المشروع مطلوب.','Update progress':'تحديث التقدم',
      'Title is required (at least one language).':'العنوان مطلوب (لغة واحدة على الأقل).','Name is required.':'الاسم مطلوب.','Invoice number is required.':'رقم الفاتورة مطلوب.','Select an invoice.':'اختر فاتورة.','Amount must be greater than zero.':'يجب أن يكون المبلغ أكبر من صفر.',
      'Type a project title to create and save it automatically.':'اكتب عنوان المشروع ليُنشأ ويُحفظ تلقائيًا.','Type a service title to create and save it automatically.':'اكتب عنوان الخدمة لإنشائها وحفظها تلقائيًا.','Type a technology name to create and save it automatically.':'اكتب اسم التقنية لإنشائها وحفظها تلقائيًا.','Type an experience title to create and save it automatically.':'اكتب عنوان الخبرة لإنشائها وحفظها تلقائيًا.','Type a design title to create and save it automatically.':'اكتب عنوان التصميم لإنشائه وحفظه تلقائيًا.','Enter a client name or pick a project to create and save the invoice automatically.':'أدخل اسم العميل أو اختر مشروعًا لإنشاء الفاتورة وحفظها تلقائيًا.','Select an invoice and enter an amount to record the payment automatically.':'اختر فاتورة وأدخل المبلغ لتسجيل الدفعة تلقائيًا.',
      'Move up':'تحريك لأعلى','Move down':'تحريك لأسفل','Order updated.':'تم تحديث الترتيب.','selected':'محدد','Try clearing the search or filters.':'جرّب مسح البحث أو الفلاتر.','Click "+ Add project" to create your first project.':'اضغط «+ إضافة مشروع» لإنشاء أول مشروع.','No projects match your search/filter.':'لا توجد مشاريع تطابق البحث أو الفلتر.',
      'Ongoing':'قيد الإنجاز','Finished':'مكتملة','Ongoing projects':'المشاريع قيد الإنجاز','Completed projects':'المشاريع المكتملة','Not shown on the site':'لا يظهر في الموقع','Published on the site':'منشور في الموقع','Unpublished':'غير منشور','Finish project':'إنهاء المشروع','Finish selected':'إنهاء المحدد','Publish selected':'نشر المحدد','Unpublish selected':'إلغاء نشر المحدد','Publish to site':'نشر في الموقع','Unpublish':'إلغاء النشر','Return to in progress':'إرجاع إلى قيد الإنجاز',
      'Finish the selected project(s)? They will move to Completed and stay hidden until you publish them.':'إنهاء المشاريع المحددة؟ ستنتقل إلى تبويب «مكتملة» وتبقى مخفية حتى تنشرها.','Publish this project to the public site?':'نشر هذا المشروع في الموقع العام؟','Unpublish this project? Visitors will not see it anymore.':'إلغاء نشر هذا المشروع؟ لن يراه الزوار بعد الآن.','Return this project to in-progress? It will be hidden from the public site.':'إرجاع هذا المشروع إلى قيد الإنجاز؟ سيُخفى من الموقع العام.','Finish this project? It moves to Completed with progress 100% and stays hidden until you publish it.':'إنهاء هذا المشروع؟ سينتقل إلى «مكتملة» بتقدم 100% ويبقى مخفيًا حتى تنشره.',
      'Project completed and moved to Completed.':'تم إنهاء المشروع ونقله إلى «مكتملة».','Project returned to in-progress.':'تم إرجاع المشروع إلى قيد الإنجاز.','Project published.':'تم نشر المشروع.','Project unpublished.':'تم إلغاء نشر المشروع.','Selected projects updated.':'تم تحديث المشاريع المحددة.','Only completed projects can be published.':'لا يمكن نشر إلا المشاريع المكتملة.',
      'Database upgrade required':'الترقية مطلوبة في قاعدة البيانات','Copy SQL':'نسخ SQL','SQL copied — paste it in Supabase SQL Editor and run it.':'تم نسخ SQL — الصقه في Supabase SQL Editor ونفّذه.','Run supabase/upgrade-projects.sql in the Supabase SQL Editor to enable the in-progress/completed separation and device uploads storage policies.':'نفّذ ملف supabase/upgrade-projects.sql في Supabase SQL Editor لتفعيل فصل «قيد الإنجاز/مكتملة» وسياسات رفع الصور.',
      'Cover image':'صورة الغلاف','Gallery images':'صور المعرض','Design image':'صورة التصميم','Choose image':'اختيار صورة','Choose images':'اختيار صور','Remove':'إزالة','Replace':'استبدال','Uploading...':'جارٍ رفع الصورة...','Image uploaded.':'تم رفع الصورة.','Files must be images (JPG/PNG/WebP/GIF/SVG).':'يجب أن تكون الملفات صورًا (JPG/PNG/WebP/GIF/SVG).','Image is too large (max 8MB).':'حجم الصورة كبير جدًا (الحد الأقصى 8 ميغابايت).','No image yet':'لا توجد صورة بعد',
      'Title (Arabic)':'العنوان (عربي)','Short description (Arabic)':'وصف مختصر (عربي)','Full description (Arabic)':'الوصف الكامل (عربي)','Problem (Arabic)':'المشكلة (عربي)','Solution (Arabic)':'الحل (عربي)','My role (Arabic)':'دوري (عربي)','Result / outcome (Arabic)':'النتيجة (عربي)','Features — one per line (Arabic)':'المميزات — سطر لكل ميزة (عربي)','Write once in Arabic — the site translates to EN/FR automatically.':'اكتب مرة واحدة بالعربية — الموقع يترجم تلقائيًا إلى الإنجليزية والفرنسية.','Arabic title is required.':'العنوان العربي مطلوب.','Type an Arabic project title to create and save it automatically.':'اكتب عنوان المشروع بالعربية ليُنشأ ويُحفظ تلقائيًا.',
      'Auto-translation (EN / FR)':'الترجمة التلقائية (الإنجليزية / الفرنسية)','Retranslate':'إعادة الترجمة','Translating...':'جارٍ الترجمة...','Translation done':'تمت الترجمة ✓','Translation failed — Arabic will be shown to visitors.':'تعذرت الترجمة — سيظهر النص العربي للزوار.','Nothing new to translate.':'لا جديد للترجمة.','English translation':'الترجمة الإنجليزية','French translation':'الترجمة الفرنسية','Manual edits here are kept — retranslating overwrites them.':'تعديلاتك اليدوية هنا محفوظة — «إعادة الترجمة» تستبدلها.','In-progress project: hidden from the public site. The client follows it via the secret tracking link.':'مشروع قيد الإنجاز: مخفي عن الموقع العام. العميل يتابعه عبر رابط التتبع السري.','Completed project':'مشروع مكتمل','Upload images from your device — no URLs needed.':'ارفع الصور من جهازك — بدون روابط.','No completed projects yet.':'لا توجد مشاريع مكتملة بعد.','Finish an in-progress project and it will appear here.':'أنهِ مشروعًا قيد الإنجاز وسيظهر هنا.','No in-progress projects.':'لا توجد مشاريع قيد الإنجاز.',
      'Write each project once in Arabic — EN/FR translations are added automatically. In-progress projects never appear on the public site.'
         :'اكتب كل مشروع مرة واحدة بالعربية — تُضاف الترجمات الإنجليزية والفرنسية تلقائيًا. المشاريع قيد الإنجاز لا تظهر أبدًا في الموقع العام.',
      'Confirm':'تأكيد','Confirm delete':'تأكيد الحذف','Delete project':'حذف المشروع','Delete file':'حذف الملف','Delete invoice':'حذف الفاتورة','Delete payment':'حذف الدفعة','Import':'استيراد','Reset view':'إعادة تعيين العرض','Edit service':'تعديل خدمة','Add service':'إضافة خدمة','Edit technology':'تعديل تقنية','Add technology':'إضافة تقنية','Edit experience':'تعديل محطة خبرة','Add experience':'إضافة محطة خبرة','Edit design':'تعديل تصميم','Add design':'إضافة تصميم','Message':'رسالة','Client tracking link':'رابط متابعة العميل','Create invoice':'إنشاء فاتورة','Nothing urgent today.':'لا شيء عاجل اليوم.','Refreshed.':'تم التحديث.',
      'Some fields were NOT saved because database columns are missing':'لم تُحفظ بعض الحقول لأن أعمدة قاعدة البيانات ناقصة','Run the latest Supabase migration, then save again.':'نفّذ أحدث تحديث لقاعدة البيانات ثم احفظ من جديد.','Supabase is not configured. Set js/config.js first.':'لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.','Sign in required. Please sign in again to create or edit invoices.':'يلزم تسجيل الدخول. سجّل الدخول من جديد لإنشاء الفواتير أو تعديلها.',
      'In-progress project':'مشروع قيد الإنجاز','Essential Info (Client Tracking)':'المعلومات الأساسية (متابعة العميل)','Showcase mockup style':'نمط نموذج العرض','Auto (from project type)':'تلقائي (حسب نوع المشروع)','3-phone coverflow (like reference)':'ثلاثة هواتف متدفقة','Single phone':'هاتف واحد','Laptop / browser frame':'إطار حاسوب محمول / متصفح','Dual laptop':'حاسوبان محمولان','Matches the reference showcase motion/layout while keeping Red1 identity.':'يطابق حركة العرض وتخطيطه مع الحفاظ على هوية Red1.','Client & Finance':'العميل والمالية','Publishing Details (shown on public site)':'تفاصيل النشر (تظهر في الموقع العام)','Select technologies used in this project':'اختر التقنيات المستخدمة في هذا المشروع','Project Builder — Mockup Settings, Case Study Sections, Gallery & Links':'منشئ المشروع — إعدادات النموذج وأقسام دراسة الحالة والمعرض والروابط','Published on site':'منشور في الموقع','Project type is required.':'نوع المشروع مطلوب.','Category is required.':'التصنيف مطلوب.',
      'Bank transfer':'تحويل بنكي','Cash':'نقدًا','Card':'بطاقة','Other':'أخرى','All languages':'كل اللغات','English':'الإنجليزية','Français':'الفرنسية','Web':'موقع','Mobile':'تطبيق جوال','Software':'برمجيات','Automation':'أتمتة وبوتات','Desktop':'سطح المكتب','Live':'متاح الآن','In Development':'قيد التطوير','Prototype':'نموذج أولي','MVP':'منتج أولي قابل للاستخدام','Full Project':'مشروع كامل','Untitled':'بدون عنوان','Copy URL':'نسخ الرابط','Copied!':'تم النسخ!','Mark read':'تعليم كمقروءة','Mark unread':'تعليم كغير مقروءة','Mark as read':'تعليم كمقروءة','Copy reply template':'نسخ قالب الرد','Create project':'إنشاء مشروع',
    },
  };
  const VIEW_TITLES = {
    ar: { dashboard:['الرئيسية','كل عملك اليومي في مكان واحد.'], settings:['الإعدادات','الملف الشخصي والهوية وروابط التواصل والنبذة التعريفية.'], projects:['المشاريع','أنشئ وأدر مشاريعك وعملاءك وروابط المتابعة.'], designs:['التصاميم','أدر لقطات التصميم المعروضة في صفحة التصاميم.'], services:['الخدمات','أدر الخدمات التي تقدمها.'], technologies:['التقنيات','أدر أدواتك وتقنياتك.'], experience:['الخبرة','أدر محطات مسيرتك المهنية.'], messages:['الرسائل','الرسائل المرسلة من نموذج التواصل.'], content:['محتوى الصفحات','حرّر نصوص الواجهة والاستوديو وصفحة «من أنا».'], media:['مكتبة الوسائط','أدر الصور والملفات المرفوعة.'], finance:['المالية','المدخول والفواتير والمدفوعات ورسائل العملاء والتسليم.'] },
  };
  const PROPER_NOUNS = new Set(['Red1 Studio','GitHub','LinkedIn','Facebook','Instagram','WhatsApp','Figma','Behance','YouTube','Vimeo','PayPal','Wise','Supabase','JSON','PDF','MVP','SaaS','DZD','USD','EUR','GBP']);
  function tUI(text) {
    const raw = String(text ?? '');
    if (!raw) return raw;
    if (/[\u0600-\u06FF]/.test(raw)) return raw;
    const dict = UI_TEXT.ar || {};
    if (dict[raw] !== undefined) return dict[raw];
    if (PROPER_NOUNS.has(raw.trim())) return raw;
    console.warn('نص واجهة غير مترجم:', raw);
    return '—';
  }
  function localizeMessage(msg) {
    let text = String(msg ?? '');
    if (!text) return text;
    const dict = UI_TEXT.ar || {};
    if (dict[text] !== undefined) return dict[text];
    const rules = [
      [/^Failed:?\s*/i, 'فشل الإجراء. '],
      [/^Save failed:?\s*/i, 'فشل الحفظ. '],
      [/^Delete failed:?\s*/i, 'فشل الحذف. '],
      [/^Upload failed:?\s*/i, 'فشل الرفع. '],
      [/^Copy failed:?\s*/i, 'فشل النسخ. '],
      [/^Refresh failed:?\s*/i, 'فشل التحديث. '],
      [/^Reorder failed:?\s*/i, 'فشلت إعادة الترتيب. '],
      [/^Bulk action failed:?\s*/i, 'فشل الإجراء الجماعي. '],
      [/^Export failed:?\s*/i, 'فشل التصدير. '],
      [/^Import failed:?\s*/i, 'فشل الاستيراد. '],
      [/^Generation failed:?\s*/i, 'فشل توليد الرابط. '],
      [/^Revoke failed:?\s*/i, 'فشل إلغاء الرابط. '],
      [/^Failed to open invoice:?\s*/i, 'تعذّر فتح الفاتورة. '],
    ];
    let prefix = '';
    for (const [re, ar] of rules) { if (re.test(text)) { prefix = ar; text = text.replace(re, ''); break; } }
    if (dict[text] !== undefined) return prefix + dict[text];
    if (/[\u0600-\u06FF]/.test(text) && !/[A-Za-z]{4,}/.test(text.replace(/Red1 Studio|GitHub|WhatsApp|Supabase|JSON|PDF/g, ''))) return prefix + text;
    const lower = text.toLowerCase();
    const known = [
      [/invalid login credentials|invalid email or password/, 'بيانات الدخول غير صحيحة. تحقق من البريد الإلكتروني وكلمة المرور.'],
      [/email not confirmed/, 'لم يتم تأكيد البريد الإلكتروني بعد.'],
      [/user not found/, 'لم يتم العثور على هذا المستخدم.'],
      [/jwt|session.*expired|refresh token/, 'انتهت جلسة الدخول. سجّل الدخول من جديد.'],
      [/permission denied|row-level security|rls|not authorized|unauthorized|forbidden/, 'لا تملك صلاحية تنفيذ هذا الإجراء. تحقق من حساب الإدارة وسياسات الأمان.'],
      [/duplicate key|already exists|unique constraint/, 'هذا العنصر موجود مسبقًا. غيّر القيمة المكررة ثم حاول من جديد.'],
      [/foreign key|violates.*constraint/, 'تعذّر الحفظ لارتباط البيانات بعنصر آخر. راجع الحقول المرتبطة.'],
      [/could not find.*column|column.*does not exist|schema cache/, 'ينقص عمود في قاعدة البيانات. نفّذ أحدث تحديث لقاعدة البيانات ثم حاول من جديد.'],
      [/relation.*does not exist|table.*does not exist/, 'ينقص جدول في قاعدة البيانات. نفّذ ملفات التحديث بالترتيب ثم حاول من جديد.'],
      [/network|fetch failed|failed to fetch|offline|timeout/, 'تعذّر الاتصال بالخادم. تحقق من الإنترنت ثم حاول من جديد.'],
      [/payload too large|file.*too large|exceeded.*size/, 'حجم الملف كبير جدًا. اختر ملفًا أصغر.'],
      [/mime type|invalid file|unsupported.*type/, 'نوع الملف غير مدعوم. اختر ملفًا آخر.'],
      [/storage.*not found|bucket not found/, 'مساحة التخزين غير موجودة. نفّذ تحديث قاعدة البيانات أولًا.'],
      [/supabase is not configured/, 'لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.'],
      [/insert did not return/, 'لم يُرجع الخادم العنصر الجديد. حاول من جديد.'],
      [/you must sign in/, 'يجب تسجيل الدخول كمدير قبل الإنشاء أو التعديل.'],
    ];
    for (const [re, ar] of known) if (re.test(lower)) return prefix + ar;
    if (/[A-Za-z]{3,}/.test(text)) return prefix + 'حدث خطأ غير متوقع. حاول مرة أخرى، وإذا تكرر الخطأ راجع إعدادات قاعدة البيانات.';
    return prefix + text;
  }
  function translateStatic(root) {
    const scope = root || document.body; if (!scope || !scope.querySelectorAll) return;
    const dict = UI_TEXT.ar || {};
    scope.querySelectorAll('*').forEach(el => {
      if (el.children.length === 0 && el.textContent && dict[el.textContent.trim()] !== undefined) {
        el.textContent = dict[el.textContent.trim()];
      }
      ['placeholder','aria-label','title','alt'].forEach(attr => {
        const v = el.getAttribute && el.getAttribute(attr);
        if (v && dict[v.trim()] !== undefined) el.setAttribute(attr, dict[v.trim()]);
      });
    });
  }
  function refreshViewTitle() {
    const pack = VIEW_TITLES.ar[state.currentView] || VIEW_TITLES.ar.dashboard;
    const vt = document.getElementById('viewTitle'), vs = document.getElementById('viewSubtitle');
    if (vt) vt.textContent = pack[0];
    if (vs) vs.textContent = pack[1];
    return pack;
  }
  function applyAdminLang(lang, rerender = true) {
    state.adminLang = 'ar';
    try { localStorage.setItem('r1_admin_lang', 'ar'); } catch {}
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
    refreshViewTitle();
    if (rerender && typeof renderProjects === 'function') {
      try { renderProjects(); } catch {}
      try { renderServices(); } catch {}
      try { renderTech(); } catch {}
      try { renderExperience(); } catch {}
      try { renderDesigns(); } catch {}
      try { renderMessages(); } catch {}
      try { renderInvoicesTable(); } catch {}
      try { renderPaymentsTable(); } catch {}
      try { renderFinanceOverview(); } catch {}
      try { renderDashboard(); } catch {}
      try { renderClientWorkspace(); } catch {}
    }
    translateStatic(document.body);
    refreshViewTitle();
    if (saveInd && saveInd.dataset.state && saveInd.dataset.state !== 'idle') {
      setSaveIndicator(saveInd.dataset.state, saveInd.dataset.state === 'error' ? lastFailedSave ? new Error(saveInd.title) : null : undefined);
    }
  }
  function currencyLabel(code) {
    return ({ DZD: 'دينار جزائري (DZD)', USD: 'دولار أمريكي (USD)', EUR: 'يورو (EUR)', GBP: 'جنيه إسترليني (GBP)' })[code] || code || '';
  }
  function currencyOptionsHtml(selected) {
    return ['DZD','USD','EUR','GBP'].map(c => `<option value="${c}" ${selected === c ? 'selected' : ''}>${esc(currencyLabel(c))}</option>`).join('');
  }
  function fmtMoney(amount, currency) {
    const cur = currency || (state.settings && state.settings.default_currency) || 'DZD';
    try { return new Intl.NumberFormat('ar-DZ', { style:'currency', currency: cur, maximumFractionDigits: 2 }).format(Number(amount || 0)); }
    catch { return `${Number(amount || 0).toLocaleString('ar-DZ')} ${currencyLabel(cur)}`; }
  }
  function fmtDateOnly(d) {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('ar-DZ', { year:'numeric', month:'long', day:'numeric' }); } catch { return '—'; }
  }
  function todayISO() { return new Date().toISOString().slice(0,10); }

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
    const localized = localizeMessage(msg);
    globalStatus.textContent = localized;
    if (type === 'success') setTimeout(() => { if (globalStatus.textContent === localized) globalStatus.className = 'form-status'; }, 3500);
  }
  function clearGlobalStatus() { globalStatus.className = 'form-status'; globalStatus.textContent = ''; }

  function showLoginStatus(type, msg) {
    loginStatus.className = 'form-status show ' + (type || '');
    loginStatus.textContent = localizeMessage(msg);
  }

  // ---------- Auto-save engine (changes are saved without pressing Save) ----------
  const SAVE_DELAY = 600;
  const pendingSaves = new Map();
  let saveQueue = Promise.resolve();
  let saveInFlight = 0;
  let lastFailedSave = null;
  const saveInd = document.getElementById('saveIndicator');
  const saveIndText = document.getElementById('saveIndicatorText');
  function saveTimeLabel(d) {
    try { return d.toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' }); }
    catch { return ''; }
  }
  function setSaveIndicator(kind, detail) {
    if (!saveInd || !saveIndText) return;
    const labels = { pending: tUI('Unsaved changes'), saving: tUI('Saving...'), saved: tUI('Saved'), error: tUI('Save failed — retry') };
        saveInd.dataset.state = kind;
    saveIndText.textContent = labels[kind] || '';
    if (kind === 'saved') {
      const when = detail instanceof Date ? detail : new Date();
      saveInd.title = tUI('All changes are saved automatically.') + ' ' + saveTimeLabel(when);
    } else if (kind === 'error') {
      saveInd.title = detail && detail.message ? detail.message : tUI('Save failed — retry');
    } else {
      saveInd.title = labels[kind] || '';
    }
  }
  if (saveInd) saveInd.addEventListener('click', () => {
    if (lastFailedSave) { const fn = lastFailedSave; lastFailedSave = null; enqueueAutoSave(fn); }
  });
  window.addEventListener('r1:missing-columns', (e) => {
    const cols = (e.detail && e.detail.columns) || [];
    if (cols.length) showGlobalStatus('error', '⚠ ' + tUI('Some fields were NOT saved because database columns are missing') + ': ' + cols.join(', ') + '. ' + tUI('Run the latest Supabase migration, then save again.'));
  });
  window.addEventListener('beforeunload', (e) => {
    if (pendingSaves.size || saveInFlight || lastFailedSave) { e.preventDefault(); e.returnValue = ''; }
  });
  window.addEventListener('online', () => { if (lastFailedSave) { const fn = lastFailedSave; lastFailedSave = null; enqueueAutoSave(fn); } });
  function enqueueAutoSave(run) {
    saveInFlight++;
    setSaveIndicator('saving');
    saveQueue = saveQueue.then(async () => {
      try {
        await run();
        lastFailedSave = null;
        if (saveInFlight === 1 && pendingSaves.size === 0) setSaveIndicator('saved', new Date());
      } catch (err) {
        console.error('Auto-save failed:', err);
        lastFailedSave = run;
        setSaveIndicator('error', err);
        showGlobalStatus('error', tUI('Save failed — retry') + ': ' + (err && err.message ? err.message : err));
      } finally {
        saveInFlight = Math.max(0, saveInFlight - 1);
      }
    });
    return saveQueue;
  }
  function scheduleAutoSave(key, run, delay = SAVE_DELAY) {
    const existing = pendingSaves.get(key);
    if (existing) clearTimeout(existing.timer);
    const timer = setTimeout(() => {
      const cur = pendingSaves.get(key);
      if (!cur || cur.timer !== timer) return;
      pendingSaves.delete(key);
      enqueueAutoSave(run);
    }, delay);
    pendingSaves.set(key, { timer, run });
    setSaveIndicator('pending');
  }
  function flushAutoSaveKey(key) {
    const entry = pendingSaves.get(key);
    if (!entry) return saveQueue;
    clearTimeout(entry.timer);
    pendingSaves.delete(key);
    return enqueueAutoSave(entry.run);
  }
  async function flushAllPendingSaves() {
    const keys = Array.from(pendingSaves.keys());
    await Promise.all(keys.map(k => flushAutoSaveKey(k)));
  }
  function cancelAutoSave(key) {
    const entry = pendingSaves.get(key);
    if (entry) { clearTimeout(entry.timer); pendingSaves.delete(key); }
  }
  // Run an inline table/card change through the save indicator.
  function saveInline(run) { return enqueueAutoSave(run); }
  function resetSaveIndicatorIfIdle() {
    if (saveInFlight === 0 && pendingSaves.size === 0 && !lastFailedSave) setSaveIndicator('idle');
  }

  // Modal forms: every edit is captured and saved automatically.
  // - A new row is created as soon as the minimum fields exist (never on close).
  // - Later edits update the same row by id (no duplicates).
  // - Closing the modal flushes any debounced draft immediately.
  let modalAutoSaver = null;
  function createModalAutoSave(opts) {
    const { table, item, collect, validate, minimum, createHint, reload, statusId, afterSave, onCreated } = opts;
    let recordId = item && item.id ? item.id : null;
    let pending = null;
    const setStatus = (kind, msg) => {
      const s = statusId ? document.getElementById(statusId) : null;
      if (!s) return;
      s.className = 'form-status show' + (kind ? ' ' + kind : '');
      s.textContent = localizeMessage(msg || '');
    };
    const write = async (payload) => {
      if (!canWrite()) throw new Error('لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.');
      if (isPreviewTable(table)) throw new Error(tUI('Preview only — import the current site content into the database first, then you can edit.'));
      if (recordId) {
        const res = await DB.update(table, recordId, payload);
        if (res && res.id) recordId = res.id;
      } else {
        const res = await DB.insert(table, payload);
        const row = Array.isArray(res) ? res[0] : res;
        if (row && row.id) recordId = row.id;
        else if (!row) throw new Error('لم يُرجع الخادم العنصر الجديد. حاول من جديد.');
        if (onCreated) { try { onCreated(recordId); } catch (e) { console.warn(e); } }
        const footBtn = modalFoot ? modalFoot.querySelector('.btn-primary') : null;
        if (footBtn) { footBtn.textContent = tUI('Save now'); }
      }
      if (reload) { try { await reload(); } catch (e) { console.warn(e); } }
      if (afterSave) { try { await afterSave(payload, recordId); } catch (e) { console.warn(e); } }
      try { if (typeof renderDashboard === 'function') renderDashboard(); } catch {}
    };
    const runWrite = async (payload) => {
      try {
        await write(payload);
        setStatus('success', tUI('Auto-saved'));
      } catch (err) {
        console.error(err);
        setStatus('error', tUI('Save failed — retry') + ': ' + (err.message || err));
        throw err;
      }
    };
    const onChange = () => {
      if (!state.user) { setStatus('error', 'يجب تسجيل الدخول كمدير قبل الإنشاء أو التعديل.'); return; }
      if (!canWrite()) { setStatus('error', 'لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.'); return; }
      if (isPreviewTable(table)) { setStatus('error', tUI('Preview only — import the current site content into the database first, then you can edit.')); return; }
      if (!recordId && minimum && !minimum()) {
        pending = null;
        cancelAutoSave('modal');
        setStatus('', createHint || '');
        return;
      }
      let payload;
      try { payload = collect(); } catch (err) { setStatus('error', (err && err.message) || String(err)); return; }
      const problem = validate ? validate(payload) : null;
      if (problem) {
        pending = null;
        cancelAutoSave('modal');
        setStatus('error', problem);
        return;
      }
      pending = payload;
      setStatus('', tUI('Saving...'));
      scheduleAutoSave('modal', () => {
        const p = pending; pending = null;
        return runWrite(p);
      });
    };
    const flushNow = () => {
      if (!pending) return Promise.resolve();
      const payload = pending; pending = null;
      cancelAutoSave('modal');
      return enqueueAutoSave(() => runWrite(payload));
    };
    const flushOnClose = () => {
      if (!pending) return;
      const payload = pending; pending = null;
      cancelAutoSave('modal');
      enqueueAutoSave(() => runWrite(payload));
    };
    const bind = () => {
      modalBody.oninput = onChange;
      modalBody.onchange = onChange;
    };
    return { bind, onChange, flushNow, flushOnClose, get id() { return recordId; } };
  }

  function openModal(title, bodyHTML, footHTML) {
    if (modalAutoSaver) { modalAutoSaver.flushOnClose(); modalAutoSaver = null; }
    modalBody.oninput = null;
    modalBody.onchange = null;
    const mc=document.getElementById('modalClose'); if(mc) mc.onclick=null;
    const mb=document.getElementById('modalBackdrop'); if(mb) mb.onclick=null;
    modalTitle.textContent = title;
    modalTitle.dataset.enText = title;
    modalBody.innerHTML = bodyHTML;
    modalFoot.innerHTML = footHTML || '';
    translateStatic(modal);
    modalTitle.textContent = tUI(title);
    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    if (modalAutoSaver) { modalAutoSaver.flushOnClose(); modalAutoSaver = null; }
    modalBody.oninput = null;
    modalBody.onchange = null;
    modal.classList.remove('show');
    document.body.style.overflow = '';
  }
  $('#modalClose').addEventListener('click', closeModal);
  $('#modalBackdrop').addEventListener('click', closeModal);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('.stacked-dialog')) closeModal(); });

  function stackedDialog({ title, bodyHTML, okLabel, cancelLabel, danger, prompt }) {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'stacked-dialog show';
      wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true');
      wrap.innerHTML = `<div class="stacked-dialog-backdrop"></div><div class="stacked-dialog-panel"><div class="modal-head"><h3>${esc(tUI(title))}</h3><button type="button" class="icon-btn" data-sd-cancel aria-label="إغلاق">×</button></div><div class="modal-body">${bodyHTML}</div><div class="modal-foot"><button type="button" class="btn btn-outline" data-sd-cancel>${esc(tUI(cancelLabel || 'إلغاء'))}</button><button type="button" class="btn btn-primary" data-sd-ok style="${danger ? 'background:#dc2626;border-color:#dc2626;' : ''}">${esc(tUI(okLabel || 'Confirm'))}</button></div></div>`;
      document.body.appendChild(wrap);
      const prevFocus = document.activeElement;
      const done = (v) => { wrap.remove(); document.removeEventListener('keydown', onKey, true); if (prevFocus && prevFocus.focus) prevFocus.focus(); resolve(v); };
      const okValue = () => prompt ? ((wrap.querySelector('#promptInput') || {}).value || '').trim() : true;
      const cancelValue = () => prompt ? '' : false;
      const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(cancelValue()); } };
      document.addEventListener('keydown', onKey, true);
      wrap.querySelectorAll('[data-sd-cancel]').forEach(b => b.addEventListener('click', () => done(cancelValue())));
      wrap.querySelector('.stacked-dialog-backdrop').addEventListener('click', () => done(cancelValue()));
      wrap.querySelector('[data-sd-ok]').addEventListener('click', () => done(okValue()));
      setTimeout(() => { const f = wrap.querySelector(prompt ? '#promptInput' : '[data-sd-ok]'); if (f) f.focus(); }, 30);
    });
  }
  function confirmDialog(message, dangerLabel) {
    return stackedDialog({ title: 'تأكيد', bodyHTML: `<div class="confirm-body">${esc(message)}</div>`, okLabel: dangerLabel || 'تأكيد', danger: !!dangerLabel });
  }
  function promptDialog(message, title) {
    return stackedDialog({ title: title || 'إدخال نص', bodyHTML: `<div class="field"><label>${esc(message)}</label><textarea class="textarea" id="promptInput" rows="4" dir="rtl"></textarea></div>`, okLabel: 'إرسال', cancelLabel: 'إلغاء', prompt: true });
  }
  function allLangs(v) {
    if (!v) return '';
    if (typeof v === 'string') return v;
    if (Array.isArray(v)) return v.join(' ');
    if (typeof v === 'object') return [v.en, v.fr, v.ar].filter(Boolean).join(' ');
    return String(v);
  }
  function matchesQuery(item, q, fields) {
    if (!q) return true;
    const hay = fields.map(f => allLangs(typeof f==='function'?f(item):item[f])).join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every(t => hay.includes(t));
  }
  function setupLangTabs(root) {
    const body = root || modalBody;
    // annotate fields by label language marker
    body.querySelectorAll('.field').forEach(el => {
      const label = el.querySelector('label');
      if (!label) return;
      const t = label.textContent || '';
      if (/\(EN\)/.test(t)) el.dataset.langField = 'en';
      else if (/\(FR\)/.test(t)) el.dataset.langField = 'fr';
      else if (/\(AR\)/.test(t)) el.dataset.langField = 'ar';
    });
    if (!body.querySelector('[data-lang-field]')) return;
    const tabs = document.createElement('div');
    tabs.className = 'lang-tabs';
    tabs.innerHTML = `<button type="button" data-ltab="all" class="active">كل اللغات</button><button type="button" data-ltab="ar">العربية</button><button type="button" data-ltab="en">الإنجليزية</button><button type="button" data-ltab="fr">الفرنسية</button>`;
    body.prepend(tabs);
    tabs.querySelectorAll('[data-ltab]').forEach(btn => btn.addEventListener('click', () => {
      tabs.querySelectorAll('[data-ltab]').forEach(b=>b.classList.toggle('active', b===btn));
      const mode = btn.dataset.ltab;
      body.querySelectorAll('[data-lang-field]').forEach(el => { el.style.display = (mode==='all' || el.dataset.langField===mode) ? '' : 'none'; });
    }));
  }
  function bindImagePreview(inputId, previewBeforeEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    let wrap = input.closest('.field') || input.parentElement;
    if (!wrap) return;
    let img = wrap.querySelector('.img-preview');
    if (!img) { img = document.createElement('img'); img.className='img-preview'; img.alt=''; wrap.appendChild(img); }
    const upd = () => { const u=input.value.trim(); if (u) { img.src=u; img.classList.add('show'); } else img.classList.remove('show'); };
    input.addEventListener('input', upd); upd();
  }
  async function moveItem(table, list, id, dir, reloadFn) {
    if (blockIfPreview(table)) return;
    const idx = list.findIndex(x => String(x.id)===String(id));
    if (idx < 0) return;
    const otherIdx = dir === -1 ? idx-1 : idx+1;
    if (otherIdx < 0 || otherIdx >= list.length) return;
    const a = list[idx], b = list[otherIdx];
    const aOrder = Number(a.sort_order||0), bOrder = Number(b.sort_order||0);
    try {
      await DB.update(table, a.id, { sort_order: bOrder });
      await DB.update(table, b.id, { sort_order: aOrder });
      // if orders equal, renumber whole list to be safe
      if (aOrder === bOrder) {
        for (let i=0;i<list.length;i++) { const it=list[i]; const target = i===idx? otherIdx : (i===otherIdx? idx : i); if (Number(it.sort_order||0)!==(target+1)*10) await DB.update(table, it.id, {sort_order:(target+1)*10}); }
      }
      showGlobalStatus('success', tUI('Order updated.'));
      await reloadFn();
    } catch(e){ console.error(e); showGlobalStatus('error','فشلت إعادة الترتيب. '+(e.message||e)); }
  }
  function updateBulkBar(key, barId) {
    const bar = document.getElementById(barId); if(!bar) return;
    const n = state.selected[key].size;
    bar.classList.toggle('show', n>0);
    const c = bar.querySelector('[data-bulk-count]'); if(c) { c.textContent = n + ' ' + tUI('selected'); }
  }
  function bindBulk(key, table, reloadFn) {
    const map = { projects:'projectBulkBar', designs:'designBulkBar', services:'serviceBulkBar', technologies:'techBulkBar', experiences:'expBulkBar' };
    const bar = document.getElementById(map[key]); if(!bar) return;
    bar.querySelectorAll('[data-bulk]').forEach(btn => btn.addEventListener('click', async () => {
      if (blockIfPreview(table)) return;
      const ids = Array.from(state.selected[key].state ? [] : state.selected[key]);
      if (!ids.length) return;
      const action = btn.dataset.bulk;
      if (action==='delete') { if (!(await confirmDialog(`حذف ${ids.length} عنصر محدد؟ لا يمكن التراجع عن هذا الإجراء.`, 'حذف'))) return; }
      try {
        if (action==='delete') await DB.bulkDelete(table, ids);
        else await DB.bulkUpdate(table, ids, { published: action==='publish' });
        state.selected[key].clear();
        showGlobalStatus('success', action==='delete' ? 'تم حذف العناصر المحددة.' : 'تم تحديث العناصر المحددة.');
        await reloadFn(); renderDashboard();
      } catch(e){ console.error(e); showGlobalStatus('error','فشل الإجراء الجماعي. '+(e.message||e)); }
    }));
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleString('ar-DZ', { year:'numeric', month:'long', day:'numeric', hour:'2-digit', minute:'2-digit' }); } catch { return '—'; }
  }

  function val(id) { const el = document.getElementById(id); return el ? el.value : ''; }
  function checked(id) { const el = document.getElementById(id); return el ? !!el.checked : false; }

  function pick(obj, lang) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.en || obj.fr || obj.ar || '';
  }

  function normalizeProject(p) {
    const firstObj = (...vs) => { for (const v of vs) { if (v && typeof v === 'object') return v; } const s = vs.find(v => typeof v === 'string' && v); return s ? { en: s, fr: '', ar: '' } : { en: '', fr: '', ar: '' }; };
    return {
      id: p.id,
      slug: p.slug || '',
      title: typeof p.title === 'object' ? p.title : { en: p.title || '', fr: p.title || '', ar: p.title || '' },
      category: p.category || 'web',
      type: p.type || (p.category === 'mobile' ? 'mobile' : 'web'),
      short_description: firstObj(p.short_description, p.summary),
      full_description: firstObj(p.full_description, p.description, p.summary),
      problem: typeof p.problem === 'object' ? p.problem : { en: p.problem || '', fr: '', ar: '' },
      solution: typeof p.solution === 'object' ? p.solution : { en: p.solution || '', fr: '', ar: '' },
      role: typeof p.role === 'object' ? p.role : { en: p.role || '', fr: '', ar: '' },
      features: Array.isArray(p.features) ? p.features : (p.features && typeof p.features === 'object' ? p.features : (typeof p.features === 'string' ? p.features.split('\n').map(s=>s.trim()).filter(Boolean) : [])),
      tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack : (Array.isArray(p.tech) ? p.tech : (typeof p.tech_stack === 'string' ? p.tech_stack.split(',').map(s=>s.trim()).filter(Boolean) : [])),
      image_url: p.image_url || p.image || '',
      gallery: Array.isArray(p.gallery) ? p.gallery : [],
      live_url: p.live_url || '',
      github_url: p.github_url || '',
      download_url: p.download_url || '',
      video_url: p.video_url || '',
      result: (p.result && typeof p.result === 'object') ? p.result : ((p.results && typeof p.results === 'object') ? p.results : { en: p.result || p.results || '', fr: '', ar: '' }),
      featured: !!p.featured,
      published: p.published !== false,
      is_completed: p.is_completed === true,
      project_type: p.project_type || 'full',
      cover_images: Array.isArray(p.cover_images) ? p.cover_images : [],
      cover_display_mode: ['auto','phone','laptop','both'].includes(p.cover_display_mode) ? p.cover_display_mode : 'auto',
      logo: p.logo || '',
      timeline: normalizeTimeline(p.timeline),
      client_media_unlock_at: Number(p.client_media_unlock_at ?? 40),
      client_preview_unlock_at: Number(p.client_preview_unlock_at ?? 60),
      preview_version: p.preview_version || '',
      delivery_url: p.delivery_url || '',
      delivery_notes: p.delivery_notes || '',
      delivery_confirmed_at: p.delivery_confirmed_at || null,
      warranty_start_at: p.warranty_start_date || p.warranty_start_at || p.warranty_starts_at || p.warranty_start || null,
      warranty_end_at: p.warranty_end_date || p.warranty_end_at || p.warranty_ends_at || p.warranty_end || p.warranty_until || null,
      payment_link: p.payment_link || p.pay_url || p.payment_url || '',
      support_enabled: p.support_enabled !== false,
      sort_order: Number(p.sort_order || 0),
      client_name: p.client_name || '',
      client_email: p.client_email || '',
      client_phone: p.client_phone || '',
      company: p.company || '',
      budget: Number(p.budget || 0),
      currency: p.currency || 'DZD',
      status: p.status || 'inquiry',
      progress_percent: Math.max(0, Math.min(100, Number(p.progress_percent || 0))),
      preview_url: p.preview_url || '',
      start_date: p.start_date || '',
      deadline: p.deadline || '',
      internal_notes: p.internal_notes || '',
      milestones: Array.isArray(p.milestones) ? p.milestones : [],
      case_year: p.case_year === null || p.case_year === undefined || p.case_year === '' ? '' : Number(p.case_year) || '',
      case_platform: ['web','mobile','desktop','saas'].includes(p.case_platform) ? p.case_platform : '',
      case_status: ['live','in_development','prototype'].includes(p.case_status) ? p.case_status : '',
      challenge_points: (p.challenge_points && typeof p.challenge_points === 'object' && !Array.isArray(p.challenge_points))
        ? p.challenge_points : { ar: Array.isArray(p.challenge_points) ? p.challenge_points : [], en: [], fr: [] },
      solution_images: Array.isArray(p.solution_images) ? p.solution_images : [],
      future_plans: (p.future_plans && typeof p.future_plans === 'object') ? p.future_plans : { ar: p.future_plans || '', en: '', fr: '' },
      mockup_settings: (p.mockup_settings && typeof p.mockup_settings === 'object' && !Array.isArray(p.mockup_settings)) ? p.mockup_settings : {},
      mockup_style: p.mockup_style || 'auto',
      showcase_screens: Array.isArray(p.showcase_screens) ? p.showcase_screens : [],
      gallery_items: Array.isArray(p.gallery_items) ? p.gallery_items : [],
      sections_config: Array.isArray(p.sections_config) ? p.sections_config : [],
      sections_order: Array.isArray(p.sections_order) ? p.sections_order : [],
      sections_visibility: (p.sections_visibility && typeof p.sections_visibility === 'object') ? p.sections_visibility : {},
      custom_links: Array.isArray(p.custom_links) ? p.custom_links : [],
      app_store_url: p.app_store_url || '',
      play_store_url: p.play_store_url || '',
      figma_url: p.figma_url || '',
      behance_url: p.behance_url || '',
    };
  }

  // ---------- Preview mode + one-time import of current site content ----------
  // Root cause of "projects missing in admin": the public site falls back to
  // js/data.js defaults when Supabase tables are empty, while the admin only
  // read the (empty) tables. Fix: (1) show the defaults as a clearly-marked
  // preview so the owner always sees what the site shows, and (2) import
  // those defaults into Supabase once (auto on first admin login, or via the
  // Import banner buttons) so every row becomes really editable. A
  // localStorage flag per table prevents re-seeding after the owner later
  // intentionally empties a table.
  const seededFlag = (t) => { try { return !!localStorage.getItem('r1_seeded_' + t); } catch { return false; } };
  const setSeededFlag = (t) => { try { localStorage.setItem('r1_seeded_' + t, '1'); } catch {} };
  function isPreviewTable(table) { return !!(state.previewOnly && state.previewOnly[table]); }
  function blockIfPreview(table) {
    if (!isPreviewTable(table)) return false;
    showGlobalStatus('error', tUI('Preview only — import the current site content into the database first, then you can edit.'));
    return true;
  }
  function asLangObj(v) { return (v && typeof v === 'object') ? v : { en: v || '', fr: '', ar: '' }; }
  function defaultProjectPayload(p) {
    return {
      slug: p.slug || '',
      category: p.category || 'web',
      type: p.type || (p.category === 'mobile' ? 'mobile' : 'web'),
      project_type: p.project_type || 'full',
      cover_images: Array.isArray(p.cover_images) ? p.cover_images : [],
      cover_display_mode: ['auto','phone','laptop','both'].includes(p.cover_display_mode) ? p.cover_display_mode : 'auto',
      mockup_settings: (p.mockup_settings && typeof p.mockup_settings === 'object' && !Array.isArray(p.mockup_settings)) ? p.mockup_settings : {},
      logo: p.logo || '',
      timeline: normalizeTimeline(p.timeline),
      client_media_unlock_at: Number(p.client_media_unlock_at ?? 40),
      client_preview_unlock_at: Number(p.client_preview_unlock_at ?? 60),
      preview_version: p.preview_version || '',
      delivery_url: p.delivery_url || '',
      delivery_notes: p.delivery_notes || '',
      delivery_confirmed_at: p.delivery_confirmed_at || null,
      title: asLangObj(p.title),
      short_description: asLangObj(p.short_description || p.summary),
      full_description: asLangObj(p.full_description || p.description || p.summary),
      problem: asLangObj(p.problem),
      solution: asLangObj(p.solution),
      role: asLangObj(p.role),
      result: asLangObj(p.result || p.results),
      features: p.features || [],
      tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack : (Array.isArray(p.tech) ? p.tech : []),
      image_url: p.image_url || p.image || '',
      gallery: Array.isArray(p.gallery) ? p.gallery : [],
      live_url: p.live_url || '', github_url: p.github_url || '', download_url: p.download_url || '', video_url: p.video_url || '',
      featured: !!p.featured, published: p.published !== false, is_completed: p.is_completed === true, sort_order: Number(p.sort_order || 0),
      status: p.status || 'inquiry', progress_percent: Number(p.progress_percent || 0),
    };
  }
  function defaultPayloads(table) {
    const D = window.DEFAULT_DATA || {};
    if (table === 'projects') return (D.projects || []).map(defaultProjectPayload);
    if (table === 'services') return (D.services || []).map((s, i) => ({ title: asLangObj(s.title), description: asLangObj(s.description), icon: s.icon || 'code', published: s.published !== false, sort_order: Number(s.sort_order ?? i) }));
    if (table === 'technologies') return (D.technologies || []).map((t, i) => ({ name: t.name || '', category: t.category || 'Tools', icon: t.icon || '', published: t.published !== false, sort_order: Number(t.sort_order ?? i) }));
    if (table === 'experiences') return (D.experiences || []).map((e, i) => ({ year: e.year || '', title: asLangObj(e.title), place: asLangObj(e.place), description: asLangObj(e.description), published: e.published !== false, sort_order: Number(e.sort_order ?? i) }));
    if (table === 'designs') return (D.designs || []).map((d, i) => ({ title: asLangObj(d.title), description: asLangObj(d.description), image_url: d.image_url || d.image || '', category: d.category || 'ui', published: d.published !== false, sort_order: Number(d.sort_order ?? i) }));
    return [];
  }
  function existingKey(table, row) {
    if (table === 'projects') return (row && row.slug) || '';
    if (table === 'technologies') return (row && row.name) || '';
    return row ? pick(row.title, 'en') : '';
  }
  async function importMissingDefaults() {
    if (!DB.enabled) return { imported: 0, failed: 0 };
    let imported = 0, failed = 0;
    for (const table of ['projects', 'services', 'technologies', 'experiences', 'designs']) {
      const existing = isPreviewTable(table) ? [] : (state[table] || []);
      const have = new Set(existing.map(r => existingKey(table, table === 'projects' ? r : r)).filter(Boolean));
      const rows = defaultPayloads(table).filter(r => !have.has(existingKey(table, r)));
      let tableFailed = 0;
      for (const row of rows) {
        try { await DB.insert(table, row); imported++; }
        catch (e) { failed++; tableFailed++; console.warn('seed failed', table, e && e.message); }
      }
      if (!tableFailed && (rows.length || existing.length)) setSeededFlag(table);
    }
    return { imported, failed };
  }
  async function reloadContentTables() {
    await Promise.all([loadProjects(), loadServices(), loadTech(), loadExperience(), loadDesigns()]);
    renderDashboard();
  }
  async function maybeAutoSeed() {
    if (state.seedAttempted || !DB.enabled) return;
    if (!Object.values(state.previewOnly).some(Boolean)) return;
    state.seedAttempted = true;
    const r = await importMissingDefaults();
    if (r.imported > 0) {
      await reloadContentTables();
      showGlobalStatus(r.failed ? 'error' : 'success', tUI('Site content imported') + (r.failed ? ' — ' + tUI('Import partly failed.') : ''));
    }
  }
  async function importDefaultsNow(btn) {
    state.seedAttempted = true;
    if (btn) btn.disabled = true;
    try {
      const r = await importMissingDefaults();
      await reloadContentTables();
      showGlobalStatus(r.failed ? 'error' : 'success', r.imported ? tUI('Site content imported') : tUI('Import partly failed.'));
    } catch (e) { console.error(e); showGlobalStatus('error', tUI('Import partly failed.')); }
    finally { if (btn) btn.disabled = false; }
  }
  function syncSeedBanners() {
    const anyPreview = Object.values(state.previewOnly).some(Boolean);
    const b = document.getElementById('seedBanner'); if (b) b.style.display = anyPreview ? 'flex' : 'none';
    const pb = document.getElementById('projectsSeedBanner'); if (pb) pb.style.display = state.previewOnly.projects ? 'flex' : 'none';
    const ub = document.getElementById('projectsUpgradeBanner');
    if (ub) ub.style.display = (state.missingIsCompleted && !isPreviewTable('projects')) ? 'flex' : 'none';
  }

  // ---------- Auth ----------
  // Temporary local trial account: ONLY when Supabase is not configured.
  const DEMO_KEY = 'r1_demo_admin';
  const demoCfg = () => (window.APP_CONFIG || {});
  const isDemoMode = () => !DB.isConfigured() && !!demoCfg().DEMO_ADMIN_EMAIL;
  const isDemoAuthed = () => isDemoMode() && localStorage.getItem(DEMO_KEY) === demoCfg().DEMO_ADMIN_EMAIL;
  const canWrite = () => DB.isConfigured() || isDemoAuthed();
  async function init() {
    applyAdminLang(state.adminLang, false);
    bindNav();
    bindLogin();
    bindActions();

    if (!DB.isConfigured()) {
      if (isDemoMode()) {
        showLoginStatus('', 'وضع تجريبي محلي (الاتصال بقاعدة البيانات غير مضبوط). سجّل الدخول بالحساب التجريبي المؤقت — سيُعطّل هذا الدخول تلقائيًا عند ضبط مفاتيح قاعدة البيانات الحقيقية.');
        const foot = document.getElementById('loginFoot');
        if (foot) foot.innerHTML = `حساب تجريبي مؤقت:<br>البريد الإلكتروني: <code dir="ltr">${esc(demoCfg().DEMO_ADMIN_EMAIL)}</code><br>كلمة المرور: <code dir="ltr">${esc(demoCfg().DEMO_ADMIN_PASSWORD)}</code><br><span style="color:#f59e0b;">للتجربة فقط: تُحفظ التعديلات في هذا المتصفح. احذفه أو غيّره قبل الإطلاق.</span>`;
        document.getElementById('loginBtn').disabled = false;
      } else {
        showLoginStatus('error', 'لم يتم إعداد الاتصال بقاعدة البيانات. افتح ملف js/config.js واضبط رابط قاعدة البيانات والمفتاح العام.');
        document.getElementById('loginBtn').disabled = false;
      }
    }

    if (isDemoAuthed()) {
      await onAuthed({ email: demoCfg().DEMO_ADMIN_EMAIL, demo: true });
      return;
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

    DB.onAuthStateChange(async (event, session) => {
      if (event === 'TOKEN_REFRESHED') return; // never reload forms mid-edit
      if (session && session.user) {
        if (state.user && String(state.user.id || state.user.email) === String(session.user.id || session.user.email)) return;
        await onAuthed(session.user);
      } else if (event === 'SIGNED_OUT') {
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
    userPill.textContent = (user.email || 'المدير') + (user.demo ? ' (تجريبي)' : '');
    await refreshAll();
  }

  function bindLogin() {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearGlobalStatus();
      const email = $('#loginEmail').value.trim();
      const password = $('#loginPassword').value;
      if (!email || !password) { showLoginStatus('error', 'أدخل البريد الإلكتروني وكلمة المرور.'); return; }
      // Temporary local trial login (only when Supabase is not configured)
      if (!DB.isConfigured()) {
        if (isDemoMode() && email.toLowerCase() === String(demoCfg().DEMO_ADMIN_EMAIL).toLowerCase() && password === demoCfg().DEMO_ADMIN_PASSWORD) {
          localStorage.setItem(DEMO_KEY, demoCfg().DEMO_ADMIN_EMAIL);
          showLoginStatus('success', 'تم تسجيل الدخول (وضع تجريبي محلي).');
          await onAuthed({ email: demoCfg().DEMO_ADMIN_EMAIL, demo: true });
        } else {
          showLoginStatus('error', isDemoMode() ? `بيانات الحساب التجريبي غير صحيحة. استخدم ${demoCfg().DEMO_ADMIN_EMAIL} مع كلمة المرور التجريبية الظاهرة أسفل النموذج.` : 'لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.');
        }
        return;
      }
      const btn = $('#loginBtn');
      btn.disabled = true; btn.textContent = 'جارٍ تسجيل الدخول…';
      try {
        const { data, error } = await DB.signIn(email, password);
        if (error) throw error;
        showLoginStatus('success', 'تم تسجيل الدخول.');
        if (data && data.user) await onAuthed(data.user);
      } catch (err) {
        console.error(err);
        showLoginStatus('error', err.message || 'فشل تسجيل الدخول. تأكد من وجود المستخدم في خدمة المصادقة.');
      } finally {
        btn.disabled = false; btn.textContent = 'تسجيل الدخول';
      }
    });

    $('#logoutBtn').addEventListener('click', async () => {
      try { await flushAllPendingSaves(); } catch (e) { console.warn(e); }
      if (lastFailedSave && !(await confirmDialog('فشل حفظ بعض التغييرات. هل تريد تسجيل الخروج رغم ذلك؟', 'تسجيل الخروج'))) return;
      closeModal();
      state.lastGeneratedLink = null;
      try { localStorage.removeItem(DEMO_KEY); await DB.signOut(); } catch (e) { console.error(e); }
      showLogin();
    });
  }

  // ---------- Navigation ----------
  function bindNav() {
    $$('#sidebarNav .nav-item[data-view]').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    const refreshBtn = document.getElementById('refreshAdminBtn'); if (refreshBtn) refreshBtn.addEventListener('click', async () => { refreshBtn.disabled = true; try { await flushAllPendingSaves(); await refreshAll(); showGlobalStatus('success', tUI('Refreshed.')); } catch(e) { showGlobalStatus('error','فشل التحديث. '+(e.message||e)); } finally { refreshBtn.disabled = false; } });
    $('#mobileNavToggle').addEventListener('click', () => {
      $('.sidebar').classList.toggle('open');
    });
    $$('[data-mobile-view]').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.mobileView)));
    const moreBtn = document.getElementById('mobileMoreBtn');
    if (moreBtn) moreBtn.addEventListener('click', () => $('.sidebar').classList.add('open'));
    bindGlobalSearch();
    // close sidebar on outside click (mobile)
    document.addEventListener('click', (e) => {
      const sb = $('.sidebar');
      const toggle = $('#mobileNavToggle');
      if (window.innerWidth <= 900 && sb.classList.contains('open') && !sb.contains(e.target) && !toggle.contains(e.target)) {
        sb.classList.remove('open');
      }
    });
  }

  function bindGlobalSearch() {
    const input = document.getElementById('globalSearch');
    const box = document.getElementById('globalSearchResults');
    if (!input || !box) return;
    const hide = () => box.classList.add('hidden');
    const render = () => {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) { hide(); box.innerHTML = ''; return; }
      const has = (...vals) => vals.some(v => String(v || '').toLowerCase().includes(q));
      const results = [];
      state.projects.filter(pr => has(projectTitle(pr), pr.client_name, pr.company, pr.slug)).slice(0, 5)
        .forEach(pr => results.push({ kind: 'مشروع', label: projectTitle(pr), view: 'projects', id: pr.id, type: 'project' }));
      state.messages.filter(m => has(m.name, m.email, m.subject, m.message)).slice(0, 4)
        .forEach(m => results.push({ kind: 'رسالة', label: m.subject || m.name || 'رسالة', view: 'messages', id: m.id, type: 'message' }));
      state.invoices.filter(inv => has(inv.number, inv.client_name)).slice(0, 4)
        .forEach(inv => results.push({ kind: 'فاتورة', label: `${inv.number || ''} — ${inv.client_name || ''}`, view: 'finance', id: inv.id, type: 'invoice' }));
      state.services.filter(sv => has(pick(sv.title, 'ar'), pick(sv.title, 'en'))).slice(0, 3)
        .forEach(sv => results.push({ kind: 'خدمة', label: pick(sv.title, 'ar') || pick(sv.title, 'en'), view: 'services', id: sv.id, type: 'service' }));
      box.innerHTML = results.length
        ? results.map((r, i) => `<button type="button" role="option" data-gs="${i}"><span>${esc(r.label)}</span><span class="gs-kind">${esc(r.kind)}</span></button>`).join('')
        : '<div class="global-search-empty">لا توجد نتائج مطابقة.</div>';
      box.classList.remove('hidden');
      box.querySelectorAll('[data-gs]').forEach(btn => btn.addEventListener('click', () => {
        const r = results[Number(btn.dataset.gs)]; if (!r) return;
        hide(); input.value = '';
        switchView(r.view);
        if (r.type === 'project') { const pr = projectById(r.id); if (pr) openProjectModal(pr); }
        if (r.type === 'message') { const m = state.messages.find(x => String(x.id) === String(r.id)); const ms = document.getElementById('msgSearch'); if (m && ms) { ms.value = m.subject || m.name || m.email || ''; ms.dispatchEvent(new Event('input', { bubbles: true })); } }
        if (r.type === 'invoice') switchFinTab('invoices');
      }));
    };
    input.addEventListener('input', render);
    input.addEventListener('focus', render);
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { hide(); input.blur(); } });
    document.addEventListener('click', (e) => { if (!box.contains(e.target) && e.target !== input) hide(); });
  }

  function switchView(name) {
    flushAllPendingSaves();
    state.currentView = name;
    $$('#sidebarNav .nav-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    $$('[data-mobile-view]').forEach(b => b.classList.toggle('active', b.dataset.mobileView === name));
    $$('.view').forEach(v => v.classList.toggle('hidden', v.id !== 'view-' + name));
    const titles = VIEW_TITLES.ar;
    const t = titles[name] || ['لوحة التحكم', ''];
    $('#viewTitle').textContent = t[0];
    $('#viewSubtitle').textContent = t[1];
    $('.sidebar').classList.remove('open');
    clearGlobalStatus();
    // lazy load
    if (name === 'messages') loadMessages();
    if (name === 'content') loadSiteContent(state.currentContentKey);
    if (name === 'media') loadMedia();
    if (name === 'finance') loadFinance();
    document.title = `(${state.messages.filter(m=>!m.is_read).length}) ${t[0]} — لوحة تحكم Red1 Studio`;
  }

  // ---------- Data loading ----------
  async function refreshAll() {
    await Promise.all([loadSettings(), loadProjects(), loadServices(), loadTech(), loadExperience(), loadDesigns(), loadMessages(), loadFinance()]);
    await maybeAutoSeed();
    renderDashboard();
  }

  function renderDashboard() {
    $('#statProjects').textContent = state.projects.length;
    $('#statServices').textContent = state.services.length;
    $('#statTech').textContent = state.technologies.length;
    $('#statMessages').textContent = state.messages.length;
    const set = (id, v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
    set('statDesigns', state.designs.length);
    set('statExperience', state.experiences.length);
    set('statFeatured', state.projects.filter(p=>p.featured).length);
    const unread = state.messages.filter(m => !m.is_read).length;
    set('statUnread', unread);
    const badge = $('#msgBadge');
    badge.style.display = unread > 0 ? 'inline-flex' : 'none';
    badge.textContent = String(unread);
    if (document.getElementById('appView') && !document.getElementById('appView').classList.contains('hidden')) {
      document.title = unread ? `(${unread}) لوحة تحكم Red1 Studio` : 'لوحة تحكم Red1 Studio';
    }
    const finBadge = document.getElementById('finBadge');
    if (finBadge) {
      const unpaidN = state.invoices.filter(i => invRemainingSafe(i) > 0 && ['overdue','partially_paid'].includes(invDerivedStatus(i))).length;
      finBadge.style.display = unpaidN > 0 ? 'inline-flex' : 'none';
      finBadge.textContent = String(unpaidN);
    }
    renderDaily();
    syncSeedBanners();
  }
  function invRemainingSafe(inv) { try { return invRemaining(inv); } catch { return 0; } }
  function statusOptionsHtml(selected) {
    const opts = ['inquiry','quoted','deposit_paid','in_progress','delivered','completed','on_hold','cancelled'];
    return opts.map(v => `<option value="${v}" ${selected === v ? 'selected' : ''}>${esc(projectStatusLabel(v))}</option>`).join('');
  }
  function projectStatusLabel(st) {
    return ({ inquiry:'استفسار', quoted:'تم تقديم عرض', deposit_paid:'تم دفع العربون', in_progress:'قيد التنفيذ', delivered:'تم التسليم', completed:'مكتمل', on_hold:'متوقف مؤقتًا', cancelled:'ملغي' })[st] || 'استفسار';
  }
  function renderDaily() {
    const att = document.getElementById('dailyAttention');
    if (att) {
      const today = todayISO();
      const overdueProjects = state.projects.filter(p => !isProjectCompleted(p) && p.deadline && String(p.deadline).slice(0,10) < today && !['cancelled','completed'].includes(p.status));
      const overdueInvoices = state.invoices.filter(i => invDerivedStatus(i) === 'overdue' && invRemaining(i) > 0);
      const dueSoon = state.invoices.filter(i => invRemaining(i) > 0 && i.due_at && String(i.due_at).slice(0,10) >= today && String(i.due_at).slice(0,10) <= new Date(Date.now()+7*86400000).toISOString().slice(0,10) && invDerivedStatus(i) !== 'cancelled');
      const needsReply = (state.trackingMessages || []).filter(m => m.author_role === 'client' && !(state.trackingMessages || []).some(x => String(x.project_id) === String(m.project_id) && x.author_role === 'admin' && new Date(x.created_at) > new Date(m.created_at)));
      const awaitingDelivery = state.projects.filter(p => (p.is_completed || ['delivered','completed'].includes(p.status)) && !p.delivery_confirmed_at);
      const unpublished = state.projects.filter(p => p.is_completed && !p.published);
      const loadErrs = Object.keys(state.loadErrors || {}).filter(k => state.loadErrors[k]);
      const items = [];
      if (loadErrs.length) items.push(['⚠', 'تنبيه: تعذّر تحميل بعض البيانات (' + loadErrs.length + ')', 'finance']);
      if (overdueProjects.length) items.push(['⏰', overdueProjects.length + ' مشروع تجاوز موعده النهائي', 'projects']);
      if (overdueInvoices.length) items.push(['💸', overdueInvoices.length + ' فاتورة متأخرة', 'finance']);
      if (dueSoon.length) items.push(['📅', dueSoon.length + ' فاتورة تستحق خلال 7 أيام', 'finance']);
      if (needsReply.length) items.push(['💬', needsReply.length + ' رسالة من عميل تحتاج ردًا', 'finance']);
      if (awaitingDelivery.length) items.push(['📦', awaitingDelivery.length + ' مشروع مُسلّم بانتظار تأكيد العميل', 'finance']);
      if (unpublished.length) items.push(['🌐', unpublished.length + ' مشروع مكتمل غير منشور', 'projects']);
      att.innerHTML = items.length ? items.map(([icon,label,view,tab,status]) => `<div class="attention-item"><span>${icon} ${esc(label)}</span><button type="button" class="btn btn-outline btn-sm" data-attention-view="${view}" data-attention-tab="${esc(tab || '')}" data-attention-status="${esc(status || '')}">${esc(tUI('Open'))}</button></div>`).join('') : `<p class="muted">✅ ${esc(tUI('Nothing urgent today.'))}</p>`;
      att.querySelectorAll('[data-attention-view]').forEach(b => b.addEventListener('click', () => {
        switchView(b.dataset.attentionView);
        if (b.dataset.attentionView === 'finance') switchFinTab('tracking');
      }));
    }
    const waCard = document.getElementById('waMissingCard');
    if (waCard) waCard.style.display = (state.settings && !String(state.settings.whatsapp || '').trim()) ? 'flex' : 'none';
    // --- Active projects: status + progress editable right here ---
    const dp = document.getElementById('dailyProjects');
    if (dp) {
      const orderW = { in_progress: 0, deposit_paid: 1, quoted: 2, inquiry: 3 };
      const active = state.projects.filter(p => !isProjectCompleted(p) && ['in_progress','deposit_paid','quoted','inquiry'].includes(p.status));
      active.sort((a, b) => (orderW[a.status] - orderW[b.status]) || (Number(b.progress_percent || 0) - Number(a.progress_percent || 0)));
      const list = active.slice(0, 6);
      dp.innerHTML = list.length ? list.map((p, idx) => {
        const pct = Math.max(0, Math.min(100, Number(p.progress_percent || 0)));
        return `<div class="daily-row">
          <div class="daily-row-head"><span class="daily-order" aria-label="${esc(tUI('Order'))} ${idx + 1}">${idx + 1}</span><strong>${esc(projectTitle(p))}</strong>${isPreviewTable('projects') ? ' <span class="preview-badge">' + esc(tUI('Preview')) + '</span>' : ''}<span class="pill" style="margin-inline-start:auto;">${esc(projectStatusLabel(p.status))}</span></div>
          <div class="muted">${esc(p.client_name || p.company || p.slug || '')}${p.deadline ? ' · ' + esc(tUI('Deadline')) + ': ' + esc(String(p.deadline).slice(0, 10)) : ''}</div>
          <div class="progress-mini"><div style="width:${pct}%"></div></div>
          <div class="daily-controls">
            <select class="inline-select" data-daily-status="${esc(p.id)}" aria-label="${esc(tUI('Status'))}">${statusOptionsHtml(p.status)}</select>
            <input type="range" min="0" max="100" step="5" value="${pct}" data-daily-progress="${esc(p.id)}" aria-label="${esc(tUI('Progress'))}">
            <span class="muted" data-daily-pct>${pct}%</span>
            <button class="btn-icon" data-daily-edit="${esc(p.id)}">${esc(tUI('Edit'))}</button>
            <button class="btn-icon" data-daily-link="${esc(p.id)}">${esc(tUI('Client link'))}</button>
          </div>
        </div>`;
      }).join('') : `<p class="muted">${esc(tUI('No active projects. Create one with + New project.'))}</p>`;
      dp.querySelectorAll('[data-daily-edit]').forEach(b => b.addEventListener('click', () => { const p = projectById(b.dataset.dailyEdit); if (p) openProjectModal(p); }));
      dp.querySelectorAll('[data-daily-link]').forEach(b => b.addEventListener('click', () => { const p = projectById(b.dataset.dailyLink); if (p) { if (blockIfPreview('projects')) return; openPortalModal(p); } }));
      dp.querySelectorAll('[data-daily-status]').forEach(sel => sel.addEventListener('change', () => {
        const p = projectById(sel.dataset.dailyStatus); if (!p) return;
        if (blockIfPreview('projects')) { sel.value = p.status; return; }
        const next = sel.value;
        saveInline(async () => {
          try { const patch = { status: next }; if (next === 'completed') { patch.is_completed = true; patch.progress_percent = 100; } if (next === 'in_progress') patch.is_completed = false; await enqueueAutoSave(() => DB.update('projects', p.id, patch)); Object.assign(p, patch); showGlobalStatus('success', tUI('Status updated.')); renderProjects(); renderDaily(); }
          catch (e) { console.error(e); showGlobalStatus('error', 'فشل الإجراء. ' + (e.message || e)); sel.value = p.status; throw e; }
        });
      }));
      dp.querySelectorAll('[data-daily-progress]').forEach(rg => {
        rg.addEventListener('input', () => { const row = rg.closest('.daily-row'); const lab = row ? row.querySelector('[data-daily-pct]') : null; if (lab) lab.textContent = rg.value + '%'; });
        rg.addEventListener('change', () => {
          const p = projectById(rg.dataset.dailyProgress); if (!p) return;
          if (blockIfPreview('projects')) { rg.value = p.progress_percent || 0; return; }
          const v = Math.max(0, Math.min(100, Number(rg.value || 0)));
          saveInline(async () => {
            try { await DB.update('projects', p.id, { progress_percent: v }); p.progress_percent = v; showGlobalStatus('success', tUI('Progress saved.')); renderProjects(); }
            catch (e) { console.error(e); showGlobalStatus('error', 'فشل الإجراء. ' + (e.message || e)); rg.value = p.progress_percent || 0; throw e; }
          });
        });
      });
    }
    // --- New messages ---
    const dm = document.getElementById('dailyMessages');
    if (dm) {
      const unread = state.messages.filter(m => !m.is_read).slice().sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0)).slice(0, 5);
      dm.innerHTML = unread.length ? unread.map(m => `<div class="daily-row">
        <div class="daily-row-head"><strong>${esc(m.name || '-')}</strong><span class="pill warn" style="margin-inline-start:auto;">${esc(tUI('New messages'))}</span></div>
        <div class="muted">${esc(m.subject || String(m.message || '').slice(0, 90))}</div>
        <div class="daily-controls"><span class="muted">${esc(fmtDate(m.created_at))}</span><button class="btn-icon" data-daily-msg="${esc(m.id)}">${esc(tUI('View'))}</button>${m.email ? `<a class="btn-icon" href="mailto:${esc(m.email)}">${esc(tUI('Email'))}</a>` : ''}</div>
      </div>`).join('') : `<p class="muted">${esc(tUI('No unread messages.'))}</p>`;
      dm.querySelectorAll('[data-daily-msg]').forEach(b => b.addEventListener('click', () => { const m = state.messages.find(x => String(x.id) === String(b.dataset.dailyMsg)); if (m) openMessage(m); }));
    }
    // --- Unpaid invoices ---
    const df = document.getElementById('dailyFinance');
    if (df) {
      const cur = (state.settings && state.settings.default_currency) || 'DZD';
      const unpaidAll = state.invoices.filter(i => invRemaining(i) > 0 && invDerivedStatus(i) !== 'cancelled');
      const totalOut = unpaidAll.reduce((s, i) => s + invRemaining(i), 0);
      const unpaid = unpaidAll.slice().sort((a, b) => new Date(a.due_at || 8640000000000000) - new Date(b.due_at || 8640000000000000)).slice(0, 4);
      df.innerHTML = unpaid.length
        ? `<div class="daily-row"><div class="daily-row-head"><strong>${esc(fmtMoney(totalOut, cur))}</strong><span class="muted">${esc(tUI('Remaining'))} · ${unpaidAll.length}</span></div></div>` + unpaid.map(inv => `<div class="daily-row">
            <div class="daily-row-head"><strong>${esc(inv.number || '')}</strong><span class="muted">${esc(inv.client_name || '')}</span><strong style="margin-inline-start:auto;">${esc(fmtMoney(invRemaining(inv), inv.currency || cur))}</strong></div>
            <div class="muted">${esc(projectTitle(projectById(inv.project_id)))}${inv.due_at ? ' · ' + esc(tUI('Due')) + ': ' + esc(fmtDateOnly(inv.due_at)) : ''}</div>
            <div class="daily-controls"><button class="btn-icon" data-daily-pay="${esc(inv.id)}">${esc(tUI('Record payment'))}</button><button class="btn-icon" data-daily-print="${esc(inv.id)}">تحميل PDF</button></div>
          </div>`).join('')
        : `<p class="muted">${esc(tUI('No unpaid invoices.'))}</p>`;
      df.querySelectorAll('[data-daily-pay]').forEach(b => b.addEventListener('click', () => openPaymentModal(null, b.dataset.dailyPay)));
      df.querySelectorAll('[data-daily-print]').forEach(b => b.addEventListener('click', () => { const inv = state.invoices.find(x => String(x.id) === String(b.dataset.dailyPrint)); if (inv) printInvoice(inv); }));
    }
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
      state.settingsLoaded = true; delete state.loadErrors.settings;
      populateSettingsForm();
      applyAccentPreview(state.settings.accent_color);
    } catch (e) {
      console.warn('Settings load:', e.message);
      state.settingsLoaded = false; state.loadErrors.settings = e.message || String(e);
      state.settings = { ...window.DEFAULT_DATA.settings };
      state.about = window.DEFAULT_DATA.about;
      populateSettingsForm();
      showGlobalStatus('error', 'تعذّر تحميل الإعدادات — التعديل متوقف مؤقتًا لتجنب الكتابة فوق الإعدادات المحفوظة. ' + (e.message || e));
    }
  }

  async function loadProjects() {
    const defaults = window.DEFAULT_DATA.projects || [];
    try {
      const raw = await DB.getAll('projects', { publishedOnly: false, orderBy: 'sort_order', asc: true });
      // Before supabase/upgrade-projects.sql runs, rows come back without the
      // is_completed field — show the upgrade banner in that case.
      state.missingIsCompleted = DB.enabled && raw.length > 0 && raw.every(r => r && r.is_completed === undefined);
      const rows = raw.map(normalizeProject);
      if (!rows.length && DB.enabled && defaults.length && !seededFlag('projects')) {
        state.previewOnly.projects = true;
        state.projects = defaults.map(p => normalizeProject({ ...defaultProjectPayload(p), id: p.id }));
      } else { state.previewOnly.projects = false; state.projects = rows; }
    }
    catch (e) { console.warn(e); state.previewOnly.projects = !!DB.enabled; state.missingIsCompleted = false; state.projects = defaults.map(p => normalizeProject({ ...defaultProjectPayload(p), id: p.id })); }
    renderProjects();
  }
  async function loadServices() {
    const defaults = window.DEFAULT_DATA.services || [];
    try {
      const rows = await DB.getAll('services', { publishedOnly: false, orderBy: 'sort_order', asc: true });
      if (!rows.length && DB.enabled && defaults.length && !seededFlag('services')) { state.previewOnly.services = true; state.services = defaults.map(s => ({ ...s, published: s.published !== false })); }
      else { state.previewOnly.services = false; state.services = rows; }
    }
    catch (e) { console.warn(e); state.previewOnly.services = !!DB.enabled; state.services = [...defaults]; }
    renderServices();
  }
  async function loadTech() {
    const defaults = window.DEFAULT_DATA.technologies || [];
    try {
      const rows = await DB.getAll('technologies', { publishedOnly: false, orderBy: 'sort_order', asc: true });
      if (!rows.length && DB.enabled && defaults.length && !seededFlag('technologies')) { state.previewOnly.technologies = true; state.technologies = defaults.map(t => ({ ...t, published: t.published !== false })); }
      else { state.previewOnly.technologies = false; state.technologies = rows; }
    }
    catch (e) { console.warn(e); state.previewOnly.technologies = !!DB.enabled; state.technologies = [...defaults]; }
    renderTech();
  }
  async function loadExperience() {
    const defaults = window.DEFAULT_DATA.experiences || [];
    try {
      const rows = await DB.getAll('experiences', { publishedOnly: false, orderBy: 'sort_order', asc: true });
      if (!rows.length && DB.enabled && defaults.length && !seededFlag('experiences')) { state.previewOnly.experiences = true; state.experiences = defaults.map(x => ({ ...x, published: x.published !== false })); }
      else { state.previewOnly.experiences = false; state.experiences = rows; }
    }
    catch (e) { console.warn(e); state.previewOnly.experiences = !!DB.enabled; state.experiences = [...defaults]; }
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
    set('accent_color_2', s.accent_color_2 || '#FF2A3D');
    set('accent_color_2_text', s.accent_color_2 || '#FF2A3D');
    set('formspree_id', s.formspree_id || '');
    set('instagram', s.instagram || '');
    set('site_name_en', pick(s.site_name,'en'));
    set('site_name_fr', pick(s.site_name,'fr'));
    set('site_name_ar', pick(s.site_name,'ar'));
    set('cta1_en', pick(s.hero_cta_primary,'en'));
    set('cta1_fr', pick(s.hero_cta_primary,'fr'));
    set('cta1_ar', pick(s.hero_cta_primary,'ar'));
    set('cta2_en', pick(s.hero_cta_secondary,'en'));
    set('cta2_fr', pick(s.hero_cta_secondary,'fr'));
    set('cta2_ar', pick(s.hero_cta_secondary,'ar'));
    // image previews
    [['logo_url','logoPreview'],['profile_image_url','profilePreview']].forEach(([n,pid])=>{ const img=document.getElementById(pid); const inp=f.elements[n]; if(img&&inp){ const v=(inp.value||'').trim(); img.src = v.startsWith('assets/') ? '/' + v : v; img.classList.toggle('show', !!v); } });
    set('default_currency', s.default_currency || 'DZD');
    set('invoice_prefix', s.invoice_prefix || 'INV');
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
    set('cv_url', s.cv_url || '');
    set('x_url', s.x_url || '');
    set('about_title_en', pick(a.title, 'en'));
    set('about_title_fr', pick(a.title, 'fr'));
    set('about_title_ar', pick(a.title, 'ar'));
    set('about_subtitle_en', pick(a.subtitle, 'en'));
    set('about_subtitle_fr', pick(a.subtitle, 'fr'));
    set('about_subtitle_ar', pick(a.subtitle, 'ar'));
    set('about_body_en', pick(a.body, 'en'));
    set('about_body_fr', pick(a.body, 'fr'));
    set('about_body_ar', pick(a.body, 'ar'));
    loadPaymentDetailsIntoSettings();
  }
  async function loadPaymentDetailsIntoSettings() {
    try {
      const rows = await DB.getAll('payment_details', { publishedOnly:false }).catch(() => []);
      const d = (rows && rows[0]) || {};
      const setEl = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v || ''; };
      setEl('set_pay_holder', d.holder_name);
      setEl('set_pay_address', d.ccp_address);
      setEl('set_pay_ccp', d.ccp_number);
      setEl('set_pay_rip', d.rip);
    } catch (e) { console.warn(e); }
  }
  async function savePaymentDetails(details) {
    const rows = await DB.getAll('payment_details', { publishedOnly:false }).catch(() => []);
    if (rows && rows.length) await DB.update('payment_details', rows[0].id, details);
    else await DB.insert('payment_details', { id: 1, ...details });
  }

  function bindActions() {
    // color sync
    const color = document.querySelector('[name="accent_color"]');
    const colorText = document.querySelector('[name="accent_color_text"]');
    if (color && colorText) {
      color.addEventListener('input', () => { colorText.value = color.value; applyAccentPreview(color.value); });
      colorText.addEventListener('input', () => { if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(colorText.value)) { color.value = colorText.value; applyAccentPreview(colorText.value); } });
    }
    const color2 = document.querySelector('[name="accent_color_2"]');
    const color2Text = document.querySelector('[name="accent_color_2_text"]');
    if (color2 && color2Text) {
      color2.addEventListener('input', () => { color2Text.value = color2.value; });
      color2Text.addEventListener('input', () => { if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color2Text.value)) color2.value = color2Text.value; });
    }
    // image previews for settings
    [['logo_url','logoPreview'],['profile_image_url','profilePreview']].forEach(([n,pid])=>{
      const inp=document.querySelector(`[name="${n}"]`); const img=document.getElementById(pid);
      if(inp&&img) inp.addEventListener('input',()=>{ const v=inp.value.trim(); const src = v.startsWith('assets/') ? '/' + v : v; img.src = previewSrc(src); img.classList.toggle('show', !!v); });
    });

    // uploads
    $('#logoFile').addEventListener('change', (e) => handleUpload(e, 'logo_url', 'branding'));
    $('#profileFile').addEventListener('change', (e) => handleUpload(e, 'profile_image_url', 'branding'));
    const bindImgClear = (btnId, name, previewId) => {
      const b = document.getElementById(btnId);
      if (!b) return;
      b.addEventListener('click', () => {
        const inp = document.querySelector(`[name="${name}"]`);
        if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        const img = document.getElementById(previewId);
        if (img) { img.classList.remove('show'); img.removeAttribute('src'); }
      });
    };
    bindImgClear('logoClearBtn', 'logo_url', 'logoPreview');
    bindImgClear('profileClearBtn', 'profile_image_url', 'profilePreview');

    // settings save (button fallback + automatic save on every change)
    $('#settingsForm').addEventListener('submit', saveSettings);
    const setPaySave = document.getElementById('setPaySave');
    if (setPaySave) setPaySave.addEventListener('click', async () => {
      const status = document.getElementById('setPayStatus');
      setPaySave.disabled = true;
      try {
        await savePaymentDetails({
          holder_name: val('set_pay_holder').trim(),
          ccp_address: val('set_pay_address').trim(),
          ccp_number: val('set_pay_ccp').trim(),
          rip: val('set_pay_rip').trim().replace(/\s+/g, ''),
          updated_at: new Date().toISOString(),
        });
        if (status) status.textContent = 'تم الحفظ ✓';
        showGlobalStatus('success', 'تم حفظ معلومات الدفع CCP وRIP.');
      } catch (e) {
        console.error(e);
        if (status) status.textContent = 'فشل الحفظ — تأكد من تنفيذ SQL الجديد.';
        showGlobalStatus('error', 'فشل حفظ معلومات الدفع. ' + localizeMessage((e && e.message) || e));
      } finally { setPaySave.disabled = false; }
    });
    const settingsFormEl = $('#settingsForm');
    if (settingsFormEl) {
      const queueSettingsAutoSave = () => {
        if (!state.user || !canWrite()) return;
        scheduleAutoSave('settings', () => performSaveSettings({ silent: true }));
      };
      settingsFormEl.addEventListener('input', queueSettingsAutoSave);
      settingsFormEl.addEventListener('change', queueSettingsAutoSave);
    }
    $$('#settingsJump [data-jump]').forEach(btn => btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.jump);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $$('#settingsJump [data-jump]').forEach(x => x.classList.toggle('active', x === btn));
    }));

    // add buttons
    $('#addProjectBtn').addEventListener('click', () => openProjectModal());
    $('#addServiceBtn').addEventListener('click', () => openServiceModal());
    $('#addTechBtn').addEventListener('click', () => openTechModal());
    $('#addExpBtn').addEventListener('click', () => openExpModal());
    const addDesignBtn = $('#addDesignBtn'); if (addDesignBtn) addDesignBtn.addEventListener('click', () => openDesignModal());
    $('#refreshMessagesBtn').addEventListener('click', loadMessages);

    // ---- Search / filters ----
    const debounce = (fn,ms=220)=>{ let t; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a),ms); }; };
    const bindFilter = (id, key, field, render) => { const el=document.getElementById(id); if(el) el.addEventListener('input', debounce(()=>{ state.filters[key][field]=el.value.trim(); render(); })); };
    const bindSelect = (id, key, field, render) => { const el=document.getElementById(id); if(el) el.addEventListener('change', ()=>{ state.filters[key][field]=el.value; render(); }); };
    bindFilter('projectSearch','projects','q',renderProjects); bindSelect('projectPubFilter','projects','pub',renderProjects); bindSelect('projectCatFilter','projects','cat',renderProjects); bindSelect('projectStatusFilter','projects','status',renderProjects);
    bindFilter('designSearch','designs','q',renderDesigns); bindSelect('designPubFilter','designs','pub',renderDesigns);
    bindFilter('serviceSearch','services','q',renderServices); bindSelect('servicePubFilter','services','pub',renderServices);
    bindFilter('techSearch','technologies','q',renderTech); bindSelect('techPubFilter','technologies','pub',renderTech); bindSelect('techCatFilter','technologies','cat',renderTech);
    bindFilter('expSearch','experiences','q',renderExperience); bindSelect('expPubFilter','experiences','pub',renderExperience);
    bindFilter('msgSearch','messages','q',renderMessages); bindSelect('msgFilter','messages','status',renderMessages);

    // ---- Bulk + select all ----
    bindBulk('designs','designs',loadDesigns);
    bindBulk('services','services',loadServices);
    bindBulk('technologies','technologies',loadTech);
    bindBulk('experiences','experiences',loadExperience);
    const bindSelectAll = (id,key,render)=>{
      const el=document.getElementById(id); if(!el) return;
      el.addEventListener('change',()=>{
        const listMap={projects:state.projects,designs:state.designs,services:state.services,technologies:state.technologies,experiences:state.experiences};
        const barMap={projects:'projectBulkBar',designs:'designBulkBar',services:'serviceBulkBar',technologies:'techBulkBar',experiences:'expBulkBar'};
        if(el.checked){ (listMap[key]||[]).forEach(x=>state.selected[key].add(String(x.id))); } else state.selected[key].clear();
        render(); updateBulkBar(key, barMap[key]);
      });
    };
    const projSelectAll = document.getElementById('projectSelectAll');
    if (projSelectAll) projSelectAll.addEventListener('change', () => {
      const visible = filteredProjects();
      if (projSelectAll.checked) visible.forEach(p => state.selected.projects.add(String(p.id)));
      else visible.forEach(p => state.selected.projects.delete(String(p.id)));
      renderProjects();
    });
    const projReset = document.getElementById('projectResetFilters');
    if (projReset) projReset.addEventListener('click', () => {
      state.filters.projects = { q:'', pub:'', cat:'', status:'' };
      ['projectSearch','projectPubFilter','projectCatFilter','projectStatusFilter'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      renderProjects();
    });
    // ---- Project tabs: in-progress vs completed ----
    $$('#projectTabs button').forEach(b => b.addEventListener('click', () => {
      state.projectsTab = b.dataset.ptab === 'done' ? 'done' : 'active';
      state.selected.projects.clear();
      renderProjects();
    }));
    const copySqlBtn = document.getElementById('copyUpgradeSqlBtn');
    if (copySqlBtn) copySqlBtn.addEventListener('click', async () => {
      let sql = '';
      try { const res = await fetch('/supabase/upgrade-projects.sql'); if (res.ok) sql = await res.text(); } catch (e) { console.warn(e); }
      if (!sql) sql = `alter table public.projects add column if not exists is_completed boolean not null default false;\nupdate public.projects set is_completed = true where published = true;\ndrop policy if exists "Public read published projects" on public.projects;\ncreate policy "Public read published projects" on public.projects for select to anon, authenticated using (published = true and is_completed = true);`;
      try { await navigator.clipboard.writeText(sql); showGlobalStatus('success', tUI('SQL copied — paste it in Supabase SQL Editor and run it.')); }
      catch (e) { showGlobalStatus('error', 'فشل النسخ. ' + (e.message || e)); }
    });
    bindSelectAll('designSelectAll','designs',renderDesigns);
    bindSelectAll('serviceSelectAll','services',renderServices);
    bindSelectAll('techSelectAll','technologies',renderTech);
    bindSelectAll('expSelectAll','experiences',renderExperience);

    // ---- Dashboard quick actions / stats goto ----
    $$('.stat-card.clickable').forEach(c=>c.addEventListener('click',()=>switchView(c.dataset.goto)));
    // ---- Daily panel: quick actions / view-all / import current site content ----
    $$('[data-quick]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.quick;
      if (a === 'project') { switchView('projects'); openProjectModal(); }
      else if (a === 'invoice') { switchView('finance'); setTimeout(() => openInvoiceModal(null), 60); }
      else if (a === 'payment') { switchView('finance'); setTimeout(() => openPaymentModal(null), 60); }
      else if (a === 'messages') { switchView('messages'); }
      else if (a === 'whatsapp') { switchView('settings'); setTimeout(() => { const i = document.querySelector('[name="whatsapp"]'); if (i) { i.scrollIntoView({ behavior: 'smooth', block: 'center' }); i.focus(); } }, 80); }
    }));
    $$('[data-goto-view]').forEach(b => b.addEventListener('click', () => switchView(b.dataset.gotoView)));
    $$('.js-import-defaults').forEach(b => b.addEventListener('click', () => importDefaultsNow(b)));
    const expBtn=document.getElementById('exportBtn'); if(expBtn) expBtn.addEventListener('click', exportAll);
    const impFile=document.getElementById('importFile'); if(impFile) impFile.addEventListener('change', importAll);
    const resetBtn=document.getElementById('resetDefaultsBtn'); if(resetBtn) resetBtn.addEventListener('click', async()=>{ if(await confirmDialog('إعادة تعيين معاينة لوحة التحكم إلى البيانات الافتراضية المحلية؟ هذا يحدّث العرض فقط ولا يحذف بيانات قاعدة البيانات.','إعادة تعيين العرض')){ await refreshAll(); showGlobalStatus('success','تم التحديث من البيانات الافتراضية أو الخادم.'); } });

    // ---- Messages mark all ----
    const markAll=document.getElementById('markAllReadBtn'); if(markAll) markAll.addEventListener('click', async()=>{
      const unread=state.messages.filter(m=>!m.is_read); if(!unread.length){ showGlobalStatus('','لا توجد رسائل غير مقروءة.'); return; }
      try{ await DB.bulkUpdate('messages', unread.map(m=>m.id), {is_read:true}); showGlobalStatus('success','تم تعليم كل الرسائل كمقروءة.'); await loadMessages(); }catch(e){ showGlobalStatus('error','فشل الإجراء. '+(e.message||e)); }
    });

    // ---- Site Content (button fallback + automatic save on every change) ----
    $$('#contentTabs button').forEach(b=>b.addEventListener('click', async()=>{
      await flushAutoSaveKey('content');
      $$('#contentTabs button').forEach(x=>x.classList.toggle('active',x===b));
      state.currentContentKey=b.dataset.contentKey; loadSiteContent(state.currentContentKey);
    }));
    const cf=document.getElementById('contentForm'); if(cf) cf.addEventListener('submit', saveSiteContent);
    if (cf) {
      const queueContentAutoSave = () => {
        if (!state.user || !canWrite()) return;
        const key = state.currentContentKey;
        scheduleAutoSave('content', () => performSaveSiteContent(key, { silent: true }));
      };
      cf.addEventListener('input', queueContentAutoSave);
      cf.addEventListener('change', queueContentAutoSave);
    }
    const reloadC=document.getElementById('reloadContentBtn'); if(reloadC) reloadC.addEventListener('click', async()=>{ cancelAutoSave('content'); await loadSiteContent(state.currentContentKey); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAllPendingSaves(); });

    // ---- Media ----
    const rm=document.getElementById('refreshMediaBtn'); if(rm) rm.addEventListener('click', loadMedia);
    const ms=document.getElementById('mediaSearch'); if(ms) ms.addEventListener('input', debounce(()=>renderMedia(ms.value.trim()),180));

    // ---- Admin language ----


    // ---- Finance ----
    $$('#financeTabs button').forEach(b=>b.addEventListener('click',()=>switchFinTab(b.dataset.finTab)));
    bindFilter('invoiceSearch','invoices','q',renderInvoicesTable);
    bindSelect('invoiceStatusFilter','invoices','status',renderInvoicesTable);
    bindFilter('paymentSearch','payments','q',renderPaymentsTable);
    const aib=document.getElementById('addInvoiceBtn'); if(aib) aib.addEventListener('click',()=>openInvoiceModal());
    const apb=document.getElementById('addPaymentBtn'); if(apb) apb.addEventListener('click',()=>openPaymentModal());
    $$('[data-fin-goto]').forEach(b=>b.addEventListener('click',()=>switchFinTab(b.dataset.finGoto)));
  }

  function applyAccentPreview(color) {
    if (!color) return;
    document.documentElement.style.setProperty('--accent', color);
  }

  // New uploads must never display the browser's cached version of an old image.
  function previewSrc(url) {
    if (!url || /^(data:|blob:)/i.test(url)) return url;
    return url + (url.includes('?') ? '&' : '?') + '_r=' + Date.now();
  }
  function releaseBlobSoon(url, img) {
    if (!url || !url.startsWith('blob:')) return;
    const done = () => URL.revokeObjectURL(url);
    if (img && !img.complete) {
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      setTimeout(done, 8000);
    } else {
      setTimeout(done, 1500);
    }
  }

  async function handleUpload(e, fieldName, folder) {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!canWrite()) { showGlobalStatus('error', 'اضبط الاتصال بقاعدة البيانات أولًا لرفع الصور.'); return; }
    const input = document.querySelector(`[name="${fieldName}"]`);
    const previewId = fieldName === 'logo_url' ? 'logoPreview' : fieldName === 'profile_image_url' ? 'profilePreview' : '';
    const previewImg = previewId ? document.getElementById(previewId) : null;
    const previous = input ? input.value : '';
    const preview = URL.createObjectURL(file);
    // Instant preview — the old logo never reappears while the file uploads.
    if (previewImg) { previewImg.src = preview; previewImg.classList.add('show'); }
    try {
      showGlobalStatus('', tUI('Uploading...'));
      const prepared = (DB.compressImage && !/^(image\/gif|image\/svg\+xml)$/.test(file.type)) ? await DB.compressImage(file) : file;
      const url = await DB.uploadImage(prepared, folder);
      if (input) { input.value = url; input.dispatchEvent(new Event('input',{bubbles:true})); }
      if (previewImg) { previewImg.src = previewSrc(url); releaseBlobSoon(preview, previewImg); }
      else releaseBlobSoon(preview, null);
      showGlobalStatus('success', tUI('Image uploaded.'));
    } catch (err) {
      if (previewImg) { if (previous) previewImg.src = previewSrc(previous); else { previewImg.removeAttribute('src'); previewImg.classList.remove('show'); } }
      releaseBlobSoon(preview, previewImg);
      if (input) { input.value = previous; input.dispatchEvent(new Event('input',{bubbles:true})); }
      console.error(err);
      showGlobalStatus('error', 'فشل الرفع. ' + (err.message || err));
    }
  }

  function collectSettingsPayload() {
    const f = $('#settingsForm');
    const g = (name) => (f && f.elements[name] ? f.elements[name].value.trim() : '');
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
      instagram: g('instagram'),
      cv_url: g('cv_url'),
      x_url: g('x_url'),
      accent_color_2: g('accent_color_2_text') || g('accent_color_2') || '#FF2A3D',
      default_currency: g('default_currency') || 'DZD',
      invoice_prefix: g('invoice_prefix') || 'INV',
      formspree_id: g('formspree_id'),
      site_name: { en: g('site_name_en'), fr: g('site_name_fr'), ar: g('site_name_ar') },
      hero_cta_primary: { en: g('cta1_en'), fr: g('cta1_fr'), ar: g('cta1_ar') },
      hero_cta_secondary: { en: g('cta2_en'), fr: g('cta2_fr'), ar: g('cta2_ar') },
      tagline: { en: g('tagline_en'), fr: g('tagline_fr'), ar: g('tagline_ar') },
    };
    const aboutPayload = {
      key: 'about',
      title: { en: g('about_title_en'), fr: g('about_title_fr'), ar: g('about_title_ar') },
      subtitle: { en: g('about_subtitle_en'), fr: g('about_subtitle_fr'), ar: g('about_subtitle_ar') },
      body: { en: g('about_body_en'), fr: g('about_body_fr'), ar: g('about_body_ar') },
    };
    return { payload, aboutPayload };
  }
  async function performSaveSettings({ silent = false } = {}) {
    if (DB.enabled && !state.settingsLoaded) throw new Error('لم تُحمّل الإعدادات من قاعدة البيانات؛ أعد تحميل الصفحة قبل التعديل.');
    if (!canWrite()) throw new Error('لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.');
    const { payload, aboutPayload } = collectSettingsPayload();
    await DB.upsertSettings(payload);
    await DB.upsertContent(aboutPayload);
    state.settings = { ...(state.settings || {}), ...payload };
    state.about = { ...(state.about || {}), key: 'about', title: aboutPayload.title, subtitle: aboutPayload.subtitle, body: aboutPayload.body };
    applyAccentPreview(payload.accent_color);
    if (!silent) showGlobalStatus('success', tUI('Saved'));
    return payload;
  }
  async function saveSettings(e) {
    if (e) e.preventDefault();
    cancelAutoSave('settings');
    if (!canWrite()) { showGlobalStatus('error', 'لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.'); return; }
    const btn = $('#saveSettingsBtn');
    if (btn) { btn.disabled = true; btn.textContent = tUI('Saving...'); }
    try {
      await enqueueAutoSave(() => performSaveSettings({ silent: true }));
      showGlobalStatus('success', tUI('Saved'));
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', 'فشل الحفظ. ' + (err.message || err));
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'حفظ الإعدادات'; }
    }
  }

  // ---------- Projects ----------
  function filteredProjects() {
    const f = state.filters.projects;
    return state.projects.filter(p => {
      // Tab first: "Ongoing" (never public) vs "Completed".
      const done = p.is_completed === true;
      if (state.projectsTab === 'done' && !done) return false;
      if (state.projectsTab !== 'done' && done) return false;
      if (f.pub==='published' && p.published===false) return false;
      if (f.pub==='hidden' && p.published!==false) return false;
      if (f.pub==='featured' && !p.featured) return false;
      if (f.cat && p.category!==f.cat) return false;
      if (f.status && p.status!==f.status) return false;
      return matchesQuery(p, f.q, [x=>x.title, 'slug', 'client_name', 'company', 'client_email', 'status']);
    });
  }
  function updateProjectSelectAll() {
    const selAll = document.getElementById('projectSelectAll');
    if (!selAll) return;
    const list = filteredProjects();
    const ids = list.map(p => String(p.id));
    const selected = ids.filter(id => state.selected.projects.has(id)).length;
    selAll.checked = ids.length > 0 && selected === ids.length;
    selAll.indeterminate = selected > 0 && selected < ids.length;
    selAll.disabled = !ids.length;
  }
  function updateProjectBulkBar() {
    const bar = document.getElementById('projectBulkBar');
    if (!bar) return;
    const n = state.selected.projects.size;
    bar.classList.toggle('show', n > 0);
    const doneTab = state.projectsTab === 'done';
    bar.innerHTML = `<span class="muted" data-bulk-count>${n} ${esc(tUI('selected'))}</span>`
      + (doneTab
        ? `<button class="btn btn-outline btn-sm" data-pbulk="publish">${esc(tUI('Publish selected'))}</button><button class="btn btn-outline btn-sm" data-pbulk="unpublish">${esc(tUI('Unpublish selected'))}</button>`
        : `<button class="btn btn-outline btn-sm" data-pbulk="finish">${esc(tUI('Finish selected'))}</button>`)
      + `<button class="btn btn-outline btn-sm" data-pbulk="delete" style="color:#f87171;">${esc(tUI('Delete'))} ${esc(tUI('selected'))}</button>`;
    bar.querySelectorAll('[data-pbulk]').forEach(btn => btn.addEventListener('click', () => projectBulkAction(btn.dataset.pbulk)));
  }
  function renderProjects() {
    const grid = document.getElementById('projectsGrid'); if (!grid) return;
    // Tab labels with live counts
    const doneCount = state.projects.filter(isProjectCompleted).length;
    const activeCount = state.projects.length - doneCount;
    $$('#projectTabs button').forEach(b => {
      const isDone = b.dataset.ptab === 'done';
      const n = isDone ? doneCount : activeCount;
      b.classList.toggle('active', (state.projectsTab === 'done') === isDone);
      b.textContent = `${tUI(isDone ? 'Finished' : 'Ongoing')} (${n})`;
    });
    const doneTab = state.projectsTab === 'done';
    const list = filteredProjects();
    const countEl = document.getElementById('projectsCount');
    if (countEl) {
      countEl.textContent = `${tUI('Projects')}: ${list.length} / ${state.projects.length} · ${tUI(doneTab ? 'Finished' : 'Ongoing')}: ${doneTab ? doneCount : activeCount}`;
    }
    updateProjectBulkBar();
    updateProjectSelectAll();
    syncSeedBanners();
    if (!list.length) {
      const emptyTitle = state.projects.length
        ? 'No projects match your search/filter.'
        : (doneTab ? 'No completed projects yet.' : 'No in-progress projects.');
      const emptyHint = state.projects.length
        ? 'Try clearing the search or filters.'
        : (doneTab ? 'Finish an in-progress project and it will appear here.' : 'Click "+ Add project" to create your first project.');
      grid.innerHTML = `<div class="projects-empty">
        <strong>${esc(tUI(emptyTitle))}</strong>
        <span class="muted">${esc(tUI(emptyHint))}</span>
        ${state.projects.length ? `<button type="button" class="btn btn-outline btn-sm" id="projectsEmptyReset">${esc(tUI('Reset'))}</button>` : ''}
      </div>`;
      const er = document.getElementById('projectsEmptyReset');
      if (er) er.addEventListener('click', () => {
        state.filters.projects = { q: '', pub: '', cat: '', status: '' };
        ['projectSearch', 'projectPubFilter', 'projectCatFilter', 'projectStatusFilter'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        renderProjects();
      });
      return;
    }
    const preview = isPreviewTable('projects');
    grid.innerHTML = list.map(p => {
      const img = p.logo || p.image_url || p.image || '';
      const idx = state.projects.findIndex(x => String(x.id) === String(p.id));
      const pct = Math.max(0, Math.min(100, Number(p.progress_percent || 0)));
      const title = pick(p.title, 'ar') || pick(p.title, 'en') || p.slug || 'بدون عنوان';
      const sub = p.slug || '';
      const checked = state.selected.projects.has(String(p.id));
      const published = p.published !== false;
      const chips = `
              <span class="pill cat-pill"><span class="cat-icon">${categoryIcon(p.category)}</span>${esc((CATEGORY_OPTIONS.find(c => c.id === p.category) || CATEGORY_OPTIONS[0]).label)}</span>
              <span class="pill list-display-pill" title="طريقة عرض المشروع في القائمة والصفحة الرئيسية">${esc(listDisplayLabel(p))}</span>
              ${doneTab
                ? (published ? `<span class="pill ok">${esc(tUI('Published on the site'))}</span>` : `<span class="pill warn">${esc(tUI('Unpublished'))}</span>`)
                : `<span class="pill warn">${esc(tUI('Not shown on the site'))}</span>`}
              ${p.featured ? `<span class="pill ok">${esc(tUI('Featured'))}</span>` : ''}
              ${preview ? `<span class="preview-badge">${esc(tUI('Preview'))}</span>` : ''}`;
      const controls = doneTab ? '' : `
        <div class="pc-controls">
          <label>${esc(tUI('Status'))}
            <select class="inline-select" data-proj-status="${esc(p.id)}">${statusOptionsHtml(p.status)}</select>
          </label>
          <label>${esc(tUI('Progress'))} — <span data-proj-progress-val="${esc(p.id)}">${pct}%</span>
            <div class="pc-progress-row">
              <input type="range" min="0" max="100" step="5" value="${pct}" data-proj-progress-range="${esc(p.id)}" aria-label="${esc(tUI('Progress'))}">
              <input type="number" class="inline-num" min="0" max="100" value="${pct}" data-proj-progress="${esc(p.id)}" aria-label="${esc(tUI('Progress'))}">
            </div>
            <div class="pc-progress-bar"><div style="width:${pct}%"></div></div>
          </label>
        </div>`;
      const actions = doneTab ? `
          <button type="button" class="btn-icon pc-edit" data-edit-project="${esc(p.id)}">${esc(tUI('Edit'))}</button>
          <button type="button" class="btn-icon" data-invoice-project="${esc(p.id)}">${esc(tUI('Invoice'))}</button>
          <button type="button" class="btn-icon${published ? '' : ' pc-publish'}" data-proj-publish="${esc(p.id)}">${esc(tUI(published ? 'Unpublish' : 'Publish to site'))}</button>
          <details class="pc-more">
            <summary aria-label="${esc(tUI('More'))}" title="${esc(tUI('More'))}">⋯</summary>
            <div class="pc-more-menu">
              ${published ? `<a href="/projects/${encodeURIComponent(p.slug || p.id)}" target="_blank" rel="noopener">↗ ${esc(tUI('Open'))}</a>` : ''}
              <button type="button" data-proj-reopen="${esc(p.id)}">${esc(tUI('Return to in progress'))}</button>
              <button type="button" class="danger" data-del-project="${esc(p.id)}">${esc(tUI('Delete'))}</button>
            </div>
          </details>` : `
          <button type="button" class="btn-icon pc-edit" data-edit-project="${esc(p.id)}">${esc(tUI('Edit'))}</button>
          <button type="button" class="btn-icon" data-portal-project="${esc(p.id)}">${esc(tUI('Client link'))}</button>
          <button type="button" class="btn-icon" data-invoice-project="${esc(p.id)}">${esc(tUI('Invoice'))}</button>
          <button type="button" class="btn-icon pc-finish" data-proj-finish="${esc(p.id)}">✓ ${esc(tUI('Finish project'))}</button>
          <details class="pc-more">
            <summary aria-label="${esc(tUI('More'))}" title="${esc(tUI('More'))}">⋯</summary>
            <div class="pc-more-menu">
              <button type="button" class="danger" data-del-project="${esc(p.id)}">${esc(tUI('Delete'))}</button>
            </div>
          </details>`;
      return `<article class="project-card${p.published === false ? ' is-hidden' : ''}${doneTab ? ' is-done' : ''}" data-project-card="${esc(p.id)}">
        <div class="pc-top">
          <input type="checkbox" class="row-check" data-sel-project="${esc(p.id)}" aria-label="تحديد المشروع: ${esc(title)}" ${checked ? 'checked' : ''}>
          <div class="pc-thumb">${img ? `<img src="${esc(img)}" alt="">` : esc(title[0] || 'م')}</div>
          <div class="pc-heading">
            <strong dir="auto">${p.logo ? `<img class="pc-title-logo" src="${esc(p.logo)}" alt="">` : ''}${esc(title)}</strong>
            <small dir="auto">${esc(sub)}</small>
            <div class="pc-chips">${chips}
            </div>
          </div>
          <div class="pc-order">
            <button type="button" class="btn-icon move" data-move-project="${esc(p.id)}" data-dir="-1" ${idx <= 0 ? 'disabled' : ''} title="${esc(tUI('Move up'))}" aria-label="${esc(tUI('Move up'))}">↑</button>
            <button type="button" class="btn-icon move" data-move-project="${esc(p.id)}" data-dir="1" ${idx >= state.projects.length - 1 ? 'disabled' : ''} title="${esc(tUI('Move down'))}" aria-label="${esc(tUI('Move down'))}">↓</button>
          </div>
        </div>
        <div class="pc-client muted">
          <strong>${esc(tUI('Client'))}:</strong> ${esc(p.client_name || p.company || '—')}${p.company && p.client_name ? ` · ${esc(p.company)}` : ''}${p.client_email ? ` · <span dir="ltr">${esc(p.client_email)}</span>` : ''}
        </div>
        ${controls}
        <div class="pc-toggles">
          <label><input type="checkbox" data-proj-featured="${esc(p.id)}" ${p.featured ? 'checked' : ''}> ${esc(tUI('Featured'))}</label>
        </div>
        <div class="pc-actions">${actions}
        </div>
      </article>`;
    }).join('');

    const findP = id => state.projects.find(x => String(x.id) === String(id));

    grid.querySelectorAll('[data-edit-project]').forEach(b => b.addEventListener('click', () => {
      const p = findP(b.dataset.editProject); if (p) openProjectModal(p);
    }));
    grid.querySelectorAll('[data-del-project]').forEach(b => b.addEventListener('click', () => deleteProject(b.dataset.delProject)));
    grid.querySelectorAll('[data-move-project]').forEach(b => b.addEventListener('click', () => {
      if (blockIfPreview('projects')) return;
      moveItem('projects', state.projects, b.dataset.moveProject, Number(b.dataset.dir), loadProjects);
    }));
    grid.querySelectorAll('[data-portal-project]').forEach(b => b.addEventListener('click', () => {
      if (blockIfPreview('projects')) return;
      const p = findP(b.dataset.portalProject); if (p) openPortalModal(p);
    }));
    grid.querySelectorAll('[data-invoice-project]').forEach(b => b.addEventListener('click', () => {
      try {
        openInvoiceModal(null, b.dataset.invoiceProject);
      } catch (e) {
        console.error('[Invoice button error]', e);
        showGlobalStatus('error', 'تعذّر فتح الفاتورة. ' + (e.message || e));
      }
    }));
    grid.querySelectorAll('[data-proj-finish]').forEach(b => b.addEventListener('click', () => setProjectCompleted(b.dataset.projFinish, true)));
    grid.querySelectorAll('[data-proj-publish]').forEach(b => b.addEventListener('click', () => {
      const p = findP(b.dataset.projPublish);
      if (p) setProjectPublished(p.id, p.published === false);
    }));
    grid.querySelectorAll('[data-proj-reopen]').forEach(b => b.addEventListener('click', () => setProjectCompleted(b.dataset.projReopen, false)));
    grid.querySelectorAll('[data-sel-project]').forEach(c => c.addEventListener('change', () => {
      const id = String(c.dataset.selProject);
      if (c.checked) state.selected.projects.add(id); else state.selected.projects.delete(id);
      updateProjectBulkBar();
      updateProjectSelectAll();
    }));

    grid.querySelectorAll('[data-proj-status]').forEach(sel => sel.addEventListener('change', () => {
      const p = findP(sel.dataset.projStatus); if (!p) return;
      if (blockIfPreview('projects')) { sel.value = p.status; return; }
      const next = sel.value;
      saveInline(async () => {
        try {
          await DB.update('projects', p.id, { status: next });
          p.status = next;
          showGlobalStatus('success', tUI('Status updated.'));
          renderDaily();
          renderProjects();
        } catch (e) {
          sel.value = p.status;
          showGlobalStatus('error', 'فشل الإجراء. ' + (e.message || e));
          throw e;
        }
      });
    }));

    const setProgressUI = (card, pct) => {
      if (!card) return;
      const r = card.querySelector('[data-proj-progress-range]');
      const n = card.querySelector('[data-proj-progress]');
      const lbl = card.querySelector('[data-proj-progress-val]');
      const bar = card.querySelector('.pc-progress-bar > div');
      if (r) r.value = pct;
      if (n) n.value = pct;
      if (lbl) lbl.textContent = pct + '%';
      if (bar) bar.style.width = pct + '%';
    };
    const saveProgressNow = (p, v) => {
      if (blockIfPreview('projects')) { renderProjects(); return; }
      cancelAutoSave('proj-progress:' + p.id);
      saveInline(async () => {
        try {
          await DB.update('projects', p.id, { progress_percent: v });
          p.progress_percent = v;
          showGlobalStatus('success', tUI('Progress saved.'));
          renderDaily();
        } catch (e) {
          renderProjects();
          showGlobalStatus('error', 'فشل الإجراء. ' + (e.message || e));
          throw e;
        }
      });
    };
    const queueProgress = (p, v) => {
      if (blockIfPreview('projects')) { renderProjects(); return; }
      scheduleAutoSave('proj-progress:' + p.id, async () => {
        try {
          await DB.update('projects', p.id, { progress_percent: v });
          p.progress_percent = v;
          showGlobalStatus('success', tUI('Progress saved.'));
          renderDaily();
        } catch (e) {
          renderProjects();
          showGlobalStatus('error', 'فشل الإجراء. ' + (e.message || e));
          throw e;
        }
      });
    };
    grid.querySelectorAll('[data-proj-progress-range]').forEach(r => {
      const card = r.closest('.project-card');
      r.addEventListener('input', () => {
        const p = findP(r.dataset.projProgressRange); if (!p) return;
        const v = Math.max(0, Math.min(100, Math.round(Number(r.value || 0))));
        setProgressUI(card, v);
        queueProgress(p, v);
      });
      r.addEventListener('change', () => {
        const p = findP(r.dataset.projProgressRange); if (!p) return;
        const v = Math.max(0, Math.min(100, Math.round(Number(r.value || 0))));
        setProgressUI(card, v);
        saveProgressNow(p, v);
      });
    });
    grid.querySelectorAll('[data-proj-progress]').forEach(n => {
      const card = n.closest('.project-card');
      n.addEventListener('input', () => {
        const p = findP(n.dataset.projProgress); if (!p) return;
        const v = Math.max(0, Math.min(100, Math.round(Number(n.value || 0))));
        setProgressUI(card, v);
        queueProgress(p, v);
      });
      n.addEventListener('change', () => {
        const p = findP(n.dataset.projProgress); if (!p) return;
        const v = Math.max(0, Math.min(100, Math.round(Number(n.value || 0))));
        setProgressUI(card, v);
        saveProgressNow(p, v);
      });
    });
    grid.querySelectorAll('[data-proj-featured]').forEach(c => c.addEventListener('change', () => {
      const p = findP(c.dataset.projFeatured); if (!p) return;
      if (blockIfPreview('projects')) { c.checked = !!p.featured; return; }
      const val = c.checked;
      saveInline(async () => {
        try {
          await DB.update('projects', p.id, { featured: val });
          p.featured = val;
          showGlobalStatus('success', tUI('Saved'));
          renderProjects();
          renderDashboard();
        } catch (e) {
          c.checked = !!p.featured;
          showGlobalStatus('error', 'فشل الإجراء. ' + (e.message || e));
          throw e;
        }
      });
    }));
  }

  function openProjectModal(project) {
    const p = project ? normalizeProject(project) : normalizeProject({ title: {en:'',fr:'',ar:''}, short_description:{en:'',fr:'',ar:''}, full_description:{en:'',fr:'',ar:''}, problem:{en:'',fr:'',ar:''}, solution:{en:'',fr:'',ar:''}, role:{en:'',fr:'',ar:''}, result:{en:'',fr:'',ar:''}, features:[], tech_stack:[], gallery:[], category:'web', featured:false, published:true, sort_order:0 });
    const isEdit = !!project;
    const portalActive = isEdit ? state.portalTokens.find(tk => String(tk.project_id)===String(project.id) && !tk.revoked_at && (!tk.expires_at || new Date(tk.expires_at) > new Date())) : null;
    const savedPortalToken = portalActive && portalActive.token_value ? portalActive.token_value : '';
    const myPortalLink = (isEdit && state.lastGeneratedLink && String(state.lastGeneratedLink.projectId)===String(project.id)) ? state.lastGeneratedLink.url : (savedPortalToken ? buildPortalUrl(savedPortalToken) : '');
    const statusOpts = ['inquiry','quoted','deposit_paid','in_progress','delivered','completed','on_hold','cancelled'];
    const currOpts = ['DZD','USD','EUR','GBP'];
    const featObj = (p.features && typeof p.features === 'object' && !Array.isArray(p.features)) ? p.features : { ar: Array.isArray(p.features) ? p.features : [], en: [], fr: [] };
    const featArText = (featObj.ar || []).join('\n');
    const cpObj = (p.challenge_points && typeof p.challenge_points === 'object' && !Array.isArray(p.challenge_points))
      ? p.challenge_points : { ar: Array.isArray(p.challenge_points) ? p.challenge_points : [], en: [], fr: [] };
    const cpArText = (cpObj.ar || []).join('\n');
    const lcBox = isEdit ? `
        <div class="lc-box${p.is_completed ? ' done' : ''}">
          <div class="lc-info">
            <strong>${esc(tUI(p.is_completed ? 'Completed project' : 'In-progress project'))}</strong>
            <span class="muted">${esc(p.is_completed ? (p.published !== false ? tUI('Published on the site') : tUI('Unpublished')) : tUI('In-progress project: hidden from the public site. The client follows it via the secret tracking link.'))}</span>
          </div>
          <div class="lc-actions">
            ${!p.is_completed
              ? `<button type="button" class="btn btn-primary btn-sm" id="p_finish">✓ ${esc(tUI('Finish project'))}</button>`
              : `<button type="button" class="btn btn-outline btn-sm" id="p_publish">${esc(tUI(p.published !== false ? 'Unpublish' : 'Publish to site'))}</button>
                 <button type="button" class="btn btn-outline btn-sm" id="p_reopen">${esc(tUI('Return to in progress'))}</button>`}
          </div>
        </div>` : '';
    
    // Determine which fields to show based on project state
    const isCompleted = p.is_completed === true;
    const showPublishFields = isCompleted;
    const listDisplayMode = listDisplaySetting(p);
    const mockupStyle = ['auto','phone-coverflow','single-phone','laptop-browser','dual-laptop'].includes(p.mockup_style) ? p.mockup_style : 'auto';
    const showcaseScreens = Array.isArray(p.showcase_screens) ? p.showcase_screens : [];
    const portalBox = isEdit ? `
        <div class="field full">
          <label>رابط متابعة العميل</label>
          <div class="portal-link-row">
            <input class="input" id="p_portal_url" readonly value="${esc(myPortalLink || '')}" placeholder="${portalActive ? 'يوجد رابط نشط قديم لا يمكن عرضه — ولّد رابطًا جديدًا مرة واحدة وسيبقى ظاهرًا هنا' : 'لا يوجد رابط عميل بعد'}">
            ${myPortalLink ? `<button type="button" class="btn btn-outline btn-sm" id="p_portal_copy">نسخ الرابط</button>` : ''}
            <button type="button" class="btn btn-primary btn-sm" id="p_portal_manage">${portalActive ? 'إدارة / تجديد الرابط' : 'إنشاء رابط العميل'}</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="btn btn-outline btn-sm" id="p_invoice_create">+ فاتورة لهذا المشروع</button>
            <button type="button" class="btn btn-outline btn-sm" id="p_payment_create">تسجيل دفعة</button>
          </div>
        </div>` : `
        <div class="field full"><label>رابط متابعة العميل</label><p class="muted" style="margin:0">اكتب اسم المشروع أولًا ليُحفظ تلقائيًا، ثم يمكنك إنشاء رابط العميل ونشر أول تحديث دون إغلاق النافذة.</p></div>`;
    const mediaLockNote = `<p class="muted track-lock-note">🔒 ${esc(isEdit ? 'تُفتح صور الأغلفة والمعرض وصور الصفحة فقط بعد إنهاء المشروع. أثناء الإنجاز يمكنك رفع صور الواجهات والملفات من قسم «تتبع العميل» أدناه.' : 'بعد إنهاء المشروع تُفتح صور الأغلفة (عدة صور دوّارة) والمعرض وصور الصفحة. الآن ارفع شعار المشروع فقط.')}</p>`;
    
    // Essential fields for initial creation (client tracking)
    const essentialFields = `
      <div class="form-section" id="essentialSection">
        <h4 style="margin:0 0 12px; color:var(--accent);">${esc(tUI('Essential Info (Client Tracking)'))}</h4>
        <div class="form-grid">
          <div class="field"><label>الرابط المختصر (معرّف الرابط)</label><input class="input" id="p_slug" value="${esc(p.slug)}" placeholder="مثال: my-project" dir="ltr"></div>
          <div class="field"><label>التصنيف <span class="cat-icon-inline" id="p_category_icon">${categoryIcon(p.category)}</span></label>
            <select class="input" id="p_category">
              ${CATEGORY_OPTIONS.map(c => `<option value="${c.id}" ${p.category===c.id?'selected':''}>${esc(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field full">
            <label id="p_list_display_label">طريقة عرض المشروع في القائمة والصفحة الرئيسية</label>
            <div class="list-display-grid" role="radiogroup" aria-labelledby="p_list_display_label">
              ${LIST_DISPLAY_OPTIONS.map(o => `
              <label class="list-display-card">
                <input type="radio" name="p_list_display_mode" value="${o.id}" ${listDisplayMode === o.id ? 'checked' : ''}>
                <span class="list-display-preview" aria-hidden="true">${listDisplayIcon(o.id)}</span>
                <span class="list-display-text"><strong>${esc(o.label)}</strong><small>${esc(o.hint)}</small></span>
              </label>`).join('')}
            </div>
            <div class="muted" style="font-size:12px;margin-top:6px">تُستخدم صور الغلاف والمعرض ولقطات العرض، وتُعاد الصورة نفسها عند نقص الصور. لا تؤثر هذه الطريقة في صفحة تفاصيل المشروع.</div>
          </div>
          
          <div class="field">
            <label>${esc(tUI('Showcase mockup style'))}</label>
            <select class="select" id="p_mockup_style">
              <option value="auto" ${mockupStyle === 'auto' ? 'selected' : ''}>${esc(tUI('Auto (from project type)'))}</option>
              <option value="phone-coverflow" ${mockupStyle === 'phone-coverflow' ? 'selected' : ''}>${esc(tUI('3-phone coverflow (like reference)'))}</option>
              <option value="single-phone" ${mockupStyle === 'single-phone' ? 'selected' : ''}>${esc(tUI('Single phone'))}</option>
              <option value="laptop-browser" ${mockupStyle === 'laptop-browser' ? 'selected' : ''}>${esc(tUI('Laptop / browser frame'))}</option>
              <option value="dual-laptop" ${mockupStyle === 'dual-laptop' ? 'selected' : ''}>${esc(tUI('Dual laptop'))}</option>
            </select>
            <div class="muted" style="font-size:12px;margin-top:6px">${esc(tUI('Matches the reference showcase motion/layout while keeping Red1 identity.'))}</div>
          </div>
<div class="field"><label>نوع المشروع</label>
            <select class="input" id="p_project_type">
              ${['prototype','mvp','full'].map(t => `<option value="${t}" ${(p.project_type || 'full')===t?'selected':''}>${t === 'prototype' ? 'نموذج أولي' : t === 'mvp' ? 'منتج أولي قابل للاستخدام' : 'مشروع كامل'}</option>`).join('')}
            </select>
          </div>
          <div class="field full"><label>${esc(tUI('Title (Arabic)'))}</label><input class="input" id="p_title_ar" dir="rtl" value="${esc(pick(p.title,'ar') || (typeof p.title === 'string' ? p.title : ''))}" required></div>
          <div class="field full"><label>وصف مختصر للمشروع (يظهر للعميل في صفحة المتابعة)</label><textarea class="textarea" id="p_short_ar" rows="2" dir="rtl" placeholder="سطر أو سطران يشرحان المشروع ببساطة">${esc(pick(p.short_description,'ar'))}</textarea></div>
          
          <div class="field full"><label>شعار المشروع (يظهر للعميل في رابط التتبع)</label><div id="p_logo_mount"></div><p class="muted" id="p_logo_status" style="font-size:12px;margin:6px 0 0">ارفع شعار المشروع من جهازك، وسيُحفظ مباشرة ويظهر للعميل في رابط التتبع.</p></div>
          ${portalBox}
          <div class="field full"><label>صور الغلاف (متعددة، تتبدل بالتناوب)</label>
            ${isCompleted ? '<div id="p_covers_mount"></div>' : mediaLockNote}
          </div>
          
          <div class="field full"><h3 style="margin:6px 0 0;">${esc(tUI('Client & Finance'))}</h3></div>
          <div class="field"><label>اسم العميل</label><input class="input" id="p_client_name" value="${esc(p.client_name||'')}" placeholder="اسم العميل أو الشخص"></div>
          <div class="field"><label>الشركة</label><input class="input" id="p_company" value="${esc(p.company||'')}" placeholder="الشركة (اختياري)"></div>
          <div class="field"><label>بريد العميل</label><input class="input" id="p_client_email" type="email" value="${esc(p.client_email||'')}" placeholder="client@email.com"></div>
          <div class="field"><label>هاتف العميل</label><input class="input" id="p_client_phone" value="${esc(p.client_phone||'')}" placeholder="+213… (واتساب)" dir="ltr"></div>
          <div class="field"><label>العملة</label><select class="input" id="p_currency">${currencyOptionsHtml(p.currency || 'DZD')}</select></div>
          <div class="field"><label>حالة العمل</label><select class="input" id="p_status_sel">${statusOpts.map(v=>`<option value="${v}" ${(p.status||'inquiry')===v?'selected':''}>${esc(projectStatusLabel(v))}</option>`).join('')}</select></div>
          <div class="field full"><label>التقدم — <span id="p_progress_val">${esc(p.progress_percent||0)}%</span></label><div class="range-row"><input type="range" id="p_progress_range" aria-label="التقدم" min="0" max="100" step="5" value="${esc(p.progress_percent||0)}"><input class="input" id="p_progress" type="number" aria-label="نسبة التقدم" min="0" max="100" value="${esc(p.progress_percent||0)}" style="width:90px;"></div></div>
          <div class="field"><label>تاريخ البداية</label><input class="input" id="p_start_date" type="date" value="${esc((p.start_date||'').slice(0,10))}"></div>
          <div class="field"><label>الموعد النهائي (التسليم المتوقع)</label><input class="input" id="p_deadline" type="date" value="${esc((p.deadline||'').slice(0,10))}"></div>
          <div class="field"><label>الترتيب</label><input class="input" id="p_sort" type="number" value="${esc(p.sort_order||0)}"></div>
          <div class="field" style="display:flex;align-items:flex-end;"><label style="display:flex;align-items:center;gap:8px;margin:0 0 10px;"><input type="checkbox" id="p_featured" ${p.featured?'checked':''}> ${esc(tUI('Featured'))}</label></div>
          <div class="field full"><label>ملاحظات داخلية (للإدارة فقط)</label><textarea class="textarea" id="p_internal_notes" rows="2" placeholder="ملاحظات خاصة — لا تظهر للعميل أبدًا">${esc(p.internal_notes||'')}</textarea></div>
        </div>
      </div>
    `;
    
    // Publish fields (shown after completion or when editing)
    const publishFields = `
      <details class="publish-section" id="publishSection" ${showPublishFields ? 'open' : ''}>
        <summary style="cursor:pointer; font-weight:700; color:var(--accent); margin:20px 0 12px; display:flex; align-items:center; gap:8px;">
          <span>${isCompleted ? '✓' : '+'}</span> ${esc(tUI('Publishing Details (shown on public site)'))}
        </summary>
        <div class="form-grid" style="margin-top:12px; padding:16px; background:var(--surface-2); border-radius:12px; border:1px dashed var(--border-strong);">
          <div class="field full"><label>${esc(tUI('Full description (Arabic)'))}</label><textarea class="textarea" id="p_full_ar" rows="4" dir="rtl">${esc(pick(p.full_description,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('Problem (Arabic)'))}</label><textarea class="textarea" id="p_problem_ar" rows="2" dir="rtl">${esc(pick(p.problem,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('Solution (Arabic)'))}</label><textarea class="textarea" id="p_solution_ar" rows="2" dir="rtl">${esc(pick(p.solution,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('My role (Arabic)'))}</label><input class="input" id="p_role_ar" dir="rtl" value="${esc(pick(p.role,'ar'))}"></div>
          <div class="field full"><label>${esc(tUI('Result / outcome (Arabic)'))}</label><textarea class="textarea" id="p_result_ar" rows="2" dir="rtl">${esc(pick(p.result,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('Features — one per line (Arabic)'))}</label><textarea class="textarea" id="p_features" rows="4" dir="rtl">${esc(featArText)}</textarea><p class="muted" style="font-size:12px;margin:4px 0 0;">اكتب <code>## اسم المجموعة</code> للتجميع، و<code>الاسم: وصف مختصر</code> لإظهار وصف الميزة.</p></div>
          
          <div class="field full">
            <label>التقنيات</label>
            <div id="p_tech_stack_container" style="display:flex; flex-wrap:wrap; gap:8px; margin-top:8px;"></div>
            <input type="hidden" id="p_stack" value="${esc((p.tech_stack||[]).join(','))}">
            <p class="muted" style="font-size:12px; margin-top:4px;">${esc(tUI('Select technologies used in this project'))}</p>
          </div>
          
          <div class="field"><label>رابط المعاينة (يراه العميل)</label><input class="input" id="p_preview_url" value="${esc(p.preview_url||'')}" placeholder="https://preview..."></div>
          <div class="field"><label>رابط الموقع المباشر</label><input class="input" id="p_live" value="${esc(p.live_url)}" placeholder="https://..."></div>
          <div class="field"><label>رابط GitHub</label><input class="input" id="p_github" value="${esc(p.github_url)}" placeholder="https://github.com/..."></div>
          <div class="field"><label>رابط التحميل</label><input class="input" id="p_download" value="${esc(p.download_url)}" placeholder="https://… (تحميل التطبيق أو الملف)" dir="ltr"></div>
          <div class="field"><label>رابط الفيديو</label><input class="input" id="p_video" value="${esc(p.video_url)}" placeholder="رابط YouTube أو Vimeo أو ملف mp4" dir="ltr"></div>
          <div class="field"><label>رابط Figma</label><input class="input" id="p_figma" value="${esc(p.figma_url)}" placeholder="https://figma.com/..."></div>
          <div class="field"><label>رابط Behance</label><input class="input" id="p_behance" value="${esc(p.behance_url)}" placeholder="https://behance.net/..."></div>

          <div class="field full"><h3 style="margin:8px 0 0;">تفاصيل دراسة الحالة (اختياري)</h3><p class="muted" style="font-size:12px;margin:4px 0 0;">تظهر فقط عند تعبئتها في صفحة المشروع، ولا يُخترع أي محتوى.</p></div>
          <div class="field"><label>السنة</label><input class="input" id="p_case_year" type="number" min="2000" max="2100" value="${esc(p.case_year || '')}" placeholder="مثال: 2026"></div>
          <div class="field"><label>المنصة (اختياري)</label><select class="input" id="p_case_platform">
            <option value="">— غير محدد —</option>
            <option value="web" ${p.case_platform==='web'?'selected':''}>موقع</option>
            <option value="mobile" ${p.case_platform==='mobile'?'selected':''}>تطبيق جوال</option>
            <option value="desktop" ${p.case_platform==='desktop'?'selected':''}>سطح المكتب</option>
            <option value="saas" ${p.case_platform==='saas'?'selected':''}>برمجيات كخدمة</option>
          </select></div>
          <div class="field"><label>الحالة الظاهرة للزائر (اختياري)</label><select class="input" id="p_case_status">
            <option value="">— غير محدد —</option>
            <option value="live" ${p.case_status==='live'?'selected':''}>متاح الآن</option>
            <option value="in_development" ${p.case_status==='in_development'?'selected':''}>قيد التطوير</option>
            <option value="prototype" ${p.case_status==='prototype'?'selected':''}>نموذج أولي</option>
          </select></div>
          <div class="field full"><label>المشاكل الفرعية في التحدي (سطر لكل مشكلة، اختياري)</label><textarea class="textarea" id="p_challenge_points_ar" rows="3" dir="rtl">${esc(cpArText)}</textarea></div>
          <div class="field full"><label>التطورات المستقبلية (اختياري)</label><textarea class="textarea" id="p_future_plans_ar" rows="2" dir="rtl">${esc(pick(p.future_plans,'ar'))}</textarea></div>
          <div class="field full"><label>صور الحل (رفع من الجهاز، اختياري)</label>
            ${isCompleted ? '<div id="p_solution_images_mount"></div>' : mediaLockNote}
          </div>

          <div class="field full"><label>صور المعرض (رفع من الجهاز)</label>
            ${isCompleted ? '<div id="p_gallery_mount"></div>' : mediaLockNote}
          </div>
          
          <div class="field full">
            <label>${esc(tUI('Project Builder — Mockup Settings, Case Study Sections, Gallery & Links'))}</label>
            <div id="p_builder_mount"></div>
          </div>
<div class="field" style="display:flex; align-items:center; gap:8px;">
            <label style="display:flex; align-items:center; gap:8px; margin:0;">
              <input type="checkbox" id="p_published" ${p.published !== false ? 'checked' : ''}>
              ${esc(tUI('Published on site'))}
            </label>
          </div>
        </div>
      </details>
    `;
    
    // Translation panel
    const translationPanel = `
      <details class="tr-panel" id="p_tr_panel">
        <summary>${esc(tUI('Auto-translation (EN / FR)'))}</summary>
        <div class="tr-panel-body">
          <div class="tr-head">
            <span id="tr_status" class="form-status"></span>
            <button type="button" class="btn btn-outline btn-sm" id="tr_retranslate">${esc(tUI('Retranslate'))}</button>
          </div>
          <p class="muted tr-note">${esc(tUI('Manual edits here are kept — retranslating overwrites them.'))}</p>
          <div class="form-grid">
            <div class="field"><label>العنوان بالإنجليزية</label><input class="input" id="p_tr_title_en" dir="ltr"></div>
            <div class="field"><label>العنوان بالفرنسية</label><input class="input" id="p_tr_title_fr" dir="ltr"></div>
            <div class="field full"><label>وصف مختصر بالإنجليزية</label><textarea class="textarea" id="p_tr_short_en" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>وصف مختصر بالفرنسية</label><textarea class="textarea" id="p_tr_short_fr" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>الوصف الكامل بالإنجليزية</label><textarea class="textarea" id="p_tr_full_en" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>الوصف الكامل بالفرنسية</label><textarea class="textarea" id="p_tr_full_fr" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>المشكلة بالإنجليزية</label><textarea class="textarea" id="p_tr_problem_en" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>المشكلة بالفرنسية</label><textarea class="textarea" id="p_tr_problem_fr" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>الحل بالإنجليزية</label><textarea class="textarea" id="p_tr_solution_en" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>الحل بالفرنسية</label><textarea class="textarea" id="p_tr_solution_fr" rows="2" dir="ltr"></textarea></div>
            <div class="field"><label>دوري بالإنجليزية</label><input class="input" id="p_tr_role_en" dir="ltr"></div>
            <div class="field"><label>دوري بالفرنسية</label><input class="input" id="p_tr_role_fr" dir="ltr"></div>
            <div class="field"><label>النتيجة بالإنجليزية</label><input class="input" id="p_tr_result_en" dir="ltr"></div>
            <div class="field"><label>النتيجة بالفرنسية</label><input class="input" id="p_tr_result_fr" dir="ltr"></div>
            <div class="field full"><label>المميزات بالإنجليزية (سطر لكل ميزة)</label><textarea class="textarea" id="p_tr_features_en" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>المميزات بالفرنسية (سطر لكل ميزة)</label><textarea class="textarea" id="p_tr_features_fr" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>المشاكل الفرعية في التحدي بالإنجليزية (سطر لكل مشكلة)</label><textarea class="textarea" id="p_tr_challenge_points_en" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>المشاكل الفرعية في التحدي بالفرنسية (سطر لكل مشكلة)</label><textarea class="textarea" id="p_tr_challenge_points_fr" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>التطورات المستقبلية بالإنجليزية</label><textarea class="textarea" id="p_tr_future_plans_en" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>التطورات المستقبلية بالفرنسية</label><textarea class="textarea" id="p_tr_future_plans_fr" rows="2" dir="ltr"></textarea></div>
          </div>
        </div>
      </details>
    `;

    const curTimeline = normalizeTimeline(p.timeline);
    const trackingSection = `
      <details class="publish-section" id="trackingSection" ${!isCompleted ? 'open' : ''}>
        <summary style="cursor:pointer; font-weight:700; color:var(--accent); margin:20px 0 12px; display:flex; align-items:center; gap:8px;">
          <span>◷</span> متابعة العميل البسيطة (المراحل وآخر تحديث)
        </summary>
        <div class="form-grid" style="margin-top:12px; padding:16px; background:var(--surface-2); border-radius:12px; border:1px dashed var(--border-strong);">
          <div class="field full"><label>المراحل السبع الافتراضية (تُستخدم فقط إذا لم تضف مراحل مخصصة بالأسفل)</label>
            <div id="p_timeline_rows" class="timeline-admin-rows">
              ${curTimeline.map((st, i) => `
                <div class="tl-row" data-idx="${i}">
                  <span class="tl-title">${esc(st.title)}</span>
                  <select class="input tl-status" aria-label="حالة المرحلة">
                    <option value="pending" ${st.status==='pending'?'selected':''}>⏳ قادم</option>
                    <option value="in_progress" ${st.status==='in_progress'?'selected':''}>🔄 قيد التنفيذ</option>
                    <option value="done" ${st.status==='done'?'selected':''}>✅ منجز</option>
                  </select>
                  <input class="input tl-date" type="date" value="${esc((st.date||'').slice(0,10))}">
                </div>`).join('')}
            </div>
          </div>
          <div class="field"><label>فتح صور العميل عند نسبة</label><input class="input" id="p_media_unlock" type="number" min="0" max="100" value="${esc(p.client_media_unlock_at ?? 40)}"></div>
          <div class="field"><label>فتح المعاينة عند نسبة</label><input class="input" id="p_preview_unlock" type="number" min="0" max="100" value="${esc(p.client_preview_unlock_at ?? 60)}"></div>
          <div class="field full"><label>رقم الإصدار الحالي للمعاينة</label><input class="input" id="p_preview_version" value="${esc(p.preview_version||'')}" placeholder="v1.0"></div>
          <div class="field"><label>رابط التسليم النهائي</label><input class="input" id="p_delivery_url" value="${esc(p.delivery_url||'')}" placeholder="https://..."></div>
          <div class="field"><label>ملاحظات التسليم</label><input class="input" id="p_delivery_notes" value="${esc(p.delivery_notes||'')}" placeholder="كود المصدر، دليل الاستخدام..."></div>
          <div class="field"><label>بداية الضمان</label><input class="input" id="p_warranty_start" type="date" value="${esc(String(p.warranty_start_at||'').slice(0,10))}"></div>
          <div class="field"><label>نهاية الضمان</label><input class="input" id="p_warranty_end" type="date" value="${esc(String(p.warranty_end_at||'').slice(0,10))}"></div>
          <div class="field"><label>رابط دفع المشروع</label><input class="input" id="p_payment_link" dir="ltr" placeholder="https://…" value="${esc(p.payment_link||'')}"></div>
          <div class="field" style="display:flex;align-items:flex-end;"><label style="display:flex;align-items:center;gap:8px;margin:0 0 10px;"><input type="checkbox" id="p_support_enabled" ${p.support_enabled ? 'checked' : ''}> تفعيل الدعم الفني للعميل</label></div>
          <div class="field full"><label>مراحل المشروع التي يراها العميل</label><p class="muted" style="font-size:12px;margin:4px 0 8px">أضف المراحل وعدّل أسماءها وحالتها ورتّبها بالأسهم. عند وجود مراحل، تُحسب نسبة التقدم من المراحل المكتملة.</p>
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
              <select class="input" id="p_milestone_template" style="max-width:260px;">
                <option value="custom">— اختر قالب مهام —</option>
                <option value="timeline">المراحل السبع</option>
                <option value="web">مشروع ويب</option>
                <option value="mobile">تطبيق جوال</option>
              </select>
              <button type="button" class="btn btn-outline btn-sm" id="p_add_milestone">+ إضافة مهمة</button>
            </div>
            <div id="p_milestones_rows" class="milestones-admin"></div>
          </div>
          <div class="field full"><label>آخر تحديث للعميل</label><div id="p_tracking_updates_mount"><p class="muted">احفظ اسم المشروع أولًا، ثم انشر أول تحديث من هنا.</p></div></div>
          <details class="field full"><summary style="cursor:pointer;font-weight:700">ملفات المشروع (متقدم)</summary><div id="p_tracking_files_mount" style="margin-top:10px"><p class="muted">احفظ اسم المشروع أولًا.</p></div></details>
        </div>
      </details>
    `;

    openModal(isEdit ? 'Edit project' : 'Add project', `
      <form id="projectForm" class="stack">
        ${lcBox}
        <p class="muted ar-hint">${esc(tUI('Write once in Arabic — the site translates to EN/FR automatically.'))}</p>
        ${essentialFields}
        ${trackingSection}
        ${publishFields}
        ${translationPanel}
        <div id="p_status" class="form-status"></div>
      </form>
    `, `
      <button class="btn btn-outline" id="p_cancel">إلغاء</button>
      <button class="btn btn-primary" id="p_save">${isEdit ? 'حفظ التغييرات' : 'إنشاء المشروع'}</button>
    `);

    setupLangTabs(modalBody);
    const catSel = $('#p_category'), catIcon = $('#p_category_icon');
    if (catSel && catIcon) catSel.addEventListener('change', () => { catIcon.innerHTML = categoryIcon(catSel.value); });
    // prefill the manual translation panel with existing EN/FR values
    const setTr = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
    setTr('p_tr_title_en', pick(p.title, 'en')); setTr('p_tr_title_fr', pick(p.title, 'fr'));
    setTr('p_tr_short_en', pick(p.short_description, 'en')); setTr('p_tr_short_fr', pick(p.short_description, 'fr'));
    setTr('p_tr_full_en', pick(p.full_description, 'en')); setTr('p_tr_full_fr', pick(p.full_description, 'fr'));
    setTr('p_tr_problem_en', pick(p.problem, 'en')); setTr('p_tr_problem_fr', pick(p.problem, 'fr'));
    setTr('p_tr_solution_en', pick(p.solution, 'en')); setTr('p_tr_solution_fr', pick(p.solution, 'fr'));
    setTr('p_tr_role_en', pick(p.role, 'en')); setTr('p_tr_role_fr', pick(p.role, 'fr'));
    setTr('p_tr_result_en', pick(p.result, 'en')); setTr('p_tr_result_fr', pick(p.result, 'fr'));
    setTr('p_tr_future_plans_en', pick(p.future_plans, 'en')); setTr('p_tr_future_plans_fr', pick(p.future_plans, 'fr'));
    setTr('p_tr_features_en', (featObj.en || []).join('\n')); setTr('p_tr_features_fr', (featObj.fr || []).join('\n'));
    setTr('p_tr_challenge_points_en', (cpObj.en || []).join('\n')); setTr('p_tr_challenge_points_fr', (cpObj.fr || []).join('\n'));
    // device-only image uploaders (no URL fields)
    const logoUp = mountImageUploader({ mount: 'p_logo_mount', inputId: 'p_logo_file', initial: p.logo, folder: 'projects', emptyLabel: 'لا يوجد شعار بعد', buttonLabel: 'رفع شعار المشروع', onChange: async (url) => {
      const status = document.getElementById('p_logo_status');
      p.logo = url || '';
      if (modalAutoSaver) modalAutoSaver.onChange();
      if (isEdit && p.id && canWrite()) {
        try {
          if (status) status.textContent = 'جارٍ حفظ الشعار في المشروع…';
          await DB.update('projects', p.id, { logo: url || '' });
          const row = projectById(p.id); if (row) row.logo = url || '';
          if (status) status.textContent = url ? 'تم حفظ الشعار ✓ سيظهر الآن في رابط تتبع العميل.' : 'تمت إزالة الشعار من المشروع.';
          showGlobalStatus('success', url ? 'تم حفظ شعار المشروع وسيظهر في رابط التتبع.' : 'تمت إزالة شعار المشروع.');
        } catch (e) {
          console.error(e);
          if (status) status.textContent = 'رُفع الشعار لكن تعذّر حفظه في المشروع — تأكد من تنفيذ SQL الجديد ثم أعد الرفع.';
          showGlobalStatus('error', 'تعذّر حفظ شعار المشروع. ' + localizeMessage((e && e.message) || e));
        }
      } else if (status) {
        status.textContent = url ? 'تم رفع الشعار وسيُحفظ مع المشروع.' : 'لا يوجد شعار بعد.';
      }
    } });
    let builder = null;
    const refreshBuilderImages = () => { if (builder && builder.refreshImages) builder.refreshImages(); if (modalAutoSaver) modalAutoSaver.onChange(); };
    const coversUp = mountGalleryUploader({ mount: 'p_covers_mount', inputId: 'p_covers_files', initial: p.cover_images, max: 20, folder: 'projects', onChange: refreshBuilderImages });
    const solutionImagesUp = mountGalleryUploader({ mount: 'p_solution_images_mount', inputId: 'p_solution_images_files', initial: p.solution_images, max: 20, folder: 'projects', onChange: refreshBuilderImages });
    const galleryUp = mountGalleryUploader({ mount: 'p_gallery_mount', inputId: 'p_gallery_files', initial: p.gallery, max: 30, folder: 'projects', onChange: refreshBuilderImages });

    // Portfolio v2 Project Builder (mockup settings + preview, case study builder,
    // gallery manager, extended links). Device-only uploads via admin uploader.
    builder = window.Red1Builder && Red1Builder.mount ? Red1Builder.mount({
      mount: 'p_builder_mount',
      project: p,
      getExternalImages: () => [...(isCompleted ? coversUp.get() : []), ...(isCompleted ? galleryUp.get() : []), ...(isCompleted ? solutionImagesUp.get() : [])],
      uploadImage: (file, folder) => uploadDeviceImage(file, folder || 'projects'),
      confirmDelete: (msg) => confirmDialog(msg, 'تأكيد الحذف'),
      onChange: () => { if (modalAutoSaver) modalAutoSaver.onChange(); },
      onError: (err) => showGlobalStatus('error', 'فشل الرفع. ' + (err.message || err))
    }) : null;

    // progress sync
    const prgR = $('#p_progress_range'), prgN = $('#p_progress'), prgV = $('#p_progress_val');
    if (prgR && prgN) {
      const syncFrom = (src) => { const v = Math.max(0, Math.min(100, Number(src.value || 0))); prgR.value = v; prgN.value = v; if (prgV) prgV.textContent = v + '%'; };
      prgR.addEventListener('input', () => syncFrom(prgR));
      prgN.addEventListener('input', () => syncFrom(prgN));
    }
    // Predefined technologies for selection
    const TECH_OPTIONS = [
      { id: 'html', label: 'HTML' }, { id: 'css', label: 'CSS' }, { id: 'javascript', label: 'JavaScript' },
      { id: 'typescript', label: 'TypeScript' }, { id: 'react', label: 'React' }, { id: 'vue', label: 'Vue.js' },
      { id: 'svelte', label: 'Svelte' }, { id: 'flutter', label: 'Flutter' }, { id: 'dart', label: 'Dart' },
      { id: 'node', label: 'Node.js' }, { id: 'express', label: 'Express' }, { id: 'nestjs', label: 'NestJS' },
      { id: 'python', label: 'Python' }, { id: 'django', label: 'Django' }, { id: 'fastapi', label: 'FastAPI' },
      { id: 'php', label: 'PHP' }, { id: 'laravel', label: 'Laravel' }, { id: 'go', label: 'Go' },
      { id: 'rust', label: 'Rust' }, { id: 'java', label: 'Java' }, { id: 'spring', label: 'Spring Boot' },
      { id: 'postgresql', label: 'PostgreSQL' }, { id: 'mysql', label: 'MySQL' }, { id: 'mongodb', label: 'MongoDB' },
      { id: 'redis', label: 'Redis' }, { id: 'firebase', label: 'Firebase' }, { id: 'supabase', label: 'Supabase' },
      { id: 'docker', label: 'Docker' }, { id: 'kubernetes', label: 'Kubernetes' }, { id: 'aws', label: 'AWS' },
      { id: 'gcp', label: 'Google Cloud' }, { id: 'azure', label: 'Azure' }, { id: 'git', label: 'Git' },
      { id: 'figma', label: 'Figma' }, { id: 'tailwind', label: 'Tailwind CSS' }, { id: 'nextjs', label: 'Next.js' },
      { id: 'nuxt', label: 'Nuxt.js' }, { id: 'vite', label: 'Vite' }, { id: 'graphql', label: 'GraphQL' },
      { id: 'rest', label: 'REST API' }, { id: 'websocket', label: 'WebSockets' }, { id: 'custom', label: 'أخرى (مخصصة)' },
    ];
    
    // Render tech stack checkboxes
    const techContainer = document.getElementById('p_tech_stack_container');
    const techInput = document.getElementById('p_stack');
    const selectedTechs = new Set((p.tech_stack || []).map(s => s.trim().toLowerCase()));
    if (techContainer) {
      techContainer.innerHTML = TECH_OPTIONS.map(t => `
        <label class="tech-chip ${selectedTechs.has(t.id) ? 'selected' : ''}" data-tech="${t.id}" title="${esc(t.label)}">
          <input type="checkbox" value="${t.id}" ${selectedTechs.has(t.id) ? 'checked' : ''}>
          ${techIconHTML(t.id, t.label)}
        </label>
      `).join('');
      // Update hidden input when checkboxes change
      techContainer.querySelectorAll('input[type=checkbox]').forEach(cb => {
        cb.addEventListener('change', () => {
          const selected = Array.from(techContainer.querySelectorAll('input[type=checkbox]:checked')).map(c => c.value);
          techInput.value = selected.join(',');
          if (modalAutoSaver) modalAutoSaver.onChange();
        });
      });
    }
    
    // Predefined milestone templates
    const msWrap = $('#p_milestones_rows');
    const normMs = (m) => typeof m === 'string' ? { title: { ar: m, en: '', fr: '' }, done: false, status: 'pending', due: '' } : { title: (m.title && typeof m.title === 'object' ? m.title : { ar: m.title || '', en: '', fr: '' }), done: !!m.done || m.status === 'done' || m.state === 'done', status: (m.done || m.status === 'done' || m.state === 'done') ? 'done' : (m.status === 'in_progress' || m.state === 'in_progress' ? 'in_progress' : 'pending'), due: (m.due || m.date || '').slice(0,10) };
    const msRowHTML = (m) => `<div class="milestone-row" data-en="${esc(m.title.en||'')}" data-fr="${esc(m.title.fr||'')}"><input class="input ms-title" dir="rtl" value="${esc(m.title.ar||'')}" placeholder="مثال: اعتماد التصميم" aria-label="اسم المرحلة"><select class="input ms-status" aria-label="حالة المرحلة"><option value="pending" ${m.status==='pending'?'selected':''}>لم تبدأ</option><option value="in_progress" ${m.status==='in_progress'?'selected':''}>قيد التنفيذ</option><option value="done" ${m.status==='done'?'selected':''}>مكتملة</option></select><input class="input ms-due" type="date" value="${esc(m.due||'')}" aria-label="تاريخ المرحلة"><button type="button" class="btn-icon ms-up" aria-label="نقل المرحلة لأعلى" title="نقل لأعلى">↑</button><button type="button" class="btn-icon ms-down" aria-label="نقل المرحلة لأسفل" title="نقل لأسفل">↓</button><button type="button" class="btn-icon danger ms-remove" aria-label="حذف المرحلة" title="حذف المرحلة">×</button></div>`;
    
    // Auto-calculate progress from milestones
    const updateProgressFromMilestones = () => {
      const rows = $$('#p_milestones_rows .milestone-row');
      if (rows.length === 0) return;
      const done = rows.filter(r => r.querySelector('.ms-status')?.value === 'done').length;
      const total = rows.length;
      const pct = Math.round((done / total) * 100);
      const prgR = $('#p_progress_range'), prgN = $('#p_progress'), prgV = $('#p_progress_val');
      if (prgR) prgR.value = pct;
      if (prgN) prgN.value = pct;
      if (prgV) prgV.textContent = pct + '%';
      if (modalAutoSaver) modalAutoSaver.onChange();
    };
    
    const renderMsRows = (list) => { 
      if (msWrap) msWrap.innerHTML = (list && list.length ? list : [{title:'',done:false,due:''}]).map(normMs).map(msRowHTML).join(''); 
      bindMsRemove(); 
      $$('#p_milestones_rows .ms-status').forEach(sel => {
        sel.addEventListener('change', updateProgressFromMilestones);
      });
    };
    
    const bindMsRemove = () => {
      if (!msWrap) return;
      msWrap.querySelectorAll('.ms-remove').forEach(b => b.addEventListener('click', () => { b.closest('.milestone-row').remove(); updateProgressFromMilestones(); }));
      msWrap.querySelectorAll('.ms-up').forEach(b => b.addEventListener('click', () => {
        const row = b.closest('.milestone-row'); const prev = row && row.previousElementSibling;
        if (row && prev) { msWrap.insertBefore(row, prev); if (modalAutoSaver) modalAutoSaver.onChange(); }
      }));
      msWrap.querySelectorAll('.ms-down').forEach(b => b.addEventListener('click', () => {
        const row = b.closest('.milestone-row'); const next = row && row.nextElementSibling;
        if (row && next) { msWrap.insertBefore(next, row); if (modalAutoSaver) modalAutoSaver.onChange(); }
      }));
    };
    
    // Template selector
    const templateSel = document.getElementById('p_milestone_template');
    if (templateSel) {
      templateSel.addEventListener('change', () => {
        const template = MILESTONE_TEMPLATES[templateSel.value];
        if (template) {
          const hasStages = $$('#p_milestones_rows .ms-title').some(inp => inp.value.trim());
          if (!hasStages || window.confirm('سيستبدل القالب المراحل الحالية. هل تريد المتابعة؟')) {
            renderMsRows(template);
            updateProgressFromMilestones();
          }
          templateSel.value = 'custom';
        }
      });
    };
    
    renderMsRows(p.milestones);
    const addMsBtn = $('#p_add_milestone');
    if (addMsBtn) addMsBtn.addEventListener('click', () => { if (msWrap) { msWrap.insertAdjacentHTML('beforeend', msRowHTML({title:'',done:false,due:''})); bindMsRemove(); const inp = msWrap.querySelector('.milestone-row:last-child .ms-title'); if (inp) inp.focus(); updateProgressFromMilestones(); } });
    // portal box actions
    const portalManage = $('#p_portal_manage');
    if (portalManage) portalManage.addEventListener('click', async () => {
      if (modalAutoSaver) await modalAutoSaver.flushNow();
      const curId = modalAutoSaver ? modalAutoSaver.id : (project && project.id);
      if (!curId) {
        const s = document.getElementById('p_status');
        if (s) { s.className = 'form-status show error'; s.textContent = tUI('Title is required (at least one language).'); }
        return;
      }
      const cur = state.projects.find(x => String(x.id) === String(curId)) || project;
      if (cur) openPortalModal(cur);
    });
    const invoiceCreateBtn = $('#p_invoice_create');
    if (invoiceCreateBtn) invoiceCreateBtn.addEventListener('click', async () => {
      if (modalAutoSaver) await modalAutoSaver.flushNow();
      const curId = (modalAutoSaver && modalAutoSaver.id) || (project && project.id);
      if (curId) openInvoiceModal(null, curId);
    });
    const paymentCreateBtn = $('#p_payment_create');
    if (paymentCreateBtn) paymentCreateBtn.addEventListener('click', async () => {
      if (modalAutoSaver) await modalAutoSaver.flushNow();
      const curId = (modalAutoSaver && modalAutoSaver.id) || (project && project.id);
      const unpaid = state.invoices.filter(inv => String(inv.project_id) === String(curId) && invRemaining(inv) > 0 && !['draft','cancelled','paid'].includes(inv.status));
      if (unpaid.length === 1) openPaymentModal(null, unpaid[0].id);
      else if (unpaid.length > 1) { closeModal(); switchView('finance'); switchFinTab('invoices'); }
      else showGlobalStatus('error', 'لا توجد فاتورة غير مدفوعة لهذا المشروع بعد. أنشئ فاتورة أولًا.');
    });
    const portalCopy = $('#p_portal_copy');
    if (portalCopy) portalCopy.addEventListener('click', async () => { const inp = $('#p_portal_url'); try { await navigator.clipboard.writeText(inp ? inp.value : myPortalLink); portalCopy.textContent = 'تم النسخ!'; setTimeout(()=>portalCopy.textContent='نسخ الرابط',1400); } catch(e){ showGlobalStatus('error','فشل النسخ.'); } });
    $('#p_cancel').addEventListener('click', closeModal);
    const collectProjectPayload = () => {
      const slug = val('p_slug').trim() || p.slug || p._stableSlug || (p._stableSlug = slugify(val('p_title_ar') || 'project'));
      // Handle fields that might be in publish section (could be hidden)
      const getVal = (id) => {
        const el = document.getElementById(id);
        return el ? el.value : '';
      };
      const featAr = getVal('p_features').split('\n').map(s => s.trim()).filter(Boolean);
      const featEn = getVal('p_tr_features_en').split('\n').map(s => s.trim()).filter(Boolean);
      const featFr = getVal('p_tr_features_fr').split('\n').map(s => s.trim()).filter(Boolean);
      const cpAr = getVal('p_challenge_points_ar').split('\n').map(s => s.trim()).filter(Boolean);
      const cpEn = getVal('p_tr_challenge_points_en').split('\n').map(s => s.trim()).filter(Boolean);
      const cpFr = getVal('p_tr_challenge_points_fr').split('\n').map(s => s.trim()).filter(Boolean);
      const checkedListDisplay = document.querySelector('input[name="p_list_display_mode"]:checked');
      const listDisplayMode = (checkedListDisplay && LIST_DISPLAY_OPTIONS.some(o => o.id === checkedListDisplay.value))
        ? checkedListDisplay.value : listDisplaySetting(p);
      const projectCategory = getVal('p_category');
      const mockupStyleVal = ['auto','phone-coverflow','single-phone','laptop-browser','dual-laptop'].includes(getVal('p_mockup_style')) ? getVal('p_mockup_style') : (p.mockup_style || 'auto');
      const noBlob = (a) => (Array.isArray(a) ? a.filter(u => typeof u === 'string' && !u.startsWith('blob:')) : []);
      const covers = noBlob(isCompleted ? coversUp.get() : (Array.isArray(p.cover_images) ? p.cover_images : []));
      const solImgs = noBlob(isCompleted ? solutionImagesUp.get() : (Array.isArray(p.solution_images) ? p.solution_images : []));
      const gal = noBlob(isCompleted ? galleryUp.get() : (Array.isArray(p.gallery) ? p.gallery : []));
      const builderData = builder ? builder.collect() : {};
      return {
        slug,
        category: projectCategory,
        // Project type follows the category, not the list display choice,
        // so e.g. a phone-only website stays a website everywhere else.
        type: (projectCategory === 'mobile' || projectCategory === 'app') ? 'mobile' : 'web',
        cover_display_mode: LIST_TO_LEGACY_COVER[listDisplayMode] || 'auto',
        mockup_style: mockupStyleVal,
        title: { ar: getVal('p_title_ar').trim(), en: getVal('p_tr_title_en').trim(), fr: getVal('p_tr_title_fr').trim() },
        short_description: { ar: getVal('p_short_ar').trim(), en: getVal('p_tr_short_en').trim(), fr: getVal('p_tr_short_fr').trim() },
        full_description: { ar: getVal('p_full_ar').trim(), en: getVal('p_tr_full_en').trim(), fr: getVal('p_tr_full_fr').trim() },
        problem: { ar: getVal('p_problem_ar').trim(), en: getVal('p_tr_problem_en').trim(), fr: getVal('p_tr_problem_fr').trim() },
        solution: { ar: getVal('p_solution_ar').trim(), en: getVal('p_tr_solution_en').trim(), fr: getVal('p_tr_solution_fr').trim() },
        role: { ar: getVal('p_role_ar').trim(), en: getVal('p_tr_role_en').trim(), fr: getVal('p_tr_role_fr').trim() },
        result: { ar: getVal('p_result_ar').trim(), en: getVal('p_tr_result_en').trim(), fr: getVal('p_tr_result_fr').trim() },
        features: { ar: featAr, en: featEn, fr: featFr },
        challenge_points: { ar: cpAr, en: cpEn, fr: cpFr },
        future_plans: {
          ar: getVal('p_future_plans_ar').trim(),
          en: getVal('p_tr_future_plans_en').trim(),
          fr: getVal('p_tr_future_plans_fr').trim()
        },
        case_year: getVal('p_case_year') ? Number(getVal('p_case_year')) : null,
        case_platform: ['web','mobile','desktop','saas'].includes(getVal('p_case_platform')) ? getVal('p_case_platform') : null,
        case_status: ['live','in_development','prototype'].includes(getVal('p_case_status')) ? getVal('p_case_status') : null,
        tech_stack: getVal('p_stack').split(',').map(s => s.trim()).filter(Boolean),
        logo: String(logoUp.get() || '').startsWith('blob:') ? (p.logo || '') : logoUp.get(),
        cover_images: covers,
        project_type: getVal('p_project_type') || 'full',
        image_url: (builderData.mockup_settings && (builderData.mockup_settings.detail_hero_image || builderData.mockup_settings.mockup_image)) || (covers.length ? covers[0] : (p.image_url || '')),
        solution_images: solImgs,
        gallery: gal,
        ...builderData,
        // After the Builder spread on purpose: Builder rebuilds
        // mockup_settings from its own state, so merge the list display
        // choice back in here to keep it from being overwritten.
        mockup_settings: {
          ...((builderData.mockup_settings && typeof builderData.mockup_settings === 'object') ? builderData.mockup_settings : (p.mockup_settings || {})),
          list_display_mode: listDisplayMode
        },
        live_url: getVal('p_live').trim(),
        github_url: getVal('p_github').trim(),
        download_url: getVal('p_download').trim(),
        video_url: getVal('p_video').trim(),
        figma_url: getVal('p_figma').trim(),
        behance_url: getVal('p_behance').trim(),
        sort_order: Number(getVal('p_sort') || 0),
        featured: checked('p_featured'),
        published: p.is_completed === true ? checked('p_published') : false,
        is_completed: p.is_completed === true,
        client_name: getVal('p_client_name').trim(),
        client_email: getVal('p_client_email').trim(),
        client_phone: getVal('p_client_phone').trim(),
        company: getVal('p_company').trim(),
        currency: getVal('p_currency') || 'DZD',
        status: getVal('p_status_sel') || 'inquiry',
        progress_percent: Math.max(0, Math.min(100, Number(getVal('p_progress') || 0))),
        preview_url: getVal('p_preview_url').trim(),
        start_date: getVal('p_start_date') || null,
        deadline: getVal('p_deadline') || null,
        internal_notes: getVal('p_internal_notes').trim(),
        timeline: $$('#p_timeline_rows .tl-row').map((row, i) => ({
          title: (curTimeline[i] && curTimeline[i].title) || TIMELINE_STAGES[i] || '',
          status: row.querySelector('.tl-status') ? row.querySelector('.tl-status').value : 'pending',
          date: row.querySelector('.tl-date') && row.querySelector('.tl-date').value ? row.querySelector('.tl-date').value : null
        })),
        client_media_unlock_at: Math.max(0, Math.min(100, Number(getVal('p_media_unlock') || 40))),
        client_preview_unlock_at: Math.max(0, Math.min(100, Number(getVal('p_preview_unlock') || 60))),
        preview_version: getVal('p_preview_version').trim(),
        delivery_url: getVal('p_delivery_url').trim(),
        delivery_notes: getVal('p_delivery_notes').trim(),
        ...(getVal('p_warranty_start') || p.warranty_start_at ? { warranty_start_date: getVal('p_warranty_start') || null } : {}),
        ...(getVal('p_warranty_end') || p.warranty_end_at ? { warranty_end_date: getVal('p_warranty_end') || null } : {}),
        ...(getVal('p_payment_link').trim() || p.payment_link ? { payment_link: getVal('p_payment_link').trim() } : {}),
        ...(checked('p_support_enabled') !== (p.support_enabled !== false) ? { support_enabled: checked('p_support_enabled') } : {}),
        milestones: $$('#p_milestones_rows .milestone-row').map(row => ({
          title: {
            ar: row.querySelector('.ms-title') ? row.querySelector('.ms-title').value.trim() : '',
            en: row.dataset.en || '',
            fr: row.dataset.fr || '',
          },
          status: row.querySelector('.ms-status') ? row.querySelector('.ms-status').value : 'pending',
          state: row.querySelector('.ms-status') ? row.querySelector('.ms-status').value : 'pending',
          done: row.querySelector('.ms-status') ? row.querySelector('.ms-status').value === 'done' : false,
          due: row.querySelector('.ms-due') && row.querySelector('.ms-due').value ? row.querySelector('.ms-due').value : null,
        })).filter(m => m.title.ar),
      };
    };
    // translation context: tracks what has already been translated
    const msPrev = Array.isArray(p.milestones) ? p.milestones : [];
    const lastInit = {};
    for (const f of TR_TEXT_FIELDS) {
      const obj = p[f[0]];
      const has = obj && typeof obj === 'object' && ((String(obj.en || '').trim()) || (String(obj.fr || '').trim()));
      lastInit[f[0]] = has ? String(pick(obj, 'ar') || '').trim() : undefined;
    }
    for (const lf of TR_LINE_FIELDS) {
      const curObj = lf[0] === 'features' ? featObj : cpObj;
      const arText = (curObj.ar || []).join('\n');
      lastInit[lf[0]] = ((curObj.en || []).length || (curObj.fr || []).length) ? arText : undefined;
    }
    lastInit.milestones = msPrev.some(m => m && m.title && typeof m.title === 'object' && ((String(m.title.en || '').trim()) || (String(m.title.fr || '').trim())))
      ? msPrev.map(m => (m.title && typeof m.title === 'object') ? (m.title.ar || '') : (m.title || '')).join('\n')
      : undefined;
    projectTrCtx = {
      id: () => (modalAutoSaver ? modalAutoSaver.id : null),
      last: lastInit,
      collect: () => ({
        title: val('p_title_ar'), short_description: val('p_short_ar'), full_description: val('p_full_ar'),
        problem: val('p_problem_ar'), solution: val('p_solution_ar'), role: val('p_role_ar'), result: val('p_result_ar'),
        future_plans: val('p_future_plans_ar'),
        features: val('p_features').split('\n').map(s => s.trim()).filter(Boolean),
        challenge_points: val('p_challenge_points_ar').split('\n').map(s => s.trim()).filter(Boolean),
        milestones: $$('#p_milestones_rows .milestone-row').map(r => r.querySelector('.ms-title') ? r.querySelector('.ms-title').value.trim() : '').filter(s => s),
      }),
      fillPanel: (tr, lineTr) => {
        for (const f of TR_TEXT_FIELDS) {
          if (!tr[f[0]]) continue;
          const enEl = document.getElementById(f[2]), frEl = document.getElementById(f[3]);
          if (enEl && document.activeElement !== enEl) enEl.value = tr[f[0]].en || '';
          if (frEl && document.activeElement !== frEl) frEl.value = tr[f[0]].fr || '';
        }
        if (lineTr) {
          for (const lf of TR_LINE_FIELDS) {
            const translated = lineTr[lf[0]];
            if (!translated) continue;
            const en = document.getElementById(lf[2]), fr = document.getElementById(lf[3]);
            if (en && document.activeElement !== en) en.value = (translated.en || []).filter(Boolean).join('\n');
            if (fr && document.activeElement !== fr) fr.value = (translated.fr || []).filter(Boolean).join('\n');
          }
        }
      },
    };
    modalAutoSaver = createModalAutoSave({
      table: 'projects',
      item: isEdit ? project : null,
      collect: collectProjectPayload,
      validate: (payload) => {
        // For new projects, only essential fields are required
        // For editing/publishing, more fields may be required
        if (!payload.title.ar) return tUI('Arabic title is required.');
        if (!isEdit && !payload.project_type) return tUI('Project type is required.');
        if (!isEdit && !payload.category) return tUI('Category is required.');
        return null;
      },
      minimum: () => !!val('p_title_ar').trim(),
      createHint: tUI('Type an Arabic project title to create and save it automatically.'),
      reload: loadProjects,
      statusId: 'p_status',
      onCreated: (id) => { const b = document.getElementById('p_save'); if (b) b.textContent = tUI('Save now'); if (id) mountTrackingManager(id); queueProjectTranslation(900); },
      afterSave: () => queueProjectTranslation(900),
    });
    modalAutoSaver.bind();
    if (isEdit) mountTrackingManager(modalAutoSaver.id || project.id);
    modalBody.addEventListener('input', (e) => {
      if (!projectTrCtx) return;
      const tgt = e.target;
      if (!tgt || !tgt.id) return;
      if (/^p_(title|short|full|problem|solution|role|result|future_plans)_ar$/.test(tgt.id) || tgt.id === 'p_features' || tgt.id === 'p_challenge_points_ar' || (tgt.classList && tgt.classList.contains('ms-title'))) {
        queueProjectTranslation();
      }
    });
    const reTrBtn = document.getElementById('tr_retranslate');
    if (reTrBtn) reTrBtn.addEventListener('click', () => runProjectTranslation(true));
    // lifecycle actions inside the modal
    const finBtn = document.getElementById('p_finish');
    if (finBtn) finBtn.addEventListener('click', async () => {
      const id = (modalAutoSaver && modalAutoSaver.id) || (project && project.id);
      if (!id) return;
      await setProjectCompleted(id, true);
      if (modal.classList.contains('show')) closeModal();
    });
    const pubBtn = document.getElementById('p_publish');
    if (pubBtn) pubBtn.addEventListener('click', async () => {
      const id = (modalAutoSaver && modalAutoSaver.id) || (project && project.id);
      if (!id) return;
      const cur = projectById(id);
      await setProjectPublished(id, !(cur && cur.published !== false));
      if (modal.classList.contains('show')) closeModal();
    });
    const reBtn = document.getElementById('p_reopen');
    if (reBtn) reBtn.addEventListener('click', async () => {
      const id = (modalAutoSaver && modalAutoSaver.id) || (project && project.id);
      if (!id) return;
      await setProjectCompleted(id, false);
      if (modal.classList.contains('show')) closeModal();
    });
    if (msWrap) msWrap.addEventListener('click', (e) => {
      if (e.target && e.target.classList.contains('ms-remove') && modalAutoSaver) setTimeout(() => modalAutoSaver && modalAutoSaver.onChange(), 0);
    });
    if (addMsBtn) addMsBtn.addEventListener('click', () => { if (modalAutoSaver) setTimeout(() => modalAutoSaver && modalAutoSaver.onChange(), 0); });
    $('#p_save').addEventListener('click', async () => {
      if (!modalAutoSaver) return;
      modalAutoSaver.onChange();
      await modalAutoSaver.flushNow();
    });
    // fill any missing EN/FR translations shortly after opening
    if (isEdit) queueProjectTranslation(1200);
  }

  async function deleteProject(id) {
    if (blockIfPreview('projects')) return;
    const p = state.projects.find(x => String(x.id) === String(id));
    if (!(await confirmDialog(`حذف المشروع «${pick(p?.title,'ar') || pick(p?.title,'en') || p?.slug || id}»؟ لا يمكن التراجع عن هذا الإجراء.`, 'حذف المشروع'))) return;
    try { await DB.remove('projects', id); showGlobalStatus('success','تم حذف المشروع.'); await loadProjects(); renderDashboard(); }
    catch (err) { console.error(err); showGlobalStatus('error','فشل الحذف. ' + (err.message||err)); }
  }
  function slugify(s) {
    return String(s || '').toLowerCase().trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || ('project-' + Date.now());
  }

  // ---------- Device-only image uploads (no URL fields) ----------
  const IMG_TYPES = /^image\/(jpeg|png|webp|gif|svg\+xml|avif)$/i;
  async function uploadDeviceImage(file, folder) {
    if (!IMG_TYPES.test(file.type || '')) throw new Error(tUI('Files must be images (JPG/PNG/WebP/GIF/SVG).'));
    if (file.size > 8 * 1024 * 1024) throw new Error(tUI('Image is too large (max 8MB).'));
    if (!canWrite()) throw new Error('لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.');
    const prepared = (DB.compressImage && !/^(image\/gif|image\/svg\+xml)$/.test(file.type)) ? await DB.compressImage(file) : file;
    return await DB.uploadImage(prepared, folder || 'uploads');
  }
  const DOC_TYPES = /^image\/|^application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document|zip|octet-stream)$|^text\/plain$/i;
  async function uploadDeviceFile(file, folder) {
    if (!DOC_TYPES.test(file.type || '') && !/\.(pdf|doc|docx|txt|zip|png|jpe?g|webp|gif)$/i.test(file.name || '')) {
      throw new Error('الملفات المسموحة: صور أو مستندات أو ملفات مضغوطة فقط.');
    }
    if (file.size > 12 * 1024 * 1024) throw new Error('حجم الملف كبير جدًا (الحد الأقصى 12 ميغابايت).');
    if (!canWrite()) throw new Error('لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.');
    const prepared = (IMG_TYPES.test(file.type || '') && DB.compressImage && !/^(image\/gif|image\/svg\+xml)$/.test(file.type))
      ? await DB.compressImage(file) : file;
    return await DB.uploadImage(prepared, folder || 'projects');
  }
  function mountTrackingManager(projectId) {
    const filesRoot = document.getElementById('p_tracking_files_mount');
    const updRoot = document.getElementById('p_tracking_updates_mount');
    if (!projectId || (!filesRoot && !updRoot)) return;
    const pid = String(projectId);
    [filesRoot, updRoot].forEach(root => {
      if (!root || root.dataset.simplePortalBound) return;
      root.dataset.simplePortalBound = '1';
      root.addEventListener('input', e => e.stopPropagation());
      root.addEventListener('change', e => e.stopPropagation());
    });
    let editingUpdateId = '';
    const refresh = async () => {
      try {
        const [u, f] = await Promise.all([
          DB.getAll('project_updates', { publishedOnly: false, orderBy: 'update_date', asc: false }).catch(e => { state.loadErrors.project_updates = e.message || String(e); return []; }),
          DB.getAll('project_files', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(e => { state.loadErrors.project_files = e.message || String(e); return []; }),
        ]);
        state.trackingUpdates = Array.isArray(u) ? u : [];
        state.trackingFiles = Array.isArray(f) ? f : [];
      } catch {}
      renderFiles();
      renderUpdates();
    };
    const renderFiles = () => {
      if (!filesRoot) return;
      const list = state.trackingFiles.filter(x => String(x.project_id) === pid);
      filesRoot.innerHTML = `
        <div class="track-manager-list">${list.length ? list.map(f => `
          <div class="track-manager-item">
            <span class="track-item-main"><strong>${esc(f.label || 'ملف')}</strong> · ${esc(FILE_CATEGORIES[f.category] || 'ملف')} · فتح عند ${esc(f.unlock_at_progress || 0)}%${f.delivery_only ? ' · عند التسليم فقط' : ''}${f.version ? ' · الإصدار ' + esc(f.version) : ''}${f.uploaded_by ? ' · رفعه: ' + esc(f.uploaded_by === 'admin' ? 'الإدارة' : f.uploaded_by === 'client' ? 'العميل' : f.uploaded_by) : ''}${f.mime_type ? ' · ' + esc(f.mime_type) : ''}${(f.file_size || f.size_bytes) ? ' · ' + esc(Math.max(1, Math.round(Number(f.file_size || f.size_bytes) / 1024))) + ' كيلوبايت' : ''}</span>
            <span class="track-item-actions">${f.file_url ? `<a class="btn btn-outline btn-sm" href="${esc(f.file_url)}" target="_blank" rel="noopener">فتح</a>` : ''}<button type="button" class="btn-icon danger" data-del-file="${esc(f.id)}" aria-label="حذف الملف" title="حذف الملف">×</button></span>
          </div>`).join('') : '<p class="muted">لا توجد ملفات بعد.</p>'}</div>
        <div class="track-manager-form form-grid">
          <div class="field"><label>اسم الملف</label><input class="input" id="tf_label" placeholder="وثيقة المتطلبات"></div>
          <div class="field"><label>التصنيف</label><select class="input" id="tf_cat">${Object.entries(FILE_CATEGORIES).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select></div>
          <div class="field"><label>يُفتح عند نسبة</label><input class="input" id="tf_unlock" type="number" min="0" max="100" value="0"></div>
          <div class="field"><label>إصدار الملف (اختياري)</label><input class="input" id="tf_version" placeholder="مثال: 1.0" dir="ltr"></div>
          <div class="field" style="display:flex;align-items:flex-end;"><label style="display:flex;gap:6px;align-items:center;margin:0 0 10px;"><input type="checkbox" id="tf_delivery"> عند التسليم فقط</label></div>
          <div class="field full"><label>اختر ملفًا من جهازك (صور أو مستندات)</label><label class="btn btn-outline btn-sm" for="tf_file">اختيار ملف من الجهاز</label><input class="file-input" type="file" id="tf_file"></div>
          <div class="field full"><button type="button" class="btn btn-primary btn-sm" id="tf_add">إضافة الملف</button></div>
        </div>`;
      filesRoot.querySelectorAll('[data-del-file]').forEach(b => b.addEventListener('click', async () => {
        if (blockIfPreview('projects')) return;
        if (!(await confirmDialog('حذف هذا الملف من بوابة العميل؟', 'تأكيد الحذف'))) return;
        try { await DB.remove('project_files', b.dataset.delFile); await refresh(); showGlobalStatus('success', 'تم حذف الملف.'); }
        catch (err) { showGlobalStatus('error', err.message || err); }
      }));
      const add = filesRoot.querySelector('#tf_add');
      if (add) add.addEventListener('click', async () => {
        if (blockIfPreview('projects')) return;
        const fileEl = filesRoot.querySelector('#tf_file');
        const file = fileEl && fileEl.files && fileEl.files[0];
        if (!file) { showGlobalStatus('error', 'اختر ملفاً من جهازك أولاً.'); return; }
        add.disabled = true;
        try {
          const url = await uploadDeviceFile(file, 'projects');
          const storagePath = (() => {
            try {
              const marker = '/portfolio/';
              const idx = String(url).indexOf(marker);
              return idx >= 0 ? decodeURIComponent(String(url).slice(idx + marker.length).split('?')[0]) : '';
            } catch { return ''; }
          })();
          const fileRow = await DB.upsert('project_files', {
            project_id: pid,
            label: filesRoot.querySelector('#tf_label').value.trim() || file.name,
            category: filesRoot.querySelector('#tf_cat').value,
            file_url: url,
            unlock_at_progress: Number(filesRoot.querySelector('#tf_unlock').value || 0),
            delivery_only: !!filesRoot.querySelector('#tf_delivery').checked,
            version: (filesRoot.querySelector('#tf_version') || {}).value ? filesRoot.querySelector('#tf_version').value.trim() : '',
            uploaded_by: 'admin',
            storage_path: storagePath,
            mime_type: file.type || '',
            file_size: file.size || 0
          });
          await cwNotifyClient(pid, 'ملف جديد في مساحتك',
            'أضفنا ملفًا جديدًا: ' + (filesRoot.querySelector('#tf_label').value.trim() || file.name), 'project_files', fileRow && fileRow.id);
          await cwAudit(pid, 'create', 'project_files', fileRow && fileRow.id,
            { title: filesRoot.querySelector('#tf_label').value.trim() || file.name });
          await refresh();
          showGlobalStatus('success', 'تمت إضافة الملف.');
        } catch (err) { showGlobalStatus('error', err.message || err); }
        finally { add.disabled = false; }
      });
    };
    const renderUpdates = () => {
      if (!updRoot) return;
      const list = state.trackingUpdates.filter(x => String(x.project_id) === pid);
      updRoot.innerHTML = `
        <div class="track-manager-list">${list.length ? list.map(u => `
          <div class="track-manager-item">
            <span class="track-item-main"><strong>${esc(u.title || 'تحديث')}</strong> · ${esc((u.update_date || '').slice(0,10))}${u.body ? ` — ${esc(String(u.body).slice(0,120))}` : ''}${u.image_url ? ` <img class="track-thumb" src="${esc(u.image_url)}" alt="">` : ''}</span>
            <span class="track-item-actions"><button type="button" class="btn btn-outline btn-sm" data-edit-upd="${esc(u.id)}">تعديل</button><button type="button" class="btn-icon danger" data-del-upd="${esc(u.id)}" aria-label="حذف التحديث" title="حذف التحديث">×</button></span>
          </div>`).join('') : '<p class="muted">لا توجد تحديثات بعد.</p>'}</div>
        <div class="track-manager-form form-grid">
          <div class="field"><label>عنوان التحديث</label><input class="input" id="tu_title" placeholder="مثال: إنجاز تصميم الواجهات"></div>
          <div class="field"><label>التاريخ</label><input class="input" id="tu_date" type="date" value="${esc(new Date().toISOString().slice(0,10))}"></div>
          <input type="hidden" id="tu_unlock" value="0">
          <div class="field full"><label>تفاصيل التحديث</label><textarea class="textarea" id="tu_body" rows="3" placeholder="ماذا تم إنجازه؟ وما الخطوة التالية؟"></textarea><p class="muted" style="font-size:12px;margin:4px 0 0">يرى العميل أحدث تحديث فقط، ويظهر فور النشر.</p></div>
          <div class="field full"><label>صورة اختيارية من الجهاز</label><label class="btn btn-outline btn-sm" for="tu_image">اختيار صورة من الجهاز</label><input class="file-input" type="file" id="tu_image" accept="image/*"></div>
          <div class="field full"><button type="button" class="btn btn-primary btn-sm" id="tu_add">نشر التحديث</button></div>
        </div>`;
      updRoot.querySelectorAll('[data-edit-upd]').forEach(b => b.addEventListener('click', () => {
        const u = list.find(x => String(x.id) === String(b.dataset.editUpd));
        if (!u) return;
        editingUpdateId = String(u.id);
        updRoot.querySelector('#tu_title').value = u.title || '';
        updRoot.querySelector('#tu_body').value = u.body || '';
        updRoot.querySelector('#tu_date').value = String(u.update_date || '').slice(0,10);
        const addBtn = updRoot.querySelector('#tu_add');
        if (addBtn) addBtn.textContent = 'حفظ تعديل التحديث';
        updRoot.querySelector('#tu_title').focus();
      }));
      updRoot.querySelectorAll('[data-del-upd]').forEach(b => b.addEventListener('click', async () => {
        if (blockIfPreview('projects')) return;
        if (!(await confirmDialog('حذف هذا التحديث من سجل النشاط؟', 'تأكيد الحذف'))) return;
        try { await DB.remove('project_updates', b.dataset.delUpd); await refresh(); showGlobalStatus('success', 'تم حذف التحديث.'); }
        catch (err) { showGlobalStatus('error', err.message || err); }
      }));
      const add = updRoot.querySelector('#tu_add');
      if (add) add.addEventListener('click', async () => {
        if (blockIfPreview('projects')) return;
        const title = updRoot.querySelector('#tu_title').value.trim();
        const body = updRoot.querySelector('#tu_body').value.trim();
        if (!title && !body) { showGlobalStatus('error', 'اكتب عنوان التحديث أو تفاصيله قبل النشر.'); return; }
        add.disabled = true;
        try {
          const fileEl = updRoot.querySelector('#tu_image');
          const file = fileEl && fileEl.files && fileEl.files[0];
          const existing = editingUpdateId ? list.find(x => String(x.id) === editingUpdateId) : null;
          const imageUrl = file ? await uploadDeviceImage(file, 'projects') : (existing ? (existing.image_url || '') : '');
          const payload = {
            project_id: pid,
            title: title || 'تحديث المشروع',
            body,
            update_date: updRoot.querySelector('#tu_date').value || new Date().toISOString().slice(0,10),
            image_url: imageUrl,
            unlock_at_progress: 0
          };
          const updRow = editingUpdateId
            ? await DB.update('project_updates', editingUpdateId, payload)
            : await DB.upsert('project_updates', payload);
          if (!editingUpdateId) {
            await cwNotifyClient(pid, 'تحديث جديد على مشروعك', title || 'تحديث المشروع', 'project_updates', updRow && updRow.id);
          }
          await cwAudit(pid, editingUpdateId ? 'update' : 'create', 'project_updates', updRow && updRow.id,
            { title: title || 'تحديث المشروع' });
          editingUpdateId = '';
          await refresh();
          showGlobalStatus('success', 'تم نشر التحديث وسيظهر للعميل فورًا.');
        } catch (err) { showGlobalStatus('error', err.message || err); }
        finally { add.disabled = false; }
      });
    };
    renderFiles();
    renderUpdates();
    refresh();
  }
  function mountImageUploader(opts) {
    const root = typeof opts.mount === 'string' ? document.getElementById(opts.mount) : opts.mount;
    if (!root) return { get: () => '', set: () => {}, clear: () => {} };
    let url = opts.initial || '';
    const inputId = opts.inputId || ('up_' + Math.random().toString(36).slice(2, 8));
    const render = () => {
      root.innerHTML = `
        <div class="img-up${url ? ' has-img' : ''}">
          <input type="file" id="${inputId}" accept="image/*" class="file-input">
          <div class="img-up-frame">${url ? `<img src="${esc(previewSrc(url))}" alt="">` : `<span class="img-up-empty">${esc(opts.emptyLabel || tUI('No image yet'))}</span>`}</div>
          <div class="img-up-actions">
            <label class="btn btn-outline btn-sm" for="${inputId}">📁 ${esc(opts.buttonLabel || tUI('Choose image'))}</label>
            ${url ? `<button type="button" class="btn btn-outline btn-sm" data-up-remove>${esc(tUI('Remove'))}</button>` : ''}
          </div>
        </div>`;
      root.querySelector('#' + inputId).addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!file) return;
        // Show the selected image instantly so the old one never flashes.
        const preview = URL.createObjectURL(file);
        const previous = url;
        url = preview;
        render();
        try {
          showGlobalStatus('', tUI('Uploading...'));
          const out = await uploadDeviceImage(file, opts.folder);
          url = out;
          render();
          releaseBlobSoon(preview, root.querySelector('.img-up-frame img'));
          showGlobalStatus('success', tUI('Image uploaded.'));
          if (opts.onChange) opts.onChange(url);
        } catch (err) {
          url = previous;
          render();
          releaseBlobSoon(preview, root.querySelector('.img-up-frame img'));
          console.error(err);
          showGlobalStatus('error', 'فشل الرفع. ' + (err.message || err));
        }
      });
      const rm = root.querySelector('[data-up-remove]');
      if (rm) rm.addEventListener('click', () => { url = ''; render(); if (opts.onChange) opts.onChange(url); });
    };
    render();
    return {
      get: () => url,
      set: (v) => { url = v || ''; render(); },
      clear: () => { url = ''; render(); if (opts.onChange) opts.onChange(url); },
    };
  }
  function mountGalleryUploader(opts) {
    const root = typeof opts.mount === 'string' ? document.getElementById(opts.mount) : opts.mount;
    if (!root) return { get: () => [], set: () => {} };
    let urls = Array.isArray(opts.initial) ? opts.initial.filter(Boolean).slice() : [];
    const inputId = opts.inputId || ('gal_' + Math.random().toString(36).slice(2, 8));
    const render = () => {
      root.innerHTML = `
        <div class="img-up gallery">
          <input type="file" id="${inputId}" accept="image/*" multiple class="file-input">
          <div class="img-up-grid">
            ${urls.map((u, i) => `<div class="img-up-cell"><img src="${esc(previewSrc(u))}" alt="" loading="lazy"><button type="button" class="img-up-x" data-gi-remove="${i}" aria-label="${esc(tUI('Remove'))}">×</button></div>`).join('')}
            <label class="img-up-add" for="${inputId}" title="${esc(tUI('Choose images'))}">＋</label>
          </div>
        </div>`;
      root.querySelector('#' + inputId).addEventListener('change', async (e) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';
        if (!files.length) return;
        const limit = opts.max || 20;
        const room = Math.max(0, limit - urls.length);
        const picked = files.slice(0, room);
        if (!picked.length) {
          showGlobalStatus('error', `الحد الأقصى ${limit} صورة.`);
          return;
        }
        // Instant local previews: no old image flashes while uploading.
        const previews = picked.map(f => URL.createObjectURL(f));
        const start = urls.length;
        urls.push(...previews);
        render();
        let uploaded = 0;
        try {
          for (let i = 0; i < picked.length; i++) {
            showGlobalStatus('', tUI('Uploading...') + ` (${i + 1}/${picked.length})`);
            const out = await uploadDeviceImage(picked[i], opts.folder || 'projects');
            urls[start + i] = out;
            uploaded++;
            render();
          }
          showGlobalStatus('success', tUI('Image uploaded.'));
        } catch (err) {
          console.error(err);
          for (let i = 0; i < picked.length; i++) {
            if (urls[start + i] && urls[start + i].startsWith('blob:')) urls.splice(start + i, 1);
          }
          showGlobalStatus('error', 'فشل الرفع. ' + (err.message || err));
        } finally {
          previews.forEach(p => releaseBlobSoon(p, null));
          render();
        }
        if (uploaded && opts.onChange) opts.onChange(urls.slice());
      });
      root.querySelectorAll('[data-gi-remove]').forEach(b => b.addEventListener('click', () => {
        urls.splice(Number(b.dataset.giRemove), 1);
        render();
        if (opts.onChange) opts.onChange(urls.slice());
      }));
    };
    render();
    return { get: () => urls.slice(), set: (list) => { urls = Array.isArray(list) ? list.filter(Boolean).slice() : []; render(); } };
  }

  // ---------- Project lifecycle: in-progress vs completed ----------
  function isProjectCompleted(p) { return !!(p && p.is_completed === true); }
  async function setProjectCompleted(id, value) {
    if (blockIfPreview('projects')) return;
    const p = projectById(id);
    if (!p) return;
    if (value) {
      if (!(await confirmDialog(tUI('Finish this project? It moves to Completed with progress 100% and stays hidden until you publish it.'), tUI('Finish project')))) return;
    } else {
      if (!(await confirmDialog(tUI('Return this project to in-progress? It will be hidden from the public site.'), tUI('Return to in progress')))) return;
    }
    try {
      const patch = value
        ? { is_completed: true, status: 'completed', progress_percent: 100, published: false }
        : { is_completed: false, published: false, status: 'in_progress' };
      await enqueueAutoSave(() => DB.update('projects', id, patch));
      Object.assign(p, patch);
      showGlobalStatus('success', tUI(value ? 'Project completed and moved to Completed.' : 'Project returned to in-progress.'));
      await loadProjects();
      renderDashboard();
    } catch (e) {
      console.error(e);
      showGlobalStatus('error', 'فشل الإجراء. ' + (e.message || e));
    }
  }
  async function setProjectPublished(id, value) {
    if (blockIfPreview('projects')) return;
    const p = projectById(id);
    if (!p) return;
    if (value && !isProjectCompleted(p) && !state.missingIsCompleted) {
      showGlobalStatus('error', tUI('Only completed projects can be published.'));
      return;
    }
    if (!(await confirmDialog(tUI(value ? 'Publish this project to the public site?' : 'Unpublish this project? Visitors will not see it anymore.'), tUI(value ? 'Publish to site' : 'Unpublish')))) return;
    try {
      await enqueueAutoSave(() => DB.update('projects', id, { published: value }));
      p.published = value;
      showGlobalStatus('success', tUI(value ? 'Project published.' : 'Project unpublished.'));
      renderProjects();
      renderDashboard();
    } catch (e) {
      console.error(e);
      showGlobalStatus('error', 'فشل الإجراء. ' + (e.message || e));
    }
  }
  async function projectBulkAction(action) {
    if (blockIfPreview('projects')) return;
    const ids = Array.from(state.selected.projects);
    if (!ids.length) return;
    try {
      if (action === 'delete') {
        if (!(await confirmDialog(`حذف ${ids.length} عنصر محدد؟ لا يمكن التراجع عن هذا الإجراء.`, 'حذف'))) return;
        await DB.bulkDelete('projects', ids);
      } else if (action === 'finish') {
        if (!(await confirmDialog(tUI('Finish the selected project(s)? They will move to Completed and stay hidden until you publish them.'), tUI('Finish selected')))) return;
        await DB.bulkUpdate('projects', ids, { is_completed: true, status: 'completed', progress_percent: 100, published: false });
      } else if (action === 'publish') {
        const targets = state.projects.filter(p => ids.includes(String(p.id)) && (isProjectCompleted(p) || state.missingIsCompleted)).map(p => String(p.id));
        if (!targets.length) { showGlobalStatus('error', tUI('Only completed projects can be published.')); return; }
        await DB.bulkUpdate('projects', targets, { published: true });
      } else if (action === 'unpublish') {
        await DB.bulkUpdate('projects', ids, { published: false });
      }
      state.selected.projects.clear();
      showGlobalStatus('success', action === 'delete' ? 'تم حذف المشاريع المحددة.' : tUI('Selected projects updated.'));
      await loadProjects();
      renderDashboard();
    } catch (e) {
      console.error(e);
      showGlobalStatus('error', 'فشل الإجراء الجماعي. ' + (e.message || e));
    }
  }

  // ---------- Auto-translation (Arabic -> EN / FR) ----------
  const TR_TEXT_FIELDS = [
    ['title', 'p_title_ar', 'p_tr_title_en', 'p_tr_title_fr'],
    ['short_description', 'p_short_ar', 'p_tr_short_en', 'p_tr_short_fr'],
    ['full_description', 'p_full_ar', 'p_tr_full_en', 'p_tr_full_fr'],
    ['problem', 'p_problem_ar', 'p_tr_problem_en', 'p_tr_problem_fr'],
    ['solution', 'p_solution_ar', 'p_tr_solution_en', 'p_tr_solution_fr'],
    ['role', 'p_role_ar', 'p_tr_role_en', 'p_tr_role_fr'],
    ['result', 'p_result_ar', 'p_tr_result_en', 'p_tr_result_fr'],
    ['future_plans', 'p_future_plans_ar', 'p_tr_future_plans_en', 'p_tr_future_plans_fr'],
  ];
  const TR_LINE_FIELDS = [
    ['features', 'p_features', 'p_tr_features_en', 'p_tr_features_fr'],
    ['challenge_points', 'p_challenge_points_ar', 'p_tr_challenge_points_en', 'p_tr_challenge_points_fr'],
  ];
  let projectTrCtx = null;
  let projectTrTimer = null;
  function queueProjectTranslation(delay = 1400) {
    clearTimeout(projectTrTimer);
    projectTrTimer = setTimeout(() => { runProjectTranslation(false).catch(() => {}); }, delay);
  }
  function trStatus(kind, msg) {
    const el = document.getElementById('tr_status');
    if (!el) return;
    el.className = 'form-status show' + (kind ? ' ' + kind : '');
    el.textContent = localizeMessage(msg || '');
  }
  async function runProjectTranslation(force) {
    const T = window.R1Translate;
    const ctx = projectTrCtx;
    if (!T || !ctx || !state.user || !canWrite()) return;
    const id = ctx.id();
    if (!id) return;
    const sources = ctx.collect();
    const todo = [];
    for (const f of TR_TEXT_FIELDS) {
      const src = String(sources[f[0]] || '').trim();
      if (!src) continue;
      if (!force && ctx.last[f[0]] === src) continue;
      todo.push({ key: f[0], src });
    }
    const lineTodo = [];
    for (const lf of TR_LINE_FIELDS) {
      const lines = sources[lf[0]] || [];
      const joined = lines.join('\n');
      if (lines.length > 0 && (force || ctx.last[lf[0]] !== joined)) {
        lineTodo.push({ key: lf[0], lines, joined });
      }
    }
    const msLines = sources.milestones;
    const msKey = msLines.join('\n');
    const msTodo = msLines.some(s => s.trim()) && (force || ctx.last.milestones !== msKey);
    if (!todo.length && !lineTodo.length && !msTodo) {
      trStatus(force ? 'success' : '', tUI(force ? 'Translation done' : 'Nothing new to translate.'));
      return;
    }
    trStatus('', tUI('Translating...'));
    const email = (state.user && state.user.email) || '';
    try {
      const tr = {};
      for (const item of todo) {
        tr[item.key] = {
          en: await T.translate(item.src, 'ar', 'en', email),
          fr: await T.translate(item.src, 'ar', 'fr', email),
        };
      }
      const lineTr = {};
      for (const item of lineTodo) {
        lineTr[item.key] = {
          en: await T.translateLines(item.lines, 'ar', 'en', email),
          fr: await T.translateLines(item.lines, 'ar', 'fr', email),
        };
      }
      let msTr = null;
      if (msTodo) msTr = { en: await T.translateLines(msLines, 'ar', 'en', email), fr: await T.translateLines(msLines, 'ar', 'fr', email) };
      // The owner may keep typing while we translate — skip stale results.
      const now = ctx.collect();
      const stale = todo.some(item => String(now[item.key] || '').trim() !== item.src)
        || lineTodo.some(item => (now[item.key] || []).join('\n') !== item.joined)
        || (msTodo && now.milestones.join('\n') !== msKey);
      if (stale) { queueProjectTranslation(700); return; }
      const cur = projectById(id) || {};
      const patch = {};
      for (const f of TR_TEXT_FIELDS) {
        const srcVal = String(now[f[0]] || '').trim();
        const prev = cur[f[0]] && typeof cur[f[0]] === 'object' ? cur[f[0]] : {};
        patch[f[0]] = {
          ar: srcVal,
          en: tr[f[0]] ? (tr[f[0]].en || '') : (prev.en || ''),
          fr: tr[f[0]] ? (tr[f[0]].fr || '') : (prev.fr || ''),
        };
      }
      for (const lf of TR_LINE_FIELDS) {
        const key = lf[0];
        const prev = Array.isArray(cur[key]) ? { ar: cur[key], en: [], fr: [] } : (cur[key] && typeof cur[key] === 'object' ? cur[key] : { ar: [], en: [], fr: [] });
        patch[key] = {
          ar: now[key],
          en: lineTr[key] ? lineTr[key].en : (prev.en || []),
          fr: lineTr[key] ? lineTr[key].fr : (prev.fr || []),
        };
      }
      const curRows = $$('#p_milestones_rows .milestone-row');
      const prevMs = Array.isArray(cur.milestones) ? cur.milestones : [];
      if (msTr && curRows.length && curRows.length === now.milestones.length) {
        patch.milestones = curRows.map((row, i) => {
          const prevM = prevMs[i] || {};
          const prevT = prevM.title && typeof prevM.title === 'object' ? prevM.title : { ar: typeof prevM.title === 'string' ? prevM.title : '', en: '', fr: '' };
          const tAr = now.milestones[i];
          return {
            title: { ar: tAr, en: (tAr && msTr.en[i]) || (prevT.en || ''), fr: (tAr && msTr.fr[i]) || (prevT.fr || '') },
            status: row.querySelector('.ms-status') ? row.querySelector('.ms-status').value : 'pending',
            state: row.querySelector('.ms-status') ? row.querySelector('.ms-status').value : 'pending',
            done: row.querySelector('.ms-status') ? row.querySelector('.ms-status').value === 'done' : false,
            due: row.querySelector('.ms-due') && row.querySelector('.ms-due').value ? row.querySelector('.ms-due').value : null,
          };
        }).filter(m => m.title.ar);
      }
      await DB.update('projects', id, patch);
      const rec = projectById(id);
      if (rec) Object.assign(rec, patch);
      for (const f of TR_TEXT_FIELDS) ctx.last[f[0]] = String(now[f[0]] || '').trim();
      for (const lf of TR_LINE_FIELDS) ctx.last[lf[0]] = (now[lf[0]] || []).join('\n');
      ctx.last.milestones = now.milestones.join('\n');
      ctx.fillPanel(tr, lineTr);
      trStatus('success', tUI('Translation done'));
    } catch (e) {
      console.warn('Translation failed:', e);
      trStatus('error', tUI('Translation failed — Arabic will be shown to visitors.'));
    }
  }

  // ---------- Services ----------
  function renderServices() {
    const tb = $('#servicesTbody'); if(!tb) return;
    const f=state.filters.services;
    const list=state.services.filter(s=> (f.pub==='published'? s.published!==false : f.pub==='hidden'? s.published===false : true) && matchesQuery(s,f.q,[x=>x.title,x=>x.description]));
    if (!list.length) { tb.innerHTML = `<tr><td colspan="6" class="muted">${state.services.length?'لا توجد خدمات تطابق البحث أو الفلتر.':'لا توجد خدمات بعد.'}</td></tr>`; updateBulkBar('services','serviceBulkBar'); return; }
    tb.innerHTML = list.map(s => { const idx=state.services.findIndex(x=>String(x.id)===String(s.id)); return `
      <tr>
        <td><input type="checkbox" class="row-check" data-sel-service="${esc(s.id)}" ${state.selected.services.has(String(s.id))?'checked':''}></td>
        <td class="title-cell"><strong>${esc(pick(s.title,'ar')||pick(s.title,'en')||'بدون عنوان')}</strong><small dir="ltr">${esc(pick(s.title,'en'))}</small><div class="muted" style="font-size:12px;">${esc((pick(s.description,'ar')||pick(s.description,'en')).slice(0,70))}${(pick(s.description,'ar')||pick(s.description,'en')).length>70?'…':''}</div></td>
        <td><span class="pill">${esc(({code:'برمجة',smartphone:'هاتف ذكي',layers:'طبقات',bot:'بوت',palette:'تصميم'})[s.icon] || 'برمجة')}</span></td>
        <td>${s.published!==false?'<span class="pill ok">منشور</span>':'<span class="pill warn">مخفي</span>'}</td>
        <td>${esc(s.sort_order??0)}</td>
        <td class="actions"><button class="btn-icon move" data-move-service="${esc(s.id)}" data-dir="-1" ${idx<=0?'disabled':''} aria-label="تحريك لأعلى" title="تحريك لأعلى">↑</button><button class="btn-icon move" data-move-service="${esc(s.id)}" data-dir="1" ${idx>=state.services.length-1?'disabled':''}>↓</button><button class="btn-icon" data-edit-service="${esc(s.id)}">تعديل</button><button class="btn-icon danger" data-del-service="${esc(s.id)}">حذف</button></td>
      </tr>`; }).join('');
    tb.querySelectorAll('[data-edit-service]').forEach(b=>b.addEventListener('click',()=>{ const s=state.services.find(x=>String(x.id)===String(b.dataset.editService)); if(s) openServiceModal(s); }));
    tb.querySelectorAll('[data-del-service]').forEach(b=>b.addEventListener('click',()=>deleteRow('services',b.dataset.delService,'هذه الخدمة',loadServices)));
    tb.querySelectorAll('[data-move-service]').forEach(b=>b.addEventListener('click',()=>moveItem('services',state.services,b.dataset.moveService,Number(b.dataset.dir),loadServices)));
    tb.querySelectorAll('[data-sel-service]').forEach(c=>c.addEventListener('change',()=>{ if(c.checked)state.selected.services.add(String(c.dataset.selService)); else state.selected.services.delete(String(c.dataset.selService)); updateBulkBar('services','serviceBulkBar'); }));
    updateBulkBar('services','serviceBulkBar');
  }

  function openServiceModal(item) {
    const s = item || { title:{en:'',fr:'',ar:''}, description:{en:'',fr:'',ar:''}, icon:'code', published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit service' : 'Add service', `
      <div class="form-grid">
        <div class="field"><label>الأيقونة</label>
          <select class="input" id="s_icon">${[['code','برمجة'],['smartphone','هاتف ذكي'],['layers','طبقات'],['bot','بوت'],['palette','تصميم']].map(([i,l])=>`<option value="${i}" ${s.icon===i?'selected':''}>${l}</option>`).join('')}</select>
        </div>
        <div class="field"><label>ترتيب العرض</label><input class="input" id="s_sort" type="number" value="${esc(s.sort_order ?? 0)}"></div>
        <div class="field"><label>العنوان بالإنجليزية</label><input class="input" id="s_title_en" value="${esc(pick(s.title,'en'))}"></div>
        <div class="field"><label>العنوان بالفرنسية</label><input class="input" id="s_title_fr" value="${esc(pick(s.title,'fr'))}"></div>
        <div class="field full"><label>العنوان بالعربية</label><input class="input" id="s_title_ar" dir="rtl" value="${esc(pick(s.title,'ar'))}"></div>
        <div class="field full"><label>الوصف بالإنجليزية</label><textarea class="textarea" id="s_desc_en" rows="3">${esc(pick(s.description,'en'))}</textarea></div>
        <div class="field full"><label>الوصف بالفرنسية</label><textarea class="textarea" id="s_desc_fr" rows="3">${esc(pick(s.description,'fr'))}</textarea></div>
        <div class="field full"><label>الوصف بالعربية</label><textarea class="textarea" id="s_desc_ar" rows="3" dir="rtl">${esc(pick(s.description,'ar'))}</textarea></div>
        <div class="field"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="s_published" ${s.published!==false?'checked':''}> منشور في الموقع</label></div>
      </div>
      <div id="s_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="s_cancel">إلغاء</button><button class="btn btn-primary" id="s_save">حفظ</button>`);
    setupLangTabs(modalBody);
    $('#s_cancel').addEventListener('click', closeModal);
    modalAutoSaver = createModalAutoSave({
      table: 'services',
      item: item || null,
      collect: () => ({
        icon: val('s_icon'), sort_order: Number(val('s_sort') || 0), published: checked('s_published'),
        title: { en: val('s_title_en').trim(), fr: val('s_title_fr').trim(), ar: val('s_title_ar').trim() },
        description: { en: val('s_desc_en').trim(), fr: val('s_desc_fr').trim(), ar: val('s_desc_ar').trim() },
      }),
      validate: (payload) => (!payload.title.en && !payload.title.fr && !payload.title.ar) ? 'Title is required (at least one language).' : null,
      minimum: () => !!(val('s_title_en').trim() || val('s_title_fr').trim() || val('s_title_ar').trim()),
      createHint: tUI('Type a service title to create and save it automatically.'),
      reload: loadServices,
      statusId: 's_status',
      onCreated: () => { const b = document.getElementById('s_save'); if (b) b.textContent = tUI('Save now'); },
    });
    modalAutoSaver.bind();
    $('#s_save').addEventListener('click', async () => {
      if (!modalAutoSaver) return;
      modalAutoSaver.onChange();
      await modalAutoSaver.flushNow();
    });
  }

  // ---------- Technologies ----------
  function renderTech() {
    const tb = $('#techTbody'); if(!tb) return;
    // populate category filter
    const catSel=document.getElementById('techCatFilter');
    if(catSel){ const cats=[...new Set(state.technologies.map(t=>t.category).filter(Boolean))]; const cur=catSel.value; catSel.innerHTML='<option value="">كل التصنيفات</option>'+cats.map(c=>`<option value="${esc(c)}" ${c===cur?'selected':''}>${esc(({Frontend:'واجهات أمامية',Backend:'خادم خلفي',Mobile:'جوال',Tools:'أدوات',Database:'قواعد بيانات',Design:'تصميم'})[c] || c)}</option>`).join(''); }
    const f=state.filters.technologies;
    const list=state.technologies.filter(t=> (f.pub==='published'? t.published!==false : f.pub==='hidden'? t.published===false : true) && (!f.cat||t.category===f.cat) && matchesQuery(t,f.q,['name','category']));
    if (!list.length) { tb.innerHTML = `<tr><td colspan="6" class="muted">${state.technologies.length?'لا توجد تقنيات تطابق البحث أو الفلتر.':'لا توجد تقنيات بعد.'}</td></tr>`; updateBulkBar('technologies','techBulkBar'); return; }
    tb.innerHTML = list.map(t => { const idx=state.technologies.findIndex(x=>String(x.id)===String(t.id)); return `
      <tr>
        <td><input type="checkbox" class="row-check" data-sel-tech="${esc(t.id)}" ${state.selected.technologies.has(String(t.id))?'checked':''}></td>
        <td><strong>${esc(t.name||'')}</strong></td>
        <td><span class="pill">${esc(({Frontend:'واجهات أمامية',Backend:'خادم خلفي',Mobile:'جوال',Tools:'أدوات',Database:'قواعد بيانات',Design:'تصميم'})[t.category] || t.category || '—')}</span></td>
        <td>${t.published!==false?'<span class="pill ok">منشور</span>':'<span class="pill warn">مخفي</span>'}</td>
        <td>${esc(t.sort_order??0)}</td>
        <td class="actions"><button class="btn-icon move" data-move-tech="${esc(t.id)}" data-dir="-1" ${idx<=0?'disabled':''} aria-label="تحريك لأعلى" title="تحريك لأعلى">↑</button><button class="btn-icon move" data-move-tech="${esc(t.id)}" data-dir="1" ${idx>=state.technologies.length-1?'disabled':''}>↓</button><button class="btn-icon" data-edit-tech="${esc(t.id)}">تعديل</button><button class="btn-icon danger" data-del-tech="${esc(t.id)}">حذف</button></td>
      </tr>`; }).join('');
    tb.querySelectorAll('[data-edit-tech]').forEach(b=>b.addEventListener('click',()=>{ const t=state.technologies.find(x=>String(x.id)===String(b.dataset.editTech)); if(t) openTechModal(t); }));
    tb.querySelectorAll('[data-del-tech]').forEach(b=>b.addEventListener('click',()=>deleteRow('technologies',b.dataset.delTech,'هذه التقنية',loadTech)));
    tb.querySelectorAll('[data-move-tech]').forEach(b=>b.addEventListener('click',()=>moveItem('technologies',state.technologies,b.dataset.moveTech,Number(b.dataset.dir),loadTech)));
    tb.querySelectorAll('[data-sel-tech]').forEach(c=>c.addEventListener('change',()=>{ if(c.checked)state.selected.technologies.add(String(c.dataset.selTech)); else state.selected.technologies.delete(String(c.dataset.selTech)); updateBulkBar('technologies','techBulkBar'); }));
    updateBulkBar('technologies','techBulkBar');
  }

  function openTechModal(item) {
    const t = item || { name:'', category:'Frontend', icon:'', published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit technology' : 'Add technology', `
      <div class="form-grid">
        <div class="field"><label>الاسم</label><input class="input" id="t_name" value="${esc(t.name||'')}" placeholder="React"></div>
        <div class="field"><label>التصنيف</label><input class="input" id="t_category" value="${esc(t.category||'')}" placeholder="مثال: واجهات أمامية / خادم خلفي / جوال / أدوات"></div>
        <div class="field"><label>ترتيب العرض</label><input class="input" id="t_sort" type="number" value="${esc(t.sort_order ?? 0)}"></div>
        <div class="field" style="display:flex; align-items:flex-end;"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="t_published" ${t.published!==false?'checked':''}> منشور في الموقع</label></div>
      </div>
      <div id="t_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="t_cancel">إلغاء</button><button class="btn btn-primary" id="t_save">حفظ</button>`);
    $('#t_cancel').addEventListener('click', closeModal);
    modalAutoSaver = createModalAutoSave({
      table: 'technologies',
      item: item || null,
      collect: () => ({ name: val('t_name').trim(), category: val('t_category').trim(), sort_order: Number(val('t_sort') || 0), published: checked('t_published') }),
      validate: (payload) => !payload.name ? 'Name is required.' : null,
      minimum: () => !!val('t_name').trim(),
      createHint: tUI('Type a technology name to create and save it automatically.'),
      reload: loadTech,
      statusId: 't_status',
      onCreated: () => { const b = document.getElementById('t_save'); if (b) b.textContent = tUI('Save now'); },
    });
    modalAutoSaver.bind();
    $('#t_save').addEventListener('click', async () => {
      if (!modalAutoSaver) return;
      modalAutoSaver.onChange();
      await modalAutoSaver.flushNow();
    });
  }

  // ---------- Experience ----------
  function renderExperience() {
    const tb = $('#expTbody'); if(!tb) return;
    const f=state.filters.experiences;
    const list=state.experiences.filter(x=> (f.pub==='published'? x.published!==false : f.pub==='hidden'? x.published===false : true) && matchesQuery(x,f.q,[i=>i.title,i=>i.place,'year']));
    if (!list.length) { tb.innerHTML = `<tr><td colspan="6" class="muted">${state.experiences.length?'لا توجد محطات خبرة تطابق البحث أو الفلتر.':'لا توجد محطات خبرة بعد.'}</td></tr>`; updateBulkBar('experiences','expBulkBar'); return; }
    tb.innerHTML = list.map(x => { const idx=state.experiences.findIndex(i=>String(i.id)===String(x.id)); return `
      <tr>
        <td><input type="checkbox" class="row-check" data-sel-exp="${esc(x.id)}" ${state.selected.experiences.has(String(x.id))?'checked':''}></td>
        <td><span class="pill">${esc(x.year||'-')}</span></td>
        <td class="title-cell"><strong>${esc(pick(x.title,'ar')||pick(x.title,'en')||'بدون عنوان')}</strong><small dir="ltr">${esc(pick(x.title,'en'))}</small><div class="muted" style="font-size:12px;">${esc(pick(x.place,'ar')||pick(x.place,'en'))}</div></td>
        <td>${x.published!==false?'<span class="pill ok">منشور</span>':'<span class="pill warn">مخفي</span>'}</td>
        <td>${esc(x.sort_order??0)}</td>
        <td class="actions"><button class="btn-icon move" data-move-exp="${esc(x.id)}" data-dir="-1" ${idx<=0?'disabled':''} aria-label="تحريك لأعلى" title="تحريك لأعلى">↑</button><button class="btn-icon move" data-move-exp="${esc(x.id)}" data-dir="1" ${idx>=state.experiences.length-1?'disabled':''}>↓</button><button class="btn-icon" data-edit-exp="${esc(x.id)}">تعديل</button><button class="btn-icon danger" data-del-exp="${esc(x.id)}">حذف</button></td>
      </tr>`; }).join('');
    tb.querySelectorAll('[data-edit-exp]').forEach(b=>b.addEventListener('click',()=>{ const x=state.experiences.find(i=>String(i.id)===String(b.dataset.editExp)); if(x) openExpModal(x); }));
    tb.querySelectorAll('[data-del-exp]').forEach(b=>b.addEventListener('click',()=>deleteRow('experiences',b.dataset.delExp,'محطة الخبرة هذه',loadExperience)));
    tb.querySelectorAll('[data-move-exp]').forEach(b=>b.addEventListener('click',()=>moveItem('experiences',state.experiences,b.dataset.moveExp,Number(b.dataset.dir),loadExperience)));
    tb.querySelectorAll('[data-sel-exp]').forEach(c=>c.addEventListener('change',()=>{ if(c.checked)state.selected.experiences.add(String(c.dataset.selExp)); else state.selected.experiences.delete(String(c.dataset.selExp)); updateBulkBar('experiences','expBulkBar'); }));
    updateBulkBar('experiences','expBulkBar');
  }

  function openExpModal(item) {
    const x = item || { year:'', title:{en:'',fr:'',ar:''}, place:{en:'',fr:'',ar:''}, description:{en:'',fr:'',ar:''}, published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit experience' : 'Add experience', `
      <div class="form-grid">
        <div class="field"><label>السنة / الفترة</label><input class="input" id="e_year" value="${esc(x.year||'')}" placeholder="2024 - حتى الآن"></div>
        <div class="field"><label>ترتيب العرض</label><input class="input" id="e_sort" type="number" value="${esc(x.sort_order ?? 0)}"></div>
        <div class="field"><label>العنوان بالإنجليزية</label><input class="input" id="e_title_en" value="${esc(pick(x.title,'en'))}"></div>
        <div class="field"><label>العنوان بالفرنسية</label><input class="input" id="e_title_fr" value="${esc(pick(x.title,'fr'))}"></div>
        <div class="field full"><label>العنوان بالعربية</label><input class="input" id="e_title_ar" dir="rtl" value="${esc(pick(x.title,'ar'))}"></div>
        <div class="field"><label>المكان بالإنجليزية</label><input class="input" id="e_place_en" value="${esc(pick(x.place,'en'))}"></div>
        <div class="field"><label>المكان بالفرنسية</label><input class="input" id="e_place_fr" value="${esc(pick(x.place,'fr'))}"></div>
        <div class="field full"><label>المكان بالعربية</label><input class="input" id="e_place_ar" dir="rtl" value="${esc(pick(x.place,'ar'))}"></div>
        <div class="field full"><label>الوصف بالإنجليزية</label><textarea class="textarea" id="e_desc_en" rows="3">${esc(pick(x.description,'en'))}</textarea></div>
        <div class="field full"><label>الوصف بالفرنسية</label><textarea class="textarea" id="e_desc_fr" rows="3">${esc(pick(x.description,'fr'))}</textarea></div>
        <div class="field full"><label>الوصف بالعربية</label><textarea class="textarea" id="e_desc_ar" rows="3" dir="rtl">${esc(pick(x.description,'ar'))}</textarea></div>
        <div class="field"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="e_published" ${x.published!==false?'checked':''}> منشور في الموقع</label></div>
      </div>
      <div id="e_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="e_cancel">إلغاء</button><button class="btn btn-primary" id="e_save">حفظ</button>`);
    setupLangTabs(modalBody);
    $('#e_cancel').addEventListener('click', closeModal);
    modalAutoSaver = createModalAutoSave({
      table: 'experiences',
      item: item || null,
      collect: () => ({
        year: val('e_year').trim(), sort_order: Number(val('e_sort') || 0), published: checked('e_published'),
        title: { en: val('e_title_en').trim(), fr: val('e_title_fr').trim(), ar: val('e_title_ar').trim() },
        place: { en: val('e_place_en').trim(), fr: val('e_place_fr').trim(), ar: val('e_place_ar').trim() },
        description: { en: val('e_desc_en').trim(), fr: val('e_desc_fr').trim(), ar: val('e_desc_ar').trim() },
      }),
      validate: (payload) => (!payload.title.en && !payload.title.fr && !payload.title.ar) ? 'Title is required (at least one language).' : null,
      minimum: () => !!(val('e_title_en').trim() || val('e_title_fr').trim() || val('e_title_ar').trim()),
      createHint: tUI('Type an experience title to create and save it automatically.'),
      reload: loadExperience,
      statusId: 'e_status',
      onCreated: () => { const b = document.getElementById('e_save'); if (b) b.textContent = tUI('Save now'); },
    });
    modalAutoSaver.bind();
    $('#e_save').addEventListener('click', async () => {
      if (!modalAutoSaver) return;
      modalAutoSaver.onChange();
      await modalAutoSaver.flushNow();
    });
  }

  // ---------- Generic save/delete ----------
  async function saveSimple(table, item, payload, statusId, btnId, reloadFn) {
    if (!canWrite()) { const s=$('#'+statusId); s.className='form-status show error'; s.textContent='لم يتم إعداد الاتصال بقاعدة البيانات.'; return; }
    if (isPreviewTable(table)) { const s=$('#'+statusId); s.className='form-status show error'; s.textContent=tUI('Preview only — import the current site content into the database first, then you can edit.'); return; }
    const btn = $('#'+btnId); btn.disabled = true;
    try {
      if (item && item.id) await DB.update(table, item.id, payload);
      else await DB.insert(table, payload);
      closeModal();
      showGlobalStatus('success', 'تم الحفظ.');
      await reloadFn(); renderDashboard();
    } catch (err) {
      console.error(err);
      const s=$('#'+statusId); s.className='form-status show error'; s.textContent = localizeMessage('فشل الحفظ. ' + (err.message || err));
    } finally { btn.disabled = false; }
  }

  async function deleteRow(table, id, label, reloadFn) {
    if (blockIfPreview(table)) return;
    if (!(await confirmDialog(`حذف ${label}؟ لا يمكن التراجع عن هذا الإجراء.`, 'حذف'))) return;
    try { await DB.remove(table, id); showGlobalStatus('success', 'تم الحذف.'); await reloadFn(); renderDashboard(); }
    catch (err) { console.error(err); showGlobalStatus('error', 'فشل الحذف. ' + (err.message||err)); }
  }
  // ---------- Designs ----------
  async function loadDesigns() {
    const defaults = (window.DEFAULT_DATA && window.DEFAULT_DATA.designs) || [];
    try {
      const rows = await DB.getAll('designs', { publishedOnly: false, orderBy: 'sort_order', asc: true });
      if (!rows.length && DB.enabled && defaults.length && !seededFlag('designs')) { state.previewOnly.designs = true; state.designs = defaults.map(d => ({ ...d, published: d.published !== false })); }
      else { state.previewOnly.designs = false; state.designs = rows; }
    }
    catch (e) { console.warn(e); state.previewOnly.designs = !!DB.enabled; state.designs = [...defaults]; }
    renderDesigns();
  }
  function renderDesigns() {
    const tb = $('#designsTbody'); if (!tb) return;
    const f=state.filters.designs;
    const norm = d => ({...d, image_url: d.image_url||d.image||''});
    const list=state.designs.map(norm).filter(d=> (f.pub==='published'? d.published!==false : f.pub==='hidden'? d.published===false : true) && matchesQuery(d,f.q,[x=>x.title,'category']));
    if (!list.length) { tb.innerHTML = `<tr><td colspan="7" class="muted">${state.designs.length?'لا توجد تصاميم تطابق البحث أو الفلتر.':'لا توجد تصاميم بعد.'}</td></tr>`; updateBulkBar('designs','designBulkBar'); return; }
    tb.innerHTML = list.map(d => { const idx=state.designs.findIndex(x=>String(x.id)===String(d.id)); return `
      <tr>
        <td><input type="checkbox" class="row-check" data-sel-design="${esc(d.id)}" ${state.selected.designs.has(String(d.id))?'checked':''}></td>
        <td>${d.image_url?`<img class="thumb" src="${esc(d.image_url)}" alt="">`:'<span class="muted">—</span>'}</td>
        <td class="title-cell"><strong>${esc(pick(d.title,'ar')||pick(d.title,'en')||'بدون عنوان')}</strong><small dir="ltr">${esc(pick(d.title,'en'))}</small></td>
        <td><span class="pill">${esc(({web:'موقع',mobile:'تطبيق جوال',ui:'واجهة مستخدم'})[d.category] || d.category || '—')}</span></td>
        <td>${d.published!==false?'<span class="pill ok">منشور</span>':'<span class="pill warn">مخفي</span>'}</td>
        <td>${esc(d.sort_order??0)}</td>
        <td class="actions"><button class="btn-icon move" data-move-design="${esc(d.id)}" data-dir="-1" ${idx<=0?'disabled':''} aria-label="تحريك لأعلى" title="تحريك لأعلى">↑</button><button class="btn-icon move" data-move-design="${esc(d.id)}" data-dir="1" ${idx>=state.designs.length-1?'disabled':''}>↓</button><button class="btn-icon" data-edit-design="${esc(d.id)}">تعديل</button><button class="btn-icon danger" data-del-design="${esc(d.id)}">حذف</button></td>
      </tr>`; }).join('');
    tb.querySelectorAll('[data-edit-design]').forEach(b=>b.addEventListener('click',()=>{ const d=state.designs.find(x=>String(x.id)===String(b.dataset.editDesign)); if(d) openDesignModal(d); }));
    tb.querySelectorAll('[data-del-design]').forEach(b=>b.addEventListener('click',()=>deleteRow('designs',b.dataset.delDesign,'هذا التصميم',loadDesigns)));
    tb.querySelectorAll('[data-move-design]').forEach(b=>b.addEventListener('click',()=>moveItem('designs',state.designs,b.dataset.moveDesign,Number(b.dataset.dir),loadDesigns)));
    tb.querySelectorAll('[data-sel-design]').forEach(c=>c.addEventListener('change',()=>{ if(c.checked)state.selected.designs.add(String(c.dataset.selDesign)); else state.selected.designs.delete(String(c.dataset.selDesign)); updateBulkBar('designs','designBulkBar'); }));
    updateBulkBar('designs','designBulkBar');
  }
  function openDesignModal(item) {
    const d = item || { title:{en:'',fr:'',ar:''}, description:{en:'',fr:'',ar:''}, image_url:'', category:'ui', published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit design' : 'Add design', `
      <div class="form-grid">
        <div class="field"><label>التصنيف</label><input class="input" id="d_category" value="${esc(d.category||'ui')}" placeholder="مثال: موقع / جوال / واجهة"></div>
        <div class="field"><label>ترتيب العرض</label><input class="input" id="d_sort" type="number" value="${esc(d.sort_order ?? 0)}"></div>
        <div class="field"><label>العنوان بالإنجليزية</label><input class="input" id="d_title_en" value="${esc(pick(d.title,'en'))}"></div>
        <div class="field"><label>العنوان بالفرنسية</label><input class="input" id="d_title_fr" value="${esc(pick(d.title,'fr'))}"></div>
        <div class="field full"><label>العنوان بالعربية</label><input class="input" id="d_title_ar" dir="rtl" value="${esc(pick(d.title,'ar'))}"></div>
        <div class="field full"><label>الوصف بالإنجليزية</label><textarea class="textarea" id="d_desc_en" rows="2">${esc(pick(d.description,'en'))}</textarea></div>
        <div class="field full"><label>الوصف بالفرنسية</label><textarea class="textarea" id="d_desc_fr" rows="2">${esc(pick(d.description,'fr'))}</textarea></div>
        <div class="field full"><label>الوصف بالعربية</label><textarea class="textarea" id="d_desc_ar" rows="2" dir="rtl">${esc(pick(d.description,'ar'))}</textarea></div>
        <div class="field full"><label>${esc(tUI('Design image'))}</label><div id="d_image_mount"></div></div>
        <div class="field"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="d_published" ${d.published!==false?'checked':''}> منشور في الموقع</label></div>
      </div>
      <div id="d_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="d_cancel">إلغاء</button><button class="btn btn-primary" id="d_save">حفظ</button>`);
    setupLangTabs(modalBody);
    const dImg = mountImageUploader({ mount: 'd_image_mount', inputId: 'd_image_file', initial: d.image_url || d.image || '', folder: 'designs', emptyLabel: tUI('No image yet'), buttonLabel: tUI('Choose image'), onChange: () => { if (modalAutoSaver) modalAutoSaver.onChange(); } });
    $('#d_cancel').addEventListener('click', closeModal);
    modalAutoSaver = createModalAutoSave({
      table: 'designs',
      item: item || null,
      collect: () => ({
        category: val('d_category').trim() || 'ui',
        sort_order: Number(val('d_sort') || 0),
        published: checked('d_published'),
        image_url: dImg.get(),
        title: { en: val('d_title_en').trim(), fr: val('d_title_fr').trim(), ar: val('d_title_ar').trim() },
        description: { en: val('d_desc_en').trim(), fr: val('d_desc_fr').trim(), ar: val('d_desc_ar').trim() },
      }),
      validate: (payload) => (!payload.title.en && !payload.title.fr && !payload.title.ar) ? 'Title is required (at least one language).' : null,
      minimum: () => !!(val('d_title_en').trim() || val('d_title_fr').trim() || val('d_title_ar').trim()),
      createHint: tUI('Type a design title to create and save it automatically.'),
      reload: loadDesigns,
      statusId: 'd_status',
      onCreated: () => { const b = document.getElementById('d_save'); if (b) b.textContent = tUI('Save now'); },
    });
    modalAutoSaver.bind();
    $('#d_save').addEventListener('click', async () => {
      if (!modalAutoSaver) return;
      modalAutoSaver.onChange();
      await modalAutoSaver.flushNow();
    });
  }

  // ---------- Messages ----------
  function renderMessages() {
    const tb = $('#messagesTbody'); if(!tb) return;
    const f=state.filters.messages;
    const all = state.messages;
    const filtered = all.filter(m=>{
      if(f.status==='unread' && m.is_read) return false;
      if(f.status==='read' && !m.is_read) return false;
      return matchesQuery(m,f.q,['name','email','subject','message','phone']);
    });
    if (!filtered.length) { tb.innerHTML = `<tr><td colspan="6" class="muted">${all.length?'لا توجد رسائل تطابق البحث أو الفلتر.':'لا توجد رسائل بعد. ستظهر هنا رسائل نموذج التواصل.'}</td></tr>`; renderDashboard(); return; }
    tb.innerHTML = filtered.map(m => {
      const subj = (m.subject || '(بدون موضوع)');
      return `<tr>
        <td style="white-space:nowrap;">${esc(fmtDate(m.created_at))}</td>
        <td><strong>${esc(m.name || '-')}</strong></td>
        <td><a href="mailto:${esc(m.email||'')}" style="color:var(--accent);">${esc(m.email || '-')}</a></td>
        <td>${esc(subj.length > 40 ? subj.slice(0,40)+'…' : subj)}</td>
        <td>${m.is_read ? '<span class="pill">مقروءة</span>' : '<span class="pill warn">جديدة</span>'}</td>
        <td class="actions">
          <button class="btn-icon" data-view-msg="${esc(m.id)}">عرض</button>
          ${m.phone ? `<a class="btn-icon" target="_blank" rel="noopener" href="https://wa.me/${esc(String(m.phone).replace(/[^0-9]/g,''))}">WhatsApp</a>` : ''}
          <button class="btn-icon" data-toggle-read-msg="${esc(m.id)}">${m.is_read ? 'تعليم كغير مقروءة' : 'تعليم كمقروءة'}</button>
          <button class="btn-icon danger" data-del-msg="${esc(m.id)}">حذف</button>
        </td>
      </tr>`;
    }).join('');
    tb.querySelectorAll('[data-view-msg]').forEach(b => b.addEventListener('click', () => {
      const m = state.messages.find(x => String(x.id) === String(b.dataset.viewMsg)); if (m) openMessage(m);
    }));
    tb.querySelectorAll('[data-toggle-read-msg]').forEach(b => b.addEventListener('click', async () => { const m = state.messages.find(x => String(x.id) === String(b.dataset.toggleReadMsg)); if (!m) return; try { await DB.markMessageRead(m.id, !m.is_read); m.is_read = !m.is_read; renderMessages(); renderDashboard(); } catch(e) { showGlobalStatus('error','فشل الإجراء. '+(e.message||e)); } }));
    tb.querySelectorAll('[data-del-msg]').forEach(b => b.addEventListener('click', () => deleteMessage(b.dataset.delMsg)));
  }

  async function openMessage(m) {
    openModal('رسالة', `
      <div class="msg-detail">
        <div class="msg-meta">
          <div class="k">من</div><div><strong>${esc(m.name || '-')}</strong></div>
          <div class="k">البريد الإلكتروني</div><div><a href="mailto:${esc(m.email||'')}" style="color:var(--accent);">${esc(m.email||'-')}</a></div>
          <div class="k">الهاتف</div><div>${m.phone ? esc(m.phone) : '<span class="muted">-</span>'}</div>
          <div class="k">الموضوع</div><div>${esc(m.subject || '(بدون موضوع)')}</div>
          <div class="k">التاريخ</div><div>${esc(fmtDate(m.created_at))}</div>
        </div>
        <div>
          <div class="k muted" style="font-size:13px; margin-bottom:8px;">نص الرسالة</div>
          <div class="msg-body">${esc(m.message || '')}</div>
        </div>
      </div>
    `, `
      <a class="btn btn-outline" href="mailto:${esc(m.email||'')}?subject=${encodeURIComponent('رد: ' + (m.subject || 'رسالتك'))}">الرد بالبريد الإلكتروني</a>
      <button class="btn btn-outline" id="copyTplBtn">نسخ قالب الرد</button>
      ${m.is_read ? '' : '<button class="btn btn-primary" id="markReadBtn">تعليم كمقروءة</button>'}
      <button class="btn btn-outline" id="closeMsgBtn">إغلاق</button>
    `);
    $('#closeMsgBtn').addEventListener('click', closeModal);
    const copyBtn = $('#copyTplBtn');
    if (copyBtn) copyBtn.addEventListener('click', async()=>{
      const tpl = `مرحبًا ${m.name||''}،\n\nشكرًا لتواصلك مع Red1 Studio بخصوص «${m.subject||'مشروعك'}».\n\n[اكتب ردك هنا]\n\nمع أطيب التحيات،\nرضوان بن يشو — Red1 Studio\n${state.settings?.email||''}`;
      try{ await navigator.clipboard.writeText(tpl); copyBtn.textContent='تم النسخ!'; setTimeout(()=>copyBtn.textContent='نسخ قالب الرد',1600); }catch(e){ showGlobalStatus('error','فشل النسخ. '+(e.message||e)); }
    });
    const mark = $('#markReadBtn');
    if (mark) mark.addEventListener('click', async () => {
      mark.disabled = true;
      try { await DB.markMessageRead(m.id, true); closeModal(); await loadMessages(); showGlobalStatus('success','تم تعليم الرسالة كمقروءة.'); }
      catch (err) { console.error(err); showGlobalStatus('error','فشل الإجراء. '+(err.message||err)); }
    });
    if (!m.is_read) {
      try { await DB.markMessageRead(m.id, true); m.is_read = true; renderMessages(); renderDashboard(); } catch(e) { /* ignore */ }
    }
  }

  async function deleteMessage(id) {
    if (!(await confirmDialog('حذف هذه الرسالة؟', 'حذف'))) return;
    try { await DB.remove('messages', id); showGlobalStatus('success','تم حذف الرسالة.'); await loadMessages(); }
    catch (err) { console.error(err); showGlobalStatus('error','فشل الحذف. '+(err.message||err)); }
  }

  // ---------- Site Content ----------
  async function loadSiteContent(key) {
    state.currentContentKey = key;
    const titleEl = document.getElementById('contentFormTitle');
    if (titleEl) titleEl.textContent = ({ hero:'محتوى واجهة الصفحة الرئيسية', studio:'محتوى صفحة الاستوديو', about:'محتوى صفحة «من أنا»' })[key] || 'محتوى الصفحة';
    let row = null;
    try { row = await DB.getContent(key); state.contentLoaded[key] = true; delete state.loadErrors['content:'+key]; }
    catch(e) { console.warn(e); state.contentLoaded[key] = false; state.loadErrors['content:'+key] = e.message || String(e); showGlobalStatus('error', 'تعذّر تحميل المحتوى — التعديل متوقف مؤقتًا لتجنب الكتابة فوق المحتوى المحفوظ.'); }
    if (!row && window.DEFAULT_DATA && window.DEFAULT_DATA[key]) row = window.DEFAULT_DATA[key];
    state.contentCache[key] = row || {};
    const f = document.getElementById('contentForm'); if(!f) return;
    const set=(n,v)=>{ const el=f.elements[n]; if(el) el.value=v??''; };
    const c = row || {};
    set('c_title_en', pick(c.title,'en')); set('c_title_fr', pick(c.title,'fr')); set('c_title_ar', pick(c.title,'ar'));
    set('c_subtitle_en', pick(c.subtitle,'en')); set('c_subtitle_fr', pick(c.subtitle,'fr')); set('c_subtitle_ar', pick(c.subtitle,'ar'));
    set('c_body_en', pick(c.body,'en')); set('c_body_fr', pick(c.body,'fr')); set('c_body_ar', pick(c.body,'ar'));
    set('c_data', c.data && Object.keys(c.data).length ? JSON.stringify(c.data,null,2) : '');
    $$('#contentTabs button').forEach(b=>b.classList.toggle('active', b.dataset.contentKey===key));
  }
  function collectSiteContentPayload(key) {
    const f = document.getElementById('contentForm');
    if (!f) throw new Error('لم يتم العثور على نموذج المحتوى.');
    const g = n => (f.elements[n] ? f.elements[n].value.trim() : '');
    let data = {};
    const raw = g('c_data');
    if (raw) {
      try { data = JSON.parse(raw); }
      catch (err) { throw new Error('البيانات الإضافية ليست بصيغة JSON صحيحة. راجع الأقواس والفواصل.'); }
    }
    return { key,
      title: { en: g('c_title_en'), fr: g('c_title_fr'), ar: g('c_title_ar') },
      subtitle: { en: g('c_subtitle_en'), fr: g('c_subtitle_fr'), ar: g('c_subtitle_ar') },
      body: { en: g('c_body_en'), fr: g('c_body_fr'), ar: g('c_body_ar') },
      data };
  }
  async function performSaveSiteContent(key, { silent = false } = {}) {
    if (DB.enabled && state.contentLoaded[key] === false) throw new Error('لم يُحمّل المحتوى من قاعدة البيانات؛ أعد تحميل الصفحة قبل التعديل.');
    if (!canWrite()) throw new Error('لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.');
    const payload = collectSiteContentPayload(key);
    await DB.upsertContent(payload);
    state.contentCache = state.contentCache || {};
    state.contentCache[key] = payload;
    if (!silent) showGlobalStatus('success', 'تم حفظ محتوى الصفحة.');
    return payload;
  }
  async function saveSiteContent(e) {
    if (e) e.preventDefault();
    cancelAutoSave('content');
    if (!canWrite()) { showGlobalStatus('error', 'لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.'); return; }
    const key = state.currentContentKey;
    const btn = document.getElementById('saveContentBtn');
    if (btn) { btn.disabled = true; btn.textContent = tUI('Saving...'); }
    try {
      await enqueueAutoSave(() => performSaveSiteContent(key, { silent: true }));
      showGlobalStatus('success', 'تم حفظ محتوى الصفحة.');
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', 'فشل الحفظ. ' + (err.message || err));
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'حفظ المحتوى'; }
    }
  }

  // ---------- Media Library ----------
  async function loadMedia() {
    const grid=document.getElementById('mediaGrid'); if(!grid) return;
    grid.innerHTML='<p class="muted">جارٍ تحميل الملفات…</p>';
    try{
      state.mediaFiles = DB.isConfigured() ? await DB.listAllStorageFiles() : [];
      renderMedia((document.getElementById('mediaSearch')?.value||'').trim());
    }catch(e){ console.error(e); grid.innerHTML='<p class="muted">تعذّر تحميل مكتبة الوسائط. تحقق من الاتصال ثم حدّث الصفحة.</p>'; }
  }
  function renderMedia(q='') {
    const grid=document.getElementById('mediaGrid'); if(!grid) return;
    const files=state.mediaFiles.filter(f=>!q||f.path.toLowerCase().includes(q.toLowerCase()));
    if(!DB.isConfigured()){ grid.innerHTML='<p class="muted">لم يتم إعداد الاتصال بقاعدة البيانات، لذلك لا يمكن عرض ملفات التخزين. اضبط ملف js/config.js أولًا.</p>'; return; }
    if(!files.length){ grid.innerHTML='<p class="muted">لا توجد ملفات. ارفع صورة أولًا من المشاريع أو التصاميم أو الإعدادات.</p>'; return; }
    grid.innerHTML=files.map(f=>{
      const url=DB.storagePublicUrl(f.path);
      const isImg=/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(f.name);
      return `<div class="media-card">${isImg?`<img src="${esc(url)}" alt="">`:'<div style="height:140px;display:grid;place-items:center;background:var(--surface-2);">File</div>'}
        <div class="media-meta"><strong>${esc(f.name)}</strong><div class="muted">${esc(f.path)}</div></div>
        <div class="media-actions"><button class="btn-icon" data-media-copy="${esc(url)}">نسخ الرابط</button><a class="btn-icon" href="${esc(url)}" target="_blank" rel="noopener">فتح</a><button class="btn-icon danger" data-media-del="${esc(f.path)}">حذف</button></div>
      </div>`;
    }).join('');
    grid.querySelectorAll('[data-media-copy]').forEach(b=>b.addEventListener('click',async()=>{ try{ await navigator.clipboard.writeText(b.dataset.mediaCopy); b.textContent='تم النسخ!'; setTimeout(()=>b.textContent='نسخ الرابط',1400);}catch(e){ showGlobalStatus('error','فشل النسخ.'); } }));
    grid.querySelectorAll('[data-media-del]').forEach(b=>b.addEventListener('click',async()=>{
      if(!(await confirmDialog(`حذف الملف «${b.dataset.mediaDel}» من مساحة التخزين؟`,'حذف الملف'))) return;
      try{ await DB.deleteStorageFile(b.dataset.mediaDel); showGlobalStatus('success','تم حذف الملف.'); await loadMedia(); }catch(e){ showGlobalStatus('error','فشل الحذف. '+(e.message||e)); }
    }));
  }

  // ---------- Export / Import ----------
  async function exportAll() {
    if(!canWrite()){ showGlobalStatus('error','لم يتم إعداد الاتصال بقاعدة البيانات. لا يمكن تصدير بيانات الخادم في وضع المعاينة المحلية.'); return; }
    try{
      showGlobalStatus('','جارٍ التصدير…');
      const [settings, projects, services, technologies, experiences, designs, messages, contents, invoices, payments] = await Promise.all([
        DB.getSettings().catch(()=>null),
        DB.getAll('projects',{publishedOnly:false}).catch(()=>[]),
        DB.getAll('services',{publishedOnly:false}).catch(()=>[]),
        DB.getAll('technologies',{publishedOnly:false}).catch(()=>[]),
        DB.getAll('experiences',{publishedOnly:false}).catch(()=>[]),
        DB.getAll('designs',{publishedOnly:false}).catch(()=>[]),
        DB.getMessages().catch(()=>[]),
        DB.getSiteContentAll ? DB.getSiteContentAll().catch(()=>[]) : Promise.resolve([]),
        DB.getInvoices ? DB.getInvoices().catch(()=>[]) : Promise.resolve([]),
        DB.getPayments ? DB.getPayments().catch(()=>[]) : Promise.resolve([]),
      ]);
      const payload={ exported_at:new Date().toISOString(), version:3, settings, projects, services, technologies, experiences, designs, messages, site_content:contents, invoices, payments };
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`red1-portfolio-backup-${new Date().toISOString().slice(0,10)}.json`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
      showGlobalStatus('success','تم تنزيل ملف التصدير.');
    }catch(e){ console.error(e); showGlobalStatus('error','فشل التصدير. '+(e.message||e)); }
  }
  async function importAll(e) {
    const file=e.target.files && e.target.files[0]; e.target.value=''; if(!file) return;
    if(!canWrite()){ showGlobalStatus('error','لم يتم إعداد الاتصال بقاعدة البيانات.'); return; }
    if(!(await confirmDialog('استيراد هذه النسخة الاحتياطية؟ ستُحدّث العناصر ذات المعرّفات المطابقة وتُدخل العناصر الأخرى. احتفظ بنسخة مصدّرة أولًا.','استيراد'))) return;
    try{
      const text=await file.text(); const data=JSON.parse(text);
      if(data.settings) await DB.upsertSettings(data.settings);
      const tables=['projects','services','technologies','experiences','designs','messages','invoices','payments'];
      for(const t of tables){ const rows=data[t]||[]; for(const row of rows){ const {created_at, updated_at, ...rest}=row; try{ await DB.upsert(t, rest); }catch(err){ console.warn('import skip',t,err.message); } } }
      const contents=data.site_content||data.contents||[];
      for(const c of contents){ try{ await DB.upsertContent(c); }catch(err){ console.warn(err); } }
      showGlobalStatus('success','اكتمل الاستيراد. جارٍ التحديث…');
      await refreshAll();
    }catch(err){ console.error(err); showGlobalStatus('error','فشل الاستيراد. '+(err.message||err)); }
  }

  // ---------- Finance ----------
  function invItems(inv) { return inv && Array.isArray(inv.items) ? inv.items : []; }
  function invSubtotal(inv) {
    const items = invItems(inv);
    const fromItems = items.reduce((s, it) => s + Number(it.qty ?? 1) * Number(it.price ?? it.unit_price ?? 0), 0);
    if (fromItems > 0) return fromItems;
    return Number(inv.amount || 0);
  }
  function invTotal(inv) {
    if (inv.total_amount != null && Number(inv.total_amount) !== 0) return Number(inv.total_amount);
    return Math.round(invSubtotal(inv) * 100) / 100;
  }
  function invPaid(inv) { return state.payments.filter(p => String(p.invoice_id) === String(inv.id) && (!p.currency || !inv.currency || p.currency === inv.currency)).reduce((s, p) => s + Number(p.amount || 0), 0); }
  function invRemaining(inv) { return Math.max(invTotal(inv) - invPaid(inv), 0); }
  function invDerivedStatus(inv) {
    if (inv.status === 'cancelled') return 'cancelled';
    const total = invTotal(inv), paid = invPaid(inv);
    if (total > 0 && paid >= total - 0.001) return 'paid';
    if (inv.due_at && new Date(inv.due_at) < new Date(todayISO()) && inv.status !== 'draft') return 'overdue';
    if (paid > 0) return 'partially_paid';
    return inv.status || 'draft';
  }
  const INV_STATUS_AR = { draft: 'مسودة', sent: 'مُرسلة', partially_paid: 'مدفوعة جزئيًا', paid: 'مدفوعة', overdue: 'متأخرة', cancelled: 'ملغاة' };
  function invStatusLabel(st) { return INV_STATUS_AR[st] || 'مسودة'; }
  function projectTitle(p) { return p ? (pick(p.title, 'ar') || pick(p.title, 'en') || p.slug || '—') : '—'; }
  function projectById(id) { return state.projects.find(p => String(p.id) === String(id)); }
  function nextInvoiceNumber() {
    const prefix = (state.settings && state.settings.invoice_prefix) || 'INV';
    const year = new Date().getFullYear();
    let max = 0;
    state.invoices.forEach(inv => { const m = String(inv.number || '').match(/(\d+)\s*$/); if (m) max = Math.max(max, parseInt(m[1], 10) || 0); });
    let n = max + 1;
    let candidate = `${prefix}-${year}-${String(n).padStart(3, '0')}`;
    while (state.invoices.some(i => i.number === candidate)) { n++; candidate = `${prefix}-${year}-${String(n).padStart(3, '0')}`; }
    return candidate;
  }
  function methodLabel(m) { return ({ bank: 'تحويل بنكي', cash: 'نقدًا', card: 'بطاقة', paypal: 'PayPal', wise: 'Wise', other: 'أخرى' })[m] || 'أخرى'; }

  async function loadFinance() {
    try {
      const [invoices, payments, tokens, updates, files, msgs] = await Promise.all([
        DB.getInvoices ? DB.getInvoices().catch(e => { state.loadErrors.invoices = e.message || String(e); return []; }) : Promise.resolve([]),
        DB.getPayments ? DB.getPayments().catch(e => { state.loadErrors.payments = e.message || String(e); return []; }) : Promise.resolve([]),
        DB.getPortalTokens ? DB.getPortalTokens().catch(e => { state.loadErrors.portal_tokens = e.message || String(e); return []; }) : Promise.resolve([]),
        DB.getAll('project_updates', { publishedOnly: false, orderBy: 'update_date', asc: false }).catch(e => { state.loadErrors.project_updates = e.message || String(e); return []; }),
        DB.getAll('project_files', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(e => { state.loadErrors.project_files = e.message || String(e); return []; }),
        DB.getAll('project_messages', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(e => { state.loadErrors.project_messages = e.message || String(e); return []; }),
      ]);
      state.invoices = Array.isArray(invoices) ? invoices : [];
      state.payments = Array.isArray(payments) ? payments : [];
      state.portalTokens = Array.isArray(tokens) ? tokens : [];
      state.trackingUpdates = Array.isArray(updates) ? updates : [];
      state.trackingFiles = Array.isArray(files) ? files : [];
      state.trackingMessages = Array.isArray(msgs) ? msgs : [];
    } catch (e) { console.warn('Finance load:', e); state.invoices = []; state.payments = []; state.portalTokens = []; state.trackingUpdates = []; state.trackingFiles = []; state.trackingMessages = []; }
    const loadErrs = Object.entries(state.loadErrors || {}).filter(([,v]) => v);
    if (loadErrs.length) showGlobalStatus('error', '⚠ تعذّر تحميل بعض بيانات لوحة التحكم. قد تكون القوائم الفارغة غير مكتملة — تحقق من تحديثات قاعدة البيانات وسياسات الأمان.');
    renderFinanceOverview();
    renderInvoicesTable();
    renderPaymentsTable();
    const unpaid = state.invoices.filter(i => invRemaining(i) > 0 && invDerivedStatus(i) !== 'cancelled').length;
    const badge = document.getElementById('finBadge');
    if (badge) { badge.style.display = unpaid > 0 ? 'inline-flex' : 'none'; badge.textContent = String(unpaid); }
    renderDaily();
    renderTrackingInbox();
    try { renderClientWorkspace(); } catch {}
  }
  function renderTrackingInbox() {
    const msgBox = document.getElementById('finTrackingMessages');
    if (msgBox) {
      const msgs = [...(state.trackingMessages || [])].sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
      msgBox.innerHTML = msgs.length ? msgs.map(m => {
        const proj = state.projects.find(p => String(p.id) === String(m.project_id));
        return `<div class="track-manager-item" style="margin-bottom:8px;flex-direction:column;align-items:flex-start;">
          <span class="track-item-main"><span class="pill ${m.author_role === 'client' ? 'warn' : 'ok'}">${esc(TRACKING_KINDS[m.kind] || 'رسالة')}</span><strong>${esc(proj ? projectTitle(proj) : 'مشروع')}</strong><span class="muted">${esc(m.author_role === 'client' ? 'العميل' : 'المطور')} · ${esc(fmtDate(m.created_at))}</span></span>
          <div style="margin:6px 0;white-space:pre-wrap;">${esc(m.body || '')}</div>
          ${cwVal(m, 'attachment_url') && cwIsUrl(cwVal(m, 'attachment_url')) ? `<div style="margin:4px 0;"><a href="${esc(cwVal(m, 'attachment_url'))}" target="_blank" rel="noopener">فتح مرفق الرسالة${cwVal(m, 'attachment_name') ? ' — ' + esc(cwVal(m, 'attachment_name')) : ''}</a>${cwVal(m, 'attachment_size') ? ' <span class="muted">(' + esc(Math.max(1, Math.round(Number(cwVal(m, 'attachment_size')) / 1024))) + ' كيلوبايت)</span>' : ''}</div>` : ''}
          <div class="cw-meta">
            ${m.author_role === 'client' ? `<span>${cwVal(m, 'read_by_admin_at') ? '✓ مقروءة — ' + esc(fmtDate(cwVal(m, 'read_by_admin_at'))) : '● غير مقروءة'}</span>` : ''}
            ${m.author_role === 'admin' && cwVal(m, 'read_by_client_at') ? `<span>✓ قرأها العميل — ${esc(fmtDate(cwVal(m, 'read_by_client_at')))}</span>` : ''}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${m.author_role === 'client' ? `<button type="button" class="btn btn-primary btn-sm" data-reply-msg="${esc(m.id)}">رد المطور</button>` : ''}
          ${m.author_role === 'client' && !cwVal(m, 'read_by_admin_at') ? `<button type="button" class="btn btn-outline btn-sm" data-read-msg="${esc(m.id)}">تعليم كمقروءة</button>` : ''}
          </div>
        </div>`;
      }).join('') : '<p class="muted">لا توجد رسائل بعد.</p>';
      msgBox.querySelectorAll('[data-reply-msg]').forEach(b => b.addEventListener('click', async () => {
        if (blockIfPreview('projects')) return;
        const m = (state.trackingMessages || []).find(x => String(x.id) === String(b.dataset.replyMsg));
        if (!m) return;
        const body = await promptDialog('اكتب رد المطور للعميل:', 'رد المطور');
        if (!body) return;
        try {
          const replyRow = await DB.upsert('project_messages', { project_id: m.project_id, author_role: 'admin', kind: 'reply', body });
          await cwNotifyClient(m.project_id, 'رد جديد من فريق المشروع', body.slice(0, 180), 'project_messages', replyRow && replyRow.id);
          await cwAudit(m.project_id, 'support_reply', 'project_messages', replyRow && replyRow.id, { title: 'رد على رسالة عميل' });
          await loadFinance();
          showGlobalStatus('success', 'تم إرسال الرد.');
        } catch (err) { showGlobalStatus('error', err.message || err); }
      }));
      msgBox.querySelectorAll('[data-read-msg]').forEach(b => b.addEventListener('click', async () => {
        const m = (state.trackingMessages || []).find(x => String(x.id) === String(b.dataset.readMsg));
        if (!m) return;
        try {
          await DB.update('project_messages', m.id, { read_by_admin_at: new Date().toISOString() });
          m.read_by_admin_at = new Date().toISOString();
          renderTrackingInbox();
          showGlobalStatus('success', 'تم تعليم الرسالة كمقروءة.');
        } catch (err) {
          showGlobalStatus('error', 'تعذّر تعليم الرسالة كمقروءة. قد يلزم تنفيذ تحديث مساحة العميل في قاعدة البيانات أولًا.');
        }
      }));
    }
    const delBox = document.getElementById('finTrackingDeliveries');
    if (delBox) {
      const list = state.projects.filter(p => p.delivery_confirmed_at);
      delBox.innerHTML = list.length ? list.map(p => `<div class="track-manager-item" style="margin-bottom:6px;">
        <span class="track-item-main"><span class="pill ok">✓ أكّد العميل الاستلام</span><strong>${esc(projectTitle(p))}</strong><span class="muted">${esc(fmtDate(p.delivery_confirmed_at))}</span></span>
      </div>`).join('') : '<p class="muted">لم يؤكّد أي عميل الاستلام بعد.</p>';
    }
  }
  function switchFinTab(tab) {
    state.finTab = tab;
    $$('#financeTabs button').forEach(b => b.classList.toggle('active', b.dataset.finTab === tab));
    ['overview', 'invoices', 'payments', 'tracking'].forEach(tn => { const el = document.getElementById('fin-' + tn); if (el) el.classList.toggle('hidden', tn !== tab); });
    if (tab === 'overview') renderFinanceOverview();
    if (tab === 'invoices') renderInvoicesTable();
    if (tab === 'payments') renderPaymentsTable();
    if (tab === 'tracking') renderTrackingInbox();
  }
  function renderFinanceOverview() {
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    const cur = (state.settings && state.settings.default_currency) || 'DZD';
    const totalIncome = state.payments.reduce((s, p) => s + Number(p.amount || 0), 0);
    const now = new Date();
    const monthIncome = state.payments.filter(p => { const d = new Date(p.paid_at || p.created_at); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); }).reduce((s, p) => s + Number(p.amount || 0), 0);
    const outstanding = state.invoices.filter(i => invDerivedStatus(i) !== 'cancelled').reduce((s, i) => s + invRemaining(i), 0);
    const activeProjects = state.projects.filter(p => !isProjectCompleted(p)).length;
    set('finTotalIncome', fmtMoney(totalIncome, cur));
    set('finMonthIncome', fmtMoney(monthIncome, cur));
    set('finOutstanding', fmtMoney(outstanding, cur));
    set('finPipeline', String(activeProjects));
    const chart = document.getElementById('finChart');
    if (chart) {
      const buckets = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const sum = state.payments.filter(p => { const pd = new Date(p.paid_at || p.created_at); return `${pd.getFullYear()}-${String(pd.getMonth() + 1).padStart(2, '0')}` === key; }).reduce((s, p) => s + Number(p.amount || 0), 0);
        buckets.push({ key, sum, label: d.toLocaleDateString('ar-DZ', { month: 'short' }) });
      }
      const max = Math.max(...buckets.map(b => b.sum), 1);
      chart.innerHTML = buckets.map(b => `<div class="fin-bar-wrap"><div class="fin-bar-val">${b.sum ? fmtMoney(b.sum, cur) : ''}</div><div class="fin-bar" style="height:${Math.max((b.sum / max) * 100, b.sum ? 4 : 1.5)}%"></div><div class="fin-bar-label">${esc(b.label)}</div></div>`).join('');
    }
    const unpaidEl = document.getElementById('finUnpaid');
    if (unpaidEl) {
      const list = state.invoices.filter(i => invRemaining(i) > 0 && invDerivedStatus(i) !== 'cancelled').sort((a, b) => new Date(a.due_at || 8640000000000000) - new Date(b.due_at || 8640000000000000)).slice(0, 8);
      unpaidEl.innerHTML = list.length ? list.map(inv => `<div class="row-check-line" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid var(--border);"><strong>${esc(inv.number || '')}</strong><span>${esc(inv.client_name || '')}</span><span class="muted">${esc(projectTitle(projectById(inv.project_id)))}</span><span style="margin-inline-start:auto;">المتبقي: <strong>${esc(fmtMoney(invRemaining(inv), inv.currency || cur))}</strong></span><span class="muted">الاستحقاق: ${esc(fmtDateOnly(inv.due_at))}</span><button class="btn-icon" data-fin-pay="${esc(inv.id)}">تسجيل دفعة</button><button class="btn-icon" data-fin-print="${esc(inv.id)}">تحميل PDF</button></div>`).join('') : `<p class="muted">لا توجد فواتير مستحقة غير مدفوعة.</p>`;
      unpaidEl.querySelectorAll('[data-fin-pay]').forEach(b => b.addEventListener('click', () => openPaymentModal(null, b.dataset.finPay)));
      unpaidEl.querySelectorAll('[data-fin-print]').forEach(b => b.addEventListener('click', () => { const inv = state.invoices.find(x => String(x.id) === String(b.dataset.finPrint)); if (inv) printInvoice(inv); }));
    }
    const recentEl = document.getElementById('finRecent');
    if (recentEl) {
      const list = [...state.payments].sort((a, b) => new Date(b.paid_at || b.created_at) - new Date(a.paid_at || a.created_at)).slice(0, 6);
      recentEl.innerHTML = list.length ? list.map(p => { const inv = state.invoices.find(x => String(x.id) === String(p.invoice_id)); return `<div style="display:flex;gap:10px;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid var(--border);"><strong>${esc(fmtMoney(p.amount, p.currency || cur))}</strong><span>${esc(methodLabel(p.method))}</span><span class="muted">${esc(inv ? inv.number : '')} · ${esc(inv ? (inv.client_name || '') : '')}</span><span class="muted" style="margin-inline-start:auto;">${esc(fmtDateOnly(p.paid_at || p.created_at))}</span></div>`; }).join('') : `<p class="muted">لا توجد مدفوعات مسجلة بعد.</p>`;
    }
    translateStatic(document.body);
  }
  function renderInvoicesTable() {
    const tb = document.getElementById('invoicesTbody'); if (!tb) return;
    const f = state.filters.invoices || { q: '', status: '' };
    const list = state.invoices.filter(inv => {
      const st = invDerivedStatus(inv);
      if (f.status && st !== f.status) return false;
      const proj = projectById(inv.project_id);
      return matchesQuery(inv, f.q, ['number', 'client_name', 'client_email', x => projectTitle(proj)]);
    });
    if (!list.length) { tb.innerHTML = `<tr><td colspan="9" class="muted">${state.invoices.length ? 'لا توجد فواتير تطابق البحث أو الفلتر.' : 'لا توجد فواتير بعد. أنشئ أول فاتورة.'}</td></tr>`; return; }
    tb.innerHTML = list.map(inv => {
      const st = invDerivedStatus(inv);
      const pillCls = st === 'paid' ? 'ok' : (st === 'overdue' || st === 'partially_paid') ? 'warn' : st === 'cancelled' ? 'no' : '';
      return `<tr>
        <td><strong>${esc(inv.number || '')}</strong></td>
        <td class="title-cell"><strong>${esc(inv.client_name || '-')}</strong>${inv.client_email ? `<small dir="ltr">${esc(inv.client_email)}</small>` : ''}</td>
        <td>${esc(projectTitle(projectById(inv.project_id)))}</td>
        <td>${esc(fmtMoney(invTotal(inv), inv.currency))}</td>
        <td>${esc(fmtMoney(invPaid(inv), inv.currency))}</td>
        <td><strong>${esc(fmtMoney(invRemaining(inv), inv.currency))}</strong></td>
        <td><span class="pill ${pillCls}">${esc(invStatusLabel(st))}</span></td>
        <td>${esc(fmtDateOnly(inv.due_at))}</td>
        <td class="actions">${cwVal(inv, 'payment_link') && cwIsUrl(cwVal(inv, 'payment_link')) ? `<a class="btn-icon" href="${esc(cwVal(inv, 'payment_link'))}" target="_blank" rel="noopener">رابط الدفع</a>` : ''}<button class="btn-icon" data-inv-pay="${esc(inv.id)}">تسجيل دفعة</button><button class="btn-icon" data-inv-print="${esc(inv.id)}">تحميل PDF</button><button class="btn-icon" data-inv-edit="${esc(inv.id)}">تعديل</button><button class="btn-icon danger" data-inv-del="${esc(inv.id)}">حذف</button></td>
      </tr>`;
    }).join('');
    tb.querySelectorAll('[data-inv-pay]').forEach(b => b.addEventListener('click', () => openPaymentModal(null, b.dataset.invPay)));
    tb.querySelectorAll('[data-inv-print]').forEach(b => b.addEventListener('click', () => { const inv = state.invoices.find(x => String(x.id) === String(b.dataset.invPrint)); if (inv) printInvoice(inv); }));
    tb.querySelectorAll('[data-inv-edit]').forEach(b => b.addEventListener('click', () => { const inv = state.invoices.find(x => String(x.id) === String(b.dataset.invEdit)); if (inv) openInvoiceModal(inv); }));
    tb.querySelectorAll('[data-inv-del]').forEach(b => b.addEventListener('click', () => deleteInvoice(b.dataset.invDel)));
    translateStatic(document.body);
  }
  function renderPaymentsTable() {
    const tb = document.getElementById('paymentsTbody'); if (!tb) return;
    const f = state.filters.payments || { q: '' };
    const list = state.payments.filter(p => {
      const inv = state.invoices.find(x => String(x.id) === String(p.invoice_id));
      return matchesQuery(p, f.q, ['reference', 'method', 'note', x => inv ? inv.number : '', x => inv ? inv.client_name : '', x => projectTitle(projectById(p.project_id || (inv && inv.project_id)))]);
    }).sort((a, b) => new Date(b.paid_at || b.created_at) - new Date(a.paid_at || a.created_at));
    if (!list.length) { tb.innerHTML = `<tr><td colspan="7" class="muted">${state.payments.length ? 'لا توجد مدفوعات تطابق البحث.' : 'لا توجد مدفوعات بعد.'}</td></tr>`; return; }
    tb.innerHTML = list.map(p => {
      const inv = state.invoices.find(x => String(x.id) === String(p.invoice_id));
      return `<tr>
        <td>${esc(fmtDateOnly(p.paid_at || p.created_at))}</td>
        <td><strong>${esc(inv ? inv.number : '-')}</strong></td>
        <td class="title-cell"><strong>${esc(inv ? (inv.client_name || '-') : '-')}</strong><small>${esc(projectTitle(projectById(p.project_id || (inv && inv.project_id))))}</small></td>
        <td><span class="pill">${esc(p.method || 'bank')}</span></td>
        <td><strong>${esc(fmtMoney(p.amount, p.currency))}</strong></td>
        <td>${esc(p.reference || '')}</td>
        <td class="actions"><button class="btn-icon" data-pay-edit="${esc(p.id)}">تعديل</button><button class="btn-icon danger" data-pay-del="${esc(p.id)}">حذف</button></td>
      </tr>`;
    }).join('');
    tb.querySelectorAll('[data-pay-edit]').forEach(b => b.addEventListener('click', () => { const p = state.payments.find(x => String(x.id) === String(b.dataset.payEdit)); if (p) openPaymentModal(p); }));
    tb.querySelectorAll('[data-pay-del]').forEach(b => b.addEventListener('click', () => deletePayment(b.dataset.payDel)));
    translateStatic(document.body);
  }
  async function recalcInvoiceStatus(invoiceId) {
    if (!invoiceId) return;
    const inv = state.invoices.find(x => String(x.id) === String(invoiceId)); if (!inv) return;
    if (inv.status === 'cancelled') return;
    const total = invTotal(inv), paid = state.payments.filter(p => String(p.invoice_id) === String(invoiceId)).reduce((s, p) => s + Number(p.amount || 0), 0);
    let next = inv.status || 'draft';
    if (total > 0 && paid >= total - 0.001) next = 'paid';
    else if (paid > 0) next = 'partially_paid';
    else if (next === 'paid' || next === 'partially_paid') next = 'sent';
    if (next !== inv.status) { try { await DB.update('invoices', inv.id, { status: next }); inv.status = next; } catch (e) { console.warn(e); } }
  }
  async function deleteInvoice(id) {
    const inv = state.invoices.find(x => String(x.id) === String(id));
    if (!(await confirmDialog(`حذف الفاتورة «${inv ? inv.number : id}»؟ ستُحذف مدفوعاتها أيضًا. لا يمكن التراجع عن هذا الإجراء.`, 'حذف الفاتورة'))) return;
    try { await DB.remove('invoices', id); showGlobalStatus('success', 'تم حذف الفاتورة.'); await loadFinance(); }
    catch (e) { showGlobalStatus('error', 'فشل الحذف. ' + (e.message || e)); }
  }
  async function deletePayment(id) {
    const p = state.payments.find(x => String(x.id) === String(id));
    if (!(await confirmDialog('حذف سجل الدفعة هذا؟ ستُحدّث إجماليات المدخول.', 'حذف الدفعة'))) return;
    try { await DB.remove('payments', id); if (p) await recalcInvoiceStatus(p.invoice_id); showGlobalStatus('success', 'تم حذف الدفعة.'); await loadFinance(); }
    catch (e) { showGlobalStatus('error', 'فشل الحذف. ' + (e.message || e)); }
  }
  // 12 fixed service rows — no preset prices (price is set per project), qty = 1, no tax.
  const INVOICE_SERVICES = [
    { id: 'requirements', label: { ar: 'تحليل المتطلبات', en: 'Requirements Analysis', fr: 'Analyse des besoins' }, desc: { ar: 'دراسة احتياجات العميل وتحديد متطلبات المشروع', en: 'Study client needs and define project requirements', fr: 'Étudier les besoins du client et définir les exigences du projet' } },
    { id: 'ui_ux', label: { ar: 'تصميم واجهة وتجربة المستخدم', en: 'UI/UX Design', fr: 'Design UI/UX' }, desc: { ar: 'تصميم واجهات وتجربة المستخدم', en: 'Designing user interfaces and user experience', fr: 'Conception des interfaces et de l’expérience utilisateur' } },
    { id: 'frontend', label: { ar: 'تطوير الواجهات الأمامية', en: 'Frontend Development', fr: 'Développement Frontend' }, desc: { ar: 'برمجة وتطوير الواجهات الأمامية', en: 'Programming and developing front-end interfaces', fr: 'Programmation et développement des interfaces front-end' } },
    { id: 'backend', label: { ar: 'تطوير الخادم الخلفي', en: 'Backend Development', fr: 'Développement Backend' }, desc: { ar: 'برمجة الخادم والمنطق البرمجي', en: 'Server-side programming and business logic', fr: 'Programmation serveur et logique métier' } },
    { id: 'database', label: { ar: 'تطوير قاعدة البيانات', en: 'Database Development', fr: 'Développement Base de Données' }, desc: { ar: 'تصميم وإنشاء قاعدة البيانات', en: 'Designing and creating the database', fr: 'Conception et création de la base de données' } },
    { id: 'auth', label: { ar: 'نظام المصادقة', en: 'Authentication System', fr: 'Système d’authentification' }, desc: { ar: 'تطوير نظام تسجيل الدخول وإدارة المستخدمين', en: 'Developing login and user management', fr: 'Développement de la connexion et de la gestion des utilisateurs' } },
    { id: 'api', label: { ar: 'ربط واجهات البرمجة', en: 'API Integration', fr: 'Intégration API' }, desc: { ar: 'ربط الخدمات وواجهات البرمجة', en: 'Integrating services and APIs', fr: 'Connexion des services et interfaces API' } },
    { id: 'admin_dashboard', label: { ar: 'لوحة تحكم الإدارة', en: 'Admin Dashboard', fr: 'Tableau de bord Admin' }, desc: { ar: 'تطوير لوحة تحكم الإدارة', en: 'Developing the administration dashboard', fr: 'Développement du tableau de bord d’administration' } },
    { id: 'testing', label: { ar: 'الاختبار وإصلاح الأخطاء', en: 'Testing & Debugging', fr: 'Tests & Débogage' }, desc: { ar: 'اختبار المشروع وإصلاح الأخطاء', en: 'Testing the project and fixing bugs', fr: 'Test du projet et correction des bugs' } },
    { id: 'deployment', label: { ar: 'النشر على الخادم', en: 'Deployment', fr: 'Déploiement' }, desc: { ar: 'رفع المشروع ونشره على الخادم', en: 'Uploading and deploying the project to the server', fr: 'Mise en ligne et déploiement du projet sur le serveur' } },
    { id: 'responsive', label: { ar: 'تصميم متجاوب', en: 'Responsive Design', fr: 'Design Responsive' }, desc: { ar: 'تكييف التصميم مع الهواتف والأجهزة المختلفة', en: 'Adapting the design to phones and other devices', fr: 'Adaptation du design aux téléphones et autres appareils' } },
    { id: 'maintenance', label: { ar: 'الصيانة', en: 'Maintenance', fr: 'Maintenance' }, desc: { ar: 'صيانة المشروع', en: 'Project maintenance', fr: 'Maintenance du projet' } },
  ];
  const defaultInvoiceItems = () => INVOICE_SERVICES.map(s => ({
    service_id: s.id,
    description: pick(s.desc, state.adminLang),
    qty: 1,
    price: 0
  }));

  function openInvoiceModal(inv, presetProjectId) {
    const isEdit = !!inv;
    const curDef = (state.settings && state.settings.default_currency) || 'DZD';
    const initInv = inv || {};
    const presetProj = presetProjectId ? projectById(presetProjectId) : null;
    if (presetProjectId && !presetProj) console.warn('[Invoice] project not found for presetProjectId:', presetProjectId);
    const savedItems = invItems(inv);
    const items0 = savedItems.length
      ? INVOICE_SERVICES.map(s => {
          const found = savedItems.find(it => it.service_id === s.id);
          return found ? { ...found, qty: 1, description: found.description || pick(s.desc, state.adminLang), price: Number(found.price ?? found.unit_price ?? 0) }
                       : { service_id: s.id, description: pick(s.desc, state.adminLang), qty: 1, price: 0 };
        }).concat(savedItems.filter(it => !INVOICE_SERVICES.some(s => s.id === it.service_id)))
      : defaultInvoiceItems();

    const itemRow = (it) => {
      const service = INVOICE_SERVICES.find(s => s.id === it.service_id);
      const label = service ? pick(service.label, state.adminLang) : 'خدمة إضافية';
      const desc = it.description || (service ? pick(service.desc, state.adminLang) : '');
      return `<div class="invoice-item-row" data-service-id="${esc(it.service_id || '')}">
        <span class="it-label">${esc(label)}</span>
        <input type="hidden" class="it-service" value="${esc(it.service_id || '')}">
        <input class="input it-desc" value="${esc(desc)}" placeholder="وصف الخدمة" style="flex:1;" dir="rtl">
        <input class="input it-qty" type="number" step="1" min="1" value="1" readonly title="الكمية ثابتة = 1" style="width:64px;">
        <input class="input it-price" type="number" step="0.01" min="0" value="${it.price ? esc(it.price) : ''}" placeholder="السعر" style="width:120px;">
      </div>`;
    };

    openModal(isEdit ? 'Edit invoice' : 'New invoice', `
      <div class="form-grid">
        <div class="field"><label>المشروع</label><select class="input" id="inv_project"><option value="">— بدون مشروع (عميل يدوي) —</option>${state.projects.map(p => `<option value="${esc(p.id)}" ${String(initInv.project_id || presetProjectId || '') === String(p.id) ? 'selected' : ''}>${esc(projectTitle(p))}${p.client_name ? ' — ' + esc(p.client_name) : ''}</option>`).join('')}</select></div>
        <div class="field"><label>رقم الفاتورة</label><input class="input" id="inv_number" value="${esc(initInv.number || nextInvoiceNumber())}"></div>
        <div class="field"><label>اسم العميل</label><input class="input" id="inv_client_name" value="${esc(initInv.client_name || (presetProj ? presetProj.client_name : ''))}"></div>
        <div class="field"><label>بريد العميل</label><input class="input" id="inv_client_email" type="email" value="${esc(initInv.client_email || (presetProj ? presetProj.client_email : ''))}"></div>
        <div class="field"><label>العملة</label><select class="input" id="inv_currency">${currencyOptionsHtml(initInv.currency || (presetProj && presetProj.currency) || curDef)}</select></div>
        <div class="field"><label>حالة الفاتورة</label><select class="input" id="inv_status">${Object.entries(INV_STATUS_AR).map(([v, l]) => `<option value="${v}" ${(initInv.status || 'draft') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label>تاريخ الإصدار</label><input class="input" id="inv_issued" type="date" value="${esc((initInv.issued_at || todayISO()).slice(0, 10))}"></div>
        <div class="field"><label>تاريخ الاستحقاق</label><input class="input" id="inv_due" type="date" value="${esc((initInv.due_at || '').slice(0, 10))}"></div>
        <div class="field full"><label>رابط دفع الفاتورة (يظهر للعميل في مساحته)</label><input class="input" id="inv_payment_link" dir="ltr" placeholder="https://…" value="${esc(cwVal(initInv, 'payment_link') || '')}"></div>
        <div class="field full"><label>ملاحظات</label><textarea class="textarea" id="inv_notes" rows="2">${esc(initInv.notes || '')}</textarea></div>
      </div>
      <div style="margin-top:14px;">
        <strong>الخدمات (12 صفاً — الكمية 1، يُحدّد السعر لكل مشروع، دون ضريبة)</strong>
        <div id="inv_items_rows" style="margin-top:10px;">${items0.map(itemRow).join('')}</div>
        <div id="inv_totals_preview" class="muted" style="margin-top:10px; font-size:14px;"></div>
      </div>
      <div id="inv_status_box" class="form-status"></div>
    `, `<button class="btn btn-outline" id="inv_cancel">إلغاء</button><button class="btn btn-primary" id="inv_save">${isEdit ? 'حفظ التغييرات' : 'إنشاء الفاتورة'}</button>`);
    if (!state.user) {
      const box = document.getElementById('inv_status_box');
      if (box) { box.className = 'form-status show error'; box.textContent = tUI('Sign in required. Please sign in again to create or edit invoices.'); }
    } else if (!canWrite()) {
      const box = document.getElementById('inv_status_box');
      if (box) { box.className = 'form-status show error'; box.textContent = tUI('Supabase is not configured. Set js/config.js first.'); }
    }
    const updTotals = () => {
      const items = $$('#inv_items_rows .invoice-item-row').map(r => ({ qty: 1, price: Number(r.querySelector('.it-price').value || 0) }));
      const total = items.reduce((s, it) => s + it.qty * it.price, 0);
      const cur = val('inv_currency') || curDef;
      const el = document.getElementById('inv_totals_preview');
      if (el) el.innerHTML = `${esc(tUI('Total'))}: <strong>${esc(fmtMoney(total, cur))}</strong>`;
      return { total };
    };
    const wrap = document.getElementById('inv_items_rows');
    if (wrap) wrap.addEventListener('input', updTotals);
    const curEl = document.getElementById('inv_currency'); if (curEl) curEl.addEventListener('change', updTotals);
    const projSel = document.getElementById('inv_project');
    if (projSel) projSel.addEventListener('change', () => {
      const p = projectById(projSel.value); if (!p) return;
      const setV = (id, v) => { const el = document.getElementById(id); if (el && v) el.value = v; };
      // Client info lives in invoices only — never auto-fills prices.
      setV('inv_client_name', p.client_name); setV('inv_client_email', p.client_email);
      if (p.currency) { const c = document.getElementById('inv_currency'); if (c) c.value = p.currency; }
      updTotals();
    });
    updTotals();
    const collectInvoicePayload = () => {
      const items = $$('#inv_items_rows .invoice-item-row').map(r => ({
        service_id: r.querySelector('.it-service').value,
        description: r.querySelector('.it-desc').value.trim(),
        qty: 1,
        price: Number(r.querySelector('.it-price').value || 0),
      })).filter(it => it.price > 0);
      const total = Math.round(items.reduce((s, it) => s + it.price, 0) * 100) / 100;
      return {
        number: val('inv_number').trim(),
        project_id: val('inv_project') || null,
        client_name: val('inv_client_name').trim(),
        client_email: val('inv_client_email').trim(),
        items,
        amount: total,
        total_amount: total,
        currency: val('inv_currency') || curDef,
        status: val('inv_status') || 'draft',
        issued_at: val('inv_issued') || todayISO(),
        due_at: val('inv_due') || null,
        notes: val('inv_notes').trim(),
        ...(val('inv_payment_link').trim() || cwVal(initInv, 'payment_link')
          ? { payment_link: val('inv_payment_link').trim() } : {}),
      };
    };
    modalAutoSaver = createModalAutoSave({
      table: 'invoices',
      item: inv || null,
      collect: collectInvoicePayload,
      validate: (payload) => {
        if (!payload.number) return 'رقم الفاتورة مطلوب.';
        if (!payload.client_name && !payload.project_id) return tUI('Client name or project is required.');
        if (state.invoices.some(i => i.number === payload.number && String(i.id) !== String((inv && inv.id) || (modalAutoSaver && modalAutoSaver.id) || ''))) return 'رقم الفاتورة موجود مسبقًا.';
        if (payload.client_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.client_email)) return 'بريد العميل غير صحيح.';
        if (payload.items.some(it => !Number.isFinite(it.price) || it.price < 0)) return 'لا يمكن أن تكون أسعار البنود سالبة.';
        if (payload.due_at && payload.issued_at && payload.due_at < payload.issued_at) return 'لا يمكن أن يكون تاريخ الاستحقاق قبل تاريخ الإصدار.';
        if (payload.payment_link && !cwIsUrl(payload.payment_link)) return 'رابط دفع الفاتورة غير صحيح. يجب أن يبدأ بـ https://';
        return null;
      },
      minimum: () => !!(val('inv_number').trim() && (val('inv_client_name').trim() || val('inv_project'))),
      createHint: tUI('Enter a client name or pick a project to create and save the invoice automatically.'),
      reload: loadFinance,
      statusId: 'inv_status_box',
      onCreated: () => { const b = document.getElementById('inv_save'); if (b) b.textContent = tUI('Save now'); },
      afterSave: async (_payload, id) => { if (id) await recalcInvoiceStatus(id); },
    });
    modalAutoSaver.bind();
    const cancelBtn = document.getElementById('inv_cancel'); if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    const saveBtn = document.getElementById('inv_save');
    if (saveBtn) saveBtn.addEventListener('click', async () => { modalAutoSaver.onChange(); await modalAutoSaver.flushNow(); });
  }
  function openPaymentModal(payment, presetInvoiceId) {
    const isEdit = !!payment;
    const curDef = (state.settings && state.settings.default_currency) || 'DZD';
    const presetInv = presetInvoiceId ? state.invoices.find(x => String(x.id) === String(presetInvoiceId)) : null;
    const initPay = payment || {};
    const methods = [['bank', 'تحويل بنكي'], ['cash', 'نقدًا'], ['card', 'بطاقة'], ['paypal', 'PayPal'], ['wise', 'Wise'], ['other', 'أخرى']];
    openModal(isEdit ? 'Edit payment' : 'Record payment', `
      <div class="form-grid">
        <div class="field full"><label>الفاتورة</label><select class="input" id="pay_invoice"><option value="">— اختر فاتورة —</option>${state.invoices.map(inv => `<option value="${esc(inv.id)}" ${String(initPay.invoice_id || presetInvoiceId || '') === String(inv.id) ? 'selected' : ''}>${esc(inv.number || '')} — ${esc(inv.client_name || '')} — ${esc(projectTitle(projectById(inv.project_id)))} (المتبقي ${esc(fmtMoney(invRemaining(inv), inv.currency))})</option>`).join('')}</select></div>
        <div class="field"><label>المبلغ</label><input class="input" id="pay_amount" type="number" step="0.01" min="0" value="${esc(initPay.amount ?? (presetInv ? invRemaining(presetInv) : ''))}"></div>
        <div class="field"><label>العملة</label><select class="input" id="pay_currency">${currencyOptionsHtml(initPay.currency || (presetInv && presetInv.currency) || curDef)}</select></div>
        <div class="field"><label>تاريخ الدفع</label><input class="input" id="pay_paid_at" type="date" value="${esc((initPay.paid_at || todayISO()).slice(0, 10))}"></div>
        <div class="field"><label>طريقة الدفع</label><select class="input" id="pay_method">${methods.map(([v, l]) => `<option value="${v}" ${(initPay.method || 'bank') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label>المرجع</label><input class="input" id="pay_reference" value="${esc(initPay.reference || '')}" placeholder="مرجع العملية أو الإيصال"></div>
        <div class="field full"><label>ملاحظة</label><input class="input" id="pay_note" value="${esc(initPay.note || '')}"></div>
      </div>
      <div id="pay_status_box" class="form-status"></div>
    `, `<button class="btn btn-outline" id="pay_cancel">إلغاء</button><button class="btn btn-primary" id="pay_save">${isEdit ? 'حفظ التغييرات' : 'تسجيل الدفعة'}</button>`);
    const invSel = document.getElementById('pay_invoice');
    if (invSel) invSel.addEventListener('change', (e) => {
      const inv = state.invoices.find(x => String(x.id) === String(invSel.value)); if (!inv) return;
      const amt = document.getElementById('pay_amount'); if (amt && !isEdit) amt.value = invRemaining(inv);
      const cur = document.getElementById('pay_currency'); if (cur && inv.currency) cur.value = inv.currency;
      // Choosing an invoice only pre-fills the remaining balance. Do not record a
      // payment until the user edits a field (amount, date, method, note...) or clicks Save now.
      if (!isEdit) e.stopPropagation();
    });
    const originalInvoiceId = initPay.invoice_id || null;
    modalAutoSaver = createModalAutoSave({
      table: 'payments',
      item: payment || null,
      collect: () => ({
        invoice_id: val('pay_invoice'),
        project_id: (() => { const inv = state.invoices.find(x => String(x.id) === String(val('pay_invoice'))); return inv ? (inv.project_id || null) : null; })(),
        amount: Number(val('pay_amount') || 0),
        currency: val('pay_currency') || curDef,
        paid_at: val('pay_paid_at') || todayISO(),
        method: val('pay_method') || 'bank',
        reference: val('pay_reference').trim(),
        note: val('pay_note').trim(),
      }),
      validate: (payload) => {
        if (!payload.invoice_id) return 'اختر فاتورة.';
        if (!(payload.amount > 0) || !Number.isFinite(payload.amount)) return 'يجب أن يكون المبلغ أكبر من صفر.';
        const inv = state.invoices.find(x => String(x.id) === String(payload.invoice_id));
        if (!inv) return 'اختر فاتورة.';
        if (invDerivedStatus(inv) === 'cancelled') return 'لا يمكن تسجيل دفعة على فاتورة ملغاة.';
        if (payload.currency !== (inv.currency || payload.currency)) return 'يجب أن تطابق عملة الدفعة عملة الفاتورة (' + currencyLabel(inv.currency || '') + ').';
        const own = payment && String(payment.invoice_id) === String(payload.invoice_id) ? Number(payment.amount || 0) : 0;
        if (payload.amount > invRemaining(inv) + own + 0.001) return 'المبلغ يتجاوز الرصيد المتبقي (' + fmtMoney(invRemaining(inv) + own, inv.currency) + ').';
        return null;
      },
      minimum: () => !!(val('pay_invoice') && Number(val('pay_amount') || 0) > 0),
      createHint: tUI('Select an invoice and enter an amount to record the payment automatically.'),
      reload: loadFinance,
      statusId: 'pay_status_box',
      onCreated: () => { const b = document.getElementById('pay_save'); if (b) b.textContent = tUI('Save now'); },
      afterSave: async (payload) => {
        const affected = new Set([payload.invoice_id, originalInvoiceId].filter(Boolean));
        for (const id of affected) await recalcInvoiceStatus(id);
        await loadFinance();
      },
    });
    modalAutoSaver.bind();
    document.getElementById('pay_cancel').addEventListener('click', closeModal);
    document.getElementById('pay_save').addEventListener('click', async () => {
      if (!modalAutoSaver) return;
      modalAutoSaver.onChange();
      await modalAutoSaver.flushNow();
    });
  }
  function invoicePrintHTML(inv) {
    const s = state.settings || {};
    const brand = pick(s.site_name, 'ar') || s.studio_name || s.owner_name || 'Red1 Studio';
    const cur = inv.currency || 'DZD';
    const proj = projectById(inv.project_id);
    const items = invItems(inv);
    const total = invTotal(inv);
    let logo = s.logo_url || 'assets/images/logo.png';
    if (!/^(data:|https?:|blob:)/i.test(logo)) {
      // Stored relative paths are site-root paths, not admin-folder paths.
      try { logo = new URL('/' + logo.replace(/^\/+/, ''), location.origin).href; } catch {}
    }
    const rows = items.length
      ? items.map((it, i) => `<tr${i % 2 ? ' style="background:#fafafa"' : ''}><td style="padding:11px 10px;border-bottom:1px solid #eee;">${esc(it.description || it.title || '')}</td><td style="padding:11px 10px;border-bottom:1px solid #eee;text-align:center;">${esc(it.qty ?? 1)}</td><td style="padding:11px 10px;border-bottom:1px solid #eee;text-align:end;">${esc(fmtMoney(it.price ?? it.unit_price ?? 0, cur))}</td><td style="padding:11px 10px;border-bottom:1px solid #eee;text-align:end;font-weight:700;">${esc(fmtMoney(Number(it.qty ?? 1) * Number(it.price ?? it.unit_price ?? 0), cur))}</td></tr>`).join('')
      : `<tr><td colspan="4" style="padding:11px 10px;border-bottom:1px solid #eee;">${esc(projectTitle(proj))}</td></tr>`;
    return `<div style="position:relative;overflow:hidden;font-family:'Playpen Sans Arabic',sans-serif;color:#111;padding-bottom:34px;">
      <div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;border-bottom:3px solid #D1001F;padding-bottom:18px;margin-bottom:24px;">
        <div style="display:flex;gap:14px;align-items:center;">
          <img src="${esc(logo)}" alt="" style="width:58px;height:58px;object-fit:contain;border-radius:12px;border:1px solid #eee;">
          <div><h1 style="margin:0;font-size:24px;letter-spacing:-.02em;">${esc(brand)}</h1>
            <div style="color:#666;font-size:12px;margin-top:4px;">${esc(s.email || '')}${s.whatsapp ? ' · ' + esc(s.whatsapp) : ''}</div>
            <div style="color:#999;font-size:12px;">${esc(pick(s.tagline, 'ar') || '')}</div></div>
        </div>
        <div style="text-align:end;">
          <div style="font-size:24px;font-weight:800;letter-spacing:-.02em;">${esc(tUI('Invoice'))}</div>
          <div style="font-size:15px;color:#D1001F;font-weight:700;margin-top:2px;">#${esc(inv.number || '')}</div>
          <div style="display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;background:#f3f4f6;color:#374151;font-size:12px;font-weight:700;">${esc(invStatusLabel(invDerivedStatus(inv)))}</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap;margin-bottom:24px;">
        <div style="flex:1;min-width:220px;background:#fafafa;border:1px solid #eee;border-radius:12px;padding:14px 16px;">
          <div style="font-size:11px;color:#999;margin-bottom:6px;">${esc(tUI('Client'))}</div>
          <div style="font-size:15px;font-weight:700;">${esc(inv.client_name || '—')}</div>
          <div style="font-size:13px;color:#666;">${esc(inv.client_email || '')}</div>
        </div>
        <div style="flex:1;min-width:220px;background:#fafafa;border:1px solid #eee;border-radius:12px;padding:14px 16px;">
          <div style="font-size:11px;color:#999;margin-bottom:6px;">${esc(tUI('Project'))}</div>
          <div style="font-size:15px;font-weight:700;">${esc(projectTitle(proj))}</div>
          <div style="font-size:13px;color:#666;">${esc(tUI('Date'))}: ${esc(fmtDateOnly(inv.issued_at))}${inv.due_at ? ' · ' + esc(tUI('Due')) + ': ' + esc(fmtDateOnly(inv.due_at)) : ''}</div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead><tr style="background:#111;color:#fff;"><th style="padding:11px 10px;text-align:start;">${esc(tUI('Description'))}</th><th style="padding:11px 10px;text-align:center;width:64px;">${esc(tUI('Qty'))}</th><th style="padding:11px 10px;text-align:end;width:120px;">${esc(tUI('Price'))}</th><th style="padding:11px 10px;text-align:end;width:130px;">${esc(tUI('Total'))}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="display:flex;justify-content:flex-end;margin-top:20px;">
        <div style="min-width:290px;font-size:14px;border:1px solid #eee;border-radius:12px;padding:14px 16px;">
          <div style="display:flex;justify-content:space-between;padding:10px 0;margin-top:6px;border-top:2px solid #111;font-weight:800;font-size:17px;"><span>${esc(tUI('Total'))}</span><span>${esc(fmtMoney(total, cur))}</span></div>
          <div style="display:flex;justify-content:space-between;padding:5px 0;color:#666;"><span>المدفوع</span><span>${esc(fmtMoney(invPaid(inv), cur))}</span></div>
          <div style="display:flex;justify-content:space-between;padding:5px 0;color:#D1001F;font-weight:800;"><span>${esc(tUI('Remaining'))}</span><span>${esc(fmtMoney(invRemaining(inv), cur))}</span></div>
        </div>
      </div>
      ${cwVal(inv, 'payment_link') ? `<div style="margin-top:20px;padding:14px 16px;border-inline-start:3px solid #D1001F;background:#fafafa;font-size:13px;color:#444;">رابط الدفع: <span dir="ltr">${esc(cwVal(inv, 'payment_link'))}</span></div>` : ''}
      ${inv.notes ? `<div style="margin-top:20px;padding:14px 16px;border-inline-start:3px solid #D1001F;background:#fafafa;font-size:13px;color:#444;">${esc(inv.notes)}</div>` : ''}
      <div style="margin-top:28px;border-top:1px solid #eee;padding-top:14px;display:flex;justify-content:space-between;gap:12px;font-size:11px;color:#999;">
        <span>${esc(brand)} — ${esc(pick(s.tagline, 'ar') || 'منتجات رقمية')}</span>
        <span>${esc(tUI('Invoice'))} ${esc(inv.number || '')}</span>
      </div>
      <div aria-label="ختم Red1 Studio" style="position:absolute;inset-inline-end:30px;bottom:2px;width:154px;height:154px;border:4px solid rgba(209,0,31,.88);border-radius:50%;color:rgba(209,0,31,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;transform:rotate(-9deg);box-shadow:inset 0 0 0 7px #fff,inset 0 0 0 9px rgba(209,0,31,.88),inset 0 0 0 31px #fff,inset 0 0 0 33px rgba(209,0,31,.72);">
        <strong style="font-size:23px;line-height:1;">RED1</strong>
        <span style="font-size:17px;font-weight:800;line-height:1.15;">STUDIO</span>
        <b style="font-size:25px;line-height:1;">✓</b>
        <small style="font-size:13px;font-weight:800;">فاتورة معتمدة</small>
        ${inv.number ? `<small dir="ltr" style="font-size:12px;font-weight:800;">${esc(inv.number)}</small>` : ''}
      </div>
    </div>`;
  }
  async function downloadInvoicePDF(inv, button) {
    const s = state.settings || {};
    const proj = projectById(inv.project_id);
    const cur = inv.currency || 'DZD';
    let logo = s.logo_url || '/assets/images/logo.png';
    if (!/^(data:|https?:|blob:)/i.test(logo)) {
      try { logo = new URL('/' + logo.replace(/^\/+/, ''), location.origin).href; } catch {}
    }
    const original = button ? button.textContent : '';
    if (button) { button.disabled = true; button.textContent = 'جارٍ تجهيز الفاتورة…'; }
    try {
      await window.Red1InvoicePDF.download({
        lang:'ar',
        brand:pick(s.site_name, 'ar') || s.studio_name || 'Red1 Studio',
        tagline:pick(s.tagline, 'ar') || '',
        contact:[s.email, s.whatsapp].filter(Boolean).join(' · '),
        logoUrl:logo,
        invoiceNumber:inv.number || '',
        clientName:inv.client_name || '',
        clientEmail:inv.client_email || '',
        projectTitle:projectTitle(proj),
        issued:fmtDateOnly(inv.issued_at),
        due:inv.due_at ? fmtDateOnly(inv.due_at) : '',
        statusLabel:invStatusLabel(invDerivedStatus(inv)),
        items:invItems(inv).map(it => ({
          description:it.description || it.title || '',
          qty:it.qty ?? 1,
          price:it.price ?? it.unit_price ?? 0
        })),
        total:invTotal(inv),
        paid:invPaid(inv),
        remaining:invRemaining(inv),
        currency:cur,
        notes:inv.notes || '',
        paymentLink:cwVal(inv, 'payment_link') || '',
        money:(value, currency) => fmtMoney(value, currency),
        labels:{
          invoice:'فاتورة', client:'العميل', project:'المشروع', issued:'تاريخ الإصدار',
          due:'تاريخ الاستحقاق', item:'البند', qty:'الكمية', price:'السعر', total:'الإجمالي',
          paid:'المدفوع', remaining:'المتبقي', stamp:'فاتورة معتمدة',
          thanks:'شكرًا لثقتكم بـ Red1 Studio.'
        }
      });
    } catch (e) {
      showGlobalStatus('error', 'تعذّر إنشاء ملف PDF. جرّب زر الطباعة. ' + localizeMessage((e && e.message) || e));
    } finally {
      if (button) { button.disabled = false; button.textContent = original; }
    }
  }
  function printInvoice(inv) {
    const html = invoicePrintHTML(inv);
    openModal(`${tUI('Invoice')} ${inv.number || ''}`, `<div class="invoice-print">${html}</div>`,
      `<button class="btn btn-primary" id="invDownloadPdf">تحميل الفاتورة PDF</button><button class="btn btn-outline" id="invPrintBtn">طباعة</button><button class="btn btn-outline" id="invPrintClose">إغلاق</button>`);
    const downloadBtn = document.getElementById('invDownloadPdf');
    if (downloadBtn) downloadBtn.addEventListener('click', () => downloadInvoicePDF(inv, downloadBtn));
    const printBtn = document.getElementById('invPrintBtn');
    if (printBtn) printBtn.addEventListener('click', () => {
      const w = window.open('', '_blank');
      if (!w) { window.print(); return; }
      w.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><title>${esc(tUI('Invoice'))} ${esc(inv.number || '')}</title><style>body{font-family:'Playpen Sans Arabic',sans-serif;direction:rtl;margin:40px;color:#111;}@media print{body{margin:12mm;}}</style></head><body>${html}<script>window.onload=function(){setTimeout(function(){window.print();},300);};</script></body></html>`);
      w.document.close();
    });
    const c = document.getElementById('invPrintClose'); if (c) c.addEventListener('click', closeModal);
  }


  // ---------- مساحة العميل ----------
  // مدير عربي لكل ما يراه العميل في رابط المتابعة. يعمل حتى قبل تنفيذ
  // تحديث قاعدة البيانات: الجداول الناقصة تظهر كتحذير عربي ولا تكسر اللوحة.
  if (!state.cw) {
    state.cw = {
      data: {}, projectId: '', projectQuery: '', tab: 'overview', q: '', status: '',
      loading: null, loaded: false,
    };
  }
  const CW_TABLES = [
    'client_approvals', 'client_tasks', 'feedback_comments', 'change_requests',
    'client_notifications', 'meetings', 'quotes', 'payment_installments',
    'payment_proofs', 'delivery_items', 'support_tickets', 'support_messages',
    'portal_audit_events', 'satisfaction_reviews',
  ];
  const CW_KEY_ALIASES = {
    title: ['subject', 'name', 'label'], subject: ['title'], label: ['title', 'name'],
    description: ['body', 'details'], body: ['message', 'comment', 'description'],
    agenda: ['description', 'body'], comment: ['body', 'review_text', 'text'],
    status: ['state'], amount: ['total_amount', 'price'], total_amount: ['amount', 'total'],
    due_at: ['due_date', 'deadline'], starts_at: ['scheduled_at', 'start_at', 'meeting_at'],
    meeting_url: ['meeting_link', 'url', 'link'], payment_link: ['pay_url', 'payment_url'],
    proof_url: ['file_url', 'attachment_url', 'url'], file_url: ['url', 'attachment_url'],
    attachment_url: ['file_url', 'url'], link_url: ['url', 'link'],
    admin_reply: ['reply', 'admin_response', 'response'],
    admin_feedback: ['review_note', 'feedback'], instructions: ['description'], scope: ['description'],
    display_name: ['client_name', 'name'], review_text: ['comment', 'body'], accepted_name: ['signature_name'],
    decision_note: ['client_comment', 'response_note'], client_note: ['response_note'], notes: ['note', 'agenda'],
    client_comment: ['decision_note', 'response_note', 'comment'],
    client_response: ['response', 'decision'], response_note: ['client_note'],
    submission_text: ['submission', 'submission_note', 'response_text'],
    submission_url: ['submission_link', 'file_url'],
    quote_amount: ['quoted_amount', 'price'], quote_days: ['estimated_days', 'duration_days', 'days'],
    quote_note: ['quote_notes'], valid_until: ['expires_at', 'valid_to'],
    terms: ['terms_text', 'conditions'], rating: ['stars', 'score'],
    priority: ['urgency'], audience: ['recipient', 'target'], kind: ['type', 'category'],
    is_read: ['read'], action: ['event_type', 'event'], entity_table: ['entity_type', 'table_name'],
    entity_id: ['record_id'], actor_role: ['actor'], details: ['metadata', 'meta', 'payload'],
    warranty_start_at: ['warranty_start_date', 'warranty_starts_at', 'warranty_start'],
    warranty_end_at: ['warranty_end_date', 'warranty_ends_at', 'warranty_end', 'warranty_until'],
    role: ['access_role'], installment_id: ['payment_installment_id'],
    ticket_id: ['support_ticket_id'], author_role: ['sender_role'],
    method: ['payment_method'], reference: ['ref', 'transaction_reference'],
    sort_order: ['position'], location: ['place'], duration_minutes: ['duration'],
    client_name: ['name'], is_public: ['published', 'visible'], note: ['notes'],
    paid_at: ['payment_date'], review_note: ['admin_note'],
  };
  function cwGet(row, keys) {
    if (!row) return undefined;
    for (const k of keys || []) {
      if (row[k] !== undefined && row[k] !== null && row[k] !== '') return row[k];
    }
    return undefined;
  }
  function cwAliasesFor(key, extra) {
    return [...new Set([key, ...(extra || []), ...(CW_KEY_ALIASES[key] || [])])];
  }
  function cwVal(row, key, extra) { return cwGet(row, cwAliasesFor(key, extra)); }
  function cwSampleKeys(table) {
    const rows = (state.cw.data && state.cw.data[table]) || [];
    const sample = rows.find(r => r && typeof r === 'object');
    return sample ? Object.keys(sample) : null;
  }
  // اكتب باسم العمود الموجود فعلًا إن عرفناه من صف محمّل، وإلا بالاسم المعتمد.
  function cwWriteKey(table, key, extra, row) {
    const aliases = cwAliasesFor(key, extra);
    if (row && typeof row === 'object') {
      if (key in row) return key;
      const found = aliases.find(a => a in row);
      if (found) return found;
    }
    const sample = cwSampleKeys(table);
    if (sample) {
      if (sample.includes(key)) return key;
      const found = aliases.find(a => sample.includes(a));
      if (found) return found;
    }
    return key;
  }
  function cwPayload(table, obj, row, fieldDefs) {
    const out = {};
    Object.entries(obj || {}).forEach(([key, value]) => {
      if (value === undefined) return;
      const def = (fieldDefs || []).find(f => f.key === key);
      out[cwWriteKey(table, key, def && def.aliases, row)] = value;
    });
    return out;
  }
  function cwRowsOf(table) { return (state.cw.data && state.cw.data[table]) || []; }
  function cwProject() { return state.cw.projectId ? projectById(state.cw.projectId) : null; }
  function cwProjectName(row) {
    const p = row && row.project_id ? projectById(row.project_id) : null;
    return p ? projectTitle(p) : '';
  }
  function cwClientName(row) {
    const p = row && row.project_id ? projectById(row.project_id) : cwProject();
    return (p && (p.client_name || p.company)) || cwVal(row, 'client_name') || '';
  }
  function cwIsUrl(v) { return /^https?:\/\/[^\s]+$/i.test(String(v || '').trim()); }
  function cwLinkBtn(label, href) {
    if (!href || !cwIsUrl(href)) return '';
    return `<a class="btn-icon" href="${esc(href)}" target="_blank" rel="noopener">${esc(label)}</a>`;
  }
  function cwDateTimeInput(v) {
    if (!v) return '';
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function cwRecent(row, days, keys) {
    const raw = cwGet(row, keys || ['responded_at', 'decided_at', 'accepted_at', 'reviewed_at', 'updated_at', 'created_at']);
    if (!raw) return false;
    const t = new Date(raw).getTime();
    return !Number.isNaN(t) && t >= Date.now() - days * 86400000;
  }
  function cwStatusPill(label, status) {
    const ok = ['approved', 'accepted', 'paid', 'done', 'resolved', 'closed', 'confirmed', 'completed', 'delivered', 'checked'].includes(status);
    const warn = ['pending', 'submitted', 'new', 'open', 'waiting', 'in_progress', 'in_review', 'quoted', 'proposed', 'sent', 'changes_requested', 'redo', 'overdue'].includes(status);
    const no = ['cancelled', 'rejected', 'declined', 'dismissed', 'hidden', 'expired'].includes(status);
    return `<span class="pill ${ok ? 'ok' : warn ? 'warn' : no ? 'no' : ''}">${esc(label || '—')}</span>`;
  }
  const cwF = (key, label, type, opts) => ({ key, label, type: type || 'text', ...(opts || {}) });
  const CW_PRIORITY = [['low', 'منخفضة'], ['normal', 'عادية'], ['high', 'عالية'], ['urgent', 'عاجلة']];
  const cwPriorityLabel = v => (CW_PRIORITY.find(([k]) => k === v) || [v, 'عادية'])[1];

  const CW_CONFIGS = {
    approvals: {
      table: 'client_approvals', label: 'الاعتمادات', singular: 'طلب اعتماد', createLabel: '+ طلب اعتماد جديد',
      desc: 'اطلب اعتماد العميل على تصميم أو محتوى أو تسليم، وتابع قراره وتعليقه هنا.',
      statuses: { pending: 'بانتظار قرار العميل', approved: 'اعتمد العميل', changes_requested: 'طلب العميل تعديلات', cancelled: 'ملغي' },
      statusAliases: { awaiting: 'pending', open: 'pending', accepted: 'approved', changes: 'changes_requested', declined: 'changes_requested', rejected: 'changes_requested' },
      defaultStatus: 'pending',
      fields: [
        cwF('title', 'عنوان طلب الاعتماد', 'text', { required: true, full: true, placeholder: 'مثال: اعتماد تصميم الصفحة الرئيسية' }),
        cwF('kind', 'النوع', 'select', { options: [['design', 'تصميم'], ['content', 'محتوى'], ['delivery', 'تسليم'], ['general', 'عام']] }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('version_label', 'اسم الإصدار أو النسخة', 'text', { placeholder: 'مثال: النسخة الثانية من التصميم' }),
        cwF('due_at', 'الموعد المطلوب للقرار', 'date'),
        cwF('description', 'شرح ما سيعتمده العميل', 'textarea', { full: true, rows: 3 }),
      ],
      meta: r => [cwVal(r, 'version_label') ? 'الإصدار: ' + cwVal(r, 'version_label') : '', cwVal(r, 'due_at') ? 'الموعد المطلوب: ' + fmtDateOnly(cwVal(r, 'due_at')) : '', 'أُنشئ: ' + fmtDate(r.created_at)],
      extra: r => {
        const c = cwVal(r, 'decision_note');
        const decided = cwVal(r, 'decided_at');
        const byName = cwVal(r, 'decided_by_name');
        let h = '';
        if (c) h += `<div class="cw-note ${cwNormStatus(CW_CONFIGS.approvals, r) === 'approved' ? 'ok' : 'warn'}"><strong>تعليق العميل:</strong> ${esc(c)}</div>`;
        if (decided || byName) h += `<div class="cw-meta">${decided ? `<span>تاريخ القرار: ${esc(fmtDate(decided))}</span>` : ''}${byName ? `<span>صاحب القرار: ${esc(byName)}</span>` : ''}</div>`;
        return h;
      },
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.approvals, r);
        const out = [];
        if (st !== 'cancelled') out.push({ label: 'إلغاء الطلب', act: 'status', status: 'cancelled', confirm: 'إلغاء طلب الاعتماد هذا؟ لن يستطيع العميل اتخاذ قرار فيه.' });
        if (st === 'cancelled' || st === 'changes_requested') out.push({ label: 'إعادة فتحه للعميل', act: 'status', status: 'pending' });
        return out;
      },
      notifyTitle: (r, isNew) => isNew ? 'طلب اعتماد جديد بانتظار قرارك' : 'تحديث على طلب اعتماد',
    },
    tasks: {
      table: 'client_tasks', label: 'مهام العميل', singular: 'مهمة للعميل', createLabel: '+ مهمة جديدة للعميل',
      desc: 'مهام تطلبها من العميل (نصوص، صور، بيانات دخول…) ثم تراجع تسليمه وتقبله أو تطلب إعادة.',
      statuses: { pending: 'بانتظار العميل', submitted: 'سلّم العميل — بانتظار مراجعتك', accepted: 'مقبولة', redo: 'مطلوب إعادة التسليم', cancelled: 'ملغاة' },
      statusAliases: { open: 'pending', in_progress: 'pending', in_review: 'submitted', done: 'accepted', approved: 'accepted', changes_requested: 'redo', rejected: 'redo' },
      defaultStatus: 'pending',
      fields: [
        cwF('title', 'عنوان المهمة', 'text', { required: true, full: true, placeholder: 'مثال: إرسال نصوص صفحة «من نحن»' }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('due_at', 'الموعد النهائي', 'date'),
        cwF('instructions', 'تعليمات المهمة للعميل', 'textarea', { full: true, rows: 3 }),
        cwF('requires_file', 'يتطلب تسليم العميل ملفًا', 'checkbox', { full: true }),
      ],
      meta: r => [cwVal(r, 'due_at') ? 'الموعد النهائي: ' + fmtDateOnly(cwVal(r, 'due_at')) : '', r.requires_file ? 'يتطلب ملفًا من العميل' : '', cwVal(r, 'submission_file_name') ? 'ملف التسليم: ' + cwVal(r, 'submission_file_name') : '', cwVal(r, 'submitted_at') ? 'سلّم العميل: ' + fmtDate(cwVal(r, 'submitted_at')) : '', 'أُنشئت: ' + fmtDate(r.created_at)],
      extra: r => {
        let h = '';
        const sub = cwVal(r, 'submission_text');
        if (sub) h += `<div class="cw-note"><strong>تسليم العميل:</strong> ${esc(sub)}</div>`;
        const fb = cwVal(r, 'review_note');
        if (fb) h += `<div class="cw-note warn"><strong>ملاحظتك للعميل:</strong> ${esc(fb)}</div>`;
        return h;
      },
      links: r => [cwLinkBtn('فتح رابط التسليم', cwVal(r, 'submission_url'))],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.tasks, r);
        const out = [];
        if (st === 'submitted') {
          out.push({ label: 'قبول التسليم', act: 'task-accept' });
          out.push({ label: 'طلب إعادة التسليم', act: 'task-redo' });
        }
        if (st !== 'cancelled' && st !== 'accepted') out.push({ label: 'إلغاء المهمة', act: 'status', status: 'cancelled', confirm: 'إلغاء هذه المهمة؟' });
        if (st === 'cancelled' || st === 'redo' || st === 'accepted') out.push({ label: 'إعادة فتحها', act: 'status', status: 'pending' });
        return out;
      },
      notifyTitle: (r, isNew) => isNew ? 'مهمة جديدة مطلوبة منك' : 'تحديث على مهمة مطلوبة منك',
    },
    feedback: {
      table: 'feedback_comments', label: 'ملاحظات العميل', singular: 'ملاحظة عميل', createLabel: '+ تسجيل ملاحظة يدويًا',
      desc: 'ملاحظات العميل على المعاينة والشاشات: فرّزها، غيّر حالتها، وردّ على العميل داخل نفس المحادثة.',
      statuses: { new: 'جديدة', in_progress: 'قيد المعالجة', resolved: 'تم حلها' },
      statusAliases: { open: 'new', pending: 'new', in_review: 'in_progress', done: 'resolved', closed: 'resolved', dismissed: 'resolved' },
      defaultStatus: 'new',
      fields: [
        cwF('screen_label', 'الشاشة أو الصفحة', 'text', { placeholder: 'مثال: الصفحة الرئيسية — قسم الأسعار' }),
        cwF('preview_version', 'إصدار المعاينة', 'text', { placeholder: 'مثال: 2.0', dir: 'ltr' }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('author_role', 'صاحب الملاحظة', 'select', { options: [['client', 'العميل'], ['admin', 'الإدارة']] }),
        cwF('image_url', 'رابط صورة توضيحية', 'url', { placeholder: 'https://…', dir: 'ltr', full: true }),
        cwF('body', 'نص الملاحظة', 'textarea', { required: true, full: true, rows: 3 }),
      ],
      titleFn: r => cwVal(r, 'screen_label') || String(cwVal(r, 'body') || 'ملاحظة عميل').slice(0, 70),
      meta: r => [
        cwVal(r, 'author_role') === 'admin' ? 'من الإدارة' : 'من العميل',
        cwVal(r, 'preview_version') ? 'إصدار المعاينة: ' + cwVal(r, 'preview_version') : '',
        (r.pin_x !== null && r.pin_x !== undefined && r.pin_y !== null && r.pin_y !== undefined)
          ? 'موضع العلامة على الصورة: ' + r.pin_x + '% × ' + r.pin_y + '%' : '',
        'أُنشئت: ' + fmtDate(r.created_at)],
      extra: r => {
        const replies = cwRowsOf('feedback_comments')
          .filter(x => String(x.parent_id || '') === String(r.id))
          .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
        if (!replies.length) return '';
        return replies.map(x => `<div class="cw-note ${cwVal(x, 'author_role') === 'admin' ? 'ok' : ''}"><strong>${cwVal(x, 'author_role') === 'admin' ? 'ردّك:' : 'رد العميل:'}</strong> ${esc(x.body || '')}<div class="muted" style="font-size:12px;">${esc(fmtDate(x.created_at))}</div></div>`).join('');
      },
      links: r => [cwLinkBtn('فتح الصورة التوضيحية', cwVal(r, 'image_url'))],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.feedback, r);
        const out = [{ label: 'الرد على العميل', act: 'feedback-reply' }];
        if (st === 'new') out.push({ label: 'بدء المعالجة', act: 'status', status: 'in_progress' });
        if (st !== 'resolved') out.push({ label: 'تعليم كمحلولة', act: 'status', status: 'resolved' });
        if (st === 'resolved') out.push({ label: 'إعادة فتحها', act: 'status', status: 'new' });
        return out;
      },
      notifyTitle: () => 'تحديث على ملاحظتك',
      notifyOnCreate: false,
    },
    changes: {
      table: 'change_requests', label: 'طلبات التعديل', singular: 'طلب تعديل', createLabel: '+ تسجيل طلب تعديل',
      desc: 'طلبات تعديل من العميل: سعّرها بالمبلغ والمدة، ثم تابع قبول العميل والتنفيذ حتى الإتمام.',
      statuses: { submitted: 'جديد — بانتظار التسعير', quoted: 'تم التسعير — بانتظار العميل', accepted: 'وافق العميل', in_progress: 'قيد التنفيذ', done: 'منجز', rejected: 'مرفوض', cancelled: 'ملغي' },
      statusAliases: { open: 'submitted', pending: 'submitted', new: 'submitted', approved: 'accepted', completed: 'done', declined: 'rejected' },
      defaultStatus: 'submitted',
      fields: [
        cwF('title', 'عنوان طلب التعديل', 'text', { required: true, full: true }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('priority', 'الأولوية', 'select', { options: CW_PRIORITY }),
        cwF('quote_amount', 'مبلغ التسعيرة', 'money', { min: 0 }),
        cwF('quote_currency', 'عملة التسعيرة', 'currency'),
        cwF('quote_days', 'مدة التنفيذ (أيام)', 'number', { min: 0, step: 1 }),
        cwF('description', 'وصف التعديل المطلوب', 'textarea', { full: true, rows: 3 }),
        cwF('quote_note', 'ملاحظة التسعيرة للعميل', 'textarea', { full: true, rows: 2 }),
        cwF('attachment_url', 'رابط مرفق الطلب', 'url', { placeholder: 'https://…', dir: 'ltr', full: true }),
      ],
      meta: r => {
        const amt = cwVal(r, 'quote_amount');
        const days = cwVal(r, 'quote_days');
        return ['الأولوية: ' + cwPriorityLabel(cwVal(r, 'priority') || 'normal'),
          amt !== undefined && Number(amt) > 0 ? 'التسعيرة: ' + fmtMoney(amt, cwVal(r, 'quote_currency')) : 'لم يُسعَّر بعد',
          days ? 'المدة: ' + days + ' يوم' : '',
          cwVal(r, 'quoted_at') ? 'سُعِّر: ' + fmtDate(cwVal(r, 'quoted_at')) : '',
          'أُنشئ: ' + fmtDate(r.created_at)];
      },
      extra: r => {
        let h = '';
        const qn = cwVal(r, 'quote_note');
        if (qn) h += `<div class="cw-note"><strong>ملاحظة التسعيرة:</strong> ${esc(qn)}</div>`;
        const note = cwVal(r, 'decision_note');
        if (note) h += `<div class="cw-note ok"><strong>قرار العميل:</strong> ${esc(note)}${cwVal(r, 'decided_at') ? ' — ' + esc(fmtDate(cwVal(r, 'decided_at'))) : ''}</div>`;
        return h;
      },
      links: r => [cwLinkBtn('فتح مرفق الطلب', cwVal(r, 'attachment_url'))],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.changes, r);
        const out = [];
        if (st === 'submitted') out.push({ label: 'تسعير وإرسال للعميل', act: 'change-quote' });
        if (st === 'accepted' || st === 'quoted') out.push({ label: 'بدء التنفيذ', act: 'status', status: 'in_progress' });
        if (st === 'in_progress' || st === 'accepted') out.push({ label: 'تعليم كمنجز', act: 'status', status: 'done' });
        if (!['done', 'cancelled', 'rejected'].includes(st)) out.push({ label: 'رفض الطلب', act: 'status', status: 'rejected', confirm: 'رفض طلب التعديل هذا؟ سيظهر الرفض للعميل.' });
        if (!['done', 'cancelled'].includes(st)) out.push({ label: 'إلغاء', act: 'status', status: 'cancelled', confirm: 'إلغاء طلب التعديل هذا؟' });
        if (['done', 'cancelled', 'rejected'].includes(st)) out.push({ label: 'إعادة فتحه', act: 'status', status: 'submitted' });
        return out;
      },
      transform: payload => {
        if (payload.status === 'quoted' && !payload.quoted_at) payload.quoted_at = new Date().toISOString();
        return payload;
      },
      validate: p => {
        if (p.status === 'quoted' && !(Number(p.quote_amount) > 0)) return 'أدخل مبلغ التسعيرة قبل إرسالها إلى العميل.';
        return null;
      },
      notifyTitle: (r, isNew) => isNew ? 'تم تسجيل طلب التعديل' : 'تحديث على طلب التعديل',
    },
    quotes: {
      table: 'quotes', label: 'العروض والعقود', singular: 'عرض سعر / عقد', createLabel: '+ عرض سعر جديد',
      desc: 'عروض أسعار وعقود يراها العميل في مساحته ويقبلها أو يرفضها، مع نطاق العمل والشروط وتاريخ الصلاحية.',
      statuses: { draft: 'مسودة', sent: 'مُرسل — بانتظار العميل', accepted: 'قبله العميل', rejected: 'رفضه العميل', cancelled: 'ملغي', expired: 'منتهي الصلاحية' },
      statusAliases: { pending: 'sent', approved: 'accepted', declined: 'rejected' },
      defaultStatus: 'draft',
      fields: [
        cwF('title', 'عنوان العرض أو العقد', 'text', { required: true, full: true, placeholder: 'مثال: عرض تطوير موقع الشركة' }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('amount', 'المبلغ الإجمالي', 'money', { required: true, min: 0 }),
        cwF('currency', 'العملة', 'currency'),
        cwF('valid_until', 'صالح حتى', 'date'),
        cwF('scope', 'نطاق العمل والبنود المشمولة', 'textarea', { full: true, rows: 4, placeholder: 'اذكر كل بند مشمول في العرض في سطر مستقل.' }),
        cwF('terms', 'الشروط والأحكام', 'textarea', { full: true, rows: 3 }),
      ],
      meta: r => ['المبلغ: ' + fmtMoney(cwVal(r, 'amount') || 0, cwVal(r, 'currency')),
        cwVal(r, 'valid_until') ? 'صالح حتى: ' + fmtDateOnly(cwVal(r, 'valid_until')) : '',
        cwVal(r, 'decided_at') ? 'قرار العميل: ' + fmtDate(cwVal(r, 'decided_at')) : '',
        'أُنشئ: ' + fmtDate(r.created_at)],
      extra: r => {
        let h = '';
        const terms = cwVal(r, 'terms');
        if (terms) h += `<div class="cw-note"><strong>الشروط:</strong> ${esc(terms)}</div>`;
        const name = cwVal(r, 'accepted_name');
        const note = cwVal(r, 'decision_note');
        if (name || note) h += `<div class="cw-note ok"><strong>قرار العميل:</strong> ${esc([name, note].filter(Boolean).join(' — '))}</div>`;
        return h;
      },
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.quotes, r);
        const out = [];
        if (st === 'draft') out.push({ label: 'إرسال إلى العميل', act: 'status', status: 'sent' });
        if (st === 'sent') out.push({ label: 'سحب العرض (مسودة)', act: 'status', status: 'draft' });
        if (!['cancelled', 'accepted'].includes(st)) out.push({ label: 'إلغاء العرض', act: 'status', status: 'cancelled', confirm: 'إلغاء هذا العرض؟ لن يستطيع العميل قبوله.' });
        if (st === 'cancelled' || st === 'rejected' || st === 'expired') out.push({ label: 'إعادة فتحه كمسودة', act: 'status', status: 'draft' });
        return out;
      },
      validate: p => {
        if (p.status === 'sent' && !(Number(p.amount) > 0)) return 'أدخل مبلغ العرض قبل إرساله إلى العميل.';
        if (p.valid_until && p.valid_until < todayISO() && p.status === 'sent') return 'تاريخ صلاحية العرض منتهٍ. حدّثه قبل الإرسال.';
        return null;
      },
      notifyTitle: (r, isNew) => isNew ? 'عرض جديد في مساحتك' : 'تحديث على عرض السعر',
      notifyWhen: (r, isNew, old) => isNew ? cwNormStatus(CW_CONFIGS.quotes, r) === 'sent' : cwNormStatus(CW_CONFIGS.quotes, r) !== cwNormStatus(CW_CONFIGS.quotes, old || {}),
    },
    meetings: {
      table: 'meetings', label: 'الاجتماعات', singular: 'اجتماع', createLabel: '+ اجتماع جديد',
      desc: 'اقترح اجتماعات على العميل مع رابط الاجتماع، وتابع تأكيده أو اعتذاره.',
      statuses: { proposed: 'مقترح — بانتظار العميل', confirmed: 'أكّده العميل', reschedule_requested: 'طلب العميل تغيير الموعد', completed: 'تم الاجتماع', cancelled: 'ملغي' },
      statusAliases: { pending: 'proposed', accepted: 'confirmed', declined: 'reschedule_requested', rejected: 'reschedule_requested', done: 'completed' },
      defaultStatus: 'proposed',
      fields: [
        cwF('title', 'عنوان الاجتماع', 'text', { required: true, full: true, placeholder: 'مثال: مراجعة التصميم مع العميل' }),
        cwF('starts_at', 'التاريخ والوقت', 'datetime', { required: true }),
        cwF('ends_at', 'وقت الانتهاء', 'datetime'),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('meeting_url', 'رابط الاجتماع', 'url', { placeholder: 'https://…', dir: 'ltr' }),
        cwF('location', 'المكان (إن لم يكن عن بُعد)', 'text'),
        cwF('notes', 'جدول الأعمال وملاحظات الاجتماع', 'textarea', { full: true, rows: 3 }),
      ],
      meta: r => [cwVal(r, 'starts_at') ? 'الموعد: ' + fmtDate(cwVal(r, 'starts_at')) : '',
        cwVal(r, 'ends_at') ? 'ينتهي: ' + fmtDate(cwVal(r, 'ends_at')) : '',
        cwVal(r, 'location') ? 'المكان: ' + cwVal(r, 'location') : '',
        cwVal(r, 'responded_at') ? 'رد العميل: ' + fmtDate(cwVal(r, 'responded_at')) : ''],
      extra: r => {
        const note = cwVal(r, 'client_note');
        return note ? `<div class="cw-note"><strong>رد العميل:</strong> ${esc(note)}</div>` : '';
      },
      links: r => [cwLinkBtn('فتح رابط الاجتماع', cwVal(r, 'meeting_url'))],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.meetings, r);
        const out = [];
        if (st === 'proposed' || st === 'confirmed') out.push({ label: 'تعليم كتم الاجتماع', act: 'status', status: 'completed' });
        if (!['cancelled', 'completed'].includes(st)) out.push({ label: 'إلغاء الاجتماع', act: 'status', status: 'cancelled', confirm: 'إلغاء هذا الاجتماع؟ سيظهر الإلغاء للعميل.' });
        if (st === 'cancelled' || st === 'reschedule_requested') out.push({ label: 'إعادة اقتراحه', act: 'status', status: 'proposed' });
        return out;
      },
      sortFn: (a, b) => new Date(cwVal(a, 'starts_at') || a.created_at || 0) - new Date(cwVal(b, 'starts_at') || b.created_at || 0),
      validate: p => (p.starts_at && p.ends_at && new Date(p.ends_at) < new Date(p.starts_at))
        ? 'لا يمكن أن ينتهي الاجتماع قبل بدايته.' : null,
      notifyTitle: (r, isNew) => isNew ? 'اجتماع مقترح جديد' : 'تحديث على اجتماع',
    },
    installments: {
      table: 'payment_installments', label: 'الأقساط', singular: 'قسط', createLabel: '+ قسط جديد',
      desc: 'أقساط الدفع المستحقة على العميل مع رابط الدفع وحالة كل قسط.',
      statuses: { pending: 'مستحق', paid: 'مدفوع', overdue: 'متأخر', cancelled: 'ملغي' },
      statusAliases: { due: 'pending', unpaid: 'pending', completed: 'paid' },
      defaultStatus: 'pending',
      fields: [
        cwF('title', 'اسم القسط', 'text', { required: true, full: true, placeholder: 'مثال: الدفعة الأولى — عربون' }),
        cwF('invoice_id', 'الفاتورة المرتبطة (اختياري)', 'invoice'),
        cwF('amount', 'المبلغ', 'money', { required: true, min: 0 }),
        cwF('currency', 'العملة', 'currency'),
        cwF('due_at', 'تاريخ الاستحقاق', 'date'),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('payment_link', 'رابط الدفع', 'url', { placeholder: 'https://…', dir: 'ltr', full: true }),
        cwF('notes', 'ملاحظة للعميل', 'textarea', { full: true, rows: 2 }),
      ],
      meta: r => ['المبلغ: ' + fmtMoney(cwVal(r, 'amount') || 0, cwVal(r, 'currency')),
        cwVal(r, 'due_at') ? 'الاستحقاق: ' + fmtDateOnly(cwVal(r, 'due_at')) : '',
        cwVal(r, 'paid_at') ? 'دُفع: ' + fmtDateOnly(cwVal(r, 'paid_at')) : '',
        (() => { const inv = state.invoices.find(i => String(i.id) === String(r.invoice_id)); return inv ? 'الفاتورة: ' + (inv.number || '') : ''; })()],
      links: r => [cwLinkBtn('فتح رابط الدفع', cwVal(r, 'payment_link'))],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.installments, r);
        const out = [];
        if (st === 'pending' || st === 'overdue') out.push({ label: 'تعليم كمدفوع', act: 'installment-paid' });
        if (cwVal(r, 'payment_link')) out.push({ label: 'نسخ رابط الدفع', act: 'copy-link', link: cwVal(r, 'payment_link') });
        if (st !== 'cancelled' && st !== 'paid') out.push({ label: 'إلغاء القسط', act: 'status', status: 'cancelled', confirm: 'إلغاء هذا القسط؟' });
        if (st === 'cancelled' || st === 'paid') out.push({ label: 'إعادة فتحه كمستحق', act: 'status', status: 'pending', patch: { paid_at: null } });
        return out;
      },
      transform: payload => {
        if (payload.status === 'paid' && !payload.paid_at) payload.paid_at = new Date().toISOString();
        if (!payload.invoice_id) payload.invoice_id = null;
        return payload;
      },
      validate: p => (!(Number(p.amount) > 0) ? 'يجب أن يكون مبلغ القسط أكبر من صفر.' : null),
      sortFn: (a, b) => new Date(cwVal(a, 'due_at') || a.created_at || 0) - new Date(cwVal(b, 'due_at') || b.created_at || 0),
      notifyTitle: (r, isNew) => isNew ? 'قسط دفع جديد مستحق' : 'تحديث على قسط دفع',
    },
    proofs: {
      table: 'payment_proofs', label: 'إثباتات الدفع', singular: 'إثبات دفع', createLabel: '+ تسجيل إثبات دفع يدويًا',
      desc: 'إثباتات دفع يرفعها العميل: راجعها واقبلها (مع إنشاء سجل دفعة مرة واحدة) أو ارفضها مع سبب.',
      statuses: { pending: 'بانتظار المراجعة', accepted: 'مقبول', rejected: 'مرفوض' },
      statusAliases: { submitted: 'pending', approved: 'accepted', declined: 'rejected' },
      defaultStatus: 'pending',
      fields: [
        cwF('invoice_id', 'الفاتورة المرتبطة (اختياري)', 'invoice'),
        cwF('installment_id', 'القسط المرتبط (اختياري)', 'installment'),
        cwF('amount', 'المبلغ المدفوع', 'money', { required: true, min: 0 }),
        cwF('currency', 'العملة', 'currency'),
        cwF('reference', 'مرجع العملية', 'text', { dir: 'ltr' }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('file_url', 'رابط صورة أو ملف الإثبات', 'url', { placeholder: 'https://…', dir: 'ltr', full: true }),
        cwF('file_name', 'اسم ملف الإثبات', 'text', { full: true }),
        cwF('note', 'ملاحظة العميل', 'textarea', { full: true, rows: 2 }),
      ],
      titleFn: r => cwVal(r, 'file_name') || ('إثبات دفع — ' + fmtMoney(cwVal(r, 'amount') || 0, cwVal(r, 'currency'))),
      meta: r => ['المبلغ: ' + fmtMoney(cwVal(r, 'amount') || 0, cwVal(r, 'currency')),
        cwVal(r, 'reference') ? 'المرجع: ' + cwVal(r, 'reference') : '',
        cwVal(r, 'file_name') ? 'الملف: ' + cwVal(r, 'file_name') : '',
        cwVal(r, 'reviewed_at') ? 'رُوجع: ' + fmtDate(cwVal(r, 'reviewed_at')) : '',
        'أُرسل: ' + fmtDate(r.created_at)],
      extra: r => {
        const rn = cwVal(r, 'review_note');
        return rn ? `<div class="cw-note"><strong>ملاحظة المراجعة:</strong> ${esc(rn)}</div>` : '';
      },
      links: r => [cwLinkBtn('فتح الإثبات', cwVal(r, 'file_url'))],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.proofs, r);
        const out = [];
        if (st === 'pending') {
          out.push({ label: 'قبول الإثبات', act: 'proof-accept' });
          out.push({ label: 'رفض الإثبات', act: 'proof-reject' });
        }
        if (st !== 'pending') out.push({ label: 'إعادة فتح المراجعة', act: 'status', status: 'pending' });
        return out;
      },
      transform: payload => {
        if (!payload.invoice_id) payload.invoice_id = null;
        if (!payload.installment_id) payload.installment_id = null;
        return payload;
      },
      validate: p => (!(Number(p.amount) > 0) ? 'يجب أن يكون مبلغ الإثبات أكبر من صفر.' : null),
      notifyTitle: () => 'تحديث على إثبات الدفع',
      notifyOnCreate: false,
    },
    delivery: {
      table: 'delivery_items', label: 'التسليم والضمان', singular: 'بند تسليم', createLabel: '+ بند تسليم جديد',
      desc: 'قائمة التسليم النهائية للعميل، مع مدة الضمان ورابط الدفع وتفعيل الدعم للمشروع.',
      statuses: { pending: 'قيد التحضير', checked: 'جاهز وتم تسليمه', confirmed: 'أكّد العميل استلامه' },
      statusAliases: { ready: 'checked', done: 'checked', delivered: 'checked', accepted: 'confirmed', cancelled: 'pending' },
      defaultStatus: 'pending',
      fields: [
        cwF('title', 'بند التسليم', 'text', { required: true, full: true, placeholder: 'مثال: كود المصدر الكامل' }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('sort_order', 'الترتيب', 'number', { step: 1 }),
        cwF('description', 'وصف أو تعليمات للعميل', 'textarea', { full: true, rows: 2 }),
      ],
      meta: r => [cwVal(r, 'checked_at') ? 'جهّز وسُلّم: ' + fmtDate(cwVal(r, 'checked_at')) : '',
        cwVal(r, 'confirmed_at') ? 'أكّد العميل: ' + fmtDate(cwVal(r, 'confirmed_at')) : '',
        'أُنشئ: ' + fmtDate(r.created_at)],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.delivery, r);
        const out = [];
        if (st === 'pending') out.push({ label: 'تعليم كجاهز وتم تسليمه', act: 'status', status: 'checked', patch: { checked_at: new Date().toISOString() } });
        if (st === 'checked') out.push({ label: 'إرجاع لقيد التحضير', act: 'status', status: 'pending', patch: { checked_at: null } });
        return out;
      },
      sortFn: (a, b) => (Number(a.sort_order || 0) - Number(b.sort_order || 0)) || (new Date(a.created_at || 0) - new Date(b.created_at || 0)),
      transform: payload => {
        if (payload.sort_order === null || payload.sort_order === undefined) payload.sort_order = 0;
        if (payload.status === 'checked' && !payload.checked_at) payload.checked_at = new Date().toISOString();
        return payload;
      },
      notifyTitle: (r, isNew) => isNew ? 'بند تسليم جديد في مساحتك' : 'تحديث على التسليم',
    },
    support: {
      table: 'support_tickets', label: 'الدعم الفني', singular: 'تذكرة دعم', createLabel: '+ تذكرة دعم جديدة',
      desc: 'تذاكر دعم العميل بعد التسليم: ردّ، غيّر الحالة والأولوية، وتابع المحادثة كاملة.',
      statuses: { open: 'مفتوحة', in_progress: 'قيد المعالجة', waiting_client: 'بانتظار رد العميل', resolved: 'تم حلها', closed: 'مغلقة' },
      statusAliases: { new: 'open', pending: 'open', waiting: 'waiting_client', waiting_admin: 'open', done: 'resolved' },
      defaultStatus: 'open',
      fields: [
        cwF('subject', 'موضوع التذكرة', 'text', { required: true, full: true }),
        cwF('category', 'التصنيف', 'select', { options: [['general', 'عام'], ['bug', 'مشكلة تقنية'], ['question', 'استفسار'], ['change', 'طلب تعديل'], ['billing', 'فوترة ودفع'], ['other', 'أخرى']] }),
        cwF('priority', 'الأولوية', 'select', { options: CW_PRIORITY }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('initial_message', 'أول رسالة في التذكرة (اختياري عند الإنشاء)', 'textarea', { full: true, rows: 3, virtual: true }),
      ],
      titleFn: r => cwVal(r, 'subject') || 'تذكرة دعم',
      meta: r => ['الأولوية: ' + cwPriorityLabel(cwVal(r, 'priority') || 'normal'),
        (() => { const n = cwRowsOf('support_messages').filter(m => String(cwVal(m, 'ticket_id')) === String(r.id)).length; return n ? 'الرسائل: ' + n : 'لا رسائل بعد'; })(),
        'أُنشئت: ' + fmtDate(r.created_at),
        cwVal(r, 'last_message_at') ? 'آخر رسالة: ' + fmtDate(cwVal(r, 'last_message_at')) : ''],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.support, r);
        const out = [{ label: 'فتح المحادثة والرد', act: 'support-thread' }];
        if (st === 'open') out.push({ label: 'بدء المعالجة', act: 'status', status: 'in_progress' });
        if (!['resolved', 'closed'].includes(st)) out.push({ label: 'تعليم كمحلولة', act: 'status', status: 'resolved' });
        if (st !== 'closed') out.push({ label: 'إغلاق التذكرة', act: 'status', status: 'closed', confirm: 'إغلاق تذكرة الدعم هذه؟' });
        if (['resolved', 'closed'].includes(st)) out.push({ label: 'إعادة فتحها', act: 'status', status: 'open' });
        return out;
      },
      afterSave: async (savedRow, vals, isNew) => {
        const first = String(vals.initial_message || '').trim();
        if (!isNew || !first || !savedRow || !savedRow.id) return;
        await DB.insert('support_messages', {
          ticket_id: savedRow.id, project_id: savedRow.project_id,
          author_role: 'admin', body: first, attachment_url: '',
        });
        await cwReloadTable('support_messages');
      },
      notifyTitle: (r, isNew) => isNew ? 'تذكرة دعم جديدة في مساحتك' : 'تحديث على تذكرة الدعم',
    },
    reviews: {
      table: 'satisfaction_reviews', label: 'تقييمات الرضا', singular: 'تقييم عميل', createLabel: '+ تسجيل تقييم يدويًا',
      desc: 'تقييمات رضا العملاء بعد التسليم: اعتمد ما يظهر منها أو أخفِه.',
      statuses: { pending: 'بانتظار الاعتماد', approved: 'معتمد وظاهر', hidden: 'مخفي' },
      statusAliases: { new: 'pending', published: 'approved', rejected: 'hidden' },
      defaultStatus: 'pending',
      fields: [
        cwF('display_name', 'الاسم الظاهر', 'text'),
        cwF('rating', 'التقييم (من 5)', 'number', { required: true, min: 1, max: 5, step: 1 }),
        cwF('status', 'الحالة', 'select', { statusField: true }),
        cwF('testimonial_consent', 'وافق العميل على نشر تقييمه كشهادة', 'checkbox', { full: true }),
        cwF('review_text', 'نص التقييم', 'textarea', { full: true, rows: 3 }),
      ],
      titleFn: r => {
        const rating = Math.max(0, Math.min(5, Number(cwVal(r, 'rating') || 0)));
        return ('★'.repeat(rating) + '☆'.repeat(5 - rating)) + ' — ' + (cwVal(r, 'display_name') || cwClientName(r) || 'عميل');
      },
      bodyFn: r => cwVal(r, 'review_text') || '',
      meta: r => [r.testimonial_consent ? 'موافقة على النشر: نعم' : 'موافقة على النشر: لا', 'أُنشئ: ' + fmtDate(r.created_at)],
      quick: r => {
        const st = cwNormStatus(CW_CONFIGS.reviews, r);
        const out = [];
        if (st !== 'approved') out.push({ label: 'اعتماد وإظهار', act: 'review-approve' });
        if (st !== 'hidden') out.push({ label: 'إخفاء', act: 'review-hide', confirm: 'إخفاء هذا التقييم؟ لن يظهر للزوار أو العميل كتقييم معتمد.' });
        if (st !== 'pending') out.push({ label: 'إرجاع لبانتظار الاعتماد', act: 'status', status: 'pending' });
        return out;
      },
      validate: (p, row) => {
        const rating = Number(p.rating);
        if (!(rating >= 1 && rating <= 5)) return 'يجب أن يكون التقييم بين 1 و5.';
        if (!row && cwRowsOf('satisfaction_reviews').some(r => String(r.project_id) === String(p.project_id))) {
          return 'يوجد تقييم مسجل لهذا المشروع من قبل. عدّل التقييم الموجود بدل إنشاء واحد جديد.';
        }
        return null;
      },
      notifyTitle: () => 'شكرًا لتقييمك',
      notifyOnCreate: false,
    },
    notifications: {
      table: 'client_notifications', label: 'الإشعارات', singular: 'إشعار للعميل', createLabel: '+ إشعار جديد',
      desc: 'إشعارات تظهر للعميل داخل مساحته. يمكنك أيضًا مشاركة نصها عبر واتساب أو البريد — الإرسال الخارجي لا يحدث تلقائيًا أبدًا.',
      statuses: { unread: 'غير مقروء', read: 'مقروء' },
      statusAliases: {},
      defaultStatus: 'unread',
      fields: [
        cwF('title', 'عنوان الإشعار', 'text', { required: true, full: true }),
        cwF('kind', 'النوع', 'select', { options: [['general', 'عام'], ['approval', 'اعتماد'], ['task', 'مهمة'], ['meeting', 'اجتماع'], ['payment', 'دفع'], ['delivery', 'تسليم'], ['support', 'دعم'], ['quote', 'عرض سعر']] }),
        cwF('audience', 'الموجه إلى', 'select', { options: [['client', 'العميل'], ['admin', 'الإدارة']] }),
        cwF('body', 'نص الإشعار', 'textarea', { required: true, full: true, rows: 3 }),
      ],
      meta: r => [(cwVal(r, 'audience') === 'admin' ? 'موجه للإدارة' : 'موجه للعميل'),
        cwVal(r, 'read_at') ? 'قُرئ: ' + fmtDate(cwVal(r, 'read_at')) : '',
        'أُنشئ: ' + fmtDate(r.created_at)],
      quick: r => {
        const read = !!cwVal(r, 'read_at');
        return [
          { label: read ? 'تعليم كغير مقروء' : 'تعليم كمقروء', act: 'notification-read' },
          { label: 'مشاركة واتساب', act: 'notification-share-wa' },
          { label: 'مشاركة بالبريد', act: 'notification-share-mail' },
          { label: 'نسخ النص', act: 'notification-copy' },
        ];
      },
      transform: payload => {
        if (!payload.audience) payload.audience = 'client';
        return payload;
      },
      notifyTitle: () => '',
      notifyOnCreate: false,
    },
  };
  function cwNormStatus(cfg, row) {
    if (!cfg || !row) return '';
    if (cfg === CW_CONFIGS.notifications) return cwVal(row, 'read_at') ? 'read' : 'unread';
    const raw = String(cwVal(row, 'status') || cfg.defaultStatus || '');
    if (cfg.statuses && cfg.statuses[raw]) return raw;
    if (cfg.statusAliases && cfg.statusAliases[raw]) return cfg.statusAliases[raw];
    return raw || cfg.defaultStatus || '';
  }
  function cwStatusLabel(cfg, row) {
    const st = cwNormStatus(cfg, row);
    return (cfg.statuses && cfg.statuses[st]) || 'حالة غير معروفة';
  }

  const CW_TABS = [
    ['overview', 'نظرة عامة'], ['approvals', 'الاعتمادات'], ['tasks', 'مهام العميل'],
    ['feedback', 'الملاحظات'], ['changes', 'طلبات التعديل'], ['quotes', 'العروض والعقود'],
    ['meetings', 'الاجتماعات'], ['payments', 'الأقساط وإثباتات الدفع'],
    ['delivery', 'التسليم والضمان'], ['support', 'الدعم الفني'], ['reviews', 'التقييمات'],
    ['notifications', 'الإشعارات'], ['access', 'روابط الوصول'], ['audit', 'سجل النشاط'],
  ];
  const CW_TAB_CONFIGS = {
    approvals: ['approvals'], tasks: ['tasks'], feedback: ['feedback'], changes: ['changes'],
    quotes: ['quotes'], meetings: ['meetings'], payments: ['installments', 'proofs'],
    delivery: ['delivery'], support: ['support'], reviews: ['reviews'], notifications: ['notifications'],
  };
  const CW_TABLE_LABELS = {
    client_approvals: 'الاعتمادات', client_tasks: 'مهام العميل', feedback_comments: 'ملاحظات العميل',
    change_requests: 'طلبات التعديل', client_notifications: 'الإشعارات', meetings: 'الاجتماعات',
    quotes: 'العروض والعقود', payment_installments: 'الأقساط', payment_proofs: 'إثباتات الدفع',
    delivery_items: 'بنود التسليم', support_tickets: 'تذاكر الدعم', support_messages: 'رسائل الدعم',
    portal_audit_events: 'سجل النشاط', satisfaction_reviews: 'التقييمات', portal_tokens: 'روابط الوصول',
  };

  async function cwFetchTable(table) {
    try {
      const rows = await DB.getAll(table, { publishedOnly: false, orderBy: 'created_at', asc: false });
      delete state.loadErrors[table];
      return Array.isArray(rows) ? rows : [];
    } catch (e1) {
      // جدول بلا عمود تاريخ إنشاء؟ جرّب دون ترتيب قبل اعتبار التحميل فاشلًا.
      try {
        const rows = await DB.getAll(table, { publishedOnly: false, orderBy: '', asc: false });
        delete state.loadErrors[table];
        return Array.isArray(rows) ? rows : [];
      } catch (e2) {
        state.loadErrors[table] = (e2 && e2.message) || String(e2 || e1);
        return [];
      }
    }
  }
  async function cwReloadTable(table) {
    const rows = await cwFetchTable(table);
    state.cw.data[table] = rows;
    if (table === 'portal_tokens') state.portalTokens = rows;
    return rows;
  }
  async function loadClientWorkspace() {
    if (state.cw.loading) return state.cw.loading;
    state.cw.loading = (async () => {
      const tables = [...CW_TABLES, 'portal_tokens'];
      const results = await Promise.all(tables.map(t => cwFetchTable(t)));
      tables.forEach((t, i) => { state.cw.data[t] = results[i]; });
      state.portalTokens = state.cw.data.portal_tokens || state.portalTokens || [];
      state.cw.loaded = true;
      renderClientWorkspace();
      renderDaily();
    })();
    try { await state.cw.loading; } finally { state.cw.loading = null; }
  }
  function cwMissingTables() {
    return [...CW_TABLES, 'portal_tokens'].filter(t => state.loadErrors && state.loadErrors[t]);
  }
  // إشعار داخل مساحة العميل — أفضل جهد: لا يُفشل العملية الأصلية أبدًا.
  const CW_ENTITY_TYPES = {
    approvals: 'client_approval', tasks: 'client_task', feedback: 'feedback_comment',
    changes: 'change_request', quotes: 'quote', meetings: 'meeting',
    installments: 'payment_installment', proofs: 'payment_proof', delivery: 'delivery_item',
    support: 'support_ticket', reviews: 'satisfaction_review', notifications: 'client_notification',
    project_files: 'project_file', project_updates: 'project_update', project_messages: 'project_message',
  };
  async function cwNotifyClient(projectId, title, body, kind, entityId) {
    if (!projectId || !title) return;
    try {
      const payload = {
        project_id: projectId, audience: 'client', title,
        body: body || '', kind: kind || 'general',
        entity_type: CW_ENTITY_TYPES[kind] || '',
        entity_id: entityId && /^[0-9a-f-]{36}$/i.test(String(entityId)) ? entityId : null,
        read_at: null,
      };
      const row = await DB.insert('client_notifications', payload);
      if (row && row.id) {
        state.cw.data.client_notifications = [row, ...cwRowsOf('client_notifications')];
        delete state.loadErrors.client_notifications;
      }
    } catch (e) { console.warn('إشعار العميل لم يُحفظ:', e && e.message); }
  }
  // سجل نشاط الإدارة — أفضل جهد أيضًا.
  async function cwAudit(projectId, action, entityTable, entityId, details) {
    if (!projectId) return;
    try {
      const payload = {
        project_id: projectId, actor_role: 'admin', event_type: action,
        entity_type: entityTable || '', metadata: details || {},
      };
      if (entityId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(entityId))) {
        payload.entity_id = entityId;
      } else if (entityId) {
        payload.metadata = { ...payload.metadata, entity_ref: String(entityId) };
      }
      const row = await DB.insert('portal_audit_events', payload);
      if (row && row.id) {
        state.cw.data.portal_audit_events = [row, ...cwRowsOf('portal_audit_events')];
        delete state.loadErrors.portal_audit_events;
      }
    } catch (e) { console.warn('سجل النشاط لم يُحفظ:', e && e.message); }
  }
  function cwCount(table, pred, allProjects) {
    return cwRowsOf(table).filter(r => {
      if (!allProjects && state.cw.projectId && String(r.project_id) !== String(state.cw.projectId)) return false;
      return pred(r);
    }).length;
  }
  function cwAttentionGroups(allProjects) {
    const A = CW_CONFIGS;
    const groups = [
      { key: 'tasks', tab: 'tasks', status: 'submitted', icon: '📥', label: 'مهمة سلّمها العميل بانتظار مراجعتك',
        count: cwCount('client_tasks', r => cwNormStatus(A.tasks, r) === 'submitted', allProjects) },
      { key: 'approvals', tab: 'approvals', status: '', icon: '✅', label: 'قرار اعتماد من العميل (موافقة حديثة أو طلب تعديلات)',
        count: cwCount('client_approvals', r => {
          const st = cwNormStatus(A.approvals, r);
          return st === 'changes_requested' || st === 'rejected' || (st === 'approved' && cwRecent(r, 14, ['decided_at', 'updated_at']));
        }, allProjects) },
      { key: 'changes', tab: 'changes', status: '', icon: '✏️', label: 'طلب تعديل جديد أو مُسعَّر بانتظار العميل',
        count: cwCount('change_requests', r => ['submitted', 'quoted'].includes(cwNormStatus(A.changes, r)), allProjects) },
      { key: 'quotes', tab: 'quotes', status: '', icon: '📄', label: 'رد حديث على عرض سعر (قبول أو رفض)',
        count: cwCount('quotes', r => ['accepted', 'rejected'].includes(cwNormStatus(A.quotes, r)) && cwRecent(r, 14, ['decided_at', 'updated_at']), allProjects) },
      { key: 'meetings', tab: 'meetings', status: '', icon: '📅', label: 'رد حديث على اجتماع (تأكيد أو اعتذار)',
        count: cwCount('meetings', r => ['confirmed', 'reschedule_requested'].includes(cwNormStatus(A.meetings, r)) && cwRecent(r, 14, ['responded_at', 'updated_at']), allProjects) },
      { key: 'proofs', tab: 'payments', status: 'pending', icon: '🧾', label: 'إثبات دفع بانتظار المراجعة',
        count: cwCount('payment_proofs', r => cwNormStatus(A.proofs, r) === 'pending', allProjects) },
      { key: 'support', tab: 'support', status: '', icon: '🛟', label: 'تذكرة دعم مفتوحة أو بانتظار الرد',
        count: cwCount('support_tickets', r => ['open', 'in_progress', 'waiting_client'].includes(cwNormStatus(A.support, r)), allProjects) },
      { key: 'feedback', tab: 'feedback', status: 'new', icon: '💬', label: 'ملاحظة عميل جديدة',
        count: cwCount('feedback_comments', r => cwNormStatus(A.feedback, r) === 'new', allProjects) },
      { key: 'reviews', tab: 'reviews', status: 'pending', icon: '⭐', label: 'تقييم رضا بانتظار الاعتماد',
        count: cwCount('satisfaction_reviews', r => cwNormStatus(A.reviews, r) === 'pending', allProjects) },
    ];
    return groups.filter(g => g.count > 0);
  }
  function cwAttentionTotal(allProjects) {
    return cwAttentionGroups(allProjects).reduce((s, g) => s + g.count, 0);
  }
  function cwUpdateBadge() {
    const badge = document.getElementById('cwBadge');
    if (!badge) return;
    const total = state.cw.loaded ? cwAttentionTotal(true) : 0;
    badge.style.display = total > 0 ? 'inline-flex' : 'none';
    badge.textContent = String(total);
  }
  function cwFilteredRows(cfg) {
    const q = String(state.cw.q || '').trim().toLowerCase();
    let rows = cwRowsOf(cfg.table).filter(r => {
      if (cfg.table === 'feedback_comments' && r.parent_id) return false;
      if (state.cw.projectId && String(r.project_id) !== String(state.cw.projectId)) return false;
      if (state.cw.status && cwNormStatus(cfg, r) !== state.cw.status) return false;
      if (q) {
        const hay = [cwTitle(cfg, r), cwBody(cfg, r), cwStatusLabel(cfg, r), cwProjectName(r), cwClientName(r),
          ...Object.values(r || {}).filter(v => typeof v === 'string' || typeof v === 'number')]
          .join(' ').toLowerCase();
        if (!q.split(/\s+/).every(t => hay.includes(t))) return false;
      }
      return true;
    });
    rows = rows.slice();
    if (cfg.sortFn) rows.sort(cfg.sortFn);
    else rows.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    return rows;
  }
  function cwTitle(cfg, row) {
    if (cfg.titleFn) return cfg.titleFn(row);
    return cwVal(row, 'title') || cwVal(row, 'subject') || cwVal(row, 'label') || cfg.singular;
  }
  function cwBody(cfg, row) {
    if (cfg.bodyFn) return cfg.bodyFn(row);
    return cwVal(row, 'description') || cwVal(row, 'instructions') || cwVal(row, 'scope') || cwVal(row, 'body') || cwVal(row, 'notes') || cwVal(row, 'review_text') || cwVal(row, 'comment') || cwVal(row, 'note') || '';
  }
  function cwCardHTML(cfgKey, cfg, row) {
    const st = cwNormStatus(cfg, row);
    const meta = [];
    if (!state.cw.projectId && cwProjectName(row)) meta.push('المشروع: ' + cwProjectName(row));
    if (cfg.meta) meta.push(...cfg.meta(row).filter(Boolean));
    const body = cwBody(cfg, row);
    const quick = cfg.quick ? cfg.quick(row) : [];
    const links = cfg.links ? cfg.links(row).filter(Boolean) : [];
    return `<article class="cw-card" data-cw-card="${esc(cfgKey)}:${esc(row.id)}">
      <div class="cw-card-head">
        <strong dir="auto">${esc(cwTitle(cfg, row))}</strong>
        ${cwStatusPill(cwStatusLabel(cfg, row), st)}
      </div>
      ${meta.length ? `<div class="cw-meta">${meta.map(m => `<span dir="auto">${esc(m)}</span>`).join('')}</div>` : ''}
      ${body ? `<div class="cw-body" dir="auto">${esc(body)}</div>` : ''}
      ${cfg.extra ? cfg.extra(row) : ''}
      <div class="cw-actions">
        ${quick.map(a => `<button type="button" class="btn-icon" data-cw-act="${esc(a.act)}" data-cw-cfg="${esc(cfgKey)}" data-cw-id="${esc(row.id)}" data-cw-status="${esc(a.status || '')}" data-cw-link="${esc(a.link || '')}">${esc(a.label)}</button>`).join('')}
        ${links.join('')}
        <button type="button" class="btn-icon" data-cw-act="edit" data-cw-cfg="${esc(cfgKey)}" data-cw-id="${esc(row.id)}">تعديل</button>
        <button type="button" class="btn-icon danger" data-cw-act="delete" data-cw-cfg="${esc(cfgKey)}" data-cw-id="${esc(row.id)}">حذف</button>
      </div>
    </article>`;
  }
  function cwSectionHTML(cfgKey) {
    const cfg = CW_CONFIGS[cfgKey];
    const rows = cwFilteredRows(cfg);
    const missing = !!(state.loadErrors && state.loadErrors[cfg.table]);
    return `<div class="cw-section-head">
        <div><h4>${esc(cfg.label)}</h4><p class="muted">${esc(cfg.desc)}</p></div>
        <button type="button" class="btn btn-primary btn-sm" data-cw-act="create" data-cw-cfg="${esc(cfgKey)}">${esc(cfg.createLabel)}</button>
      </div>
      ${missing ? `<div class="seed-banner cw-warning"><strong>هذا القسم غير مفعّل في قاعدة البيانات بعد</strong><span class="muted">نفّذ تحديث مساحة العميل في قاعدة البيانات ثم اضغط «تحديث البيانات». بقية اللوحة تعمل كالمعتاد.</span></div>` : ''}
      ${rows.length ? `<div class="cw-list">${rows.map(r => cwCardHTML(cfgKey, cfg, r)).join('')}</div>`
        : `<div class="cw-empty"><strong>${state.cw.q || state.cw.status ? 'لا عناصر تطابق البحث أو الفلتر' : 'لا توجد عناصر بعد في «' + esc(cfg.label) + '»'}</strong>
           ${state.cw.q || state.cw.status ? 'جرّب مسح البحث أو تغيير الحالة.' : 'أنشئ أول عنصر بالزر أعلاه، وسيظهر للعميل في مساحته.'}</div>`}`;
  }

  function cwRenderProjectOptions() {
    const sel = document.getElementById('cwProjectSelect');
    if (!sel) return;
    const q = String(state.cw.projectQuery || '').trim().toLowerCase();
    const matches = state.projects.filter(p => {
      if (!q) return true;
      return [projectTitle(p), p.client_name, p.company, p.slug].join(' ').toLowerCase().includes(q);
    });
    const list = matches.slice();
    const selected = cwProject();
    if (selected && !list.some(p => String(p.id) === String(selected.id))) list.unshift(selected);
    sel.innerHTML = `<option value="">كل المشاريع (${state.projects.length})</option>` +
      list.map(p => `<option value="${esc(p.id)}" ${String(state.cw.projectId) === String(p.id) ? 'selected' : ''}>${esc(projectTitle(p))}${p.client_name ? ' — ' + esc(p.client_name) : ''}</option>`).join('');
    sel.value = state.cw.projectId || '';
  }
  function cwTabCount(tab) {
    const keys = CW_TAB_CONFIGS[tab] || [];
    return keys.reduce((s, k) => s + cwRowsOf(CW_CONFIGS[k].table)
      .filter(r => (!state.cw.projectId || String(r.project_id) === String(state.cw.projectId))
        && !(CW_CONFIGS[k].table === 'feedback_comments' && r.parent_id)).length, 0);
  }
  function cwTabAttention(tab) {
    return cwAttentionGroups().filter(g => g.tab === tab).reduce((s, g) => s + g.count, 0);
  }
  function cwRenderTabs() {
    const box = document.getElementById('cwTabs');
    if (!box) return;
    box.innerHTML = CW_TABS.map(([key, label]) => {
      const att = cwTabAttention(key);
      const total = cwTabCount(key);
      const count = key === 'overview' ? cwAttentionTotal() : (att || total);
      return `<button type="button" role="tab" data-cw-tab="${key}" class="${state.cw.tab === key ? 'active' : ''}" aria-selected="${state.cw.tab === key}">${esc(label)}${count ? `<span class="cw-tab-count" title="${att ? 'يحتاج انتباهك' : 'عدد العناصر'}">${count}${att ? ' ⚠' : ''}</span>` : ''}</button>`;
    }).join('');
  }
  function cwRenderStatusFilter() {
    const sel = document.getElementById('cwStatusFilter');
    if (!sel) return;
    let options = [['', 'كل الحالات']];
    const tab = state.cw.tab;
    if (CW_TAB_CONFIGS[tab]) {
      const seen = new Map();
      CW_TAB_CONFIGS[tab].forEach(k => Object.entries(CW_CONFIGS[k].statuses || {}).forEach(([v, l]) => { if (!seen.has(v)) seen.set(v, l); }));
      options = options.concat([...seen.entries()]);
    } else if (tab === 'access') {
      options = options.concat([['active', 'نشط'], ['expired', 'منتهي الصلاحية'], ['revoked', 'ملغي']]);
    } else if (tab === 'audit') {
      options = [['', 'كل الفاعلين'], ['admin', 'الإدارة'], ['owner', 'العميل (المالك)'], ['viewer', 'المشاهدة'], ['finance', 'المالية'], ['system', 'النظام']];
    }
    sel.innerHTML = options.map(([v, l]) => `<option value="${esc(v)}" ${state.cw.status === v ? 'selected' : ''}>${esc(l)}</option>`).join('');
    if (!options.some(([v]) => v === state.cw.status)) { state.cw.status = ''; sel.value = ''; }
    sel.disabled = tab === 'overview';
  }
  function cwProjectSummaryHTML() {
    const p = cwProject();
    if (!p) {
      return `<div class="cw-project-summary"><strong>كل المشاريع</strong>
        <span class="muted">اختر مشروعًا من الأعلى للتركيز على عميل واحد، أو تابع كل العملاء من هنا. عند إنشاء عنصر جديد ستختار مشروعه داخل النموذج.</span></div>`;
    }
    const warrantyEnd = cwVal(p, 'warranty_end_at');
    const support = cwVal(p, 'support_enabled');
    return `<div class="cw-project-summary">
      <strong dir="auto">${esc(projectTitle(p))}</strong>
      ${p.client_name ? `<span>العميل: ${esc(p.client_name)}${p.company ? ' — ' + esc(p.company) : ''}</span>` : ''}
      <span>الحالة: ${esc(projectStatusLabel(p.status))} · التقدم ${esc(p.progress_percent || 0)}%</span>
      ${p.deadline ? `<span>الموعد النهائي: ${esc(fmtDateOnly(p.deadline))}</span>` : ''}
      ${warrantyEnd ? `<span>الضمان حتى: ${esc(fmtDateOnly(warrantyEnd))}</span>` : '<span>الضمان: غير محدد</span>'}
      <span>الدعم: ${support ? 'مفعّل' : 'غير مفعّل'}</span>
      <span style="margin-inline-start:auto;display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn-icon" data-cw-act="open-portal">رابط العميل</button>
        <button type="button" class="btn-icon" data-cw-act="goto-tab" data-cw-goto="access">روابط الوصول</button>
        <button type="button" class="btn-icon" data-cw-act="goto-tab" data-cw-goto="notifications">إشعار العميل</button>
      </span>
    </div>`;
  }
  function cwOverviewHTML() {
    const groups = cwAttentionGroups();
    const stats = Object.keys(CW_CONFIGS).map(k => {
      const cfg = CW_CONFIGS[k];
      const tab = Object.keys(CW_TAB_CONFIGS).find(t => CW_TAB_CONFIGS[t].includes(k));
      const total = cwRowsOf(cfg.table).filter(r => !state.cw.projectId || String(r.project_id) === String(state.cw.projectId)).length;
      const att = groups.filter(g => g.tab === tab).reduce((s, g) => s + g.count, 0);
      return `<button type="button" class="cw-stat" data-cw-act="goto-tab" data-cw-goto="${esc(tab)}">
        <div class="num">${total}</div><div class="lbl">${esc(cfg.label)}</div>
        ${att ? `<div class="att">⚠ ${att} يحتاج انتباهك</div>` : ''}
      </button>`;
    }).join('');
    const attention = groups.length
      ? `<div class="cw-list" style="margin-bottom:18px;">${groups.map(g => `
          <div class="attention-item"><span>${g.icon} ${g.count} ${esc(g.label)}</span>
          <button type="button" class="btn btn-outline btn-sm" data-cw-act="goto-tab" data-cw-goto="${esc(g.tab)}" data-cw-goto-status="${esc(g.status || '')}">فتح</button></div>`).join('')}</div>`
      : '<p class="muted" style="margin-bottom:18px;">✅ لا شيء يحتاج انتباهك في مساحة العميل الآن.</p>';
    const recentAudit = cwRowsOf('portal_audit_events')
      .filter(r => !state.cw.projectId || String(r.project_id) === String(state.cw.projectId))
      .slice(0, 5);
    return `${cwProjectSummaryHTML()}
      <div class="cw-section-head"><div><h4>يحتاج انتباهك</h4><p class="muted">تسليمات وقرارات وردود عملاء وإثباتات دفع وتذاكر دعم بانتظارك.</p></div></div>
      ${attention}
      <div class="cw-section-head"><div><h4>إنشاء سريع</h4></div>
        <span style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-cw-act="create" data-cw-cfg="approvals">+ طلب اعتماد</button>
          <button type="button" class="btn btn-outline btn-sm" data-cw-act="create" data-cw-cfg="tasks">+ مهمة للعميل</button>
          <button type="button" class="btn btn-outline btn-sm" data-cw-act="create" data-cw-cfg="quotes">+ عرض سعر</button>
          <button type="button" class="btn btn-outline btn-sm" data-cw-act="create" data-cw-cfg="meetings">+ اجتماع</button>
          <button type="button" class="btn btn-outline btn-sm" data-cw-act="create" data-cw-cfg="notifications">+ إشعار</button>
        </span>
      </div>
      <div class="cw-grid">${stats}</div>
      ${recentAudit.length ? `<div class="cw-section-head" style="margin-top:20px;"><div><h4>أحدث النشاط</h4></div>
        <button type="button" class="btn btn-outline btn-sm" data-cw-act="goto-tab" data-cw-goto="audit">سجل النشاط الكامل</button></div>
        <div class="cw-list">${recentAudit.map(r => cwAuditRowHTML(r)).join('')}</div>` : ''}`;
  }
  const CW_AUDIT_LABELS = {
    create: 'إنشاء عنصر', update: 'تعديل عنصر', delete: 'حذف عنصر', status_change: 'تغيير حالة',
    token_generate: 'توليد رابط وصول', token_revoke: 'إلغاء رابط وصول', token_update: 'تعديل رابط وصول',
    proof_accept: 'قبول إثبات دفع', proof_reject: 'رفض إثبات دفع', payment_created: 'إنشاء سجل دفعة',
    notification_create: 'إنشاء إشعار', support_reply: 'رد على تذكرة دعم',
    feedback_reply: 'رد على ملاحظة عميل', task_review: 'مراجعة تسليم مهمة',
    project_settings: 'تحديث ضمان/دفع/دعم المشروع', client_login: 'دخول العميل',
    client_action: 'إجراء من العميل', access: 'فتح مساحة العميل',
  };
  function cwAuditRowHTML(r) {
    const actor = cwVal(r, 'actor_role') || 'admin';
    const actorLabel = { admin: 'الإدارة', owner: 'العميل (المالك)', viewer: 'المشاهدة', finance: 'المالية', client: 'العميل', system: 'النظام' }[actor] || 'الإدارة';
    const action = cwVal(r, 'action') || '';
    const entity = cwVal(r, 'entity_table') || '';
    const details = cwVal(r, 'details');
    let detailText = '';
    if (details && typeof details === 'object') detailText = details.title || details.status || details.label || '';
    else if (details) detailText = String(details);
    return `<div class="cw-audit-row">
      <strong>${esc(CW_AUDIT_LABELS[action] || 'نشاط')}</strong>
      <span class="pill">${esc(actorLabel)}</span>
      ${entity ? `<span>${esc(CW_TABLE_LABELS[entity] || 'عنصر')}</span>` : ''}
      ${cwProjectName(r) && !state.cw.projectId ? `<span dir="auto">${esc(cwProjectName(r))}</span>` : ''}
      ${detailText ? `<span class="muted" dir="auto">${esc(detailText)}</span>` : ''}
      <span class="muted" style="margin-inline-start:auto;">${esc(fmtDate(r.created_at))}</span>
    </div>`;
  }
  function cwAuditHTML() {
    const q = String(state.cw.q || '').trim().toLowerCase();
    const rows = cwRowsOf('portal_audit_events').filter(r => {
      if (state.cw.projectId && String(r.project_id) !== String(state.cw.projectId)) return false;
      if (state.cw.status && String(cwVal(r, 'actor_role') || 'admin') !== state.cw.status) return false;
      if (q) {
        const hay = [cwVal(r, 'action'), CW_AUDIT_LABELS[cwVal(r, 'action')], cwVal(r, 'entity_table'),
          CW_TABLE_LABELS[cwVal(r, 'entity_table')], cwProjectName(r), JSON.stringify(cwVal(r, 'details') || '')]
          .join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).slice(0, 200);
    const missing = !!(state.loadErrors && state.loadErrors.portal_audit_events);
    return `<div class="cw-section-head"><div><h4>سجل النشاط والوصول</h4>
      <p class="muted">من فعل ماذا ومتى في مساحة العميل. يُسجَّل نشاط الإدارة تلقائيًا عند الإنشاء والتعديل وتغيير الحالات وروابط الوصول.</p></div></div>
      ${missing ? `<div class="seed-banner cw-warning"><strong>سجل النشاط غير مفعّل في قاعدة البيانات بعد</strong><span class="muted">نفّذ تحديث مساحة العميل ثم اضغط «تحديث البيانات».</span></div>` : ''}
      ${rows.length ? `<div class="cw-list">${rows.map(r => cwAuditRowHTML(r)).join('')}</div>`
        : `<div class="cw-empty"><strong>لا نشاط مسجل بعد</strong>ستظهر هنا إجراءات الإدارة والعميل على هذا المشروع.</div>`}`;
  }
  function cwShareText(project, title, body, link) {
    const s = state.settings || {};
    const studio = pick(s.site_name, 'ar') || s.studio_name || s.owner_name || 'Red1 Studio';
    const lines = [];
    lines.push(project && project.client_name ? `مرحبًا ${project.client_name}،` : 'مرحبًا،');
    if (title) lines.push(title);
    if (body) lines.push(body);
    if (project) lines.push(`المشروع: ${projectTitle(project)}`);
    if (link) lines.push(link);
    lines.push(`— ${studio}`);
    return lines.join('\n');
  }
  function cwWhatsAppHref(project, text) {
    const digits = String((project && project.client_phone) || '').replace(/[^0-9]/g, '');
    if (!digits) return '';
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }
  function cwMailHref(project, title, text) {
    const email = String((project && project.client_email) || '').trim();
    if (!email) return '';
    return `mailto:${email}?subject=${encodeURIComponent(title || 'تحديث على مشروعك')}&body=${encodeURIComponent(text)}`;
  }
  const CW_NOTIFY_TEMPLATES = [
    ['general', 'تذكير عام', 'تذكير بخصوص مشروعك', 'نذكّرك بمتابعة آخر تحديثات مشروعك في مساحة العميل، ولا تتردد في مراسلتنا لأي استفسار.'],
    ['approval', 'طلب اعتماد', 'طلب اعتماد بانتظار قرارك', 'أضفنا طلب اعتماد جديدًا في مساحة العميل. يرجى مراجعته واعتماده أو طلب التعديلات التي تريدها.'],
    ['task', 'مهمة مطلوبة', 'مهمة مطلوبة منك لاستكمال المشروع', 'نحتاج منك إنجاز المهمة المضافة في مساحة العميل حتى نكمل العمل دون تأخير. شكرًا لتعاونك.'],
    ['meeting', 'دعوة اجتماع', 'دعوة لاجتماع بخصوص مشروعك', 'اقترحنا موعد اجتماع جديدًا في مساحة العميل. يرجى تأكيد الموعد أو الاعتذار واقتراح بديل.'],
    ['payment', 'دفعة مستحقة', 'دفعة مستحقة على مشروعك', 'يوجد قسط دفع مستحق في مساحة العميل. يمكنك الدفع عبر الرابط المرفق ثم رفع إثبات الدفع هناك.'],
    ['delivery', 'التسليم جاهز', 'تسليم مشروعك جاهز', 'أصبحت بنود التسليم جاهزة في مساحة العميل. يرجى مراجعتها وتأكيد الاستلام.'],
    ['support', 'رد الدعم', 'رد جديد على تذكرة الدعم', 'أضفنا ردًا جديدًا على تذكرة الدعم الخاصة بك في مساحة العميل.'],
    ['quote', 'عرض سعر', 'عرض سعر جديد بانتظار مراجعتك', 'أضفنا عرض سعر جديدًا في مساحة العميل. يرجى مراجعة البنود والشروط وقبوله أو رفضه.'],
  ];
  function cwNotificationsHTML() {
    const p = cwProject();
    return `<div class="cw-inline-form">
        <div class="cw-section-head" style="margin-bottom:10px;">
          <div><h4>إشعار جديد للعميل</h4>
          <p class="muted">${p ? 'سيظهر الإشعار داخل مساحة عميل «' + esc(projectTitle(p)) + '».' : 'اختر مشروعًا من الأعلى أولًا حتى يصل الإشعار إلى العميل الصحيح.'}
          المشاركة عبر واتساب أو البريد تفتح التطبيق بالنص جاهزًا — لا يُرسل أي شيء تلقائيًا.</p></div>
        </div>
        <div class="form-grid">
          <div class="field"><label for="cwNotifyTemplate">قالب جاهز</label>
            <select class="input" id="cwNotifyTemplate">${CW_NOTIFY_TEMPLATES.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></div>
          <div class="field"><label for="cwNotifyKind">النوع</label>
            <select class="input" id="cwNotifyKind">${CW_CONFIGS.notifications.fields.find(f => f.key === 'kind').options.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></div>
          <div class="field full"><label for="cwNotifyTitle">عنوان الإشعار</label><input class="input" id="cwNotifyTitle"></div>
          <div class="field full"><label for="cwNotifyBody">نص الإشعار</label><textarea class="textarea" id="cwNotifyBody" rows="3"></textarea></div>
          <div class="field full"><label for="cwNotifyLink">رابط للمشاركة الخارجية فقط (اختياري، لا يُحفظ داخل الإشعار)</label><input class="input" id="cwNotifyLink" dir="ltr" placeholder="https://…"></div>
        </div>
        <div class="cw-actions">
          <button type="button" class="btn btn-primary btn-sm" data-cw-act="notify-save">حفظ الإشعار في مساحة العميل</button>
          <button type="button" class="btn btn-outline btn-sm" data-cw-act="notify-share-wa">مشاركة واتساب</button>
          <button type="button" class="btn btn-outline btn-sm" data-cw-act="notify-share-mail">مشاركة بالبريد</button>
          <button type="button" class="btn btn-outline btn-sm" data-cw-act="notify-copy">نسخ النص</button>
        </div>
        ${p && !p.client_phone ? '<p class="muted" style="font-size:12.5px;margin-top:10px;">لا يوجد رقم هاتف للعميل في بيانات المشروع — أضفه من محرر المشروع لتفعيل مشاركة واتساب.</p>' : ''}
        ${p && !p.client_email ? '<p class="muted" style="font-size:12.5px;margin-top:6px;">لا يوجد بريد للعميل في بيانات المشروع — أضفه من محرر المشروع لتفعيل المشاركة بالبريد.</p>' : ''}
      </div>
      ${cwSectionHTML('notifications')}`;
  }
  function cwDeliverySettingsHTML() {
    const p = cwProject();
    if (!p) {
      return `<div class="seed-banner cw-warning"><strong>اختر مشروعًا لإدارة ضمانه ودعمه</strong>
        <span class="muted">بنود التسليم أدناه تعرض كل المشاريع، لكن إعدادات الضمان ورابط الدفع والدعم تُضبط لكل مشروع على حدة.</span></div>`;
    }
    const ws = cwVal(p, 'warranty_start_at') || '';
    const we = cwVal(p, 'warranty_end_at') || '';
    const pay = cwVal(p, 'payment_link') || '';
    const support = !!cwVal(p, 'support_enabled');
    return `<div class="cw-inline-form">
      <div class="cw-section-head" style="margin-bottom:10px;">
        <div><h4>الضمان والدفع والدعم — ${esc(projectTitle(p))}</h4>
        <p class="muted">تظهر هذه الإعدادات للعميل في مساحته: مدة الضمان، رابط دفع عام للمشروع، وإتاحة تذاكر الدعم.</p></div>
      </div>
      <div class="form-grid">
        <div class="field"><label for="cwWarrantyStart">بداية الضمان</label><input class="input" id="cwWarrantyStart" type="date" value="${esc(String(ws).slice(0, 10))}"></div>
        <div class="field"><label for="cwWarrantyEnd">نهاية الضمان</label><input class="input" id="cwWarrantyEnd" type="date" value="${esc(String(we).slice(0, 10))}"></div>
        <div class="field full"><label for="cwProjectPaymentLink">رابط دفع المشروع</label><input class="input" id="cwProjectPaymentLink" dir="ltr" placeholder="https://…" value="${esc(pay)}"></div>
        <div class="field full"><label class="cw-checkline"><input type="checkbox" id="cwSupportEnabled" ${support ? 'checked' : ''}> تفعيل الدعم الفني لهذا المشروع (يستطيع العميل فتح تذاكر دعم)</label></div>
      </div>
      <div class="cw-actions">
        <button type="button" class="btn btn-primary btn-sm" data-cw-act="project-settings-save">حفظ إعدادات الضمان والدفع والدعم</button>
        ${pay && cwIsUrl(pay) ? `<a class="btn-icon" href="${esc(pay)}" target="_blank" rel="noopener">فتح رابط الدفع</a>` : ''}
      </div>
    </div>`;
  }
  const CW_ROLE_LABELS = { owner: 'المالك (كل الصلاحيات)', viewer: 'مشاهدة فقط', finance: 'المالية فقط' };
  function cwTokenStatus(tk) {
    if (tk.revoked_at) return 'revoked';
    if (tk.expires_at && new Date(tk.expires_at) <= new Date()) return 'expired';
    return 'active';
  }
  function cwAccessHTML() {
    const p = cwProject();
    const q = String(state.cw.q || '').trim().toLowerCase();
    const tokens = (state.portalTokens || []).filter(tk => {
      if (state.cw.projectId && String(tk.project_id) !== String(state.cw.projectId)) return false;
      if (state.cw.status && cwTokenStatus(tk) !== state.cw.status) return false;
      if (q) {
        const hay = [cwVal(tk, 'label'), CW_ROLE_LABELS[cwVal(tk, 'role')], cwProjectName(tk)].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const last = state.lastGeneratedLink;
    const lastProject = last ? projectById(last.projectId) : null;
    const showLast = last && (!state.cw.projectId || String(last.projectId) === String(state.cw.projectId));
    const shareText = showLast ? cwShareText(lastProject, 'رابط مساحة العميل الخاصة بمشروعك', 'تابع تقدم مشروعك واعتماداتك ودفعاتك من هذا الرابط السري. لا تشاركه مع أي شخص آخر.', last.url) : '';
    return `<div class="cw-inline-form">
        <div class="cw-section-head" style="margin-bottom:10px;">
          <div><h4>توليد رابط وصول جديد</h4>
          <p class="muted">يمكن أن توجد عدة روابط نشطة للمشروع نفسه (للمالك والمشاهدة والمالية). الرابط نفسه هو المفتاح، ويمكن حمايته برقم سري إضافي. انسخ الرابط فور توليده — لا يُحفظ بصيغة قابلة للقراءة.</p></div>
        </div>
        <div class="form-grid">
          ${p ? '' : `<div class="field"><label for="cwTokenProject">المشروع</label>
            <select class="input" id="cwTokenProject"><option value="">— اختر مشروعًا —</option>
            ${state.projects.map(pr => `<option value="${esc(pr.id)}">${esc(projectTitle(pr))}${pr.client_name ? ' — ' + esc(pr.client_name) : ''}</option>`).join('')}</select></div>`}
          <div class="field"><label for="cwTokenLabel">اسم الرابط (لمن هذا الرابط؟)</label><input class="input" id="cwTokenLabel" placeholder="مثال: صاحب الشركة"></div>
          <div class="field"><label for="cwTokenRole">صلاحية الرابط</label>
            <select class="input" id="cwTokenRole">${Object.entries(CW_ROLE_LABELS).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></div>
          <div class="field"><label for="cwTokenPin">رقم سري إضافي (اختياري، 4–10 أرقام)</label><input class="input" id="cwTokenPin" inputmode="numeric" autocomplete="off" placeholder="اتركه فارغًا دون رقم سري" dir="ltr"></div>
          <div class="field"><label for="cwTokenExpiry">انتهاء الصلاحية</label>
            <select class="input" id="cwTokenExpiry"><option value="30">30 يومًا</option><option value="90" selected>90 يومًا</option><option value="365">365 يومًا</option><option value="0">لا ينتهي أبدًا</option></select></div>
          <div class="field full"><label class="cw-checkline"><input type="checkbox" id="cwTokenReplace"> إلغاء كل الروابط النشطة الأخرى لهذا المشروع عند توليد هذا الرابط</label></div>
        </div>
        <div class="cw-actions">
          <button type="button" class="btn btn-primary btn-sm" data-cw-act="token-generate">توليد رابط الوصول</button>
        </div>
        ${showLast ? `<div class="cw-note ok" style="margin-top:14px;">
          <strong>رابط جديد${last.label ? ' — ' + esc(last.label) : ''} (${esc(CW_ROLE_LABELS[last.role] || CW_ROLE_LABELS.owner)}):</strong>
          انسخه الآن وشاركه مع العميل. لن يظهر مرة أخرى.
          <div class="portal-link-row" style="margin-top:10px;">
            <input class="input" id="cwLastLink" readonly value="${esc(last.url)}">
            <button type="button" class="btn btn-outline btn-sm" data-cw-act="copy-last-link">نسخ الرابط</button>
            <a class="btn btn-primary btn-sm" href="${esc(last.url)}" target="_blank" rel="noopener">فتح صفحة العميل</a>
          </div>
          <div class="cw-actions">
            ${lastProject && lastProject.client_phone ? `<a class="btn-icon" href="${esc(cwWhatsAppHref(lastProject, shareText))}" target="_blank" rel="noopener">مشاركة واتساب</a>` : ''}
            ${lastProject && lastProject.client_email ? `<a class="btn-icon" href="${esc(cwMailHref(lastProject, 'رابط مساحة العميل — ' + projectTitle(lastProject), shareText))}">مشاركة بالبريد</a>` : ''}
          </div>
        </div>` : ''}
      </div>
      <div class="cw-section-head"><div><h4>روابط الوصول ${p ? '— ' + esc(projectTitle(p)) : '(كل المشاريع)'}</h4>
      <p class="muted">عدّل الاسم والصلاحية والانتهاء والرقم السري، أو ألغِ أي رابط فورًا.</p></div></div>
      ${tokens.length ? `<div class="cw-list">${tokens.map(tk => {
        const st = cwTokenStatus(tk);
        const stLabel = { active: 'نشط', expired: 'منتهي الصلاحية', revoked: 'ملغي' }[st];
        const isLast = last && String(last.tokenId || '') === String(tk.id);
        return `<article class="cw-card">
          <div class="cw-card-head"><strong dir="auto">${esc(cwVal(tk, 'label') || 'رابط دون اسم')}</strong>
            ${cwStatusPill(stLabel, st === 'active' ? 'approved' : st === 'expired' ? 'pending' : 'cancelled')}</div>
          <div class="cw-meta">
            ${!state.cw.projectId && cwProjectName(tk) ? `<span dir="auto">المشروع: ${esc(cwProjectName(tk))}</span>` : ''}
            <span>الصلاحية: ${esc(CW_ROLE_LABELS[cwVal(tk, 'role')] || CW_ROLE_LABELS.owner)}</span>
            <span>${cwVal(tk, 'pin_hash') ? '🔒 محمي برقم سري' : 'دون رقم سري'}</span>
            <span>أُنشئ: ${esc(fmtDate(tk.created_at))}</span>
            <span>${tk.expires_at ? 'ينتهي: ' + esc(fmtDate(tk.expires_at)) : 'لا ينتهي'}</span>
            ${tk.last_accessed_at ? `<span>آخر دخول: ${esc(fmtDate(tk.last_accessed_at))}</span>` : '<span>لم يدخل العميل بعد</span>'}
            ${tk.revoked_at ? `<span>أُلغي: ${esc(fmtDate(tk.revoked_at))}</span>` : ''}
          </div>
          <div class="cw-actions">
            ${isLast ? '<button type="button" class="btn-icon" data-cw-act="copy-last-link">نسخ الرابط</button>' : ''}
            <button type="button" class="btn-icon" data-cw-act="token-edit" data-cw-id="${esc(tk.id)}">تعديل الاسم والصلاحية والرقم السري</button>
            ${st === 'active' ? `<button type="button" class="btn-icon danger" data-cw-act="token-revoke" data-cw-id="${esc(tk.id)}">إلغاء الرابط</button>` : ''}
          </div>
        </article>`;
      }).join('')}</div>`
      : `<div class="cw-empty"><strong>لا توجد روابط وصول بعد</strong>ولّد أول رابط من النموذج أعلاه وشاركه مع العميل.</div>`}`;
  }
  function renderClientWorkspace() {
    const root = document.getElementById('cwContent');
    if (!root) return;
    cwRenderProjectOptions();
    cwRenderTabs();
    cwRenderStatusFilter();
    cwUpdateBadge();
    const warnBox = document.getElementById('cwWarning');
    if (warnBox) {
      const missing = cwMissingTables();
      warnBox.innerHTML = missing.length && state.cw.loaded
        ? `<div class="seed-banner cw-warning"><strong>بعض أقسام مساحة العميل غير مفعّلة في قاعدة البيانات بعد (${missing.length})</strong>
           <span class="muted">الأقسام المتأثرة: ${esc(missing.map(t => CW_TABLE_LABELS[t] || t).join('، '))}. نفّذ تحديث مساحة العميل في قاعدة البيانات ثم اضغط «تحديث البيانات». بقية لوحة التحكم تعمل كالمعتاد ولن تُفقد أي بيانات.</span></div>`
        : '';
    }
    const tab = state.cw.tab;
    if (!state.cw.loaded) { root.innerHTML = '<p class="muted">جارٍ تحميل مساحة العميل…</p>'; return; }
    if (tab === 'overview') root.innerHTML = cwOverviewHTML();
    else if (tab === 'notifications') { root.innerHTML = cwNotificationsHTML(); cwFillNotifyTemplate(); }
    else if (tab === 'access') root.innerHTML = cwAccessHTML();
    else if (tab === 'audit') root.innerHTML = cwAuditHTML();
    else if (tab === 'delivery') root.innerHTML = cwDeliverySettingsHTML() + cwSectionHTML('delivery');
    else if (tab === 'payments') root.innerHTML = cwSectionHTML('installments') + '<div style="height:22px;"></div>' + cwSectionHTML('proofs');
    else if (CW_TAB_CONFIGS[tab]) root.innerHTML = CW_TAB_CONFIGS[tab].map(k => cwSectionHTML(k)).join('');
    else root.innerHTML = cwOverviewHTML();
  }
  function cwFillNotifyTemplate() {
    const sel = document.getElementById('cwNotifyTemplate');
    if (!sel) return;
    const tpl = CW_NOTIFY_TEMPLATES.find(t => t[0] === sel.value) || CW_NOTIFY_TEMPLATES[0];
    const title = document.getElementById('cwNotifyTitle');
    const body = document.getElementById('cwNotifyBody');
    const kind = document.getElementById('cwNotifyKind');
    if (title && !title.value) title.value = tpl[2];
    if (body && !body.value) body.value = tpl[3];
    if (kind) kind.value = tpl[0];
  }
  function openClientWorkspace(projectId, tab, status) {
    if (projectId) state.cw.projectId = String(projectId);
    if (tab) state.cw.tab = tab;
    if (status !== undefined) state.cw.status = status || '';
    switchView('workspace');
  }

  function cwFieldHTML(cfg, field, row, projectId) {
    const id = 'cw_f_' + field.key;
    let value = row ? cwVal(row, field.key, field.aliases) : undefined;
    if (field.virtual && cfg.fillVirtual && row) value = cfg.fillVirtual(row)[field.key];
    if (value === undefined || value === null) {
      if (field.key === 'status') value = cfg.defaultStatus || '';
      else if (field.key === 'currency') {
        const p = projectId ? projectById(projectId) : cwProject();
        value = (p && p.currency) || (state.settings && state.settings.default_currency) || 'DZD';
      } else if (field.key === 'audience') value = 'client';
      else if (field.key === 'priority') value = 'normal';
      else if (field.key === 'quote_currency') { const p2 = projectId ? projectById(projectId) : cwProject(); value = (p2 && p2.currency) || (state.settings && state.settings.default_currency) || 'DZD'; }
      else value = '';
    }
    const label = `<label for="${id}">${esc(field.label)}${field.required ? ' *' : ''}</label>`;
    const hint = field.hint ? `<div class="field-hint">${esc(field.hint)}</div>` : '';
    let control = '';
    if (field.type === 'textarea') {
      control = `<textarea class="textarea" id="${id}" rows="${field.rows || 3}" placeholder="${esc(field.placeholder || '')}">${esc(value)}</textarea>`;
    } else if (field.type === 'select' || field.statusField) {
      const options = field.statusField ? Object.entries(cfg.statuses || {}) : (field.options || []);
      control = `<select class="input" id="${id}">${options.map(([v, l]) => `<option value="${esc(v)}" ${String(value) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
    } else if (field.type === 'currency') {
      control = `<select class="input" id="${id}">${currencyOptionsHtml(value)}</select>`;
    } else if (field.type === 'invoice') {
      const invoices = state.invoices.filter(inv => !projectId || !inv.project_id || String(inv.project_id) === String(projectId));
      control = `<select class="input" id="${id}"><option value="">— دون فاتورة —</option>${invoices.map(inv =>
        `<option value="${esc(inv.id)}" ${String(value) === String(inv.id) ? 'selected' : ''}>${esc(inv.number || 'فاتورة')} — ${esc(inv.client_name || '')} (المتبقي ${esc(fmtMoney(invRemaining(inv), inv.currency))})</option>`).join('')}</select>`;
    } else if (field.type === 'installment') {
      const list = cwRowsOf('payment_installments').filter(r => !projectId || String(r.project_id) === String(projectId));
      control = `<select class="input" id="${id}"><option value="">— دون قسط —</option>${list.map(r =>
        `<option value="${esc(r.id)}" ${String(value) === String(r.id) ? 'selected' : ''}>${esc(cwTitle(CW_CONFIGS.installments, r))} — ${esc(fmtMoney(cwVal(r, 'amount') || 0, cwVal(r, 'currency')))}</option>`).join('')}</select>`;
    } else if (field.type === 'checkbox') {
      control = `<label class="cw-checkline"><input type="checkbox" id="${id}" ${value ? 'checked' : ''}> ${esc(field.label)}</label>`;
      return `<div class="field ${field.full ? 'full' : ''}">${control}${hint}</div>`;
    } else if (field.type === 'date') {
      control = `<input class="input" id="${id}" type="date" value="${esc(String(value).slice(0, 10))}">`;
    } else if (field.type === 'datetime') {
      control = `<input class="input" id="${id}" type="datetime-local" value="${esc(cwDateTimeInput(value))}">`;
    } else if (field.type === 'number' || field.type === 'money') {
      control = `<input class="input" id="${id}" type="number" step="${field.step || (field.type === 'money' ? '0.01' : '1')}" ${field.min !== undefined ? `min="${field.min}"` : ''} ${field.max !== undefined ? `max="${field.max}"` : ''} value="${esc(value)}" placeholder="${esc(field.placeholder || '')}">`;
    } else {
      control = `<input class="input" id="${id}" type="${field.type === 'url' ? 'url' : 'text'}" value="${esc(value)}" placeholder="${esc(field.placeholder || '')}" ${field.dir ? `dir="${field.dir}"` : ''}>`;
    }
    return `<div class="field ${field.full ? 'full' : ''}">${label}${control}${hint}</div>`;
  }
  function openCwForm(cfgKey, row, presetProjectId) {
    const cfg = CW_CONFIGS[cfgKey];
    if (!cfg) return;
    if (blockIfPreview('projects')) return;
    const isEdit = !!row;
    const projectId = (row && row.project_id) || presetProjectId || state.cw.projectId || '';
    const missing = !!(state.loadErrors && state.loadErrors[cfg.table]);
    openModal((isEdit ? 'تعديل ' : 'إنشاء ') + cfg.singular, `
      ${missing ? `<div class="seed-banner cw-warning"><strong>هذا القسم غير مفعّل في قاعدة البيانات بعد</strong><span class="muted">قد لا يُحفظ هذا العنصر قبل تنفيذ تحديث مساحة العميل في قاعدة البيانات.</span></div>` : ''}
      <div class="form-grid">
        <div class="field full"><label for="cw_f_project">المشروع *</label>
          <select class="input" id="cw_f_project"><option value="">— اختر مشروعًا —</option>
          ${state.projects.map(p => `<option value="${esc(p.id)}" ${String(projectId) === String(p.id) ? 'selected' : ''}>${esc(projectTitle(p))}${p.client_name ? ' — ' + esc(p.client_name) : ''}</option>`).join('')}
          </select></div>
        ${cfg.fields.map(f => cwFieldHTML(cfg, f, row, projectId)).join('')}
      </div>
      <div id="cw_form_status" class="form-status cw-form-status"></div>
    `, `<button type="button" class="btn btn-outline" id="cw_form_cancel">إلغاء</button>
        <button type="button" class="btn btn-primary" id="cw_form_save">${isEdit ? 'حفظ التغييرات' : 'إنشاء وإظهار للعميل'}</button>`);
    const setStatus = (kind, msg) => {
      const box = document.getElementById('cw_form_status');
      if (box) { box.className = 'form-status cw-form-status show ' + kind; box.textContent = msg; }
    };
    document.getElementById('cw_form_cancel').addEventListener('click', closeModal);
    document.getElementById('cw_form_save').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const pid = val('cw_f_project');
      if (!pid) { setStatus('error', 'اختر المشروع أولًا.'); return; }
      const vals = {};
      const payload = { project_id: pid };
      for (const field of cfg.fields) {
        const el = document.getElementById('cw_f_' + field.key);
        if (!el) continue;
        let v = field.type === 'checkbox' ? !!el.checked : String(el.value ?? '').trim();
        vals[field.key] = v;
        if (field.virtual) continue;
        if (field.type === 'number' || field.type === 'money') v = v === '' ? null : Number(v);
        else if (field.type === 'datetime') v = v ? new Date(v).toISOString() : null;
        else if (field.type === 'date') v = v || null;
        else if ((field.key === 'invoice_id' || field.key === 'installment_id') && !v) v = null;
        payload[field.key] = v;
      }
      for (const field of cfg.fields) {
        if (!field.required || field.virtual) continue;
        const v = payload[field.key];
        if (v === null || v === undefined || v === '') { setStatus('error', 'الحقل المطلوب ناقص: ' + field.label + '.'); return; }
        if ((field.type === 'number' || field.type === 'money') && !Number.isFinite(Number(v))) { setStatus('error', 'قيمة غير صحيحة في: ' + field.label + '.'); return; }
      }
      for (const field of cfg.fields) {
        if (field.type === 'url' && payload[field.key] && !cwIsUrl(payload[field.key])) {
          setStatus('error', 'الرابط غير صحيح في: ' + field.label + '. يجب أن يبدأ بـ https://'); return;
        }
        if ((field.type === 'money' || field.type === 'number') && payload[field.key] !== null && payload[field.key] !== undefined
            && field.min !== undefined && Number(payload[field.key]) < field.min) {
          setStatus('error', 'القيمة في «' + field.label + '» لا يمكن أن تقل عن ' + field.min + '.'); return;
        }
      }
      let finalPayload = payload;
      try { if (cfg.transform) finalPayload = cfg.transform({ ...payload }, row, vals) || payload; }
      catch (err) { setStatus('error', localizeMessage(err.message || err)); return; }
      if (cfg.validate) {
        const err = cfg.validate(finalPayload, row);
        if (err) { setStatus('error', err); return; }
      }
      if (!canWrite()) { setStatus('error', 'لم يتم إعداد الاتصال بقاعدة البيانات. اضبط ملف js/config.js أولًا.'); return; }
      btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
      try {
        const dbPayload = cwPayload(cfg.table, finalPayload, row, cfg.fields);
        const saved = isEdit ? await DB.update(cfg.table, row.id, dbPayload) : await DB.insert(cfg.table, dbPayload);
        await cwReloadTable(cfg.table);
        const savedRow = (saved && saved.id ? cwRowsOf(cfg.table).find(r => String(r.id) === String(saved.id)) : null) || saved || { ...row, ...finalPayload };
        if (cfg.afterSave) {
          try { await cfg.afterSave(savedRow, vals, !isEdit); }
          catch (e) { console.warn('إجراء إضافي بعد الحفظ لم يكتمل:', e && e.message); }
        }
        const shouldNotify = cfg.notifyTitle && cfg.notifyTitle(savedRow, !isEdit)
          && (isEdit ? (cfg.notifyWhen ? cfg.notifyWhen(savedRow, false, row) : true)
                     : (cfg.notifyOnCreate !== false && (!cfg.notifyWhen || cfg.notifyWhen(savedRow, true, null))));
        if (shouldNotify) {
          await cwNotifyClient(pid, cfg.notifyTitle(savedRow, !isEdit),
            `${cfg.singular}: ${cwTitle(cfg, savedRow)} — الحالة: ${cwStatusLabel(cfg, savedRow)}`, cfgKey, savedRow && savedRow.id);
        }
        await cwAudit(pid, isEdit ? 'update' : 'create', cfg.table, savedRow && savedRow.id,
          { title: cwTitle(cfg, savedRow), status: cwNormStatus(cfg, savedRow) });
        closeModal();
        renderClientWorkspace();
        renderDaily();
        const dropped = DB.enabled && saved && typeof saved === 'object'
          ? Object.keys(dbPayload).filter(k => !(k in saved)) : [];
        if (dropped.length) {
          showGlobalStatus('error', 'تم الحفظ، لكن بعض الحقول لم تُحفظ لأن تحديث قاعدة البيانات لم يُنفّذ بعد. نفّذ تحديث مساحة العميل ثم عدّل العنصر من جديد.');
        } else {
          showGlobalStatus('success', isEdit ? 'تم حفظ التغييرات.' : 'تم إنشاء العنصر وسيظهر للعميل في مساحته.');
        }
      } catch (err) {
        console.error(err);
        setStatus('error', cwErrorText(err, cfg));
        btn.disabled = false; btn.textContent = isEdit ? 'حفظ التغييرات' : 'إنشاء وإظهار للعميل';
      }
    });
  }
  function cwErrorText(err, cfg) {
    const msg = String((err && err.message) || err || '');
    if (/relation|does not exist|schema cache|could not find the table/i.test(msg)) {
      return 'هذا القسم غير مفعّل في قاعدة البيانات بعد. نفّذ تحديث مساحة العميل في قاعدة البيانات ثم حاول من جديد.';
    }
    if (/duplicate key|unique constraint|already exists/i.test(msg)) {
      return 'يوجد عنصر مكرر يمنع الحفظ. راجع العناصر الموجودة ثم حاول من جديد.';
    }
    return localizeMessage(msg);
  }
  async function cwApplyPatch(cfgKey, row, patch, opts) {
    const cfg = CW_CONFIGS[cfgKey];
    const options = opts || {};
    const dbPatch = cwPayload(cfg.table, patch, row, cfg.fields);
    const saved = await DB.update(cfg.table, row.id, dbPatch);
    await cwReloadTable(cfg.table);
    const savedRow = cwRowsOf(cfg.table).find(r => String(r.id) === String(row.id)) || saved || { ...row, ...patch };
    if (options.notify !== false && cfg.notifyTitle && cfg.notifyTitle(savedRow, false)) {
      await cwNotifyClient(savedRow.project_id || row.project_id, cfg.notifyTitle(savedRow, false),
        options.notifyBody || `${cfg.singular}: ${cwTitle(cfg, savedRow)} — الحالة: ${cwStatusLabel(cfg, savedRow)}`, cfgKey, row.id);
    }
    await cwAudit(savedRow.project_id || row.project_id, options.auditAction || 'status_change', cfg.table, row.id,
      { title: cwTitle(cfg, savedRow), status: cwNormStatus(cfg, savedRow), ...(options.auditDetails || {}) });
    renderClientWorkspace();
    renderDaily();
    return savedRow;
  }
  async function cwDeleteRow(cfgKey, row) {
    const cfg = CW_CONFIGS[cfgKey];
    if (!(await confirmDialog(`حذف «${cwTitle(cfg, row)}» نهائيًا؟ لن يظهر للعميل بعد الآن ولا يمكن التراجع.`, 'حذف'))) return;
    try {
      await DB.remove(cfg.table, row.id);
      await cwReloadTable(cfg.table);
      await cwAudit(row.project_id, 'delete', cfg.table, row.id, { title: cwTitle(cfg, row) });
      renderClientWorkspace();
      renderDaily();
      showGlobalStatus('success', 'تم حذف العنصر.');
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', cwErrorText(err, cfg));
    }
  }
  async function cwCopyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showGlobalStatus('success', successMsg || 'تم النسخ.');
    } catch (e) {
      showGlobalStatus('error', 'فشل النسخ. انسخ النص يدويًا.');
    }
  }

  async function cwHandleCustomAction(cfgKey, row, act, btn) {
    const cfg = CW_CONFIGS[cfgKey];
    try {
      if (act === 'status') {
        const next = btn.dataset.cwStatus;
        const quick = (cfg.quick ? cfg.quick(row) : []).find(a => a.act === 'status' && a.status === next);
        if (quick && quick.confirm && !(await confirmDialog(quick.confirm, 'تأكيد'))) return;
        const patch = { status: next, ...((quick && quick.patch) || {}) };
        if (cfgKey === 'approvals' && ['approved', 'changes_requested', 'rejected'].includes(next) && !patch.decided_at) patch.decided_at = new Date().toISOString();
        if (cfgKey === 'meetings' && ['confirmed', 'reschedule_requested'].includes(next) && !patch.responded_at) patch.responded_at = new Date().toISOString();
        await cwApplyPatch(cfgKey, row, patch);
        showGlobalStatus('success', 'تم تحديث الحالة إلى: ' + (cfg.statuses[next] || next) + '.');
        return;
      }
      if (act === 'copy-link') { await cwCopyText(btn.dataset.cwLink || '', 'تم نسخ رابط الدفع.'); return; }
      if (act === 'task-accept') {
        if (!(await confirmDialog('قبول تسليم العميل لهذه المهمة؟', 'قبول التسليم'))) return;
        await cwApplyPatch(cfgKey, row, { status: 'accepted', reviewed_at: new Date().toISOString() },
          { auditAction: 'task_review', notifyBody: `تم قبول تسليمك للمهمة: ${cwTitle(cfg, row)}. شكرًا لك.` });
        showGlobalStatus('success', 'تم قبول تسليم المهمة.');
        return;
      }
      if (act === 'task-redo') {
        const feedback = await promptDialog('اكتب ما يجب على العميل تصحيحه أو إعادة تسليمه:', 'طلب إعادة التسليم');
        if (!feedback) return;
        await cwApplyPatch(cfgKey, row, { status: 'redo', review_note: feedback, reviewed_at: new Date().toISOString() },
          { auditAction: 'task_review', notifyBody: `نحتاج إعادة تسليم المهمة: ${cwTitle(cfg, row)}. ملاحظتنا: ${feedback}` });
        showGlobalStatus('success', 'تم طلب إعادة التسليم مع ملاحظتك.');
        return;
      }
      if (act === 'feedback-reply') {
        const reply = await promptDialog('اكتب ردّك على ملاحظة العميل:', 'الرد على العميل');
        if (!reply) return;
        const replyRow = await DB.insert('feedback_comments', {
          project_id: row.project_id, parent_id: row.id,
          preview_version: cwVal(row, 'preview_version') || '',
          screen_label: cwVal(row, 'screen_label') || '',
          author_role: 'admin', body: reply, status: 'resolved',
        });
        await cwReloadTable('feedback_comments');
        const nextStatus = cwNormStatus(cfg, row) === 'new' ? 'in_progress' : cwNormStatus(cfg, row);
        if (nextStatus !== cwNormStatus(cfg, row)) {
          await cwApplyPatch(cfgKey, row, { status: nextStatus },
            { auditAction: 'feedback_reply', notifyBody: `ردّنا على ملاحظتك: ${reply}` });
        } else {
          await cwNotifyClient(row.project_id, 'رد جديد على ملاحظتك', reply, 'feedback', row.id);
          await cwAudit(row.project_id, 'feedback_reply', 'feedback_comments', replyRow && replyRow.id,
            { title: cwTitle(cfg, row) });
          renderClientWorkspace();
        }
        showGlobalStatus('success', 'تم حفظ الرد وسيظهر للعميل.');
        return;
      }
      if (act === 'change-quote') {
        if (Number(cwVal(row, 'quote_amount')) > 0) {
          if (!(await confirmDialog(`إرسال التسعيرة (${fmtMoney(cwVal(row, 'quote_amount'), cwVal(row, 'quote_currency'))}) إلى العميل؟`, 'إرسال التسعيرة'))) return;
          await cwApplyPatch(cfgKey, row, { status: 'quoted', quoted_at: new Date().toISOString() },
            { notifyBody: `تسعيرة طلب التعديل «${cwTitle(cfg, row)}»: ${fmtMoney(cwVal(row, 'quote_amount'), cwVal(row, 'quote_currency'))}${cwVal(row, 'quote_days') ? ' خلال ' + cwVal(row, 'quote_days') + ' يوم' : ''}.` });
          showGlobalStatus('success', 'تم إرسال التسعيرة إلى العميل.');
        } else {
          openCwForm(cfgKey, row);
          showGlobalStatus('', 'أدخل مبلغ التسعيرة ومدتها وملاحظتها، وغيّر الحالة إلى «تم التسعير» ثم احفظ.');
        }
        return;
      }
      if (act === 'installment-paid') {
        if (!(await confirmDialog(`تعليم قسط «${cwTitle(cfg, row)}» (${fmtMoney(cwVal(row, 'amount') || 0, cwVal(row, 'currency'))}) كمدفوع؟ هذا يحدّث حالة القسط فقط ولا ينشئ سجل دفعة في المالية.`, 'تعليم كمدفوع'))) return;
        await cwApplyPatch(cfgKey, row, { status: 'paid', paid_at: new Date().toISOString() },
          { notifyBody: `تم تسجيل قسط «${cwTitle(cfg, row)}» كمدفوع. شكرًا لك.` });
        showGlobalStatus('success', 'تم تعليم القسط كمدفوع.');
        return;
      }
      if (act === 'proof-accept') { openCwProofAccept(row); return; }
      if (act === 'proof-reject') {
        const reason = await promptDialog('سبب رفض إثبات الدفع (سيظهر للعميل):', 'رفض إثبات الدفع');
        if (!reason) return;
        await cwApplyPatch(cfgKey, row, { status: 'rejected', review_note: reason, reviewed_at: new Date().toISOString() },
          { auditAction: 'proof_reject', notifyBody: `لم يُقبل إثبات الدفع. السبب: ${reason}. يرجى رفع إثبات صحيح.` });
        showGlobalStatus('success', 'تم رفض إثبات الدفع مع السبب.');
        return;
      }
      if (act === 'review-approve' || act === 'review-hide') {
        const approve = act === 'review-approve';
        if (!approve && !(await confirmDialog('إخفاء هذا التقييم؟ لن يظهر كتقييم معتمد.', 'إخفاء'))) return;
        const patch = { status: approve ? 'approved' : 'hidden' };
        await cwApplyPatch(cfgKey, row, patch, { notify: approve, notifyBody: 'شكرًا لتقييمك، تم اعتماده.' });
        showGlobalStatus('success', approve ? 'تم اعتماد التقييم وإظهاره.' : 'تم إخفاء التقييم.');
        return;
      }
      if (act === 'notification-read') {
        const read = !!cwVal(row, 'read_at');
        await cwApplyPatch(cfgKey, row, { read_at: read ? null : new Date().toISOString() },
          { notify: false, auditAction: 'update' });
        showGlobalStatus('success', read ? 'تم تعليم الإشعار كغير مقروء.' : 'تم تعليم الإشعار كمقروء.');
        return;
      }
      if (act.startsWith('notification-share') || act === 'notification-copy') {
        const project = projectById(row.project_id);
        const text = cwShareText(project, cwTitle(cfg, row), cwBody(cfg, row), '');
        if (act === 'notification-copy') { await cwCopyText(text, 'تم نسخ نص الإشعار.'); return; }
        const href = act === 'notification-share-wa' ? cwWhatsAppHref(project, text) : cwMailHref(project, cwTitle(cfg, row), text);
        if (!href) {
          showGlobalStatus('error', act === 'notification-share-wa'
            ? 'لا يوجد رقم هاتف للعميل في بيانات المشروع. أضفه من محرر المشروع أولًا.'
            : 'لا يوجد بريد للعميل في بيانات المشروع. أضفه من محرر المشروع أولًا.');
          return;
        }
        window.open(href, '_blank', 'noopener');
        showGlobalStatus('', 'فُتح التطبيق بالنص جاهزًا — راجعه ثم أرسله بنفسك. لم يُرسل شيء تلقائيًا.');
        return;
      }
      if (act === 'support-thread') { openCwSupportThread(row); return; }
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', cwErrorText(err, cfg));
    }
  }
  function openCwProofAccept(row) {
    const cfg = CW_CONFIGS.proofs;
    const project = projectById(row.project_id);
    const amount = Number(cwVal(row, 'amount') || 0);
    const currency = cwVal(row, 'currency') || (project && project.currency) || 'DZD';
    const invoices = state.invoices.filter(inv => !row.project_id || !inv.project_id || String(inv.project_id) === String(row.project_id));
    const preselected = cwVal(row, 'invoice_id') || '';
    openModal('قبول إثبات الدفع', `
      <div class="stack" style="gap:14px;">
        <div><strong dir="auto">${esc(cwTitle(cfg, row))}</strong>
          <div class="muted">${esc(fmtMoney(amount, currency))}${cwVal(row, 'reference') ? ' · المرجع: ' + esc(cwVal(row, 'reference')) : ''}</div></div>
        <div class="field"><label for="cwProofInvoice">الفاتورة التي تُسجَّل الدفعة عليها</label>
          <select class="input" id="cwProofInvoice"><option value="">— دون إنشاء سجل دفعة —</option>
          ${invoices.map(inv => `<option value="${esc(inv.id)}" ${String(preselected) === String(inv.id) ? 'selected' : ''}>${esc(inv.number || 'فاتورة')} — ${esc(inv.client_name || '')} (المتبقي ${esc(fmtMoney(invRemaining(inv), inv.currency))})</option>`).join('')}
          </select>
          <div class="field-hint">عند اختيار فاتورة سيُنشأ سجل دفعة واحد فقط بهذا المبلغ، مع فحص المرجع حتى لا تتكرر الدفعة إذا قُبل الإثبات من قبل.</div>
        </div>
        <div class="field"><label for="cwProofNote">ملاحظة المراجعة للعميل (اختياري)</label>
          <textarea class="textarea" id="cwProofNote" rows="2" placeholder="مثال: تم استلام التحويل، شكرًا لك."></textarea></div>
        <div id="cwProofStatus" class="form-status"></div>
      </div>
    `, `<button type="button" class="btn btn-outline" id="cwProofCancel">إلغاء</button>
        <button type="button" class="btn btn-primary" id="cwProofConfirm">قبول الإثبات</button>`);
    document.getElementById('cwProofCancel').addEventListener('click', closeModal);
    document.getElementById('cwProofConfirm').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const invoiceId = val('cwProofInvoice');
      const note = val('cwProofNote').trim();
      const setStatus = msg => {
        const box = document.getElementById('cwProofStatus');
        if (box) { box.className = 'form-status show error'; box.textContent = msg; }
      };
      if (!(amount > 0)) { setStatus('مبلغ إثبات الدفع غير صحيح. عدّل الإثبات أولًا.'); return; }
      const inv = invoiceId ? state.invoices.find(i => String(i.id) === String(invoiceId)) : null;
      if (invoiceId && !inv) { setStatus('اختر فاتورة صحيحة أو اختر «دون إنشاء سجل دفعة».'); return; }
      if (inv && invDerivedStatus(inv) === 'cancelled') { setStatus('لا يمكن تسجيل دفعة على فاتورة ملغاة.'); return; }
      if (inv && inv.currency && currency && inv.currency !== currency) {
        setStatus('عملة الإثبات لا تطابق عملة الفاتورة (' + currencyLabel(inv.currency) + '). صحّح أحدهما أو اقبل دون إنشاء سجل دفعة.');
        return;
      }
      if (inv && amount > invRemaining(inv) + 0.001) {
        setStatus('المبلغ يتجاوز المتبقي على الفاتورة (' + fmtMoney(invRemaining(inv), inv.currency) + '). راجع الفاتورة أو اقبل الإثبات دون إنشاء سجل دفعة ثم سجّل الدفعة يدويًا.');
        return;
      }
      const confirmMsg = inv
        ? `قبول إثبات الدفع وإنشاء سجل دفعة بمبلغ ${fmtMoney(amount, currency)} على الفاتورة ${inv.number || ''}؟ إذا وُجدت دفعة بنفس المرجع فلن تُنشأ دفعة ثانية.`
        : 'قبول إثبات الدفع دون إنشاء سجل دفعة في المالية؟';
      if (!(await confirmDialog(confirmMsg, 'قبول الإثبات'))) return;
      btn.disabled = true; btn.textContent = 'جارٍ القبول…';
      try {
        let paymentCreated = false;
        let paymentId = null;
        if (inv) {
          const proofRef = String(cwVal(row, 'reference') || '').trim();
          const paymentRef = proofRef ? 'إثبات دفع: ' + proofRef : 'إثبات دفع ' + row.id;
          const duplicate = state.payments.some(pay => {
            const ref = String(pay.reference || '').trim();
            if (!ref) return false;
            const sameInvoice = String(pay.invoice_id) === String(inv.id);
            return ref === paymentRef || (proofRef && ref === proofRef && sameInvoice);
          });
          if (!duplicate) {
            const payment = await DB.insert('payments', {
              invoice_id: inv.id,
              project_id: inv.project_id || row.project_id || null,
              amount, currency,
              paid_at: todayISO(),
              method: 'bank',
              reference: paymentRef,
              note: 'سُجّلت تلقائيًا عند قبول إثبات دفع العميل.',
            });
            paymentCreated = true;
            paymentId = payment && payment.id;
            await cwAudit(row.project_id, 'payment_created', 'payments', paymentId,
              { title: cwTitle(cfg, row), amount, invoice: inv.number || '' });
          }
        }
        const patch = {
          status: 'accepted', review_note: note, reviewed_at: new Date().toISOString(),
          invoice_id: invoiceId || cwVal(row, 'invoice_id') || null,
        };
        await cwApplyPatch('proofs', row, patch, {
          auditAction: 'proof_accept',
          notifyBody: `تم قبول إثبات الدفع بمبلغ ${fmtMoney(amount, currency)}. شكرًا لك.${note ? ' ' + note : ''}`,
        });
        if (inv) { await loadFinance(); await recalcInvoiceStatus(inv.id); await loadFinance(); }
        closeModal();
        renderClientWorkspace();
        showGlobalStatus('success', inv
          ? (paymentCreated ? 'تم قبول الإثبات وإنشاء سجل الدفعة على الفاتورة.' : 'تم قبول الإثبات. وُجدت دفعة بنفس المرجع من قبل فلم تُنشأ دفعة ثانية.')
          : 'تم قبول إثبات الدفع دون إنشاء سجل دفعة.');
      } catch (err) {
        console.error(err);
        setStatus(cwErrorText(err, cfg));
        btn.disabled = false; btn.textContent = 'قبول الإثبات';
      }
    });
  }
  function openCwSupportThread(ticket) {
    const cfg = CW_CONFIGS.support;
    const messages = cwRowsOf('support_messages')
      .filter(m => String(cwVal(m, 'ticket_id')) === String(ticket.id))
      .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0));
    const body = '';
    const thread = [];
    if (body && !messages.some(m => String(m.body || '') === String(body))) {
      thread.push({ author_role: 'client', body, created_at: ticket.created_at });
    }
    thread.push(...messages);
    openModal('تذكرة الدعم — ' + cwTitle(cfg, ticket), `
      <div class="stack" style="gap:12px;">
        <div class="cw-meta">
          <span>${esc(cwStatusLabel(cfg, ticket))}</span>
          <span>الأولوية: ${esc(cwPriorityLabel(cwVal(ticket, 'priority') || 'normal'))}</span>
          ${cwProjectName(ticket) ? `<span dir="auto">المشروع: ${esc(cwProjectName(ticket))}</span>` : ''}
          <span>أُنشئت: ${esc(fmtDate(ticket.created_at))}</span>
        </div>
        <div class="cw-thread" id="cwThread">
          ${thread.length ? thread.map(m => {
            const isAdmin = cwVal(m, 'author_role') === 'admin';
            const att = cwVal(m, 'attachment_url');
            return `<div class="cw-msg ${isAdmin ? 'admin' : 'client'}">${esc(m.body || '')}
              ${att && cwIsUrl(att) ? `<div><a href="${esc(att)}" target="_blank" rel="noopener">فتح المرفق</a></div>` : ''}
              <small>${isAdmin ? 'الإدارة' : 'العميل'} · ${esc(fmtDate(m.created_at))}</small></div>`;
          }).join('') : '<p class="muted">لا رسائل في هذه التذكرة بعد.</p>'}
        </div>
        <div class="field"><label for="cwSupportReply">ردّك على العميل</label>
          <textarea class="textarea" id="cwSupportReply" rows="3" placeholder="اكتب الرد الذي سيظهر للعميل في مساحته…"></textarea></div>
        <div class="form-grid">
          <div class="field"><label for="cwSupportAttachment">رابط مرفق (اختياري)</label>
            <input class="input" id="cwSupportAttachment" dir="ltr" placeholder="https://…"></div>
          <div class="field"><label for="cwSupportNextStatus">حالة التذكرة بعد الرد</label>
            <select class="input" id="cwSupportNextStatus">
              <option value="waiting_client" selected>بانتظار رد العميل</option>
              <option value="in_progress">قيد المعالجة</option>
              <option value="resolved">تم حلها</option>
              <option value="open">مفتوحة</option>
            </select></div>
        </div>
        <div id="cwSupportStatus" class="form-status"></div>
      </div>
    `, `<button type="button" class="btn btn-outline" id="cwSupportEdit">تعديل التذكرة</button>
        <button type="button" class="btn btn-outline" id="cwSupportClose">إغلاق</button>
        <button type="button" class="btn btn-primary" id="cwSupportSend">إرسال الرد للعميل</button>`);
    const threadBox = document.getElementById('cwThread');
    if (threadBox) threadBox.scrollTop = threadBox.scrollHeight;
    // تعليم رسائل العميل كمقروءة عند فتح المحادثة، إن وُجدت أعمدة القراءة.
    messages.filter(m => cwVal(m, 'author_role') !== 'admin' && 'read_at' in m && !cwVal(m, 'read_at'))
      .forEach(m => {
        DB.update('support_messages', m.id, { read_at: new Date().toISOString() })
          .then(() => { m.read_at = new Date().toISOString(); })
          .catch(() => {});
      });
    document.getElementById('cwSupportClose').addEventListener('click', closeModal);
    document.getElementById('cwSupportEdit').addEventListener('click', () => openCwForm('support', ticket));
    document.getElementById('cwSupportSend').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const reply = val('cwSupportReply').trim();
      const attachment = val('cwSupportAttachment').trim();
      const nextStatus = val('cwSupportNextStatus') || 'waiting_client';
      const setStatus = msg => {
        const box = document.getElementById('cwSupportStatus');
        if (box) { box.className = 'form-status show error'; box.textContent = msg; }
      };
      if (!reply) { setStatus('اكتب الرد أولًا.'); return; }
      if (attachment && !cwIsUrl(attachment)) { setStatus('رابط المرفق غير صحيح. يجب أن يبدأ بـ https://'); return; }
      if (blockIfPreview('projects')) return;
      btn.disabled = true; btn.textContent = 'جارٍ الإرسال…';
      try {
        await DB.insert('support_messages', cwPayload('support_messages', {
          ticket_id: ticket.id, project_id: ticket.project_id,
          author_role: 'admin', body: reply, attachment_url: attachment || '',
        }, null, []));
        await cwReloadTable('support_messages');
        await cwApplyPatch('support', ticket, { status: nextStatus, last_message_at: new Date().toISOString() }, {
          auditAction: 'support_reply',
          notifyBody: `رد جديد على تذكرة الدعم «${cwTitle(cfg, ticket)}»: ${reply.slice(0, 160)}`,
        });
        const fresh = cwRowsOf('support_tickets').find(r => String(r.id) === String(ticket.id)) || ticket;
        openCwSupportThread(fresh);
        showGlobalStatus('success', 'تم إرسال الرد وسيظهر للعميل في مساحته.');
      } catch (err) {
        console.error(err);
        setStatus(cwErrorText(err, cfg));
        btn.disabled = false; btn.textContent = 'إرسال الرد للعميل';
      }
    });
  }

  async function cwRevokeTokens(projectId, exceptId) {
    const actives = (state.portalTokens || []).filter(tk =>
      String(tk.project_id) === String(projectId) && !tk.revoked_at
      && (!exceptId || String(tk.id) !== String(exceptId)));
    for (const tk of actives) {
      await DB.update('portal_tokens', tk.id, { revoked_at: new Date().toISOString() });
      tk.revoked_at = new Date().toISOString();
    }
    if (state.lastGeneratedLink && String(state.lastGeneratedLink.projectId) === String(projectId)
        && (!exceptId || String(state.lastGeneratedLink.tokenId || '') !== String(exceptId))) {
      state.lastGeneratedLink = null;
    }
    return actives.length;
  }
  // توليد رابط وصول: عدة روابط نشطة مسموحة، لكن إن منعت قاعدة البيانات
  // ذلك بقيد «رابط نشط واحد» نعرض الاستبدال صراحة بدل الفشل الصامت.
  async function cwGenerateToken(opts) {
    const project = opts.project;
    const label = String(opts.label || '').trim();
    const role = ['owner', 'viewer', 'finance'].includes(opts.role) ? opts.role : 'owner';
    const pin = String(opts.pin || '').trim();
    if (pin && !/^[0-9]{4,10}$/.test(pin)) throw new Error('الرقم السري يجب أن يكون من 4 إلى 10 أرقام.');
    const token = DB.randomToken();
    const hash = await DB.hashToken(token);
    const pinHash = pin ? await DB.hashToken('red1-pin:' + pin) : null;
    const expiresAt = opts.days && Number(opts.days) > 0
      ? new Date(Date.now() + Number(opts.days) * 86400000).toISOString() : null;
    if (opts.replace) await cwRevokeTokens(project.id);
    const payload = {
      project_id: project.id, token_hash: hash, token_value: token, expires_at: expiresAt,
      label, role, pin_hash: pinHash,
    };
    let row;
    try {
      row = await DB.insert('portal_tokens', cwPayload('portal_tokens', payload, null, []));
    } catch (err) {
      const msg = String((err && err.message) || err || '');
      const isUnique = /duplicate key|unique constraint|already exists/i.test(msg) || String(err && err.code) === '23505';
      const hasActive = (state.portalTokens || []).some(tk => String(tk.project_id) === String(project.id) && !tk.revoked_at);
      if (!isUnique || !hasActive || opts.replace) throw err;
      const ok = await confirmDialog(
        'قاعدة البيانات الحالية تسمح برابط نشط واحد فقط لهذا المشروع. هل تريد إلغاء الرابط النشط الحالي واستبداله بهذا الرابط الجديد؟ سيفقد الرابط القديم الوصول فورًا.',
        'استبدال الرابط الحالي');
      if (!ok) throw new Error('تم إلغاء توليد الرابط. الرابط الحالي ما زال نشطًا.');
      await cwRevokeTokens(project.id);
      row = await DB.insert('portal_tokens', cwPayload('portal_tokens', payload, null, []));
    }
    const url = buildPortalUrl(token);
    state.lastGeneratedLink = {
      projectId: project.id, url, token, tokenId: row && row.id,
      label, role, createdAt: new Date().toISOString(),
    };
    await cwReloadTable('portal_tokens');
    await cwAudit(project.id, 'token_generate', 'portal_tokens', row && row.id, { label, role, pin: !!pin });
    const dropped = [];
    if (DB.enabled && row && typeof row === 'object') {
      if (label && !('label' in row)) dropped.push('اسم الرابط');
      if (!('role' in row)) dropped.push('صلاحية الرابط');
      if (pin && !row.pin_hash) dropped.push('الرقم السري');
    }
    return { url, row, dropped };
  }
  function openCwTokenEdit(tk) {
    const hasPin = !!cwVal(tk, 'pin_hash');
    openModal('تعديل رابط الوصول', `
      <div class="form-grid">
        <div class="field full"><label for="cwTkLabel">اسم الرابط (لمن هذا الرابط؟)</label>
          <input class="input" id="cwTkLabel" value="${esc(cwVal(tk, 'label') || '')}" placeholder="مثال: صاحب الشركة"></div>
        <div class="field"><label for="cwTkRole">صلاحية الرابط</label>
          <select class="input" id="cwTkRole">${Object.entries(CW_ROLE_LABELS).map(([v, l]) =>
            `<option value="${v}" ${(cwVal(tk, 'role') || 'owner') === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        <div class="field"><label for="cwTkExpiry">ينتهي في (اتركه فارغًا لعدم الانتهاء)</label>
          <input class="input" id="cwTkExpiry" type="date" value="${esc(String(tk.expires_at || '').slice(0, 10))}"></div>
        <div class="field full"><label for="cwTkPin">${hasPin ? 'رقم سري جديد (اتركه فارغًا للإبقاء على الحالي)' : 'تعيين رقم سري (اختياري، 4–10 أرقام)'}</label>
          <input class="input" id="cwTkPin" inputmode="numeric" autocomplete="off" dir="ltr" placeholder="••••"></div>
        ${hasPin ? `<div class="field full"><label class="cw-checkline"><input type="checkbox" id="cwTkRemovePin"> إزالة الرقم السري الحالي من هذا الرابط</label></div>` : ''}
      </div>
      <div id="cwTkStatus" class="form-status cw-form-status"></div>
    `, `<button type="button" class="btn btn-outline" id="cwTkCancel">إلغاء</button>
        <button type="button" class="btn btn-primary" id="cwTkSave">حفظ التعديلات</button>`);
    document.getElementById('cwTkCancel').addEventListener('click', closeModal);
    document.getElementById('cwTkSave').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const pin = val('cwTkPin').trim();
      const removePin = checked('cwTkRemovePin');
      const setStatus = msg => {
        const box = document.getElementById('cwTkStatus');
        if (box) { box.className = 'form-status cw-form-status show error'; box.textContent = msg; }
      };
      if (pin && !/^[0-9]{4,10}$/.test(pin)) { setStatus('الرقم السري يجب أن يكون من 4 إلى 10 أرقام.'); return; }
      if (pin && removePin) { setStatus('اختر إما تعيين رقم سري جديد أو إزالة الحالي، لا الاثنين.'); return; }
      btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
      try {
        const expiry = val('cwTkExpiry');
        const patch = {
          label: val('cwTkLabel').trim(),
          role: val('cwTkRole') || 'owner',
          expires_at: expiry ? new Date(expiry + 'T23:59:59').toISOString() : null,
        };
        if (pin) patch.pin_hash = await DB.hashToken('red1-pin:' + pin);
        else if (removePin) patch.pin_hash = null;
        const saved = await DB.update('portal_tokens', tk.id, cwPayload('portal_tokens', patch, tk, []));
        await cwReloadTable('portal_tokens');
        await cwAudit(tk.project_id, 'token_update', 'portal_tokens', tk.id,
          { label: patch.label, role: patch.role, pin: pin ? 'set' : removePin ? 'removed' : 'unchanged' });
        closeModal();
        renderClientWorkspace();
        const dropped = DB.enabled && saved && typeof saved === 'object'
          ? ['label', 'role', ...(pin ? ['pin_hash'] : [])].filter(k => !(k in saved) || (k === 'pin_hash' && !saved.pin_hash))
          : [];
        if (dropped.length) {
          showGlobalStatus('error', 'حُفظ الرابط، لكن اسم الرابط أو صلاحيته أو رقمه السري لم تُحفظ لأن تحديث قاعدة البيانات لم يُنفّذ بعد.');
        } else {
          showGlobalStatus('success', 'تم حفظ تعديلات رابط الوصول.');
        }
      } catch (err) {
        console.error(err);
        setStatus(localizeMessage((err && err.message) || err));
        btn.disabled = false; btn.textContent = 'حفظ التعديلات';
      }
    });
  }
  async function cwSaveProjectSettings() {
    const p = cwProject();
    if (!p) { showGlobalStatus('error', 'اختر مشروعًا أولًا.'); return; }
    if (blockIfPreview('projects')) return;
    const start = val('cwWarrantyStart');
    const end = val('cwWarrantyEnd');
    const pay = val('cwProjectPaymentLink').trim();
    const support = checked('cwSupportEnabled');
    if (start && end && end < start) { showGlobalStatus('error', 'لا يمكن أن تكون نهاية الضمان قبل بدايته.'); return; }
    if (pay && !cwIsUrl(pay)) { showGlobalStatus('error', 'رابط دفع المشروع غير صحيح. يجب أن يبدأ بـ https://'); return; }
    try {
      const patch = {
        warranty_start_date: start || null, warranty_end_date: end || null,
        payment_link: pay, support_enabled: support,
      };
      const saved = await DB.update('projects', p.id, patch);
      p.warranty_start_at = patch.warranty_start_date;
      p.warranty_end_at = patch.warranty_end_date;
      p.payment_link = patch.payment_link;
      p.support_enabled = patch.support_enabled;
      if (saved && typeof saved === 'object') {
        p.warranty_start_at = cwVal(saved, 'warranty_start_at') || patch.warranty_start_at;
        p.warranty_end_at = cwVal(saved, 'warranty_end_at') || patch.warranty_end_at;
        p.payment_link = cwVal(saved, 'payment_link') || patch.payment_link;
        p.support_enabled = cwVal(saved, 'support_enabled') ?? patch.support_enabled;
      }
      await cwNotifyClient(p.id, 'تحديث الضمان والدعم',
        `تم تحديث إعدادات مشروعك${end ? ' — الضمان حتى ' + fmtDateOnly(end) : ''}${support ? ' — الدعم الفني مفعّل الآن' : ''}.`, 'delivery');
      await cwAudit(p.id, 'project_settings', 'projects', p.id,
        { warranty_end_at: end || '', support_enabled: support });
      renderClientWorkspace();
      const dropped = DB.enabled && saved && typeof saved === 'object'
        ? Object.keys(patch).filter(k => !(k in saved)) : [];
      if (dropped.length) {
        showGlobalStatus('error', 'حُفظ المشروع، لكن إعدادات الضمان أو رابط الدفع أو الدعم لم تُحفظ لأن تحديث قاعدة البيانات لم يُنفّذ بعد.');
      } else {
        showGlobalStatus('success', 'تم حفظ إعدادات الضمان والدفع والدعم.');
      }
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', localizeMessage((err && err.message) || err));
    }
  }
  async function cwNotifyComposerAction(act) {
    const p = cwProject();
    const title = val('cwNotifyTitle').trim();
    const body = val('cwNotifyBody').trim();
    const kind = val('cwNotifyKind') || 'general';
    const link = val('cwNotifyLink').trim();
    if (!p) { showGlobalStatus('error', 'اختر مشروعًا من الأعلى أولًا حتى يصل الإشعار إلى العميل الصحيح.'); return; }
    if (!title || !body) { showGlobalStatus('error', 'اكتب عنوان الإشعار ونصه أولًا.'); return; }
    if (link && !cwIsUrl(link)) { showGlobalStatus('error', 'الرابط المرفق غير صحيح. يجب أن يبدأ بـ https://'); return; }
    if (act === 'notify-save') {
      if (blockIfPreview('projects')) return;
      try {
        const row = await DB.insert('client_notifications', {
          project_id: p.id, audience: 'client', title, body, kind,
          entity_type: '', entity_id: null, read_at: null,
        });
        await cwReloadTable('client_notifications');
        await cwAudit(p.id, 'notification_create', 'client_notifications', row && row.id, { title, kind });
        renderClientWorkspace();
        showGlobalStatus('success', 'تم حفظ الإشعار وسيظهر للعميل داخل مساحته.');
      } catch (err) {
        console.error(err);
        showGlobalStatus('error', cwErrorText(err, CW_CONFIGS.notifications));
      }
      return;
    }
    const text = cwShareText(p, title, body, link);
    if (act === 'notify-copy') { await cwCopyText(text, 'تم نسخ نص الإشعار.'); return; }
    const href = act === 'notify-share-wa' ? cwWhatsAppHref(p, text) : cwMailHref(p, title, text);
    if (!href) {
      showGlobalStatus('error', act === 'notify-share-wa'
        ? 'لا يوجد رقم هاتف للعميل في بيانات المشروع. أضفه من محرر المشروع أولًا.'
        : 'لا يوجد بريد للعميل في بيانات المشروع. أضفه من محرر المشروع أولًا.');
      return;
    }
    window.open(href, '_blank', 'noopener');
    showGlobalStatus('', 'فُتح التطبيق بالنص جاهزًا — راجعه ثم أرسله بنفسك. لم يُرسل شيء تلقائيًا.');
  }
  function bindClientWorkspace() {
    const root = document.getElementById('cwContent');
    if (!root || root.dataset.cwBound) return;
    root.dataset.cwBound = '1';
    const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 200); }; };
    const projSearch = document.getElementById('cwProjectSearch');
    if (projSearch) projSearch.addEventListener('input', debounce(() => {
      state.cw.projectQuery = projSearch.value.trim();
      cwRenderProjectOptions();
    }));
    const projSelect = document.getElementById('cwProjectSelect');
    if (projSelect) projSelect.addEventListener('change', () => {
      state.cw.projectId = projSelect.value || '';
      renderClientWorkspace();
      renderDaily();
    });
    const search = document.getElementById('cwSearch');
    if (search) search.addEventListener('input', debounce(() => {
      state.cw.q = search.value.trim();
      renderClientWorkspace();
    }));
    const statusFilter = document.getElementById('cwStatusFilter');
    if (statusFilter) statusFilter.addEventListener('change', () => {
      state.cw.status = statusFilter.value || '';
      renderClientWorkspace();
    });
    const reset = document.getElementById('cwResetFilters');
    if (reset) reset.addEventListener('click', () => {
      state.cw.projectId = ''; state.cw.projectQuery = ''; state.cw.q = ''; state.cw.status = '';
      ['cwProjectSearch', 'cwSearch'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
      renderClientWorkspace();
      renderDaily();
    });
    const refresh = document.getElementById('cwRefreshBtn');
    if (refresh) refresh.addEventListener('click', async () => {
      refresh.disabled = true;
      try { await loadFinance(); await loadClientWorkspace(); showGlobalStatus('success', 'تم تحديث بيانات مساحة العميل.'); }
      catch (e) { showGlobalStatus('error', 'فشل التحديث. ' + ((e && e.message) || e)); }
      finally { refresh.disabled = false; }
    });
    const tabs = document.getElementById('cwTabs');
    if (tabs) tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cw-tab]');
      if (!btn) return;
      state.cw.tab = btn.dataset.cwTab;
      state.cw.status = '';
      renderClientWorkspace();
    });
    root.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'cwNotifyTemplate') {
        const title = document.getElementById('cwNotifyTitle');
        const body = document.getElementById('cwNotifyBody');
        if (title) title.value = '';
        if (body) body.value = '';
        cwFillNotifyTemplate();
      }
    });
    root.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-cw-act]');
      if (!btn) return;
      const act = btn.dataset.cwAct;
      const cfgKey = btn.dataset.cwCfg;
      const id = btn.dataset.cwId;
      if (act === 'goto-tab') {
        state.cw.tab = btn.dataset.cwGoto || 'overview';
        state.cw.status = btn.dataset.cwGotoStatus || '';
        renderClientWorkspace();
        return;
      }
      if (act === 'open-portal') {
        const p = cwProject();
        if (p && !blockIfPreview('projects')) openPortalModal(p);
        return;
      }
      if (act === 'create') { openCwForm(cfgKey, null); return; }
      if (act === 'project-settings-save') { await cwSaveProjectSettings(); return; }
      if (act.startsWith('notify-')) { await cwNotifyComposerAction(act); return; }
      if (act === 'copy-last-link') {
        if (state.lastGeneratedLink) await cwCopyText(state.lastGeneratedLink.url, 'تم نسخ رابط العميل.');
        return;
      }
      if (act === 'token-generate') {
        if (blockIfPreview('projects')) return;
        const project = cwProject() || projectById(val('cwTokenProject'));
        if (!project) { showGlobalStatus('error', 'اختر المشروع أولًا.'); return; }
        const pin = val('cwTokenPin').trim();
        if (pin && !/^[0-9]{4,10}$/.test(pin)) { showGlobalStatus('error', 'الرقم السري يجب أن يكون من 4 إلى 10 أرقام.'); return; }
        btn.disabled = true; btn.textContent = 'جارٍ توليد الرابط…';
        try {
          const result = await cwGenerateToken({
            project, label: val('cwTokenLabel'), role: val('cwTokenRole'),
            pin, days: Number(val('cwTokenExpiry') || 0), replace: checked('cwTokenReplace'),
          });
          renderClientWorkspace();
          if (result.dropped.length) {
            showGlobalStatus('error', 'تم توليد الرابط وانسخه الآن، لكن ' + result.dropped.join(' و') + ' لم تُحفظ لأن تحديث قاعدة البيانات لم يُنفّذ بعد.');
          } else {
            showGlobalStatus('success', 'تم توليد رابط الوصول — انسخه الآن وشاركه مع العميل.');
          }
        } catch (err) {
          console.error(err);
          showGlobalStatus('error', localizeMessage((err && err.message) || err));
          btn.disabled = false; btn.textContent = 'توليد رابط الوصول';
        }
        return;
      }
      if (act === 'token-edit' || act === 'token-revoke') {
        const tk = (state.portalTokens || []).find(x => String(x.id) === String(id));
        if (!tk) return;
        if (act === 'token-edit') { openCwTokenEdit(tk); return; }
        if (!(await confirmDialog('إلغاء رابط الوصول هذا؟ سيفقد صاحبه الدخول إلى مساحة العميل فورًا.', 'إلغاء الرابط'))) return;
        try {
          await DB.update('portal_tokens', tk.id, { revoked_at: new Date().toISOString() });
          await cwReloadTable('portal_tokens');
          if (state.lastGeneratedLink && String(state.lastGeneratedLink.tokenId || '') === String(tk.id)) state.lastGeneratedLink = null;
          await cwAudit(tk.project_id, 'token_revoke', 'portal_tokens', tk.id, { label: cwVal(tk, 'label') || '' });
          renderClientWorkspace();
          showGlobalStatus('success', 'تم إلغاء رابط الوصول.');
        } catch (err) {
          console.error(err);
          showGlobalStatus('error', localizeMessage((err && err.message) || err));
        }
        return;
      }
      if (!cfgKey || !CW_CONFIGS[cfgKey]) return;
      const cfg = CW_CONFIGS[cfgKey];
      const row = cwRowsOf(cfg.table).find(r => String(r.id) === String(id));
      if (!row) { showGlobalStatus('error', 'لم يتم العثور على العنصر. حدّث البيانات وحاول من جديد.'); return; }
      if (act === 'edit') { openCwForm(cfgKey, row); return; }
      if (act === 'delete') { await cwDeleteRow(cfgKey, row); return; }
      await cwHandleCustomAction(cfgKey, row, act, btn);
    });
  }

  // ---------- Client portal links (secret token, hashed at rest) ----------
  function buildPortalUrl(token) {
    try { const u = new URL('/track.html', location.href); u.searchParams.set('t', token); u.searchParams.set('lang', 'ar'); return u.href; }
    catch { return `${location.origin}/track.html?t=${token}`; }
  }
  function activePortalToken(projectId) {
    return state.portalTokens.find(tk => String(tk.project_id) === String(projectId) && !tk.revoked_at && (!tk.expires_at || new Date(tk.expires_at) > new Date()));
  }
  async function revokePortalLinks(projectId) {
    await cwRevokeTokens(projectId);
    await cwReloadTable('portal_tokens');
  }
  async function generatePortalLink(project, days, opts) {
    const result = await cwGenerateToken({
      project, days,
      label: (opts && opts.label) || '',
      role: (opts && opts.role) || 'owner',
      pin: (opts && opts.pin) || '',
      replace: !!(opts && opts.replace),
    });
    await loadFinance();
    return result.url;
  }
  function openPortalModal(project) {
    const p = projectById(project.id) || project;
    const projectTokens = (state.portalTokens || []).filter(tk => String(tk.project_id) === String(p.id));
    const actives = projectTokens.filter(tk => cwTokenStatus(tk) === 'active');
    const expired = projectTokens.filter(tk => cwTokenStatus(tk) === 'expired');
    const manageable = [...actives, ...expired];
    const savedTk = actives.find(tk => tk.token_value);
    const myLink = (state.lastGeneratedLink && String(state.lastGeneratedLink.projectId) === String(p.id)) ? state.lastGeneratedLink.url : (savedTk ? buildPortalUrl(savedTk.token_value) : '');
    const title = projectTitle(p);
    const shareText = cwShareText(p, 'رابط متابعة مشروعك',
      'تابع مراحل مشروعك وآخر تحديث وفواتيرك من هذا الرابط الخاص. لا تشاركه مع أي شخص آخر.', myLink);
    const waHref = myLink ? cwWhatsAppHref(p, shareText) : '';
    const mailHref = myLink ? cwMailHref(p, 'متابعة المشروع — ' + title, shareText) : '';
    openModal('رابط متابعة العميل', `
      <div class="stack">
        <div><strong dir="auto">${esc(title)}</strong>${p.client_name ? `<div class="muted">${esc(p.client_name)}${p.company ? ' — ' + esc(p.company) : ''}</div>` : ''}</div>
        <div class="muted" style="font-size:13px;">${actives.length
          ? 'يوجد ' + actives.length + ' رابط نشط لهذا المشروع. يمكن توليد روابط إضافية بصلاحيات مختلفة (مالك، مشاهدة، مالية) دون إلغاء الحالية، أو استبدالها كلها من الخيار أسفل النموذج. لا يحتاج العميل إلى حساب — الرابط نفسه هو المفتاح.'
          : 'لا يوجد رابط نشط. ولّد رابطًا سريًا يمكنك مشاركته مع العميل عبر واتساب أو البريد الإلكتروني. لا يحتاج العميل إلى حساب؛ سيرى هذا المشروع فقط.'}</div>
        ${manageable.length ? `<div class="cw-list">${manageable.map(tk => `<div class="cw-audit-row">
          <strong dir="auto">${esc(cwVal(tk, 'label') || 'رابط دون اسم')}</strong>
          <span class="pill">${esc(CW_ROLE_LABELS[cwVal(tk, 'role')] || CW_ROLE_LABELS.owner)}</span>
          <span>${cwVal(tk, 'pin_hash') ? '🔒 محمي برقم سري' : 'دون رقم سري'}</span>
          <span class="muted">${cwTokenStatus(tk) === 'expired' ? 'منتهي: ' + esc(fmtDate(tk.expires_at)) : tk.expires_at ? 'ينتهي: ' + esc(fmtDate(tk.expires_at)) : 'لا ينتهي'}</span>
          ${tk.last_accessed_at ? `<span class="muted">آخر دخول: ${esc(fmtDate(tk.last_accessed_at))}</span>` : ''}
          <span style="display:inline-flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm" data-portal-renew="${esc(tk.id)}">تجديد / تعديل</button>
            <button type="button" class="btn btn-outline btn-sm" data-portal-revoke-one="${esc(tk.id)}" style="color:#dc2626;border-color:#dc2626">إلغاء هذا الرابط</button>
          </span>
        </div>`).join('')}</div>` : ''}
        ${myLink ? `<label class="muted" style="font-size:12px;">رابط العميل النشط — يبقى ظاهرًا هنا للنسخ في أي وقت:</label>
        <div class="portal-link-row"><input class="input" id="portal_url" readonly value="${esc(myLink)}"><button class="btn btn-outline btn-sm" id="portal_copy">نسخ الرابط</button><a class="btn btn-primary btn-sm" href="${esc(myLink)}" target="_blank" rel="noopener">فتح صفحة متابعة العميل</a></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${waHref ? `<a class="btn btn-outline btn-sm" href="${esc(waHref)}" target="_blank" rel="noopener">مشاركة واتساب</a>` : ''}
          ${mailHref ? `<a class="btn btn-outline btn-sm" href="${esc(mailHref)}">مشاركة بالبريد الإلكتروني</a>` : ''}
        </div>
        <p class="muted" style="font-size:12px;">المشاركة تفتح التطبيق بالنص جاهزًا — لا يُرسل أي شيء تلقائيًا.</p>` : ''}
        <div class="form-grid">
          <div class="field"><label for="portal_label">اسم الرابط (لمن هذا الرابط؟)</label><input class="input" id="portal_label" placeholder="مثال: صاحب الشركة"></div>
          <div class="field"><label for="portal_role">صلاحية الرابط</label>
            <select class="input" id="portal_role">${Object.entries(CW_ROLE_LABELS).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></div>
          <div class="field"><label for="portal_pin">رقم سري إضافي (اختياري، 4–10 أرقام)</label><input class="input" id="portal_pin" inputmode="numeric" autocomplete="off" dir="ltr" placeholder="اتركه فارغًا دون رقم سري"></div>
          <div class="field"><label for="portal_expiry">انتهاء صلاحية الرابط</label><select class="input" id="portal_expiry"><option value="30">30 يومًا</option><option value="90" selected>90 يومًا</option><option value="0">لا ينتهي أبدًا</option><option value="365">365 يومًا</option></select></div>
          <div class="field full"><label class="cw-checkline"><input type="checkbox" id="portal_replace"> إلغاء كل الروابط النشطة الأخرى لهذا المشروع عند توليد هذا الرابط</label></div>
        </div>

        <div class="field full" style="border:1px solid var(--border);border-radius:16px;padding:16px">
          <strong>وسائل الدفع في رابط التتبع</strong>
          <p class="muted" style="font-size:13px;margin:6px 0 12px">الوسائل المتاحة للعميل: CCP، تحويل عبر تطبيق بريدي موب، أو دفع نقدًا فقط في ولاية تلمسان والولايات المجاورة. اختر ما يظهر لهذا العميل من أرقام لتسهيل التحويل.</p>
          <div class="form-grid">
            <div class="field"><label for="pay_holder">اسم صاحب الحساب</label><input class="input" id="pay_holder" placeholder="الاسم كما في الحساب البريدي"></div>
            <div class="field"><label for="pay_address">العنوان</label><input class="input" id="pay_address" placeholder="عنوان صاحب الحساب"></div>
            <div class="field"><label for="pay_ccp">رقم CCP</label><input class="input" id="pay_ccp" dir="ltr" placeholder="مثال: 12345678 مفتاح 90"></div>
            <div class="field full"><label for="pay_rip">RIP التحويل في بريدي موب</label><input class="input" id="pay_rip" dir="ltr" placeholder="00799999..."></div>
            <div class="field"><label class="cw-checkline"><input type="checkbox" id="pay_show_ccp" ${p.show_ccp_info ? 'checked' : ''}> إظهار رقم CCP لهذا العميل</label></div>
            <div class="field"><label class="cw-checkline"><input type="checkbox" id="pay_show_rip" ${p.show_rip_info ? 'checked' : ''}> إظهار RIP بريدي موب لهذا العميل</label></div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="pay_save" style="margin-top:10px">حفظ معلومات الدفع</button>
          <span class="muted" id="pay_status" style="font-size:13px;margin-inline-start:8px"></span>
        </div>
        <div id="portal_status_box" class="form-status"></div>
      </div>
    `, `
      ${actives.length ? '<button class="btn btn-outline" id="portal_revoke" style="color:#dc2626;border-color:#dc2626;">إلغاء كل الروابط</button>' : ''}
      <button class="btn btn-outline" id="portal_close">إغلاق</button>
      <button class="btn btn-primary" id="portal_gen">توليد رابط العميل</button>
    `);
    document.getElementById('portal_close').addEventListener('click', closeModal);
    modalBody.querySelectorAll('[data-portal-renew]').forEach(btn => btn.addEventListener('click', () => {
      const tk = manageable.find(x => String(x.id) === String(btn.dataset.portalRenew));
      if (tk) openCwTokenEdit(tk);
    }));
    modalBody.querySelectorAll('[data-portal-revoke-one]').forEach(btn => btn.addEventListener('click', async () => {
      const tk = manageable.find(x => String(x.id) === String(btn.dataset.portalRevokeOne));
      if (!tk) return;
      if (!(await confirmDialog('إلغاء رابط العميل هذا فقط؟ سيفقد صاحبه الوصول فورًا.', 'إلغاء الرابط'))) return;
      try {
        await DB.update('portal_tokens', tk.id, { revoked_at: new Date().toISOString() });
        if (state.lastGeneratedLink && String(state.lastGeneratedLink.tokenId || '') === String(tk.id)) state.lastGeneratedLink = null;
        await cwAudit(p.id, 'token_revoke', 'portal_tokens', tk.id, { label: cwVal(tk, 'label') || '' });
        await loadFinance(); renderClientWorkspace();
        showGlobalStatus('success', 'تم إلغاء رابط العميل.');
        openPortalModal(p);
      } catch (e) {
        showGlobalStatus('error', 'فشل إلغاء الرابط. ' + localizeMessage((e && e.message) || e));
      }
    }));
    const copyBtn = document.getElementById('portal_copy');
    if (copyBtn) copyBtn.addEventListener('click', async () => { try { await navigator.clipboard.writeText(myLink); copyBtn.textContent = 'تم النسخ!'; setTimeout(() => copyBtn.textContent = 'نسخ الرابط', 1400); } catch (e) { const inp = document.getElementById('portal_url'); if (inp) { inp.select(); document.execCommand('copy'); } } });
    const revokeBtn = document.getElementById('portal_revoke');
    if (revokeBtn) revokeBtn.addEventListener('click', async () => {
      if (!(await confirmDialog('إلغاء كل روابط العميل النشطة لهذا المشروع؟ سيفقد كل أصحابها الوصول فورًا.', 'إلغاء كل الروابط'))) return;
      try {
        await revokePortalLinks(p.id);
        await cwAudit(p.id, 'token_revoke', 'portal_tokens', null, { label: 'كل الروابط' });
        showGlobalStatus('success', 'تم إلغاء كل روابط العميل لهذا المشروع.');
        await loadFinance(); renderClientWorkspace(); openPortalModal(p);
      }
      catch (e) { showGlobalStatus('error', 'فشل إلغاء الرابط. ' + localizeMessage((e && e.message) || e)); }
    });

    // Payment details (admin-only table) + per-project visibility toggles
    (async () => {
      try {
        const rows = await DB.getAll('payment_details', { publishedOnly:false }).catch(() => []);
        const d = (rows && rows[0]) || {};
        const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
        set('pay_holder', d.holder_name); set('pay_address', d.ccp_address); set('pay_ccp', d.ccp_number); set('pay_rip', d.rip);
      } catch (e) { console.warn(e); }
    })();
    const paySave = document.getElementById('pay_save');
    if (paySave) paySave.addEventListener('click', async () => {
      const status = document.getElementById('pay_status');
      paySave.disabled = true;
      try {
        const details = {
          holder_name: val('pay_holder').trim(),
          ccp_address: val('pay_address').trim(),
          ccp_number: val('pay_ccp').trim(),
          rip: val('pay_rip').trim().replace(/\s+/g, ''),
          updated_at: new Date().toISOString(),
        };
        const rows = await DB.getAll('payment_details', { publishedOnly:false }).catch(() => []);
        if (rows && rows.length) await DB.update('payment_details', rows[0].id, details);
        else await DB.insert('payment_details', { id: 1, ...details });
        await DB.update('projects', p.id, {
          show_ccp_info: checked('pay_show_ccp'),
          show_rip_info: checked('pay_show_rip'),
        });
        p.show_ccp_info = checked('pay_show_ccp');
        p.show_rip_info = checked('pay_show_rip');
        if (status) status.textContent = 'تم الحفظ ✓';
        showGlobalStatus('success', 'تم حفظ معلومات الدفع وإعدادات إظهارها لهذا العميل.');
      } catch (e) {
        console.error(e);
        if (status) status.textContent = 'فشل الحفظ — تأكد من تنفيذ SQL الجديد.';
        showGlobalStatus('error', 'فشل حفظ معلومات الدفع. ' + localizeMessage((e && e.message) || e));
      } finally { paySave.disabled = false; }
    });
    document.getElementById('portal_gen').addEventListener('click', async () => {
      if (!canWrite()) { const s = document.getElementById('portal_status_box'); s.className = 'form-status show error'; s.textContent = 'لم يتم إعداد الاتصال بقاعدة البيانات.'; return; }
      const pin = val('portal_pin').trim();
      if (pin && !/^[0-9]{4,10}$/.test(pin)) {
        const s = document.getElementById('portal_status_box');
        s.className = 'form-status show error'; s.textContent = 'الرقم السري يجب أن يكون من 4 إلى 10 أرقام.';
        return;
      }
      const btn = document.getElementById('portal_gen'); btn.disabled = true; btn.textContent = 'جارٍ توليد الرابط…';
      try {
        const days = Number((document.getElementById('portal_expiry') || {}).value || 0);
        const result = await cwGenerateToken({
          project: p, days, label: val('portal_label'), role: val('portal_role'),
          pin, replace: checked('portal_replace'),
        });
        await loadFinance();
        renderClientWorkspace();
        if (result.dropped.length) {
          showGlobalStatus('error', 'تم توليد رابط العميل وانسخه من النافذة، لكن ' + result.dropped.join(' و') + ' لم تُحفظ لأن تحديث قاعدة البيانات لم يُنفّذ بعد.');
        } else {
          showGlobalStatus('success', 'تم توليد رابط العميل — انسخه من النافذة.');
        }
        openPortalModal(p);
      } catch (e) {
        console.error(e);
        const s = document.getElementById('portal_status_box'); if (s) { s.className = 'form-status show error'; s.textContent = localizeMessage('فشل توليد الرابط. ' + ((e && e.message) || e)); }
        btn.disabled = false; btn.textContent = 'توليد رابط العميل';
      }
    });
  }
  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', init);
})();
