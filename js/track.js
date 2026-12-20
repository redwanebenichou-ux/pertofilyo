/* Client project tracking page — secret link only, no account/login.
   - With Supabase: calls the `get_client_project(token)` RPC which returns
     only safe fields for the token's project (token stored hashed server-side).
   - Local trial (no Supabase): validates the token hash against localStorage
     portal_tokens and reads local invoices/payments. Same shape. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  const params = new URLSearchParams(location.search);
  const token = (params.get('t') || params.get('token') || '').trim();
  let LANG = params.get('lang') || localStorage.getItem('r1_track_lang') || (navigator.language || 'ar').slice(0,2);
  if (!['ar','fr','en'].includes(LANG)) LANG = 'ar';

  const STR = {
    ar: { subtitle:'متابعة المشروع', loading:'جاري تحميل بيانات مشروعك…', errorTitle:'رابط غير صالح', errorText:'عذراً، هذا الرابط غير صالح أو منتهٍ أو تم إلغاؤه. تواصل معنا للحصول على رابط جديد.', contact:'تواصل معنا', progress:'نسبة الإنجاز', preview:'معاينة المشروع', download:'تحميل الملفات', video:'مشاهدة الفيديو', live:'زيارة الموقع', milestones:'مراحل المشروع', tech:'التقنيات المستخدمة', invoices:'الفواتير والمدفوعات', print:'طباعة / حفظ PDF', noInvoice:'لا توجد فواتير بعد.', note:'المبالغ المدفوعة والمتبقية محدّثة من لوحة إدارة Red1 Studio. لأي استفسار تواصل معنا.', start:'البداية', deadline:'الموعد النهائي', description:'نبذة عن المشروع', item:'البيان', qty:'الكمية', price:'السعر', total:'المجموع', tax:'الضريبة', paid:'المدفوع', remaining:'المتبقي', due:'الاستحقاق', issued:'تاريخ الإصدار', subtotal:'المجموع الفرعي', noMilestones:'لا توجد مراحل محددة بعد.', statuses:{inquiry:'استفسار', quoted:'تم تقديم عرض', deposit_paid:'تم الدفع الأولي', in_progress:'قيد التنفيذ', delivered:'تم التسليم', completed:'مكتمل', on_hold:'متوقف مؤقتاً', cancelled:'ملغي'}, invStatuses:{draft:'مسودة', sent:'مُرسلة', partially_paid:'مدفوعة جزئياً', paid:'مدفوعة', overdue:'متأخرة', cancelled:'ملغاة'} },
    fr: { subtitle:'Suivi du projet', loading:'Chargement de votre projet…', errorTitle:'Lien invalide', errorText:'Ce lien est invalide, expiré ou révoqué. Contactez-nous pour un nouveau lien.', contact:'Nous contacter', progress:'Progression', preview:'Aperçu du projet', download:'Télécharger', video:'Voir la vidéo', live:'Visiter le site', milestones:'Étapes du projet', tech:'Technologies', invoices:'Factures et paiements', print:'Imprimer / PDF', noInvoice:'Aucune facture pour le moment.', note:'Les montants payés et restants sont mis à jour depuis le tableau de bord Red1 Studio.', start:'Début', deadline:'Échéance', description:'Description', item:'Désignation', qty:'Qté', price:'Prix', total:'Total', tax:'Taxe', paid:'Payé', remaining:'Reste', due:'Échéance', issued:'Émise le', subtotal:'Sous-total', noMilestones:'Aucune étape définie pour le moment.', statuses:{inquiry:'Demande', quoted:'Devis envoyé', deposit_paid:'Acompte reçu', in_progress:'En cours', delivered:'Livré', completed:'Terminé', on_hold:'En pause', cancelled:'Annulé'}, invStatuses:{draft:'Brouillon', sent:'Envoyée', partially_paid:'Partiellement payée', paid:'Payée', overdue:'En retard', cancelled:'Annulée'} },
    en: { subtitle:'Project tracking', loading:'Loading your project…', errorTitle:'Invalid link', errorText:'Sorry, this link is invalid, expired or revoked. Contact us for a new link.', contact:'Contact us', progress:'Progress', preview:'Project preview', download:'Download files', video:'Watch video', live:'Visit website', milestones:'Project milestones', tech:'Tech stack', invoices:'Invoices & payments', print:'Print / Save PDF', noInvoice:'No invoices yet.', note:'Paid and remaining amounts are updated from the Red1 Studio dashboard. Questions? Contact us.', start:'Started', deadline:'Deadline', description:'About this project', item:'Description', qty:'Qty', price:'Price', total:'Total', tax:'Tax', paid:'Paid', remaining:'Remaining', due:'Due', issued:'Issued', subtotal:'Subtotal', noMilestones:'No milestones defined yet.', statuses:{inquiry:'Inquiry', quoted:'Quote sent', deposit_paid:'Deposit paid', in_progress:'In progress', delivered:'Delivered', completed:'Completed', on_hold:'On hold', cancelled:'Cancelled'}, invStatuses:{draft:'Draft', sent:'Sent', partially_paid:'Partially paid', paid:'Paid', overdue:'Overdue', cancelled:'Cancelled'} },
  };
  const t = (k) => (STR[LANG] && STR[LANG][k]) || STR.en[k] || k;
  const pick = (obj) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[LANG] || obj.ar || obj.en || obj.fr || '';
  };
  const fmtMoney = (n, cur) => {
    const v = Number(n || 0);
    try { return new Intl.NumberFormat(LANG === 'ar' ? 'ar-DZ' : LANG === 'fr' ? 'fr-FR' : 'en-US', { style:'currency', currency: cur || 'DZD', maximumFractionDigits: 2 }).format(v); }
    catch { return `${v.toFixed(2)} ${cur || ''}`; }
  };
  const fmtDate = (d) => { if (!d) return '—'; try { return new Date(d).toLocaleDateString(LANG === 'ar' ? 'ar-DZ' : LANG === 'fr' ? 'fr-FR' : 'en-US'); } catch { return d; } };

  function applyLang() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    document.title = `${t('subtitle')} — Red1 Studio`;
    document.querySelectorAll('[data-track-subtitle]').forEach(el => el.textContent = t('subtitle'));
    document.querySelectorAll('[data-track-loading]').forEach(el => el.textContent = t('loading'));
    document.querySelectorAll('[data-track-error-title]').forEach(el => el.textContent = t('errorTitle'));
    document.querySelectorAll('[data-track-error-text]').forEach(el => el.textContent = t('errorText'));
    document.querySelectorAll('[data-track-contact]').forEach(el => el.textContent = t('contact'));
    document.querySelectorAll('[data-track-progress-label]').forEach(el => el.textContent = t('progress'));
    document.querySelectorAll('[data-track-milestones]').forEach(el => el.textContent = t('milestones'));
    document.querySelectorAll('[data-track-tech]').forEach(el => el.textContent = t('tech'));
    document.querySelectorAll('[data-track-invoices]').forEach(el => el.textContent = t('invoices'));
    document.querySelectorAll('[data-track-no-invoice]').forEach(el => el.textContent = t('noInvoice'));
    document.querySelectorAll('[data-track-invoice-note]').forEach(el => el.textContent = t('note'));
    const pb = document.getElementById('trackPrintBtn'); if (pb) pb.textContent = t('print');
    document.querySelectorAll('[data-track-lang]').forEach(b => b.classList.toggle('active', b.dataset.trackLang === LANG));
  }

  function normalizeMilestones(list) {
    if (!Array.isArray(list)) return [];
    return list.map(m => {
      if (typeof m === 'string') return { title: m, done: false, due: '' };
      return { title: pick(m.title) || m.title || '', done: !!m.done, due: m.due || m.date || '' };
    }).filter(m => m.title);
  }

  function renderInvoices(invoices) {
    const wrap = document.getElementById('trackInvoices');
    if (!invoices || !invoices.length) { wrap.innerHTML = `<p class="muted">${esc(t('noInvoice'))}</p>`; return; }
    wrap.innerHTML = invoices.map(inv => {
      const cur = inv.currency || 'DZD';
      const total = Number(inv.total_amount ?? inv.amount ?? 0);
      const paid = Number(inv.paid_amount ?? 0);
      const remaining = Number(inv.remaining ?? Math.max(total - paid, 0));
      const status = (STR[LANG].invStatuses || {})[inv.status] || inv.status || '';
      const items = Array.isArray(inv.items) ? inv.items : [];
      const itemsHtml = items.length ? `<table><thead><tr><th>${esc(t('item'))}</th><th>${esc(t('qty'))}</th><th>${esc(t('price'))}</th><th>${esc(t('total'))}</th></tr></thead><tbody>${items.map(it => `<tr><td>${esc(it.description || it.title || '')}</td><td>${esc(it.qty ?? 1)}</td><td>${esc(fmtMoney(it.price ?? it.unit_price ?? 0, cur))}</td><td>${esc(fmtMoney((Number(it.qty ?? 1) * Number(it.price ?? it.unit_price ?? 0)), cur))}</td></tr>`).join('')}</tbody></table>` : '';
      return `<div class="track-invoice">
        <div class="track-invoice-top"><strong>${esc(inv.number || '')}</strong><span class="pill ${inv.status === 'paid' ? 'ok' : inv.status === 'overdue' ? 'warn' : ''}">${esc(status)}</span></div>
        ${itemsHtml}
        <div style="display:flex;justify-content:flex-end;flex-wrap:wrap;">
          <div class="track-invoice-totals">
            <div class="row"><span>${esc(t('subtotal'))}</span><span>${esc(fmtMoney(inv.amount ?? total, cur))}</span></div>
            ${Number(inv.tax_percent) ? `<div class="row"><span>${esc(t('tax'))} (${esc(inv.tax_percent)}%)</span><span>${esc(fmtMoney(total - Number(inv.amount ?? total), cur))}</span></div>` : ''}
            <div class="row total"><span>${esc(t('total'))}</span><span>${esc(fmtMoney(total, cur))}</span></div>
            <div class="row"><span>${esc(t('paid'))}</span><span>${esc(fmtMoney(paid, cur))}</span></div>
            <div class="row remaining"><span>${esc(t('remaining'))}</span><span>${esc(fmtMoney(remaining, cur))}</span></div>
            <div class="row"><span>${esc(t('due'))}</span><span>${esc(fmtDate(inv.due_at))}</span></div>
          </div>
        </div>
      </div>`;
    }).join('');
  }

  function render(p) {
    applyLang();
    const hasProgress = (Number(p.progress_percent||0) > 0) || p.is_completed;
    const img = document.getElementById('trackImage');
    const image = p.image_url || p.image || '';
    const logoEl = document.getElementById('trackLogo');
    const logoSrc = p.logo || '';
    if (logoEl) {
      logoEl.src = logoSrc || 'assets/images/logo.png';
      logoEl.style.display = logoSrc ? '' : 'none';
      logoEl.classList.toggle('loaded', !!logoSrc);
    }
    if (img) {
      img.style.display = (image && hasProgress) ? '' : 'none';
      if (image && hasProgress) { img.src = image; img.classList.add('show'); }
    }
    document.getElementById('trackTitle').textContent = pick(p.title) || p.slug || '—';
    document.getElementById('trackDesc').textContent = pick(p.short_description) || pick(p.full_description) || '';
    const statusLabel = (STR[LANG].statuses || {})[p.status] || p.status || '';
    const st = document.getElementById('trackStatus');
    st.textContent = statusLabel;
    st.className = 'pill ' + (['completed','delivered'].includes(p.status) ? 'ok' : ['on_hold','cancelled'].includes(p.status) ? 'no' : 'warn');
    const clientEl = document.getElementById('trackClient');
    const clientLabel = [p.client_name, p.company].filter(Boolean).join(' — ');
    clientEl.textContent = clientLabel || '';
    clientEl.style.display = clientLabel ? '' : 'none';
    const pct = Math.max(0, Math.min(100, Number(p.progress_percent || 0)));
    document.getElementById('trackProgressNum').textContent = pct + '%';
    document.getElementById('trackProgressBar').style.width = pct + '%';

    const meta = [];
    if (p.start_date) meta.push(`<span>${esc(t('start'))}: <b>${esc(fmtDate(p.start_date))}</b></span>`);
    if (p.deadline) meta.push(`<span>${esc(t('deadline'))}: <b>${esc(fmtDate(p.deadline))}</b></span>`);
    document.getElementById('trackMeta').innerHTML = meta.join('');

    const actions = [];
    const preview = p.preview_url || p.live_url;
    if (preview) actions.push(`<a class="btn btn-primary" href="${esc(preview)}" target="_blank" rel="noopener">${esc(t('preview'))}</a>`);
    if (p.live_url && preview !== p.live_url) actions.push(`<a class="btn btn-outline" href="${esc(p.live_url)}" target="_blank" rel="noopener">${esc(t('live'))}</a>`);
    if (p.download_url) actions.push(`<a class="btn btn-outline" href="${esc(p.download_url)}" target="_blank" rel="noopener">${esc(t('download'))}</a>`);
    if (p.video_url) actions.push(`<a class="btn btn-outline" href="${esc(p.video_url)}" target="_blank" rel="noopener">${esc(t('video'))}</a>`);
    document.getElementById('trackActions').innerHTML = actions.join('');

    const milestones = normalizeMilestones(p.milestones);
    document.getElementById('trackMilestones').innerHTML = milestones.length
      ? milestones.map(m => `<li class="${m.done ? 'done' : ''}"><span class="done-icon">${m.done ? '✓' : ''}</span><span>${esc(m.title)}</span>${m.due ? `<span class="ms-date">${esc(fmtDate(m.due))}</span>` : ''}</li>`).join('')
      : `<li><span>${esc(t('noMilestones'))}</span></li>`;

    const tech = Array.isArray(p.tech_stack) ? p.tech_stack : (Array.isArray(p.tech) ? p.tech : []);
    document.getElementById('trackTech').innerHTML = tech.length ? tech.map(x => `<span class="pill">${esc(x)}</span>`).join('') : '<span class="muted">—</span>';

    const gallery = Array.isArray(p.gallery) ? p.gallery.filter(Boolean) : [];
    const gEl = document.getElementById('trackGallery');
    if (gEl) {
      gEl.innerHTML = (hasProgress && gallery.length)
        ? gallery.map(u => `<img src="${esc(u)}" alt="">`).join('')
        : '';
    }

    renderInvoices(p.invoices || []);

    document.getElementById('trackLoading').classList.add('hidden');
    document.getElementById('trackError').classList.add('hidden');
    document.getElementById('trackContent').classList.remove('hidden');
  }

  async function loadLocalPortal(tok) {
    // Trial fallback: validate against local portal_tokens (hash), then assemble same shape as RPC.
    const tokens = await DB.getAll('portal_tokens', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []);
    const hash = await DB.hashToken(tok);
    const row = tokens.find(x => x.token_hash === hash && !x.revoked_at && (!x.expires_at || new Date(x.expires_at) > new Date()));
    if (!row) return null;
    const project = await DB.getById('projects', row.project_id);
    if (!project) return null;
    const [invoices, payments] = await Promise.all([
      DB.getAll('invoices', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
      DB.getAll('payments', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
    ]);
    const p = DB.normalizeProject ? DB.normalizeProject(project) : project;
    p.invoices = invoices.filter(i => String(i.project_id) === String(p.id)).map(i => {
      const paid = payments.filter(x => String(x.invoice_id) === String(i.id)).reduce((s, x) => s + Number(x.amount || 0), 0);
      const total = Number(i.total_amount ?? i.amount ?? 0);
      return { ...i, paid_amount: paid, remaining: Math.max(total - paid, 0) };
    });
    return p;
  }

  async function boot() {
    document.getElementById('trackYear').textContent = new Date().getFullYear();
    applyLang();
    document.querySelectorAll('[data-track-lang]').forEach(b => b.addEventListener('click', () => {
      LANG = b.dataset.trackLang;
      localStorage.setItem('r1_track_lang', LANG);
      const u = new URL(location.href); u.searchParams.set('lang', LANG); history.replaceState({}, '', u);
      bootRender();
    }));
    document.getElementById('trackPrintBtn')?.addEventListener('click', () => window.print());

    // Branding + contact links from public settings (already public-readable)
    try {
      const settings = await DB.getSettings();
      const logo = settings.logo_url || 'assets/images/logo.png';
      document.querySelectorAll('[data-brand-logo]').forEach(img => { img.src = logo; });
      const brand = (typeof settings.site_name === 'object'
        ? settings.site_name.ar || settings.site_name['ar']
        : (/[\u0600-\u06FF]/.test(settings.site_name || '') ? settings.site_name : ''))
        || 'رضوان بن يشو';
      document.querySelectorAll('[data-brand-name]').forEach(el => {
        el.textContent = brand;
        el.lang = 'ar';
        el.dir = 'rtl';
        el.style.unicodeBidi = 'isolate';
      });
      const errWa = document.querySelector('[data-wa-link]');
      if (errWa && settings.whatsapp) {
        const wa = settings.whatsapp.startsWith('http') ? settings.whatsapp : ('https://wa.me/' + settings.whatsapp.replace(/[^0-9]/g, ''));
        if (wa.length > 10) errWa.href = wa;
      } else if (errWa && settings.email) errWa.href = `mailto:${settings.email}`;
    } catch (e) { console.warn(e); }

    bootRender();
  }

  let cachedProject = null;
  async function bootRender() {
    applyLang();
    if (!token) { showError(); return; }
    try {
      let data = null;
      if (DB.isConfigured()) data = await DB.getClientProject(token);
      else data = await loadLocalPortal(token);
      cachedProject = data || null;
      if (!data) { showError(); return; }
      render(data);
    } catch (e) {
      console.warn(e);
      showError();
    }
  }
  function showError() {
    applyLang();
    document.getElementById('trackLoading').classList.add('hidden');
    document.getElementById('trackContent').classList.add('hidden');
    document.getElementById('trackError').classList.remove('hidden');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
