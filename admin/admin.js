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
    { id: 'web', label: 'Web', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/></svg>' },
    { id: 'mobile', label: 'Mobile', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>' },
    { id: 'software', label: 'Software', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/></svg>' },
    { id: 'automation', label: 'Automation', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 4h6M9 13h.01M15 13h.01M9 17h6"/></svg>' }
  ];
  const categoryIcon = (cat) => (CATEGORY_OPTIONS.find(c => c.id === cat) || CATEGORY_OPTIONS[0]).icon;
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
    'تحليل المتطلبات', 'دراسة وتصميم UI/UX', 'تطوير الواجهات', 'تطوير Backend',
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
    mobile: ['اعتماد التصميم', 'إعداد المشروع', 'تطوير الشاشات', 'ربط API', 'اختبار التطبيق والنشر'].map(title => ({ title: { ar: title, en: '', fr: '' }, done: false, state: 'pending', due: '' }))
  };
  const TRACKING_KINDS = {
    message: 'رسالة', feedback: 'ملاحظة', change_request: 'طلب تعديل',
    bug_report: 'إبلاغ عن مشكلة', design_approval: 'اعتماد التصميم', reply: 'رد المطور'
  };
  const FILE_CATEGORIES = {
    requirements: 'وثيقة المتطلبات', designs: 'التصاميم الأولية', mockups: 'مخططات UI/UX',
    pdf: 'ملفات PDF', screens: 'صور الواجهات', doc: 'مستندات المشروع', final: 'النسخة النهائية'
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
    adminLang: (function(){ const v = localStorage.getItem('r1_admin_lang'); return ['ar','en','fr'].includes(v) ? v : 'ar'; })(),
  };

  // ---------- Admin UI language (AR default / EN / FR + RTL) ----------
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
      'No projects yet.':'لا توجد مشاريع بعد.','No invoices yet.':'لا توجد فواتير بعد.','No payments yet.':'لا توجد مدفوعات بعد.',
      'Subtotal':'المجموع الفرعي','Qty':'الكمية','Price':'السعر','Description':'البيان','Tax':'الضريبة','Edit invoice':'تعديل الفاتورة','New invoice':'فاتورة جديدة','Edit payment':'تعديل دفعة','Record payment':'تسجيل دفعة','Add item':'إضافة بند','Items':'البنود','Notes':'ملاحظات',
      'Generate client link':'توليد رابط العميل','Revoke link':'إلغاء الرابط','Copy link':'نسخ الرابط','Open tracking page':'فتح صفحة المتابعة',
      'Daily work':'العمل اليومي','Website':'الموقع','System':'النظام','Quick actions':'إجراءات سريعة','Active projects':'مشاريع جارية','New messages':'رسائل جديدة','View all':'عرض الكل','All work statuses':'كل حالات العمل','Open':'فتح','Preview':'معاينة','Preview only':'معاينة فقط','View':'عرض','+ New project':'+ مشروع جديد','WhatsApp number missing':'رقم الواتساب مفقود','Open settings':'فتح الإعدادات','Site content is not in the database yet':'محتوى الموقع غير موجود في قاعدة البيانات بعد','Import current site content':'استيراد محتوى الموقع الحالي','No active projects. Create one with + New project.':'لا توجد مشاريع جارية. أنشئ واحداً بزر + مشروع جديد.','No unread messages.':'لا توجد رسائل جديدة.','No unpaid invoices.':'لا توجد فواتير مستحقة.','Progress saved.':'تم حفظ التقدم.','Status updated.':'تم تحديث الحالة.','Site content imported':'تم استيراد محتوى الموقع','Import partly failed.':'فشل استيراد بعض الصفوف — تحقق من الصلاحيات.','Preview only — import the current site content into the database first, then you can edit.':'وضع المعاينة فقط — استورد محتوى الموقع الحالي إلى قاعدة البيانات أولاً لتتمكن من التعديل.','Saving...':'جارٍ الحفظ…','Saved':'تم الحفظ','Unsaved changes':'تغييرات غير محفوظة','Auto-saved':'حُفظ تلقائيًا','Save failed — retry':'فشل الحفظ — إعادة المحاولة','All changes are saved automatically.':'كل التغييرات تُحفظ تلقائيًا.','Reset':'إعادة تعيين','All visibility':'كل حالات الظهور','All categories':'كل التصنيفات','Search title / slug / client...':'ابحث بالعنوان / الرابط / العميل...','Select all visible':'تحديد كل الظاهرين','More':'المزيد','Order':'الترتيب','Identity & branding':'الهوية والعلامة','Contact & social':'التواصل والشبكات','Finance defaults':'الإعدادات المالية','About / bio':'نبذة About','Save now':'حفظ الآن','Close':'إغلاق','Type':'النوع','Required field missing.':'حقل مطلوب ناقص.','Client name or project is required.':'اسم العميل أو المشروع مطلوب.','Update progress':'تحديث التقدم',
      'Title is required (at least one language).':'العنوان مطلوب (لغة واحدة على الأقل).','Name is required.':'الاسم مطلوب.','Invoice number is required.':'رقم الفاتورة مطلوب.','Select an invoice.':'اختر فاتورة.','Amount must be greater than zero.':'يجب أن يكون المبلغ أكبر من صفر.',
      'Type a project title to create and save it automatically.':'اكتب عنوان المشروع ليُنشأ ويُحفظ تلقائيًا.','Type a service title to create and save it automatically.':'اكتب عنوان الخدمة لإنشائها وحفظها تلقائيًا.','Type a technology name to create and save it automatically.':'اكتب اسم التقنية لإنشائها وحفظها تلقائيًا.','Type an experience title to create and save it automatically.':'اكتب عنوان الخبرة لإنشائها وحفظها تلقائيًا.','Type a design title to create and save it automatically.':'اكتب عنوان التصميم لإنشائه وحفظه تلقائيًا.','Enter a client name or pick a project to create and save the invoice automatically.':'أدخل اسم العميل أو اختر مشروعًا لإنشاء الفاتورة وحفظها تلقائيًا.','Select an invoice and enter an amount to record the payment automatically.':'اختر فاتورة وأدخل المبلغ لتسجيل الدفعة تلقائيًا.',
      'Move up':'تحريك لأعلى','Move down':'تحريك لأسفل','Order updated.':'تم تحديث الترتيب.','selected':'محدد','Try clearing the search or filters.':'جرّب مسح البحث أو الفلاتر.','Click "+ Add project" to create your first project.':'اضغط «+ إضافة مشروع» لإنشاء أول مشروع.','No projects match your search/filter.':'لا توجد مشاريع تطابق البحث أو الفلتر.',
      'Ongoing':'قيد الإنجاز','Finished':'مكتملة','Ongoing projects':'المشاريع قيد الإنجاز','Completed projects':'المشاريع المكتملة','Not shown on the site':'لا يظهر في الموقع','Published on the site':'منشور في الموقع','Unpublished':'غير منشور','Finish project':'إنهاء المشروع','Finish selected':'إنهاء المحدد','Publish selected':'نشر المحدد','Unpublish selected':'إلغاء نشر المحدد','Publish to site':'نشر في الموقع','Unpublish':'إلغاء النشر','Return to in progress':'إرجاع إلى قيد الإنجاز',
      'Finish the selected project(s)? They will move to Completed and stay hidden until you publish them.':'إنهاء المشاريع المحددة؟ ستنتقل إلى تبويب «مكتملة» وتبقى مخفية حتى تنشرها.','Publish this project to the public site?':'نشر هذا المشروع في الموقع العام؟','Unpublish this project? Visitors will not see it anymore.':'إلغاء نشر هذا المشروع؟ لن يراه الزوار بعد الآن.','Return this project to in-progress? It will be hidden from the public site.':'إرجاع هذا المشروع إلى قيد الإنجاز؟ سيُخفى من الموقع العام.','Finish this project? It moves to Completed with progress 100% and stays hidden until you publish it.':'إنهاء هذا المشروع؟ سينتقل إلى «مكتملة» بتقدم 100% ويبقى مخفيًا حتى تنشره.',
      'Project completed and moved to Completed.':'تم إنهاء المشروع ونقله إلى «مكتملة».','Project returned to in-progress.':'تم إرجاع المشروع إلى قيد الإنجاز.','Project published.':'تم نشر المشروع.','Project unpublished.':'تم إلغاء نشر المشروع.','Selected projects updated.':'تم تحديث المشاريع المحددة.','Only completed projects can be published.':'لا يمكن نشر إلا المشاريع المكتملة.',
      'Database upgrade required':'الترقية مطلوبة في قاعدة البيانات','Copy SQL':'نسخ SQL','SQL copied — paste it in Supabase SQL Editor and run it.':'تم نسخ SQL — الصقه في Supabase SQL Editor ونفّذه.','Run supabase/upgrade-projects.sql in the Supabase SQL Editor to enable the in-progress/completed separation and device uploads storage policies.':'نفّذ ملف supabase/upgrade-projects.sql في Supabase SQL Editor لتفعيل فصل «قيد الإنجاز/مكتملة» وسياسات رفع الصور.',
      'Cover image':'صورة الغلاف','Gallery images':'صور المعرض','Design image':'صورة التصميم','Choose image':'اختيار صورة','Choose images':'اختيار صور','Remove':'إزالة','Replace':'استبدال','Uploading...':'جارٍ رفع الصورة...','Image uploaded.':'تم رفع الصورة.','Files must be images (JPG/PNG/WebP/GIF/SVG).':'يجب أن تكون الملفات صورًا (JPG/PNG/WebP/GIF/SVG).','Image is too large (max 8MB).':'حجم الصورة كبير جدًا (الحد الأقصى 8 ميغابايت).','No image yet':'لا توجد صورة بعد',
      'Title (Arabic)':'العنوان (عربي)','Short description (Arabic)':'وصف مختصر (عربي)','Full description (Arabic)':'الوصف الكامل (عربي)','Problem (Arabic)':'المشكلة (عربي)','Solution (Arabic)':'الحل (عربي)','My role (Arabic)':'دوري (عربي)','Result / outcome (Arabic)':'النتيجة (عربي)','Features — one per line (Arabic)':'المميزات — سطر لكل ميزة (عربي)','Write once in Arabic — the site translates to EN/FR automatically.':'اكتب مرة واحدة بالعربية — الموقع يترجم تلقائيًا إلى الإنجليزية والفرنسية.','Arabic title is required.':'العنوان العربي مطلوب.','Type an Arabic project title to create and save it automatically.':'اكتب عنوان المشروع بالعربية ليُنشأ ويُحفظ تلقائيًا.',
      'Auto-translation (EN / FR)':'الترجمة التلقائية (EN / FR)','Retranslate':'إعادة الترجمة','Translating...':'جارٍ الترجمة...','Translation done':'تمت الترجمة ✓','Translation failed — Arabic will be shown to visitors.':'تعذرت الترجمة — سيظهر النص العربي للزوار.','Nothing new to translate.':'لا جديد للترجمة.','English translation':'الترجمة الإنجليزية','French translation':'الترجمة الفرنسية','Manual edits here are kept — retranslating overwrites them.':'تعديلاتك اليدوية هنا محفوظة — «إعادة الترجمة» تستبدلها.','In-progress project: hidden from the public site. The client follows it via the secret tracking link.':'مشروع قيد الإنجاز: مخفي عن الموقع العام. العميل يتابعه عبر رابط التتبع السري.','Completed project':'مشروع مكتمل','Upload images from your device — no URLs needed.':'ارفع الصور من جهازك — بدون روابط.','No completed projects yet.':'لا توجد مشاريع مكتملة بعد.','Finish an in-progress project and it will appear here.':'أنهِ مشروعًا قيد الإنجاز وسيظهر هنا.','No in-progress projects.':'لا توجد مشاريع قيد الإنجاز.',
      'Write each project once in Arabic — EN/FR translations are added automatically. In-progress projects never appear on the public site.'
        :'اكتب كل مشروع مرة واحدة بالعربية — تُضاف ترجمات EN/FR تلقائيًا. المشاريع قيد الإنجاز لا تظهر أبدًا في الموقع العام.',
    },
    fr: {
      'Dashboard':'Tableau de bord','Settings':'Paramètres','Projects':'Projets','UI Designs':'Designs UI','Services':'Services','Technologies':'Technologies','Experience':'Expérience','Messages':'Messages','Site Content':'Contenu du site','Media Library':'Médiathèque','Finance':'Finance','View site':'Voir le site','Logout':'Se déconnecter','Admin Dashboard':'Administration','Admin':'Administration',
      'Sign in':'Se connecter','Email':'E-mail','Password':'Mot de passe',
      'Data controls':'Données','Export all (JSON)':'Exporter tout (JSON)','Import (JSON)':'Importer (JSON)','Reset preview to defaults':'Réinitialiser l’aperçu','Quick notes':'Notes rapides',
      'Edit':'Modifier','Delete':'Supprimer','Save':'Enregistrer','Save changes':'Enregistrer','Cancel':'Annuler','Add project':'Ajouter un projet','Edit project':'Modifier le projet','Create project':'Créer le projet','Published':'Publié','Hidden':'Masqué','Featured':'À la une','Yes':'Oui','No':'Non','Loading...':'Chargement...','Loading files...':'Chargement des fichiers...',
      'Finance defaults':'Finance par défaut','Default currency':'Devise par défaut','Invoice prefix':'Préfixe facture',
      'Overview':'Aperçu','Invoices':'Factures','Payments':'Paiements','Total income':'Revenu total','Income this month':'Revenu du mois','Outstanding (unpaid)':'Impayés','Active project budgets':'Budgets actifs','Income — last 6 months':'Revenus — 6 derniers mois','Unpaid invoices':'Factures impayées','View invoices':'Voir les factures','Recent payments':'Paiements récents','+ New invoice':'+ Nouvelle facture','+ Record payment':'+ Enregistrer un paiement','Record payment':'Enregistrer un paiement',
      'All statuses':'Tous les statuts','Draft':'Brouillon','Sent':'Envoyée','Partially paid':'Partiellement payée','Paid':'Payée','Overdue':'En retard','Cancelled':'Annulée','Number':'Numéro','Client':'Client','Project':'Projet','Total':'Total','Remaining':'Restant','Status':'Statut','Due':'Échéance','Actions':'Actions','Date':'Date','Method':'Méthode','Amount':'Montant','Reference':'Référence','Print':'Imprimer','Client link':'Lien client','Invoice':'Facture','Payment':'Paiement',
      'Client & finance':'Client & finance','Client name':'Nom du client','Client email':'E-mail client','Client phone':'Téléphone client','Company':'Société','Budget':'Budget','Currency':'Devise','Progress':'Progression','Preview URL':'URL d’aperçu','Start date':'Début','Deadline':'Échéance','Internal notes (admin only)':'Notes internes (admin)','Milestones':'Étapes','Add milestone':'Ajouter une étape','Done':'Terminé',
      'Inquiry':'Demande','Quoted':'Devis envoyé','Deposit paid':'Acompte reçu','In progress':'En cours','Delivered':'Livré','Completed':'Terminé','On hold':'En pause','Cancelled':'Annulé',
      'Search projects...':'Rechercher un projet...','Search designs...':'Rechercher...','Search services...':'Rechercher un service...','Search technologies...':'Rechercher...','Search experience...':'Rechercher...','Search messages...':'Rechercher un message...','Search number / client / project...':'Rechercher numéro / client / projet...','Search client / invoice / method...':'Rechercher client / facture / méthode...',
      'No projects yet.':'Aucun projet pour le moment.','No invoices yet.':'Aucune facture pour le moment.','No payments yet.':'Aucun paiement pour le moment.',
      'Subtotal':'Sous-total','Qty':'Qté','Price':'Prix','Description':'Désignation','Tax':'Taxe','Edit invoice':'Modifier la facture','New invoice':'Nouvelle facture','Edit payment':'Modifier le paiement','Record payment':'Enregistrer un paiement','Add item':'Ajouter une ligne','Items':'Lignes','Notes':'Notes',
      'Generate client link':'Générer le lien client','Revoke link':'Révoquer le lien','Copy link':'Copier le lien','Open tracking page':'Ouvrir le suivi',
      'Daily work':'Travail quotidien','Website':'Site web','System':'Système','Quick actions':'Actions rapides','Active projects':'Projets actifs','New messages':'Nouveaux messages','View all':'Tout voir','All work statuses':'Tous les statuts de travail','Open':'Ouvrir','Preview':'Aperçu','Preview only':'Aperçu uniquement','View':'Voir','+ New project':'+ Nouveau projet','WhatsApp number missing':'Numéro WhatsApp manquant','Open settings':'Ouvrir les paramètres','Site content is not in the database yet':'Le contenu du site n’est pas encore dans la base','Import current site content':'Importer le contenu actuel du site','No active projects. Create one with + New project.':'Aucun projet actif. Créez-en un avec + Nouveau projet.','No unread messages.':'Aucun nouveau message.','No unpaid invoices.':'Aucune facture impayée.','Progress saved.':'Progression enregistrée.','Status updated.':'Statut mis à jour.','Site content imported':'Contenu du site importé','Import partly failed.':'Import partiel échoué — vérifiez les permissions.','Preview only — import the current site content into the database first, then you can edit.':'Aperçu uniquement — importez d’abord le contenu actuel du site dans la base de données.','Saving...':'Enregistrement…','Saved':'Enregistré','Unsaved changes':'Modifications non enregistrées','Auto-saved':'Enregistré automatiquement','Save failed — retry':'Échec — réessayer','All changes are saved automatically.':'Toutes les modifications sont enregistrées automatiquement.','Reset':'Réinitialiser','All visibility':'Toutes les visibilités','All categories':'Toutes les catégories','Search title / slug / client...':'Rechercher titre / slug / client...','Select all visible':'Tout sélectionner (visibles)','More':'Plus','Order':'Ordre','Identity & branding':'Identité & marque','Contact & social':'Contact & réseaux','Finance defaults':'Paramètres financiers','About / bio':'À propos / bio','Save now':'Enregistrer','Close':'Fermer','Type':'Type','Required field missing.':'Champ obligatoire manquant.','Client name or project is required.':'Le nom du client ou le projet est requis.','Update progress':'Mettre à jour',
      'Title is required (at least one language).':'Le titre est requis (au moins une langue).','Name is required.':'Le nom est requis.','Invoice number is required.':'Le numéro de facture est requis.','Select an invoice.':'Sélectionnez une facture.','Amount must be greater than zero.':'Le montant doit être supérieur à zéro.',
      'Type a project title to create and save it automatically.':'Saisissez un titre de projet pour le créer et l’enregistrer automatiquement.','Type a service title to create and save it automatically.':'Saisissez un titre de service pour le créer et l’enregistrer automatiquement.','Type a technology name to create and save it automatically.':'Saisissez un nom de technologie pour le créer et l’enregistrer automatiquement.','Type an experience title to create and save it automatically.':'Saisissez un titre d’expérience pour le créer et l’enregistrer automatiquement.','Type a design title to create and save it automatically.':'Saisissez un titre de design pour le créer et l’enregistrer automatiquement.','Enter a client name or pick a project to create and save the invoice automatically.':'Saisissez un client ou choisissez un projet pour créer et enregistrer la facture automatiquement.','Select an invoice and enter an amount to record the payment automatically.':'Sélectionnez une facture et saisissez un montant pour enregistrer le paiement automatiquement.',
      'Move up':'Monter','Move down':'Descendre','Order updated.':'Ordre mis à jour.','selected':'sélectionné(s)','Try clearing the search or filters.':'Essayez de vider la recherche ou les filtres.','Click "+ Add project" to create your first project.':'Cliquez sur « + Ajouter un projet » pour créer votre premier projet.','No projects match your search/filter.':'Aucun projet ne correspond à la recherche ou au filtre.',
      'Ongoing':'En cours','Finished':'Terminés','Ongoing projects':'Projets en cours','Completed projects':'Projets terminés','Not shown on the site':'Non visible sur le site','Published on the site':'Publié sur le site','Unpublished':'Non publié','Finish project':'Terminer le projet','Finish selected':'Terminer la sélection','Publish selected':'Publier la sélection','Unpublish selected':'Dépublier la sélection','Publish to site':'Publier sur le site','Unpublish':'Dépublier','Return to in progress':'Remettre en cours',
      'Finish the selected project(s)? They will move to Completed and stay hidden until you publish them.':'Terminer les projets sélectionnés ? Ils passeront dans « Terminés » et resteront masqués jusqu’à publication.','Publish this project to the public site?':'Publier ce projet sur le site public ?','Unpublish this project? Visitors will not see it anymore.':'Dépublier ce projet ? Les visiteurs ne le verront plus.','Return this project to in-progress? It will be hidden from the public site.':'Remettre ce projet en cours ? Il sera masqué du site public.','Finish this project? It moves to Completed with progress 100% and stays hidden until you publish it.':'Terminer ce projet ? Il passera dans « Terminés » à 100 % et restera masqué jusqu’à publication.',
      'Project completed and moved to Completed.':'Projet terminé et déplacé dans « Terminés ».','Project returned to in-progress.':'Projet remis en cours.','Project published.':'Projet publié.','Project unpublished.':'Projet dépublié.','Selected projects updated.':'Projets sélectionnés mis à jour.','Only completed projects can be published.':'Seuls les projets terminés peuvent être publiés.',
      'Database upgrade required':'Mise à jour de la base requise','Copy SQL':'Copier le SQL','SQL copied — paste it in Supabase SQL Editor and run it.':'SQL copié — collez-le dans Supabase SQL Editor et exécutez.','Run supabase/upgrade-projects.sql in the Supabase SQL Editor to enable the in-progress/completed separation and device uploads storage policies.':'Exécutez supabase/upgrade-projects.sql dans Supabase SQL Editor pour activer la séparation en cours/terminés et les règles de stockage.',
      'Cover image':'Image de couverture','Gallery images':'Galerie d’images','Design image':'Image du design','Choose image':'Choisir une image','Choose images':'Choisir des images','Remove':'Retirer','Replace':'Remplacer','Uploading...':'Téléversement...','Image uploaded.':'Image téléversée.','Files must be images (JPG/PNG/WebP/GIF/SVG).':'Les fichiers doivent être des images (JPG/PNG/WebP/GIF/SVG).','Image is too large (max 8MB).':'Image trop volumineuse (max 8 Mo).','No image yet':'Aucune image',
      'Title (Arabic)':'Titre (arabe)','Short description (Arabic)':'Description courte (arabe)','Full description (Arabic)':'Description complète (arabe)','Problem (Arabic)':'Problème (arabe)','Solution (Arabic)':'Solution (arabe)','My role (Arabic)':'Mon rôle (arabe)','Result / outcome (Arabic)':'Résultat (arabe)','Features — one per line (Arabic)':'Fonctionnalités — une par ligne (arabe)','Write once in Arabic — the site translates to EN/FR automatically.':'Écrivez une fois en arabe — le site traduit automatiquement en EN/FR.','Arabic title is required.':'Le titre arabe est requis.','Type an Arabic project title to create and save it automatically.':'Saisissez un titre arabe pour créer et enregistrer automatiquement.',
      'Auto-translation (EN / FR)':'Traduction automatique (EN / FR)','Retranslate':'Retraduire','Translating...':'Traduction...','Translation done':'Traduction terminée ✓','Translation failed — Arabic will be shown to visitors.':'Échec de la traduction — l’arabe sera affiché aux visiteurs.','Nothing new to translate.':'Rien de nouveau à traduire.','English translation':'Traduction anglaise','French translation':'Traduction française','Manual edits here are kept — retranslating overwrites them.':'Vos modifications manuelles sont conservées — « Retraduire » les remplace.','In-progress project: hidden from the public site. The client follows it via the secret tracking link.':'Projet en cours : masqué du site public. Le client le suit via le lien secret.','Completed project':'Projet terminé','Upload images from your device — no URLs needed.':'Téléversez des images depuis votre appareil — sans URL.','No completed projects yet.':'Aucun projet terminé pour le moment.','Finish an in-progress project and it will appear here.':'Terminez un projet en cours et il apparaîtra ici.','No in-progress projects.':'Aucun projet en cours.',
      'Write each project once in Arabic — EN/FR translations are added automatically. In-progress projects never appear on the public site.'
        :'Écrivez chaque projet une fois en arabe — les traductions EN/FR sont ajoutées automatiquement. Les projets en cours n’apparaissent jamais sur le site public.',
    },
  };
  const VIEW_TITLES = {
    en: { dashboard:['Dashboard','Manage your portfolio content.'], settings:['Settings','Profile, branding, contact links, and about content.'], projects:['Projects','Create and manage portfolio projects.'], designs:['UI Designs','Manage UI/UX design shots shown on the Designs page.'], services:['Services','Manage the services you offer.'], technologies:['Technologies','Manage your tools and tech stack.'], experience:['Experience','Manage your journey timeline.'], messages:['Messages','Messages sent from the contact form.'], content:['Site Content','Edit hero, studio and about blocks stored in site_content.'], media:['Media Library','Manage files in Supabase Storage (portfolio bucket).'], finance:['Finance','Income, invoices, payments and client tracking links.'] },
    ar: { dashboard:['لوحة التحكم','أدر محتوى موقعك من مكان واحد.'], settings:['الإعدادات','الملف الشخصي والهوية وروابط التواصل ومحتوى «حول».'], projects:['المشاريع','أنشئ وأدر مشاريع معرض أعمالك والعملاء المرتبطين بها.'], designs:['التصاميم','أدر لقطات التصميم المعروضة في صفحة التصاميم.'], services:['الخدمات','أدر الخدمات التي تقدمها.'], technologies:['التقنيات','أدر أدواتك وتقنياتك.'], experience:['الخبرة','أدر خطك الزمني المهني.'], messages:['الرسائل','الرسائل المرسلة من نموذج التواصل.'], content:['محتوى الموقع','حرّر كتل hero و studio و about المخزنة في site_content.'], media:['مكتبة الوسائط','أدر الملفات في Supabase Storage (حزمة portfolio).'], finance:['المالية','المدخول والفواتير والمدفوعات وروابط متابعة العملاء.'] },
    fr: { dashboard:['Tableau de bord','Gérez le contenu de votre portfolio.'], settings:['Paramètres','Profil, marque, liens et contenu « À propos ».'], projects:['Projets','Créez et gérez vos projets et clients.'], designs:['Designs UI','Gérez les designs affichés sur la page Designs.'], services:['Services','Gérez vos services.'], technologies:['Technologies','Gérez vos outils.'], experience:['Expérience','Gérez votre parcours.'], messages:['Messages','Messages du formulaire de contact.'], content:['Contenu du site','Modifiez hero, studio et about dans site_content.'], media:['Médiathèque','Gérez les fichiers Supabase Storage.'], finance:['Finance','Revenus, factures, paiements et liens de suivi client.'] },
  };
  function tUI(en) { const d = UI_TEXT[state.adminLang] || {}; return d[en] !== undefined ? d[en] : en; }
  function translateStatic(root) {
    const scope = root || document.body; if (!scope || !scope.querySelectorAll) return;
    const dict = UI_TEXT[state.adminLang] || {};
    // If the element already holds text produced by tUI() in the current
    // language, never capture it as the English source (that would make
    // switching back to English restore the wrong language later).
    const translated = state.adminLang === 'en' ? null : new Set(Object.values(dict));
    scope.querySelectorAll('*').forEach(el => {
      if (el.children.length === 0) {
        const raw = el.textContent;
        if (raw && raw.trim()) {
          if (el.dataset.enText === undefined) {
            if (!translated || !translated.has(raw.trim())) el.dataset.enText = raw;
          }
          if (el.dataset.enText !== undefined) {
            const en = el.dataset.enText.trim();
            if (state.adminLang === 'en') el.textContent = el.dataset.enText;
            else if (dict[en] !== undefined) el.textContent = dict[en];
          }
        }
      }
      if ('placeholder' in el && el.placeholder) {
        if (el.dataset.enPh === undefined) el.dataset.enPh = el.placeholder;
        const en = el.dataset.enPh.trim();
        if (state.adminLang === 'en') el.placeholder = el.dataset.enPh;
        else if (dict[en] !== undefined) el.placeholder = dict[en];
      }
    });
  }
  function refreshViewTitle() {
    const pack = (VIEW_TITLES[state.adminLang] || VIEW_TITLES.en)[state.currentView] || (VIEW_TITLES[state.adminLang] || VIEW_TITLES.en).dashboard;
    const vt = document.getElementById('viewTitle'), vs = document.getElementById('viewSubtitle');
    if (vt) vt.textContent = pack[0];
    if (vs) vs.textContent = pack[1];
    return pack;
  }
  function applyAdminLang(lang, rerender = true) {
    if (!['ar','en','fr'].includes(lang)) lang = 'ar';
    state.adminLang = lang;
    try { localStorage.setItem('r1_admin_lang', lang); } catch {}
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const sel = document.getElementById('adminLangSel'); if (sel) sel.value = lang;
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
    }
    translateStatic(document.body);
    refreshViewTitle();
    if (saveInd && saveInd.dataset.state && saveInd.dataset.state !== 'idle') {
      setSaveIndicator(saveInd.dataset.state, saveInd.dataset.state === 'error' ? lastFailedSave ? new Error(saveInd.title) : null : undefined);
    }
  }
  function fmtMoney(amount, currency) {
    const cur = currency || (state.settings && state.settings.default_currency) || 'DZD';
    const locale = state.adminLang === 'ar' ? 'ar-DZ' : state.adminLang === 'fr' ? 'fr-FR' : 'en-US';
    try { return new Intl.NumberFormat(locale, { style:'currency', currency: cur, maximumFractionDigits: 2 }).format(Number(amount || 0)); }
    catch { return `${Number(amount || 0).toFixed(2)} ${cur}`; }
  }
  function fmtDateOnly(d) {
    if (!d) return '-';
    try { return new Date(d).toLocaleDateString(state.adminLang === 'ar' ? 'ar-DZ' : state.adminLang === 'fr' ? 'fr-FR' : 'en-US'); } catch { return String(d); }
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
    globalStatus.textContent = msg;
    if (type === 'success') setTimeout(() => { if (globalStatus.textContent === msg) globalStatus.className = 'form-status'; }, 3500);
  }
  function clearGlobalStatus() { globalStatus.className = 'form-status'; globalStatus.textContent = ''; }

  function showLoginStatus(type, msg) {
    loginStatus.className = 'form-status show ' + (type || '');
    loginStatus.textContent = msg;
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
    try { return d.toLocaleTimeString(state.adminLang === 'ar' ? 'ar-DZ' : state.adminLang === 'fr' ? 'fr-FR' : 'en-US', { hour: '2-digit', minute: '2-digit' }); }
    catch { return ''; }
  }
  function setSaveIndicator(kind, detail) {
    if (!saveInd || !saveIndText) return;
    const labels = { pending: tUI('Unsaved changes'), saving: tUI('Saving...'), saved: tUI('Saved'), error: tUI('Save failed — retry') };
    const enLabels = { pending: 'Unsaved changes', saving: 'Saving...', saved: 'Saved', error: 'Save failed — retry' };
    saveInd.dataset.state = kind;
    saveIndText.dataset.enText = enLabels[kind] || '';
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
      s.textContent = msg || '';
    };
    const write = async (payload) => {
      if (!canWrite()) throw new Error('Supabase is not configured. Set js/config.js first.');
      if (isPreviewTable(table)) throw new Error(tUI('Preview only — import the current site content into the database first, then you can edit.'));
      if (recordId) {
        const res = await DB.update(table, recordId, payload);
        if (res && res.id) recordId = res.id;
      } else {
        const res = await DB.insert(table, payload);
        const row = Array.isArray(res) ? res[0] : res;
        if (row && row.id) recordId = row.id;
        else if (!row) throw new Error('Insert did not return the new row id.');
        if (onCreated) { try { onCreated(recordId); } catch (e) { console.warn(e); } }
        const footBtn = modalFoot ? modalFoot.querySelector('.btn-primary') : null;
        if (footBtn) { footBtn.dataset.enText = 'Save now'; footBtn.textContent = tUI('Save now'); }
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
      if (!state.user) { setStatus('error', 'You must sign in as admin before creating or editing records.'); return; }
      if (!canWrite()) { setStatus('error', 'Supabase is not configured. Set js/config.js first.'); return; }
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
      wrap.innerHTML = `<div class="stacked-dialog-backdrop"></div><div class="stacked-dialog-panel"><div class="modal-head"><h3>${esc(tUI(title))}</h3><button type="button" class="icon-btn" data-sd-cancel aria-label="Close">×</button></div><div class="modal-body">${bodyHTML}</div><div class="modal-foot"><button type="button" class="btn btn-outline" data-sd-cancel>${esc(tUI(cancelLabel || 'Cancel'))}</button><button type="button" class="btn btn-primary" data-sd-ok style="${danger ? 'background:#dc2626;border-color:#dc2626;' : ''}">${esc(tUI(okLabel || 'Confirm'))}</button></div></div>`;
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
    return stackedDialog({ title: 'Confirm', bodyHTML: `<div class="confirm-body">${esc(message)}</div>`, okLabel: dangerLabel || 'Confirm', danger: !!dangerLabel });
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
    tabs.innerHTML = `<button type="button" data-ltab="all" class="active">All languages</button><button type="button" data-ltab="en">English</button><button type="button" data-ltab="fr">Français</button><button type="button" data-ltab="ar">العربية</button>`;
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
    } catch(e){ console.error(e); showGlobalStatus('error','Reorder failed: '+(e.message||e)); }
  }
  function updateBulkBar(key, barId) {
    const bar = document.getElementById(barId); if(!bar) return;
    const n = state.selected[key].size;
    bar.classList.toggle('show', n>0);
    const c = bar.querySelector('[data-bulk-count]'); if(c) { c.dataset.enText = n + ' selected'; c.textContent = n + ' ' + tUI('selected'); }
  }
  function bindBulk(key, table, reloadFn) {
    const map = { projects:'projectBulkBar', designs:'designBulkBar', services:'serviceBulkBar', technologies:'techBulkBar', experiences:'expBulkBar' };
    const bar = document.getElementById(map[key]); if(!bar) return;
    bar.querySelectorAll('[data-bulk]').forEach(btn => btn.addEventListener('click', async () => {
      if (blockIfPreview(table)) return;
      const ids = Array.from(state.selected[key].state ? [] : state.selected[key]);
      if (!ids.length) return;
      const action = btn.dataset.bulk;
      if (action==='delete') { if (!(await confirmDialog(`Delete ${ids.length} selected item(s)? This cannot be undone.`, 'Delete'))) return; }
      try {
        if (action==='delete') await DB.bulkDelete(table, ids);
        else await DB.bulkUpdate(table, ids, { published: action==='publish' });
        state.selected[key].clear();
        showGlobalStatus('success', action==='delete' ? 'Deleted selected.' : 'Updated selected.');
        await reloadFn(); renderDashboard();
      } catch(e){ console.error(e); showGlobalStatus('error','Bulk action failed: '+(e.message||e)); }
    }));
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
      cover_display_mode: ['phone','laptop','both'].includes(p.cover_display_mode) ? p.cover_display_mode : (p.type === 'mobile' ? 'phone' : 'laptop'),
      logo: p.logo || '',
      timeline: normalizeTimeline(p.timeline),
      client_media_unlock_at: Number(p.client_media_unlock_at ?? 40),
      client_preview_unlock_at: Number(p.client_preview_unlock_at ?? 60),
      preview_version: p.preview_version || '',
      delivery_url: p.delivery_url || '',
      delivery_notes: p.delivery_notes || '',
      delivery_confirmed_at: p.delivery_confirmed_at || null,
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
      cover_display_mode: ['phone','laptop','both'].includes(p.cover_display_mode) ? p.cover_display_mode : (p.type === 'mobile' ? 'phone' : 'laptop'),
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
        showLoginStatus('', `Local trial mode (Supabase not configured). Sign in with the temporary demo account — this login is disabled automatically once real Supabase keys are set.`);
        const foot = document.getElementById('loginFoot');
        if (foot) foot.innerHTML = `Temporary trial account:<br>Email: <code>${esc(demoCfg().DEMO_ADMIN_EMAIL)}</code><br>Password: <code>${esc(demoCfg().DEMO_ADMIN_PASSWORD)}</code><br><span style="color:#f59e0b;">Trial only: edits are saved in this browser (localStorage). Remove/change before production.</span>`;
        document.getElementById('loginBtn').disabled = false;
      } else {
        showLoginStatus('error', 'Supabase is not configured. Open js/config.js and set SUPABASE_URL and SUPABASE_ANON_KEY.');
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
    userPill.textContent = (user.email || 'Admin') + (user.demo ? ' (trial)' : '');
    await refreshAll();
  }

  function bindLogin() {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearGlobalStatus();
      const email = $('#loginEmail').value.trim();
      const password = $('#loginPassword').value;
      if (!email || !password) { showLoginStatus('error', 'Enter email and password.'); return; }
      // Temporary local trial login (only when Supabase is not configured)
      if (!DB.isConfigured()) {
        if (isDemoMode() && email.toLowerCase() === String(demoCfg().DEMO_ADMIN_EMAIL).toLowerCase() && password === demoCfg().DEMO_ADMIN_PASSWORD) {
          localStorage.setItem(DEMO_KEY, demoCfg().DEMO_ADMIN_EMAIL);
          showLoginStatus('success', 'Signed in (local trial).');
          await onAuthed({ email: demoCfg().DEMO_ADMIN_EMAIL, demo: true });
        } else {
          showLoginStatus('error', isDemoMode() ? `Demo credentials do not match. Use ${demoCfg().DEMO_ADMIN_EMAIL} with the trial password shown below.` : 'Supabase is not configured. Set js/config.js first.');
        }
        return;
      }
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
      try { await flushAllPendingSaves(); } catch (e) { console.warn(e); }
      if (lastFailedSave && !(await confirmDialog('Some changes failed to save. Sign out anyway?', 'Logout'))) return;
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
    const refreshBtn = document.getElementById('refreshAdminBtn'); if (refreshBtn) refreshBtn.addEventListener('click', async () => { refreshBtn.disabled = true; try { await flushAllPendingSaves(); await refreshAll(); showGlobalStatus('success', tUI('Refreshed.')); } catch(e) { showGlobalStatus('error','Refresh failed: '+(e.message||e)); } finally { refreshBtn.disabled = false; } });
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
    flushAllPendingSaves();
    state.currentView = name;
    $$('#sidebarNav .nav-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    $$('.view').forEach(v => v.classList.toggle('hidden', v.id !== 'view-' + name));
    const titles = VIEW_TITLES[state.adminLang] || VIEW_TITLES.en;
    const t = titles[name] || ['Admin', ''];
    $('#viewTitle').textContent = t[0];
    $('#viewSubtitle').textContent = t[1];
    $('.sidebar').classList.remove('open');
    clearGlobalStatus();
    // lazy load
    if (name === 'messages') loadMessages();
    if (name === 'content') loadSiteContent(state.currentContentKey);
    if (name === 'media') loadMedia();
    if (name === 'finance') loadFinance();
    document.title = `(${state.messages.filter(m=>!m.is_read).length}) ${t[0]} — Red1 Admin`;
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
      document.title = unread ? `(${unread}) Red1 Studio — Admin` : 'Red1 Studio — Admin';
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
    const opts = [['inquiry','Inquiry'],['quoted','Quoted'],['deposit_paid','Deposit paid'],['in_progress','In progress'],['delivered','Delivered'],['completed','Completed'],['on_hold','On hold'],['cancelled','Cancelled']];
    return opts.map(([v, l]) => `<option value="${v}" ${selected === v ? 'selected' : ''}>${esc(tUI(l))}</option>`).join('');
  }
  function projectStatusLabel(st) {
    return tUI(({'inquiry':'Inquiry','quoted':'Quoted','deposit_paid':'Deposit paid','in_progress':'In progress','delivered':'Delivered','completed':'Completed','on_hold':'On hold','cancelled':'Cancelled'})[st] || st || 'Inquiry');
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
      if (loadErrs.length) items.push(['⚠', 'Data load warning: ' + loadErrs.join(', '), 'finance']);
      if (overdueProjects.length) items.push(['⏰', overdueProjects.length + ' project deadline(s) overdue', 'projects']);
      if (overdueInvoices.length) items.push(['💸', overdueInvoices.length + ' invoice(s) overdue', 'finance']);
      if (dueSoon.length) items.push(['📅', dueSoon.length + ' invoice(s) due within 7 days', 'finance']);
      if (needsReply.length) items.push(['💬', needsReply.length + ' client portal message(s) need a reply', 'finance']);
      if (awaitingDelivery.length) items.push(['📦', awaitingDelivery.length + ' delivered project(s) awaiting client confirmation', 'finance']);
      if (unpublished.length) items.push(['🌐', unpublished.length + ' completed project(s) not published', 'projects']);
      att.innerHTML = items.length ? items.map(([icon,label,view]) => `<div class="attention-item"><span>${icon} ${esc(label)}</span><button type="button" class="btn btn-outline btn-sm" data-attention-view="${view}">${esc(tUI('Open'))}</button></div>`).join('') : `<p class="muted">✅ ${esc(tUI('Nothing urgent today.'))}</p>`;
      att.querySelectorAll('[data-attention-view]').forEach(b => b.addEventListener('click', () => { switchView(b.dataset.attentionView); if (b.dataset.attentionView === 'finance') switchFinTab('tracking'); }));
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
          catch (e) { console.error(e); showGlobalStatus('error', 'Failed: ' + (e.message || e)); sel.value = p.status; throw e; }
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
            catch (e) { console.error(e); showGlobalStatus('error', 'Failed: ' + (e.message || e)); rg.value = p.progress_percent || 0; throw e; }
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
            <div class="daily-controls"><button class="btn-icon" data-daily-pay="${esc(inv.id)}">${esc(tUI('Record payment'))}</button><button class="btn-icon" data-daily-print="${esc(inv.id)}">${esc(tUI('Print'))}</button></div>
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
      showGlobalStatus('error', 'Settings could not be loaded — editing is paused to avoid overwriting stored settings. ' + (e.message || e));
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
      catch (e) { showGlobalStatus('error', 'Copy failed: ' + (e.message || e)); }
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
    const resetBtn=document.getElementById('resetDefaultsBtn'); if(resetBtn) resetBtn.addEventListener('click', async()=>{ if(await confirmDialog('Reset admin preview to local default data? This only refreshes the view; it does not delete Supabase data.','Reset view')){ await refreshAll(); showGlobalStatus('success','Refreshed from defaults/server.'); } });

    // ---- Messages mark all ----
    const markAll=document.getElementById('markAllReadBtn'); if(markAll) markAll.addEventListener('click', async()=>{
      const unread=state.messages.filter(m=>!m.is_read); if(!unread.length){ showGlobalStatus('','No unread messages.'); return; }
      try{ await DB.bulkUpdate('messages', unread.map(m=>m.id), {is_read:true}); showGlobalStatus('success','All messages marked as read.'); await loadMessages(); }catch(e){ showGlobalStatus('error','Failed: '+(e.message||e)); }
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
    const langSel=document.getElementById('adminLangSel');
    if(langSel){ langSel.value=state.adminLang; langSel.addEventListener('change',()=>{ applyAdminLang(langSel.value); showGlobalStatus('success', state.adminLang==='ar' ? 'تم التبديل إلى العربية' : state.adminLang==='fr' ? 'Langue changée en français' : 'Language switched to English'); }); }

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
    if (!canWrite()) { showGlobalStatus('error', 'Configure Supabase first to upload images.'); return; }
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
      showGlobalStatus('error', 'Upload failed: ' + (err.message || err));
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
    if (DB.enabled && !state.settingsLoaded) throw new Error('Settings were not loaded from the database; reload before editing.');
    if (!canWrite()) throw new Error('Supabase is not configured. Set js/config.js first.');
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
    if (!canWrite()) { showGlobalStatus('error', 'Supabase is not configured. Set js/config.js first.'); return; }
    const btn = $('#saveSettingsBtn');
    if (btn) { btn.disabled = true; btn.textContent = tUI('Saving...'); }
    try {
      await enqueueAutoSave(() => performSaveSettings({ silent: true }));
      showGlobalStatus('success', tUI('Saved'));
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', 'Save failed: ' + (err.message || err));
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = state.adminLang === 'ar' ? 'حفظ الإعدادات' : state.adminLang === 'fr' ? 'Enregistrer les paramètres' : 'Save settings'; }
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
      b.dataset.enText = `${isDone ? 'Finished' : 'Ongoing'} (${n})`;
      b.textContent = `${tUI(isDone ? 'Finished' : 'Ongoing')} (${n})`;
    });
    const doneTab = state.projectsTab === 'done';
    const list = filteredProjects();
    const countEl = document.getElementById('projectsCount');
    if (countEl) {
      countEl.dataset.enText = `Projects: ${list.length} / ${state.projects.length}`;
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
      const title = pick(p.title, state.adminLang) || pick(p.title, 'ar') || pick(p.title, 'en') || p.slug || 'Untitled';
      const altTitle = state.adminLang === 'en' ? pick(p.title, 'fr') : pick(p.title, 'en');
      const sub = altTitle && altTitle !== title ? altTitle : (p.slug || '');
      const checked = state.selected.projects.has(String(p.id));
      const published = p.published !== false;
      const chips = `
              <span class="pill cat-pill"><span class="cat-icon">${categoryIcon(p.category)}</span>${esc(p.category || 'web')}</span>
              <span class="pill">${esc(p.cover_display_mode || (p.type === 'mobile' ? 'phone' : 'laptop'))}</span>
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
          <input type="checkbox" class="row-check" data-sel-project="${esc(p.id)}" aria-label="${esc(title)}" ${checked ? 'checked' : ''}>
          <div class="pc-thumb">${img ? `<img src="${esc(img)}" alt="">` : esc((title[0] || 'P').toUpperCase())}</div>
          <div class="pc-heading">
            <strong dir="auto">${p.logo ? `<img class="pc-title-logo" src="${esc(p.logo)}" alt="">` : ''}${esc(title)}</strong>
            <small dir="auto">${esc(sub)}</small>
            <div class="pc-chips">${chips}
            </div>
          </div>
          <div class="pc-order">
            <button type="button" class="btn-icon move" data-move-project="${esc(p.id)}" data-dir="-1" ${idx <= 0 ? 'disabled' : ''} title="${esc(tUI('Move up'))}">↑</button>
            <button type="button" class="btn-icon move" data-move-project="${esc(p.id)}" data-dir="1" ${idx >= state.projects.length - 1 ? 'disabled' : ''} title="${esc(tUI('Move down'))}">↓</button>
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
        showGlobalStatus('error', 'Failed to open invoice: ' + (e.message || e));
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
          showGlobalStatus('error', 'Failed: ' + (e.message || e));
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
          showGlobalStatus('error', 'Failed: ' + (e.message || e));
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
          showGlobalStatus('error', 'Failed: ' + (e.message || e));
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
          showGlobalStatus('error', 'Failed: ' + (e.message || e));
          throw e;
        }
      });
    }));
  }

  function openProjectModal(project) {
    const p = project ? normalizeProject(project) : normalizeProject({ title: {en:'',fr:'',ar:''}, short_description:{en:'',fr:'',ar:''}, full_description:{en:'',fr:'',ar:''}, problem:{en:'',fr:'',ar:''}, solution:{en:'',fr:'',ar:''}, role:{en:'',fr:'',ar:''}, result:{en:'',fr:'',ar:''}, features:[], tech_stack:[], gallery:[], category:'web', featured:false, published:true, sort_order:0 });
    const isEdit = !!project;
    const portalActive = isEdit ? state.portalTokens.find(tk => String(tk.project_id)===String(project.id) && !tk.revoked_at && (!tk.expires_at || new Date(tk.expires_at) > new Date())) : null;
    const myPortalLink = (isEdit && state.lastGeneratedLink && String(state.lastGeneratedLink.projectId)===String(project.id)) ? state.lastGeneratedLink.url : '';
    const statusOpts = [['inquiry','Inquiry'],['quoted','Quoted'],['deposit_paid','Deposit paid'],['in_progress','In progress'],['delivered','Delivered'],['completed','Completed'],['on_hold','On hold'],['cancelled','Cancelled']];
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
    const showPublishFields = isCompleted || isEdit;
    const displayMode = ['phone','laptop','both'].includes(p.cover_display_mode)
      ? p.cover_display_mode : (p.type === 'mobile' || p.type === 'app' ? 'phone' : 'laptop');
    const mockupStyle = ['auto','phone-coverflow','single-phone','laptop-browser','dual-laptop'].includes(p.mockup_style) ? p.mockup_style : 'auto';
    const showcaseScreens = Array.isArray(p.showcase_screens) ? p.showcase_screens : [];
    const portalBox = isEdit && (portalActive || myPortalLink) ? `
        <div class="field full">
          <label>${esc(tUI('Client link'))}</label>
          <div class="portal-link-row"><input class="input" id="p_portal_url" readonly value="${esc(myPortalLink || '')}"><button type="button" class="btn btn-outline btn-sm" id="p_portal_copy">${esc(tUI('Copy link'))}</button><button type="button" class="btn btn-primary btn-sm" id="p_portal_manage">${esc(tUI('Client link'))}</button></div>
        </div>` : '';
    const mediaLockNote = `<p class="muted track-lock-note">🔒 ${esc(isEdit ? 'تُفتح صور الأغلفة والمعرض وصور الصفحة فقط بعد إنهاء المشروع. أثناء الإنجاز يمكنك رفع صور الواجهات والملفات من قسم «تتبع العميل» أدناه.' : 'بعد إنهاء المشروع تُفتح صور الأغلفة (عدة صور دوّارة) والمعرض وصور الصفحة. الآن ارفع شعار المشروع فقط.')}</p>`;
    
    // Essential fields for initial creation (client tracking)
    const essentialFields = `
      <div class="form-section" id="essentialSection">
        <h4 style="margin:0 0 12px; color:var(--accent);">${esc(tUI('Essential Info (Client Tracking)'))}</h4>
        <div class="form-grid">
          <div class="field"><label>Slug (URL id)</label><input class="input" id="p_slug" value="${esc(p.slug)}" placeholder="my-project"></div>
          <div class="field"><label>Category <span class="cat-icon-inline" id="p_category_icon">${categoryIcon(p.category)}</span></label>
            <select class="input" id="p_category">
              ${CATEGORY_OPTIONS.map(c => `<option value="${c.id}" ${p.category===c.id?'selected':''}>${esc(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>نوع العرض (الموكاب)</label>
            <select class="input" id="p_type">
              <option value="phone" ${displayMode==='phone'?'selected':''}>هاتف (إطار جوال)</option>
              <option value="laptop" ${displayMode==='laptop'?'selected':''}>لابتوب (إطار حاسوب)</option>
              <option value="both" ${displayMode==='both'?'selected':''}>الاثنان (هاتف + لابتوب)</option>
            </select>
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
<div class="field"><label>Project Type</label>
            <select class="input" id="p_project_type">
              ${['prototype','mvp','full'].map(t => `<option value="${t}" ${(p.project_type || 'full')===t?'selected':''}>${t === 'prototype' ? 'Prototype' : t === 'mvp' ? 'MVP' : 'Full Project'}</option>`).join('')}
            </select>
          </div>
          <div class="field full"><label>${esc(tUI('Title (Arabic)'))}</label><input class="input" id="p_title_ar" dir="rtl" value="${esc(pick(p.title,'ar') || (typeof p.title === 'string' ? p.title : ''))}" required></div>
          
          <div class="field full"><label>شعار المشروع (يظهر للعميل من البداية)</label><div id="p_logo_mount"></div></div>
          ${portalBox}
          <div class="field full"><label>Cover Images (multiple, will rotate)</label>
            ${isCompleted ? '<div id="p_covers_mount"></div>' : mediaLockNote}
          </div>
          
          <div class="field full"><h3 style="margin:6px 0 0;">${esc(tUI('Client & Finance'))}</h3></div>
          <div class="field"><label>Client name</label><input class="input" id="p_client_name" value="${esc(p.client_name||'')}" placeholder="Client / person name"></div>
          <div class="field"><label>Company</label><input class="input" id="p_company" value="${esc(p.company||'')}" placeholder="Company (optional)"></div>
          <div class="field"><label>Client email</label><input class="input" id="p_client_email" type="email" value="${esc(p.client_email||'')}" placeholder="client@email.com"></div>
          <div class="field"><label>Client phone</label><input class="input" id="p_client_phone" value="${esc(p.client_phone||'')}" placeholder="+213 ... (WhatsApp)"></div>
          <div class="field"><label>Currency</label><select class="input" id="p_currency">${currOpts.map(c=>`<option value="${c}" ${(p.currency||'DZD')===c?'selected':''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label>Status</label><select class="input" id="p_status_sel">${statusOpts.map(([v,l])=>`<option value="${v}" ${(p.status||'inquiry')===v?'selected':''}>${l}</option>`).join('')}</select></div>
          <div class="field full"><label>Progress — <span id="p_progress_val">${esc(p.progress_percent||0)}%</span></label><div class="range-row"><input type="range" id="p_progress_range" min="0" max="100" step="5" value="${esc(p.progress_percent||0)}"><input class="input" id="p_progress" type="number" min="0" max="100" value="${esc(p.progress_percent||0)}" style="width:90px;"></div></div>
          <div class="field"><label>Start date</label><input class="input" id="p_start_date" type="date" value="${esc((p.start_date||'').slice(0,10))}"></div>
          <div class="field"><label>Deadline (التسليم المتوقع)</label><input class="input" id="p_deadline" type="date" value="${esc((p.deadline||'').slice(0,10))}"></div>
          <div class="field"><label>Order</label><input class="input" id="p_sort" type="number" value="${esc(p.sort_order||0)}"></div>
          <div class="field" style="display:flex;align-items:flex-end;"><label style="display:flex;align-items:center;gap:8px;margin:0 0 10px;"><input type="checkbox" id="p_featured" ${p.featured?'checked':''}> ${esc(tUI('Featured'))}</label></div>
          <div class="field full"><label>Internal notes (admin only)</label><textarea class="textarea" id="p_internal_notes" rows="2" placeholder="Private notes — never shown to the client">${esc(p.internal_notes||'')}</textarea></div>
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
          <div class="field full"><label>${esc(tUI('Short description (Arabic)'))}</label><textarea class="textarea" id="p_short_ar" rows="2" dir="rtl">${esc(pick(p.short_description,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('Full description (Arabic)'))}</label><textarea class="textarea" id="p_full_ar" rows="4" dir="rtl">${esc(pick(p.full_description,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('Problem (Arabic)'))}</label><textarea class="textarea" id="p_problem_ar" rows="2" dir="rtl">${esc(pick(p.problem,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('Solution (Arabic)'))}</label><textarea class="textarea" id="p_solution_ar" rows="2" dir="rtl">${esc(pick(p.solution,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('My role (Arabic)'))}</label><input class="input" id="p_role_ar" dir="rtl" value="${esc(pick(p.role,'ar'))}"></div>
          <div class="field full"><label>${esc(tUI('Result / outcome (Arabic)'))}</label><textarea class="textarea" id="p_result_ar" rows="2" dir="rtl">${esc(pick(p.result,'ar'))}</textarea></div>
          <div class="field full"><label>${esc(tUI('Features — one per line (Arabic)'))}</label><textarea class="textarea" id="p_features" rows="4" dir="rtl">${esc(featArText)}</textarea><p class="muted" style="font-size:12px;margin:4px 0 0;">اكتب <code>## اسم المجموعة</code> للتجميع، و<code>الاسم: وصف مختصر</code> لإظهار وصف الميزة.</p></div>
          
          <div class="field full">
            <label>Technologies</label>
            <div id="p_tech_stack_container" style="display:flex; flex-wrap:wrap; gap:8px; margin-top:8px;"></div>
            <input type="hidden" id="p_stack" value="${esc((p.tech_stack||[]).join(','))}">
            <p class="muted" style="font-size:12px; margin-top:4px;">${esc(tUI('Select technologies used in this project'))}</p>
          </div>
          
          <div class="field"><label>Preview URL (client sees this)</label><input class="input" id="p_preview_url" value="${esc(p.preview_url||'')}" placeholder="https://preview..."></div>
          <div class="field"><label>Live URL</label><input class="input" id="p_live" value="${esc(p.live_url)}" placeholder="https://..."></div>
          <div class="field"><label>GitHub URL</label><input class="input" id="p_github" value="${esc(p.github_url)}" placeholder="https://github.com/..."></div>
          <div class="field"><label>Download URL</label><input class="input" id="p_download" value="${esc(p.download_url)}" placeholder="https://... (app/file download)"></div>
          <div class="field"><label>Video URL</label><input class="input" id="p_video" value="${esc(p.video_url)}" placeholder="YouTube / Vimeo / .mp4 URL"></div>
          <div class="field"><label>Figma URL</label><input class="input" id="p_figma" value="${esc(p.figma_url)}" placeholder="https://figma.com/..."></div>
          <div class="field"><label>Behance URL</label><input class="input" id="p_behance" value="${esc(p.behance_url)}" placeholder="https://behance.net/..."></div>

          <div class="field full"><h3 style="margin:8px 0 0;">تفاصيل Case Study (اختياري)</h3><p class="muted" style="font-size:12px;margin:4px 0 0;">تظهر فقط عند تعبئتها في صفحة المشروع، ولا يُخترع أي محتوى.</p></div>
          <div class="field"><label>السنة</label><input class="input" id="p_case_year" type="number" min="2000" max="2100" value="${esc(p.case_year || '')}" placeholder="مثال: 2026"></div>
          <div class="field"><label>المنصة (اختياري)</label><select class="input" id="p_case_platform">
            <option value="">— غير محدد —</option>
            <option value="web" ${p.case_platform==='web'?'selected':''}>Web</option>
            <option value="mobile" ${p.case_platform==='mobile'?'selected':''}>Mobile</option>
            <option value="desktop" ${p.case_platform==='desktop'?'selected':''}>Desktop</option>
            <option value="saas" ${p.case_platform==='saas'?'selected':''}>SaaS</option>
          </select></div>
          <div class="field"><label>الحالة الظاهرة للزائر (اختياري)</label><select class="input" id="p_case_status">
            <option value="">— غير محدد —</option>
            <option value="live" ${p.case_status==='live'?'selected':''}>Live</option>
            <option value="in_development" ${p.case_status==='in_development'?'selected':''}>In Development</option>
            <option value="prototype" ${p.case_status==='prototype'?'selected':''}>Prototype</option>
          </select></div>
          <div class="field full"><label>المشاكل الفرعية في التحدي (سطر لكل مشكلة، اختياري)</label><textarea class="textarea" id="p_challenge_points_ar" rows="3" dir="rtl">${esc(cpArText)}</textarea></div>
          <div class="field full"><label>التطورات المستقبلية (اختياري)</label><textarea class="textarea" id="p_future_plans_ar" rows="2" dir="rtl">${esc(pick(p.future_plans,'ar'))}</textarea></div>
          <div class="field full"><label>صور الحل (رفع من الجهاز، اختياري)</label>
            ${isCompleted ? '<div id="p_solution_images_mount"></div>' : mediaLockNote}
          </div>

          <div class="field full"><label>Gallery images (device upload)</label>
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
            <div class="field"><label>${esc(tUI('English translation'))} — Title</label><input class="input" id="p_tr_title_en" dir="ltr"></div>
            <div class="field"><label>${esc(tUI('French translation'))} — Title</label><input class="input" id="p_tr_title_fr" dir="ltr"></div>
            <div class="field full"><label>EN — Short description</label><textarea class="textarea" id="p_tr_short_en" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>FR — Short description</label><textarea class="textarea" id="p_tr_short_fr" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>EN — Full description</label><textarea class="textarea" id="p_tr_full_en" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>FR — Full description</label><textarea class="textarea" id="p_tr_full_fr" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>EN — Problem</label><textarea class="textarea" id="p_tr_problem_en" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>FR — Problem</label><textarea class="textarea" id="p_tr_problem_fr" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>EN — Solution</label><textarea class="textarea" id="p_tr_solution_en" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>FR — Solution</label><textarea class="textarea" id="p_tr_solution_fr" rows="2" dir="ltr"></textarea></div>
            <div class="field"><label>EN — Role</label><input class="input" id="p_tr_role_en" dir="ltr"></div>
            <div class="field"><label>FR — Role</label><input class="input" id="p_tr_role_fr" dir="ltr"></div>
            <div class="field"><label>EN — Result</label><input class="input" id="p_tr_result_en" dir="ltr"></div>
            <div class="field"><label>FR — Result</label><input class="input" id="p_tr_result_fr" dir="ltr"></div>
            <div class="field full"><label>EN — Features (one per line)</label><textarea class="textarea" id="p_tr_features_en" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>FR — Features (one per line)</label><textarea class="textarea" id="p_tr_features_fr" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>EN — Challenge points (one per line)</label><textarea class="textarea" id="p_tr_challenge_points_en" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>FR — Challenge points (one per line)</label><textarea class="textarea" id="p_tr_challenge_points_fr" rows="3" dir="ltr"></textarea></div>
            <div class="field full"><label>EN — Future developments</label><textarea class="textarea" id="p_tr_future_plans_en" rows="2" dir="ltr"></textarea></div>
            <div class="field full"><label>FR — Future developments</label><textarea class="textarea" id="p_tr_future_plans_fr" rows="2" dir="ltr"></textarea></div>
          </div>
        </div>
      </details>
    `;

    const curTimeline = normalizeTimeline(p.timeline);
    const trackingSection = `
      <details class="publish-section" id="trackingSection">
        <summary style="cursor:pointer; font-weight:700; color:var(--accent); margin:20px 0 12px; display:flex; align-items:center; gap:8px;">
          <span>◷</span> تتبع العميل (المراحل، الملفات، التحديثات، التسليم)
        </summary>
        <div class="form-grid" style="margin-top:12px; padding:16px; background:var(--surface-2); border-radius:12px; border:1px dashed var(--border-strong);">
          <div class="field full"><label>الجدول الزمني للمشروع (7 مراحل)</label>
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
          <div class="field full"><label>المهام والتقدم</label>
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
          ${isEdit ? `
          <div class="field full"><label>الملفات والمستندات (رفع من الجهاز فقط)</label><div id="p_tracking_files_mount"></div></div>
          <div class="field full"><label>سجل النشاط والتحديثات</label><div id="p_tracking_updates_mount"></div></div>` : '<p class="muted full">بعد إنشاء المشروع يمكنك إضافة الملفات والتحديثات وصور الواجهات من هنا.</p>'}
        </div>
      </details>
    `;

    openModal(isEdit ? 'Edit project' : 'Add project', `
      <form id="projectForm" class="stack">
        ${lcBox}
        <p class="muted ar-hint">${esc(tUI('Write once in Arabic — the site translates to EN/FR automatically.'))}</p>
        ${essentialFields}
        ${publishFields}
        ${trackingSection}
        ${translationPanel}
        <div id="p_status" class="form-status"></div>
      </form>
    `, `
      <button class="btn btn-outline" id="p_cancel">Cancel</button>
      <button class="btn btn-primary" id="p_save">${isEdit ? 'Save changes' : 'Create project'}</button>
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
    const logoUp = mountImageUploader({ mount: 'p_logo_mount', inputId: 'p_logo_file', initial: p.logo, folder: 'projects', emptyLabel: tUI('No image yet'), buttonLabel: tUI('Choose image'), onChange: () => { if (modalAutoSaver) modalAutoSaver.onChange(); } });
    const coversUp = mountGalleryUploader({ mount: 'p_covers_mount', inputId: 'p_covers_files', initial: p.cover_images, max: 20, folder: 'projects', onChange: () => { if (modalAutoSaver) modalAutoSaver.onChange(); } });
    const solutionImagesUp = mountGalleryUploader({ mount: 'p_solution_images_mount', inputId: 'p_solution_images_files', initial: p.solution_images, max: 20, folder: 'projects', onChange: () => { if (modalAutoSaver) modalAutoSaver.onChange(); } });
    const galleryUp = mountGalleryUploader({ mount: 'p_gallery_mount', inputId: 'p_gallery_files', initial: p.gallery, max: 30, folder: 'projects', onChange: () => { if (modalAutoSaver) modalAutoSaver.onChange(); } });

    // Portfolio v2 Project Builder (mockup settings + preview, case study builder,
    // gallery manager, extended links). Device-only uploads via admin uploader.
    const builder = window.Red1Builder && Red1Builder.mount ? Red1Builder.mount({
      mount: 'p_builder_mount',
      project: p,
      uploadImage: (file, folder) => uploadDeviceImage(file, folder || 'projects'),
      confirmDelete: (msg) => confirmDialog(msg, 'Confirm delete'),
      onChange: () => { if (modalAutoSaver) modalAutoSaver.onChange(); },
      onError: (err) => showGlobalStatus('error', 'Upload failed: ' + (err.message || err))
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
      { id: 'rest', label: 'REST API' }, { id: 'websocket', label: 'WebSockets' }, { id: 'custom', label: 'Other (custom)' },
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
    const normMs = (m) => typeof m === 'string' ? { title: { ar: m, en: '', fr: '' }, done: false, due: '' } : { title: (m.title && typeof m.title === 'object' ? m.title : { ar: m.title || '', en: '', fr: '' }), done: !!m.done, due: (m.due || m.date || '').slice(0,10) };
    const msRowHTML = (m) => `<div class="milestone-row" data-en="${esc(m.title.en||'')}" data-fr="${esc(m.title.fr||'')}"><input class="input ms-title" dir="rtl" value="${esc(m.title.ar||'')}" placeholder="مثال: اعتماد التصميم"><input class="input ms-due" type="date" value="${esc(m.due||'')}"><label style="display:flex;gap:6px;align-items:center;"><input type="checkbox" class="ms-done" ${m.done?'checked':''}> ${esc(tUI('Done'))}</label><button type="button" class="btn-icon danger ms-remove">×</button></div>`;
    
    // Auto-calculate progress from milestones
    const updateProgressFromMilestones = () => {
      const rows = $$('#p_milestones_rows .milestone-row');
      if (rows.length === 0) return;
      const done = rows.filter(r => r.querySelector('.ms-done')?.checked).length;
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
      // Add change listeners for done checkboxes
      $$('#p_milestones_rows .ms-done').forEach(cb => {
        cb.addEventListener('change', updateProgressFromMilestones);
      });
    };
    
    const bindMsRemove = () => { if (!msWrap) return; msWrap.querySelectorAll('.ms-remove').forEach(b => b.addEventListener('click', () => { b.closest('.milestone-row').remove(); updateProgressFromMilestones(); })); };
    
    // Template selector
    const templateSel = document.getElementById('p_milestone_template');
    if (templateSel) {
      templateSel.addEventListener('change', () => {
        const template = MILESTONE_TEMPLATES[templateSel.value];
        if (template) {
          renderMsRows(template);
          templateSel.value = 'custom'; // Reset to custom after applying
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
    const portalCopy = $('#p_portal_copy');
    if (portalCopy) portalCopy.addEventListener('click', async () => { const inp = $('#p_portal_url'); try { await navigator.clipboard.writeText(inp ? inp.value : myPortalLink); portalCopy.textContent = 'Copied!'; setTimeout(()=>portalCopy.textContent='Copy link',1400); } catch(e){ showGlobalStatus('error','Copy failed'); } });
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
      const displayMode = ['phone','laptop','both'].includes(getVal('p_type')) ? getVal('p_type') : 'laptop';
      const mockupStyleVal = ['auto','phone-coverflow','single-phone','laptop-browser','dual-laptop'].includes(getVal('p_mockup_style')) ? getVal('p_mockup_style') : (p.mockup_style || 'auto');
      const noBlob = (a) => (Array.isArray(a) ? a.filter(u => typeof u === 'string' && !u.startsWith('blob:')) : []);
      const covers = noBlob(isCompleted ? coversUp.get() : (Array.isArray(p.cover_images) ? p.cover_images : []));
      const solImgs = noBlob(isCompleted ? solutionImagesUp.get() : (Array.isArray(p.solution_images) ? p.solution_images : []));
      const gal = noBlob(isCompleted ? galleryUp.get() : (Array.isArray(p.gallery) ? p.gallery : []));
      const builderData = builder ? builder.collect() : {};
      return {
        slug,
        category: getVal('p_category'),
        type: displayMode === 'phone' ? 'mobile' : 'web',
        cover_display_mode: displayMode,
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
        image_url: covers.length ? covers[0] : (p.image_url || ''),
        solution_images: solImgs,
        gallery: gal,
        ...builderData,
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
        milestones: $$('#p_milestones_rows .milestone-row').map(row => ({
          title: {
            ar: row.querySelector('.ms-title') ? row.querySelector('.ms-title').value.trim() : '',
            en: row.dataset.en || '',
            fr: row.dataset.fr || '',
          },
          done: row.querySelector('.ms-done') ? row.querySelector('.ms-done').checked : false,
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
      onCreated: () => { const b = document.getElementById('p_save'); if (b) b.textContent = tUI('Save now'); queueProjectTranslation(900); },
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
    if (!(await confirmDialog(`Delete project "${pick(p?.title,'en') || p?.slug || id}"? This cannot be undone.`, 'Delete project'))) return;
    try { await DB.remove('projects', id); showGlobalStatus('success','Project deleted.'); await loadProjects(); renderDashboard(); }
    catch (err) { console.error(err); showGlobalStatus('error','Delete failed: ' + (err.message||err)); }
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
    if (!canWrite()) throw new Error('Supabase is not configured. Set js/config.js first.');
    const prepared = (DB.compressImage && !/^(image\/gif|image\/svg\+xml)$/.test(file.type)) ? await DB.compressImage(file) : file;
    return await DB.uploadImage(prepared, folder || 'uploads');
  }
  const DOC_TYPES = /^image\/|^application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document|zip|octet-stream)$|^text\/plain$/i;
  async function uploadDeviceFile(file, folder) {
    if (!DOC_TYPES.test(file.type || '') && !/\.(pdf|doc|docx|txt|zip|png|jpe?g|webp|gif)$/i.test(file.name || '')) {
      throw new Error('الملفات المسموحة: صور أو PDF أو مستندات Word/Text/ZIP فقط.');
    }
    if (file.size > 12 * 1024 * 1024) throw new Error('حجم الملف كبير جداً (الحد الأقصى 12MB).');
    if (!canWrite()) throw new Error('Supabase is not configured. Set js/config.js first.');
    const prepared = (IMG_TYPES.test(file.type || '') && DB.compressImage && !/^(image\/gif|image\/svg\+xml)$/.test(file.type))
      ? await DB.compressImage(file) : file;
    return await DB.uploadImage(prepared, folder || 'projects');
  }
  function mountTrackingManager(projectId) {
    const filesRoot = document.getElementById('p_tracking_files_mount');
    const updRoot = document.getElementById('p_tracking_updates_mount');
    if (!projectId || (!filesRoot && !updRoot)) return;
    const pid = String(projectId);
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
            <span class="track-item-main"><strong>${esc(f.label || 'ملف')}</strong> · ${esc(FILE_CATEGORIES[f.category] || f.category)} · فتح عند ${esc(f.unlock_at_progress || 0)}%${f.delivery_only ? ' · عند التسليم فقط' : ''}</span>
            <span class="track-item-actions">${f.file_url ? `<a class="btn btn-outline btn-sm" href="${esc(f.file_url)}" target="_blank" rel="noopener">فتح</a>` : ''}<button type="button" class="btn-icon danger" data-del-file="${esc(f.id)}" aria-label="حذف">×</button></span>
          </div>`).join('') : '<p class="muted">لا توجد ملفات بعد.</p>'}</div>
        <div class="track-manager-form form-grid">
          <div class="field"><label>اسم الملف</label><input class="input" id="tf_label" placeholder="وثيقة المتطلبات"></div>
          <div class="field"><label>التصنيف</label><select class="input" id="tf_cat">${Object.entries(FILE_CATEGORIES).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select></div>
          <div class="field"><label>يُفتح عند نسبة</label><input class="input" id="tf_unlock" type="number" min="0" max="100" value="0"></div>
          <div class="field" style="display:flex;align-items:flex-end;"><label style="display:flex;gap:6px;align-items:center;margin:0 0 10px;"><input type="checkbox" id="tf_delivery"> عند التسليم فقط</label></div>
          <div class="field full"><label>اختر ملفاً من جهازك (صور / PDF / مستندات)</label><input class="input" type="file" id="tf_file"></div>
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
          await DB.upsert('project_files', {
            project_id: pid,
            label: filesRoot.querySelector('#tf_label').value.trim() || file.name,
            category: filesRoot.querySelector('#tf_cat').value,
            file_url: url,
            unlock_at_progress: Number(filesRoot.querySelector('#tf_unlock').value || 0),
            delivery_only: !!filesRoot.querySelector('#tf_delivery').checked
          });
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
            <span class="track-item-main"><strong>${esc(u.title || 'تحديث')}</strong> · ${esc((u.update_date || '').slice(0,10))} · فتح عند ${esc(u.unlock_at_progress || 0)}%${u.body ? ` — ${esc(String(u.body).slice(0,120))}` : ''}${u.image_url ? ` <img class="track-thumb" src="${esc(u.image_url)}" alt="">` : ''}</span>
            <span class="track-item-actions"><button type="button" class="btn-icon danger" data-del-upd="${esc(u.id)}" aria-label="حذف">×</button></span>
          </div>`).join('') : '<p class="muted">لا توجد تحديثات بعد.</p>'}</div>
        <div class="track-manager-form form-grid">
          <div class="field"><label>عنوان التحديث</label><input class="input" id="tu_title" placeholder="مثال: إنجاز تصميم الواجهات"></div>
          <div class="field"><label>التاريخ</label><input class="input" id="tu_date" type="date" value="${esc(new Date().toISOString().slice(0,10))}"></div>
          <div class="field"><label>يُفتح عند نسبة</label><input class="input" id="tu_unlock" type="number" min="0" max="100" value="0"></div>
          <div class="field full"><label>الملاحظات</label><textarea class="textarea" id="tu_body" rows="2"></textarea></div>
          <div class="field full"><label>صورة اختيارية من الجهاز</label><input class="input" type="file" id="tu_image" accept="image/*"></div>
          <div class="field full"><button type="button" class="btn btn-primary btn-sm" id="tu_add">نشر التحديث</button></div>
        </div>`;
      updRoot.querySelectorAll('[data-del-upd]').forEach(b => b.addEventListener('click', async () => {
        if (blockIfPreview('projects')) return;
        if (!(await confirmDialog('حذف هذا التحديث من سجل النشاط؟', 'تأكيد الحذف'))) return;
        try { await DB.remove('project_updates', b.dataset.delUpd); await refresh(); showGlobalStatus('success', 'تم حذف التحديث.'); }
        catch (err) { showGlobalStatus('error', err.message || err); }
      }));
      const add = updRoot.querySelector('#tu_add');
      if (add) add.addEventListener('click', async () => {
        if (blockIfPreview('projects')) return;
        add.disabled = true;
        try {
          const fileEl = updRoot.querySelector('#tu_image');
          const file = fileEl && fileEl.files && fileEl.files[0];
          const imageUrl = file ? await uploadDeviceImage(file, 'projects') : '';
          await DB.upsert('project_updates', {
            project_id: pid,
            title: updRoot.querySelector('#tu_title').value.trim() || 'تحديث المشروع',
            body: updRoot.querySelector('#tu_body').value.trim(),
            update_date: updRoot.querySelector('#tu_date').value || new Date().toISOString().slice(0,10),
            image_url: imageUrl,
            unlock_at_progress: Number(updRoot.querySelector('#tu_unlock').value || 0)
          });
          await refresh();
          showGlobalStatus('success', 'تم نشر التحديث.');
        } catch (err) { showGlobalStatus('error', err.message || err); }
        finally { add.disabled = false; }
      });
    };
    renderFiles();
    renderUpdates();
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
          showGlobalStatus('error', 'Upload failed: ' + (err.message || err));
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
          showGlobalStatus('error', `Maximum ${limit} images.`);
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
          showGlobalStatus('error', 'Upload failed: ' + (err.message || err));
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
      showGlobalStatus('error', 'Failed: ' + (e.message || e));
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
      showGlobalStatus('error', 'Failed: ' + (e.message || e));
    }
  }
  async function projectBulkAction(action) {
    if (blockIfPreview('projects')) return;
    const ids = Array.from(state.selected.projects);
    if (!ids.length) return;
    try {
      if (action === 'delete') {
        if (!(await confirmDialog(`Delete ${ids.length} selected item(s)? This cannot be undone.`, 'Delete'))) return;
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
      showGlobalStatus('success', action === 'delete' ? 'Deleted selected.' : tUI('Selected projects updated.'));
      await loadProjects();
      renderDashboard();
    } catch (e) {
      console.error(e);
      showGlobalStatus('error', 'Bulk action failed: ' + (e.message || e));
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
    el.textContent = msg || '';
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
            done: row.querySelector('.ms-done') ? row.querySelector('.ms-done').checked : false,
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
    if (!list.length) { tb.innerHTML = `<tr><td colspan="6" class="muted">${state.services.length?'No services match your search/filter.':'No services yet.'}</td></tr>`; updateBulkBar('services','serviceBulkBar'); return; }
    tb.innerHTML = list.map(s => { const idx=state.services.findIndex(x=>String(x.id)===String(s.id)); return `
      <tr>
        <td><input type="checkbox" class="row-check" data-sel-service="${esc(s.id)}" ${state.selected.services.has(String(s.id))?'checked':''}></td>
        <td class="title-cell"><strong>${esc(pick(s.title,'en')||'Untitled')}</strong><small>${esc(pick(s.title,'fr'))}</small><small dir="rtl">${esc(pick(s.title,'ar'))}</small><div class="muted" style="font-size:12px;">${esc(pick(s.description,'en').slice(0,70))}${pick(s.description,'en').length>70?'…':''}</div></td>
        <td><span class="pill">${esc(s.icon||'code')}</span></td>
        <td>${s.published!==false?'<span class="pill ok">Published</span>':'<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(s.sort_order??0)}</td>
        <td class="actions"><button class="btn-icon move" data-move-service="${esc(s.id)}" data-dir="-1" ${idx<=0?'disabled':''}>↑</button><button class="btn-icon move" data-move-service="${esc(s.id)}" data-dir="1" ${idx>=state.services.length-1?'disabled':''}>↓</button><button class="btn-icon" data-edit-service="${esc(s.id)}">Edit</button><button class="btn-icon danger" data-del-service="${esc(s.id)}">Delete</button></td>
      </tr>`; }).join('');
    tb.querySelectorAll('[data-edit-service]').forEach(b=>b.addEventListener('click',()=>{ const s=state.services.find(x=>String(x.id)===String(b.dataset.editService)); if(s) openServiceModal(s); }));
    tb.querySelectorAll('[data-del-service]').forEach(b=>b.addEventListener('click',()=>deleteRow('services',b.dataset.delService,'service',loadServices)));
    tb.querySelectorAll('[data-move-service]').forEach(b=>b.addEventListener('click',()=>moveItem('services',state.services,b.dataset.moveService,Number(b.dataset.dir),loadServices)));
    tb.querySelectorAll('[data-sel-service]').forEach(c=>c.addEventListener('change',()=>{ if(c.checked)state.selected.services.add(String(c.dataset.selService)); else state.selected.services.delete(String(c.dataset.selService)); updateBulkBar('services','serviceBulkBar'); }));
    updateBulkBar('services','serviceBulkBar');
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
    if(catSel){ const cats=[...new Set(state.technologies.map(t=>t.category).filter(Boolean))]; const cur=catSel.value; catSel.innerHTML='<option value="">All categories</option>'+cats.map(c=>`<option ${c===cur?'selected':''}>${esc(c)}</option>`).join(''); }
    const f=state.filters.technologies;
    const list=state.technologies.filter(t=> (f.pub==='published'? t.published!==false : f.pub==='hidden'? t.published===false : true) && (!f.cat||t.category===f.cat) && matchesQuery(t,f.q,['name','category']));
    if (!list.length) { tb.innerHTML = `<tr><td colspan="6" class="muted">${state.technologies.length?'No technologies match your search/filter.':'No technologies yet.'}</td></tr>`; updateBulkBar('technologies','techBulkBar'); return; }
    tb.innerHTML = list.map(t => { const idx=state.technologies.findIndex(x=>String(x.id)===String(t.id)); return `
      <tr>
        <td><input type="checkbox" class="row-check" data-sel-tech="${esc(t.id)}" ${state.selected.technologies.has(String(t.id))?'checked':''}></td>
        <td><strong>${esc(t.name||'')}</strong></td>
        <td><span class="pill">${esc(t.category||'-')}</span></td>
        <td>${t.published!==false?'<span class="pill ok">Published</span>':'<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(t.sort_order??0)}</td>
        <td class="actions"><button class="btn-icon move" data-move-tech="${esc(t.id)}" data-dir="-1" ${idx<=0?'disabled':''}>↑</button><button class="btn-icon move" data-move-tech="${esc(t.id)}" data-dir="1" ${idx>=state.technologies.length-1?'disabled':''}>↓</button><button class="btn-icon" data-edit-tech="${esc(t.id)}">Edit</button><button class="btn-icon danger" data-del-tech="${esc(t.id)}">Delete</button></td>
      </tr>`; }).join('');
    tb.querySelectorAll('[data-edit-tech]').forEach(b=>b.addEventListener('click',()=>{ const t=state.technologies.find(x=>String(x.id)===String(b.dataset.editTech)); if(t) openTechModal(t); }));
    tb.querySelectorAll('[data-del-tech]').forEach(b=>b.addEventListener('click',()=>deleteRow('technologies',b.dataset.delTech,'technology',loadTech)));
    tb.querySelectorAll('[data-move-tech]').forEach(b=>b.addEventListener('click',()=>moveItem('technologies',state.technologies,b.dataset.moveTech,Number(b.dataset.dir),loadTech)));
    tb.querySelectorAll('[data-sel-tech]').forEach(c=>c.addEventListener('change',()=>{ if(c.checked)state.selected.technologies.add(String(c.dataset.selTech)); else state.selected.technologies.delete(String(c.dataset.selTech)); updateBulkBar('technologies','techBulkBar'); }));
    updateBulkBar('technologies','techBulkBar');
  }

  function openTechModal(item) {
    const t = item || { name:'', category:'Frontend', icon:'', published:true, sort_order:0 };
    const isEdit = !!item;
    openModal(isEdit ? 'Edit technology' : 'Add technology', `
      <div class="form-grid">
        <div class="field"><label>Name</label><input class="input" id="t_name" value="${esc(t.name||'')}" placeholder="React"></div>
        <div class="field"><label>Category</label><input class="input" id="t_category" value="${esc(t.category||'')}" placeholder="Frontend / Backend / Mobile / Tools"></div>
        <div class="field"><label>Sort order</label><input class="input" id="t_sort" type="number" value="${esc(t.sort_order ?? 0)}"></div>
        <div class="field" style="display:flex; align-items:flex-end;"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="t_published" ${t.published!==false?'checked':''}> Published</label></div>
      </div>
      <div id="t_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="t_cancel">Cancel</button><button class="btn btn-primary" id="t_save">Save</button>`);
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
    if (!list.length) { tb.innerHTML = `<tr><td colspan="6" class="muted">${state.experiences.length?'No experience matches your search/filter.':'No experience entries yet.'}</td></tr>`; updateBulkBar('experiences','expBulkBar'); return; }
    tb.innerHTML = list.map(x => { const idx=state.experiences.findIndex(i=>String(i.id)===String(x.id)); return `
      <tr>
        <td><input type="checkbox" class="row-check" data-sel-exp="${esc(x.id)}" ${state.selected.experiences.has(String(x.id))?'checked':''}></td>
        <td><span class="pill">${esc(x.year||'-')}</span></td>
        <td class="title-cell"><strong>${esc(pick(x.title,'en')||'Untitled')}</strong><small>${esc(pick(x.title,'fr'))}</small><small dir="rtl">${esc(pick(x.title,'ar'))}</small><div class="muted" style="font-size:12px;">${esc(pick(x.place,'en'))}</div></td>
        <td>${x.published!==false?'<span class="pill ok">Published</span>':'<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(x.sort_order??0)}</td>
        <td class="actions"><button class="btn-icon move" data-move-exp="${esc(x.id)}" data-dir="-1" ${idx<=0?'disabled':''}>↑</button><button class="btn-icon move" data-move-exp="${esc(x.id)}" data-dir="1" ${idx>=state.experiences.length-1?'disabled':''}>↓</button><button class="btn-icon" data-edit-exp="${esc(x.id)}">Edit</button><button class="btn-icon danger" data-del-exp="${esc(x.id)}">Delete</button></td>
      </tr>`; }).join('');
    tb.querySelectorAll('[data-edit-exp]').forEach(b=>b.addEventListener('click',()=>{ const x=state.experiences.find(i=>String(i.id)===String(b.dataset.editExp)); if(x) openExpModal(x); }));
    tb.querySelectorAll('[data-del-exp]').forEach(b=>b.addEventListener('click',()=>deleteRow('experiences',b.dataset.delExp,'experience entry',loadExperience)));
    tb.querySelectorAll('[data-move-exp]').forEach(b=>b.addEventListener('click',()=>moveItem('experiences',state.experiences,b.dataset.moveExp,Number(b.dataset.dir),loadExperience)));
    tb.querySelectorAll('[data-sel-exp]').forEach(c=>c.addEventListener('change',()=>{ if(c.checked)state.selected.experiences.add(String(c.dataset.selExp)); else state.selected.experiences.delete(String(c.dataset.selExp)); updateBulkBar('experiences','expBulkBar'); }));
    updateBulkBar('experiences','expBulkBar');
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
        <div class="field"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="e_published" ${x.published!==false?'checked':''}> Published</label></div>
      </div>
      <div id="e_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="e_cancel">Cancel</button><button class="btn btn-primary" id="e_save">Save</button>`);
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
    if (!canWrite()) { const s=$('#'+statusId); s.className='form-status show error'; s.textContent='Supabase is not configured.'; return; }
    if (isPreviewTable(table)) { const s=$('#'+statusId); s.className='form-status show error'; s.textContent=tUI('Preview only — import the current site content into the database first, then you can edit.'); return; }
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
    if (blockIfPreview(table)) return;
    if (!(await confirmDialog(`Delete this ${label}? This cannot be undone.`, 'Delete'))) return;
    try { await DB.remove(table, id); showGlobalStatus('success', 'Deleted.'); await reloadFn(); renderDashboard(); }
    catch (err) { console.error(err); showGlobalStatus('error', 'Delete failed: ' + (err.message||err)); }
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
    if (!list.length) { tb.innerHTML = `<tr><td colspan="7" class="muted">${state.designs.length?'No designs match your search/filter.':'No designs yet.'}</td></tr>`; updateBulkBar('designs','designBulkBar'); return; }
    tb.innerHTML = list.map(d => { const idx=state.designs.findIndex(x=>String(x.id)===String(d.id)); return `
      <tr>
        <td><input type="checkbox" class="row-check" data-sel-design="${esc(d.id)}" ${state.selected.designs.has(String(d.id))?'checked':''}></td>
        <td>${d.image_url?`<img class="thumb" src="${esc(d.image_url)}" alt="">`:'<span class="muted">—</span>'}</td>
        <td class="title-cell"><strong>${esc(pick(d.title,'en')||'Untitled')}</strong><small>${esc(pick(d.title,'fr'))}</small><small dir="rtl">${esc(pick(d.title,'ar'))}</small></td>
        <td><span class="pill">${esc(d.category||'-')}</span></td>
        <td>${d.published!==false?'<span class="pill ok">Published</span>':'<span class="pill warn">Hidden</span>'}</td>
        <td>${esc(d.sort_order??0)}</td>
        <td class="actions"><button class="btn-icon move" data-move-design="${esc(d.id)}" data-dir="-1" ${idx<=0?'disabled':''}>↑</button><button class="btn-icon move" data-move-design="${esc(d.id)}" data-dir="1" ${idx>=state.designs.length-1?'disabled':''}>↓</button><button class="btn-icon" data-edit-design="${esc(d.id)}">Edit</button><button class="btn-icon danger" data-del-design="${esc(d.id)}">Delete</button></td>
      </tr>`; }).join('');
    tb.querySelectorAll('[data-edit-design]').forEach(b=>b.addEventListener('click',()=>{ const d=state.designs.find(x=>String(x.id)===String(b.dataset.editDesign)); if(d) openDesignModal(d); }));
    tb.querySelectorAll('[data-del-design]').forEach(b=>b.addEventListener('click',()=>deleteRow('designs',b.dataset.delDesign,'design',loadDesigns)));
    tb.querySelectorAll('[data-move-design]').forEach(b=>b.addEventListener('click',()=>moveItem('designs',state.designs,b.dataset.moveDesign,Number(b.dataset.dir),loadDesigns)));
    tb.querySelectorAll('[data-sel-design]').forEach(c=>c.addEventListener('change',()=>{ if(c.checked)state.selected.designs.add(String(c.dataset.selDesign)); else state.selected.designs.delete(String(c.dataset.selDesign)); updateBulkBar('designs','designBulkBar'); }));
    updateBulkBar('designs','designBulkBar');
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
        <div class="field full"><label>${esc(tUI('Design image'))}</label><div id="d_image_mount"></div></div>
        <div class="field"><label style="display:flex; gap:8px; align-items:center;"><input type="checkbox" id="d_published" ${d.published!==false?'checked':''}> Published</label></div>
      </div>
      <div id="d_status" class="form-status"></div>
    `, `<button class="btn btn-outline" id="d_cancel">Cancel</button><button class="btn btn-primary" id="d_save">Save</button>`);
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
    if (!filtered.length) { tb.innerHTML = `<tr><td colspan="6" class="muted">${all.length?'No messages match your search/filter.':'No messages yet. Messages from the contact form will appear here.'}</td></tr>`; renderDashboard(); return; }
    tb.innerHTML = filtered.map(m => {
      const subj = (m.subject || '(no subject)');
      return `<tr>
        <td style="white-space:nowrap;">${esc(fmtDate(m.created_at))}</td>
        <td><strong>${esc(m.name || '-')}</strong></td>
        <td><a href="mailto:${esc(m.email||'')}" style="color:var(--accent);">${esc(m.email || '-')}</a></td>
        <td>${esc(subj.length > 40 ? subj.slice(0,40)+'…' : subj)}</td>
        <td>${m.is_read ? '<span class="pill">Read</span>' : '<span class="pill warn">New</span>'}</td>
        <td class="actions">
          <button class="btn-icon" data-view-msg="${esc(m.id)}">View</button>
          ${m.phone ? `<a class="btn-icon" target="_blank" rel="noopener" href="https://wa.me/${esc(String(m.phone).replace(/[^0-9]/g,''))}">WhatsApp</a>` : ''}
          <button class="btn-icon" data-toggle-read-msg="${esc(m.id)}">${m.is_read ? 'Mark unread' : 'Mark read'}</button>
          <button class="btn-icon danger" data-del-msg="${esc(m.id)}">Delete</button>
        </td>
      </tr>`;
    }).join('');
    tb.querySelectorAll('[data-view-msg]').forEach(b => b.addEventListener('click', () => {
      const m = state.messages.find(x => String(x.id) === String(b.dataset.viewMsg)); if (m) openMessage(m);
    }));
    tb.querySelectorAll('[data-toggle-read-msg]').forEach(b => b.addEventListener('click', async () => { const m = state.messages.find(x => String(x.id) === String(b.dataset.toggleReadMsg)); if (!m) return; try { await DB.markMessageRead(m.id, !m.is_read); m.is_read = !m.is_read; renderMessages(); renderDashboard(); } catch(e) { showGlobalStatus('error','Failed: '+(e.message||e)); } }));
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
      <button class="btn btn-outline" id="copyTplBtn">Copy reply template</button>
      ${m.is_read ? '' : '<button class="btn btn-primary" id="markReadBtn">Mark as read</button>'}
      <button class="btn btn-outline" id="closeMsgBtn">Close</button>
    `);
    $('#closeMsgBtn').addEventListener('click', closeModal);
    const copyBtn = $('#copyTplBtn');
    if (copyBtn) copyBtn.addEventListener('click', async()=>{
      const tpl = `Hello ${m.name||''},\n\nThank you for contacting Red1 Studio regarding "${m.subject||'your project'}".\n\n[Write your reply here]\n\nBest regards,\nRedouane Benichou — Red1 Studio\n${state.settings?.email||''}`;
      try{ await navigator.clipboard.writeText(tpl); copyBtn.textContent='Copied!'; setTimeout(()=>copyBtn.textContent='Copy reply template',1600); }catch(e){ showGlobalStatus('error','Copy failed: '+(e.message||e)); }
    });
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
    if (!(await confirmDialog('Delete this message?', 'Delete'))) return;
    try { await DB.remove('messages', id); showGlobalStatus('success','Message deleted.'); await loadMessages(); }
    catch (err) { console.error(err); showGlobalStatus('error','Delete failed: '+(err.message||err)); }
  }

  // ---------- Site Content ----------
  async function loadSiteContent(key) {
    state.currentContentKey = key;
    const titleEl = document.getElementById('contentFormTitle');
    if (titleEl) titleEl.textContent = key.charAt(0).toUpperCase()+key.slice(1)+' content';
    let row = null;
    try { row = await DB.getContent(key); state.contentLoaded[key] = true; delete state.loadErrors['content:'+key]; }
    catch(e) { console.warn(e); state.contentLoaded[key] = false; state.loadErrors['content:'+key] = e.message || String(e); showGlobalStatus('error', 'Content could not be loaded — editing is paused to avoid overwriting stored content.'); }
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
    if (!f) throw new Error('Content form not found.');
    const g = n => (f.elements[n] ? f.elements[n].value.trim() : '');
    let data = {};
    const raw = g('c_data');
    if (raw) {
      try { data = JSON.parse(raw); }
      catch (err) { throw new Error('Extra data is not valid JSON: ' + err.message); }
    }
    return { key,
      title: { en: g('c_title_en'), fr: g('c_title_fr'), ar: g('c_title_ar') },
      subtitle: { en: g('c_subtitle_en'), fr: g('c_subtitle_fr'), ar: g('c_subtitle_ar') },
      body: { en: g('c_body_en'), fr: g('c_body_fr'), ar: g('c_body_ar') },
      data };
  }
  async function performSaveSiteContent(key, { silent = false } = {}) {
    if (DB.enabled && state.contentLoaded[key] === false) throw new Error('Content was not loaded from the database; reload before editing.');
    if (!canWrite()) throw new Error('Supabase is not configured. Set js/config.js first.');
    const payload = collectSiteContentPayload(key);
    await DB.upsertContent(payload);
    state.contentCache = state.contentCache || {};
    state.contentCache[key] = payload;
    if (!silent) showGlobalStatus('success', `Saved "${payload.key}" content.`);
    return payload;
  }
  async function saveSiteContent(e) {
    if (e) e.preventDefault();
    cancelAutoSave('content');
    if (!canWrite()) { showGlobalStatus('error', 'Supabase is not configured. Set js/config.js first.'); return; }
    const key = state.currentContentKey;
    const btn = document.getElementById('saveContentBtn');
    if (btn) { btn.disabled = true; btn.textContent = tUI('Saving...'); }
    try {
      await enqueueAutoSave(() => performSaveSiteContent(key, { silent: true }));
      showGlobalStatus('success', `Saved "${key}" content.`);
    } catch (err) {
      console.error(err);
      showGlobalStatus('error', 'Save failed: ' + (err.message || err));
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = state.adminLang === 'ar' ? 'حفظ المحتوى' : state.adminLang === 'fr' ? 'Enregistrer le contenu' : 'Save content'; }
    }
  }

  // ---------- Media Library ----------
  async function loadMedia() {
    const grid=document.getElementById('mediaGrid'); if(!grid) return;
    grid.innerHTML='<p class="muted">Loading files...</p>';
    try{
      state.mediaFiles = DB.isConfigured() ? await DB.listAllStorageFiles() : [];
      renderMedia((document.getElementById('mediaSearch')?.value||'').trim());
    }catch(e){ console.error(e); grid.innerHTML=`<p class="muted">Failed to load media: ${esc(e.message||e)}</p>`; }
  }
  function renderMedia(q='') {
    const grid=document.getElementById('mediaGrid'); if(!grid) return;
    const files=state.mediaFiles.filter(f=>!q||f.path.toLowerCase().includes(q.toLowerCase()));
    if(!DB.isConfigured()){ grid.innerHTML='<p class="muted">Supabase is not configured, so Storage cannot be listed. Configure js/config.js first.</p>'; return; }
    if(!files.length){ grid.innerHTML='<p class="muted">No files found. Upload an image from Projects/Designs/Settings first.</p>'; return; }
    grid.innerHTML=files.map(f=>{
      const url=DB.storagePublicUrl(f.path);
      const isImg=/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(f.name);
      return `<div class="media-card">${isImg?`<img src="${esc(url)}" alt="">`:'<div style="height:140px;display:grid;place-items:center;background:var(--surface-2);">File</div>'}
        <div class="media-meta"><strong>${esc(f.name)}</strong><div class="muted">${esc(f.path)}</div></div>
        <div class="media-actions"><button class="btn-icon" data-media-copy="${esc(url)}">Copy URL</button><a class="btn-icon" href="${esc(url)}" target="_blank" rel="noopener">Open</a><button class="btn-icon danger" data-media-del="${esc(f.path)}">Delete</button></div>
      </div>`;
    }).join('');
    grid.querySelectorAll('[data-media-copy]').forEach(b=>b.addEventListener('click',async()=>{ try{ await navigator.clipboard.writeText(b.dataset.mediaCopy); b.textContent='Copied!'; setTimeout(()=>b.textContent='Copy URL',1400);}catch(e){ showGlobalStatus('error','Copy failed'); } }));
    grid.querySelectorAll('[data-media-del]').forEach(b=>b.addEventListener('click',async()=>{
      if(!(await confirmDialog(`Delete file "${b.dataset.mediaDel}" from Storage?`,'Delete file'))) return;
      try{ await DB.deleteStorageFile(b.dataset.mediaDel); showGlobalStatus('success','File deleted.'); await loadMedia(); }catch(e){ showGlobalStatus('error','Delete failed: '+(e.message||e)); }
    }));
  }

  // ---------- Export / Import ----------
  async function exportAll() {
    if(!canWrite()){ showGlobalStatus('error','Supabase is not configured. Cannot export server data (local preview only).'); return; }
    try{
      showGlobalStatus('','Exporting...');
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
      showGlobalStatus('success','Export downloaded.');
    }catch(e){ console.error(e); showGlobalStatus('error','Export failed: '+(e.message||e)); }
  }
  async function importAll(e) {
    const file=e.target.files && e.target.files[0]; e.target.value=''; if(!file) return;
    if(!canWrite()){ showGlobalStatus('error','Supabase is not configured.'); return; }
    if(!(await confirmDialog('Import this backup? Existing rows with matching ids will be updated, others inserted. Keep an export backup first.','Import'))) return;
    try{
      const text=await file.text(); const data=JSON.parse(text);
      if(data.settings) await DB.upsertSettings(data.settings);
      const tables=['projects','services','technologies','experiences','designs','messages','invoices','payments'];
      for(const t of tables){ const rows=data[t]||[]; for(const row of rows){ const {created_at, updated_at, ...rest}=row; try{ await DB.upsert(t, rest); }catch(err){ console.warn('import skip',t,err.message); } } }
      const contents=data.site_content||data.contents||[];
      for(const c of contents){ try{ await DB.upsertContent(c); }catch(err){ console.warn(err); } }
      showGlobalStatus('success','Import complete. Refreshing...');
      await refreshAll();
    }catch(err){ console.error(err); showGlobalStatus('error','Import failed: '+(err.message||err)); }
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
  const INV_STATUS_EN = { draft: 'Draft', sent: 'Sent', partially_paid: 'Partially paid', paid: 'Paid', overdue: 'Overdue', cancelled: 'Cancelled' };
  function invStatusLabel(st) { return tUI(INV_STATUS_EN[st] || st || 'Draft'); }
  function projectTitle(p) { return p ? (pick(p.title, state.adminLang) || pick(p.title, 'en') || p.slug || '—') : '—'; }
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
  function methodLabel(m) { return tUI({ bank: 'Bank transfer', cash: 'Cash', card: 'Card', paypal: 'PayPal', wise: 'Wise', other: 'Other' }[m] || m || 'Other'); }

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
    if (loadErrs.length) showGlobalStatus('error', '⚠ Some admin data could not be loaded (' + loadErrs.map(([k]) => k).join(', ') + '). Empty lists may be incomplete — check Supabase migration/RLS.');
    renderFinanceOverview();
    renderInvoicesTable();
    renderPaymentsTable();
    const unpaid = state.invoices.filter(i => invRemaining(i) > 0 && invDerivedStatus(i) !== 'cancelled').length;
    const badge = document.getElementById('finBadge');
    if (badge) { badge.style.display = unpaid > 0 ? 'inline-flex' : 'none'; badge.textContent = String(unpaid); }
    renderDaily();
    renderTrackingInbox();
  }
  function renderTrackingInbox() {
    const msgBox = document.getElementById('finTrackingMessages');
    if (msgBox) {
      const msgs = [...(state.trackingMessages || [])].sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
      msgBox.innerHTML = msgs.length ? msgs.map(m => {
        const proj = state.projects.find(p => String(p.id) === String(m.project_id));
        return `<div class="track-manager-item" style="margin-bottom:8px;flex-direction:column;align-items:flex-start;">
          <span class="track-item-main"><span class="pill ${m.author_role === 'client' ? 'warn' : 'ok'}">${esc(TRACKING_KINDS[m.kind] || m.kind)}</span><strong>${esc(proj ? projectTitle(proj) : 'مشروع')}</strong><span class="muted">${esc(m.author_role === 'client' ? 'العميل' : 'المطور')} · ${esc((m.created_at || '').slice(0,16).replace('T',' '))}</span></span>
          <div style="margin:6px 0;white-space:pre-wrap;">${esc(m.body || '')}</div>
          ${m.author_role === 'client' ? `<button type="button" class="btn btn-primary btn-sm" data-reply-msg="${esc(m.id)}">رد المطور</button>` : ''}
        </div>`;
      }).join('') : '<p class="muted">لا توجد رسائل بعد.</p>';
      msgBox.querySelectorAll('[data-reply-msg]').forEach(b => b.addEventListener('click', async () => {
        if (blockIfPreview('projects')) return;
        const m = (state.trackingMessages || []).find(x => String(x.id) === String(b.dataset.replyMsg));
        if (!m) return;
        const body = await promptDialog('اكتب رد المطور للعميل:', 'رد المطور');
        if (!body) return;
        try {
          await DB.upsert('project_messages', { project_id: m.project_id, author_role: 'admin', kind: 'reply', body });
          await loadFinance();
          showGlobalStatus('success', 'تم إرسال الرد.');
        } catch (err) { showGlobalStatus('error', err.message || err); }
      }));
    }
    const delBox = document.getElementById('finTrackingDeliveries');
    if (delBox) {
      const list = state.projects.filter(p => p.delivery_confirmed_at);
      delBox.innerHTML = list.length ? list.map(p => `<div class="track-manager-item" style="margin-bottom:6px;">
        <span class="track-item-main"><span class="pill ok">✓ أكّد العميل الاستلام</span><strong>${esc(projectTitle(p))}</strong><span class="muted">${esc(String(p.delivery_confirmed_at).slice(0,16).replace('T',' '))}</span></span>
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
        buckets.push({ key, sum, label: d.toLocaleDateString(state.adminLang === 'ar' ? 'ar-DZ' : state.adminLang === 'fr' ? 'fr-FR' : 'en-US', { month: 'short' }) });
      }
      const max = Math.max(...buckets.map(b => b.sum), 1);
      chart.innerHTML = buckets.map(b => `<div class="fin-bar-wrap"><div class="fin-bar-val">${b.sum ? fmtMoney(b.sum, cur) : ''}</div><div class="fin-bar" style="height:${Math.max((b.sum / max) * 100, b.sum ? 4 : 1.5)}%"></div><div class="fin-bar-label">${esc(b.label)}</div></div>`).join('');
    }
    const unpaidEl = document.getElementById('finUnpaid');
    if (unpaidEl) {
      const list = state.invoices.filter(i => invRemaining(i) > 0 && invDerivedStatus(i) !== 'cancelled').sort((a, b) => new Date(a.due_at || 8640000000000000) - new Date(b.due_at || 8640000000000000)).slice(0, 8);
      unpaidEl.innerHTML = list.length ? list.map(inv => `<div class="row-check-line" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid var(--border);"><strong>${esc(inv.number || '')}</strong><span>${esc(inv.client_name || '')}</span><span class="muted">${esc(projectTitle(projectById(inv.project_id)))}</span><span style="margin-inline-start:auto;">Remaining: <strong>${esc(fmtMoney(invRemaining(inv), inv.currency || cur))}</strong></span><span class="muted">Due: ${esc(fmtDateOnly(inv.due_at))}</span><button class="btn-icon" data-fin-pay="${esc(inv.id)}">Record payment</button><button class="btn-icon" data-fin-print="${esc(inv.id)}">Print</button></div>`).join('') : `<p class="muted">${state.adminLang === 'ar' ? 'لا توجد فواتير مستحقة غير مدفوعة.' : 'No unpaid invoices.'}</p>`;
      unpaidEl.querySelectorAll('[data-fin-pay]').forEach(b => b.addEventListener('click', () => openPaymentModal(null, b.dataset.finPay)));
      unpaidEl.querySelectorAll('[data-fin-print]').forEach(b => b.addEventListener('click', () => { const inv = state.invoices.find(x => String(x.id) === String(b.dataset.finPrint)); if (inv) printInvoice(inv); }));
    }
    const recentEl = document.getElementById('finRecent');
    if (recentEl) {
      const list = [...state.payments].sort((a, b) => new Date(b.paid_at || b.created_at) - new Date(a.paid_at || a.created_at)).slice(0, 6);
      recentEl.innerHTML = list.length ? list.map(p => { const inv = state.invoices.find(x => String(x.id) === String(p.invoice_id)); return `<div style="display:flex;gap:10px;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid var(--border);"><strong>${esc(fmtMoney(p.amount, p.currency || cur))}</strong><span>${esc(methodLabel(p.method))}</span><span class="muted">${esc(inv ? inv.number : '')} · ${esc(inv ? (inv.client_name || '') : '')}</span><span class="muted" style="margin-inline-start:auto;">${esc(fmtDateOnly(p.paid_at || p.created_at))}</span></div>`; }).join('') : `<p class="muted">${state.adminLang === 'ar' ? 'لا توجد مدفوعات مسجلة بعد.' : 'No payments recorded yet.'}</p>`;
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
    if (!list.length) { tb.innerHTML = `<tr><td colspan="9" class="muted">${state.invoices.length ? 'No invoices match your search/filter.' : 'No invoices yet. Create your first invoice.'}</td></tr>`; return; }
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
        <td><span class="pill ${pillCls}">${esc(INV_STATUS_EN[st] || st)}</span></td>
        <td>${esc(fmtDateOnly(inv.due_at))}</td>
        <td class="actions"><button class="btn-icon" data-inv-pay="${esc(inv.id)}">Record payment</button><button class="btn-icon" data-inv-print="${esc(inv.id)}">Print</button><button class="btn-icon" data-inv-edit="${esc(inv.id)}">Edit</button><button class="btn-icon danger" data-inv-del="${esc(inv.id)}">Delete</button></td>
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
    if (!list.length) { tb.innerHTML = `<tr><td colspan="7" class="muted">${state.payments.length ? 'No payments match your search.' : 'No payments yet.'}</td></tr>`; return; }
    tb.innerHTML = list.map(p => {
      const inv = state.invoices.find(x => String(x.id) === String(p.invoice_id));
      return `<tr>
        <td>${esc(fmtDateOnly(p.paid_at || p.created_at))}</td>
        <td><strong>${esc(inv ? inv.number : '-')}</strong></td>
        <td class="title-cell"><strong>${esc(inv ? (inv.client_name || '-') : '-')}</strong><small>${esc(projectTitle(projectById(p.project_id || (inv && inv.project_id))))}</small></td>
        <td><span class="pill">${esc(p.method || 'bank')}</span></td>
        <td><strong>${esc(fmtMoney(p.amount, p.currency))}</strong></td>
        <td>${esc(p.reference || '')}</td>
        <td class="actions"><button class="btn-icon" data-pay-edit="${esc(p.id)}">Edit</button><button class="btn-icon danger" data-pay-del="${esc(p.id)}">Delete</button></td>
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
    if (!(await confirmDialog(`Delete invoice "${inv ? inv.number : id}"? Its payments will also be removed. This cannot be undone.`, 'Delete invoice'))) return;
    try { await DB.remove('invoices', id); showGlobalStatus('success', 'Invoice deleted.'); await loadFinance(); }
    catch (e) { showGlobalStatus('error', 'Delete failed: ' + (e.message || e)); }
  }
  async function deletePayment(id) {
    const p = state.payments.find(x => String(x.id) === String(id));
    if (!(await confirmDialog('Delete this payment record? Income totals will be updated.', 'Delete payment'))) return;
    try { await DB.remove('payments', id); if (p) await recalcInvoiceStatus(p.invoice_id); showGlobalStatus('success', 'Payment deleted.'); await loadFinance(); }
    catch (e) { showGlobalStatus('error', 'Delete failed: ' + (e.message || e)); }
  }
  // 12 fixed service rows — no preset prices (price is set per project), qty = 1, no tax.
  const INVOICE_SERVICES = [
    { id: 'requirements', label: { ar: 'تحليل المتطلبات', en: 'Requirements Analysis', fr: 'Analyse des besoins' }, desc: { ar: 'دراسة احتياجات العميل وتحديد متطلبات المشروع', en: 'Study client needs and define project requirements', fr: 'Étudier les besoins du client et définir les exigences du projet' } },
    { id: 'ui_ux', label: { ar: 'UI/UX Design', en: 'UI/UX Design', fr: 'Design UI/UX' }, desc: { ar: 'تصميم واجهات وتجربة المستخدم', en: 'Designing user interfaces and user experience', fr: 'Conception des interfaces et de l’expérience utilisateur' } },
    { id: 'frontend', label: { ar: 'Frontend Development', en: 'Frontend Development', fr: 'Développement Frontend' }, desc: { ar: 'برمجة وتطوير الواجهات الأمامية', en: 'Programming and developing front-end interfaces', fr: 'Programmation et développement des interfaces front-end' } },
    { id: 'backend', label: { ar: 'Backend Development', en: 'Backend Development', fr: 'Développement Backend' }, desc: { ar: 'برمجة الخادم والمنطق البرمجي', en: 'Server-side programming and business logic', fr: 'Programmation serveur et logique métier' } },
    { id: 'database', label: { ar: 'Database Development', en: 'Database Development', fr: 'Développement Base de Données' }, desc: { ar: 'تصميم وإنشاء قاعدة البيانات', en: 'Designing and creating the database', fr: 'Conception et création de la base de données' } },
    { id: 'auth', label: { ar: 'Authentication System', en: 'Authentication System', fr: 'Système d’authentification' }, desc: { ar: 'تطوير نظام تسجيل الدخول وإدارة المستخدمين', en: 'Developing login and user management', fr: 'Développement de la connexion et de la gestion des utilisateurs' } },
    { id: 'api', label: { ar: 'API Integration', en: 'API Integration', fr: 'Intégration API' }, desc: { ar: 'ربط الخدمات وواجهات API', en: 'Integrating services and APIs', fr: 'Connexion des services et interfaces API' } },
    { id: 'admin_dashboard', label: { ar: 'Admin Dashboard', en: 'Admin Dashboard', fr: 'Tableau de bord Admin' }, desc: { ar: 'تطوير لوحة تحكم الإدارة', en: 'Developing the administration dashboard', fr: 'Développement du tableau de bord d’administration' } },
    { id: 'testing', label: { ar: 'Testing & Debugging', en: 'Testing & Debugging', fr: 'Tests & Débogage' }, desc: { ar: 'اختبار المشروع وإصلاح الأخطاء', en: 'Testing the project and fixing bugs', fr: 'Test du projet et correction des bugs' } },
    { id: 'deployment', label: { ar: 'Deployment', en: 'Deployment', fr: 'Déploiement' }, desc: { ar: 'رفع المشروع ونشره على الخادم', en: 'Uploading and deploying the project to the server', fr: 'Mise en ligne et déploiement du projet sur le serveur' } },
    { id: 'responsive', label: { ar: 'Responsive Design', en: 'Responsive Design', fr: 'Design Responsive' }, desc: { ar: 'تكييف التصميم مع الهواتف والأجهزة المختلفة', en: 'Adapting the design to phones and other devices', fr: 'Adaptation du design aux téléphones et autres appareils' } },
    { id: 'maintenance', label: { ar: 'Maintenance', en: 'Maintenance', fr: 'Maintenance' }, desc: { ar: 'صيانة المشروع', en: 'Project maintenance', fr: 'Maintenance du projet' } },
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
        <div class="field"><label>Project</label><select class="input" id="inv_project"><option value="">— No project (manual client) —</option>${state.projects.map(p => `<option value="${esc(p.id)}" ${String(initInv.project_id || presetProjectId || '') === String(p.id) ? 'selected' : ''}>${esc(projectTitle(p))}${p.client_name ? ' — ' + esc(p.client_name) : ''}</option>`).join('')}</select></div>
        <div class="field"><label>Invoice number</label><input class="input" id="inv_number" value="${esc(initInv.number || nextInvoiceNumber())}"></div>
        <div class="field"><label>Client name</label><input class="input" id="inv_client_name" value="${esc(initInv.client_name || (presetProj ? presetProj.client_name : ''))}"></div>
        <div class="field"><label>Client email</label><input class="input" id="inv_client_email" type="email" value="${esc(initInv.client_email || (presetProj ? presetProj.client_email : ''))}"></div>
        <div class="field"><label>Currency</label><select class="input" id="inv_currency">${['DZD','USD','EUR','GBP'].map(c => `<option value="${c}" ${((initInv.currency || (presetProj && presetProj.currency) || curDef)) === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div class="field"><label>Status</label><select class="input" id="inv_status">${Object.entries(INV_STATUS_EN).map(([v, l]) => `<option value="${v}" ${(initInv.status || 'draft') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label>Issued at</label><input class="input" id="inv_issued" type="date" value="${esc((initInv.issued_at || todayISO()).slice(0, 10))}"></div>
        <div class="field"><label>Due at</label><input class="input" id="inv_due" type="date" value="${esc((initInv.due_at || '').slice(0, 10))}"></div>
        <div class="field full"><label>Notes</label><textarea class="textarea" id="inv_notes" rows="2">${esc(initInv.notes || '')}</textarea></div>
      </div>
      <div style="margin-top:14px;">
        <strong>الخدمات (12 صفاً — الكمية 1، يُحدّد السعر لكل مشروع، دون ضريبة)</strong>
        <div id="inv_items_rows" style="margin-top:10px;">${items0.map(itemRow).join('')}</div>
        <div id="inv_totals_preview" class="muted" style="margin-top:10px; font-size:14px;"></div>
      </div>
      <div id="inv_status_box" class="form-status"></div>
    `, `<button class="btn btn-outline" id="inv_cancel">Cancel</button><button class="btn btn-primary" id="inv_save">${isEdit ? 'Save changes' : 'Create invoice'}</button>`);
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
      };
    };
    modalAutoSaver = createModalAutoSave({
      table: 'invoices',
      item: inv || null,
      collect: collectInvoicePayload,
      validate: (payload) => {
        if (!payload.number) return 'Invoice number is required.';
        if (!payload.client_name && !payload.project_id) return tUI('Client name or project is required.');
        if (state.invoices.some(i => i.number === payload.number && String(i.id) !== String((inv && inv.id) || (modalAutoSaver && modalAutoSaver.id) || ''))) return 'Invoice number already exists.';
        if (payload.client_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.client_email)) return 'Client email is not valid.';
        if (payload.items.some(it => !Number.isFinite(it.price) || it.price < 0)) return 'Item prices cannot be negative.';
        if (payload.due_at && payload.issued_at && payload.due_at < payload.issued_at) return 'Due date cannot be before issue date.';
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
    const methods = [['bank', 'Bank transfer'], ['cash', 'Cash'], ['card', 'Card'], ['paypal', 'PayPal'], ['wise', 'Wise'], ['other', 'Other']];
    openModal(isEdit ? 'Edit payment' : 'Record payment', `
      <div class="form-grid">
        <div class="field full"><label>Invoice</label><select class="input" id="pay_invoice"><option value="">— Select invoice —</option>${state.invoices.map(inv => `<option value="${esc(inv.id)}" ${String(initPay.invoice_id || presetInvoiceId || '') === String(inv.id) ? 'selected' : ''}>${esc(inv.number || '')} — ${esc(inv.client_name || '')} — ${esc(projectTitle(projectById(inv.project_id)))} (remaining ${esc(fmtMoney(invRemaining(inv), inv.currency))})</option>`).join('')}</select></div>
        <div class="field"><label>Amount</label><input class="input" id="pay_amount" type="number" step="0.01" min="0" value="${esc(initPay.amount ?? (presetInv ? invRemaining(presetInv) : ''))}"></div>
        <div class="field"><label>Currency</label><select class="input" id="pay_currency">${['DZD','USD','EUR','GBP'].map(c => `<option value="${c}" ${((initPay.currency || (presetInv && presetInv.currency) || curDef)) === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div class="field"><label>Paid at</label><input class="input" id="pay_paid_at" type="date" value="${esc((initPay.paid_at || todayISO()).slice(0, 10))}"></div>
        <div class="field"><label>Method</label><select class="input" id="pay_method">${methods.map(([v, l]) => `<option value="${v}" ${(initPay.method || 'bank') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label>Reference</label><input class="input" id="pay_reference" value="${esc(initPay.reference || '')}" placeholder="Transaction / receipt ref"></div>
        <div class="field full"><label>Note</label><input class="input" id="pay_note" value="${esc(initPay.note || '')}"></div>
      </div>
      <div id="pay_status_box" class="form-status"></div>
    `, `<button class="btn btn-outline" id="pay_cancel">Cancel</button><button class="btn btn-primary" id="pay_save">${isEdit ? 'Save changes' : 'Record payment'}</button>`);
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
        if (!payload.invoice_id) return 'Select an invoice.';
        if (!(payload.amount > 0) || !Number.isFinite(payload.amount)) return 'Amount must be greater than zero.';
        const inv = state.invoices.find(x => String(x.id) === String(payload.invoice_id));
        if (!inv) return 'Select an invoice.';
        if (invDerivedStatus(inv) === 'cancelled') return 'Cannot record a payment on a cancelled invoice.';
        if (payload.currency !== (inv.currency || payload.currency)) return 'Payment currency must match the invoice currency (' + (inv.currency || '') + ').';
        const own = payment && String(payment.invoice_id) === String(payload.invoice_id) ? Number(payment.amount || 0) : 0;
        if (payload.amount > invRemaining(inv) + own + 0.001) return 'Amount exceeds the remaining balance (' + fmtMoney(invRemaining(inv) + own, inv.currency) + ').';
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
    const brand = pick(s.site_name, state.adminLang) || s.studio_name || s.owner_name || 'Red1 Studio';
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
    return `<div style="font-family:Tajawal,Arial,sans-serif;color:#111;">
      <div style="display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;border-bottom:3px solid #D1001F;padding-bottom:18px;margin-bottom:24px;">
        <div style="display:flex;gap:14px;align-items:center;">
          <img src="${esc(logo)}" alt="" style="width:58px;height:58px;object-fit:contain;border-radius:12px;border:1px solid #eee;">
          <div><h1 style="margin:0;font-size:24px;letter-spacing:-.02em;">${esc(brand)}</h1>
            <div style="color:#666;font-size:12px;margin-top:4px;">${esc(s.email || '')}${s.whatsapp ? ' · ' + esc(s.whatsapp) : ''}</div>
            <div style="color:#999;font-size:12px;">${esc(pick(s.tagline, state.adminLang) || '')}</div></div>
        </div>
        <div style="text-align:end;">
          <div style="font-size:24px;font-weight:800;letter-spacing:-.02em;">${esc(tUI('Invoice'))}</div>
          <div style="font-size:15px;color:#D1001F;font-weight:700;margin-top:2px;">#${esc(inv.number || '')}</div>
          <div style="display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;background:#f3f4f6;color:#374151;font-size:12px;font-weight:700;">${esc(invStatusLabel(invDerivedStatus(inv)))}</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;gap:18px;flex-wrap:wrap;margin-bottom:24px;">
        <div style="flex:1;min-width:220px;background:#fafafa;border:1px solid #eee;border-radius:12px;padding:14px 16px;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#999;margin-bottom:6px;">${esc(tUI('Client'))}</div>
          <div style="font-size:15px;font-weight:700;">${esc(inv.client_name || '—')}</div>
          <div style="font-size:13px;color:#666;">${esc(inv.client_email || '')}</div>
        </div>
        <div style="flex:1;min-width:220px;background:#fafafa;border:1px solid #eee;border-radius:12px;padding:14px 16px;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;color:#999;margin-bottom:6px;">${esc(tUI('Project'))}</div>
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
          <div style="display:flex;justify-content:space-between;padding:5px 0;color:#666;"><span>${esc(tUI('Paid'))}</span><span>${esc(fmtMoney(invPaid(inv), cur))}</span></div>
          <div style="display:flex;justify-content:space-between;padding:5px 0;color:#D1001F;font-weight:800;"><span>${esc(tUI('Remaining'))}</span><span>${esc(fmtMoney(invRemaining(inv), cur))}</span></div>
        </div>
      </div>
      ${inv.notes ? `<div style="margin-top:20px;padding:14px 16px;border-inline-start:3px solid #D1001F;background:#fafafa;font-size:13px;color:#444;">${esc(inv.notes)}</div>` : ''}
      <div style="margin-top:28px;border-top:1px solid #eee;padding-top:14px;display:flex;justify-content:space-between;gap:12px;font-size:11px;color:#999;">
        <span>${esc(brand)} — ${esc(pick(s.tagline, state.adminLang) || 'Digital products')}</span>
        <span>${esc(tUI('Invoice'))} ${esc(inv.number || '')}</span>
      </div>
    </div>`;
  }
  function printInvoice(inv) {
    const html = invoicePrintHTML(inv);
    const w = window.open('', '_blank');
    if (!w) {
      openModal(`${tUI('Invoice')} ${inv.number || ''}`, `<div class="invoice-print">${html}</div>`, `<button class="btn btn-outline" onclick="window.print()">${esc(tUI('Print'))} / PDF</button><button class="btn btn-primary" id="invPrintClose">Close</button>`);
      const c = document.getElementById('invPrintClose'); if (c) c.addEventListener('click', closeModal);
      return;
    }
    w.document.write(`<!DOCTYPE html><html lang="${state.adminLang}" dir="${state.adminLang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="UTF-8"><title>${esc(tUI('Invoice'))} ${esc(inv.number || '')}</title><style>body{font-family:Arial,Tajawal,sans-serif;margin:40px;color:#111;}table{width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;}th,td{border-bottom:1px solid #e5e7eb;padding:9px 8px;text-align:start;}th{background:#fafafa;}@media print{body{margin:12mm;}}</style></head><body>${html}<script>window.onload=function(){setTimeout(function(){window.print();},300);};</script></body></html>`);
    w.document.close();
  }

  // ---------- Client portal links (secret token, hashed at rest) ----------
  function buildPortalUrl(token) {
    try { const u = new URL('/track.html', location.href); u.searchParams.set('t', token); u.searchParams.set('lang', state.adminLang || 'ar'); return u.href; }
    catch { return `${location.origin}/track.html?t=${token}`; }
  }
  function activePortalToken(projectId) {
    return state.portalTokens.find(tk => String(tk.project_id) === String(projectId) && !tk.revoked_at && (!tk.expires_at || new Date(tk.expires_at) > new Date()));
  }
  async function revokePortalLinks(projectId) {
    const actives = state.portalTokens.filter(tk => String(tk.project_id) === String(projectId) && !tk.revoked_at);
    for (const tk of actives) { await DB.update('portal_tokens', tk.id, { revoked_at: new Date().toISOString() }); tk.revoked_at = new Date().toISOString(); }
    if (state.lastGeneratedLink && String(state.lastGeneratedLink.projectId) === String(projectId)) state.lastGeneratedLink = null;
  }
  async function generatePortalLink(project, days) {
    const token = DB.randomToken();
    const hash = await DB.hashToken(token);
    await revokePortalLinks(project.id);
    const expires_at = days && Number(days) > 0 ? new Date(Date.now() + Number(days) * 86400000).toISOString() : null;
    await DB.insert('portal_tokens', { project_id: project.id, token_hash: hash, expires_at });
    const url = buildPortalUrl(token);
    state.lastGeneratedLink = { projectId: project.id, url, token, createdAt: new Date().toISOString() };
    await loadFinance();
    return url;
  }
  function openPortalModal(project) {
    const p = projectById(project.id) || project;
    const active = activePortalToken(p.id);
    const myLink = (state.lastGeneratedLink && String(state.lastGeneratedLink.projectId) === String(p.id)) ? state.lastGeneratedLink.url : '';
    const title = projectTitle(p);
    const phoneDigits = String(p.client_phone || '').replace(/[^0-9]/g, '');
    const shareText = encodeURIComponent(`تتبع مشروعك في Red1 Studio (${title}):\n${myLink}`);
    openModal('Client tracking link', `
      <div class="stack">
        <div><strong>${esc(title)}</strong>${p.client_name ? `<div class="muted">${esc(p.client_name)}${p.company ? ' — ' + esc(p.company) : ''}</div>` : ''}</div>
        <div class="muted" style="font-size:13px;">${active ? 'There is an active link for this project. Generating a new link revokes the old one instantly. The client needs no account — the link itself is the key.' : 'No active link. Generate a secret link you can send to the client (WhatsApp / e-mail). No account needed for the client; they only see this project.'}</div>
        ${myLink ? `<label class="muted" style="font-size:12px;">New link — copy it now (it is not stored in readable form):</label>
        <div class="portal-link-row"><input class="input" id="portal_url" readonly value="${esc(myLink)}"><button class="btn btn-outline btn-sm" id="portal_copy">Copy link</button><a class="btn btn-primary btn-sm" href="${esc(myLink)}" target="_blank" rel="noopener">Open tracking page</a></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;"><a class="btn btn-outline btn-sm" href="https://wa.me/${esc(phoneDigits)}?text=${shareText}" target="_blank" rel="noopener">Send via WhatsApp</a><a class="btn btn-outline btn-sm" href="mailto:${esc(p.client_email || '')}?subject=${encodeURIComponent('Project tracking — ' + title)}&body=${encodeURIComponent('Track your project progress here:\n' + myLink)}">Send by email</a></div>` : ''}
        <div class="field"><label>Link expiry</label><select class="input" id="portal_expiry"><option value="30">30 days</option><option value="90" selected>90 days</option><option value="0">Never expires</option><option value="365">365 days</option></select></div>
        <div id="portal_status_box" class="form-status"></div>
      </div>
    `, `
      ${active ? '<button class="btn btn-outline" id="portal_revoke" style="color:#dc2626;border-color:#dc2626;">Revoke link</button>' : ''}
      <button class="btn btn-outline" id="portal_close">Close</button>
      <button class="btn btn-primary" id="portal_gen">Generate client link</button>
    `);
    document.getElementById('portal_close').addEventListener('click', closeModal);
    const copyBtn = document.getElementById('portal_copy');
    if (copyBtn) copyBtn.addEventListener('click', async () => { try { await navigator.clipboard.writeText(myLink); copyBtn.textContent = 'Copied!'; setTimeout(() => copyBtn.textContent = 'Copy link', 1400); } catch (e) { const inp = document.getElementById('portal_url'); if (inp) { inp.select(); document.execCommand('copy'); } } });
    const revokeBtn = document.getElementById('portal_revoke');
    if (revokeBtn) revokeBtn.addEventListener('click', async () => {
      if (!(await confirmDialog('Revoke the current client link for this project? The client will lose access immediately.', 'Revoke link'))) return;
      try { await revokePortalLinks(p.id); showGlobalStatus('success', 'Client link revoked.'); await loadFinance(); openPortalModal(p); }
      catch (e) { showGlobalStatus('error', 'Revoke failed: ' + (e.message || e)); }
    });
    document.getElementById('portal_gen').addEventListener('click', async () => {
      if (!canWrite()) { const s = document.getElementById('portal_status_box'); s.className = 'form-status show error'; s.textContent = 'Supabase is not configured.'; return; }
      const btn = document.getElementById('portal_gen'); btn.disabled = true; btn.textContent = 'Generating...';
      try {
        const days = Number((document.getElementById('portal_expiry') || {}).value || 0);
        await generatePortalLink(p, days);
        showGlobalStatus('success', 'Client link generated — copy it from the dialog.');
        openPortalModal(p);
      } catch (e) {
        console.error(e);
        const s = document.getElementById('portal_status_box'); if (s) { s.className = 'form-status show error'; s.textContent = 'Generation failed: ' + (e.message || e) + ' (Did you run supabase/setup.sql?)'; }
        btn.disabled = false; btn.textContent = 'Generate client link';
      }
    });
  }
  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', init);
})();
