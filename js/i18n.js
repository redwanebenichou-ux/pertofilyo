/* ==========================================
   i18n (AR/EN/FR cycle) + RTL
   ========================================== */
(function () {
  const DICT = {
    ar: {
      "nav.home": "الرئيسية",
      "nav.about": "نبذة عني",
      "nav.projects": "المشاريع",
      "nav.designs": "تصميمات الواجهات",
      "nav.services": "الخدمات",
      "nav.technologies": "التقنيات",
      "nav.studio": "Red1 Studio",
      "nav.experience": "الخبرة",
      "nav.contact": "تواصل معي",
      "hero.available": "متاح للعمل الآن",
      "hero.greeting": "مرحبًا، أنا",
      "hero.role_prefix": "مطور برمجيات ومؤسس",
      "hero.scroll": "مرّر للأسفل",
      "hero.start_chat": "ابدأ محادثة",
      "hero.welcome": "أبني منتجات رقمية أنيقة وعملية تساعد الأفكار على أن تصبح واقعًا.",
      "home.featured": "مشاريع مختارة",
      "home.featured_desc": "بعض الأعمال التي تعكس شغفي ببناء منتجات رقمية مفيدة وأنيقة.",
      "home.best_projects": "أفضل المشاريع",
      "home.latest_projects": "أحدث المشاريع",
      "home.all_projects": "كل المشاريع",
      "home.services_desc": "أساعدك على تحويل فكرتك إلى منتج رقمي متكامل.",
      "home.about_desc_short": "تعرف أكثر على رحلتي، طريقة عملي، وما أقدمه في كل مشروع.",
      "home.more_about": "المزيد عني",
      "home.tech_title": "التقنيات التي أستخدمها",
      "home.tech_desc": "أدوات وتقنيات أختارها بعناية لبناء منتجات موثوقة وعصرية.",
      "home.cta_title": "لديك فكرة مشروع؟",
      "home.cta_desc": "دعنا نحولها إلى منتج رقمي حقيقي. تواصل معي وسأكون سعيدًا بمناقشة مشروعك.",
      "home.cta_btn": "ابدأ مشروعك",
      "home.cta_whatsapp": "تواصل واتساب",
      "projects.title": "المشاريع",
      "projects.desc": "مجموعة من المشاريع في تطوير الويب، التطبيقات، البرمجيات والأتمتة.",
      "projects.filter_all": "الكل",
      "projects.filter_web": "ويب",
      "projects.filter_mobile": "تطبيقات",
      "projects.filter_software": "برمجيات",
      "projects.filter_automation": "أتمتة",
      "projects.view": "عرض التفاصيل",
      "projects.empty": "لا توجد مشاريع في هذه الفئة حاليًا.",
      "project.problem": "المشكلة",
      "project.solution": "الحل",
      "project.role": "دوري",
      "project.features": "المميزات",
      "project.results": "النتائج",
      "project.tech": "التقنيات المستخدمة",
      "project.gallery": "صور المشروع",
      "project.links": "روابط",
      "project.live": "معاينة مباشرة",
      "project.github": "الكود على GitHub",
      "project.back": "العودة للمشاريع",
      "project.not_found": "المشروع غير موجود",
      "project.not_found_desc": "قد يكون الرابط غير صحيح أو تم حذف المشروع.",
      "services.title": "الخدمات",
      "services.desc": "خدمات تساعدك على بناء حضور رقمي قوي وحلول عملية.",
      "tech.title": "التقنيات",
      "tech.desc": "التقنيات والأدوات التي أستخدمها لتحويل الأفكار إلى منتجات واقعية.",
      "designs.title": "تصميمات الواجهات",
      "designs.desc": "نماذج من تصاميم واجهات وتجارب مستخدم عملت عليها بعناية.",
      "designs.empty": "لا توجد تصاميم بعد.",
      "studio.title": "Red1 Studio",
      "studio.desc": "استوديو متخصص في بناء الحلول الرقمية.",
      "studio.about_title": "عن الاستوديو",
      "studio.about_body": "Red1 Studio هو الاستوديو الذي أبني من خلاله حلولًا رقمية للعملاء والمشاريع الخاصة. الهدف ليس كتابة الكود فقط، بل صناعة منتجات واضحة، سريعة، وقابلة للتطور — بهوية بصرية قوية وتجربة استخدام مدروسة.",
      "studio.vision_title": "الرؤية",
      "studio.vision_body": "صناعة منتجات رقمية تجمع بين البساطة، الأداء، والهوية البصرية القوية.",
      "studio.values_title": "ما الذي يميزنا",
      "studio.value1_t": "الجودة أولًا",
      "studio.value1_d": "اهتمام بالتفاصيل من التصميم إلى الكود.",
      "studio.value2_t": "بساطة ووضوح",
      "studio.value2_d": "حلول سهلة الاستخدام بدون تعقيد.",
      "studio.value3_t": "شراكة حقيقية",
      "studio.value3_d": "أتعامل مع مشروعك كأنه مشروعي.",
      "experience.title": "الخبرة",
      "experience.desc": "المسار والخبرة التي شكّلت طريقة عملي اليوم.",
      "contact.title": "تواصل معي",
      "contact.desc": "لديك مشروع أو فكرة؟ يسعدني سماعها. راسلني وسأعود إليك قريبًا.",
      "contact.form_title": "أرسل رسالة",
      "contact.form_desc": "املأ النموذج وسأستلم رسالتك مباشرة في لوحة التحكم.",
      "contact.name": "الاسم الكامل",
      "contact.email": "البريد الإلكتروني",
      "contact.phone": "رقم الهاتف (اختياري)",
      "contact.subject": "الموضوع",
      "contact.message": "رسالتك",
      "contact.send": "إرسال الرسالة",
      "contact.sending": "جارٍ الإرسال...",
      "contact.success": "تم إرسال رسالتك بنجاح. سأرد عليك قريبًا.",
      "contact.error": "حدث خطأ أثناء الإرسال. حاول مرة أخرى أو تواصل عبر واتساب.",
      "contact.info_title": "معلومات التواصل",
      "contact.info_desc": "يمكنك التواصل معي مباشرة عبر القنوات التالية.",
      "contact.whatsapp": "واتساب",
      "contact.email_label": "البريد الإلكتروني",
      "contact.location": "الموقع",
      "contact.location_value": "الجزائر",
      "contact.socials": "تابعني",
      "contact.whatsapp_cta": "تحدث عبر واتساب",
      "footer.rights": "جميع الحقوق محفوظة.",
      "footer.built": "صُمم وطُوّر بـ",
      "footer.quick": "روابط سريعة",
      "footer.contact_col": "تواصل",
      "footer.pages": "الصفحات",
      "common.loading": "جارٍ التحميل...",
      "common.see_more": "عرض المزيد",
      "common.back_home": "العودة للرئيسية",
      "hero.categories": "مواقع|تطبيقات|برمجيات أعمال|أتمتة وبوتات",
      "home.journey": "رحلتي",
      "home.journey_desc": "محطات شكّلت طريقة عملي في بناء المنتجات الرقمية.",
      "home.designs_title": "تصاميم واجهات",
      "home.designs_desc": "واجهات وتجارب استخدام مصممة بعناية للهاتف والويب.",
      "home.remaining_projects": "عرض بقية المشاريع",
      "home.view_project": "عرض المشروع",
      "home.cv": "تحميل السيرة الذاتية",
      "home.cv_soon": "السيرة الذاتية قريبًا",
      "home.contact_title": "لديك مشروع في ذهنك؟",
      "home.contact_desc": "لنحوّله إلى منتج رقمي حقيقي. تواصل معي وسأكون سعيدًا بمناقشة مشروعك.",
      "projects.total": "مشروعًا في المجموع",
      "project.read_details": "قراءة التفاصيل",
      "project.download": "رابط التحميل",
      "project.video": "فيديو",
      "project.coming_soon": "قريبًا",
      "project.video_soon": "سيُضاف فيديو هذا المشروع من لوحة الإدارة.",
      "common.skip": "تخطي",
      "footer.admin": "لوحة الإدارة",
      "tech.frontend": "الواجهة الأمامية",
      "tech.backend": "الخلفية",
      "tech.mobile_data": "الهاتف والبيانات",
      "tech.tools_design": "الأدوات والتصميم",
      "tech.other": "أخرى",
      "tech.frontend_desc": "واجهات سريعة ومتجاوبة وتجربة استخدام واضحة.",
      "tech.backend_desc": "خوادم وواجهات برمجية وقواعد بيانات موثوقة.",
      "tech.mobile_data_desc": "تطبيقات هاتف وبيانات منظمة وقابلة للتوسع.",
      "tech.tools_design_desc": "أدوات عمل وتصميم تساعد على تسليم منتج متقن.",
      "tech.other_desc": "تقنيات إضافية أستخدمها حسب حاجة المشروع."
    },
    en: {
      "nav.home": "Home",
      "nav.about": "About",
      "nav.projects": "Projects",
      "nav.designs": "UI Designs",
      "nav.services": "Services",
      "nav.technologies": "Technologies",
      "nav.studio": "Red1 Studio",
      "nav.experience": "Experience",
      "nav.contact": "Contact Me",
      "hero.available": "Available for work",
      "hero.greeting": "Hi, I'm",
      "hero.role_prefix": "Software Developer & Founder of",
      "hero.scroll": "Scroll down",
      "hero.start_chat": "Start a chat",
      "hero.welcome": "I build elegant, practical digital products that turn ideas into reality.",
      "home.featured": "Selected Work",
      "home.featured_desc": "A few projects that reflect my passion for building useful, elegant digital products.",
      "home.best_projects": "Best projects",
      "home.latest_projects": "Latest projects",
      "home.all_projects": "All projects",
      "home.services_desc": "I help you turn your idea into a complete digital product.",
      "home.about_desc_short": "Learn more about my journey, how I work, and what I bring to every project.",
      "home.more_about": "More about me",
      "home.tech_title": "Technologies I use",
      "home.tech_desc": "Tools and technologies I carefully choose to build reliable, modern products.",
      "home.cta_title": "Got a project in mind?",
      "home.cta_desc": "Let's turn it into a real digital product. Reach out and I'll be happy to discuss your project.",
      "home.cta_btn": "Start a project",
      "home.cta_whatsapp": "WhatsApp me",
      "projects.title": "Projects",
      "projects.desc": "A collection of projects across web development, apps, software, and automation.",
      "projects.filter_all": "All",
      "projects.filter_web": "Web",
      "projects.filter_mobile": "Mobile",
      "projects.filter_software": "Software",
      "projects.filter_automation": "Automation",
      "projects.view": "View details",
      "projects.empty": "No projects in this category yet.",
      "project.problem": "The problem",
      "project.solution": "The solution",
      "project.role": "My role",
      "project.features": "Features",
      "project.results": "Results",
      "project.tech": "Technologies used",
      "project.gallery": "Gallery",
      "project.links": "Links",
      "project.live": "Live project",
      "project.github": "Code on GitHub",
      "project.back": "Back to projects",
      "project.not_found": "Project not found",
      "project.not_found_desc": "The link may be incorrect or the project was removed.",
      "services.title": "Services",
      "services.desc": "Services to help you build a strong digital presence and practical solutions.",
      "tech.title": "Technologies",
      "tech.desc": "Technologies and tools I use to turn ideas into real products.",
      "designs.title": "UI Designs",
      "designs.desc": "A selection of interface and user experience designs I've crafted.",
      "designs.empty": "No designs yet.",
      "studio.title": "Red1 Studio",
      "studio.desc": "A studio specialized in building digital solutions.",
      "studio.about_title": "About the studio",
      "studio.about_body": "Red1 Studio is the studio through which I build digital solutions for clients and personal products. The goal isn't just to write code, but to craft products that are clear, fast, and scalable — with a strong visual identity and thoughtful UX.",
      "studio.vision_title": "Vision",
      "studio.vision_body": "To build digital products that combine simplicity, performance, and strong visual identity.",
      "studio.values_title": "What sets us apart",
      "studio.value1_t": "Quality first",
      "studio.value1_d": "Attention to detail from design to code.",
      "studio.value2_t": "Simplicity & clarity",
      "studio.value2_d": "Easy-to-use solutions without unnecessary complexity.",
      "studio.value3_t": "True partnership",
      "studio.value3_d": "I treat your project like it's my own.",
      "experience.title": "Experience",
      "experience.desc": "The journey and experience that shaped how I work today.",
      "contact.title": "Get in touch",
      "contact.desc": "Have a project or an idea? I'd love to hear about it. Reach out and I'll get back to you soon.",
      "contact.form_title": "Send a message",
      "contact.form_desc": "Fill out the form and I'll receive your message directly in my dashboard.",
      "contact.name": "Full name",
      "contact.email": "Email address",
      "contact.phone": "Phone (optional)",
      "contact.subject": "Subject",
      "contact.message": "Your message",
      "contact.send": "Send message",
      "contact.sending": "Sending...",
      "contact.success": "Your message was sent successfully. I'll get back to you soon.",
      "contact.error": "Something went wrong. Please try again or contact me via WhatsApp.",
      "contact.info_title": "Contact info",
      "contact.info_desc": "You can reach me directly through the following channels.",
      "contact.whatsapp": "WhatsApp",
      "contact.email_label": "Email",
      "contact.location": "Location",
      "contact.location_value": "Algeria",
      "contact.socials": "Follow me",
      "contact.whatsapp_cta": "Chat on WhatsApp",
      "footer.rights": "All rights reserved.",
      "footer.built": "Designed & built with",
      "footer.quick": "Quick links",
      "footer.contact_col": "Contact",
      "footer.pages": "Pages",
      "common.loading": "Loading...",
      "common.see_more": "See more",
      "common.back_home": "Back to home",
      "hero.categories": "Websites|Apps|Business Software|Automation & Bots",
      "home.journey": "My journey",
      "home.journey_desc": "Milestones that shaped how I build digital products.",
      "home.designs_title": "UI designs",
      "home.designs_desc": "Interfaces and user experiences crafted for mobile and web.",
      "home.remaining_projects": "View remaining projects",
      "home.view_project": "View project",
      "home.cv": "Download CV",
      "home.cv_soon": "CV coming soon",
      "home.contact_title": "Got a project in mind?",
      "home.contact_desc": "Let's turn it into a real digital product. Reach out and I'll be happy to discuss your project.",
      "projects.total": "projects in total",
      "project.read_details": "Read details",
      "project.download": "Download",
      "project.video": "Video",
      "project.coming_soon": "Coming soon",
      "project.video_soon": "This project video will be added from the admin dashboard.",
      "common.skip": "Skip",
      "footer.admin": "Admin",
      "tech.frontend": "Frontend",
      "tech.backend": "Backend",
      "tech.mobile_data": "Mobile & Data",
      "tech.tools_design": "Tools & Design",
      "tech.other": "Other",
      "tech.frontend_desc": "Fast, responsive interfaces with clear user experience.",
      "tech.backend_desc": "Reliable servers, APIs, and databases.",
      "tech.mobile_data_desc": "Mobile apps and organized, scalable data.",
      "tech.tools_design_desc": "Workflow and design tools for polished delivery.",
      "tech.other_desc": "Additional technologies used when a project needs them."
    },
    fr: {
      "nav.home": "Accueil", "nav.about": "À propos", "nav.projects": "Projets", "nav.designs": "Designs UI",
      "nav.services": "Services", "nav.technologies": "Technologies", "nav.studio": "Red1 Studio",
      "nav.experience": "Expérience", "nav.contact": "Me contacter",
      "hero.available": "Disponible pour travailler", "hero.greeting": "Bonjour, je suis",
      "hero.role_prefix": "Développeur logiciel & fondateur de", "hero.scroll": "Faire défiler",
      "hero.start_chat": "Démarrer une discussion", "hero.welcome": "Je crée des produits numériques élégants et pratiques.",
      "hero.categories": "Sites web|Applications|Logiciels métier|Automatisation & bots",
      "home.featured": "Projets sélectionnés", "home.featured_desc": "Quelques projets qui reflètent ma passion pour des produits numériques utiles et élégants.",
      "home.best_projects": "Meilleurs projets", "home.latest_projects": "Projets récents", "home.all_projects": "Tous les projets",
      "home.services_desc": "Je vous aide à transformer votre idée en produit numérique complet.",
      "home.about_desc_short": "Découvrez mon parcours et ma façon de travailler.", "home.more_about": "En savoir plus",
      "home.tech_title": "Technologies que j'utilise", "home.tech_desc": "Des outils choisis avec soin pour des produits fiables et modernes.",
      "home.cta_title": "Un projet en tête ?", "home.cta_desc": "Transformons-le en produit numérique réel.",
      "home.cta_btn": "Démarrer un projet", "home.cta_whatsapp": "WhatsApp",
      "home.journey": "Mon parcours", "home.journey_desc": "Les étapes qui ont façonné ma façon de créer des produits numériques.",
      "home.designs_title": "Designs UI", "home.designs_desc": "Interfaces et expériences conçues pour le mobile et le web.",
      "home.remaining_projects": "Voir les autres projets", "home.view_project": "Voir le projet",
      "home.cv": "Télécharger le CV", "home.cv_soon": "CV bientôt disponible",
      "home.contact_title": "Un projet en tête ?", "home.contact_desc": "Transformons-le en produit numérique réel. Contactez-moi pour en discuter.",
      "projects.title": "Projets", "projects.desc": "Une collection de projets web, applications, logiciels et automatisation.",
      "projects.filter_all": "Tous", "projects.filter_web": "Web", "projects.filter_mobile": "Mobile",
      "projects.filter_software": "Logiciels", "projects.filter_automation": "Automatisation",
      "projects.view": "Voir les détails", "projects.empty": "Aucun projet dans cette catégorie pour le moment.",
      "projects.total": "projets au total",
      "project.problem": "Le problème", "project.solution": "La solution", "project.role": "Mon rôle",
      "project.features": "Fonctionnalités", "project.results": "Résultats", "project.tech": "Technologies utilisées",
      "project.gallery": "Galerie", "project.links": "Liens", "project.live": "Aperçu en direct",
      "project.github": "Code sur GitHub", "project.back": "Retour aux projets",
      "project.not_found": "Projet introuvable", "project.not_found_desc": "Le lien est peut-être incorrect ou le projet a été supprimé.",
      "project.read_details": "Lire les détails", "project.download": "Télécharger", "project.video": "Vidéo",
      "project.coming_soon": "Bientôt", "project.video_soon": "La vidéo de ce projet sera ajoutée depuis l'administration.",
      "services.title": "Services", "services.desc": "Des services pour une présence numérique forte et des solutions pratiques.",
      "tech.title": "Technologies", "tech.desc": "Technologies et outils que j'utilise pour transformer les idées en produits réels.",
      "tech.frontend": "Frontend", "tech.backend": "Backend", "tech.mobile_data": "Mobile & données",
      "tech.tools_design": "Outils & design", "tech.other": "Autres",
      "tech.frontend_desc": "Interfaces rapides et responsives avec une expérience claire.",
      "tech.backend_desc": "Serveurs, API et bases de données fiables.",
      "tech.mobile_data_desc": "Applications mobiles et données organisées et évolutives.",
      "tech.tools_design_desc": "Outils de travail et de design pour une livraison soignée.",
      "tech.other_desc": "Technologies supplémentaires selon les besoins du projet.",
      "designs.title": "Designs UI", "designs.desc": "Une sélection d'interfaces et d'expériences que j'ai conçues.",
      "designs.empty": "Aucun design pour le moment.",
      "studio.title": "Red1 Studio", "studio.desc": "Un studio spécialisé dans les solutions numériques.",
      "studio.about_title": "À propos du studio",
      "studio.about_body": "Red1 Studio est le studio à travers lequel je crée des solutions numériques pour des clients et des produits personnels, avec une identité visuelle forte et une expérience réfléchie.",
      "studio.vision_title": "Vision", "studio.vision_body": "Créer des produits numériques alliant simplicité, performance et identité visuelle forte.",
      "studio.values_title": "Ce qui nous distingue", "studio.value1_t": "La qualité d'abord",
      "studio.value1_d": "Attention aux détails, du design au code.", "studio.value2_t": "Simplicité & clarté",
      "studio.value2_d": "Des solutions faciles à utiliser, sans complexité inutile.",
      "studio.value3_t": "Un vrai partenariat", "studio.value3_d": "Je traite votre projet comme le mien.",
      "experience.title": "Expérience", "experience.desc": "Le parcours qui a façonné ma façon de travailler aujourd'hui.",
      "contact.title": "Me contacter", "contact.desc": "Un projet ou une idée ? Écrivez-moi, je vous répondrai bientôt.",
      "contact.form_title": "Envoyer un message", "contact.form_desc": "Remplissez le formulaire, je recevrai votre message dans mon tableau de bord.",
      "contact.name": "Nom complet", "contact.email": "Adresse e-mail", "contact.phone": "Téléphone (optionnel)",
      "contact.subject": "Sujet", "contact.message": "Votre message", "contact.send": "Envoyer le message",
      "contact.sending": "Envoi...", "contact.success": "Message envoyé. Je vous répondrai bientôt.",
      "contact.error": "Une erreur est survenue. Réessayez ou contactez-moi via WhatsApp.",
      "contact.info_title": "Coordonnées", "contact.info_desc": "Vous pouvez me contacter directement via ces canaux.",
      "contact.whatsapp": "WhatsApp", "contact.email_label": "E-mail", "contact.location": "Localisation",
      "contact.location_value": "Algérie", "contact.socials": "Suivez-moi", "contact.whatsapp_cta": "Discuter sur WhatsApp",
      "footer.rights": "Tous droits réservés.", "footer.built": "Conçu & développé avec", "footer.quick": "Liens rapides",
      "footer.contact_col": "Contact", "footer.pages": "Pages", "footer.admin": "Administration",
      "common.loading": "Chargement...", "common.see_more": "Voir plus", "common.back_home": "Retour à l'accueil",
      "common.skip": "Passer"
    }
  };

  function normalizeLang(l) {
    if (!l) return "en";
    l = l.toLowerCase();
    if (l.startsWith("ar")) return "ar";
    if (l.startsWith("fr")) return "fr";
    return "en";
  }

  const I18n = {
    lang: "en",
    dict: DICT,
    init() {
      const saved = localStorage.getItem("r1_lang");
      const browser = normalizeLang(navigator.language || (navigator.languages && navigator.languages[0]));
      const pick = saved ? normalizeLang(saved) : "ar";
      this.lang = pick;
      this.apply();
    },
    t(key) {
      return (this.dict[this.lang] && this.dict[this.lang][key]) || (this.dict.en && this.dict.en[key]) || key;
    },
    setLang(lang) {
      this.lang = normalizeLang(lang);
      localStorage.setItem("r1_lang", this.lang);
      this.apply();
      document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: this.lang } }));
    },
    toggle() {
      const order = ["ar", "en", "fr"];
      this.setLang(order[(order.indexOf(this.lang) + 1) % order.length]);
    },
    apply() {
      const html = document.documentElement;
      html.lang = this.lang;
      html.dir = this.lang === "ar" ? "rtl" : "ltr";
      html.classList.toggle("lang-ar", this.lang === "ar");
      html.classList.toggle("lang-en", this.lang === "en");
      html.classList.toggle("lang-fr", this.lang === "fr");
      document.body && document.body.classList.toggle("font-arabic", this.lang === "ar");

      document.querySelectorAll("[data-i18n]").forEach(el => {
        const k = el.getAttribute("data-i18n");
        const attr = el.getAttribute("data-i18n-attr");
        const val = this.t(k);
        if (attr) el.setAttribute(attr, val);
        else el.textContent = val;
      });
      document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        el.placeholder = this.t(el.getAttribute("data-i18n-placeholder"));
      });
      // single toggle button label shows the OTHER language
      document.querySelectorAll("[data-lang-toggle]").forEach(btn => {
        const label = btn.querySelector("[data-lang-label]");
        const order = ["ar", "en", "fr"];
        const next = order[(order.indexOf(this.lang) + 1) % order.length].toUpperCase();
        if (label) label.textContent = next;
        else btn.textContent = next;
        btn.setAttribute("aria-label", "Switch language / تغيير اللغة / Changer de langue");
        btn.setAttribute("title", next);
      });
      // legacy multi-buttons support
      document.querySelectorAll(".lang-switch button[data-lang]").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.lang === this.lang);
      });
    },
    pick(obj) {
      if (!obj) return "";
      if (typeof obj === "string") return obj;
      return obj[this.lang] || obj.en || obj.fr || obj.ar || "";
    },
    pickArray(obj) {
      if (!obj) return [];
      if (Array.isArray(obj)) return obj;
      const v = obj[this.lang] || obj.en || obj.fr || obj.ar;
      if (Array.isArray(v)) return v;
      if (typeof v === "string") return v.split("\n").map(s => s.trim()).filter(Boolean);
      return [];
    },
  };

  window.I18n = I18n;
})();
