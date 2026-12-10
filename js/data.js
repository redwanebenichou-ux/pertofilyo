/* Default local content.
 * The live site reads from Supabase when configured.
 * If Supabase is not configured yet, this file is used as fallback so the site works out of the box.
 */
window.DEFAULT_DATA = {
  settings: {
    accent_color: "#D1001F",
    accent_color_2: "#FF2A3D",
    theme_default: "dark",
    logo_url: "assets/images/logo.webp",
    profile_image_url: "assets/images/profile.webp",
    cv_url: "",
    email: "contact@red1studio.com",
    whatsapp: "https://wa.me/213000000000",
    whatsapp_message: {
      en: "Hello Redouane! 👋 I visited your portfolio and I'm interested in connecting with you regarding a potential project, collaboration, or job opportunity.",
      ar: "مرحبًا رضوان! 👋 زرت موقعك وأنا مهتم بالتواصل معك بخصوص مشروع أو تعاون أو فرصة عمل محتملة."
    },
    github: "https://github.com/",
    linkedin: "https://www.linkedin.com/",
    facebook: "https://www.facebook.com/",
    instagram: "",
    x_url: "",
    behance: "",
    figma: "",
    city: { ar: "الجزائر", en: "Algeria" },
    age: "",
    last_update: "December 2026",
    formspree_id: "",
    hero_cta_primary: { ar: "ابدأ محادثة", en: "Start a chat" },
    hero_cta_secondary: { ar: "شاهد أعمالي", en: "See my work" },
    site_name: { ar: "رضوان بن يشو", en: "Redouane Benichou" },
    owner_name: "Redouane Benichou",
    studio_name: "Red1 Studio",
    tagline: {
      ar: "مطور برمجيات ومؤسس Red1 Studio. أحول الأفكار إلى منتجات رقمية أنيقة وعملية.",
      en: "Software developer and founder of Red1 Studio. I turn ideas into elegant, high-performing digital products."
    }
  },

  about: {
    title: { ar: "نبذة عني", en: "About Me" },
    subtitle: {
      ar: "مطور شغوف ببناء حلول رقمية تصنع فرقًا حقيقيًا.",
      en: "A developer passionate about building digital solutions that make a difference."
    },
    body: {
      ar: "أنا رضوان بن يشو، مطور برمجيات ومؤسس Red1 Studio. أعمل على تصميم وتطوير المواقع والتطبيقات والبرمجيات مع تركيز على الجودة والبساطة وتجربة المستخدم. أحب تحويل المشاكل المعقدة إلى منتجات واضحة ومفيدة.",
      en: "I'm Redouane Benichou, a software developer and founder of Red1 Studio. I design and build websites, apps, and business software with a focus on quality, simplicity, and user experience. I enjoy turning complex problems into clear, useful products."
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

  /* Tech stack grouped in 4 categories (like louci​f.me) — `category` is the group key */
  technologies: [
    /* Frontend Architecture */
    { id: "t1", name: "HTML5", category: "frontend", sort_order: 1 },
    { id: "t2", name: "CSS3", category: "frontend", sort_order: 2 },
    { id: "t3", name: "JavaScript", category: "frontend", sort_order: 3 },
    { id: "t4", name: "TypeScript", category: "frontend", sort_order: 4 },
    { id: "t5", name: "React", category: "frontend", sort_order: 5 },
    { id: "t6", name: "Next.js", category: "frontend", sort_order: 6 },
    { id: "t7", name: "Tailwind CSS", category: "frontend", sort_order: 7 },
    { id: "t8", name: "Flutter", category: "frontend", sort_order: 8 },
    /* Backend & Systems */
    { id: "t9", name: "Node.js", category: "backend", sort_order: 9 },
    { id: "t10", name: "Python", category: "backend", sort_order: 10 },
    { id: "t11", name: "REST APIs", category: "backend", sort_order: 11 },
    { id: "t12", name: "Supabase", category: "backend", sort_order: 12 },
    { id: "t13", name: "n8n / Automation", category: "backend", sort_order: 13 },
    /* Databases & Cloud */
    { id: "t14", name: "PostgreSQL", category: "database", sort_order: 14 },
    { id: "t15", name: "MySQL", category: "database", sort_order: 15 },
    { id: "t16", name: "MongoDB", category: "database", sort_order: 16 },
    { id: "t17", name: "Firebase", category: "database", sort_order: 17 },
    /* Product Design & Workflow */
    { id: "t18", name: "Figma", category: "design", sort_order: 18 },
    { id: "t19", name: "UI/UX Design", category: "design", sort_order: 19 },
    { id: "t20", name: "Git & GitHub", category: "design", sort_order: 20 },
    { id: "t21", name: "Postman", category: "design", sort_order: 21 },
    { id: "t22", name: "Linux / Shell", category: "design", sort_order: 22 }
  ],

  /* Journey: 7 milestones with skill tags (like louci​f.me) */
  experiences: [
    { id: "e1", year: "2022", sort_order: 1, title: { ar: "أساسيات البرمجة", en: "Programming Fundamentals" }, place: { ar: "بداية الرحلة", en: "The beginning" }, description: { ar: "بناء أساس قوي في البرمجة من خلال التفكير الخوارزمي وحل المشكلات ومفاهيم البرمجة كائنية التوجه.", en: "Building a strong foundation in programming through algorithmic thinking, problem-solving, and object-oriented programming concepts." }, tags: ["Algorithms", "Python", "OOP", "Problem Solving"] },
    { id: "e2", year: "2023", sort_order: 2, title: { ar: "مطور واجهات أمامية", en: "Front-End Developer" }, place: { ar: "عمل حر", en: "Freelance" }, description: { ar: "بناء واجهات متجاوبة وتفاعلية بمواصفات عصرية وأداء سريع.", en: "Building responsive and interactive user interfaces with modern standards and fast performance." }, tags: ["HTML", "CSS", "JavaScript", "React"] },
    { id: "e3", year: "2023 — 2024", sort_order: 3, title: { ar: "مصمم UI/UX", en: "UI/UX Designer" }, place: { ar: "Red1 Studio", en: "Red1 Studio" }, description: { ar: "تصميم تجارب مستخدم بديهية وواجهات رقمية عصرية مع أنظمة تصميم متكاملة.", en: "Designing intuitive user experiences and modern digital interfaces with complete design systems." }, tags: ["Figma", "UI Design", "UX Design", "Prototyping", "Design Systems"] },
    { id: "e4", year: "2024", sort_order: 4, title: { ar: "هاكاثونات وتطوير MVP", en: "Hackathons & MVP Development" }, place: { ar: "مجتمع المطورين", en: "Developer Community" }, description: { ar: "التعاون مع فرق لتطوير أفكار مبتكرة وبناء نماذج أولية عملية في وقت قياسي.", en: "Collaborating with teams to develop innovative ideas and build functional MVPs in record time." }, tags: ["Hackathons", "Teamwork", "MVP Development", "Rapid Prototyping"] },
    { id: "e5", year: "2024 — 2025", sort_order: 5, title: { ar: "مطور Full-Stack", en: "Full-Stack Developer" }, place: { ar: "مشاريع عملاء", en: "Client Projects" }, description: { ar: "تطوير تطبيقات ويب متكاملة من الواجهة إلى قاعدة البيانات والخادم.", en: "Developing complete web applications from frontend to database and server." }, tags: ["Node.js", "REST APIs", "PostgreSQL", "Supabase"] },
    { id: "e6", year: "2025", sort_order: 6, title: { ar: "برمجيات الأعمال والأتمتة", en: "Business Software & Automation" }, place: { ar: "Red1 Studio", en: "Red1 Studio" }, description: { ar: "بناء أنظمة إدارة أعمال وبوتات أتمتة توفر الوقت وتقلل الأخطاء اليدوية.", en: "Building business management systems and automation bots that save time and reduce manual errors." }, tags: ["Python", "Bots", "Automation", "APIs", "POS Systems"] },
    { id: "e7", year: "2025 — Present", sort_order: 7, title: { ar: "مؤسس Red1 Studio", en: "Founder of Red1 Studio" }, place: { ar: "Red1 Studio", en: "Red1 Studio" }, description: { ar: "تأسيس وتطوير استوديو متخصص في بناء الحلول الرقمية للعملاء والمشاريع الخاصة — من الفكرة إلى المنتج.", en: "Founding and growing a studio specialized in building digital solutions for clients and personal products — from idea to product." }, tags: ["Entrepreneurship", "Product Development", "Team Leadership", "Client Work"] }
  ],

  projects: [
    { id: "p1", slug: "sahati-health-app", featured: true, sort_order: 1, category: "mobile", type: "mobile", business_type: "personal", image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&q=80", desktop_image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&q=80", mobile_image: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80", gallery: [], live_url: "", github_url: "", tech: ["Flutter", "Supabase", "UI/UX"], title: { ar: "Sahati — تطبيق صحة", en: "Sahati — Health Application" }, summary: { ar: "تطبيق صحي يساعد المستخدمين على متابعة حالتهم الصحية وإدارة المواعيد.", en: "A health app that helps users track wellness and manage appointments." }, problem: { ar: "صعوبة متابعة المعلومات الصحية والمواعيد في مكان واحد.", en: "Difficulty tracking health information and appointments in one place." }, solution: { ar: "تطبيق بسيط يجمع متابعة الصحة، التذكيرات، وإدارة المواعيد في تجربة واحدة.", en: "A simple app combining health tracking, reminders, and appointment management in one experience." }, role: { ar: "تصميم وتطوير التطبيق بالكامل.", en: "End-to-end design and development." }, features: { ar: ["متابعة المؤشرات الصحية", "إدارة المواعيد", "تذكيرات ذكية", "واجهة سهلة الاستخدام"], en: ["Health metrics tracking", "Appointment management", "Smart reminders", "User-friendly interface"] }, results: { ar: "تجربة استخدام سلسة ومركزية لإدارة الصحة الشخصية.", en: "A smooth, centralized experience for personal health management." } },
    { id: "p2", slug: "dar-el-khamasa-ecommerce", featured: true, sort_order: 2, category: "web", type: "web", business_type: "client", image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&q=80", desktop_image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&q=80", mobile_image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80", gallery: [], live_url: "", github_url: "", tech: ["HTML", "CSS", "JavaScript", "E-commerce"], title: { ar: "Dar El Khamasa — متجر إلكتروني", en: "Dar El Khamasa — E-commerce Platform" }, summary: { ar: "منصة تجارة إلكترونية عصرية لعرض المنتجات وإدارة الطلبات.", en: "A modern e-commerce platform for showcasing products and managing orders." }, problem: { ar: "الحاجة إلى حضور رقمي احترافي لعرض المنتجات واستقبال الطلبات.", en: "Need for a professional digital presence to showcase products and receive orders." }, solution: { ar: "متجر إلكتروني سريع ومتجاوب مع تجربة شراء واضحة.", en: "A fast, responsive online store with a clear buying experience." }, role: { ar: "تطوير الواجهة وتجربة المستخدم.", en: "Frontend development and UX." }, features: { ar: ["عرض منتجات جذاب", "سلة وطلب سهل", "تصميم متجاوب", "أداء سريع"], en: ["Attractive product catalog", "Easy cart and ordering", "Responsive design", "Fast performance"] }, results: { ar: "تحسين الحضور الرقمي وتسهيل عملية الطلب على العملاء.", en: "Improved digital presence and simplified ordering process." } },
    { id: "p3", slug: "grobox-business-software", featured: true, sort_order: 3, category: "software", type: "web", business_type: "client", image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80", desktop_image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80", mobile_image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80", gallery: [], live_url: "", github_url: "", tech: ["Python", "Database", "Desktop"], title: { ar: "Grobox — برنامج إدارة الأعمال", en: "Grobox — Business Software" }, summary: { ar: "برنامج لإدارة العمليات التجارية والمخزون والتقارير.", en: "Software for managing business operations, inventory, and reporting." }, problem: { ar: "إدارة العمليات يدويًا تسببت في أخطاء وضياع الوقت.", en: "Manual operations caused errors and wasted time." }, solution: { ar: "نظام مركزي لإدارة المخزون والعمليات مع تقارير واضحة.", en: "A centralized system for inventory and operations with clear reporting." }, role: { ar: "تحليل المتطلبات وتطوير النظام.", en: "Requirements analysis and system development." }, features: { ar: ["إدارة المخزون", "تقارير وإحصائيات", "واجهة عملية", "إدارة العمليات"], en: ["Inventory management", "Reports and analytics", "Practical interface", "Operations management"] }, results: { ar: "تنظيم أفضل للعمل وتقليل الأخطاء اليومية.", en: "Better organization and fewer daily errors." } },
    { id: "p4", slug: "center-leylux-bots", featured: false, sort_order: 4, category: "automation", type: "web", business_type: "startup", image: "https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=1200&q=80", desktop_image: "https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=1200&q=80", mobile_image: "https://images.unsplash.com/photo-1531746790731-6c087fecd65a?w=800&q=80", gallery: [], live_url: "", github_url: "", tech: ["Python", "Bots", "Automation", "APIs"], title: { ar: "Center Leylux — بوتات وأتمتة", en: "Center Leylux — Bots & Automation" }, summary: { ar: "حلول أتمتة وبوتات لتسريع المهام وتحسين التواصل.", en: "Automation and bot solutions to speed up tasks and improve communication." }, problem: { ar: "مهام متكررة تستهلك وقت الفريق.", en: "Repetitive tasks were consuming team time." }, solution: { ar: "بوتات وأتمتة مخصصة للتعامل مع المهام المتكررة تلقائيًا.", en: "Custom bots and automations to handle repetitive tasks automatically." }, role: { ar: "تصميم وبناء أنظمة الأتمتة.", en: "Design and build of automation systems." }, features: { ar: ["ردود تلقائية", "تكامل مع خدمات", "توفير الوقت", "تشغيل مستقر"], en: ["Automated replies", "Service integrations", "Time saving", "Stable operation"] }, results: { ar: "تقليل الجهد اليدوي وتسريع الاستجابة.", en: "Reduced manual effort and faster response times." } },
    { id: "p5", slug: "supermarket-pos", featured: false, sort_order: 5, category: "software", type: "web", business_type: "client", image: "https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1?w=1200&q=80", desktop_image: "https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1?w=1200&q=80", mobile_image: "https://images.unsplash.com/photo-1556742502-ec7c0e9f34b1?w=800&q=80", gallery: [], live_url: "", github_url: "", tech: ["Desktop", "Database", "POS"], title: { ar: "Supermarket POS — برنامج نقطة بيع", en: "Supermarket POS — Desktop Software" }, summary: { ar: "نظام نقطة بيع لسطح المكتب لإدارة المبيعات والمخزون.", en: "A desktop POS system for managing sales and inventory." }, problem: { ar: "الحاجة إلى نظام سريع وموثوق لإدارة عمليات البيع اليومية.", en: "Need for a fast, reliable system to manage daily sales operations." }, solution: { ar: "برنامج POS سهل الاستخدام مع إدارة منتجات ومبيعات وتقارير.", en: "An easy-to-use POS with product, sales, and reporting management." }, role: { ar: "تطوير البرنامج وقاعدة البيانات.", en: "Software and database development." }, features: { ar: ["إدارة المبيعات", "إدارة المنتجات والمخزون", "فواتير سريعة", "تقارير يومية"], en: ["Sales management", "Products and inventory", "Fast billing", "Daily reports"] }, results: { ar: "تسريع عمليات البيع وتنظيم المخزون.", en: "Faster checkout and better inventory organization." } }
  ],

  /* UI/UX Case Studies: Role + Target + Behance/Figma (like louci​f.me) */
  designs: [
    { id: "d1", sort_order: 1, presentation: "mobile", title: { ar: "واجهة تطبيق موبايل", en: "Mobile App UI" }, image: "https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=1200&q=80", image_left: "https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=800&q=80", image_center: "https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=800&q=80", image_right: "https://images.unsplash.com/photo-1616469829581-73993eb86b02?w=800&q=80", category: "mobile", description: { ar: "تصميم واجهة تطبيق حديث وبسيط مع تجربة استخدام سلسة.", en: "A clean modern mobile app interface design with a smooth user experience." }, role: { ar: "مصمم UI/UX · Auto Layout & Tokens", en: "UI/UX Designer · Auto Layout & Tokens" }, target: { ar: "منظومة التطبيقات الجزائرية", en: "Algerian App Ecosystem" }, behance_url: "", figma_url: "", linkedin_url: "" },
    { id: "d2", sort_order: 2, presentation: "web", title: { ar: "تصميم لوحة تحكم", en: "Dashboard UI" }, image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&q=80", image_left: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80", image_center: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80", image_right: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80", category: "web", description: { ar: "لوحة تحكم واضحة وسهلة القراءة مع نظام تصميم متكامل.", en: "A clear, readable dashboard interface with a complete design system." }, role: { ar: "مصمم UI/UX · Design Systems", en: "UI/UX Designer · Design Systems" }, target: { ar: "قطاع برمجيات الأعمال", en: "Business Software Sector" }, behance_url: "", figma_url: "", linkedin_url: "" },
    { id: "d3", sort_order: 3, presentation: "mobile", title: { ar: "تصميم متجر إلكتروني", en: "E-commerce App Design" }, image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&q=80", image_left: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80", image_center: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80", image_right: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80", category: "mobile", description: { ar: "تصميم تطبيق متجر مع تجربة شراء واضحة وسريعة.", en: "E-commerce app design with a clear, fast buying experience." }, role: { ar: "مصمم UI/UX · Prototyping", en: "UI/UX Designer · Prototyping" }, target: { ar: "التجارة الإلكترونية الجزائرية", en: "Algerian E-commerce" }, behance_url: "", figma_url: "", linkedin_url: "" },
    { id: "d4", sort_order: 4, presentation: "web", title: { ar: "تصميم موقع تعريفي", en: "Brand Website Design" }, image: "https://images.unsplash.com/photo-1547658719-da2b51169166?w=1200&q=80", image_left: "https://images.unsplash.com/photo-1547658719-da2b51169166?w=800&q=80", image_center: "https://images.unsplash.com/photo-1547658719-da2b51169166?w=800&q=80", image_right: "https://images.unsplash.com/photo-1547658719-da2b51169166?w=800&q=80", category: "web", description: { ar: "تصميم موقع تعريفي بهوية بصرية قوية وتجربة تصفح سلسة.", en: "Brand website design with strong visual identity and smooth browsing experience." }, role: { ar: "مصمم UI/UX · Brand Identity", en: "UI/UX Designer · Brand Identity" }, target: { ar: "الشركات الناشئة والعلامات التجارية", en: "Startups & Brands" }, behance_url: "", figma_url: "", linkedin_url: "" }
  ]
};
