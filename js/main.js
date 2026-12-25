/* ==========================================
   Theme + Main UI behavior
   ========================================== */
(function () {
  // The public site has no theme switch. The admin default is the only source.
  const Theme = {
    init(defaultTheme) {
      this.apply(defaultTheme || "dark");
    },
    apply(theme) {
      document.documentElement.setAttribute("data-theme", theme);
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

  function arabicOwnerName(settings) {
    if (settings && typeof settings.site_name === "object") {
      const ar = settings.site_name.ar || settings.site_name["ar"];
      if (ar) return ar;
    } else if (settings && typeof settings.site_name === "string" && /[\u0600-\u06FF]/.test(settings.site_name)) {
      return settings.site_name;
    }
    // Public identity is always Arabic, regardless of the selected UI language.
    return "رضوان بن يشو";
  }

  function versionedSrc(src, settings) {
    if (!src || /^(data:|blob:)/i.test(src)) return src;
    // Local optimized copies are immutable and preloaded — keep exact URL match.
    if (/^assets\/images\/(profile\.webp|logo\.png)(\?|$)/.test(src)) return src;
    const stamp = String((settings && settings.updated_at) || "").slice(0, 19);
    return src + (src.includes("?") ? "&" : "?") + "v=" + encodeURIComponent(stamp || "1");
  }

  function setIconLink(selector, rel, href) {
    let link = document.head.querySelector(selector);
    if (!link) {
      link = document.createElement("link");
      link.rel = rel;
      document.head.appendChild(link);
    }
    link.href = href;
  }

  function renderLastUpdated(settings) {
    const local = (window.DB && DB.getLastUpdated) ? DB.getLastUpdated() : "";
    const remote = settings && settings.updated_at ? settings.updated_at : "";
    const iso = [local, remote].filter(Boolean).sort().pop() || "";
    let text = "";
    if (iso) {
      const d = new Date(iso);
      if (!isNaN(d.getTime())) {
        const lang = (window.I18n && I18n.lang) || "en";
        const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-GB";
        const date = d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
        const label = (window.I18n && I18n.t) ? I18n.t("footer.last_updated") : "Last updated";
        text = `${label}: ${date}`;
      }
    }

    let footerEl = document.getElementById("siteUpdated");
    if (!footerEl) {
      const host = document.querySelector(".site-footer .footer-bottom") || document.querySelector(".site-footer .container");
      if (!host) return;
      footerEl = document.createElement("p");
      footerEl.id = "siteUpdated";
      footerEl.className = "site-updated";
      host.appendChild(footerEl);
    }
    [footerEl, document.getElementById("heroUpdated")].filter(Boolean).forEach(el => {
      el.textContent = text;
      if (iso) el.setAttribute("datetime", iso);
      else el.removeAttribute("datetime");
    });
  }

  // The current photo stored in Supabase is a 1.75 MB PNG. Serve the exact
  // same image from a local optimized copy so it renders instantly on open;
  // any NEW upload from the admin (different URL) always takes precedence.
  const LEGACY_BRAND_MARKERS = [
    "1797793494503-Thoughtful-Workspace-Portrait-with-Lapto",
    "1797613730821-Thoughtful-Workspace-Portrait-with-Lapto"
  ];
  function optimizedBrandSrc(src, localPath) {
    const s = String(src || "");
    return LEGACY_BRAND_MARKERS.some(m => s.includes(m)) ? localPath : s;
  }

  function applyBranding(settings) {
    if (!settings) return;
    applyAccent(settings.accent_color);
    const rawLogo = optimizedBrandSrc(settings.logo_url || "/assets/images/logo.png", "/assets/images/logo.png");
    const logo = versionedSrc(rawLogo, settings);
    const hasProfile = Boolean(settings.profile_image_url || settings.profile_image);
    const profile = hasProfile ? versionedSrc(optimizedBrandSrc(settings.profile_image_url || settings.profile_image, "/assets/images/profile.webp"), settings) : "";
    document.querySelectorAll("[data-brand-logo]").forEach(img => { img.src = logo; img.style.display = ""; });
    document.querySelectorAll("[data-profile-image]").forEach(img => { img.src = profile; img.style.display = hasProfile ? "" : "none"; });

    // One logo source for header, favicon, splash and manifest.
    setIconLink('link[rel="icon"]', "icon", logo);
    setIconLink('link[rel="apple-touch-icon"]', "apple-touch-icon", logo);

    const brandName = arabicOwnerName(settings);
    const tagline = I18n.pick(settings.tagline) || "";
    document.querySelectorAll("[data-brand-name]").forEach(el => {
      el.textContent = brandName;
      el.lang = "ar";
      el.dir = "rtl";
      el.style.unicodeBidi = "isolate";
    });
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
    document.querySelectorAll("[data-wa-number]").forEach(a => {
      const raw = settings.whatsapp || "";
      const m = raw.match(/wa\.me\/?(\d+)/);
      const digits = m ? m[1] : raw.replace(/\D/g, "");
      const wa = waWithText(normalizeWhatsapp(raw));
      if (digits && wa) { a.href = wa; a.textContent = digits; a.style.display = ""; }
      else { a.style.display = "none"; }
    });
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

    // Paint cached settings immediately (no network wait for the profile photo),
    // then reconcile with Supabase once the response arrives.
    let settings = (DB.getCachedSettings && DB.getCachedSettings()) || window.DEFAULT_DATA.settings;
    Theme.init(settings.theme_default || settings.default_theme || "dark");
    applyBranding(settings);
    window.SITE_SETTINGS = settings;
    try {
      settings = await DB.getSettings();
    } catch (e) { console.warn("Settings load failed, using defaults", e); }

    Theme.init(settings.theme_default || settings.default_theme || "dark");
    applyBranding(settings);
    window.SITE_SETTINGS = settings;

    document.addEventListener("langchange", () => applyBranding(window.SITE_SETTINGS || settings));

    document.dispatchEvent(new CustomEvent("app:ready", { detail: { settings } }));
    setupReveal();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  window.App = { applyBranding, applyAccent, arabicOwnerName };
})();
