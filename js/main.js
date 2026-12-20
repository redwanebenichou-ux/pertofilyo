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

  function normalizeWhatsapp(v) {
    if (!v) return "";
    if (v.startsWith("http")) return v;
    const num = v.replace(/[^0-9]/g, "");
    return num ? `https://wa.me/${num}` : "";
  }

  function waWithText(wa) {
    if (!wa || /[?&]text=/.test(wa)) return wa;
    const txt = (window.I18n && I18n.t) ? I18n.t("whatsapp.prefill") : "";
    if (!txt || txt === "whatsapp.prefill") return wa;
    return wa + (wa.includes("?") ? "&" : "?") + "text=" + encodeURIComponent(txt);
  }

  function renderLastUpdated(settings) {
    let el = document.getElementById("siteUpdated");
    if (!el) {
      const host = document.querySelector(".site-footer .footer-bottom") || document.querySelector(".site-footer .container");
      if (!host) return;
      el = document.createElement("p");
      el.id = "siteUpdated";
      el.className = "site-updated";
      host.appendChild(el);
    }
    const local = (window.DB && DB.getLastUpdated) ? DB.getLastUpdated() : "";
    const remote = settings && settings.updated_at ? settings.updated_at : "";
    const iso = [local, remote].filter(Boolean).sort().pop() || "";
    if (!iso) { el.textContent = ""; return; }
    const d = new Date(iso);
    if (isNaN(d.getTime())) { el.textContent = ""; return; }
    const lang = (window.I18n && I18n.lang) || "en";
    const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB";
    const date = d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
    const label = (window.I18n && I18n.t) ? I18n.t("footer.last_updated") : "Last updated";
    el.textContent = `${label}: ${date}`;
    el.setAttribute("datetime", iso);
  }

  function applyBranding(settings) {
    if (!settings) return;
    applyAccent(settings.accent_color);
    const logo = settings.logo_url || "assets/images/logo.png";
    const profile = settings.profile_image_url || settings.profile_image || logo;
    document.querySelectorAll("[data-brand-logo]").forEach(img => { img.src = logo; img.style.display = ""; });
    document.querySelectorAll("[data-profile-image]").forEach(img => { img.src = profile; img.style.display = ""; });

    // The owner name stays Arabic in every UI language (never translated).
    const brandName = (typeof settings.site_name === 'object'
      ? (settings.site_name.ar || settings.site_name["ar"] || settings.site_name.en || settings.site_name.fr)
      : settings.site_name)
      || settings.owner_name || "رضوان بن يشو";
    const tagline = I18n.pick(settings.tagline) || "";
    document.querySelectorAll("[data-brand-name]").forEach(el => { el.textContent = brandName; el.lang = "ar"; el.dir = "rtl"; });
    document.querySelectorAll("[data-brand-tagline]").forEach(el => { el.textContent = tagline; });
    renderLastUpdated(settings);

    const wa = waWithText(normalizeWhatsapp(settings.whatsapp || ""));
    const emailHref = settings.email ? `mailto:${settings.email}` : "";
    const map = {
      email: emailHref,
      whatsapp: wa,
      github: settings.github || "",
      linkedin: settings.linkedin || "",
      facebook: settings.facebook || "",
      instagram: settings.instagram || "",
      x_url: settings.x_url || ""
    };
    const placeholder = (u) => !u || u === '#' || /^https?:\/\/(www\.)?(facebook|linkedin|github)\.com\/?$/.test(u) || /213000000000/.test(u);
    document.querySelectorAll("[data-social]").forEach(a => {
      const k = a.getAttribute("data-social");
      const href = map[k];
      if (href && !placeholder(href)) { a.href = href; a.style.display = ""; a.removeAttribute('aria-disabled'); }
      else if (a.closest('.hero-socials')) { a.href = '#'; a.style.display = ""; a.setAttribute('aria-disabled','true'); a.style.opacity = '.45'; }
      else { a.style.display = "none"; }
    });
    document.querySelectorAll("[data-cv-link]").forEach(a => {
      if (settings.cv_url) { a.href = settings.cv_url; a.removeAttribute('aria-disabled'); }
      else { a.href = '#'; a.setAttribute('aria-disabled','true'); }
    });
    document.querySelectorAll("[data-wa-link]").forEach(a => { if (wa) { a.href = wa; a.style.display = ""; } });
    document.querySelectorAll("[data-email-link]").forEach(a => { if (emailHref) { a.href = emailHref; if (a.dataset.emailText !== "false") a.textContent = settings.email; } });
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

    Theme.init(settings.theme_default || settings.default_theme || "dark");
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
