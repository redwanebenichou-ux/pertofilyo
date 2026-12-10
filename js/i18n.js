/* ==========================================
   i18n (AR/EN toggle) + RTL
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
      "hero.years_old": "سنة",
      "hero.last_update": "آخر تحديث",
      "tech.group_frontend": "واجهات أمامية",
      "tech.group_frontend_desc": "بناء واجهات سريعة ومتجاوبة مع حركات سلسة.",
      "tech.group_backend": "الخلفية والأنظمة",
      "tech.group_backend_desc": "تصميم واجهات برمجية REST وأنظمة مصادقة ونماذج بيانات فعالة.",
      "tech.group_database": "قواعد البيانات والسحابة",
      "tech.group_database_desc": "إدارة التخزين وتصميم المخططات وقواعد البيانات السحابية.",
      "tech.group_design": "التصميم وسير العمل",
      "tech.group_design_desc": "نماذج أولية متكاملة وأنظمة تصميم وسير عمل فعال.",
      "designs.role": "الدور والمنهجية",
      "designs.target": "الجهة المستهدفة",
      "designs.explore": "استكشاف التصميم",
      "designs.presentation_mobile": "عرض موبايل",
      "designs.presentation_web": "عرض ويب وهوية",
      "designs.behance": "Behance",
      "designs.figma": "Figma",
      "designs.linkedin": "منشور LinkedIn",
      "project.business_personal": "مشروع شخصي",
      "project.business_startup": "مشروع ناشئ",
      "project.business_client": "مشروع عميل",
      "project.business_founder": "مؤسس",
      "project.desktop_preview": "معاينة سطح المكتب",
      "project.mobile_preview": "معاينة الموبايل",
      "project.business_type": "نوع المشروع",
      "experience.skills": "المهارات"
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
      "hero.years_old": "years old",
      "hero.last_update": "Last update",
      "tech.group_frontend": "Frontend Architecture",
      "tech.group_frontend_desc": "Building fast, accessible, responsive interfaces and fluid animations.",
      "tech.group_backend": "Backend & Systems",
      "tech.group_backend_desc": "Designing performant REST APIs, authentication flows, and data models.",
      "tech.group_database": "Databases & Cloud",
      "tech.group_database_desc": "Managing persistence, schema design, and cloud database instances.",
      "tech.group_design": "Product Design & Workflow",
      "tech.group_design_desc": "End-to-end prototyping, design systems, and efficient workflows.",
      "designs.role": "Role & Methodology",
      "designs.target": "Target Institution",
      "designs.explore": "Explore Design",
      "designs.presentation_mobile": "Mobile Presentation",
      "designs.presentation_web": "Web & Brand Presentation",
      "designs.behance": "Behance",
      "designs.figma": "Figma",
      "designs.linkedin": "LinkedIn Post",
      "project.business_personal": "Personal Project",
      "project.business_startup": "Startup Project",
      "project.business_client": "Client Project",
      "project.business_founder": "Founder",
      "project.desktop_preview": "Desktop Preview",
      "project.mobile_preview": "Mobile Preview",
      "project.business_type": "Project type",
      "experience.skills": "Skills"
    }
  };

  function normalizeLang(l) {
    if (!l) return "en";
    l = l.toLowerCase();
    if (l.startsWith("ar")) return "ar";
    // requested: toggle only AR/EN; default non-arabic browsers to EN
    return "en";
  }

  const I18n = {
    lang: "en",
    dict: DICT,
    init() {
      const saved = localStorage.getItem("r1_lang");
      const browser = normalizeLang(navigator.language || (navigator.languages && navigator.languages[0]));
      const pick = saved ? normalizeLang(saved) : browser;
      this.lang = pick === "ar" ? "ar" : "en";
      this.apply();
    },
    t(key) {
      return (this.dict[this.lang] && this.dict[this.lang][key]) || (this.dict.en && this.dict.en[key]) || key;
    },
    setLang(lang) {
      this.lang = normalizeLang(lang) === "ar" ? "ar" : "en";
      localStorage.setItem("r1_lang", this.lang);
      this.apply();
      document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: this.lang } }));
    },
    toggle() {
      this.setLang(this.lang === "ar" ? "en" : "ar");
    },
    apply() {
      const html = document.documentElement;
      html.lang = this.lang;
      html.dir = this.lang === "ar" ? "rtl" : "ltr";
      html.classList.toggle("lang-ar", this.lang === "ar");
      html.classList.toggle("lang-en", this.lang !== "ar");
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
        const next = this.lang === "ar" ? "EN" : "AR";
        if (label) label.textContent = next;
        else btn.textContent = next;
        btn.setAttribute("aria-label", this.lang === "ar" ? "Switch to English" : "التبديل إلى العربية");
        btn.setAttribute("title", this.lang === "ar" ? "English" : "العربية");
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
    }
  };

  window.I18n = I18n;
})();
