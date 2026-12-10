/* ==========================================
   Theme + Main UI behavior
   ========================================== */
(function () {
  const Theme = {
    init(defaultTheme) {
      const saved = localStorage.getItem("r1_theme");
      const theme = saved || defaultTheme || "dark";
      this.apply(theme);
    },
    apply(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem("r1_theme", theme);
      const icon = document.getElementById("themeIcon");
      if (icon) {
        icon.innerHTML = theme === "dark"
          ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'
          : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
      }
    },
    toggle() {
      const cur = document.documentElement.getAttribute("data-theme") || "dark";
      this.apply(cur === "dark" ? "light" : "dark");
    }
  };
  window.Theme = Theme;

  function handleHeader() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function setupMobileMenu() {
    const toggle = document.getElementById("mobileToggle");
    const menu = document.getElementById("mobileMenu");
    if (!toggle || !menu) return;
    toggle.addEventListener("click", () => {
      menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", menu.classList.contains("open") ? "true" : "false");
    });
    menu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => menu.classList.remove("open")));
    document.addEventListener("click", (e) => {
      if (!menu.classList.contains("open")) return;
      if (toggle.contains(e.target) || menu.contains(e.target)) return;
      menu.classList.remove("open");
    });
  }

  function setActiveNav() {
    const path = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    document.querySelectorAll("[data-nav]").forEach(a => {
      const href = (a.getAttribute("href") || "").toLowerCase();
      const match = href === path || (path === "" && href === "index.html");
      a.classList.toggle("active", match);
    });
  }

  function setupReveal() {
    const items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach(el => el.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(el => io.observe(el));
  }

  function setupLangSwitchers() {
    document.querySelectorAll("[data-lang-toggle]").forEach(btn => {
      btn.addEventListener("click", () => I18n.toggle());
    });
    // legacy
    document.querySelectorAll(".lang-switch button[data-lang]").forEach(btn => {
      btn.addEventListener("click", () => I18n.setLang(btn.dataset.lang));
    });
  }

  function setupAnchorOffset() {
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        if (!id || id === "#") return;
        const el = document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        const top = el.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top, behavior: "smooth" });
      });
    });
  }

  function setYear() {
    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
  }

  function applyAccent(color) {
    if (!color) return;
    const root = document.documentElement;
    root.style.setProperty("--accent", color);
    try {
      const c = color.replace("#", "");
      const r = parseInt(c.substring(0,2),16), g = parseInt(c.substring(2,4),16), b = parseInt(c.substring(4,6),16);
      root.style.setProperty("--accent-rgb", `${r}, ${g}, ${b}`);
      const lighten = (v) => Math.min(255, Math.round(v + (255 - v) * 0.25));
      root.style.setProperty("--accent-2", `rgb(${lighten(r)}, ${lighten(g)}, ${lighten(b)})`);
    } catch {}
  }

  function normalizeWhatsapp(v, message) {
    if (!v) return "";
    let base = v;
    if (!v.startsWith("http")) {
      const num = v.replace(/[^0-9]/g, "");
      base = num ? `https://wa.me/${num}` : "";
    }
    if (!base) return "";
    const msg = (typeof message === "object" && message) ? I18n.pick(message) : (message || "");
    if (msg && !base.includes("?text=")) {
      base += (base.includes("?") ? "&" : "?") + "text=" + encodeURIComponent(msg);
    }
    return base;
  }

  function applyBranding(settings) {
    if (!settings) return;
    applyAccent(settings.accent_color);
    const logo = settings.logo_url || "assets/images/logo.png";
    const profile = settings.profile_image_url || settings.profile_image || logo;
    document.querySelectorAll("[data-brand-logo]").forEach(img => { img.src = logo; img.style.display = ""; });
    document.querySelectorAll("[data-profile-image]").forEach(img => { img.src = profile; img.style.display = ""; });

    const brandName = (typeof settings.site_name === 'object' ? I18n.pick(settings.site_name) : settings.site_name)
      || settings.owner_name || "Redouane Benichou";
    const tagline = I18n.pick(settings.tagline) || "";
    document.querySelectorAll("[data-brand-name]").forEach(el => { el.textContent = brandName; });
    document.querySelectorAll("[data-brand-tagline]").forEach(el => { el.textContent = tagline; });

    const wa = normalizeWhatsapp(settings.whatsapp || "", settings.whatsapp_message || "");
    const emailHref = settings.email ? `mailto:${settings.email}` : "";
    const map = {
      email: emailHref,
      whatsapp: wa,
      github: settings.github || "",
      linkedin: settings.linkedin || "",
      facebook: settings.facebook || "",
      instagram: settings.instagram || "",
      x_url: settings.x_url || "",
      behance: settings.behance || "",
      figma: settings.figma || ""
    };
    document.querySelectorAll("[data-social]").forEach(a => {
      const k = a.getAttribute("data-social");
      const href = map[k];
      if (href) { a.href = href; a.style.display = ""; }
      else { a.style.display = "none"; }
    });
    document.querySelectorAll("[data-wa-link]").forEach(a => { if (wa) { a.href = wa; a.style.display = ""; } });
    document.querySelectorAll("[data-email-link]").forEach(a => { if (emailHref) { a.href = emailHref; if (a.dataset.emailText !== "false") a.textContent = settings.email; } });

    // Hero trust meta: City · Age · Last update (like louci​f.me)
    const city = I18n.pick(settings.city) || "";
    const age = settings.age ? String(settings.age) : "";
    const updated = settings.last_update || "";
    document.querySelectorAll("[data-hero-city]").forEach(el => { el.textContent = city; el.closest(".hero-meta-item") && (el.closest(".hero-meta-item").style.display = city ? "" : "none"); });
    document.querySelectorAll("[data-hero-age]").forEach(el => { el.textContent = age ? `${age} ${I18n.t("hero.years_old")}` : ""; el.closest(".hero-meta-item") && (el.closest(".hero-meta-item").style.display = age ? "" : "none"); });
    document.querySelectorAll("[data-hero-updated]").forEach(el => { el.textContent = updated ? `${I18n.t("hero.last_update")}: ${updated}` : ""; el.closest(".hero-meta-item") && (el.closest(".hero-meta-item").style.display = updated ? "" : "none"); });
  }

  async function boot() {
    I18n.init();
    handleHeader();
    setupMobileMenu();
    setupLangSwitchers();
    setupAnchorOffset();
    setActiveNav();
    setYear();

    let settings = window.DEFAULT_DATA.settings;
    try {
      settings = await DB.getSettings();
    } catch (e) { console.warn("Settings load failed, using defaults", e); }

    Theme.init(settings.theme_default || "dark");
    applyBranding(settings);
    window.SITE_SETTINGS = settings;

    document.addEventListener("langchange", () => applyBranding(window.SITE_SETTINGS || settings));

    const tbtn = document.getElementById("themeToggle");
    if (tbtn) tbtn.addEventListener("click", () => Theme.toggle());

    document.dispatchEvent(new CustomEvent("app:ready", { detail: { settings } }));
    setupReveal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.App = { applyBranding, applyAccent };
})();
