/* Red1 Studio assistant — 100% local, rule-based widget.
   Answers ONLY from this website's public data (services/settings) and fixed
   replies. No network calls for chat, no storage of conversations, and any
   out-of-scope question gets a canned refusal that offers WhatsApp instead. */
(function () {
  "use strict";
  if (!window.I18n) return;

  var WA_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.06L2.3 21.7l4.75-1.24A9.9 9.9 0 1 0 12.04 2Zm0 18.15c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-2.82.74.75-2.75-.2-.32a8.15 8.15 0 1 1 6.82 3.68Zm4.47-6.1c-.25-.12-1.46-.72-1.69-.8-.23-.09-.4-.12-.56.12-.17.25-.65.8-.8.96-.14.16-.29.18-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.36-1.7-.14-.25-.01-.38.1-.5.12-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.56-1.35-.76-1.84-.2-.49-.41-.42-.56-.43h-.48c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05 0 1.2.88 2.37 1 2.53.12.16 1.73 2.64 4.2 3.71.59.25 1.05.4 1.41.52.59.19 1.12.88 1.37 1.7.14.25.05.4-.02.43-.06.12-.56 1.35-.76 1.84-.2.49-.41.42-.56.43h-.48c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05 0 1.2.88 2.37 1 2.53.12.16 1.73 2.64 4.2 3.71.59.25 1.05.4 1.41.52.59.19 1.12.88 1.37 1.7Z"/></svg>';
  WA_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.48 15.06L2.3 21.7l4.75-1.24A9.9 9.9 0 1 0 12.04 2Zm0 18.15c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-2.82.74.75-2.75-.2-.32a8.15 8.15 0 1 1 6.82 3.68Zm4.47-6.1c-.25-.12-1.46-.72-1.69-.8-.23-.09-.4-.12-.56.12-.17.25-.65.8-.8.96-.14.16-.29.18-.54.06-.25-.12-1.04-.38-1.98-1.22-.73-.65-1.22-1.46-1.36-1.7-.14-.25-.01-.38.1-.5.12-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.56-1.35-.76-1.84-.2-.49-.41-.42-.56-.43h-.48c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05 0 1.2.88 2.37 1 2.53.12.16 1.73 2.64 4.2 3.71.59.25 1.05.4 1.41.52.59.19 1.12.88 1.37 1.7Z"/></svg>';
  var CHAT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v3"/><circle cx="12" cy="2.6" r="1.15" fill="currentColor" stroke="none"/><rect x="4.5" y="6" width="15" height="12" rx="4"/><path d="M2.8 11v3M21.2 11v3"/><circle cx="9" cy="11.2" r="1.25" fill="currentColor" stroke="none"/><circle cx="15" cy="11.2" r="1.25" fill="currentColor" stroke="none"/><path d="M9.2 15.2c.8.7 1.7 1 2.8 1s2-.3 2.8-1"/><path d="m18.7 3.2.45 1.55 1.55.45-1.55.45-.45 1.55-.45-1.55-1.55-.45 1.55-.45.45-1.55Z" fill="currentColor" stroke="none"/></svg>';
  var ICON_SITE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M9 21h6M12 17v4"/></svg>';
  var ICON_APP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/></svg>';
  var ICON_PROTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5L17 3Z"/></svg>';
  var ICON_MVP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z"/></svg>';
  var ICON_FULL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="m4 12.5 5 5L20 6.5"/></svg>';
  var CLOSE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var SEND_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.85 12 3.4 3.6l2.6 6.9L16 12 6 13.5l-2.6 6.9Z"/></svg>';

  var settings = (window.SITE_SETTINGS || ((window.DB && DB.isConfigured()) ? {} : (window.DEFAULT_DATA && window.DEFAULT_DATA.settings)) || {});
  var services = [];
  var greeted = false, busy = false;
  var flow = null; /* guided flow state: {step:'type'|'level'|'idea', type, level} */
  var curLang = null, curDarija = false;

  function t(k) { var v = I18n.t(k); return v === k ? "" : v; }
  function normalize(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u064B-\u065F\u0640]/g, "")
      .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ").trim();
  }
  function has(n, words) { return words.some(function (w) { return n.indexOf(w) !== -1; }); }

  function waHref() {
    var v = String(settings.whatsapp || "").trim();
    if (!v) return "";
    var url = /^https?:\/\//i.test(v) ? v : ("https://wa.me/" + v.replace(/[^0-9]/g, ""));
    if (!url.replace("https://wa.me/", "") || (window.R1Empty && !R1Empty.realUrl(url, { externalOnly: true }))) return "";
    if (/[?&]text=/.test(url)) return url;
    var txt = t("whatsapp.prefill");
    return url + (url.indexOf("?") !== -1 ? "&" : "?") + "text=" + encodeURIComponent(txt || "Hello");
  }
  function waHrefWith(txt) {
    var v = String(settings.whatsapp || "").trim();
    if (!v) return "";
    var url = /^https?:\/\//i.test(v) ? v : ("https://wa.me/" + v.replace(/[^0-9]/g, ""));
    if (!url.replace("https://wa.me/", "").split("?")[0] || (window.R1Empty && !R1Empty.realUrl(url, { externalOnly: true }))) return "";
    url = url.replace(/([?&])text=[^&]*/, "$1text=" + encodeURIComponent(txt || ""));
    if (/[?&]text=/.test(url)) return url;
    return url + (url.indexOf("?") !== -1 ? "&" : "?") + "text=" + encodeURIComponent(txt || "Hello");
  }
  function mailHref() { var e = window.R1Empty ? R1Empty.realEmail(settings.email) : String(settings.email || "").trim(); return e ? ("mailto:" + e) : ""; }
  /* Reply in the visitor's own language/dialect when it differs from the site language. */
  function detectLang(n) {
    if (/[\u0600-\u06FF]/.test(n)) return "ar"; /* any Arabic/Darija message -> Arabic flow */
    if (has(n, ["prix", "combien", "bonjour", "bonsoir", "projet", "site web", "application mobile", "delai", "paiement", "commander", "merci", "salut", "tarif"])) return "fr";
    if (has(n, ["price", "how much", "hello", "website", "mobile app", "timeline", "payment", "prototype", "order", "project idea", "thank", "hey"])) {
      /* latin-script Algerian dialect (Arabizi) reads closer to Arabic */
      if (has(n, ["chhal", "bghit", "kifach", "wesh", "wash", "sass", "chouia", "sahit", "mezyan", "ndir site", "ndir app"])) return "ar";
      return "en";
    }
    if (has(n, ["شحال", "كيفاش", "واش", "بغيت", "حبيت", "ندير", "سومه", "دراهم", "وينتا", "كاش"])) return "ar";
    return (window.I18n && I18n.lang) || "ar";
  }
  function L(k) {
    var d = window.I18n && I18n.dict && I18n.dict[curLang || I18n.lang];
    return (d && d[k]) || t(k);
  }
  function isDarija(n) {
    return has(n, ["شحال", "كيفاش", "واش", "بغيت", "حبيت", "ندير", "سومه", "دراهم", "وينتا", "كاش", "نخدم معاك", "تخدملي", "تديرلي", "ووقتاه", "باطل",
      "chhal", "bghit", "kifach", "wesh rakoum", "wash", "ndir", "sahit", "mezyan", "chouia", "khedma", "taamal"]);
  }
  var DZ = {
    price: "السعر حسب المشروع:\n• بروتوتايب بسيط: ما يفوتش 5000 دج\n• MVP: عادة بين 7000 و15000 دج\n• مشروع كامل: حسب المتطلبات، ويبدأ من 10000 دج\nاشرحلي فكرتك في واتساب ونحددولك المتطلبات والسعر مجانًا قبل ما نبدا.",
    proto: "الفرق ساهل:\n• البروتوتايب: نسخة تجريبية خفيفة باش تشوف الفكرة وتجرّبها بسرعة — فيها غير الأساسيات وما تخدمش بيها كل يوم.\n• MVP: نسخة حقيقية تستعملها صح، فيها الميزات الأساسية فقط، وتقدر تكبّرها من بعد لمشروع كامل.\nإذا بغيت غير تشوف الفكرة، البروتوتايب يكفي. إذا بغيت تستعملها فعليًا، روح لـ MVP.",
    payment: "الدفع يكون إلكترونيًا ببريدي موب ولا CCP، ولا كاش يد بيد إذا كنت من تلمسان ولا المناطق المجاورة. أحيانًا نطلبو 25% مقدمًا، وكلش نتفاهمو عليه قبل ما نبدا.",
    duration: "المدة عادة ما تفوتش 15 يوم لجميع المشاريع حسب المتطلبات المتفق عليها، والأجل المضبوط نحددوه قبل البداية. الدعم بعد التسليم باطل وفي أي وقت. نخدمو 10 حتى 12 ساعة في النهار، ونردّو عادة في نصف ساعة أثناء أوقات العمل.",
    support: "إيه، الدعم بعد التسليم باطل وفي أي وقت. نخدمو 10 حتى 12 ساعة في النهار ونردّو عادة في نصف ساعة أثناء أوقات العمل.",
    how: "ساهلة: قولي واش حبيت (موقع ولا تطبيق) وبروتوتايب ولا MVP ولا مشروع كامل، واشرحلي الفكرة. نحددولك المتطلبات والسعر باطل، نتفاهمو، ونبدا الخدمة. التسليم يكون مع شرح الاستعمال، والدعم بعد التسليم باطل وفي أي وقت.",
    flow_type: "يالاه نبداو بسرعة: واش حبيت، موقع ولا تطبيق؟",
    flow_level: "تمام. واش حبيت: بروتوتايب ولا MVP ولا مشروع كامل؟",
    flow_idea: "ممتاز. اشرحلي الفكرة والميزات الأساسية اللي تحتاجها في سطر ولا سطرين (اكتبها هنا).",
    contact: "تقدر تتواصل معايا في واتساب ولا بالإيميل من الأزرار لتحت — نردّ عادة في نصف ساعة أثناء أوقات العمل (10 حتى 12 ساعة في النهار)."
  };
  function R(key, dzText) { return (curDarija && dzText) ? dzText : L(key); }
  function pickTitle(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    if (window.I18n && I18n.pick) return I18n.pick(obj) || "";
    return obj.en || obj.ar || "";
  }

  function servicesReply() {
    var base = L("assistant.reply_services");
    if (services && services.length) {
      var titles = services.slice(0, 8).map(function (s) { return pickTitle(s.title); }).filter(Boolean);
      if (titles.length) base += "\n\n" + titles.map(function (x) { return "• " + x; }).join("\n");
    }
    return base;
  }

  var WA_SUM = {
    ar: function (ty, lv) { return "طلب مشروع جديد عبر مساعد الموقع\nنوع المشروع: " + ty + "\nالمستوى: " + lv + "\nالفكرة: (اشرح فكرتك هنا)\nأرجو تحديد المتطلبات والسعر."; },
    en: function (ty, lv) { return "New project request (site assistant)\nType: " + ty + "\nLevel: " + lv + "\nIdea: (describe your idea here)\nPlease define the requirements and price."; },
    fr: function (ty, lv) { return "Nouvelle demande de projet (assistant du site)\nType : " + ty + "\nNiveau : " + lv + "\nIdée : (décrivez votre idée ici)\nMerci de définir les besoins et le prix."; }
  };
  function choice(label, send, icon) { return { label: label, send: send, icon: icon, primary: false }; }
  function levelOf(n) {
    if (has(n, ["mvp"])) return "mvp";
    if (has(n, ["بروتوتايب", "بروتو", "prototype", "prototipo"])) return "proto";
    if (has(n, ["كامل", "كلي", "نهائي", "full project", "projet complet", "complete"])) return "full";
    return null;
  }
  function levelLabel(lv) {
    return lv === "mvp" ? L("assistant.flow_mvp") : lv === "proto" ? L("assistant.flow_proto") : L("assistant.flow_full");
  }
  /* Guided flow — only TWO questions (type, then level). Language is locked to the
     language the visitor started with (their message language, else the site language). */
  function flowStart() {
    flow = { lang: curLang || (window.I18n && I18n.lang) || "ar", type: null, level: null };
    return flowNext();
  }
  function flowNext() {
    if (!flow.type) {
      return { text: curDarija ? DZ.flow_type : L("assistant.flow_type"),
        actions: [choice(L("assistant.flow_site"), L("assistant.flow_site"), ICON_SITE), choice(L("assistant.flow_app"), L("assistant.flow_app"), ICON_APP)], _keepFlow: true };
    }
    if (!flow.level) {
      return { text: curDarija ? DZ.flow_level : L("assistant.flow_level"),
        actions: [choice(L("assistant.flow_proto"), L("assistant.flow_proto"), ICON_PROTO), choice(L("assistant.flow_mvp"), L("assistant.flow_mvp"), ICON_MVP), choice(L("assistant.flow_full"), L("assistant.flow_full"), ICON_FULL)], _keepFlow: true };
    }
    var tyL = flow.type === "site" ? L("assistant.flow_site") : flow.type === "app" ? L("assistant.flow_app") : String(flow.type);
    var lvL = flow.level === "mvp" || flow.level === "proto" || flow.level === "full" ? levelLabel(flow.level) : String(flow.level);
    var lang = flow.lang || "ar";
    var sum = (WA_SUM[lang] || WA_SUM.ar)(tyL, lvL);
    var pre = { ar: "اختيار رائع! ملخص طلبك:", en: "Great choice! Your request:", fr: "Excellent choix ! Votre demande :" }[lang] || "";
    var post = { ar: "اضغط الزر أسفله لإرساله عبر واتساب، واشرح فكرتك هناك — سأحدد لك المتطلبات والسعر مجانًا.", en: "Tap below to send it via WhatsApp and describe your idea there — I'll define the requirements and price for free.", fr: "Touchez ci-dessous pour l'envoyer via WhatsApp et décrivez votre idée là-bas — je définirai les besoins et le prix gratuitement." }[lang] || "";
    if (curDarija) post = "دوس على الزر لتحت باش يروحلي في واتساب واشرحلي الفكرة تمّا — نحددولك المتطلبات والسعر مجانًا.";
    return { text: pre + "\n• " + tyL + " — " + lvL + "\n" + post,
      actions: [{ label: L("assistant.flow_wa_send"), href: waHrefWith(sum), primary: true }] };
  }
  function flowStepType() { return flowStart(); }
  function inFlow(raw, n) {
    if (!flow) return null;
    var breakout = has(n, ["دفع", "بريدي موب", "ccp", "payment", "paiement", "فرق", "difference", "بعد التسليم", "دعم", "صيانه", "support", "maintenance", "سعر", "شحال", "بكم", "price", "prix", "combien", "how much"]);
    if (breakout && (String(raw).trim().length > 24 || /[?؟]/.test(String(raw)))) { flow = null; return null; }
    curLang = flow.lang || curLang; /* keep the flow in one language */
    var lv = levelOf(n);
    var ty = has(n, ["موقع", "site web", "website", "ويب"]) ? "site" : has(n, ["تطبيق", "application", "app "]) ? "app" : null;
    if (!flow.type || (!flow.level && lv)) {
      if (ty && !flow.type) flow.type = ty;
      else if (lv && !flow.level) flow.level = lv;
      else if (!flow.type) flow.type = String(raw).trim().slice(0, 60);
      else flow.level = String(raw).trim().slice(0, 60);
    } else if (!flow.level) {
      flow.level = lv || String(raw).trim().slice(0, 60);
    }
    return flowNext();
  }

  function replyFor(raw) {
    var n = " " + normalize(raw) + " ";
    curDarija = isDarija(n);
    curLang = detectLang(n);
    var wa = [{ label: L("assistant.wa_button"), href: waHref(), primary: true }];
    var waMail = wa.concat([{ label: L("assistant.email_button"), href: mailHref(), primary: false }]);
    var proj = [{ label: L("assistant.projects_button"), href: "projects.html", primary: false }];

    var f = inFlow(raw, n);
    if (f) { if (!f._keepFlow) flow = null; return f; }

    var protoBoth = has(n, ["بروتوتايب", "بروتو", "prototype"]) && has(n, ["mvp"]);
    var diffAsk = protoBoth && has(n, ["فرق", "difference", "بين", "vs", "ou", "which", "quoi"]) || has(n, ["فرق بين البروتوتايب", "فرق بين", "difference entre"]);
    if (diffAsk) return { text: R("assistant.reply_proto", DZ.proto), actions: wa };
    if (has(n, ["دفع", "ادفع", "بريدي موب", "ccp", "كاش", "يد بيد", "مقدما", "مقدم", "payment", "pay", "paiement", "payer", "baridimob", "25", "avance"])) return { text: R("assistant.reply_payment", DZ.payment), actions: wa };
    if (has(n, ["بعد التسليم", "ما بعد", "دعم", "صيانه", "support", "maintenance", "assistance", "apres livraison"])) return { text: R("assistant.reply_support", DZ.support), actions: wa };
    if (has(n, ["سعر", "اسعار", "اسعر", "بكم", "شحال", "سومه", "ثمن", "تكلفه", "دراهم", "price", "cost", "how much", "combien", "coute", "tarif"]) || (levelOf(n) && has(n, ["سعر", "شحال", "بكم", "prix", "price"]))) return { text: R("assistant.reply_price", DZ.price), actions: wa };
    if (has(n, ["يستغرق", "مده", "كم وقت", "اجل", "تاخير", "وينتا", "بسرعه", "how long", "timeline", "delai", "duree", "quand", "rapide", "سريع"])) return { text: R("assistant.reply_duration", DZ.duration), actions: wa };
    if (has(n, ["عندي فكره مشروع", "فكره مشروع", "ابدا مشروعي", "ابدا مشروع", "نبدا مشروع", "بغيت ندير", "حبيت ندير", "عندي فكره", "project idea", "start my project", "i have an idea", "jai une idee", "mon projet", "demarrer mon projet", "commencer mon projet"])) return flowStepType(n);
    if (has(n, ["انسان", "شخص حقيقي", "اتكلم مع", "اتحدث مع", "اكلم", "human", "real person", "parler a", "quelqu un", "quelquun"])) return { text: L("assistant.reply_human"), actions: wa };
    if (has(n, ["بريد", "ايميل", "ايمايل", "email", "mail", "courriel"])) return { text: L("assistant.reply_email"), actions: waMail };
    if (has(n, ["واتساب", "وتساب", "whatsapp", "تواصل", "اتصال", "رقم الهاتف", "رقمك", "contact", "joindre", "appeler", "telephone", "phone", "تواصل معاك", "نخدم معاك"])) return { text: R("assistant.reply_contact", DZ.contact), actions: waMail };
    if (has(n, ["كيف اطلب", "كيفاش", "نطلب", "اطلب خدمه", "order", "how do i order", "how to order", "start a project", "commander", "demarrer un projet", "commencer", "خطوات العمل", "كيف تعمل", "طريقه عملك", "process", "how do you work", "comment travaillez", "bghit ndir", "ndir site", "ndir app"])) return flowStepType(n);
    if (has(n, ["خدمات", "خدمه", "واش تخدم", "ماذا تقدم", "ماذا تعمل", "services", "service", "offer", "proposez", "que faites", "prestations"])) return { text: servicesReply(), actions: wa.concat(proj) };
    if (has(n, ["مشاريع", "مشروعك", "اعمال", "بورتفوليو", "portfolio", "projects", "project", "realisations", "travaux", "show me", "montrez"])) return { text: L("assistant.reply_projects"), actions: proj };
    if (has(n, ["تقنيات", "تقنيه", "تكنولوجيا", "لغات البرمجه", "stack", "technolog", "techno", "langage", "framework", "tools"])) return { text: L("assistant.reply_tech"), actions: [] };
    if (has(n, ["وين", "اين", "موقعك", "مكتبك", "الجزائر", "مكانك", "where", "location", "based", "algerie", "remote", "عن بعد", "تلمسان"])) return { text: L("assistant.reply_location"), actions: [] };
    if (has(n, ["متاح", "متوفر", "شاغر", "available", "disponible", "libre", "تعمل الان", "work now"])) return { text: L("assistant.reply_availability"), actions: wa };
    if (has(n, ["سيره", "سيفي", "resume", "curriculum"]) || / cv /.test(n)) return { text: L("assistant.reply_cv"), actions: [] };
    if (has(n, ["شكرا", "مشكور", "بارك الله", "merci", "thank", "sahit"])) return { text: L("assistant.reply_thanks"), actions: [] };
    if (has(n, ["مرحبا", "سلام", "اهلا", "اهلين", "هلا", "hello", "hi ", " bonjour", "salut", "bonsoir"])) return { text: L("assistant.reply_greeting"), actions: [] };
    return { text: L("assistant.reply_fallback"), actions: wa };
  }

  // ---- Build UI ----
  var fab = document.createElement("button");
  fab.type = "button"; fab.className = "r1a-fab";
  fab.innerHTML = CHAT_SVG;
  fab.setAttribute("aria-expanded", "false");

  var panel = document.createElement("section");
  panel.className = "r1a-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "false");
  panel.innerHTML =
    '<div class="r1a-head"><div class="r1a-avatar" aria-hidden="true">' + CHAT_SVG + '</div><div class="r1a-head-txt"><div class="r1a-title"></div><div class="r1a-status"></div></div>' +
    '<button type="button" class="r1a-close" aria-label="">' + CLOSE_SVG + "</button></div>" +
    '<div class="r1a-messages" aria-live="polite"></div>' +
    '<div class="a-chips"></div>' +
    '<form class="r1a-form"><input class="r1a-input" type="text" maxlength="500" autocomplete="off"><button class="r1a-send" type="submit" aria-label="">' + SEND_SVG + "</button></form>";
  document.body.appendChild(fab);
  document.body.appendChild(panel);

  var titleEl = panel.querySelector(".r1a-title");
  var statusEl = panel.querySelector(".r1a-status");
  var closeBtn = panel.querySelector(".r1a-close");
  var msgsEl = panel.querySelector(".r1a-messages");
  var chipsEl = panel.querySelector(".a-chips");
  var formEl = panel.querySelector(".r1a-form");
  var inputEl = panel.querySelector(".r1a-input");
  var sendBtn = panel.querySelector(".r1a-send");

  var CHIPS = ["assistant.chip_flow", "assistant.chip_price", "assistant.chip_whatsapp"];

  function applyLabels() {
    fab.setAttribute("aria-label", t("assistant.open") || "Assistant");
    panel.setAttribute("aria-label", t("assistant.title") || "Assistant");
    titleEl.textContent = t("assistant.title");
    statusEl.textContent = t("assistant.status");
    closeBtn.setAttribute("aria-label", t("assistant.close") || "Close");
    inputEl.placeholder = t("assistant.placeholder");
    sendBtn.setAttribute("aria-label", t("assistant.send") || "Send");
    chipsEl.textContent = "";
    CHIPS.forEach(function (key) {
      var label = t(key);
      if (!label) return;
      var b = document.createElement("button");
      b.type = "button"; b.className = "a-chip"; b.textContent = label;
      b.addEventListener("click", function () { sendUser(label); });
      chipsEl.appendChild(b);
    });
  }

  function scrollDown() { msgsEl.scrollTop = msgsEl.scrollHeight; }

  function addMsg(text, who, actions) {
    var div = document.createElement("div");
    div.className = "a-msg " + who;
    div.textContent = text;
    if (actions && actions.length) {
      var wrap = document.createElement("div");
      wrap.className = actions.some(function (a) { return a.send; }) ? "a-actions a-choices" : "a-actions";
      actions.forEach(function (a) {
        if (a.send) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "a-action a-choice " + (a.primary ? "primary" : "ghost");
          if (a.icon) { var ic = document.createElement("span"); ic.className = "a-choice-ic"; ic.innerHTML = a.icon; btn.appendChild(ic); }
          var bSpan = document.createElement("span");
          bSpan.textContent = a.label;
          btn.appendChild(bSpan);
          btn.addEventListener("click", function () {
            wrap.querySelectorAll("button.a-action").forEach(function (x) { x.disabled = true; });
            sendUser(a.send);
          });
          wrap.appendChild(btn);
          return;
        }
        if (!a.href) return;
        var link = document.createElement("a");
        link.className = "a-action " + (a.primary ? "primary" : "ghost");
        link.href = a.href;
        if (/^https?:\/\//i.test(a.href)) { link.target = "_blank"; link.rel = "noopener"; }
        if (a.primary) link.innerHTML = WA_SVG;
        var span = document.createElement("span");
        span.textContent = a.label;
        link.appendChild(span);
        wrap.appendChild(link);
      });
      div.appendChild(wrap);
    }
    msgsEl.appendChild(div);
    scrollDown();
    return div;
  }

  function sendUser(raw) {
    var text = String(raw || "").trim();
    if (!text || busy) return;
    addMsg(text, "user", null);
    panel.classList.add("a-started"); /* hide the starter suggestions once the chat begins */
    busy = true;
    var typing = document.createElement("div");
    typing.className = "a-msg bot a-typing";
    typing.innerHTML = "<span></span><span></span><span></span>";
    msgsEl.appendChild(typing);
    scrollDown();
    setTimeout(function () {
      typing.remove();
      var r = replyFor(text);
      addMsg(r.text || t("assistant.reply_fallback"), "bot", r.actions);
      busy = false;
    }, 650);
  }

  function setOpen(open) {
    panel.classList.toggle("open", open);
    fab.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      if (!greeted) { addMsg(t("assistant.greeting"), "bot", null); greeted = true; }
      setTimeout(function () { inputEl.focus(); }, 60);
    }
  }

  fab.addEventListener("click", function () { setOpen(!panel.classList.contains("open")); });
  closeBtn.addEventListener("click", function () { setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
  formEl.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = inputEl.value;
    inputEl.value = "";
    sendUser(v);
  });
  document.addEventListener("langchange", applyLabels);
  /* main.js inits the site language on DOMContentLoaded (default is "en" before that):
     re-render labels/chips afterwards so an Arabic site never shows English questions. */
  document.addEventListener("DOMContentLoaded", applyLabels);
  applyLabels();

  // Public knowledge only: services list + settings (email/whatsapp).
  if (window.DB) {
    if (DB.getServices) DB.getServices().then(function (s) { if (s && s.length) services = s; }).catch(function () {});
    if (DB.getSettings) DB.getSettings().then(function (s) { if (s) settings = s; }).catch(function () {});
  }
})();
