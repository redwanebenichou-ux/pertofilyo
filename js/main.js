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

  const realUrl = (u, opts) => (window.R1Empty ? R1Empty.realUrl(u, opts) : String(u ?? "").trim());
  function normalizeWhatsapp(v) {
    const raw = String(v ?? "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return realUrl(raw, { externalOnly: true });
    const num = raw.replace(/[^0-9]/g, "");
    if (num.length < 9 || /^0+$/.test(num) || /2130{9}/.test(num)) return "";
    return `https://wa.me/${num}`;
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
      el.hidden = !text;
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
    settings = settings || {};
    if (/^#[0-9a-f]{6}$/i.test(String(settings.accent_color || ""))) applyAccent(settings.accent_color);
    // Only images the admin actually set; a blank logo/profile hides the
    // element (and its frame, via CSS :has) instead of a stock fallback.
    const rawLogo = settings.logo_url ? optimizedBrandSrc(settings.logo_url, "/assets/images/logo.png") : "";
    const logo = realUrl(rawLogo, { image: true }) ? versionedSrc(realUrl(rawLogo, { image: true }), settings) : "";
    const rawProfile = settings.profile_image_url || settings.profile_image || "";
    const profileSrc = rawProfile ? optimizedBrandSrc(rawProfile, "/assets/images/profile.webp") : "";
    const profile = realUrl(profileSrc, { image: true }) ? versionedSrc(realUrl(profileSrc, { image: true }), settings) : "";
    document.querySelectorAll("[data-brand-logo]").forEach(img => {
      img.hidden = !logo;
      if (logo) img.src = logo; else img.removeAttribute("src");
    });
    document.querySelectorAll("[data-profile-image]").forEach(img => {
      img.hidden = !profile;
      if (profile) img.src = profile; else img.removeAttribute("src");
    });
    if (logo) {
      setIconLink('link[rel="icon"]', "icon", logo);
      setIconLink('link[rel="apple-touch-icon"]', "apple-touch-icon", logo);
    }

    const brandName = arabicOwnerName(settings);
    const tagline = String((window.I18n && I18n.pick ? I18n.pick(settings.tagline) : "") || "").trim();
    document.querySelectorAll("[data-brand-name]").forEach(el => {
      el.textContent = brandName;
      el.lang = "ar";
      el.dir = "rtl";
      el.style.unicodeBidi = "isolate";
    });
    document.querySelectorAll("[data-brand-tagline]").forEach(el => {
      el.textContent = tagline;
      el.hidden = !tagline;
    });
    renderLastUpdated(settings);

    const wa = waWithText(normalizeWhatsapp(settings.whatsapp || ""));
    const email = window.R1Empty ? R1Empty.realEmail(settings.email) : String(settings.email || "").trim();
    const emailHref = email ? `mailto:${email}` : "";
    const map = {
      email: emailHref,
      whatsapp: wa,
      github: realUrl(settings.github, { externalOnly: true }),
      linkedin: realUrl(settings.linkedin, { externalOnly: true }),
      facebook: realUrl(settings.facebook, { externalOnly: true }),
      instagram: realUrl(settings.instagram, { externalOnly: true }),
      x_url: realUrl(settings.x_url, { externalOnly: true })
    };
    // Empty/placeholder socials, CV, WhatsApp and email links are hidden
    // everywhere (hero included) — never dimmed "#" placeholders.
    document.querySelectorAll("[data-social]").forEach(a => {
      const href = map[a.getAttribute("data-social")] || "";
      a.hidden = !href;
      if (href) { a.href = href; a.removeAttribute("aria-disabled"); a.style.opacity = ""; }
      else a.removeAttribute("href");
    });
    const cvUrl = realUrl(settings.cv_url, { externalOnly: true }) || realUrl(settings.cv_url);
    document.querySelectorAll("[data-cv-link]").forEach(a => {
      a.hidden = !cvUrl;
      if (cvUrl) { a.href = cvUrl; a.removeAttribute("aria-disabled"); }
      else a.removeAttribute("href");
    });
    document.querySelectorAll("[data-wa-link]").forEach(a => {
      a.hidden = !wa;
      if (wa) a.href = wa; else a.removeAttribute("href");
    });
    document.querySelectorAll("[data-wa-number]").forEach(a => {
      const raw = String(settings.whatsapp || "");
      const m = raw.match(/wa\.me\/?(\d+)/);
      const digits = m ? m[1] : raw.replace(/\D/g, "");
      a.hidden = !(digits && wa);
      if (digits && wa) { a.href = wa; a.textContent = digits; }
      else { a.removeAttribute("href"); a.textContent = ""; }
    });
    document.querySelectorAll("[data-email-link]").forEach(a => {
      a.hidden = !emailHref;
      if (emailHref) {
        a.href = emailHref;
        if (a.dataset.emailText !== "false") a.textContent = email;
      } else a.removeAttribute("href");
    });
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
