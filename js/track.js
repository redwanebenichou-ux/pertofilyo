/* Simple Client Portal (track.html): project, stages, latest update, invoices.
   Data: get_client_portal(token, pin). Comprehensive workspace data remains
   in the database/admin, but this page neither requests nor renders it. */
(function () {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const arr = (v) => (Array.isArray(v) ? v : []);
  const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const pick = (obj, lang) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj.trim();
    return String(obj[lang] || obj.ar || obj.en || obj.fr || '').trim();
  };
  const realUrl = (u, opts) => (typeof window !== 'undefined' && window.R1Empty
    ? window.R1Empty.realUrl(u, opts)
    : (/^https?:\/\//i.test(String(u ?? '').trim()) && !/(example\.|your[-_]|placeholder|placehold\.)/i.test(String(u)) ? String(u).trim() : ''));
  const isBlankText = (v) => !pick(v, 'ar') && !pick(v, 'en') && !pick(v, 'fr');
  const STR = {
    ar: {
      skip:'تخطَّ إلى المحتوى', subtitle:'متابعة المشروع', loading:'جارٍ تحميل مشروعك…',
      errorTitle:'رابط غير صالح', errorText:'هذا الرابط غير صالح أو منتهٍ أو تم إلغاؤه. تواصل معنا للحصول على رابط جديد.',
      contact:'تواصل معنا', pinTitle:'أدخل رمز PIN', pinText:'صفحة مشروعك محمية برمز PIN أرسلناه إليك.',
      pinSubmit:'فتح صفحة المشروع', pinWrong:'رمز PIN غير صحيح. حاول مرة أخرى.',
      pinLocked:'تم قفل إدخال الرمز مؤقتًا. حاول بعد', pinMinutes:'دقيقة',
      project:'معلومات المشروع', progress:'نسبة الإنجاز', deadline:'تاريخ التسليم المتوقع', status:'الحالة',
      stages:'مراحل المشروع', noStages:'لم تُضف مراحل بعد.', latestUpdate:'آخر تحديث', noUpdate:'لا توجد تحديثات بعد.',
      invoices:'الفواتير', noInvoices:'لا توجد فواتير بعد.', total:'الإجمالي', paid:'المدفوع', remaining:'المتبقي',
      paymentStatus:'حالة الدفع', invoice:'فاتورة', issued:'تاريخ الإصدار', due:'تاريخ الاستحقاق',
      viewPdf:'مشاهدة / تحميل PDF', item:'البند', qty:'الكمية', price:'السعر',
      stageDone:'مكتملة', stageCurrent:'قيد التنفيذ', stagePending:'لم تبدأ',
      statuses:{inquiry:'استفسار',quoted:'تم تقديم عرض',deposit_paid:'تم الدفع الأولي',in_progress:'قيد التنفيذ',delivered:'تم التسليم',completed:'مكتمل',on_hold:'متوقف مؤقتًا',cancelled:'ملغي'},
      payStatuses:{paid:'مدفوعة',partially_paid:'مدفوعة جزئيًا',overdue:'متأخرة',unpaid:'غير مدفوعة',sent:'غير مدفوعة',no_invoices:'لا توجد فواتير'}
    },
    fr: {
      skip:'Aller au contenu', subtitle:'Suivi du projet', loading:'Chargement de votre projet…',
      errorTitle:'Lien invalide', errorText:'Ce lien est invalide, expiré ou révoqué. Contactez-nous pour en recevoir un nouveau.',
      contact:'Nous contacter', pinTitle:'Entrez le code PIN', pinText:'La page de votre projet est protégée par le code PIN que nous vous avons envoyé.',
      pinSubmit:'Ouvrir le projet', pinWrong:'Code PIN incorrect. Réessayez.',
      pinLocked:'Saisie du code temporairement bloquée. Réessayez dans', pinMinutes:'minute(s)',
      project:'Informations du projet', progress:'Progression', deadline:'Livraison prévue', status:'Statut',
      stages:'Étapes du projet', noStages:'Aucune étape pour le moment.', latestUpdate:'Dernière mise à jour', noUpdate:'Aucune mise à jour pour le moment.',
      invoices:'Factures', noInvoices:'Aucune facture pour le moment.', total:'Total', paid:'Payé', remaining:'Reste à payer',
      paymentStatus:'Statut du paiement', invoice:'Facture', issued:'Date d’émission', due:'Date d’échéance',
      viewPdf:'Voir / télécharger le PDF', item:'Article', qty:'Qté', price:'Prix',
      stageDone:'Terminée', stageCurrent:'En cours', stagePending:'Pas encore commencée',
      statuses:{inquiry:'Demande',quoted:'Devis envoyé',deposit_paid:'Acompte reçu',in_progress:'En cours',delivered:'Livré',completed:'Terminé',on_hold:'En pause',cancelled:'Annulé'},
      payStatuses:{paid:'Payée',partially_paid:'Partiellement payée',overdue:'En retard',unpaid:'Non payée',sent:'Non payée',no_invoices:'Aucune facture'}
    },
    en: {
      skip:'Skip to content', subtitle:'Project tracking', loading:'Loading your project…',
      errorTitle:'Invalid link', errorText:'This link is invalid, expired, or revoked. Contact us for a new link.',
      contact:'Contact us', pinTitle:'Enter PIN', pinText:'Your project page is protected by the PIN we sent you.',
      pinSubmit:'Open project page', pinWrong:'Incorrect PIN. Please try again.',
      pinLocked:'PIN entry is temporarily locked. Try again in', pinMinutes:'minute(s)',
      project:'Project information', progress:'Progress', deadline:'Expected delivery', status:'Status',
      stages:'Project stages', noStages:'No stages yet.', latestUpdate:'Latest update', noUpdate:'No updates yet.',
      invoices:'Invoices', noInvoices:'No invoices yet.', total:'Total', paid:'Paid', remaining:'Remaining',
      paymentStatus:'Payment status', invoice:'Invoice', issued:'Issue date', due:'Due date',
      viewPdf:'View / download PDF', item:'Item', qty:'Qty', price:'Price',
      stageDone:'Completed', stageCurrent:'In progress', stagePending:'Not started',
      statuses:{inquiry:'Inquiry',quoted:'Quote sent',deposit_paid:'Deposit paid',in_progress:'In progress',delivered:'Delivered',completed:'Completed',on_hold:'On hold',cancelled:'Cancelled'},
      payStatuses:{paid:'Paid',partially_paid:'Partially paid',overdue:'Overdue',unpaid:'Unpaid',sent:'Unpaid',no_invoices:'No invoices'}
    }
  };
  const strings = (lang) => STR[lang] || STR.ar;
  function stageStatus(stage) {
    const raw = String((stage && (stage.status || stage.state)) || 'pending').toLowerCase();
    if (['done','completed','complete'].includes(raw)) return 'done';
    if (['in_progress','in-progress','current','active','doing'].includes(raw)) return 'in_progress';
    return 'pending';
  }
  function normalizeStages(data) {
    return arr(data && data.stages).map((stage) => typeof stage === 'string'
      ? { title: stage, status: 'pending' }
      : { title: stage && (stage.title ?? stage.name ?? stage.label ?? ''), status: stageStatus(stage) }
    ).filter((stage) => !isBlankText(stage.title));
  }
  function invoiceStatus(inv, now) {
    const total = Math.max(num(inv && (inv.total_amount ?? inv.amount)), 0);
    const paid = Math.max(num(inv && inv.paid_amount), 0);
    const remaining = inv && inv.remaining != null ? Math.max(num(inv.remaining), 0) : Math.max(total - paid, 0);
    if (total > 0 && remaining <= 0) return 'paid';
    const due = inv && inv.due_at ? new Date(String(inv.due_at).slice(0, 10) + 'T23:59:59') : null;
    if (due && !Number.isNaN(due.getTime()) && due.getTime() < (now || Date.now()) && remaining > 0) return 'overdue';
    if (paid > 0) return 'partially_paid';
    return 'unpaid';
  }
  function summarizeInvoices(invoices, preferredCurrency, now) {
    const byCurrency = new Map();
    arr(invoices).forEach((inv) => {
      const currency = inv.currency || preferredCurrency || 'DZD';
      const total = Math.max(num(inv.total_amount ?? inv.amount), 0);
      const paid = Math.min(Math.max(num(inv.paid_amount), 0), total);
      const remaining = inv.remaining != null ? Math.max(num(inv.remaining), 0) : Math.max(total - paid, 0);
      const current = byCurrency.get(currency) || { currency, total:0, paid:0, remaining:0, overdue:false };
      current.total += total; current.paid += paid; current.remaining += remaining;
      current.overdue = current.overdue || invoiceStatus(inv, now) === 'overdue';
      byCurrency.set(currency, current);
    });
    return Array.from(byCurrency.values()).map((s) => ({
      ...s,
      status: s.total > 0 && s.remaining <= 0 ? 'paid' : s.overdue ? 'overdue' : s.paid > 0 ? 'partially_paid' : 'unpaid'
    })).sort((a, b) => a.currency === preferredCurrency ? -1 : b.currency === preferredCurrency ? 1 : a.currency.localeCompare(b.currency));
  }
  function fmtMoney(value, currency, lang) {
    try {
      return new Intl.NumberFormat(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-US', {
        style:'currency', currency:currency || 'DZD', maximumFractionDigits:2
      }).format(num(value));
    } catch { return `${num(value).toLocaleString(lang === 'ar' ? 'ar-DZ' : 'en-US')} ${currency || 'DZD'}`; }
  }
  function fmtDate(value, lang) {
    if (!value || !String(value).trim()) return '';
    const date = new Date(String(value).length <= 10 ? `${value}T12:00:00` : value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString(lang === 'ar' ? 'ar-DZ' : lang === 'fr' ? 'fr-FR' : 'en-US', {
      year:'numeric', month:'long', day:'numeric'
    });
  }
  function statusPill(status, lang) {
    const s = strings(lang);
    const cls = ['paid','completed','delivered'].includes(status) ? 'ok'
      : ['overdue','cancelled'].includes(status) ? 'no'
      : ['partially_paid','in_progress','on_hold'].includes(status) ? 'warn' : '';
    return `<span class="pill ${cls}">${esc(s.payStatuses[status] || s.statuses[status] || status || '—')}</span>`;
  }
  function renderHTML(data, lang) {
    lang = STR[lang] ? lang : 'ar';
    const s = strings(lang);
    const project = (data && data.project) || {};
    const title = pick(project.title, lang) || s.project;
    const description = pick(project.short_description, lang);
    const progress = Math.min(100, Math.max(0, num(project.progress_percent)));
    const stages = normalizeStages(data);
    const rawUpdate = data && data.latest_update;
    const update = rawUpdate && (pick(rawUpdate.title, lang) || pick(rawUpdate.body, lang) || realUrl(rawUpdate.image_url, { image: true }))
      ? rawUpdate : null;
    const financials = (data && data.financials) || {};
    const invoices = arr(financials.invoices);
    const summaries = (arr(financials.summaries).length
      ? financials.summaries
      : summarizeInvoices(invoices, financials.currency || project.currency || 'DZD'))
      .filter((summary) => invoices.length || num(summary.total) > 0 || num(summary.paid) > 0 || num(summary.remaining) > 0);
    const stageIcon = { done:'✓', in_progress:'●', pending:'' };
    const stageLabel = { done:s.stageDone, in_progress:s.stageCurrent, pending:s.stagePending };
    const deadline = fmtDate(project.deadline, lang);
    const statusText = s.statuses[project.status] || pick(project.status, lang) || s.statuses.in_progress;
    const facts = [
      `<div><dt>${esc(s.status)}</dt><dd>${esc(statusText)}</dd></div>`,
      deadline ? `<div><dt>${esc(s.deadline)}</dt><dd>${esc(deadline)}</dd></div>` : ''
    ].filter(Boolean).join('');
    const stagesSection = stages.length ? `
      <section class="portal-card" data-section="stages" aria-labelledby="portalStagesTitle">
        <h2 id="portalStagesTitle">${esc(s.stages)}</h2>
        <ol class="portal-timeline">${stages.map((stage) => `
          <li class="portal-stage ${stage.status}">
            <span class="portal-stage-dot" aria-hidden="true">${stageIcon[stage.status]}</span>
            <span class="portal-stage-title">${esc(pick(stage.title, lang))}</span>
            <span class="portal-stage-state">${esc(stageLabel[stage.status])}</span>
          </li>`).join('')}</ol>
      </section>` : '';
    const updateDate = update ? fmtDate(update.update_date || update.created_at, lang) : '';
    const updateImage = update ? realUrl(update.image_url, { image: true }) : '';
    const updateSection = update ? `
      <section class="portal-card" data-section="latest-update" aria-labelledby="portalUpdateTitle">
        <div class="portal-section-head">
          <h2 id="portalUpdateTitle">${esc(s.latestUpdate)}</h2>
          ${updateDate ? `<time>${esc(updateDate)}</time>` : ''}
        </div>
        ${pick(update.title, lang) ? `<h3 class="portal-update-title">${esc(pick(update.title, lang))}</h3>` : ''}
        ${pick(update.body, lang) ? `<p class="portal-update-body">${esc(pick(update.body, lang))}</p>` : ''}
        ${updateImage ? `<img class="portal-update-image" src="${esc(updateImage)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
      </section>` : '';
    const invoicesSection = (summaries.length || invoices.length) ? `
      <section class="portal-card" data-section="invoices" aria-labelledby="portalInvoicesTitle">
        <h2 id="portalInvoicesTitle">${esc(s.invoices)}</h2>
        ${summaries.map((summary) => `
          <div class="portal-finance-summary">
            <div><span>${esc(s.total)}</span><strong>${esc(fmtMoney(summary.total, summary.currency, lang))}</strong></div>
            <div><span>${esc(s.paid)}</span><strong>${esc(fmtMoney(summary.paid, summary.currency, lang))}</strong></div>
            <div><span>${esc(s.remaining)}</span><strong>${esc(fmtMoney(summary.remaining, summary.currency, lang))}</strong></div>
            <div><span>${esc(s.paymentStatus)}</span>${statusPill(summary.status, lang)}</div>
          </div>`).join('')}
        ${invoices.length ? `<div class="portal-invoice-list">${invoices.map((inv, index) => {
          const issued = fmtDate(inv.issued_at, lang);
          const due = fmtDate(inv.due_at, lang);
          return `
          <article class="portal-invoice">
            <div class="portal-invoice-main">
              <strong><bdi>${esc(pick(inv.number, lang) || `${s.invoice} ${index + 1}`)}</bdi></strong>
              ${issued ? `<span>${esc(s.issued)}: ${esc(issued)}</span>` : ''}
              ${due ? `<span>${esc(s.due)}: ${esc(due)}</span>` : ''}
            </div>
            <div class="portal-invoice-side">
              <strong>${esc(fmtMoney(inv.total_amount ?? inv.amount, inv.currency, lang))}</strong>
              ${statusPill(invoiceStatus(inv), lang)}
              <button type="button" class="btn btn-outline btn-sm" data-invoice-pdf="${index}">${esc(s.viewPdf)}</button>
            </div>
          </article>`;
        }).join('')}</div>` : ''}
      </section>` : '';
    return `
      <section class="portal-card portal-project" data-section="project" aria-labelledby="portalProjectTitle">
        <div class="portal-project-top">
          <div>
            <p class="portal-eyebrow">${esc(s.project)}</p>
            <h1 id="portalProjectTitle">${esc(title)}</h1>
            ${description ? `<p class="portal-description">${esc(description)}</p>` : ''}
          </div>
          ${statusPill(project.status || 'in_progress', lang)}
        </div>
        <div class="portal-progress" aria-label="${esc(s.progress)}: ${progress}%">
          <div class="portal-progress-head"><span>${esc(s.progress)}</span><strong dir="ltr">${progress}%</strong></div>
          <div class="portal-progress-track"><div style="width:${progress}%"></div></div>
        </div>
        <dl class="portal-facts">${facts}</dl>
      </section>${stagesSection}${updateSection}${invoicesSection}`;
  }
  function invoiceDocumentHTML(data, invoice, lang) {
    lang = STR[lang] ? lang : 'ar';
    const s = strings(lang);
    const project = (data && data.project) || {};
    const total = Math.max(num(invoice.total_amount ?? invoice.amount), 0);
    const paid = Math.min(Math.max(num(invoice.paid_amount), 0), total);
    const remaining = invoice.remaining != null ? Math.max(num(invoice.remaining), 0) : Math.max(total - paid, 0);
    const items = arr(invoice.items).filter((item) => pick(item.description || item.title || item.name, lang) || num(item.price ?? item.unit_price ?? item.amount) > 0);
    const rows = items.length ? items.map((item) => {
      const qty = num(item.qty ?? item.quantity ?? 1) || 1;
      const price = num(item.price ?? item.unit_price ?? item.amount);
      return `<tr><td>${esc(pick(item.description || item.title || item.name, lang))}</td><td>${esc(qty)}</td><td>${esc(fmtMoney(price, invoice.currency, lang))}</td><td>${esc(fmtMoney(qty * price, invoice.currency, lang))}</td></tr>`;
    }).join('') : `<tr><td>${esc(pick(project.title, lang) || s.invoice)}</td><td>1</td><td>${esc(fmtMoney(total, invoice.currency, lang))}</td><td>${esc(fmtMoney(total, invoice.currency, lang))}</td></tr>`;
    return `<!DOCTYPE html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head><meta charset="UTF-8"><title>${esc(s.invoice)} ${esc(invoice.number || '')} — Red1 Studio</title>
<style>
body{font-family:'Playpen Sans Arabic',Arial,sans-serif;color:#171310;margin:42px;line-height:1.7}
header{display:flex;justify-content:space-between;gap:24px;border-bottom:3px solid #d1001f;padding-bottom:18px}
h1{margin:0;font-size:28px}.brand{font-weight:800}.muted{color:#6f6259}
.meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:24px 0}
.meta div{background:#faf7f4;border:1px solid #eee4dc;border-radius:12px;padding:12px}
.meta span{display:block;color:#6f6259;font-size:13px}table{width:100%;border-collapse:collapse;margin:20px 0}
th,td{border-bottom:1px solid #e8ddd4;padding:11px;text-align:start}th{background:#faf7f4}
.totals{margin-inline-start:auto;width:min(360px,100%)}.totals div{display:flex;justify-content:space-between;padding:7px 0}
.totals .grand{border-top:2px solid #171310;font-weight:800;font-size:18px}
@media print{body{margin:14mm}}
</style></head><body>
<header><div><div class="brand">Red1 Studio</div>${pick(project.title, lang) ? `<div class="muted">${esc(pick(project.title, lang))}</div>` : ''}</div>
<div><h1>${esc(s.invoice)}</h1>${pick(invoice.number, lang) ? `<div><bdi>${esc(pick(invoice.number, lang))}</bdi></div>` : ''}</div></header>
<section class="meta">
${pick(invoice.client_name, lang) ? `<div><span>${esc(s.contact)}</span><strong>${esc(pick(invoice.client_name, lang))}</strong></div>` : ''}
${fmtDate(invoice.issued_at, lang) ? `<div><span>${esc(s.issued)}</span><strong>${esc(fmtDate(invoice.issued_at, lang))}</strong></div>` : ''}
${fmtDate(invoice.due_at, lang) ? `<div><span>${esc(s.due)}</span><strong>${esc(fmtDate(invoice.due_at, lang))}</strong></div>` : ''}
<div><span>${esc(s.paymentStatus)}</span><strong>${esc(s.payStatuses[invoiceStatus(invoice)] || '')}</strong></div>
</section>
<table><thead><tr><th>${esc(s.item)}</th><th>${esc(s.qty)}</th><th>${esc(s.price)}</th><th>${esc(s.total)}</th></tr></thead><tbody>${rows}</tbody></table>
<section class="totals">
<div class="grand"><span>${esc(s.total)}</span><strong>${esc(fmtMoney(total, invoice.currency, lang))}</strong></div>
<div><span>${esc(s.paid)}</span><strong>${esc(fmtMoney(paid, invoice.currency, lang))}</strong></div>
<div><span>${esc(s.remaining)}</span><strong>${esc(fmtMoney(remaining, invoice.currency, lang))}</strong></div>
</section>
<script>window.addEventListener('load',function(){setTimeout(function(){window.print();},250);});<\/script>
</body></html>`;
  }
  const api = { esc, pick, stageStatus, normalizeStages, invoiceStatus, summarizeInvoices, renderHTML, invoiceDocumentHTML };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.SimpleClientPortal = api;
  if (typeof document === 'undefined') return;

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const params = new URLSearchParams(location.search);
  const token = (params.get('t') || params.get('token') || '').trim();
  let LANG = params.get('lang') || localStorage.getItem('r1_track_lang') || 'ar';
  if (!STR[LANG]) LANG = 'ar';
  let PIN = '';
  let pinKey = '';
  let DATA = null;
  const t = (key) => strings(LANG)[key] || key;

  async function tokenHashKey() {
    try {
      const hash = await window.DB.hashToken(token || 'empty');
      return `r1_portal_pin_${hash.slice(0, 24)}`;
    } catch { return 'r1_portal_pin'; }
  }
  function applyStaticLang() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    document.title = `${t('subtitle')} — Red1 Studio`;
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-track-lang]').forEach((button) => {
      const active = button.dataset.trackLang === LANG;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  function showOnly(id) {
    ['trackLoading','trackError','trackPin','trackContent'].forEach((key) => {
      document.getElementById(key).classList.toggle('hidden', key !== id);
    });
  }
  function showError() { showOnly('trackError'); }
  function showPin(lockedUntil) {
    showOnly('trackPin');
    const error = $('#trackPinError');
    const submit = $('#trackPinSubmit');
    if (lockedUntil && new Date(lockedUntil) > new Date()) {
      const mins = Math.max(1, Math.ceil((new Date(lockedUntil) - Date.now()) / 60000));
      error.textContent = `${t('pinLocked')} ${mins} ${t('pinMinutes')}.`;
      submit.disabled = true;
      setTimeout(() => { submit.disabled = false; error.textContent = ''; }, Math.min(mins * 60000, 300000));
    } else if (PIN) {
      error.textContent = t('pinWrong');
      PIN = '';
      try { sessionStorage.removeItem(pinKey); } catch {}
    } else error.textContent = '';
    setTimeout(() => $('#trackPinInput').focus(), 50);
  }
  function render() {
    if (!DATA) return;
    $('#trackContent').innerHTML = renderHTML(DATA, LANG);
    showOnly('trackContent');
    $$('[data-invoice-pdf]').forEach((button) => button.addEventListener('click', () => {
      const invoice = arr(DATA.financials && DATA.financials.invoices)[Number(button.dataset.invoicePdf)];
      if (!invoice) return;
      const win = window.open('', '_blank');
      if (!win) return;
      win.document.open();
      win.document.write(invoiceDocumentHTML(DATA, invoice, LANG));
      win.document.close();
    }));
  }
  async function loadLocalPortal() {
    const [tokens, updates, invoices, payments] = await Promise.all([
      DB.getAll('portal_tokens', { publishedOnly:false, orderBy:'created_at', asc:false }).catch(() => []),
      DB.getAll('project_updates', { publishedOnly:false, orderBy:'update_date', asc:false }).catch(() => []),
      DB.getAll('invoices', { publishedOnly:false, orderBy:'created_at', asc:false }).catch(() => []),
      DB.getAll('payments', { publishedOnly:false, orderBy:'created_at', asc:false }).catch(() => [])
    ]);
    const hash = await DB.hashToken(token);
    const row = tokens.find((x) => x.token_hash === hash && !x.revoked_at &&
      (!x.expires_at || new Date(x.expires_at) > new Date()));
    if (!row) return null;
    if (row.pin_hash) {
      if (!PIN) return { pin_required:true, locked_until:row.pin_locked_until || null };
      if (await DB.hashToken(`red1-pin:${PIN}`) !== row.pin_hash) {
        return { pin_required:true, locked_until:null };
      }
    }
    const raw = await DB.getById('projects', row.project_id);
    if (!raw) return null;
    const p = DB.normalizeProject ? DB.normalizeProject(raw) : raw;
    const mineInvoices = invoices
      .filter((i) => String(i.project_id) === String(p.id) && !['draft','cancelled'].includes(i.status || 'draft'))
      .map((i) => {
        const currency = i.currency || p.currency || 'DZD';
        const paid = payments
          .filter((x) => String(x.invoice_id) === String(i.id) && (x.currency || currency) === currency)
          .reduce((sum, x) => sum + num(x.amount), 0);
        const total = Math.max(num(i.total_amount ?? i.amount), 0);
        const invoice = {
          id:i.id, number:i.number, client_name:i.client_name || '', items:arr(i.items),
          total_amount:total, paid_amount:Math.min(Math.max(paid, 0), total),
          remaining:Math.max(total - Math.max(paid, 0), 0), currency,
          issued_at:i.issued_at, due_at:i.due_at, created_at:i.created_at
        };
        invoice.status = invoiceStatus(invoice);
        return invoice;
      })
      .sort((a, b) => String(b.issued_at || b.created_at || '').localeCompare(String(a.issued_at || a.created_at || '')));
    const latest = updates
      .filter((u) => String(u.project_id) === String(p.id))
      .sort((a, b) => String(b.update_date || b.created_at || '').localeCompare(String(a.update_date || a.created_at || '')))[0] || null;
    return {
      pin_required:false,
      project:{
        title:p.title, short_description:p.short_description, status:p.status,
        progress_percent:p.progress_percent, deadline:p.deadline, currency:p.currency || 'DZD'
      },
      stages: arr(p.milestones).length ? p.milestones : arr(p.timeline),
      latest_update: latest ? {
        title:latest.title || '', body:latest.body || '', image_url:latest.image_url || '',
        update_date:latest.update_date, created_at:latest.created_at
      } : null,
      financials:{
        currency:p.currency || 'DZD',
        summaries:summarizeInvoices(mineInvoices, p.currency || 'DZD'),
        invoices:mineInvoices
      }
    };
  }
  async function load() {
    if (!token) { showError(); return; }
    showOnly('trackLoading');
    let data;
    try {
      data = window.DB && DB.isConfigured()
        ? await DB.getClientPortal(token, PIN || null)
        : await loadLocalPortal();
    } catch (error) {
      // No legacy/workspace fallback: that payload exposes far more than
      // this simple page is allowed to show.
      console.warn(error);
      showError();
      return;
    }
    if (!data) { showError(); return; }
    if (data.pin_required) { showPin(data.locked_until); return; }
    DATA = data;
    render();
  }
  async function boot() {
    $('#trackYear').textContent = new Date().getFullYear();
    applyStaticLang();
    pinKey = await tokenHashKey();
    try { PIN = sessionStorage.getItem(pinKey) || ''; } catch { PIN = ''; }
    $$('[data-track-lang]').forEach((button) => button.addEventListener('click', () => {
      LANG = button.dataset.trackLang;
      try { localStorage.setItem('r1_track_lang', LANG); } catch {}
      const url = new URL(location.href);
      url.searchParams.set('lang', LANG);
      history.replaceState({}, '', url);
      applyStaticLang();
      render();
    }));
    $('#trackPin').addEventListener('submit', async (event) => {
      event.preventDefault();
      PIN = $('#trackPinInput').value.trim();
      if (!PIN) return;
      try { sessionStorage.setItem(pinKey, PIN); } catch {}
      $('#trackPinSubmit').disabled = true;
      await load();
      $('#trackPinSubmit').disabled = false;
    });
    try {
      const settings = await DB.getSettings();
      const logo = realUrl(settings.logo_url, { image: true });
      $$('[data-brand-logo]').forEach((img) => {
        img.hidden = !logo;
        if (logo) img.src = logo; else img.removeAttribute('src');
      });
      const contact = $('[data-contact-link]');
      const waRaw = String(settings.whatsapp || '').trim();
      const waHref = realUrl(/^https?:\/\//i.test(waRaw) ? waRaw
        : (waRaw.replace(/[^0-9]/g, '').length >= 9 ? `https://wa.me/${waRaw.replace(/[^0-9]/g, '')}` : ''), { externalOnly: true });
      const email = window.R1Empty ? R1Empty.realEmail(settings.email) : '';
      if (contact && waHref) contact.href = waHref;
      else if (contact && email) contact.href = `mailto:${email}`;
    } catch (error) { console.warn(error); }
    await load();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && DATA) load();
    });
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('track-sw.js', { scope:'./' }).catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
