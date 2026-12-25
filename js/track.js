/* Client project tracking page — secret link only, no account/login.
   - With Supabase: calls `get_client_project(token)` (9-section safe JSON),
     `post_client_message(token, kind, body)` and `confirm_project_delivery(token)`.
   - Local trial: same shape assembled from localStorage with progressive unlock.
   Client name/financial/private fields are NEVER returned by the RPC. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  const params = new URLSearchParams(location.search);
  const token = (params.get('t') || params.get('token') || '').trim();
  let LANG = params.get('lang') || localStorage.getItem('r1_track_lang') || (navigator.language || 'ar').slice(0,2);
  if (!['ar','fr','en'].includes(LANG)) LANG = 'ar';

  const STR = {
    ar: {
      subtitle:'متابعة المشروع', loading:'جاري تحميل بيانات مشروعك…', errorTitle:'رابط غير صالح',
      errorText:'عذراً، هذا الرابط غير صالح أو منتهٍ أو تم إلغاؤه. تواصل معنا للحصول على رابط جديد.', contact:'تواصل معنا',
      progress:'نسبة الإنجاز', status:'الحالة', start:'تاريخ البداية', deadline:'التسليم المتوقع', lastUpdate:'آخر تحديث',
      timeline:'الجدول الزمني للمشروع', tasks:'المهام والتقدم', doneTasks:'مكتملة', inProgressTasks:'قيد التنفيذ', pendingTasks:'قيد الانتظار',
      previewTitle:'المعاينة المباشرة', preview:'معاينة المشروع', previewLocked:'ستُفتح المعاينة المباشرة وصور الواجهات تدريجياً مع تقدّم المشروع.',
      version:'الإصدار', files:'الملفات والمستندات', noFiles:'لا توجد ملفات متاحة حالياً.', invoices:'المدفوعات والفواتير',
      print:'طباعة / حفظ PDF', downloadPdf:'تحميل PDF', noInvoice:'لا توجد فواتير بعد.',
      note:'المبالغ المدفوعة والمتبقية محدّثة من لوحة إدارة Red1 Studio. لأي استفسار تواصل معنا.',
      projectCost:'تكلفة المشروع', deposit1:'الدفعة الأولى', deposit2:'الدفعة الثانية', paid:'المدفوع', remaining:'المتبقي',
      paymentRecords:'سجل المدفوعات', noPayments:'لا توجد مدفوعات مسجلة بعد.', paymentDate:'التاريخ', paymentMethod:'الطريقة', paymentAmount:'المبلغ', paymentStatus:'الحالة',
      activity:'سجل النشاط', noUpdates:'لا توجد تحديثات بعد.', comm:'التواصل والملاحظات', noMessages:'لا توجد رسائل بعد.',
      msgPlaceholder:'اكتب رسالتك أو ملاحظتك أو طلب التعديل...', send:'إرسال', sending:'جاري الإرسال...',
      kindMessage:'رسالة', kindFeedback:'ملاحظة', kindChange_request:'طلب تعديل', kindBug_report:'إبلاغ عن مشكلة', kindDesign_approval:'اعتماد التصميم', kindReply:'رد المطور',
      delivery:'تسليم المشروع', deliveryReady:'المشروع جاهز للتسليم', deliveryPending:'سيتم توفير رابط المشروع النهائي والملفات عند التسليم.',
      deliveryUrl:'رابط المشروع النهائي', deliveryFiles:'ملفات التسليم', deliverySource:'الكود المصدري (إن تم الاتفاق عليه)',
      deliveryDocs:'التوثيق التقني ودليل الاستخدام', deliveryDate:'تاريخ التسليم', confirmDelivery:'تأكيد الاستلام',
      confirmed:'تم تأكيد الاستلام', confirmAsk:'هل استلمت المشروع وملفاته ووافق عليها؟ لا يمكن التراجع عن التأكيد.',
      item:'البيان', qty:'الكمية', price:'السعر', total:'المجموع', issued:'تاريخ الإصدار', due:'الاستحقاق',
      fileCategories:{requirements:'وثيقة المتطلبات',designs:'التصاميم الأولية',mockups:'مخططات UI/UX',pdf:'ملفات PDF',screens:'صور الواجهات',doc:'مستندات المشروع',final:'النسخة النهائية'},
      statuses:{inquiry:'استفسار', quoted:'تم تقديم عرض', deposit_paid:'تم الدفع الأولي', in_progress:'قيد التطوير', delivered:'تم التسليم', completed:'مكتمل', on_hold:'متوقف مؤقتاً', cancelled:'ملغي'},
      invStatuses:{draft:'مسودة', sent:'مُرسلة', partially_paid:'مدفوعة جزئياً', paid:'مدفوعة', overdue:'متأخرة', cancelled:'ملغاة'},
      taskGroups:[['done','مكتملة','✅'],['in_progress','قيد التنفيذ','🔄'],['pending','قيد الانتظار','⏳']]
    },
    fr: {
      subtitle:'Suivi du projet', loading:'Chargement de votre projet…', errorTitle:'Lien invalide',
      errorText:'Ce lien est invalide, expiré ou révoqué. Contactez-nous pour un nouveau lien.', contact:'Nous contacter',
      progress:'Progression', status:'Statut', start:'Date de début', deadline:'Livraison prévue', lastUpdate:'Dernière mise à jour',
      timeline:'Calendrier du projet', tasks:'Tâches et progression', doneTasks:'Terminées', inProgressTasks:'En cours', pendingTasks:'En attente',
      previewTitle:'Aperçu en direct', preview:'Aperçu du projet', previewLocked:'L’aperçu et les captures d’écran seront débloqués progressivement.',
      version:'Version', files:'Fichiers et documents', noFiles:'Aucun fichier disponible pour le moment.', invoices:'Paiements et factures',
      print:'Imprimer / PDF', downloadPdf:'Télécharger PDF', noInvoice:'Aucune facture pour le moment.',
      note:'Les montants payés et restants sont mis à jour depuis le tableau de bord Red1 Studio.',
      projectCost:'Coût du projet', deposit1:'Acompte 1', deposit2:'Acompte 2', paid:'Payé', remaining:'Reste',
      paymentRecords:'Historique des paiements', noPayments:'Aucun paiement enregistré.', paymentDate:'Date', paymentMethod:'Méthode', paymentAmount:'Montant', paymentStatus:'Statut',
      activity:'Journal d’activité', noUpdates:'Aucune mise à jour.', comm:'Communication et retours', noMessages:'Aucun message.',
      msgPlaceholder:'Écrivez votre message, retour ou demande de modification...', send:'Envoyer', sending:'Envoi...',
      kindMessage:'Message', kindFeedback:'Retour', kindChange_request:'Demande de modification', kindBug_report:'Signalement de bug', kindDesign_approval:'Validation du design', kindReply:'Réponse du développeur',
      delivery:'Livraison du projet', deliveryReady:'Projet prêt à être livré', deliveryPending:'Le lien final et les fichiers seront disponibles à la livraison.',
      deliveryUrl:'Lien final du projet', deliveryFiles:'Fichiers de livraison', deliverySource:'Code source (si convenu)',
      deliveryDocs:'Documentation technique et guide utilisateur', deliveryDate:'Date de livraison', confirmDelivery:'Confirmer la réception',
      confirmed:'Réception confirmée', confirmAsk:'Avez-vous reçu et validé le projet et ses fichiers ? Cette action est irréversible.',
      item:'Désignation', qty:'Qté', price:'Prix', total:'Total', issued:'Émise le', due:'Échéance',
      fileCategories:{requirements:'Cahier des charges',designs:'Designs initiaux',mockups:'Maquettes UI/UX',pdf:'Fichiers PDF',screens:'Captures d’écran',doc:'Documents du projet',final:'Version finale'},
      statuses:{inquiry:'Demande', quoted:'Devis envoyé', deposit_paid:'Acompte reçu', in_progress:'En cours de développement', delivered:'Livré', completed:'Terminé', on_hold:'En pause', cancelled:'Annulé'},
      invStatuses:{draft:'Brouillon', sent:'Envoyée', partially_paid:'Partiellement payée', paid:'Payée', overdue:'En retard', cancelled:'Annulée'},
      taskGroups:[['done','Terminées','✅'],['in_progress','En cours','🔄'],['pending','En attente','⏳']]
    },
    en: {
      subtitle:'Project tracking', loading:'Loading your project…', errorTitle:'Invalid link',
      errorText:'Sorry, this link is invalid, expired or revoked. Contact us for a new link.', contact:'Contact us',
      progress:'Progress', status:'Status', start:'Start date', deadline:'Expected delivery', lastUpdate:'Last update',
      timeline:'Project Timeline', tasks:'Tasks & Progress', doneTasks:'Completed', inProgressTasks:'In Progress', pendingTasks:'Pending',
      previewTitle:'Live Preview', preview:'Preview Project', previewLocked:'Live preview and interface images unlock progressively as work advances.',
      version:'Version', files:'Files & Documents', noFiles:'No files available yet.', invoices:'Payments & Invoices',
      print:'Print / Save PDF', downloadPdf:'Download PDF', noInvoice:'No invoices yet.',
      note:'Paid and remaining amounts are updated from the Red1 Studio dashboard. Questions? Contact us.',
      projectCost:'Project cost', deposit1:'Deposit 1', deposit2:'Deposit 2', paid:'Paid', remaining:'Remaining',
      paymentRecords:'Payment records', noPayments:'No payments recorded yet.', paymentDate:'Date', paymentMethod:'Method', paymentAmount:'Amount', paymentStatus:'Status',
      activity:'Activity Log', noUpdates:'No updates yet.', comm:'Communication & Feedback', noMessages:'No messages yet.',
      msgPlaceholder:'Write a message, feedback, change request or bug report...', send:'Send', sending:'Sending...',
      kindMessage:'Message', kindFeedback:'Feedback', kindChange_request:'Change request', kindBug_report:'Bug report', kindDesign_approval:'Design approval', kindReply:'Developer reply',
      delivery:'Project Delivery', deliveryReady:'Project ready for delivery', deliveryPending:'The final project link and files will appear upon delivery.',
      deliveryUrl:'Final project link', deliveryFiles:'Delivery files', deliverySource:'Source code (if agreed)',
      deliveryDocs:'Technical docs & user guide', deliveryDate:'Delivery date', confirmDelivery:'Confirm receipt',
      confirmed:'Receipt confirmed', confirmAsk:'Have you received and approved the project and its files? This cannot be undone.',
      item:'Description', qty:'Qty', price:'Price', total:'Total', issued:'Issued', due:'Due',
      fileCategories:{requirements:'Requirements document',designs:'Initial designs',mockups:'UI/UX mockups',pdf:'PDF files',screens:'Interface images',doc:'Project documents',final:'Final version'},
      statuses:{inquiry:'Inquiry', quoted:'Quote sent', deposit_paid:'Deposit paid', in_progress:'In development', delivered:'Delivered', completed:'Completed', on_hold:'On hold', cancelled:'Cancelled'},
      invStatuses:{draft:'Draft', sent:'Sent', partially_paid:'Partially paid', paid:'Paid', overdue:'Overdue', cancelled:'Cancelled'},
      taskGroups:[['done','Completed','✅'],['in_progress','In Progress','🔄'],['pending','Pending','⏳']]
    },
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
  const fmtDate = (d) => { if (!d) return '—'; try { return new Date(String(d).slice(0,10)).toLocaleDateString(LANG === 'ar' ? 'ar-DZ' : LANG === 'fr' ? 'fr-FR' : 'en-US'); } catch { return d; } };
  const fmtDateTime = (d) => { if (!d) return '—'; try { return new Date(d).toLocaleString(LANG === 'ar' ? 'ar-DZ' : LANG === 'fr' ? 'fr-FR' : 'en-US'); } catch { return d; } };

  function applyLang() {
    const s = STR[LANG];
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    document.title = `${t('subtitle')} — Red1 Studio`;
    document.querySelectorAll('[data-track-subtitle]').forEach(el => el.textContent = t('subtitle'));
    document.querySelectorAll('[data-track-loading]').forEach(el => el.textContent = t('loading'));
    document.querySelectorAll('[data-track-error-title]').forEach(el => el.textContent = t('errorTitle'));
    document.querySelectorAll('[data-track-error-text]').forEach(el => el.textContent = t('errorText'));
    document.querySelectorAll('[data-track-contact]').forEach(el => el.textContent = t('contact'));
    const map = {
      'track-progress-label':'progress', 'track-timeline':'timeline', 'track-tasks':'tasks',
      'track-preview-title':'previewTitle', 'track-files':'files', 'track-invoices':'invoices',
      'track-payment-records':'paymentRecords', 'track-activity':'activity', 'track-comm':'comm',
      'track-delivery':'delivery', 'track-no-files':'noFiles', 'track-no-invoice':'noInvoice',
      'track-no-payments':'noPayments', 'track-no-updates':'noUpdates', 'track-no-messages':'noMessages',
      'track-invoice-note':'note', 'track-send':'send', 'track-confirm-delivery':'confirmDelivery',
    };
    Object.entries(map).forEach(([id, key]) => { const el = document.getElementById(id); if (el) el.textContent = t(key); });
    ['message','feedback','change_request','bug_report','design_approval'].forEach(k => {
      const el = document.querySelector(`[data-track-kind-${k}]`); if (el) el.textContent = t('kind' + k.charAt(0).toUpperCase() + k.slice(1));
    });
    const body = document.getElementById('trackMsgBody'); if (body) body.placeholder = t('msgPlaceholder');
    const pb = document.getElementById('trackPrintBtn'); if (pb) pb.textContent = t('print');
    document.querySelectorAll('[data-track-lang]').forEach(b => b.classList.toggle('active', b.dataset.trackLang === LANG));
    if (cachedProject) render(cachedProject);
  }

  const kindLabel = (k) => t('kind' + String(k || 'message').charAt(0).toUpperCase() + String(k || 'message').slice(1));
  const fileCatLabel = (c) => (s.fileCategories || {})[c] || c || t('files');
  let cachedProject = null;

  function renderInvoices(invoices, cur) {
    const wrap = document.getElementById('trackInvoices');
    if (!invoices || !invoices.length) { wrap.innerHTML = `<p class="muted">${esc(t('noInvoice'))}</p>`; return; }
    wrap.innerHTML = invoices.map(inv => {
      const c = inv.currency || cur || 'DZD';
      const total = Number(inv.total_amount ?? inv.amount ?? 0);
      const paid = Number(inv.paid_amount ?? 0);
      const remaining = Number(inv.remaining ?? Math.max(total - paid, 0));
      const status = (STR[LANG].invStatuses || {})[inv.status] || inv.status || '';
      const items = Array.isArray(inv.items) ? inv.items : [];
      const itemsHtml = items.length ? `<table><thead><tr><th>${esc(t('item'))}</th><th>${esc(t('qty'))}</th><th>${esc(t('price'))}</th><th>${esc(t('total'))}</th></tr></thead><tbody>${items.map(it => `<tr><td>${esc(it.description || it.title || '')}</td><td>${esc(it.qty ?? 1)}</td><td>${esc(fmtMoney(it.price ?? it.unit_price ?? 0, c))}</td><td>${esc(fmtMoney((Number(it.qty ?? 1) * Number(it.price ?? it.unit_price ?? 0)), c))}</td></tr>`).join('')}</tbody></table>` : '';
      return `<div class="track-invoice">
        <div class="track-invoice-top"><strong>${esc(inv.number || '')}</strong><span class="pill ${inv.status === 'paid' ? 'ok' : inv.status === 'overdue' ? 'warn' : ''}">${esc(status)}</span><button type="button" class="btn btn-outline btn-sm no-print" data-inv-pdf="${esc(inv.id || inv.number || '')}">${esc(t('downloadPdf'))}</button></div>
        <div class="muted" style="font-size:12px;margin-bottom:8px;">${esc(t('issued'))}: ${esc(fmtDate(inv.issued_at))}${inv.due_at ? ' · ' + esc(t('due')) + ': ' + esc(fmtDate(inv.due_at)) : ''}</div>
        ${itemsHtml}
        <div style="display:flex;justify-content:flex-end;flex-wrap:wrap;">
          <div class="track-invoice-totals">
            <div class="row total"><span>${esc(t('total'))}</span><span>${esc(fmtMoney(total, c))}</span></div>
            <div class="row"><span>${esc(t('paid'))}</span><span>${esc(fmtMoney(paid, c))}</span></div>
            <div class="row remaining"><span>${esc(t('remaining'))}</span><span>${esc(fmtMoney(remaining, c))}</span></div>
          </div>
        </div>
      </div>`;
    }).join('');
    wrap.querySelectorAll('[data-inv-pdf]').forEach(b => b.addEventListener('click', () => window.print()));
  }

  function render(p) {
    cachedProject = p;
    applyLangOnly();
    const s = STR[LANG];
    const pct = Math.max(0, Math.min(100, Number(p.progress_percent || 0)));
    const cur = (p.financials && p.financials.currency) || p.currency || 'DZD';
    const logoEl = document.getElementById('trackLogo');
    const logoSrc = p.logo || '';
    if (logoEl) {
      logoEl.src = logoSrc || '/assets/images/logo.png';
      logoEl.style.display = logoSrc ? '' : 'none';
      logoEl.classList.toggle('loaded', !!logoSrc);
    }
    document.getElementById('trackTitle').textContent = pick(p.title) || p.slug || '—';
    const statusLabel = (s.statuses || {})[p.status] || p.status || '';
    const st = document.getElementById('trackStatus');
    st.textContent = `${t('status')}: ${statusLabel}`;
    st.className = 'pill ' + (['completed','delivered'].includes(p.status) ? 'ok' : ['on_hold','cancelled'].includes(p.status) ? 'no' : 'warn');
    const upd = document.getElementById('trackLastUpdate');
    upd.textContent = p.last_update_at ? `${t('lastUpdate')}: ${fmtDate(p.last_update_at)}` : '';
    upd.style.display = p.last_update_at ? '' : 'none';
    document.getElementById('trackProgressNum').textContent = pct + '%';
    document.getElementById('trackProgressBar').style.width = pct + '%';
    document.getElementById('trackMeta').innerHTML = [
      p.start_date ? `<span>${esc(t('start'))}: <b>${esc(fmtDate(p.start_date))}</b></span>` : '',
      p.deadline ? `<span>${esc(t('deadline'))}: <b>${esc(fmtDate(p.deadline))}</b></span>` : ''
    ].filter(Boolean).join('');
    document.getElementById('trackDesc').textContent = pick(p.short_description) || '';

    // 2. Visual 7-stage timeline
    const timeline = Array.isArray(p.timeline) ? p.timeline : [];
    document.getElementById('trackTimeline').innerHTML = timeline.map((stage, i) => {
      const status = stage.status || 'pending';
      const icon = status === 'done' ? '✅' : status === 'in_progress' ? '🔄' : '⏳';
      return `<li class="tl-item ${status}">
        <span class="tl-dot">${icon}</span>
        <div class="tl-body"><strong>${esc(stage.title || '')}</strong>${stage.date ? `<span class="tl-date">${esc(fmtDate(stage.date))}</span>` : ''}</div>
        <span class="tl-index">${i + 1}</span>
      </li>`;
    }).join('') || `<li class="tl-item pending"><span class="tl-dot">⏳</span><div class="tl-body"><strong>${esc(t('timeline'))}</strong></div></li>`;

    // 3. Tasks & Progress (Completed / In Progress / Pending)
    const rawMs = Array.isArray(p.milestones) ? p.milestones : [];
    const milestones = rawMs.map(m => {
      if (typeof m === 'string') return { title: m, status: 'pending', due: '' };
      const st = m.status || (m.done ? 'done' : 'pending');
      return { title: pick(m.title) || m.title || '', status: ['done','in_progress','pending'].includes(st) ? st : 'pending', due: m.due || m.date || '' };
    }).filter(m => m.title);
    document.getElementById('trackTasks').innerHTML = s.taskGroups.map(([key, label, icon]) => {
      const list = milestones.filter(m => m.status === key);
      return `<div class="task-group"><h3><span>${icon}</span> ${esc(label)} <span class="task-count">${list.length}</span></h3>
        ${list.length ? `<ul class="track-milestones">${list.map(m => `<li class="${key === 'done' ? 'done' : ''}"><span class="done-icon">${key === 'done' ? '✓' : key === 'in_progress' ? '••' : ''}</span><span>${esc(m.title)}</span>${m.due ? `<span class="ms-date">${esc(fmtDate(m.due))}</span>` : ''}</li>`).join('')}</ul>` : `<p class="muted">—</p>`}
      </div>`;
    }).join('');

    // 4. Live Preview (progress-gated)
    const previewUrl = p.preview_url || '';
    const version = p.preview_version || '';
    const verEl = document.getElementById('trackVersion');
    verEl.textContent = version ? `${t('version')} ${version}` : '';
    verEl.style.display = version ? '' : 'none';
    const actions = [];
    if (previewUrl) actions.push(`<a class="btn btn-primary" href="${esc(previewUrl)}" target="_blank" rel="noopener">${esc(t('preview'))}</a>`);
    document.getElementById('trackActions').innerHTML = actions.join('');
    const pvNote = document.getElementById('trackPreviewNote');
    pvNote.textContent = previewUrl ? '' : t('previewLocked');
    const pvImgs = Array.isArray(p.preview_images) ? p.preview_images.filter(x => x && x.url) : [];
    const gallery = Array.isArray(p.gallery) ? p.gallery.filter(Boolean) : [];
    const cover = p.image_url || (Array.isArray(p.cover_images) && p.cover_images[0]) || '';
    const unlockedImgs = pvImgs.length ? pvImgs : (gallery.length ? gallery : (cover ? [cover] : []));
    document.getElementById('trackPreviewImages').innerHTML = unlockedImgs.length
      ? unlockedImgs.map(x => `<img src="${esc(typeof x === 'string' ? x : x.url)}" alt="" loading="lazy">`).join('')
      : '';

    // 5. Files & Documents
    const files = Array.isArray(p.files) ? p.files : [];
    document.getElementById('trackFiles').innerHTML = files.length
      ? `<div class="track-file-list">${files.map(f => `<div class="track-file-item"><span class="pill">${esc(fileCatLabel(f.category))}</span><strong>${esc(f.label || '')}</strong>${f.file_url ? `<a class="btn btn-outline btn-sm" href="${esc(f.file_url)}" target="_blank" rel="noopener">↗</a>` : ''}</div>`).join('')}</div>`
      : `<p class="muted">${esc(t('noFiles'))}</p>`;

    // 6. Payments & Invoices
    const fin = p.financials || {};
    const cost = Number(fin.project_cost || 0);
    const paid = Number(fin.paid_total || 0);
    const remaining = Math.max(cost - paid, 0);
    const payments = Array.isArray(fin.payments) ? fin.payments : [];
    const deposit1 = payments[0] ? Number(payments[0].amount || 0) : 0;
    const deposit2 = payments[1] ? Number(payments[1].amount || 0) : 0;
    document.getElementById('trackFinancials').innerHTML = `
      <div class="fin-tile"><span>${esc(t('projectCost'))}</span><strong>${esc(fmtMoney(cost, cur))}</strong></div>
      <div class="fin-tile"><span>${esc(t('deposit1'))}</span><strong>${esc(fmtMoney(deposit1, cur))}</strong></div>
      <div class="fin-tile"><span>${esc(t('deposit2'))}</span><strong>${esc(fmtMoney(deposit2, cur))}</strong></div>
      <div class="fin-tile"><span>${esc(t('paid'))}</span><strong>${esc(fmtMoney(paid, cur))}</strong></div>
      <div class="fin-tile accent"><span>${esc(t('remaining'))}</span><strong>${esc(fmtMoney(remaining, cur))}</strong></div>`;
    document.getElementById('trackPaymentRecords').innerHTML = payments.length
      ? `<div class="table-wrap"><table class="track-table"><thead><tr><th>${esc(t('paymentDate'))}</th><th>${esc(t('paymentMethod'))}</th><th>${esc(t('paymentAmount'))}</th><th>${esc(t('paymentStatus'))}</th></tr></thead><tbody>${payments.map(pm => `<tr><td>${esc(fmtDate(pm.paid_at))}</td><td>${esc(pm.method || '—')}</td><td>${esc(fmtMoney(pm.amount, pm.currency || cur))}</td><td>${esc((s.invStatuses || {})[pm.status] || pm.status || '✓')}</td></tr>`).join('')}</tbody></table></div>`
      : `<p class="muted">${esc(t('noPayments'))}</p>`;
    renderInvoices(fin.invoices || p.invoices || [], cur);

    // 7. Activity Log
    const updates = Array.isArray(p.updates) ? p.updates : [];
    document.getElementById('trackUpdates').innerHTML = updates.length
      ? `<div class="activity-list">${updates.map(u => `<article class="activity-item"><div class="activity-date">${esc(fmtDate(u.update_date || u.created_at))}</div><div class="activity-body"><strong>${esc(u.title || '')}</strong>${u.body ? `<p>${esc(u.body)}</p>` : ''}${u.image_url ? `<img src="${esc(u.image_url)}" alt="" loading="lazy">` : ''}</div></article>`).join('')}</div>`
      : `<p class="muted">${esc(t('noUpdates'))}</p>`;

    // 8. Communication
    const messages = Array.isArray(p.messages) ? p.messages : [];
    document.getElementById('trackMessages').innerHTML = messages.length
      ? `<div class="comm-list">${messages.map(m => `<div class="comm-item ${m.author_role === 'client' ? 'client' : 'admin'}"><div class="comm-meta"><span class="pill ${m.author_role === 'client' ? '' : 'ok'}">${esc(kindLabel(m.kind))}</span><span class="muted">${esc(fmtDateTime(m.created_at))}</span></div><p>${esc(m.body || '')}</p></div>`).join('')}</div>`
      : `<p class="muted">${esc(t('noMessages'))}</p>`;

    // 9. Project Delivery
    const del = p.delivery || {};
    const delBox = document.getElementById('trackDelivery');
    const delFiles = Array.isArray(del.files) ? del.files : [];
    delBox.innerHTML = `
      <p class="muted">${esc(del.ready ? t('deliveryReady') : t('deliveryPending'))}</p>
      ${del.ready ? `<div class="track-meta" style="margin-bottom:14px;">
        ${del.delivery_url ? `<span>${esc(t('deliveryUrl'))}: <a href="${esc(del.delivery_url)}" target="_blank" rel="noopener">${esc(del.delivery_url)}</a></span>` : ''}
        ${del.delivery_date ? `<span>${esc(t('deliveryDate'))}: <b>${esc(fmtDate(del.delivery_date))}</b></span>` : ''}
      </div>
      ${del.delivery_notes ? `<div class="track-note">${esc(del.delivery_notes)}</div>` : ''}
      ${delFiles.length ? `<h3 style="font-size:14px;margin:14px 0 8px;">${esc(t('deliveryFiles'))}</h3><div class="track-file-list">${delFiles.map(f => `<div class="track-file-item"><strong>${esc(f.label || '')}</strong>${f.file_url ? `<a class="btn btn-outline btn-sm" href="${esc(f.file_url)}" target="_blank" rel="noopener">↗</a>` : ''}</div>`).join('')}</div>` : ''}` : ''}
      ${del.confirmed_at ? `<p class="pill ok" style="margin-top:12px;">✓ ${esc(t('confirmed'))} — ${esc(fmtDateTime(del.confirmed_at))}</p>` : ''}`;
    const confirmBtn = document.getElementById('trackConfirmDelivery');
    if (confirmBtn) {
      confirmBtn.classList.toggle('hidden', !(del.ready && !del.confirmed_at));
      confirmBtn.onclick = async () => {
        if (!window.confirm(t('confirmAsk'))) return;
        confirmBtn.disabled = true;
        try {
          if (DB.isConfigured()) {
            const ok = await DB.confirmDelivery(token);
            if (!ok) throw new Error('confirm failed');
          } else {
            const p = cachedProject;
            if (!p || !p.id) throw new Error('no project');
            await DB.upsert('projects', { id: p.id, delivery_confirmed_at: new Date().toISOString() });
          }
          await bootRender();
        } catch (err) { console.error(err); window.alert(String(err.message || err)); }
        finally { confirmBtn.disabled = false; }
      };
    }

    document.getElementById('trackLoading').classList.add('hidden');
    document.getElementById('trackError').classList.add('hidden');
    document.getElementById('trackContent').classList.remove('hidden');
  }
  function applyLangOnly() {
    const s = STR[LANG];
    const map = {
      'track-progress-label':'progress', 'track-timeline':'timeline', 'track-tasks':'tasks',
      'track-preview-title':'previewTitle', 'track-files':'files', 'track-invoices':'invoices',
      'track-payment-records':'paymentRecords', 'track-activity':'activity', 'track-comm':'comm',
      'track-delivery':'delivery', 'track-no-files':'noFiles', 'track-no-invoice':'noInvoice',
      'track-no-payments':'noPayments', 'track-no-updates':'noUpdates', 'track-no-messages':'noMessages',
      'track-invoice-note':'note', 'track-send':'send', 'track-confirm-delivery':'confirmDelivery',
    };
    Object.entries(map).forEach(([id, key]) => { const el = document.getElementById(id); if (el) el.textContent = t(key); });
    ['message','feedback','change_request','bug_report','design_approval'].forEach(k => {
      const el = document.querySelector(`[data-track-kind-${k}]`); if (el) el.textContent = t('kind' + k.charAt(0).toUpperCase() + k.slice(1));
    });
    const body = document.getElementById('trackMsgBody'); if (body) body.placeholder = t('msgPlaceholder');
    const pb = document.getElementById('trackPrintBtn'); if (pb) pb.textContent = t('print');
  }

  async function loadLocalPortal(tok) {
    // Trial fallback: same progressive-unlock shape as the Supabase RPC.
    const [tokens, updates, files, msgs, invoices, payments] = await Promise.all([
      DB.getAll('portal_tokens', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
      DB.getAll('project_updates', { publishedOnly: false, orderBy: 'update_date', asc: false }).catch(() => []),
      DB.getAll('project_files', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
      DB.getAll('project_messages', { publishedOnly: false, orderBy: 'created_at', asc: true }).catch(() => []),
      DB.getAll('invoices', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
      DB.getAll('payments', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
    ]);
    const hash = await DB.hashToken(tok);
    const row = tokens.find(x => x.token_hash === hash && !x.revoked_at && (!x.expires_at || new Date(x.expires_at) > new Date()));
    if (!row) return null;
    const raw = await DB.getById('projects', row.project_id);
    if (!raw) return null;
    const p = DB.normalizeProject ? DB.normalizeProject(raw) : raw;
    const prog = Math.max(0, Math.min(100, Number(p.progress_percent || 0)));
    const mediaUnlocked = prog >= Number(p.client_media_unlock_at ?? 40);
    const previewUnlocked = prog >= Number(p.client_preview_unlock_at ?? 60);
    const ready = p.is_completed === true || ['delivered','completed'].includes(p.status);
    const mineInvoices = invoices.filter(i => String(i.project_id) === String(p.id)).map(i => {
      const paid = payments.filter(x => String(x.invoice_id) === String(i.id)).reduce((s, x) => s + Number(x.amount || 0), 0);
      const total = Number(i.total_amount ?? i.amount ?? 0);
      return { id:i.id, number:i.number, client_name:i.client_name, items:i.items, amount:i.amount, total_amount:total,
        currency:i.currency, status:i.status, issued_at:i.issued_at, due_at:i.due_at, paid_amount:paid, remaining:Math.max(total-paid,0) };
    });
    const allPay = payments.filter(pm => String(pm.project_id) === String(p.id) || mineInvoices.some(i => String(i.id) === String(pm.invoice_id)));
    return {
      id:p.id, slug:p.slug, title:p.title, category:p.category, type:p.type, logo:p.logo || '',
      status:p.status, progress_percent:prog, start_date:p.start_date, deadline:p.deadline,
      last_update_at:p.updated_at, tech_stack:p.tech_stack, timeline:p.timeline, milestones:p.milestones,
      currency:p.currency || 'DZD',
      image_url: mediaUnlocked ? (p.image_url || '') : '',
      cover_images: mediaUnlocked ? (p.cover_images || []) : [],
      gallery: mediaUnlocked ? (p.gallery || []) : [],
      preview_images: previewUnlocked ? files.filter(f => String(f.project_id) === String(p.id) && f.category === 'screens' && Number(f.unlock_at_progress || 0) <= prog).map(f => ({ label:f.label, url:f.file_url })) : [],
      preview_url: previewUnlocked ? (p.preview_url || '') : '',
      preview_version: previewUnlocked ? (p.preview_version || '') : '',
      updates: updates.filter(u => String(u.project_id) === String(p.id) && Number(u.unlock_at_progress || 0) <= prog),
      files: files.filter(f => String(f.project_id) === String(p.id) && Number(f.unlock_at_progress || 0) <= prog && (!f.delivery_only || ready)),
      messages: msgs.filter(m => String(m.project_id) === String(p.id)),
      financials: {
        currency:p.currency || 'DZD',
        project_cost: mineInvoices.reduce((s,i)=>s+Number(i.total_amount||0),0),
        paid_total: allPay.reduce((s,x)=>s+Number(x.amount||0),0),
        payments: allPay,
        invoices: mineInvoices
      },
      delivery: {
        ready,
        delivery_url: ready ? (p.delivery_url || p.live_url || '') : '',
        delivery_notes: ready ? (p.delivery_notes || '') : '',
        delivery_date: ready ? (p.deadline || null) : null,
        confirmed_at: p.delivery_confirmed_at || null,
        files: ready ? files.filter(f => String(f.project_id) === String(p.id) && f.category === 'final').map(f => ({ label:f.label, file_url:f.file_url })) : []
      },
      live_url: ready ? (p.live_url || '') : '',
      download_url: ready ? (p.download_url || '') : ''
    };
  }

  async function boot() {
    document.getElementById('trackYear').textContent = new Date().getFullYear();
    applyLang();
    document.querySelectorAll('[data-track-lang]').forEach(b => b.addEventListener('click', () => {
      LANG = b.dataset.trackLang;
      localStorage.setItem('r1_track_lang', LANG);
      const u = new URL(location.href); u.searchParams.set('lang', LANG); history.replaceState({}, '', u);
      applyLang();
    }));
    document.getElementById('trackPrintBtn')?.addEventListener('click', () => window.print());
    document.getElementById('trackMessageForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const bodyEl = document.getElementById('trackMsgBody');
      const kindEl = document.getElementById('trackMsgKind');
      const statusEl = document.getElementById('trackMsgStatus');
      const btn = document.getElementById('trackMsgSend');
      const body = (bodyEl.value || '').trim();
      if (!body) return;
      btn.disabled = true; statusEl.textContent = t('sending');
      try {
        const msg = DB.isConfigured()
          ? await DB.postClientMessage(token, kindEl.value, body)
          : { project_id: cachedProject && cachedProject.id, author_role:'client', kind:kindEl.value, body, created_at:new Date().toISOString() };
        if (!msg) throw new Error('Send failed');
        if (!DB.isConfigured()) await DB.upsert('project_messages', msg);
        bodyEl.value = '';
        statusEl.textContent = '';
        await bootRender();
      } catch (err) { console.error(err); statusEl.textContent = String(err.message || err); }
      finally { btn.disabled = false; }
    });

    try {
      const settings = await DB.getSettings();
      const logo = settings.logo_url || '/assets/images/logo.png';
      document.querySelectorAll('[data-brand-logo]').forEach(img => { img.src = logo; });
      const errWa = document.querySelector('[data-wa-link]');
      if (errWa && settings.whatsapp) {
        const wa = settings.whatsapp.startsWith('http') ? settings.whatsapp : ('https://wa.me/' + settings.whatsapp.replace(/[^0-9]/g, ''));
        if (wa.length > 10) errWa.href = wa;
      } else if (errWa && settings.email) errWa.href = `mailto:${settings.email}`;
    } catch (e) { console.warn(e); }

    bootRender();
  }

  async function bootRender() {
    applyLangOnly();
    if (!token) { showError(); return; }
    try {
      const data = DB.isConfigured() ? await DB.getClientProject(token) : await loadLocalPortal(token);
      if (!data) { showError(); return; }
      render(data);
    } catch (e) { console.warn(e); showError(); }
  }
  function showError() {
    applyLangOnly();
    document.getElementById('trackLoading').classList.add('hidden');
    document.getElementById('trackContent').classList.add('hidden');
    document.getElementById('trackError').classList.remove('hidden');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
