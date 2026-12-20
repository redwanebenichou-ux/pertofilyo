/* Default local content.
 * The live site reads from Supabase when configured.
 * If Supabase is not configured yet, this file is used as fallback so the site works out of the box.
 */
window.DEFAULT_DATA = {
  settings: {
    accent_color: "#D1001F",
    accent_color_2: "#FF2A3D",
    theme_default: "dark",
    logo_url: "assets/images/logo.png",
    profile_image_url: "assets/images/logo.png", /* replace from admin with your personal photo */
    cv_url: "",
    email: "contact@red1studio.com",
    whatsapp: "",
    github: "https://github.com/redwanebenichou-ux",
    linkedin: "",
    facebook: "",
    instagram: "",
    x_url: "",
    formspree_id: "",
    default_currency: "DZD",
    invoice_prefix: "INV",
    tax_default_percent: 0,
    hero_cta_primary: { ar: "ابدأ محادثة", en: "Start a chat" },
    hero_cta_secondary: { ar: "شاهد أعمالي", en: "See my work" },
    site_name: { ar: "رضوان بن يشو", en: "Redouane Benichou", fr: "Redouane Benichou" },
    owner_name: "Redouane Benichou",
    studio_name: "Red1 Studio",
    tagline: {
      ar: "مطور برمجيات ومؤسس Red1 Studio. أحول الأفكار إلى منتجات رقمية أنيقة وعملية.",
      en: "Software developer and founder of Red1 Studio. I turn ideas into elegant, high-performing digital products.",
      fr: "Développeur logiciel et fondateur de Red1 Studio. Je transforme les idées en produits numériques élégants et performants."
    }
  },

  about: {
    title: { ar: "نبذة عني", en: "About Me" },
    subtitle: {
      ar: "مطور شغوف ببناء حلول رقمية تصنع فرقًا حقيقيًا.",
      en: "A developer passionate about building digital solutions that make a difference."
    },
    body: {
      ar: "أنا رضوان بن يشو، مطور برمجيات ومؤسس Red1 Studio. أنا من ولاية تلمسان وعمري 24 سنة. أعمل على تصميم وتطوير المواقع والتطبيقات والبرمجيات مع تركيز على الجودة والبساطة وتجربة المستخدم. أحب تحويل المشاكل المعقدة إلى منتجات واضحة ومفيدة.",
      en: "I'm Redouane Benichou, a software developer and founder of Red1 Studio. I'm from Tlemcen Province and I'm 24 years old. I design and build websites, apps, and business software with a focus on quality, simplicity, and user experience. I enjoy turning complex problems into clear, useful products.",
      fr: "Je suis Redouane Benichou, développeur logiciel et fondateur de Red1 Studio. Je suis originaire de la wilaya de Tlemcen et j'ai 24 ans. Je conçois et développe des sites web, des applications et des logiciels métiers avec un souci de qualité, de simplicité et d'expérience utilisateur."
    },
    highlights: [
      { value: "10+", label: { ar: "مشاريع منجزة", en: "Projects delivered" } },
      { value: "3+", label: { ar: "سنوات خبرة", en: "Years of experience" } },
      { value: "100%", label: { ar: "اهتمام بالتفاصيل", en: "Attention to detail" } }
    ]
  },

  services: [
    { id: "svc-1", icon: "code", title: { ar: "تطوير المواقع", en: "Web Development" }, description: { ar: "مواقع عصرية سريعة ومتجاوبة تعكس هويتك وتحقق أهدافك.", en: "Modern, fast, responsive websites that reflect your brand and achieve your goals." } },
    { id: "svc-2", icon: "smartphone", title: { ar: "تطوير التطبيقات", en: "App Development" }, description: { ar: "تطبيقات عملية بتجربة استخدام سلسة وأداء موثوق.", en: "Practical apps with smooth UX and reliable performance." } },
    { id: "svc-3", icon: "layers", title: { ar: "برمجيات الأعمال", en: "Business Software" }, description: { ar: "حلول مخصصة لإدارة العمل والمبيعات والمخزون بكفاءة.", en: "Custom solutions to manage operations, sales, and inventory efficiently." } },
    { id: "svc-4", icon: "bot", title: { ar: "الأتمتة والبوتات", en: "Automation & Bots" }, description: { ar: "أتمتة المهام المتكررة وبناء بوتات ذكية توفر الوقت والجهد.", en: "Automate repetitive tasks and build smart bots that save time and effort." } }
  ],

  technologies: [
    { id: "t1", name: "HTML5", category: "Frontend" },
    { id: "t2", name: "CSS3", category: "Frontend" },
    { id: "t3", name: "JavaScript", category: "Frontend" },
    { id: "t4", name: "React", category: "Frontend" },
    { id: "t5", name: "Node.js", category: "Backend" },
    { id: "t6", name: "Python", category: "Backend" },
    { id: "t7", name: "Supabase", category: "Backend" },
    { id: "t8", name: "PostgreSQL", category: "Database" },
    { id: "t9", name: "Flutter", category: "Mobile" },
    { id: "t10", name: "Git", category: "Tools" },
    { id: "t11", name: "Figma", category: "Design" },
    { id: "t12", name: "REST APIs", category: "Backend" }
  ],

  experiences: [
    { id: "e1", year: "2024 — Present", title: { ar: "مؤسس ومطور برمجيات", en: "Founder & Software Developer" }, place: { ar: "Red1 Studio", en: "Red1 Studio" }, description: { ar: "تأسيس ستوديو متخصص في تطوير الحلول الرقمية وبناء منتجات للعملاء.", en: "Founded a studio focused on building digital solutions and client products." } },
    { id: "e2", year: "2023 — Present", title: { ar: "مطور مستقل", en: "Freelance Developer" }, place: { ar: "عمل حر", en: "Freelance" }, description: { ar: "تطوير مواقع وتطبيقات وبرمجيات مخصصة لعملاء من مجالات مختلفة.", en: "Built custom websites, apps, and software for clients across different domains." } }
  ],

  projects: [
    { id: "p1", slug: "sahati-health-app", is_completed: true, featured: true, sort_order: 1, category: "mobile", type: "mobile", project_type: "mvp", cover_images: ["https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&q=80"], cover_display_mode: "phone", logo: "", image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&q=80", gallery: [], live_url: "", github_url: "", download_url: "", video_url: "", tech: ["Flutter", "Supabase", "UI/UX"], title: { ar: "Sahati — تطبيق صحة", en: "Sahati — Health Application" }, summary: { ar: "تطبيق صحي يساعد المستخدمين على متابعة حالتهم الصحية وإدارة المواعيد.", en: "A health app that helps users track wellness and manage appointments." }, problem: { ar: "صعوبة متابعة المعلومات الصحية والمواعيد في مكان واحد.", en: "Difficulty tracking health information and appointments in one place." }, solution: { ar: "تطبيق بسيط يجمع متابعة الصحة، التذكيرات، وإدارة المواعيد في تجربة واحدة.", en: "A simple app combining health tracking, reminders, and appointment management in one experience." }, role: { ar: "تصميم وتطوير التطبيق بالكامل.", en: "End-to-end design and development." }, features: { ar: ["متابعة المؤشرات الصحية", "إدارة المواعيد", "تذكيرات ذكية", "واجهة سهلة الاستخدام"], en: ["Health metrics tracking", "Appointment management", "Smart reminders", "User-friendly interface"] }, results: { ar: "تجربة استخدام سلسة ومركزية لإدارة الصحة الشخصية.", en: "A smooth, centralized experience for personal health management." } },
    { id: "p2", slug: "dar-el-khamasa-ecommerce", is_completed: true, featured: true, sort_order: 2, category: "web", type: "web", project_type: "full", cover_images: ["https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&q=80"], cover_display_mode: "laptop", logo: "", image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&q=80", gallery: [], live_url: "", github_url: "", download_url: "", video_url: "", tech: ["HTML", "CSS", "JavaScript", "E-commerce"], title: { ar: "Dar El Khamasa — متجر إلكتروني", en: "Dar El Khamasa — E-commerce Platform" }, summary: { ar: "منصة تجارة إلكترونية عصرية لعرض المنتجات وإدارة الطلبات.", en: "A modern e-commerce platform for showcasing products and managing orders." }, problem: { ar: "الحاجة إلى حضور رقمي احترافي لعرض المنتجات واستقبال الطلبات.", en: "Need for a professional digital presence to showcase products and receive orders." }, solution: { ar: "متجر إلكتروني سريع ومتجاوب مع تجربة شراء واضحة.", en: "A fast, responsive online store with a clear buying experience." }, role: { ar: "تطوير الواجهة وتجربة المستخدم.", en: "Frontend development and UX." }, features: { ar: ["عرض منتجات جذاب", "سلة وطلب سهل", "تصميم متجاوب", "أداء سريع"], en: ["Attractive product catalog", "Easy cart and ordering", "Responsive design", "Fast performance"] }, results: { ar: "تحسين الحضور الرقمي وتسهيل عملية الطلب على العملاء.", en: "Improved digital presence and simplified ordering process." } },
    { id: "p3", slug: "grobox-business-software", is_completed: true, featured: true, sort_order: 3, category: "software", type: "web", project_type: "full", cover_images: ["https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80"], cover_display_mode: "laptop", logo: "", image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80", gallery: [], live_url: "", github_url: "", download_url: "", video_url: "", tech: ["Python", "Database", "Desktop"], title: { ar: "Grobox — برنامج إدارة الأعمال", en: "Grobox — Business Software" }, summary: { ar: "برنامج لإدارة العمليات التجارية والمخزون والتقارير.", en: "Software for managing business operations, inventory, and reporting." }, problem: { ar: "إدارة العمليات يدويًا تسببت في أخطاء وضياع الوقت.", en: "Manual operations caused errors and wasted time." }, solution: { ar: "نظام مركزي لإدارة المخزون والعمليات مع تقارير واضحة.", en: "A centralized system for inventory and operations with clear reporting." }, role: { ar: "تحليل المتطلبات وتطوير النظام.", en: "Requirements analysis and system development." }, features: { ar: ["إدارة المخزون", "تقارير وإحصائيات", "واجهة عملية", "إدارة العمليات"], en: ["Inventory management", "Reports and analytics", "Practical interface", "Operations management"] }, results: { ar: "تنظيم أفضل للعمل وتقليل الأخطاء اليومية.", en: "Better organization and fewer daily errors." } },
    { id: "p4", slug: "center-leylux-bots", is_completed: true, featured: false, sort_order: 4, category: "automation", type: "web", project_type: "prototype", cover_images: ["https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=1200&q=80"], cover_display_mode: "both", logo: "", image: "https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=1200&q=80", gallery: [], live_url: "", github_url: "", download_url: "", video_url: "", tech: ["Python", "Bots", "Automation", "APIs"], title: { ar: "Center Leylux — بوتات وأتمتة", en: "Center Leylux — Bots & Automation" }, summary: { ar: "حلول أتمتة وبوتات لتسريع المهام وتحسين التواصل.", en: "Automation and bot solutions to speed up tasks and improve communication." }, problem: { ar: "مهام متكررة تستهلك وقت الفريق.", en: "Repetitive tasks were consuming team time." }, solution: { ar: "بوتات وأتمتة مخصصة للتعامل مع المهام المتكررة تلقائيًا.", en: "Custom bots and automations to handle repetitive tasks automatically." }, role: { ar: "تصميم وبناء أنظمة الأتمتة.", en: "Design and build of automation systems." }, features: { ar: ["ردود تلقائية", "تكامل مع خدمات", "توفير الوقت", "تشغيل مستقر"], en: ["Automated replies", "Service integrations", "Time saving", "Stable operation"] }, results: { ar: "تقليل الجهد اليدوي وتسريع الاستجابة.", en: "Reduced manual effort and faster response times." } },
    { id: "p5", slug: "supermarket-pos", is_completed: true, featured: false, sort_order: 5, category: "software", type: "web", project_type: "full", cover_images: ["https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1?w=1200&q=80"], cover_display_mode: "laptop", logo: "", image: "https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1?w=1200&q=80", gallery: [], live_url: "", github_url: "", download_url: "", video_url: "", tech: ["Desktop", "Database", "POS"], title: { ar: "Supermarket POS — برنامج نقطة بيع", en: "Supermarket POS — Desktop Software" }, summary: { ar: "نظام نقطة بيع لسطح المكتب لإدارة المبيعات والمخزون.", en: "A desktop POS system for managing sales and inventory." }, problem: { ar: "الحاجة إلى نظام سريع وموثوق لإدارة عمليات البيع اليومية.", en: "Need for a fast, reliable system to manage daily sales operations." }, solution: { ar: "برنامج POS سهل الاستخدام مع إدارة منتجات ومبيعات وتقارير.", en: "An easy-to-use POS with product, sales, and reporting management." }, role: { ar: "تطوير البرنامج وقاعدة البيانات.", en: "Software and database development." }, features: { ar: ["إدارة المبيعات", "إدارة المنتجات والمخزون", "فواتير سريعة", "تقارير يومية"], en: ["Sales management", "Products and inventory", "Fast billing", "Daily reports"] }, results: { ar: "تسريع عمليات البيع وتنظيم المخزون.", en: "Faster checkout and better inventory organization." } }
  ],

  designs: [
    { id: "d1", title: { ar: "تصميم واجهة تطبيق", en: "Mobile App UI" }, image: "https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=1200&q=80", category: "mobile", description: { ar: "تصميم واجهة تطبيق حديث وبسيط.", en: "A clean modern mobile app interface design." } },
    { id: "d2", title: { ar: "تصميم لوحة تحكم", en: "Dashboard UI" }, image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80", category: "web", description: { ar: "لوحة تحكم واضحة وسهلة القراءة.", en: "A clear, readable dashboard interface." } }
  ]
};
