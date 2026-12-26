/* Client workspace (track.html) — secret link + optional PIN, no account.
   Data: DB.getClientWorkspace(token, pin) -> get_client_workspace RPC
   (null = invalid, {pin_required, locked_until} = PIN gate, otherwise the
   legacy 9-section project object merged with role + workspace arrays).
   Writes: DB.clientWorkspaceAction(token, pin, action, payload).
   Fallbacks keep old links working: if the workspace RPC is not deployed
   yet, the legacy get_client_project shape is used read-mostly; with no
   Supabase config, a local demo assembles the same shape from localStorage.
   The raw token is never stored; the PIN lives only in sessionStorage
   under a key derived from a hash of the token. */
(function () {
  'use strict';

  /* ================= pure helpers (unit-tested) ================= */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const arr = (v) => (Array.isArray(v) ? v : []);
  const pick = (obj, lang) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.ar || obj.en || obj.fr || '';
  };
  const titleOf = (x, lang) => pick(x && (x.title ?? x.name ?? x.subject ?? x.label ?? x.number), lang) || '';
  const bodyOf = (x, lang) => pick(x && (x.body ?? x.description ?? x.note ?? x.details ?? x.summary), lang) || '';
  const dueOf = (x) => (x && (x.due_date || x.due_at || x.deadline || x.valid_until || x.starts_at || x.scheduled_at)) || null;
  const isPast = (d, now) => !!d && new Date(d).getTime() < (now || Date.now());
  const isDueSoon = (d, now) => { if (!d) return false; const t = new Date(d).getTime(); const n = now || Date.now(); return t >= n && t - n <= 3 * 864e5; };

  /* Role matrix. owner: everything. finance: money + communication.
     viewer: read-only (only read-markers + download audit). Unknown roles
     are treated as viewer (fail closed). */
  const FINANCE_ACTIONS = ['payment_proof_create', 'message_create', 'support_create', 'support_message', 'support_close', 'file_register', 'meeting_respond', 'feedback_create', 'feedback_reply'];
  const VIEWER_ACTIONS = ['notification_read', 'notifications_read_all', 'messages_read', 'download_audit'];
  function can(role, action) {
    if (role === 'owner') return true;
    if (VIEWER_ACTIONS.includes(action)) return true;
    if (role === 'finance') return FINANCE_ACTIONS.includes(action);
    return false;
  }

  /* Aggregate everything that needs the client's attention, most urgent
     first: overdue, then nearest due date, then priority weight. */
  function buildActionItems(ws, now) {
    now = now || Date.now();
    const out = [];
    const push = (kind, section, item, due, prio) => out.push({
      kind, section, id: item && item.id, title: titleOf(item, 'ar') || titleOf(item, 'en') || '',
      due: due || null, overdue: isPast(due, now), soon: isDueSoon(due, now), prio: prio || 5,
      amount: item && (item.amount ?? item.total_amount ?? item.quote_amount ?? null),
      currency: (item && item.currency) || null,
    });
    arr(ws.approvals).filter((a) => ['pending', 'awaiting', 'sent'].includes(a.status)).forEach((a) => push('approval', 'approvals', a, dueOf(a), 1));
    arr(ws.tasks).filter((x) => ['pending', 'redo', 'changes_requested', 'todo'].includes(x.status)).forEach((x) => push(x.status === 'redo' || x.status === 'changes_requested' ? 'task_redo' : 'task', 'tasks', x, dueOf(x), 2));
    const fin = ws.financials || {};
    arr(fin.invoices).filter((i) => ['sent', 'overdue', 'partially_paid'].includes(i.status) && Number(i.remaining ?? 1) > 0)
      .forEach((i) => push('invoice', 'finance', { ...i, title: i.number || i.title }, i.due_at || i.due_date, i.status === 'overdue' ? 0 : 2));
    arr(ws.installments).filter((i) => ['pending', 'overdue', 'due'].includes(i.status)).forEach((i) => push('installment', 'finance', i, dueOf(i), i.status === 'overdue' ? 0 : 2));
    arr(ws.change_requests).filter((c) => c.status === 'quoted').forEach((c) => push('change_quote', 'changes', c, dueOf(c), 3));
    arr(ws.quotes).filter((q) => ['sent', 'pending'].includes(q.status)).forEach((q) => push('quote', 'quotes', q, q.valid_until || dueOf(q), 3));
    arr(ws.meetings).filter((m) => ['proposed', 'pending'].includes(m.status)).forEach((m) => push('meeting', 'meetings', m, m.starts_at || m.scheduled_at, 3));
    const del = ws.delivery || {};
    const unchecked = arr(ws.delivery_items).filter((d) => !(d.checked || d.is_checked || d.done));
    if (del.ready && !del.confirmed_at) push('delivery_confirm', 'delivery', { id: 'delivery', title: '' }, null, 1);
    else if (del.ready && unchecked.length) push('delivery_check', 'delivery', { id: 'delivery-items', title: '' }, null, 4);
    arr(ws.support_tickets).filter((s) => s.status === 'waiting_client').forEach((s) => push('support', 'support', s, dueOf(s), 2));
    const unread = arr(ws.notifications).filter((n) => !(n.is_read || n.read_at));
    if (unread.length) push('notifications', 'overview', { id: 'notifications', title: '', count: unread.length }, null, 4);
    if (del.confirmed_at && !ws.review) push('review', 'review', { id: 'review', title: '' }, null, 5);
    return out.sort((a, b) =>
      (b.overdue - a.overdue) ||
      ((a.due ? new Date(a.due).getTime() : Infinity) - (b.due ? new Date(b.due).getTime() : Infinity)) ||
      (a.prio - b.prio));
  }

  /* Flat search index over actions, files, messages, feedback, support. */
  function buildSearchIndex(ws) {
    const idx = [];
    const add = (type, section, item, extra) => idx.push({
      type, section, id: item && item.id,
      title: titleOf(item, 'ar') || titleOf(item, 'en') || (extra && extra.title) || '',
      text: [titleOf(item, 'ar'), titleOf(item, 'en'), titleOf(item, 'fr'), bodyOf(item, 'ar'), bodyOf(item, 'en'),
        item && item.file_name, item && item.label, item && item.screen, item && item.version, item && item.number,
        extra && extra.text].filter(Boolean).join(' ').toLowerCase(),
      snippet: (bodyOf(item, 'ar') || bodyOf(item, 'en') || (extra && extra.text) || '').slice(0, 120),
    });
    arr(ws.approvals).forEach((x) => add('approval', 'approvals', x));
    arr(ws.tasks).forEach((x) => add('task', 'tasks', x));
    arr(ws.files).forEach((x) => add('file', 'files', x));
    arr(ws.messages).forEach((x) => add('message', 'messages', x, { title: (x.body || '').slice(0, 60) }));
    arr(ws.feedback).forEach((x) => { add('feedback', 'preview', x); arr(x.messages).forEach((m) => add('feedback', 'preview', m, { title: (m.body || '').slice(0, 60) })); });
    arr(ws.support_tickets).forEach((x) => { add('support', 'support', x); arr(x.messages).forEach((m) => add('support', 'support', m, { title: (m.body || '').slice(0, 60) })); });
    arr(ws.change_requests).forEach((x) => add('change', 'changes', x));
    arr(ws.quotes).forEach((x) => add('quote', 'quotes', x));
    arr(ws.meetings).forEach((x) => add('meeting', 'meetings', x));
    arr(ws.delivery_items).forEach((x) => add('delivery', 'delivery', x));
    arr(ws.updates).forEach((x) => add('update', 'activity', x));
    arr((ws.financials || {}).invoices).forEach((x) => add('invoice', 'finance', x, { title: x.number || '' }));
    return idx;
  }
  function searchIndex(idx, q) {
    const needle = String(q || '').trim().toLowerCase();
    if (needle.length < 2) return [];
    return idx.filter((i) => i.text.includes(needle)).slice(0, 12);
  }

  const icsEscape = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  function buildICS(meeting, projectTitle) {
    const start = meeting.starts_at || meeting.scheduled_at || meeting.date;
    if (!start) return '';
    const end = meeting.ends_at || new Date(new Date(start).getTime() + (Number(meeting.duration_minutes) || 60) * 60000).toISOString();
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Red1 Studio//Client Workspace//AR', 'BEGIN:VEVENT',
      'UID:' + icsEscape(meeting.id || start) + '@red1studio',
      'DTSTAMP:' + icsDate(new Date().toISOString()),
      'DTSTART:' + icsDate(start), 'DTEND:' + icsDate(end),
      'SUMMARY:' + icsEscape(titleOf(meeting, 'ar') || projectTitle || 'Meeting'),
      'DESCRIPTION:' + icsEscape([bodyOf(meeting, 'ar'), meeting.meet_url || meeting.location || ''].filter(Boolean).join('\n')),
      'LOCATION:' + icsEscape(meeting.meet_url || meeting.location || ''),
      'END:VEVENT', 'END:VCALENDAR'];
    return lines.join('\r\n');
  }

  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const FILE_EXT_OK = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'csv', 'zip', 'mp4', 'mov', 'mp3', 'wav', 'fig', 'sketch', 'ai', 'psd'];
  function validateFile(file) {
    if (!file) return 'no_file';
    if (file.size > MAX_FILE_BYTES) return 'too_big';
    const ext = String(file.name || '').split('.').pop().toLowerCase();
    if (!FILE_EXT_OK.includes(ext)) return 'bad_type';
    return null;
  }

  const pure = { esc, arr, pick, titleOf, bodyOf, dueOf, can, buildActionItems, buildSearchIndex, searchIndex, buildICS, validateFile, MAX_FILE_BYTES };
  if (typeof module !== 'undefined' && module.exports) { module.exports = pure; return; }
  if (typeof window !== 'undefined') window.__trackPure = pure;
  if (typeof document === 'undefined') return;

  /* ================= i18n ================= */
  const STR = {
    ar: {
      skip:'تخطَّ إلى المحتوى', subtitle:'مساحة العميل', loading:'جاري تحميل مساحة مشروعك…',
      errorTitle:'رابط غير صالح', errorText:'عذراً، هذا الرابط غير صالح أو منتهٍ أو تم إلغاؤه. تواصل معنا للحصول على رابط جديد.', contact:'تواصل معنا',
      search:'بحث', searchPh:'ابحث في الإجراءات والملفات والرسائل…', searchNone:'لا نتائج مطابقة.', refresh:'تحديث', notifications:'الإشعارات',
      pinTitle:'أدخل رمز PIN', pinText:'هذه المساحة محمية برمز PIN أرسلناه إليك. يُحفظ الرمز في جلسة المتصفح الحالية فقط.', pinSubmit:'فتح المساحة',
      pinWrong:'رمز PIN غير صحيح، حاول مجدداً.', pinLocked:'تم قفل المحاولات مؤقتاً. حاول بعد', pinMinutes:'دقيقة',
      cancel:'إلغاء', confirm:'تأكيد', save:'حفظ', sending:'جاري الإرسال…', saving:'جاري الحفظ…', saved:'تم الحفظ بنجاح', sent:'تم الإرسال بنجاح',
      actionFailed:'تعذّر تنفيذ الإجراء. حاول مجدداً أو تواصل معنا.', newUpdates:'توجد تحديثات جديدة — اضغط لعرضها', updated:'تم تحديث المساحة',
      roleOwner:'مالك المشروع', roleViewer:'مشاهدة فقط', roleFinance:'مسؤول مالي',
      roleViewerText:'أنت تدخل بصلاحية «مشاهدة فقط»: يمكنك الاطلاع على كل شيء وتنزيل الملفات، لكن الإجراءات (الاعتماد، الإرسال، الدفع) متاحة لمالك المشروع فقط.',
      roleFinanceText:'أنت تدخل بصلاحية «مسؤول مالي»: يمكنك متابعة الفواتير والأقساط ورفع إثباتات الدفع والتواصل، بينما الاعتمادات والتسليم لمالك المشروع.',
      readOnly:'هذه الصلاحية لا تتيح هذا الإجراء.',
      navOverview:'نظرة عامة', navActions:'إجراءاتي', navTasks:'المهام', navApprovals:'الاعتمادات', navPreview:'المعاينة والملاحظات',
      navChanges:'طلبات التعديل', navFiles:'الملفات', navFinance:'المالية', navQuotes:'العروض والعقود', navMeetings:'الاجتماعات',
      navMessages:'الرسائل', navSupport:'الدعم', navDelivery:'التسليم والضمان', navActivity:'النشاط', navReview:'التقييم', navMore:'المزيد',
      overview:'نظرة عامة', progress:'نسبة الإنجاز', status:'الحالة', start:'تاريخ البداية', deadline:'التسليم المتوقع', lastUpdate:'آخر تحديث',
      timeline:'الجدول الزمني للمشروع', actionCenter:'مركز الإجراءات', actionCenterSub:'كل ما يحتاج انتباهك أو قرارك، مرتّباً حسب الأولوية.',
      noActions:'لا إجراءات معلّقة — كل شيء على ما يرام.', goTo:'الانتقال', overdue:'متأخر', dueSoon:'يستحق قريباً', dueOn:'الاستحقاق',
      unreadNotifs:'إشعارات غير مقروءة', markAllRead:'تعليم الكل كمقروء', noNotifs:'لا إشعارات بعد.',
      actApproval:'اعتماد بانتظار قرارك', actTask:'مهمة مطلوبة منك', actTaskRedo:'مهمة تحتاج إعادة عمل', actInvoice:'فاتورة مستحقة',
      actInstallment:'قسط مستحق', actChangeQuote:'عرض سعر تعديل بانتظار قرارك', actQuote:'عرض/عقد بانتظار توقيعك', actMeeting:'اجتماع مقترح بانتظار تأكيدك',
      actDeliveryConfirm:'المشروع جاهز — أكّد الاستلام', actDeliveryCheck:'أكمل قائمة فحص التسليم', actSupport:'الدعم بانتظار ردّك', actReview:'قيّم تجربتك معنا',
      tasks:'المهام والتقدم', milestones:'مراحل المشروع', clientTasks:'مطلوب منك', noClientTasks:'لا مهام مطلوبة منك حالياً.',
      taskSubmit:'تسليم المهمة', taskText:'نص / تفاصيل', taskLink:'رابط (اختياري)', taskFile:'ملف (اختياري)', submitted:'تم التسليم',
      approvals:'الاعتمادات', noApprovals:'لا اعتمادات حالياً.', approve:'اعتماد', reject:'رفض', requestChanges:'طلب تعديلات',
      decisionNote:'ملاحظة (اختياري)', confirmApprove:'تأكيد الاعتماد؟ سيتم إشعار فريق Red1 Studio بقرارك.',
      confirmReject:'تأكيد الرفض؟ يمكنك شرح السبب في الملاحظة.', decided:'تم تسجيل قرارك',
      previewTitle:'المعاينة والملاحظات', preview:'فتح المعاينة المباشرة', previewLocked:'ستُفتح المعاينة المباشرة وصور الواجهات تدريجياً مع تقدّم المشروع.',
      version:'الإصدار', feedback:'ملاحظات على المعاينة', feedbackNew:'ملاحظة جديدة', feedbackBody:'اكتب ملاحظتك…', screen:'الشاشة / الصفحة',
      pinHint:'انقر على صورة المعاينة لتحديد موضع الملاحظة بدقة (اختياري).', pinSet:'تم تحديد الموضع', pinClear:'إزالة التحديد',
      noFeedback:'لا ملاحظات بعد. جرّب المعاينة وشاركنا رأيك.', reply:'رد', replyPh:'اكتب رداً…',
      changes:'طلبات التعديل', changeNew:'طلب تعديل جديد', changeTitle:'عنوان الطلب', changeDesc:'وصف التعديل المطلوب', priority:'الأولوية',
      prioLow:'منخفضة', prioNormal:'عادية', prioHigh:'عالية', noChanges:'لا طلبات تعديل بعد.', quoteAmount:'قيمة التعديل',
      acceptQuote:'قبول العرض', rejectQuote:'رفض العرض', confirmAcceptChange:'قبول عرض سعر هذا التعديل؟ سيبدأ التنفيذ وتُضاف القيمة لحساب المشروع.',
      files:'الملفات والمستندات', noFiles:'لا توجد ملفات متاحة حالياً.', fileSearchPh:'ابحث في الملفات…', allCategories:'كل التصنيفات',
      uploadFile:'رفع ملف', fileLink:'أو أرسل رابط ملف', fileLinkPh:'https://…', fileLabel:'اسم / وصف الملف', category:'التصنيف',
      download:'تنزيل', open:'فتح', uploadedByClient:'من العميل', fileTooBig:'الملف أكبر من 10MB.', fileBadType:'نوع ملف غير مسموح.',
      uploadPrivateNote:'الرفع المباشر الخاص غير مفعّل بعد على الخادم، لذلك لم يُرفع ملفك إلى أي مكان عام. أرسل رابطاً للملف (Drive/Dropbox…) وسنستلمه بأمان.',
      uploadDemoNote:'وضع تجريبي محلي: تُحفظ الملفات الصغيرة فقط داخل متصفحك.',
      finance:'المالية: الأقساط والفواتير', projectCost:'تكلفة المشروع', paid:'المدفوع', remaining:'المتبقي',
      installments:'الأقساط', noInstallments:'لا أقساط مجدولة.', paymentRecords:'سجل المدفوعات', noPayments:'لا توجد مدفوعات مسجلة بعد.',
      paymentDate:'التاريخ', paymentMethod:'الطريقة', paymentAmount:'المبلغ', paymentStatus:'الحالة',
      invoices:'الفواتير', noInvoice:'لا توجد فواتير بعد.', print:'طباعة / حفظ PDF', downloadPdf:'تحميل PDF', printReceipt:'طباعة إيصال',
      item:'البيان', qty:'الكمية', price:'السعر', total:'المجموع', issued:'تاريخ الإصدار', due:'الاستحقاق',
      payNow:'الدفع الآن', proofNew:'رفع إثبات دفع', proofAmount:'المبلغ المدفوع', proofMethod:'طريقة الدفع', proofRef:'رقم العملية / المرجع',
      proofFile:'صورة أو ملف الإثبات', proofLink:'أو رابط الإثبات', proofs:'إثباتات الدفع المرسلة', noProofs:'لا إثباتات مرسلة بعد.',
      financeNote:'المبالغ المدفوعة والمتبقية محدّثة من لوحة إدارة Red1 Studio. لأي استفسار تواصل معنا.',
      quotes:'العروض والعقود', noQuotes:'لا عروض أو عقود حالياً.', validUntil:'صالح حتى', terms:'الشروط', signerName:'الاسم الكامل للتوقيع',
      acceptSign:'قبول وتوقيع', confirmAcceptQuote:'قبول هذا العرض/العقد باسمك؟ سيُسجَّل القبول مع التاريخ.', signedBy:'وُقّع باسم',
      meetings:'الاجتماعات', noMeetings:'لا اجتماعات مجدولة.', confirmMeeting:'تأكيد الحضور', reschedule:'طلب تغيير الموعد',
      rescheduleNote:'الموعد البديل المقترح / ملاحظة', addToCalendar:'إضافة إلى التقويم (.ics)', joinMeeting:'رابط الاجتماع', location:'المكان',
      messages:'الرسائل', noMessages:'لا توجد رسائل بعد.', msgPlaceholder:'اكتب رسالتك…', send:'إرسال',
      attachLink:'رابط مرفق (اختياري)', attachName:'اسم المرفق', replyingTo:'رداً على', clearReply:'إلغاء الرد',
      readByTeam:'قرأها الفريق', delivered:'تم الإرسال', you:'أنت', team:'فريق Red1 Studio',
      kindMessage:'رسالة', kindFeedback:'ملاحظة', kindChange_request:'طلب تعديل', kindBug_report:'إبلاغ عن مشكلة', kindDesign_approval:'اعتماد التصميم', kindReply:'رد المطور',
      activity:'سجل النشاط', noUpdates:'لا توجد تحديثات بعد.',
      delivery:'التسليم والضمان', deliveryReady:'المشروع جاهز للتسليم', deliveryPending:'سيتم توفير رابط المشروع النهائي والملفات عند التسليم.',
      deliveryUrl:'رابط المشروع النهائي', deliveryFiles:'ملفات التسليم', deliveryDate:'تاريخ التسليم', confirmDelivery:'تأكيد الاستلام',
      confirmed:'تم تأكيد الاستلام', confirmAsk:'هل استلمت المشروع وملفاته ووافقت عليها؟ لا يمكن التراجع عن التأكيد.',
      checklist:'قائمة فحص التسليم', noChecklist:'لا عناصر فحص.', required:'إلزامي',
      warranty:'الضمان', warrantyFrom:'يبدأ', warrantyTo:'ينتهي', warrantyActive:'الضمان سارٍ', warrantyExpired:'انتهى الضمان', supportEnabled:'الدعم مشمول',
      support:'الدعم الفني', supportNew:'تذكرة دعم جديدة', supportSubject:'موضوع المشكلة', supportBody:'اشرح المشكلة…',
      noSupport:'لا تذاكر دعم. إذا واجهت مشكلة بعد التسليم، افتح تذكرة هنا.', closeTicket:'إغلاق التذكرة', confirmCloseTicket:'إغلاق هذه التذكرة؟',
      review:'تقييمك يهمّنا', reviewText:'بعد التسليم، يسعدنا تقييمك ونشر كلمتك (بموافقتك) في موقعنا.',
      reviewName:'اسمك كما سيظهر', reviewBody:'كلمتك عن التجربة…', allowPublish:'أوافق على نشر تقييمي في موقع Red1 Studio',
      reviewSubmit:'إرسال التقييم', reviewDone:'شكراً! تم استلام تقييمك.', reviewAfterDelivery:'يُفتح التقييم بعد تأكيد استلام المشروع.',
      legacyNote:'هذا الرابط يعمل بالنسخة الأساسية من البوابة؛ بعض أقسام مساحة العمل ستظهر بعد تفعيلها من الإدارة.',
      fileCategories:{requirements:'وثيقة المتطلبات',designs:'التصاميم الأولية',mockups:'مخططات UI/UX',pdf:'ملفات PDF',screens:'صور الواجهات',doc:'مستندات المشروع',final:'النسخة النهائية',client:'ملفات العميل',client_upload:'ملفات العميل',support:'دعم',contract:'عقود',invoice:'فواتير',payment_proof:'إثباتات الدفع',other:'أخرى'},
      statuses:{inquiry:'استفسار',quoted:'تم تقديم عرض',deposit_paid:'تم الدفع الأولي',in_progress:'قيد التطوير',delivered:'تم التسليم',completed:'مكتمل',on_hold:'متوقف مؤقتاً',cancelled:'ملغي',
        pending:'قيد الانتظار',approved:'معتمد',rejected:'مرفوض',changes_requested:'تعديلات مطلوبة',submitted:'تم التسليم',redo:'إعادة عمل',done:'مكتمل',todo:'قيد الانتظار',
        draft:'مسودة',sent:'مُرسلة',partially_paid:'مدفوعة جزئياً',paid:'مدفوعة',overdue:'متأخرة',due:'مستحق',accepted:'مقبول',expired:'منتهي الصلاحية',
        quoted_change:'بانتظار قرارك',in_review:'قيد المراجعة',open:'مفتوحة',waiting_client:'بانتظار ردّك',waiting_admin:'بانتظار الفريق',closed:'مغلقة',resolved:'تم الحل',
        proposed:'مقترح',confirmed:'مؤكد',reschedule_requested:'طُلب تغيير الموعد',scheduled:'مجدول',awaiting:'بانتظار القرار'},
      taskGroups:[['done','مكتملة','✓'],['in_progress','قيد التنفيذ','◐'],['pending','قيد الانتظار','○']],
    },
    fr: {
      skip:'Aller au contenu', subtitle:'Espace client', loading:'Chargement de votre espace…',
      errorTitle:'Lien invalide', errorText:'Ce lien est invalide, expiré ou révoqué. Contactez-nous pour un nouveau lien.', contact:'Nous contacter',
      search:'Recherche', searchPh:'Rechercher actions, fichiers, messages…', searchNone:'Aucun résultat.', refresh:'Actualiser', notifications:'Notifications',
      pinTitle:'Entrez le code PIN', pinText:'Cet espace est protégé par un code PIN. Il est conservé uniquement dans la session du navigateur.', pinSubmit:'Ouvrir l’espace',
      pinWrong:'Code PIN incorrect, réessayez.', pinLocked:'Tentatives verrouillées temporairement. Réessayez dans', pinMinutes:'min',
      cancel:'Annuler', confirm:'Confirmer', save:'Enregistrer', sending:'Envoi…', saving:'Enregistrement…', saved:'Enregistré', sent:'Envoyé',
      actionFailed:'Action impossible. Réessayez ou contactez-nous.', newUpdates:'Nouveautés disponibles — touchez pour afficher', updated:'Espace mis à jour',
      roleOwner:'Propriétaire du projet', roleViewer:'Lecture seule', roleFinance:'Responsable financier',
      roleViewerText:'Vous êtes en « lecture seule » : vous pouvez tout consulter et télécharger, mais les actions (validation, envoi, paiement) sont réservées au propriétaire.',
      roleFinanceText:'Vous êtes « responsable financier » : factures, échéances, preuves de paiement et communication ; les validations et la livraison restent au propriétaire.',
      readOnly:'Votre rôle ne permet pas cette action.',
      navOverview:'Aperçu', navActions:'Mes actions', navTasks:'Tâches', navApprovals:'Validations', navPreview:'Aperçu & retours',
      navChanges:'Modifications', navFiles:'Fichiers', navFinance:'Finances', navQuotes:'Devis & contrats', navMeetings:'Réunions',
      navMessages:'Messages', navSupport:'Support', navDelivery:'Livraison & garantie', navActivity:'Activité', navReview:'Avis', navMore:'Plus',
      overview:'Aperçu', progress:'Progression', status:'Statut', start:'Date de début', deadline:'Livraison prévue', lastUpdate:'Dernière mise à jour',
      timeline:'Calendrier du projet', actionCenter:'Centre d’actions', actionCenterSub:'Tout ce qui attend votre attention ou décision, par priorité.',
      noActions:'Aucune action en attente — tout est en ordre.', goTo:'Ouvrir', overdue:'En retard', dueSoon:'Échéance proche', dueOn:'Échéance',
      unreadNotifs:'notifications non lues', markAllRead:'Tout marquer comme lu', noNotifs:'Aucune notification.',
      actApproval:'Validation en attente de votre décision', actTask:'Tâche demandée', actTaskRedo:'Tâche à refaire', actInvoice:'Facture à régler',
      actInstallment:'Échéance à régler', actChangeQuote:'Devis de modification en attente', actQuote:'Devis/contrat à signer', actMeeting:'Réunion à confirmer',
      actDeliveryConfirm:'Projet prêt — confirmez la réception', actDeliveryCheck:'Complétez la checklist de livraison', actSupport:'Le support attend votre réponse', actReview:'Donnez votre avis',
      tasks:'Tâches et progression', milestones:'Étapes du projet', clientTasks:'Demandé de votre part', noClientTasks:'Aucune tâche demandée actuellement.',
      taskSubmit:'Livrer la tâche', taskText:'Texte / détails', taskLink:'Lien (optionnel)', taskFile:'Fichier (optionnel)', submitted:'Livré',
      approvals:'Validations', noApprovals:'Aucune validation actuellement.', approve:'Valider', reject:'Refuser', requestChanges:'Demander des modifications',
      decisionNote:'Note (optionnel)', confirmApprove:'Confirmer la validation ? L’équipe Red1 Studio sera notifiée.',
      confirmReject:'Confirmer le refus ? Expliquez la raison dans la note.', decided:'Décision enregistrée',
      previewTitle:'Aperçu et retours', preview:'Ouvrir l’aperçu en direct', previewLocked:'L’aperçu et les captures seront débloqués progressivement.',
      version:'Version', feedback:'Retours sur l’aperçu', feedbackNew:'Nouveau retour', feedbackBody:'Écrivez votre retour…', screen:'Écran / page',
      pinHint:'Cliquez sur une capture pour situer précisément le retour (optionnel).', pinSet:'Position définie', pinClear:'Retirer la position',
      noFeedback:'Aucun retour. Essayez l’aperçu et dites-nous.', reply:'Répondre', replyPh:'Écrire une réponse…',
      changes:'Demandes de modification', changeNew:'Nouvelle demande', changeTitle:'Titre de la demande', changeDesc:'Description de la modification', priority:'Priorité',
      prioLow:'Basse', prioNormal:'Normale', prioHigh:'Haute', noChanges:'Aucune demande de modification.', quoteAmount:'Prix de la modification',
      acceptQuote:'Accepter le devis', rejectQuote:'Refuser le devis', confirmAcceptChange:'Accepter ce devis de modification ? Le travail commencera et le montant sera ajouté au projet.',
      files:'Fichiers et documents', noFiles:'Aucun fichier disponible.', fileSearchPh:'Rechercher des fichiers…', allCategories:'Toutes catégories',
      uploadFile:'Envoyer un fichier', fileLink:'Ou envoyez un lien de fichier', fileLinkPh:'https://…', fileLabel:'Nom / description du fichier', category:'Catégorie',
      download:'Télécharger', open:'Ouvrir', uploadedByClient:'Du client', fileTooBig:'Fichier supérieur à 10 Mo.', fileBadType:'Type de fichier non autorisé.',
      uploadPrivateNote:'L’envoi privé direct n’est pas encore activé sur le serveur ; votre fichier n’a donc été envoyé nulle part en public. Envoyez un lien (Drive/Dropbox…) et nous le recevrons en sécurité.',
      uploadDemoNote:'Mode démo local : seuls les petits fichiers sont conservés dans votre navigateur.',
      finance:'Finances : échéances et factures', projectCost:'Coût du projet', paid:'Payé', remaining:'Reste',
      installments:'Échéances', noInstallments:'Aucune échéance programmée.', paymentRecords:'Historique des paiements', noPayments:'Aucun paiement enregistré.',
      paymentDate:'Date', paymentMethod:'Méthode', paymentAmount:'Montant', paymentStatus:'Statut',
      invoices:'Factures', noInvoice:'Aucune facture.', print:'Imprimer / PDF', downloadPdf:'Télécharger PDF', printReceipt:'Imprimer le reçu',
      item:'Désignation', qty:'Qté', price:'Prix', total:'Total', issued:'Émise le', due:'Échéance',
      payNow:'Payer maintenant', proofNew:'Envoyer une preuve de paiement', proofAmount:'Montant payé', proofMethod:'Méthode de paiement', proofRef:'Référence de l’opération',
      proofFile:'Image ou fichier de la preuve', proofLink:'Ou lien de la preuve', proofs:'Preuves envoyées', noProofs:'Aucune preuve envoyée.',
      financeNote:'Les montants sont mis à jour depuis le tableau de bord Red1 Studio.',
      quotes:'Devis et contrats', noQuotes:'Aucun devis ou contrat.', validUntil:'Valable jusqu’au', terms:'Conditions', signerName:'Nom complet pour signature',
      acceptSign:'Accepter et signer', confirmAcceptQuote:'Accepter ce devis/contrat à votre nom ? L’acceptation sera datée.', signedBy:'Signé par',
      meetings:'Réunions', noMeetings:'Aucune réunion programmée.', confirmMeeting:'Confirmer la présence', reschedule:'Demander un autre horaire',
      rescheduleNote:'Horaire alternatif / note', addToCalendar:'Ajouter au calendrier (.ics)', joinMeeting:'Lien de réunion', location:'Lieu',
      messages:'Messages', noMessages:'Aucun message.', msgPlaceholder:'Écrivez votre message…', send:'Envoyer',
      attachLink:'Lien joint (optionnel)', attachName:'Nom de la pièce jointe', replyingTo:'En réponse à', clearReply:'Annuler la réponse',
      readByTeam:'Lu par l’équipe', delivered:'Envoyé', you:'Vous', team:'Équipe Red1 Studio',
      kindMessage:'Message', kindFeedback:'Retour', kindChange_request:'Demande de modification', kindBug_report:'Signalement de bug', kindDesign_approval:'Validation du design', kindReply:'Réponse du développeur',
      activity:'Journal d’activité', noUpdates:'Aucune mise à jour.',
      delivery:'Livraison et garantie', deliveryReady:'Projet prêt à être livré', deliveryPending:'Le lien final et les fichiers seront disponibles à la livraison.',
      deliveryUrl:'Lien final du projet', deliveryFiles:'Fichiers de livraison', deliveryDate:'Date de livraison', confirmDelivery:'Confirmer la réception',
      confirmed:'Réception confirmée', confirmAsk:'Avez-vous reçu et validé le projet et ses fichiers ? Action irréversible.',
      checklist:'Checklist de livraison', noChecklist:'Aucun élément de contrôle.', required:'Obligatoire',
      warranty:'Garantie', warrantyFrom:'Début', warrantyTo:'Fin', warrantyActive:'Garantie active', warrantyExpired:'Garantie expirée', supportEnabled:'Support inclus',
      support:'Support technique', supportNew:'Nouveau ticket', supportSubject:'Sujet du problème', supportBody:'Décrivez le problème…',
      noSupport:'Aucun ticket. En cas de problème après livraison, ouvrez-en un ici.', closeTicket:'Fermer le ticket', confirmCloseTicket:'Fermer ce ticket ?',
      review:'Votre avis compte', reviewText:'Après la livraison, votre avis (avec votre accord) peut être publié sur notre site.',
      reviewName:'Votre nom affiché', reviewBody:'Votre expérience…', allowPublish:'J’accepte la publication de mon avis sur le site Red1 Studio',
      reviewSubmit:'Envoyer l’avis', reviewDone:'Merci ! Avis reçu.', reviewAfterDelivery:'L’avis s’ouvre après confirmation de la réception.',
      legacyNote:'Ce lien fonctionne avec le portail de base ; certaines sections apparaîtront après activation par l’administration.',
      fileCategories:{requirements:'Cahier des charges',designs:'Designs initiaux',mockups:'Maquettes UI/UX',pdf:'Fichiers PDF',screens:'Captures d’écran',doc:'Documents du projet',final:'Version finale',client:'Fichiers du client',client_upload:'Fichiers du client',support:'Support',contract:'Contrats',invoice:'Factures',payment_proof:'Justificatifs de paiement',other:'Autres'},
      statuses:{inquiry:'Demande',quoted:'Devis envoyé',deposit_paid:'Acompte reçu',in_progress:'En développement',delivered:'Livré',completed:'Terminé',on_hold:'En pause',cancelled:'Annulé',
        pending:'En attente',approved:'Validé',rejected:'Refusé',changes_requested:'Modifications demandées',submitted:'Livré',redo:'À refaire',done:'Terminé',todo:'En attente',
        draft:'Brouillon',sent:'Envoyée',partially_paid:'Partiellement payée',paid:'Payée',overdue:'En retard',due:'À régler',accepted:'Accepté',expired:'Expiré',
        quoted_change:'En attente de décision',in_review:'En révision',open:'Ouvert',waiting_client:'En attente de votre réponse',waiting_admin:'En attente de l’équipe',closed:'Fermé',resolved:'Résolu',
        proposed:'Proposée',confirmed:'Confirmée',reschedule_requested:'Changement d’horaire demandé',scheduled:'Programmée',awaiting:'En attente de décision'},
      taskGroups:[['done','Terminées','✓'],['in_progress','En cours','◐'],['pending','En attente','○']],
    },
    en: {
      skip:'Skip to content', subtitle:'Client workspace', loading:'Loading your workspace…',
      errorTitle:'Invalid link', errorText:'Sorry, this link is invalid, expired or revoked. Contact us for a new link.', contact:'Contact us',
      search:'Search', searchPh:'Search actions, files, messages…', searchNone:'No matching results.', refresh:'Refresh', notifications:'Notifications',
      pinTitle:'Enter your PIN', pinText:'This workspace is protected by a PIN we sent you. It is kept only in this browser session.', pinSubmit:'Open workspace',
      pinWrong:'Wrong PIN, please try again.', pinLocked:'Attempts temporarily locked. Try again in', pinMinutes:'min',
      cancel:'Cancel', confirm:'Confirm', save:'Save', sending:'Sending…', saving:'Saving…', saved:'Saved successfully', sent:'Sent successfully',
      actionFailed:'Could not complete the action. Try again or contact us.', newUpdates:'New updates available — tap to view', updated:'Workspace updated',
      roleOwner:'Project owner', roleViewer:'View only', roleFinance:'Finance manager',
      roleViewerText:'You have “view only” access: you can browse everything and download files, but actions (approvals, submissions, payments) are for the project owner.',
      roleFinanceText:'You have “finance manager” access: invoices, installments, payment proofs and communication; approvals and delivery stay with the project owner.',
      readOnly:'Your role does not allow this action.',
      navOverview:'Overview', navActions:'My actions', navTasks:'Tasks', navApprovals:'Approvals', navPreview:'Preview & feedback',
      navChanges:'Change requests', navFiles:'Files', navFinance:'Finance', navQuotes:'Quotes & contracts', navMeetings:'Meetings',
      navMessages:'Messages', navSupport:'Support', navDelivery:'Delivery & warranty', navActivity:'Activity', navReview:'Review', navMore:'More',
      overview:'Overview', progress:'Progress', status:'Status', start:'Start date', deadline:'Expected delivery', lastUpdate:'Last update',
      timeline:'Project timeline', actionCenter:'Action center', actionCenterSub:'Everything waiting for your attention or decision, by priority.',
      noActions:'No pending actions — all clear.', goTo:'Open', overdue:'Overdue', dueSoon:'Due soon', dueOn:'Due',
      unreadNotifs:'unread notifications', markAllRead:'Mark all as read', noNotifs:'No notifications yet.',
      actApproval:'Approval awaiting your decision', actTask:'Task requested from you', actTaskRedo:'Task needs rework', actInvoice:'Invoice due',
      actInstallment:'Installment due', actChangeQuote:'Change quote awaiting your decision', actQuote:'Quote/contract awaiting signature', actMeeting:'Meeting awaiting confirmation',
      actDeliveryConfirm:'Project ready — confirm receipt', actDeliveryCheck:'Complete the delivery checklist', actSupport:'Support is waiting for your reply', actReview:'Rate your experience',
      tasks:'Tasks & progress', milestones:'Project milestones', clientTasks:'Requested from you', noClientTasks:'No tasks requested from you right now.',
      taskSubmit:'Submit task', taskText:'Text / details', taskLink:'Link (optional)', taskFile:'File (optional)', submitted:'Submitted',
      approvals:'Approvals', noApprovals:'No approvals right now.', approve:'Approve', reject:'Reject', requestChanges:'Request changes',
      decisionNote:'Note (optional)', confirmApprove:'Confirm approval? The Red1 Studio team will be notified.',
      confirmReject:'Confirm rejection? You can explain in the note.', decided:'Your decision was recorded',
      previewTitle:'Preview & feedback', preview:'Open live preview', previewLocked:'Live preview and interface images unlock progressively as work advances.',
      version:'Version', feedback:'Preview feedback', feedbackNew:'New feedback', feedbackBody:'Write your feedback…', screen:'Screen / page',
      pinHint:'Click a preview image to pinpoint the feedback location (optional).', pinSet:'Location pinned', pinClear:'Clear pin',
      noFeedback:'No feedback yet. Try the preview and tell us.', reply:'Reply', replyPh:'Write a reply…',
      changes:'Change requests', changeNew:'New change request', changeTitle:'Request title', changeDesc:'Describe the change', priority:'Priority',
      prioLow:'Low', prioNormal:'Normal', prioHigh:'High', noChanges:'No change requests yet.', quoteAmount:'Change price',
      acceptQuote:'Accept quote', rejectQuote:'Reject quote', confirmAcceptChange:'Accept this change quote? Work will start and the amount is added to the project.',
      files:'Files & documents', noFiles:'No files available yet.', fileSearchPh:'Search files…', allCategories:'All categories',
      uploadFile:'Upload file', fileLink:'Or send a file link', fileLinkPh:'https://…', fileLabel:'File name / description', category:'Category',
      download:'Download', open:'Open', uploadedByClient:'From client', fileTooBig:'File is larger than 10MB.', fileBadType:'File type not allowed.',
      uploadPrivateNote:'Direct private upload is not activated on the server yet, so your file was not uploaded anywhere public. Send a file link (Drive/Dropbox…) and we will receive it securely.',
      uploadDemoNote:'Local demo mode: only small files are kept inside your browser.',
      finance:'Finance: installments & invoices', projectCost:'Project cost', paid:'Paid', remaining:'Remaining',
      installments:'Installments', noInstallments:'No scheduled installments.', paymentRecords:'Payment records', noPayments:'No payments recorded yet.',
      paymentDate:'Date', paymentMethod:'Method', paymentAmount:'Amount', paymentStatus:'Status',
      invoices:'Invoices', noInvoice:'No invoices yet.', print:'Print / Save PDF', downloadPdf:'Download PDF', printReceipt:'Print receipt',
      item:'Description', qty:'Qty', price:'Price', total:'Total', issued:'Issued', due:'Due',
      payNow:'Pay now', proofNew:'Upload payment proof', proofAmount:'Amount paid', proofMethod:'Payment method', proofRef:'Transaction reference',
      proofFile:'Proof image or file', proofLink:'Or proof link', proofs:'Submitted payment proofs', noProofs:'No proofs submitted yet.',
      financeNote:'Paid and remaining amounts are updated from the Red1 Studio dashboard.',
      quotes:'Quotes & contracts', noQuotes:'No quotes or contracts yet.', validUntil:'Valid until', terms:'Terms', signerName:'Full name for signature',
      acceptSign:'Accept & sign', confirmAcceptQuote:'Accept this quote/contract in your name? Acceptance will be dated.', signedBy:'Signed by',
      meetings:'Meetings', noMeetings:'No scheduled meetings.', confirmMeeting:'Confirm attendance', reschedule:'Request reschedule',
      rescheduleNote:'Proposed alternative / note', addToCalendar:'Add to calendar (.ics)', joinMeeting:'Meeting link', location:'Location',
      messages:'Messages', noMessages:'No messages yet.', msgPlaceholder:'Write your message…', send:'Send',
      attachLink:'Attachment link (optional)', attachName:'Attachment name', replyingTo:'Replying to', clearReply:'Cancel reply',
      readByTeam:'Read by the team', delivered:'Sent', you:'You', team:'Red1 Studio team',
      kindMessage:'Message', kindFeedback:'Feedback', kindChange_request:'Change request', kindBug_report:'Bug report', kindDesign_approval:'Design approval', kindReply:'Developer reply',
      activity:'Activity log', noUpdates:'No updates yet.',
      delivery:'Delivery & warranty', deliveryReady:'Project ready for delivery', deliveryPending:'The final project link and files will appear upon delivery.',
      deliveryUrl:'Final project link', deliveryFiles:'Delivery files', deliveryDate:'Delivery date', confirmDelivery:'Confirm receipt',
      confirmed:'Receipt confirmed', confirmAsk:'Have you received and approved the project and its files? This cannot be undone.',
      checklist:'Delivery checklist', noChecklist:'No checklist items.', required:'Required',
      warranty:'Warranty', warrantyFrom:'Starts', warrantyTo:'Ends', warrantyActive:'Warranty active', warrantyExpired:'Warranty expired', supportEnabled:'Support included',
      support:'Technical support', supportNew:'New support ticket', supportSubject:'Problem subject', supportBody:'Describe the problem…',
      noSupport:'No support tickets. If something breaks after delivery, open one here.', closeTicket:'Close ticket', confirmCloseTicket:'Close this ticket?',
      review:'Your review matters', reviewText:'After delivery, we would love your rating and (with your permission) publish your words on our site.',
      reviewName:'Your display name', reviewBody:'Your experience…', allowPublish:'I agree to publish my review on the Red1 Studio site',
      reviewSubmit:'Submit review', reviewDone:'Thank you! Review received.', reviewAfterDelivery:'Review opens after you confirm delivery.',
      legacyNote:'This link runs on the basic portal; some workspace sections will appear once enabled by admin.',
      fileCategories:{requirements:'Requirements document',designs:'Initial designs',mockups:'UI/UX mockups',pdf:'PDF files',screens:'Interface images',doc:'Project documents',final:'Final version',client:'Client files',client_upload:'Client files',support:'Support',contract:'Contracts',invoice:'Invoices',payment_proof:'Payment proofs',other:'Other'},
      statuses:{inquiry:'Inquiry',quoted:'Quote sent',deposit_paid:'Deposit paid',in_progress:'In development',delivered:'Delivered',completed:'Completed',on_hold:'On hold',cancelled:'Cancelled',
        pending:'Pending',approved:'Approved',rejected:'Rejected',changes_requested:'Changes requested',submitted:'Submitted',redo:'Rework needed',done:'Completed',todo:'Pending',
        draft:'Draft',sent:'Sent',partially_paid:'Partially paid',paid:'Paid',overdue:'Overdue',due:'Due',accepted:'Accepted',expired:'Expired',
        quoted_change:'Awaiting decision',in_review:'In review',open:'Open',waiting_client:'Waiting for your reply',waiting_admin:'Waiting for the team',closed:'Closed',resolved:'Resolved',
        proposed:'Proposed',confirmed:'Confirmed',reschedule_requested:'Reschedule requested',scheduled:'Scheduled',awaiting:'Awaiting decision'},
      taskGroups:[['done','Completed','✓'],['in_progress','In progress','◐'],['pending','Pending','○']],
    },
  };

  /* ================= state ================= */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const params = new URLSearchParams(location.search);
  const token = (params.get('t') || params.get('token') || '').trim();
  let LANG = params.get('lang') || localStorage.getItem('r1_track_lang') || 'ar';
  if (!['ar', 'fr', 'en'].includes(LANG)) LANG = 'ar';
  const t = (k) => (STR[LANG] && STR[LANG][k]) || STR.en[k] || k;
  const statusLabel = (s) => (STR[LANG].statuses || {})[s] || s || '';
  const statusPill = (s) => {
    const ok = ['approved', 'paid', 'done', 'completed', 'delivered', 'accepted', 'confirmed', 'resolved', 'submitted'];
    const warn = ['pending', 'sent', 'proposed', 'waiting_client', 'partially_paid', 'in_progress', 'quoted', 'awaiting', 'due', 'in_review', 'open', 'reschedule_requested', 'changes_requested', 'redo'];
    const no = ['rejected', 'overdue', 'cancelled', 'expired'];
    return 'pill ' + (ok.includes(s) ? 'ok' : no.includes(s) ? 'no' : warn.includes(s) ? 'warn' : '');
  };
  const locale = () => (LANG === 'ar' ? 'ar-DZ' : LANG === 'fr' ? 'fr-FR' : 'en-US');
  const fmtMoney = (n, cur) => {
    try { return new Intl.NumberFormat(locale(), { style: 'currency', currency: cur || 'DZD', maximumFractionDigits: 2 }).format(Number(n || 0)); }
    catch { return `${Number(n || 0).toFixed(2)} ${cur || ''}`; }
  };
  const fmtDate = (d) => { if (!d) return '—'; const dt = new Date(d); return isNaN(dt) ? String(d) : dt.toLocaleDateString(locale()); };
  const fmtDateTime = (d) => { if (!d) return '—'; const dt = new Date(d); return isNaN(dt) ? String(d) : dt.toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' }); };
  const safeUrl = (u) => { const s = String(u || '').trim(); return /^(https?:|mailto:|tel:|data:image\/)/i.test(s) ? s : ''; };

  let WS = null;            // workspace object
  let MODE = 'workspace';   // workspace | legacy | local
  let PIN = '';
  let pinKey = '';
  let lastSignature = '';
  let pendingWS = null;
  let pollTimer = null;
  let replyTo = null;
  let feedbackPin = null;   // {x,y,image}
  let reviewRating = 0;
  let fileQuery = '', fileCat = '';
  const SECTIONS = ['overview', 'actions', 'tasks', 'approvals', 'preview', 'changes', 'files', 'finance', 'quotes', 'meetings', 'messages', 'support', 'delivery', 'activity', 'review'];
  const NAV_LABEL = { overview: 'navOverview', actions: 'navActions', tasks: 'navTasks', approvals: 'navApprovals', preview: 'navPreview', changes: 'navChanges', files: 'navFiles', finance: 'navFinance', quotes: 'navQuotes', meetings: 'navMeetings', messages: 'navMessages', support: 'navSupport', delivery: 'navDelivery', activity: 'navActivity', review: 'navReview' };

  async function tokenHashKey() {
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
      return 'r1_pin_' + Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
    } catch {
      let h = 0; for (const c of token) h = ((h << 5) - h + c.charCodeAt(0)) | 0;
      return 'r1_pin_' + Math.abs(h).toString(36);
    }
  }

  /* ================= toast / modal ================= */
  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'track-toast ' + (kind || '');
    el.textContent = msg;
    $('#trackToasts').appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
  let modalResolve = null;
  function confirmModal(title, body) {
    return new Promise((resolve) => {
      modalResolve = resolve;
      $('#trackModalTitle').textContent = title;
      $('#trackModalBody').textContent = body || '';
      $('#trackModal').classList.remove('hidden');
      $('#trackModalConfirm').focus();
    });
  }
  function closeModal(v) {
    $('#trackModal').classList.add('hidden');
    if (modalResolve) { modalResolve(v); modalResolve = null; }
  }

  /* ================= data loading ================= */
  function normalizeWS(d) {
    const ws = { ...d };
    ['approvals', 'tasks', 'feedback', 'change_requests', 'notifications', 'meetings', 'quotes',
     'installments', 'payment_proofs', 'delivery_items', 'support_tickets',
     'timeline', 'milestones', 'files', 'updates', 'messages', 'preview_images'].forEach((k) => { ws[k] = arr(ws[k]); });
    ws.financials = ws.financials || {};
    ws.financials.payments = arr(ws.financials.payments);
    ws.financials.invoices = arr(ws.financials.invoices || ws.invoices);
    ws.delivery = ws.delivery || {};
    ws.role = ['owner', 'viewer', 'finance'].includes(ws.role) ? ws.role : 'owner';
    return ws;
  }
  const signature = (ws) => {
    try {
      return JSON.stringify([ws.progress_percent, ws.status, ws.last_update_at,
        ...['approvals', 'tasks', 'feedback', 'change_requests', 'notifications', 'meetings', 'quotes', 'installments', 'payment_proofs', 'delivery_items', 'support_tickets', 'files', 'updates', 'messages']
          .map((k) => arr(ws[k]).map((x) => [x.id, x.status, x.is_read, x.read_at, arr(x.messages).length].join(':')).join(',')),
        arr(ws.financials && ws.financials.invoices).map((i) => i.id + i.status + i.paid_amount).join(',')]);
    } catch { return String(Date.now()); }
  };

  async function fetchWorkspace() {
    if (window.DB && DB.isConfigured()) {
      try {
        const data = await DB.getClientWorkspace(token, PIN || null);
        MODE = 'workspace';
        return data;
      } catch (e) {
        const msg = String((e && e.message) || e);
        if (/get_client_workspace|PGRST202|does not exist|not found/i.test(msg) || (e && e.code === 'PGRST202')) {
          MODE = 'legacy';
          return await DB.getClientProject(token);
        }
        throw e;
      }
    }
    MODE = 'local';
    return await loadLocalPortal(token);
  }

  async function load(first) {
    if (!token) { showError(); return; }
    let data;
    try { data = await fetchWorkspace(); }
    catch (e) { console.warn(e); if (first) showError(); return; }
    if (!data) { showError(); return; }
    if (data.pin_required) { showPin(data.locked_until); return; }
    hidePin();
    const ws = normalizeWS(data);
    const sig = signature(ws);
    const changed = lastSignature && sig !== lastSignature;
    if (!first && changed && isTyping()) {
      pendingWS = ws;
      const b = $('#trackPendingRefresh');
      b.textContent = t('newUpdates');
      b.classList.remove('hidden');
      $('#trackNewDot').classList.remove('hidden');
      return;
    }
    WS = ws; lastSignature = sig; pendingWS = null;
    $('#trackPendingRefresh').classList.add('hidden');
    if (changed && !first) { $('#trackNewDot').classList.remove('hidden'); toast(t('updated'), 'ok'); }
    render();
  }
  const isTyping = () => {
    const a = document.activeElement;
    return a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName) && a.id !== 'trackSearch' && $('#trackContent').contains(a) && String(a.value || '').trim() !== '';
  };
  function showError() {
    $('#trackLoading').classList.add('hidden');
    $('#trackPin').classList.add('hidden');
    $('#trackContent').classList.add('hidden');
    $('#trackError').classList.remove('hidden');
  }
  function showPin(lockedUntil) {
    $('#trackLoading').classList.add('hidden');
    $('#trackError').classList.add('hidden');
    $('#trackContent').classList.add('hidden');
    $('#trackPin').classList.remove('hidden');
    const err = $('#trackPinError');
    if (lockedUntil && new Date(lockedUntil) > new Date()) {
      const mins = Math.max(1, Math.ceil((new Date(lockedUntil) - Date.now()) / 60000));
      err.textContent = `${t('pinLocked')} ${mins} ${t('pinMinutes')}.`;
      $('#trackPinSubmit').disabled = true;
      setTimeout(() => { $('#trackPinSubmit').disabled = false; err.textContent = ''; }, Math.min(mins * 60000, 300000));
    } else if (PIN) {
      err.textContent = t('pinWrong');
      PIN = '';
      try { sessionStorage.removeItem(pinKey); } catch {}
    }
    setTimeout(() => $('#trackPinInput').focus(), 60);
  }
  function hidePin() { $('#trackPin').classList.add('hidden'); $('#trackPinError').textContent = ''; }

  /* ================= actions ================= */
  async function act(action, payload, btn) {
    if (!can(WS.role, action)) { toast(t('readOnly'), 'err'); return false; }
    const old = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = t('sending'); }
    try {
      if (MODE === 'workspace') {
        await DB.clientWorkspaceAction(token, PIN || null, action, payload || {});
      } else if (MODE === 'legacy') {
        if (action === 'message_create') await DB.postClientMessage(token, payload.kind || 'message', payload.body);
        else if (action === 'delivery_confirm') { if (!(await DB.confirmDelivery(token))) throw new Error('confirm failed'); }
        else if (['notification_read', 'notifications_read_all', 'messages_read', 'download_audit'].includes(action)) { /* no-op on legacy */ }
        else throw new Error(t('legacyNote'));
      } else {
        localAction(action, payload || {});
      }
      await load(false);
      return true;
    } catch (e) {
      console.warn(e);
      toast(String((e && e.message) || t('actionFailed')), 'err');
      return false;
    } finally {
      if (btn && document.body.contains(btn)) { btn.disabled = false; btn.textContent = old; }
    }
  }

  /* Local demo: mutate the in-memory workspace + persist messages/files. */
  function localAction(action, p) {
    const now = new Date().toISOString();
    const id = 'local-' + Date.now();
    const find = (list, x) => arr(list).find((i) => String(i.id) === String(x));
    switch (action) {
      case 'approval_decide': { const a = find(WS.approvals, p.id); if (a) { a.status = p.decision; a.decision_note = p.note; } break; }
      case 'task_submit': { const x = find(WS.tasks, p.id); if (x) { x.status = 'submitted'; x.submission_text = p.text; x.submission_link = p.link; } break; }
      case 'feedback_create': WS.feedback.unshift({ id, body: p.body, screen: p.screen, version: p.version, image_url: p.image_url, pin_x: p.pin_x, pin_y: p.pin_y, status: 'open', created_at: now, messages: [] }); break;
      case 'feedback_reply': { const f = find(WS.feedback, p.id); if (f) { f.messages = arr(f.messages); f.messages.push({ id, body: p.body, author_role: 'client', created_at: now }); } break; }
      case 'change_create': WS.change_requests.unshift({ id, title: p.title, description: p.description, priority: p.priority, status: 'pending', created_at: now }); break;
      case 'change_decide': { const c = find(WS.change_requests, p.id); if (c) c.status = p.decision; break; }
      case 'notification_read': { const n = find(WS.notifications, p.id); if (n) n.is_read = true; break; }
      case 'notifications_read_all': WS.notifications.forEach((n) => { n.is_read = true; }); break;
      case 'meeting_respond': { const m = find(WS.meetings, p.id); if (m) { m.status = p.response === 'confirm' ? 'confirmed' : 'reschedule_requested'; m.response_note = p.note; } break; }
      case 'quote_decide': { const q = find(WS.quotes, p.id); if (q) { q.status = p.decision; q.signer_name = p.signer_name; q.signed_at = now; } break; }
      case 'payment_proof_create': WS.payment_proofs.unshift({ id, amount: p.amount, method: p.method, reference: p.reference, file_url: p.file_url, status: 'pending', created_at: now }); break;
      case 'delivery_item_check': { const d = find(WS.delivery_items, p.id); if (d) d.checked = !!p.checked; break; }
      case 'support_create': WS.support_tickets.unshift({ id, subject: p.subject, status: 'waiting_admin', priority: p.priority, created_at: now, messages: [{ id: id + 'm', body: p.body, author_role: 'client', created_at: now }] }); break;
      case 'support_message': { const s = find(WS.support_tickets, p.id); if (s) { s.messages = arr(s.messages); s.messages.push({ id, body: p.body, author_role: 'client', created_at: now }); s.status = 'waiting_admin'; } break; }
      case 'support_close': { const s = find(WS.support_tickets, p.id); if (s) s.status = 'closed'; break; }
      case 'review_submit': WS.review = { rating: p.rating, body: p.body, name: p.name, allow_publish: p.allow_publish, status: 'pending', created_at: now }; break;
      case 'file_register': WS.files.unshift({ id, label: p.label || p.file_name, file_name: p.file_name, file_url: p.file_url || '', category: p.category || 'client', uploaded_by: 'client', created_at: now }); break;
      case 'message_create': {
        const msg = { project_id: WS.id, author_role: 'client', kind: p.kind || 'message', body: p.body, attachment_url: p.attachment_url || '', attachment_name: p.attachment_name || '', reply_to_id: p.reply_to_id || null, created_at: now };
        WS.messages.push({ id, ...msg });
        if (window.DB) DB.upsert('project_messages', msg).catch(() => {});
        break;
      }
      case 'messages_read': WS.messages.forEach((m) => { if (m.author_role !== 'client') m.is_read = true; }); break;
      case 'delivery_confirm': WS.delivery = { ...WS.delivery, confirmed_at: now }; if (window.DB && WS.id) DB.upsert('projects', { id: WS.id, delivery_confirmed_at: now }).catch(() => {}); break;
      default: break;
    }
    lastSignature = ''; // force re-render with mutated copy
    const keep = WS;
    loadLocalPortal.__keep = keep;
  }

  /* ================= rendering ================= */
  const cur = () => (WS.financials && WS.financials.currency) || WS.currency || 'DZD';
  const roleLabel = () => t(WS.role === 'owner' ? 'roleOwner' : WS.role === 'finance' ? 'roleFinance' : 'roleViewer');
  const gate = (action) => can(WS.role, action);
  const disabledAttr = (action) => (gate(action) ? '' : `disabled title="${esc(t('readOnly'))}"`);

  function render() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    document.title = `${t('subtitle')} — Red1 Studio`;
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
    $$('[data-track-lang]').forEach((b) => b.classList.toggle('active', b.dataset.trackLang === LANG));
    $('#trackLoading').classList.add('hidden');
    $('#trackError').classList.add('hidden');
    $('#trackContent').classList.remove('hidden');
    renderNav(); renderRoleBanner(); renderBell();
    $('#trackSections').innerHTML = SECTIONS.map((s) => `<section class="track-card" id="sec-${s}" aria-label="${esc(t(NAV_LABEL[s]))}">${RENDER[s]()}</section>`).join('');
    bindSectionEvents();
  }

  function sectionCounts() {
    const items = buildActionItems(WS);
    const counts = {};
    items.forEach((i) => { counts[i.section] = (counts[i.section] || 0) + 1; });
    counts.actions = items.length;
    counts.messages = WS.messages.filter((m) => m.author_role !== 'client' && !(m.is_read || m.read_at)).length;
    return counts;
  }
  function renderNav() {
    const counts = sectionCounts();
    $('#trackNav').innerHTML = SECTIONS.map((s) =>
      `<button type="button" data-goto="${s}">${esc(t(NAV_LABEL[s]))}${counts[s] ? `<span class="nav-count">${counts[s]}</span>` : ''}</button>`).join('');
    const bottom = [['overview', '⌂'], ['actions', '✓'], ['messages', '✉'], ['finance', '◈'], ['support', '?']];
    $('#trackBottomNav').innerHTML = bottom.map(([s, icon]) =>
      `<button type="button" data-goto="${s}"><span class="bn-icon" aria-hidden="true">${icon}</span>${esc(t(NAV_LABEL[s]))}${counts[s] ? `<span class="nav-count">${counts[s]}</span>` : ''}</button>`).join('');
    $$('[data-goto]').forEach((b) => b.addEventListener('click', () => gotoSection(b.dataset.goto)));
  }
  function gotoSection(s, flash = true) {
    const el = document.getElementById('sec-' + s);
    if (!el) return;
    el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (flash) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    $$('#trackNav [data-goto], #trackBottomNav [data-goto]').forEach((b) => b.classList.toggle('active', b.dataset.goto === s));
    if (s === 'messages' && gate('messages_read') && WS.messages.some((m) => m.author_role !== 'client' && !(m.is_read || m.read_at))) {
      act('messages_read', {}).catch(() => {});
    }
  }
  function renderRoleBanner() {
    const box = $('#trackRoleBanner');
    if (MODE === 'legacy') { box.innerHTML = `<div class="track-role-banner info" role="note">${esc(t('legacyNote'))}</div>`; return; }
    if (WS.role === 'owner') { box.innerHTML = ''; return; }
    box.innerHTML = `<div class="track-role-banner" role="note"><span class="pill warn">${esc(roleLabel())}</span><span>${esc(t(WS.role === 'finance' ? 'roleFinanceText' : 'roleViewerText'))}</span></div>`;
  }
  function renderBell() {
    const unread = WS.notifications.filter((n) => !(n.is_read || n.read_at)).length;
    const badge = $('#trackBellBadge');
    badge.textContent = unread > 99 ? '99+' : unread;
    badge.classList.toggle('hidden', !unread);
    const panel = $('#trackNotifPanel');
    panel.innerHTML = `<div class="track-notif-head"><h2>${esc(t('notifications'))}</h2>
      ${unread ? `<button type="button" class="btn btn-ghost btn-sm" id="notifReadAll">${esc(t('markAllRead'))}</button>` : ''}</div>
      <div class="track-notif-list">${WS.notifications.length ? WS.notifications.map((n) => `
        <button type="button" class="track-notif-item ${n.is_read || n.read_at ? '' : 'unread'}" data-notif="${esc(n.id)}" data-notif-section="${esc(n.section || n.link_type || 'overview')}">
          <strong>${esc(pick(n.title, LANG) || t('notifications'))}</strong>
          ${n.body ? `<span class="n-body">${esc(pick(n.body, LANG))}</span>` : ''}
          <small>${esc(fmtDateTime(n.created_at))}</small>
        </button>`).join('') : `<p class="muted" style="padding:16px">${esc(t('noNotifs'))}</p>`}</div>`;
    const all = $('#notifReadAll');
    if (all) all.addEventListener('click', async (e) => { if (await act('notifications_read_all', {}, e.currentTarget)) toast(t('saved'), 'ok'); });
    $$('[data-notif]', panel).forEach((b) => b.addEventListener('click', async () => {
      panel.classList.add('hidden');
      const sec = SECTIONS.includes(b.dataset.notifSection) ? b.dataset.notifSection : 'overview';
      gotoSection(sec);
      await act('notification_read', { id: b.dataset.notif, notification_id: b.dataset.notif });
    }));
  }

  const cardHead = (titleKey, extra = '') => `<div class="track-card-head"><h2>${esc(t(titleKey))}</h2><div class="head-actions">${extra}</div></div>`;
  const empty = (key) => `<p class="track-empty">${esc(t(key))}</p>`;
  const kv = (pairs) => { const x = pairs.filter((p) => p[1]); return x.length ? `<div class="kv">${x.map(([k, v]) => `<span>${esc(k)}: <b>${esc(v)}</b></span>`).join('')}</div>` : ''; };

  const RENDER = {
    overview() {
      const pct = Math.max(0, Math.min(100, Number(WS.progress_percent || 0)));
      const fin = WS.financials;
      const cost = Number(fin.project_cost || 0), paid = Number(fin.paid_total || 0);
      const actions = buildActionItems(WS).length;
      const nextMeeting = WS.meetings.filter((m) => ['proposed', 'confirmed', 'scheduled'].includes(m.status))
        .sort((a, b) => new Date(a.starts_at || a.scheduled_at) - new Date(b.starts_at || b.scheduled_at))[0];
      return `<div class="track-hero">
        ${WS.logo ? `<img class="track-logo" src="${esc(safeUrl(WS.logo))}" alt="">` : ''}
        <div class="track-hero-body">
          <div class="track-badges">
            <span class="${statusPill(WS.status)}">${esc(t('status'))}: ${esc(statusLabel(WS.status))}</span>
            <span class="pill accent">${esc(roleLabel())}</span>
            ${WS.last_update_at ? `<span class="pill">${esc(t('lastUpdate'))}: ${esc(fmtDate(WS.last_update_at))}</span>` : ''}
          </div>
          <h1>${esc(pick(WS.title, LANG) || WS.slug || '—')}</h1>
          <div><div class="track-progress-head"><span>${esc(t('progress'))}</span><strong>${pct}%</strong></div>
          <div class="track-progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div></div>
          ${kv([[t('start'), WS.start_date && fmtDate(WS.start_date)], [t('deadline'), WS.deadline && fmtDate(WS.deadline)]])}
          ${pick(WS.short_description, LANG) ? `<p class="muted">${esc(pick(WS.short_description, LANG))}</p>` : ''}
        </div></div>
        <div class="track-stats">
          <div class="stat-tile ${actions ? 'accent' : ''}"><span>${esc(t('actionCenter'))}</span><strong>${actions}</strong></div>
          <div class="stat-tile"><span>${esc(t('projectCost'))}</span><strong>${esc(fmtMoney(cost, cur()))}</strong></div>
          <div class="stat-tile"><span>${esc(t('paid'))}</span><strong>${esc(fmtMoney(paid, cur()))}</strong></div>
          <div class="stat-tile accent"><span>${esc(t('remaining'))}</span><strong>${esc(fmtMoney(Math.max(cost - paid, 0), cur()))}</strong></div>
          ${nextMeeting ? `<div class="stat-tile"><span>${esc(t('meetings'))}</span><strong style="font-size:15px">${esc(fmtDateTime(nextMeeting.starts_at || nextMeeting.scheduled_at))}</strong></div>` : ''}
        </div>
        <h3 class="subhead">${esc(t('timeline'))}</h3>
        <ol class="track-timeline">${(WS.timeline.length ? WS.timeline : [{ title: t('timeline'), status: 'pending' }]).map((stage) => {
          const st = stage.status || 'pending';
          return `<li class="tl-item ${esc(st)}"><span class="tl-dot" aria-hidden="true">${st === 'done' ? '✓' : st === 'in_progress' ? '◐' : '○'}</span>
            <div class="tl-body"><strong>${esc(pick(stage.title, LANG))}</strong>${stage.date ? `<span class="tl-date">${esc(fmtDate(stage.date))}</span>` : ''}</div></li>`;
        }).join('')}</ol>`;
    },
    actions() {
      const items = buildActionItems(WS);
      const label = { approval: 'actApproval', task: 'actTask', task_redo: 'actTaskRedo', invoice: 'actInvoice', installment: 'actInstallment', change_quote: 'actChangeQuote', quote: 'actQuote', meeting: 'actMeeting', delivery_confirm: 'actDeliveryConfirm', delivery_check: 'actDeliveryCheck', support: 'actSupport', notifications: 'unreadNotifs', review: 'actReview' };
      const icon = { approval: '✓', task: '☑', task_redo: '↺', invoice: '◈', installment: '◈', change_quote: '✎', quote: '✍', meeting: '◷', delivery_confirm: '⬒', delivery_check: '☑', support: '?', notifications: '●', review: '★' };
      return cardHead('actionCenter') + `<p class="muted" style="margin:-8px 0 16px">${esc(t('actionCenterSub'))}</p>` +
        (items.length ? `<div class="action-list">${items.map((i) => `
          <div class="action-item ${i.overdue ? 'overdue' : ''}">
            <span class="action-icon" aria-hidden="true">${icon[i.kind] || '•'}</span>
            <div class="action-body"><strong>${esc(i.title || t(label[i.kind] || 'actionCenter'))}</strong>
              <small>${esc(t(label[i.kind] || 'actionCenter'))}${i.amount != null && i.amount !== '' ? ' · ' + esc(fmtMoney(i.amount, i.currency || cur())) : ''}
              ${i.due ? ` · ${esc(t('dueOn'))}: ${esc(fmtDateTime(i.due))}` : ''}</small></div>
            ${i.overdue ? `<span class="pill no">${esc(t('overdue'))}</span>` : i.soon ? `<span class="pill warn">${esc(t('dueSoon'))}</span>` : ''}
            <button type="button" class="btn btn-outline btn-sm" data-goto-jump="${esc(i.section)}">${esc(t('goTo'))}</button>
          </div>`).join('')}</div>` : empty('noActions'));
    },
    tasks() {
      const ms = WS.milestones.map((m) => typeof m === 'string'
        ? { title: m, status: 'pending', due: '' }
        : { title: pick(m.title, LANG), status: ['done', 'in_progress', 'pending'].includes(m.status) ? m.status : (m.done ? 'done' : 'pending'), due: m.due || m.date || '' }
      ).filter((m) => m.title);
      const groups = STR[LANG].taskGroups.map(([key, label, icon]) => {
        const list = ms.filter((m) => m.status === key);
        return `<div class="ms-group"><h3><span aria-hidden="true">${icon}</span>${esc(label)}<span class="task-count">${list.length}</span></h3>
          ${list.length ? `<ul class="ms-list">${list.map((m) => `<li class="${key === 'done' ? 'done' : ''}"><span>${esc(m.title)}</span>${m.due ? `<span class="ms-date">${esc(fmtDate(m.due))}</span>` : ''}</li>`).join('')}</ul>` : '<p class="muted">—</p>'}</div>`;
      }).join('');
      const clientTasks = WS.tasks.length ? `<div class="item-grid">${WS.tasks.map((x) => {
        const open = ['pending', 'redo', 'changes_requested', 'todo'].includes(x.status);
        return `<article class="item-card"><div class="item-top"><h3>${esc(titleOf(x, LANG))}</h3><span class="${statusPill(x.status)}">${esc(statusLabel(x.status))}</span></div>
          ${bodyOf(x, LANG) ? `<p class="desc">${esc(bodyOf(x, LANG))}</p>` : ''}
          ${kv([[t('dueOn'), dueOf(x) && fmtDate(dueOf(x))]])}
          ${x.admin_note || x.feedback ? `<p class="sub-note">${esc(x.admin_note || x.feedback)}</p>` : ''}
          ${x.submission_text ? `<p class="desc"><b>${esc(t('submitted'))}:</b> ${esc(x.submission_text)}</p>` : ''}
          ${x.submission_link && safeUrl(x.submission_link) ? `<a class="comm-attach" href="${esc(safeUrl(x.submission_link))}" target="_blank" rel="noopener">${esc(x.submission_link)}</a>` : ''}
          ${open ? `<form class="form-stack" data-task-form="${esc(x.id)}">
            <div class="field"><label>${esc(t('taskText'))}</label><textarea class="textarea" name="text" required></textarea></div>
            <div class="field"><label>${esc(t('taskLink'))}</label><input class="input" name="link" type="url" dir="ltr" placeholder="https://…"></div>
            <div class="field"><label>${esc(t('taskFile'))}</label><input class="input" name="file" type="file"></div>
            <button class="btn btn-primary" type="submit" ${disabledAttr('task_submit')}>${esc(t('taskSubmit'))}</button></form>` : ''}
        </article>`;
      }).join('')}</div>` : empty('noClientTasks');
      return cardHead('tasks') + `<h3 class="subhead" style="margin-top:0">${esc(t('milestones'))}</h3><div class="ms-groups">${groups}</div>
        <h3 class="subhead">${esc(t('clientTasks'))}</h3>${clientTasks}`;
    },
    approvals() {
      if (!WS.approvals.length) return cardHead('approvals') + empty('noApprovals');
      return cardHead('approvals') + `<div class="item-grid">${WS.approvals.map((a) => {
        const open = ['pending', 'awaiting', 'sent'].includes(a.status);
        const img = safeUrl(a.image_url || a.preview_image);
        return `<article class="item-card"><div class="item-top"><h3>${esc(titleOf(a, LANG))}</h3><span class="${statusPill(a.status)}">${esc(statusLabel(a.status))}</span></div>
          ${bodyOf(a, LANG) ? `<p class="desc">${esc(bodyOf(a, LANG))}</p>` : ''}
          ${img ? `<img src="${esc(img)}" alt="" loading="lazy" style="border-radius:12px;max-height:220px;object-fit:cover;width:100%">` : ''}
          ${kv([[t('version'), a.version], [t('dueOn'), dueOf(a) && fmtDate(dueOf(a))], [t('decisionNote'), a.decision_note]])}
          ${a.preview_url && safeUrl(a.preview_url) ? `<a class="btn btn-ghost btn-sm" href="${esc(safeUrl(a.preview_url))}" target="_blank" rel="noopener">${esc(t('preview'))}</a>` : ''}
          ${open ? `<div class="field"><label>${esc(t('decisionNote'))}</label><input class="input" data-approval-note="${esc(a.id)}"></div>
          <div class="item-actions">
            <button type="button" class="btn btn-primary btn-sm" data-approval="approved" data-id="${esc(a.id)}" ${disabledAttr('approval_decide')}>${esc(t('approve'))}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-approval="changes_requested" data-id="${esc(a.id)}" ${disabledAttr('approval_decide')}>${esc(t('requestChanges'))}</button>
            <button type="button" class="btn btn-danger btn-sm" data-approval="rejected" data-id="${esc(a.id)}" ${disabledAttr('approval_decide')}>${esc(t('reject'))}</button>
          </div>` : ''}
        </article>`;
      }).join('')}</div>`;
    },
    preview() {
      const pvUrl = safeUrl(WS.preview_url);
      const imgs = [];
      WS.preview_images.forEach((x) => { const u = safeUrl(typeof x === 'string' ? x : x.url || x.file_url); if (u) imgs.push({ url: u, label: (typeof x === 'object' && (x.label || x.screen)) || '' }); });
      if (!imgs.length) arr(WS.gallery).forEach((g) => { const u = safeUrl(typeof g === 'string' ? g : g.url); if (u) imgs.push({ url: u, label: '' }); });
      if (!imgs.length && safeUrl(WS.image_url)) imgs.push({ url: safeUrl(WS.image_url), label: '' });
      const gallery = imgs.length ? `<div class="preview-gallery">${imgs.map((im, i) => {
        const pins = WS.feedback.filter((f) => f.pin_x != null && (f.image_url === im.url || (!f.image_url && i === 0)));
        return `<figure class="preview-figure"><img src="${esc(im.url)}" alt="${esc(im.label)}" loading="lazy" data-pin-image="${esc(im.url)}" title="${esc(t('pinHint'))}">
          ${pins.map((f) => `<svg class="pin-marker" style="inset-inline-start:${Number(f.pin_x)}%;top:${Number(f.pin_y)}%" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>`).join('')}
          ${feedbackPin && feedbackPin.image === im.url ? `<svg class="pin-marker draft" style="inset-inline-start:${feedbackPin.x}%;top:${feedbackPin.y}%" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>` : ''}
          <figcaption><span>${esc(im.label || t('previewTitle'))}</span><span>${esc(t('pinHint'))}</span></figcaption></figure>`;
      }).join('')}</div>` : '';
      const threads = WS.feedback.length ? `<div class="item-grid" style="margin-top:16px">${WS.feedback.map((f) => `
        <article class="item-card"><div class="item-top"><h3>${esc(f.screen || t('feedback'))}</h3><span class="${statusPill(f.status || 'open')}">${esc(statusLabel(f.status || 'open'))}</span></div>
          ${kv([[t('version'), f.version], ['', fmtDateTime(f.created_at)]])}
          <p class="desc">${esc(f.body || '')}</p>
          ${f.pin_x != null ? `<span class="pill accent">⌖ ${Math.round(Number(f.pin_x))}% , ${Math.round(Number(f.pin_y))}%</span>` : ''}
          ${arr(f.messages).length ? `<div class="feedback-thread">${arr(f.messages).map((m) => `<div class="thread-msg ${m.author_role === 'client' ? '' : 'admin'}"><small>${esc(m.author_role === 'client' ? t('you') : t('team'))} · ${esc(fmtDateTime(m.created_at))}</small>${esc(m.body || '')}</div>`).join('')}</div>` : ''}
          <form class="reply-row" data-feedback-reply="${esc(f.id)}">
            <input class="input" name="body" required placeholder="${esc(t('replyPh'))}" aria-label="${esc(t('reply'))}">
            <button class="btn btn-ghost btn-sm" type="submit" ${disabledAttr('feedback_reply')}>${esc(t('reply'))}</button>
          </form></article>`).join('')}</div>` : empty('noFeedback');
      return cardHead('previewTitle', WS.preview_version ? `<span class="pill">${esc(t('version'))} ${esc(WS.preview_version)}</span>` : '') +
        (pvUrl ? `<a class="btn btn-primary" href="${esc(pvUrl)}" target="_blank" rel="noopener">${esc(t('preview'))}</a>` : `<p class="muted">${esc(t('previewLocked'))}</p>`) +
        gallery +
        `<h3 class="subhead">${esc(t('feedback'))}</h3>` + threads +
        `<details class="track-details" ${feedbackPin ? 'open' : ''}><summary>+ ${esc(t('feedbackNew'))}</summary><div class="details-body">
          <form class="form-stack" id="feedbackForm">
            <div class="form-grid">
              <div class="field"><label>${esc(t('screen'))}</label><input class="input" name="screen"></div>
              <div class="field"><label>${esc(t('version'))}</label><input class="input" name="version" value="${esc(WS.preview_version || '')}"></div>
            </div>
            <div class="field"><label>${esc(t('feedback'))}</label><textarea class="textarea" name="body" required placeholder="${esc(t('feedbackBody'))}"></textarea></div>
            <p class="muted" style="font-size:13px">${feedbackPin ? `⌖ ${esc(t('pinSet'))}: ${Math.round(feedbackPin.x)}% , ${Math.round(feedbackPin.y)}% <button type="button" class="btn btn-ghost btn-sm" id="pinClear">${esc(t('pinClear'))}</button>` : esc(t('pinHint'))}</p>
            <button class="btn btn-primary" type="submit" ${disabledAttr('feedback_create')}>${esc(t('send'))}</button>
          </form></div></details>`;
    },
    changes() {
      const list = WS.change_requests.length ? `<div class="item-grid">${WS.change_requests.map((c) => `
        <article class="item-card"><div class="item-top"><h3>${esc(titleOf(c, LANG))}</h3><span class="${statusPill(c.status)}">${esc(statusLabel(c.status))}</span></div>
          ${bodyOf(c, LANG) ? `<p class="desc">${esc(bodyOf(c, LANG))}</p>` : ''}
          ${kv([[t('priority'), t('prio' + String(c.priority || 'normal').replace(/^./, (ch) => ch.toUpperCase()))], ['', fmtDate(c.created_at)]])}
          ${c.quote_amount != null && c.quote_amount !== '' ? `<p class="sub-note">${esc(t('quoteAmount'))}: <b>${esc(fmtMoney(c.quote_amount, c.currency || cur()))}</b>${c.quote_note ? ' — ' + esc(c.quote_note) : ''}</p>` : ''}
          ${c.status === 'quoted' ? `<div class="item-actions">
            <button type="button" class="btn btn-primary btn-sm" data-change-decide="accepted" data-id="${esc(c.id)}" ${disabledAttr('change_decide')}>${esc(t('acceptQuote'))}</button>
            <button type="button" class="btn btn-danger btn-sm" data-change-decide="rejected" data-id="${esc(c.id)}" ${disabledAttr('change_decide')}>${esc(t('rejectQuote'))}</button></div>` : ''}
        </article>`).join('')}</div>` : empty('noChanges');
      return cardHead('changes') + list +
        `<details class="track-details"><summary>+ ${esc(t('changeNew'))}</summary><div class="details-body">
          <form class="form-stack" id="changeForm">
            <div class="field"><label>${esc(t('changeTitle'))}</label><input class="input" name="title" required maxlength="200"></div>
            <div class="field"><label>${esc(t('changeDesc'))}</label><textarea class="textarea" name="description" required></textarea></div>
            <div class="field"><label>${esc(t('priority'))}</label><select class="input" name="priority">
              <option value="low">${esc(t('prioLow'))}</option><option value="normal" selected>${esc(t('prioNormal'))}</option><option value="high">${esc(t('prioHigh'))}</option></select></div>
            <button class="btn btn-primary" type="submit" ${disabledAttr('change_create')}>${esc(t('send'))}</button>
          </form></div></details>`;
    },
    files() {
      const cats = [...new Set(WS.files.map((f) => f.category).filter(Boolean))];
      const q = fileQuery.trim().toLowerCase();
      const list = WS.files.filter((f) =>
        (!fileCat || f.category === fileCat) &&
        (!q || [f.label, f.file_name, f.category].filter(Boolean).join(' ').toLowerCase().includes(q)));
      const catLabel = (c) => (STR[LANG].fileCategories || {})[c] || c || t('files');
      return cardHead('files') + `
        <div class="form-grid" style="margin-bottom:14px">
          <div class="field"><label>${esc(t('search'))}</label><input class="input" id="fileSearch" type="search" value="${esc(fileQuery)}" placeholder="${esc(t('fileSearchPh'))}"></div>
          <div class="field"><label>${esc(t('category'))}</label><select class="input" id="fileCat">
            <option value="">${esc(t('allCategories'))}</option>
            ${cats.map((c) => `<option value="${esc(c)}" ${c === fileCat ? 'selected' : ''}>${esc(catLabel(c))}</option>`).join('')}</select></div>
        </div>
        ${list.length ? `<div class="row-list">${list.map((f) => `
          <div class="row-item"><span class="pill">${esc(catLabel(f.category))}</span>
            <span class="grow"><strong>${esc(f.label || f.file_name || t('files'))}</strong>
            <small>${esc(fmtDate(f.created_at))}${f.uploaded_by === 'client' ? ' · ' + esc(t('uploadedByClient')) : ''}${f.size_bytes ? ' · ' + Math.round(Number(f.size_bytes) / 1024) + ' KB' : ''}</small></span>
            ${f.file_url || f.storage_path ? `<button type="button" class="btn btn-outline btn-sm" data-download="${esc(f.id || '')}" data-url="${esc(safeUrl(f.file_url))}" data-path="${esc(f.storage_path || '')}">${esc(t('download'))}</button>` : ''}
          </div>`).join('')}</div>` : empty('noFiles')}
        <details class="track-details"><summary>+ ${esc(t('uploadFile'))}</summary><div class="details-body">
          <form class="form-stack" id="fileForm">
            <div class="field"><label>${esc(t('fileLabel'))}</label><input class="input" name="label"></div>
            <div class="field"><label>${esc(t('category'))}</label><select class="input" name="category">
              ${['client_upload', 'support', 'contract', 'other'].map((c) => `<option value="${c}">${esc(catLabel(c))}</option>`).join('')}</select></div>
            <div class="field"><label>${esc(t('uploadFile'))} (≤10MB)</label><input class="input" name="file" type="file"></div>
            <div class="field"><label>${esc(t('fileLink'))}</label><input class="input" name="link" type="url" dir="ltr" placeholder="${esc(t('fileLinkPh'))}"></div>
            <div id="fileUploadNote"></div>
            <button class="btn btn-primary" type="submit" ${disabledAttr('file_register')}>${esc(t('send'))}</button>
          </form></div></details>`;
    },
    finance() {
      const fin = WS.financials;
      const cost = Number(fin.project_cost || 0), paid = Number(fin.paid_total || 0);
      const inst = WS.installments.length ? `<div class="table-wrap"><table class="track-table"><thead><tr>
          <th>${esc(t('item'))}</th><th>${esc(t('due'))}</th><th>${esc(t('paymentAmount'))}</th><th>${esc(t('paymentStatus'))}</th><th></th></tr></thead>
        <tbody>${WS.installments.map((i) => `<tr><td>${esc(titleOf(i, LANG) || t('installments'))}</td><td>${esc(fmtDate(dueOf(i)))}</td>
          <td>${esc(fmtMoney(i.amount, i.currency || cur()))}</td><td><span class="${statusPill(i.status)}">${esc(statusLabel(i.status))}</span></td>
          <td>${i.payment_link && safeUrl(i.payment_link) && i.status !== 'paid' ? `<a class="btn btn-primary btn-sm" href="${esc(safeUrl(i.payment_link))}" target="_blank" rel="noopener">${esc(t('payNow'))}</a>` : ''}</td></tr>`).join('')}</tbody></table></div>` : empty('noInstallments');
      const payments = fin.payments.length ? `<div class="table-wrap"><table class="track-table"><thead><tr>
          <th>${esc(t('paymentDate'))}</th><th>${esc(t('paymentMethod'))}</th><th>${esc(t('paymentAmount'))}</th><th>${esc(t('paymentStatus'))}</th></tr></thead>
        <tbody>${fin.payments.map((p) => `<tr><td>${esc(fmtDate(p.paid_at || p.created_at))}</td><td>${esc(p.method || '—')}</td>
          <td>${esc(fmtMoney(p.amount, p.currency || cur()))}</td><td>${esc(statusLabel(p.status) || '✓')}</td></tr>`).join('')}</tbody></table></div>` : empty('noPayments');
      const invoices = fin.invoices.length ? fin.invoices.map((inv) => {
        const c = inv.currency || cur();
        const total = Number(inv.total_amount ?? inv.amount ?? 0);
        const paidInv = Number(inv.paid_amount ?? 0);
        const remaining = Number(inv.remaining ?? Math.max(total - paidInv, 0));
        const items = arr(inv.items);
        return `<div class="track-invoice"><div class="track-invoice-top"><strong>${esc(inv.number || t('invoices'))}</strong>
          <span class="${statusPill(inv.status)}">${esc(statusLabel(inv.status))}</span>
          <span style="display:flex;gap:8px;flex-wrap:wrap">
            ${inv.payment_link && safeUrl(inv.payment_link) && remaining > 0 ? `<a class="btn btn-primary btn-sm no-print" href="${esc(safeUrl(inv.payment_link))}" target="_blank" rel="noopener">${esc(t('payNow'))}</a>` : ''}
            <button type="button" class="btn btn-outline btn-sm no-print" data-print>${esc(t('printReceipt'))}</button></span></div>
          <div class="muted" style="font-size:12.5px;margin-bottom:8px">${esc(t('issued'))}: ${esc(fmtDate(inv.issued_at))}${inv.due_at ? ' · ' + esc(t('due')) + ': ' + esc(fmtDate(inv.due_at)) : ''}</div>
          ${items.length ? `<table><thead><tr><th>${esc(t('item'))}</th><th>${esc(t('qty'))}</th><th>${esc(t('price'))}</th><th>${esc(t('total'))}</th></tr></thead><tbody>
            ${items.map((it) => `<tr><td>${esc(it.description || it.title || '')}</td><td>${esc(it.qty ?? 1)}</td><td>${esc(fmtMoney(it.price ?? it.unit_price ?? 0, c))}</td><td>${esc(fmtMoney(Number(it.qty ?? 1) * Number(it.price ?? it.unit_price ?? 0), c))}</td></tr>`).join('')}</tbody></table>` : ''}
          <div class="invoice-totals">
            <div class="row total"><span>${esc(t('total'))}</span><span>${esc(fmtMoney(total, c))}</span></div>
            <div class="row"><span>${esc(t('paid'))}</span><span>${esc(fmtMoney(paidInv, c))}</span></div>
            <div class="row remaining"><span>${esc(t('remaining'))}</span><span>${esc(fmtMoney(remaining, c))}</span></div>
          </div></div>`;
      }).join('') : empty('noInvoice');
      const proofs = WS.payment_proofs.length ? `<div class="row-list">${WS.payment_proofs.map((p) => `
        <div class="row-item"><span class="grow"><strong>${esc(fmtMoney(p.amount, p.currency || cur()))}</strong>
          <small>${esc(p.method || '')}${p.reference ? ' · ' + esc(p.reference) : ''} · ${esc(fmtDateTime(p.created_at))}</small></span>
          <span class="${statusPill(p.status || 'pending')}">${esc(statusLabel(p.status || 'pending'))}</span>
          ${p.file_url && safeUrl(p.file_url) ? `<a class="btn btn-outline btn-sm" href="${esc(safeUrl(p.file_url))}" target="_blank" rel="noopener">${esc(t('open'))}</a>` : ''}
        </div>`).join('')}</div>` : empty('noProofs');
      return cardHead('finance', `<button type="button" class="btn btn-outline btn-sm no-print" data-print>${esc(t('print'))}</button>
          ${WS.payment_link && safeUrl(WS.payment_link) ? `<a class="btn btn-primary btn-sm no-print" href="${esc(safeUrl(WS.payment_link))}" target="_blank" rel="noopener">${esc(t('payNow'))}</a>` : ''}`) + `
        <div class="track-stats" style="margin-top:0">
          <div class="stat-tile"><span>${esc(t('projectCost'))}</span><strong>${esc(fmtMoney(cost, cur()))}</strong></div>
          <div class="stat-tile"><span>${esc(t('paid'))}</span><strong>${esc(fmtMoney(paid, cur()))}</strong></div>
          <div class="stat-tile accent"><span>${esc(t('remaining'))}</span><strong>${esc(fmtMoney(Math.max(cost - paid, 0), cur()))}</strong></div>
        </div>
        <h3 class="subhead">${esc(t('installments'))}</h3>${inst}
        <h3 class="subhead">${esc(t('invoices'))}</h3>${invoices}
        <h3 class="subhead">${esc(t('paymentRecords'))}</h3>${payments}
        <h3 class="subhead">${esc(t('proofs'))}</h3>${proofs}
        <details class="track-details no-print"><summary>+ ${esc(t('proofNew'))}</summary><div class="details-body">
          <form class="form-stack" id="proofForm">
            <div class="form-grid">
              <div class="field"><label>${esc(t('proofAmount'))}</label><input class="input" name="amount" type="number" min="0" step="any" required></div>
              <div class="field"><label>${esc(t('proofMethod'))}</label><input class="input" name="method"></div>
              <div class="field"><label>${esc(t('proofRef'))}</label><input class="input" name="reference"></div>
            </div>
            <div class="field"><label>${esc(t('proofFile'))} (≤10MB)</label><input class="input" name="file" type="file" accept="image/*,.pdf"></div>
            <div class="field"><label>${esc(t('proofLink'))}</label><input class="input" name="link" type="url" dir="ltr" placeholder="https://…"></div>
            <div id="proofUploadNote"></div>
            <button class="btn btn-primary" type="submit" ${disabledAttr('payment_proof_create')}>${esc(t('send'))}</button>
          </form></div></details>
        <p class="muted" style="font-size:13px;margin-top:14px">${esc(t('financeNote'))}</p>`;
    },
    quotes() {
      if (!WS.quotes.length) return cardHead('quotes') + empty('noQuotes');
      return cardHead('quotes') + `<div class="item-grid">${WS.quotes.map((q) => {
        const c = q.currency || cur();
        const total = Number(q.total_amount ?? q.amount ?? q.total ?? 0);
        const open = ['sent', 'pending'].includes(q.status);
        const items = arr(q.items);
        return `<article class="item-card"><div class="item-top"><h3>${esc(titleOf(q, LANG) || q.number || t('quotes'))}</h3><span class="${statusPill(q.status)}">${esc(statusLabel(q.status))}</span></div>
          ${bodyOf(q, LANG) ? `<p class="desc">${esc(bodyOf(q, LANG))}</p>` : ''}
          ${items.length ? `<div class="row-list">${items.map((it) => `<div class="row-item"><span class="grow">${esc(it.description || it.title || '')}</span><b>${esc(fmtMoney(Number(it.qty ?? 1) * Number(it.price ?? it.unit_price ?? it.amount ?? 0), c))}</b></div>`).join('')}</div>` : ''}
          ${kv([[t('total'), fmtMoney(total, c)], [t('validUntil'), q.valid_until && fmtDate(q.valid_until)],
                 [t('signedBy'), q.signer_name], ['', q.signed_at && fmtDateTime(q.signed_at)]])}
          ${q.terms ? `<p class="sub-note"><b>${esc(t('terms'))}:</b> ${esc(pick(q.terms, LANG))}</p>` : ''}
          ${q.file_url && safeUrl(q.file_url) ? `<a class="btn btn-ghost btn-sm" href="${esc(safeUrl(q.file_url))}" target="_blank" rel="noopener">${esc(t('download'))}</a>` : ''}
          ${open ? `<form class="form-stack" data-quote-form="${esc(q.id)}">
            <div class="field"><label>${esc(t('signerName'))}</label><input class="input" name="signer_name" required></div>
            <div class="field"><label>${esc(t('decisionNote'))}</label><input class="input" name="note"></div>
            <div class="item-actions">
              <button class="btn btn-primary btn-sm" type="submit" data-decision="accepted" ${disabledAttr('quote_decide')}>${esc(t('acceptSign'))}</button>
              <button class="btn btn-danger btn-sm" type="submit" data-decision="rejected" formnovalidate ${disabledAttr('quote_decide')}>${esc(t('rejectQuote'))}</button>
            </div></form>` : ''}
        </article>`;
      }).join('')}</div>`;
    },
    meetings() {
      if (!WS.meetings.length) return cardHead('meetings') + empty('noMeetings');
      return cardHead('meetings') + `<div class="item-grid">${WS.meetings.map((m) => {
        const start = m.starts_at || m.scheduled_at;
        const open = ['proposed', 'pending'].includes(m.status);
        return `<article class="item-card"><div class="item-top"><h3>${esc(titleOf(m, LANG) || t('meetings'))}</h3><span class="${statusPill(m.status)}">${esc(statusLabel(m.status))}</span></div>
          ${bodyOf(m, LANG) ? `<p class="desc">${esc(bodyOf(m, LANG))}</p>` : ''}
          ${kv([['◷', fmtDateTime(start)], [t('location'), m.location], [t('decisionNote'), m.response_note]])}
          <div class="item-actions">
            ${m.meet_url && safeUrl(m.meet_url) ? `<a class="btn btn-primary btn-sm" href="${esc(safeUrl(m.meet_url))}" target="_blank" rel="noopener">${esc(t('joinMeeting'))}</a>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" data-ics="${esc(m.id)}">${esc(t('addToCalendar'))}</button>
          </div>
          ${open ? `<form class="form-stack" data-meeting-form="${esc(m.id)}">
            <div class="field"><label>${esc(t('rescheduleNote'))}</label><input class="input" name="note"></div>
            <div class="item-actions">
              <button class="btn btn-primary btn-sm" type="submit" data-response="confirm" ${disabledAttr('meeting_respond')}>${esc(t('confirmMeeting'))}</button>
              <button class="btn btn-ghost btn-sm" type="submit" data-response="reschedule" ${disabledAttr('meeting_respond')}>${esc(t('reschedule'))}</button>
            </div></form>` : ''}
        </article>`;
      }).join('')}</div>`;
    },
    messages() {
      const byId = {};
      WS.messages.forEach((m) => { byId[m.id] = m; });
      const list = WS.messages.length ? `<div class="comm-list" id="commList">${WS.messages.map((m) => {
        const mine = m.author_role === 'client';
        const parent = m.reply_to_id && byId[m.reply_to_id];
        const read = m.read_by_admin_at || (mine && m.is_read);
        return `<div class="comm-item ${mine ? 'client' : 'admin'}">
          <div class="comm-meta"><span class="pill ${mine ? '' : 'ok'}">${esc(mine ? t('you') : t('team'))}</span>
            ${m.kind && m.kind !== 'message' ? `<span class="pill">${esc(t('kind' + String(m.kind).replace(/^./, (c) => c.toUpperCase())) || m.kind)}</span>` : ''}
            <span>${esc(fmtDateTime(m.created_at))}</span>
            ${mine ? `<span class="${read ? 'read-receipt' : ''}">${read ? '✓✓ ' + esc(t('readByTeam')) : '✓ ' + esc(t('delivered'))}</span>` : ''}
          </div>
          ${parent ? `<div class="comm-quote">${esc(String(parent.body || '').slice(0, 140))}</div>` : ''}
          <p>${esc(m.body || '')}</p>
          ${m.attachment_url && safeUrl(m.attachment_url) ? `<a class="comm-attach" href="${esc(safeUrl(m.attachment_url))}" target="_blank" rel="noopener">⬒ ${esc(m.attachment_name || m.attachment_url)}</a>` : ''}
          <div style="margin-top:8px"><button type="button" class="btn btn-ghost btn-sm" data-reply-to="${esc(m.id)}" data-reply-body="${esc(String(m.body || '').slice(0, 80))}">${esc(t('reply'))}</button></div>
        </div>`;
      }).join('')}</div>` : empty('noMessages');
      return cardHead('messages') + list + `
        <form class="form-stack" id="messageForm">
          ${replyTo ? `<p class="sub-note">${esc(t('replyingTo'))}: ${esc(replyTo.body)} <button type="button" class="btn btn-ghost btn-sm" id="clearReply">${esc(t('clearReply'))}</button></p>` : ''}
          <div class="form-grid">
            <div class="field"><label>${esc(t('kindMessage'))}</label><select class="input" name="kind">
              ${['message', 'feedback', 'change_request', 'bug_report', 'design_approval'].map((k) => `<option value="${k}">${esc(t('kind' + k.replace(/^./, (c) => c.toUpperCase())))}</option>`).join('')}
            </select></div>
            <div class="field"><label>${esc(t('attachLink'))}</label><input class="input" name="attachment_url" type="url" dir="ltr" placeholder="https://…"></div>
            <div class="field"><label>${esc(t('attachName'))}</label><input class="input" name="attachment_name"></div>
          </div>
          <textarea class="textarea" name="body" required placeholder="${esc(t('msgPlaceholder'))}" aria-label="${esc(t('messages'))}"></textarea>
          <button class="btn btn-primary" type="submit" ${disabledAttr('message_create')}>${esc(t('send'))}</button>
        </form>`;
    },
    support() {
      const list = WS.support_tickets.length ? `<div class="item-grid">${WS.support_tickets.map((s) => `
        <article class="item-card"><div class="item-top"><h3>${esc(titleOf(s, LANG))}</h3><span class="${statusPill(s.status)}">${esc(statusLabel(s.status))}</span></div>
          ${kv([[t('priority'), s.priority && t('prio' + String(s.priority).replace(/^./, (c) => c.toUpperCase()))], ['', fmtDateTime(s.created_at)]])}
          <div class="feedback-thread">${arr(s.messages).map((m) => `<div class="thread-msg ${m.author_role === 'client' ? '' : 'admin'}"><small>${esc(m.author_role === 'client' ? t('you') : t('team'))} · ${esc(fmtDateTime(m.created_at))}</small>${esc(m.body || '')}</div>`).join('')}</div>
          ${s.status !== 'closed' ? `<form class="reply-row" data-support-reply="${esc(s.id)}">
              <input class="input" name="body" required placeholder="${esc(t('replyPh'))}" aria-label="${esc(t('reply'))}">
              <button class="btn btn-ghost btn-sm" type="submit" ${disabledAttr('support_message')}>${esc(t('send'))}</button></form>
            <div class="item-actions"><button type="button" class="btn btn-danger btn-sm" data-support-close="${esc(s.id)}" ${disabledAttr('support_close')}>${esc(t('closeTicket'))}</button></div>` : ''}
        </article>`).join('')}</div>` : empty('noSupport');
      const disabledSupport = WS.support_enabled === false;
      return cardHead('support', WS.support_enabled ? `<span class="pill ok">${esc(t('supportEnabled'))}</span>` : '') + list +
        (disabledSupport ? '' : `<details class="track-details"><summary>+ ${esc(t('supportNew'))}</summary><div class="details-body">
          <form class="form-stack" id="supportForm">
            <div class="field"><label>${esc(t('supportSubject'))}</label><input class="input" name="subject" required maxlength="200"></div>
            <div class="field"><label>${esc(t('supportBody'))}</label><textarea class="textarea" name="body" required></textarea></div>
            <div class="field"><label>${esc(t('priority'))}</label><select class="input" name="priority">
              <option value="low">${esc(t('prioLow'))}</option><option value="normal" selected>${esc(t('prioNormal'))}</option><option value="high">${esc(t('prioHigh'))}</option></select></div>
            <button class="btn btn-primary" type="submit" ${disabledAttr('support_create')}>${esc(t('send'))}</button>
          </form></div></details>`);
    },
    delivery() {
      const del = WS.delivery;
      const warranty = (WS.warranty_start_date || WS.warranty_end_date) ? `
        <h3 class="subhead">${esc(t('warranty'))}</h3>
        <div class="row-item"><span class="grow">${esc(t('warrantyFrom'))}: <b>${esc(fmtDate(WS.warranty_start_date))}</b> · ${esc(t('warrantyTo'))}: <b>${esc(fmtDate(WS.warranty_end_date))}</b></span>
        <span class="pill ${WS.warranty_end_date && new Date(WS.warranty_end_date) >= new Date() ? 'ok' : 'no'}">${esc(t(WS.warranty_end_date && new Date(WS.warranty_end_date) >= new Date() ? 'warrantyActive' : 'warrantyExpired'))}</span></div>` : '';
      const checklist = WS.delivery_items.length ? `<h3 class="subhead">${esc(t('checklist'))}</h3><div class="row-list">
        ${WS.delivery_items.map((d) => `<label class="row-item check-row">
          <input type="checkbox" data-delivery-item="${esc(d.id)}" ${d.checked || d.is_checked || d.done ? 'checked' : ''} ${disabledAttr('delivery_item_check')}>
          <span class="grow"><strong>${esc(titleOf(d, LANG))}</strong>${bodyOf(d, LANG) ? `<small>${esc(bodyOf(d, LANG))}</small>` : ''}</span>
          ${d.required ? `<span class="pill warn">${esc(t('required'))}</span>` : ''}
        </label>`).join('')}</div>` : '';
      return cardHead('delivery') + `
        <p class="muted">${esc(del.ready ? t('deliveryReady') : t('deliveryPending'))}</p>
        ${del.ready ? `<div style="margin-top:14px" class="form-stack">
          ${kv([[t('deliveryDate'), del.delivery_date && fmtDate(del.delivery_date)]])}
          ${del.delivery_url && safeUrl(del.delivery_url) ? `<a class="btn btn-primary" href="${esc(safeUrl(del.delivery_url))}" target="_blank" rel="noopener">${esc(t('deliveryUrl'))}</a>` : ''}
          ${del.delivery_notes ? `<p class="sub-note">${esc(del.delivery_notes)}</p>` : ''}
          ${arr(del.files).length ? `<h3 class="subhead">${esc(t('deliveryFiles'))}</h3><div class="row-list">
            ${arr(del.files).map((f) => `<div class="row-item"><span class="grow"><strong>${esc(f.label || f.file_name || '')}</strong></span>
              ${f.file_url && safeUrl(f.file_url) ? `<button type="button" class="btn btn-outline btn-sm" data-download="${esc(f.id || '')}" data-url="${esc(safeUrl(f.file_url))}" data-path="${esc(f.storage_path || '')}">${esc(t('download'))}</button>` : ''}</div>`).join('')}</div>` : ''}
        </div>` : ''}
        ${checklist}${warranty}
        ${del.confirmed_at ? `<p class="pill ok" style="margin-top:16px">✓ ${esc(t('confirmed'))} — ${esc(fmtDateTime(del.confirmed_at))}</p>`
          : del.ready ? `<div style="margin-top:18px"><button type="button" class="btn btn-primary" id="confirmDeliveryBtn" ${disabledAttr('delivery_confirm')}>${esc(t('confirmDelivery'))}</button></div>` : ''}`;
    },
    activity() {
      if (!WS.updates.length) return cardHead('activity') + empty('noUpdates');
      return cardHead('activity') + `<div class="activity-list">${WS.updates.map((u) => `
        <article class="activity-item"><div class="activity-date">${esc(fmtDate(u.update_date || u.created_at))}</div>
          <div class="activity-body"><strong>${esc(pick(u.title, LANG))}</strong>
          ${u.body ? `<p>${esc(pick(u.body, LANG))}</p>` : ''}
          ${u.image_url && safeUrl(u.image_url) ? `<img src="${esc(safeUrl(u.image_url))}" alt="" loading="lazy">` : ''}</div></article>`).join('')}</div>`;
    },
    review() {
      if (WS.review) {
        const r = WS.review;
        return cardHead('review') + `<p class="pill ok">✓ ${esc(t('reviewDone'))}</p>
          <p class="stars-static" aria-label="${esc(r.rating || '')}/5">${'★'.repeat(Math.max(0, Math.min(5, Number(r.rating || 0))))}${'☆'.repeat(5 - Math.max(0, Math.min(5, Number(r.rating || 0))))}</p>
          ${r.body ? `<p class="desc muted" style="margin-top:8px">${esc(r.body)}</p>` : ''}`;
      }
      if (!WS.delivery.confirmed_at) return cardHead('review') + empty('reviewAfterDelivery');
      return cardHead('review') + `<p class="muted" style="margin-bottom:14px">${esc(t('reviewText'))}</p>
        <form class="form-stack" id="reviewForm">
          <div class="stars" role="radiogroup" aria-label="${esc(t('review'))}">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" class="${n <= reviewRating ? 'on' : ''}" aria-label="${n}/5">★</button>`).join('')}
          </div>
          <div class="field"><label>${esc(t('reviewName'))}</label><input class="input" name="name"></div>
          <div class="field"><label>${esc(t('review'))}</label><textarea class="textarea" name="body" placeholder="${esc(t('reviewBody'))}"></textarea></div>
          <label class="check-row"><input type="checkbox" name="allow_publish"> ${esc(t('allowPublish'))}</label>
          <button class="btn btn-primary" type="submit" ${disabledAttr('review_submit')}>${esc(t('reviewSubmit'))}</button>
        </form>`;
    },
  };

  /* ================= file upload =================
     Private signed upload via Edge Function when available; never the
     public bucket. Returns {storage_path} or {file_url} or throws
     {code:'CLIENT_FILES_UNAVAILABLE'} so callers can ask for a link. */
  async function uploadClientFile(file, meta) {
    const bad = validateFile(file);
    if (bad === 'too_big') throw new Error(t('fileTooBig'));
    if (bad) throw new Error(t('fileBadType'));
    if (MODE === 'local') {
      if (file.size <= 256 * 1024) {
        const dataUrl = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
        return { file_url: dataUrl, local_demo: true };
      }
      return { file_url: '', local_demo: true, metadata_only: true };
    }
    if (MODE === 'legacy' || !DB.clientFileSignedUpload) {
      const e = new Error(t('uploadPrivateNote')); e.code = 'CLIENT_FILES_UNAVAILABLE'; throw e;
    }
    return await DB.clientFileSignedUpload(token, PIN || null, file, meta || {});
  }
  const fileMeta = (file, extra) => ({
    file_name: file ? file.name : '', file_size: file ? file.size : null, size_bytes: file ? file.size : null,
    mime_type: file ? file.type : '', content_type: file ? file.type : '', ...(extra || {}),
  });

  /* ================= events ================= */
  const boundEls = new WeakSet();
  function bindSectionEvents(scope) {
    const root = scope || $('#trackSections');
    // Singleton forms are looked up globally; bind each element only once so
    // re-rendering just the files card cannot duplicate other listeners.
    const once = (el) => { if (!el || boundEls.has(el)) return false; boundEls.add(el); return true; };
    $$('[data-goto-jump]', root).forEach((b) => b.addEventListener('click', () => gotoSection(b.dataset.gotoJump)));
    $$('[data-print]', root).forEach((b) => b.addEventListener('click', () => window.print()));

    // approvals
    $$('[data-approval]', root).forEach((b) => b.addEventListener('click', async () => {
      const note = ($(`[data-approval-note="${CSS.escape(b.dataset.id)}"]`, root) || {}).value || '';
      if (b.dataset.approval !== 'changes_requested') {
        const ok = await confirmModal(t(b.dataset.approval === 'approved' ? 'approve' : 'reject'),
          t(b.dataset.approval === 'approved' ? 'confirmApprove' : 'confirmReject'));
        if (!ok) return;
      }
      if (await act('approval_decide', { id: b.dataset.id, approval_id: b.dataset.id, decision: b.dataset.approval, status: b.dataset.approval, note }, b)) toast(t('decided'), 'ok');
    }));

    // client tasks
    $$('[data-task-form]', root).forEach((form) => form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const file = fd.get('file');
      let up = {};
      try {
        if (file && file.size) up = await uploadClientFile(file, { category: 'client_upload', purpose: 'task' });
      } catch (err) {
        if (err.code === 'CLIENT_FILES_UNAVAILABLE') { toast(t('uploadPrivateNote'), 'err'); return; }
        toast(String(err.message || err), 'err'); return;
      }
      const payload = { id: form.dataset.taskForm, task_id: form.dataset.taskForm, text: fd.get('text'), submission_text: fd.get('text'), body: fd.get('text'), link: fd.get('link') || '', submission_url: fd.get('link') || up.storage_path || '', submission_file_name: file && file.size ? file.name : '', ...fileMeta(file && file.size ? file : null, up) };
      if (up.storage_path) await act('file_register', { ...payload, label: file.name, category: 'client_upload', purpose: 'task' });
      if (await act('task_submit', payload, form.querySelector('[type=submit]'))) toast(t('sent'), 'ok');
    }));

    // preview pins + feedback
    $$('[data-pin-image]', root).forEach((img) => img.addEventListener('click', (e) => {
      const r = img.getBoundingClientRect();
      feedbackPin = { x: Math.round(((e.clientX - r.left) / r.width) * 1000) / 10, y: Math.round(((e.clientY - r.top) / r.height) * 1000) / 10, image: img.dataset.pinImage };
      if (document.documentElement.dir === 'rtl') { /* x measured from left visually; keep as-is for overlay parity */ }
      render();
      gotoSection('preview', false);
      const d = $('#feedbackForm'); if (d) d.querySelector('[name=body]').focus();
    }));
    const pinClear = $('#pinClear');
    if (once(pinClear)) pinClear.addEventListener('click', () => { feedbackPin = null; render(); gotoSection('preview', false); });
    const fbForm = $('#feedbackForm');
    if (once(fbForm)) fbForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(fbForm);
      const payload = { body: fd.get('body'), screen: fd.get('screen') || '', screen_label: fd.get('screen') || '', version: fd.get('version') || WS.preview_version || '', preview_version: fd.get('version') || WS.preview_version || '',
        image_url: feedbackPin ? feedbackPin.image : '', pin_x: feedbackPin ? feedbackPin.x : null, pin_y: feedbackPin ? feedbackPin.y : null };
      if (await act('feedback_create', payload, fbForm.querySelector('[type=submit]'))) { feedbackPin = null; toast(t('sent'), 'ok'); }
    });
    $$('[data-feedback-reply]', root).forEach((form) => form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = new FormData(form).get('body');
      if (await act('feedback_reply', { id: form.dataset.feedbackReply, feedback_id: form.dataset.feedbackReply, parent_id: form.dataset.feedbackReply, body }, form.querySelector('[type=submit]'))) toast(t('sent'), 'ok');
    }));

    // change requests
    const chForm = $('#changeForm');
    if (once(chForm)) chForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(chForm);
      if (await act('change_create', { title: fd.get('title'), description: fd.get('description'), body: fd.get('description'), priority: fd.get('priority') }, chForm.querySelector('[type=submit]'))) toast(t('sent'), 'ok');
    });
    $$('[data-change-decide]', root).forEach((b) => b.addEventListener('click', async () => {
      if (b.dataset.changeDecide === 'accepted' && !(await confirmModal(t('acceptQuote'), t('confirmAcceptChange')))) return;
      if (await act('change_decide', { id: b.dataset.id, change_request_id: b.dataset.id, decision: b.dataset.changeDecide, status: b.dataset.changeDecide }, b)) toast(t('decided'), 'ok');
    }));

    // files: search/filter (local re-render of the files card only)
    const rerenderFiles = () => {
      const sec = $('#sec-files');
      if (!sec) return;
      sec.innerHTML = RENDER.files();
      bindSectionEvents(sec);
      const s = $('#fileSearch');
      if (s && document.activeElement !== s && fileQuery) { /* keep focus where it was */ }
    };
    const fSearch = $('#fileSearch');
    if (once(fSearch)) fSearch.addEventListener('input', () => {
      fileQuery = fSearch.value;
      const pos = fSearch.selectionStart;
      rerenderFiles();
      const s2 = $('#fileSearch'); s2.focus(); try { s2.setSelectionRange(pos, pos); } catch {}
    });
    const fCat = $('#fileCat');
    if (once(fCat)) fCat.addEventListener('change', () => { fileCat = fCat.value; rerenderFiles(); });

    const fileForm = $('#fileForm');
    if (once(fileForm)) fileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(fileForm);
      const file = fd.get('file');
      const link = String(fd.get('link') || '').trim();
      const noteBox = $('#fileUploadNote');
      let payload = { label: fd.get('label') || (file && file.size ? file.name : link), category: fd.get('category') || 'client_upload', purpose: 'file' };
      if (file && file.size) {
        try {
          const up = await uploadClientFile(file, { category: payload.category, purpose: 'file' });
          payload = { ...payload, ...fileMeta(file, up) };
          if (up.local_demo) noteBox.innerHTML = `<p class="upload-note">${esc(t('uploadDemoNote'))}</p>`;
        } catch (err) {
          if (err.code === 'CLIENT_FILES_UNAVAILABLE' && !link) {
            noteBox.innerHTML = `<p class="upload-note">${esc(t('uploadPrivateNote'))}</p>`;
            fileForm.querySelector('[name=link]').focus();
            return;
          }
          if (!link) { toast(String(err.message || err), 'err'); return; }
        }
      }
      if (link) payload = { ...payload, file_url: link, file_name: payload.label };
      if (!payload.storage_path && !payload.file_url && !(file && file.size)) { toast(t('fileLink'), 'err'); return; }
      if (await act('file_register', payload, fileForm.querySelector('[type=submit]'))) toast(t('sent'), 'ok');
    });

    // downloads (+ audit)
    $$('[data-download]', root).forEach((b) => b.addEventListener('click', async () => {
      const url = b.dataset.url, path = b.dataset.path, id = b.dataset.download;
      act('download_audit', { id: id || null, file_id: id || null, storage_path: path || null, file_url: url || null }).catch(() => {});
      if (url) { window.open(url, '_blank', 'noopener'); return; }
      if (path && DB.clientFileSignedDownload && MODE === 'workspace') {
        b.disabled = true;
        try { window.open(await DB.clientFileSignedDownload(token, PIN || null, { file_id: id, storage_path: path }), '_blank', 'noopener'); }
        catch (e) { toast(t('uploadPrivateNote'), 'err'); }
        finally { b.disabled = false; }
      }
    }));

    // payment proof
    const proofForm = $('#proofForm');
    if (once(proofForm)) proofForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(proofForm);
      const file = fd.get('file');
      const link = String(fd.get('link') || '').trim();
      const noteBox = $('#proofUploadNote');
      let payload = { amount: Number(fd.get('amount') || 0), method: fd.get('method') || '', reference: fd.get('reference') || '', currency: cur() };
      if (file && file.size) {
        try {
          const up = await uploadClientFile(file, { category: 'payment_proof', purpose: 'payment_proof' });
          payload = { ...payload, ...fileMeta(file, up) };
          if (up.storage_path) await act('file_register', { ...payload, label: file.name, category: 'payment_proof', purpose: 'payment_proof' });
          if (up.local_demo) noteBox.innerHTML = `<p class="upload-note">${esc(t('uploadDemoNote'))}</p>`;
        } catch (err) {
          if (err.code === 'CLIENT_FILES_UNAVAILABLE' && !link) {
            noteBox.innerHTML = `<p class="upload-note">${esc(t('uploadPrivateNote'))}</p>`;
            proofForm.querySelector('[name=link]').focus();
            return;
          }
          if (!link) { toast(String(err.message || err), 'err'); return; }
        }
      }
      payload.file_url = link || payload.storage_path || payload.file_url || '';
      if (await act('payment_proof_create', payload, proofForm.querySelector('[type=submit]'))) toast(t('sent'), 'ok');
    });

    // quotes / meetings
    $$('[data-quote-form]', root).forEach((form) => form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const decision = (e.submitter && e.submitter.dataset.decision) || 'accepted';
      const fd = new FormData(form);
      if (decision === 'accepted' && !(await confirmModal(t('acceptSign'), t('confirmAcceptQuote')))) return;
      const payload = { id: form.dataset.quoteForm, quote_id: form.dataset.quoteForm, decision, status: decision, signer_name: fd.get('signer_name') || '', accepted_name: fd.get('signer_name') || '', name: fd.get('signer_name') || '', note: fd.get('note') || '' };
      if (await act('quote_decide', payload, e.submitter)) toast(t('decided'), 'ok');
    }));
    $$('[data-meeting-form]', root).forEach((form) => form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const response = (e.submitter && e.submitter.dataset.response) || 'confirm';
      const note = new FormData(form).get('note') || '';
      if (await act('meeting_respond', { id: form.dataset.meetingForm, meeting_id: form.dataset.meetingForm, response, status: response === 'confirm' ? 'confirmed' : 'reschedule_requested', note }, e.submitter)) toast(t('saved'), 'ok');
    }));
    $$('[data-ics]', root).forEach((b) => b.addEventListener('click', () => {
      const m = WS.meetings.find((x) => String(x.id) === String(b.dataset.ics));
      if (!m) return;
      const blob = new Blob([buildICS(m, pick(WS.title, LANG))], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'meeting.ics';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }));

    // messages
    $$('[data-reply-to]', root).forEach((b) => b.addEventListener('click', () => {
      replyTo = { id: b.dataset.replyTo, body: b.dataset.replyBody };
      render(); gotoSection('messages', false);
      const ta = $('#messageForm [name=body]'); if (ta) ta.focus();
    }));
    const clearReply = $('#clearReply');
    if (once(clearReply)) clearReply.addEventListener('click', () => { replyTo = null; render(); gotoSection('messages', false); });
    const msgForm = $('#messageForm');
    if (once(msgForm)) msgForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(msgForm);
      const payload = { kind: fd.get('kind') || 'message', body: fd.get('body'),
        attachment_url: fd.get('attachment_url') || '', attachment_name: fd.get('attachment_name') || '',
        reply_to_id: replyTo ? replyTo.id : null };
      if (await act('message_create', payload, msgForm.querySelector('[type=submit]'))) { replyTo = null; toast(t('sent'), 'ok'); }
    });
    const comm = $('#commList');
    if (comm) comm.scrollTop = comm.scrollHeight;

    // support
    const supForm = $('#supportForm');
    if (once(supForm)) supForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(supForm);
      if (await act('support_create', { subject: fd.get('subject'), title: fd.get('subject'), body: fd.get('body'), priority: fd.get('priority') }, supForm.querySelector('[type=submit]'))) toast(t('sent'), 'ok');
    });
    $$('[data-support-reply]', root).forEach((form) => form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = new FormData(form).get('body');
      if (await act('support_message', { id: form.dataset.supportReply, ticket_id: form.dataset.supportReply, body }, form.querySelector('[type=submit]'))) toast(t('sent'), 'ok');
    }));
    $$('[data-support-close]', root).forEach((b) => b.addEventListener('click', async () => {
      if (!(await confirmModal(t('closeTicket'), t('confirmCloseTicket')))) return;
      if (await act('support_close', { id: b.dataset.supportClose, ticket_id: b.dataset.supportClose }, b)) toast(t('saved'), 'ok');
    }));

    // delivery
    $$('[data-delivery-item]', root).forEach((cb) => cb.addEventListener('change', async () => {
      const ok = await act('delivery_item_check', { id: cb.dataset.deliveryItem, item_id: cb.dataset.deliveryItem, checked: cb.checked });
      if (!ok) cb.checked = !cb.checked;
    }));
    const confirmBtn = $('#confirmDeliveryBtn');
    if (once(confirmBtn)) confirmBtn.addEventListener('click', async () => {
      if (!(await confirmModal(t('confirmDelivery'), t('confirmAsk')))) return;
      if (await act('delivery_confirm', {}, confirmBtn)) toast(t('confirmed'), 'ok');
    });

    // review
    $$('[data-star]', root).forEach((b) => b.addEventListener('click', () => {
      reviewRating = Number(b.dataset.star);
      $$('[data-star]', root).forEach((x) => x.classList.toggle('on', Number(x.dataset.star) <= reviewRating));
    }));
    const revForm = $('#reviewForm');
    if (once(revForm)) revForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!reviewRating) { toast(t('review'), 'err'); return; }
      const fd = new FormData(revForm);
      if (await act('review_submit', { rating: reviewRating, name: fd.get('name') || '', display_name: fd.get('name') || '', body: fd.get('body') || '', review_text: fd.get('body') || '', testimonial: fd.get('body') || '', allow_publish: !!fd.get('allow_publish'), testimonial_consent: !!fd.get('allow_publish') }, revForm.querySelector('[type=submit]'))) toast(t('reviewDone'), 'ok');
    });
  }

  /* ================= local demo portal ================= */
  async function loadLocalPortal(tok) {
    if (loadLocalPortal.__keep) return loadLocalPortal.__keep;
    const [tokens, updates, files, msgs, invoices, payments] = await Promise.all([
      DB.getAll('portal_tokens', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
      DB.getAll('project_updates', { publishedOnly: false, orderBy: 'update_date', asc: false }).catch(() => []),
      DB.getAll('project_files', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
      DB.getAll('project_messages', { publishedOnly: false, orderBy: 'created_at', asc: true }).catch(() => []),
      DB.getAll('invoices', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
      DB.getAll('payments', { publishedOnly: false, orderBy: 'created_at', asc: false }).catch(() => []),
    ]);
    const hash = await DB.hashToken(tok);
    const row = tokens.find((x) => x.token_hash === hash && !x.revoked_at && (!x.expires_at || new Date(x.expires_at) > new Date()));
    if (!row) return null;
    const raw = await DB.getById('projects', row.project_id);
    if (!raw) return null;
    const p = DB.normalizeProject ? DB.normalizeProject(raw) : raw;
    const prog = Math.max(0, Math.min(100, Number(p.progress_percent || 0)));
    const mediaUnlocked = prog >= Number(p.client_media_unlock_at ?? 40);
    const previewUnlocked = prog >= Number(p.client_preview_unlock_at ?? 60);
    const ready = p.is_completed === true || ['delivered', 'completed'].includes(p.status);
    const mineInvoices = invoices.filter((i) => String(i.project_id) === String(p.id)).map((i) => {
      const paid = payments.filter((x) => String(x.invoice_id) === String(i.id)).reduce((s, x) => s + Number(x.amount || 0), 0);
      const total = Number(i.total_amount ?? i.amount ?? 0);
      return { ...i, total_amount: total, paid_amount: paid, remaining: Math.max(total - paid, 0) };
    });
    const allPay = payments.filter((pm) => String(pm.project_id) === String(p.id) || mineInvoices.some((i) => String(i.id) === String(pm.invoice_id)));
    const mine = (list) => arr(list).filter((x) => String(x.project_id) === String(p.id));
    return {
      id: p.id, slug: p.slug, title: p.title, short_description: p.short_description, category: p.category, type: p.type,
      logo: p.logo || '', status: p.status, progress_percent: prog, start_date: p.start_date, deadline: p.deadline,
      last_update_at: p.updated_at, currency: p.currency || 'DZD', role: row.role || 'owner',
      warranty_start_date: p.warranty_start_date || null, warranty_end_date: p.warranty_end_date || null,
      payment_link: p.payment_link || '', support_enabled: p.support_enabled !== false,
      image_url: mediaUnlocked ? (p.image_url || '') : '',
      gallery: mediaUnlocked ? (p.gallery || []) : [],
      preview_images: previewUnlocked ? files.filter((f) => String(f.project_id) === String(p.id) && f.category === 'screens' && Number(f.unlock_at_progress || 0) <= prog).map((f) => ({ label: f.label, url: f.file_url })) : [],
      preview_url: previewUnlocked ? (p.preview_url || '') : '',
      preview_version: previewUnlocked ? (p.preview_version || '') : '',
      timeline: p.timeline, milestones: p.milestones,
      updates: updates.filter((u) => String(u.project_id) === String(p.id) && Number(u.unlock_at_progress || 0) <= prog),
      files: files.filter((f) => String(f.project_id) === String(p.id) && Number(f.unlock_at_progress || 0) <= prog && (!f.delivery_only || ready)),
      messages: msgs.filter((m) => String(m.project_id) === String(p.id)),
      approvals: mine(DB._lsGet ? DB._lsGet('table_client_approvals', []) : []),
      tasks: mine(DB._lsGet ? DB._lsGet('table_client_tasks', []) : []),
      feedback: [], change_requests: [], notifications: [], meetings: [], quotes: [],
      installments: [], payment_proofs: [], delivery_items: [], support_tickets: [], review: null,
      financials: {
        currency: p.currency || 'DZD',
        project_cost: mineInvoices.reduce((s, i) => s + Number(i.total_amount || 0), 0),
        paid_total: allPay.reduce((s, x) => s + Number(x.amount || 0), 0),
        payments: allPay, invoices: mineInvoices,
      },
      delivery: {
        ready,
        delivery_url: ready ? (p.delivery_url || p.live_url || '') : '',
        delivery_notes: ready ? (p.delivery_notes || '') : '',
        delivery_date: ready ? (p.deadline || null) : null,
        confirmed_at: p.delivery_confirmed_at || null,
        files: ready ? files.filter((f) => String(f.project_id) === String(p.id) && f.category === 'final').map((f) => ({ label: f.label, file_url: f.file_url })) : [],
      },
    };
  }

  /* ================= boot / header ================= */
  function applyStaticLang() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
    document.title = `${t('subtitle')} — Red1 Studio`;
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$('[data-track-lang]').forEach((b) => b.classList.toggle('active', b.dataset.trackLang === LANG));
  }
  async function boot() {
    $('#trackYear').textContent = new Date().getFullYear();
    applyStaticLang();
    pinKey = await tokenHashKey();
    try { PIN = sessionStorage.getItem(pinKey) || ''; } catch { PIN = ''; }

    $$('[data-track-lang]').forEach((b) => b.addEventListener('click', () => {
      LANG = b.dataset.trackLang;
      try { localStorage.setItem('r1_track_lang', LANG); } catch {}
      const u = new URL(location.href); u.searchParams.set('lang', LANG); history.replaceState({}, '', u);
      applyStaticLang();
      if (WS) render();
    }));
    $$('[data-modal-cancel]').forEach((el) => el.addEventListener('click', () => closeModal(false)));
    $('#trackModalConfirm').addEventListener('click', () => closeModal(true));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(false); $('#trackNotifPanel').classList.add('hidden'); $('#trackSearchResults').classList.add('hidden'); } });

    $('#trackPin').addEventListener('submit', async (e) => {
      e.preventDefault();
      PIN = $('#trackPinInput').value.trim();
      if (!PIN) return;
      try { sessionStorage.setItem(pinKey, PIN); } catch {}
      const btn = $('#trackPinSubmit');
      btn.disabled = true; btn.textContent = t('sending');
      await load(true);
      btn.disabled = false; btn.textContent = t('pinSubmit');
      $('#trackPinInput').value = '';
    });

    $('#trackRefresh').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.classList.add('spinning');
      $('#trackNewDot').classList.add('hidden');
      lastSignature = lastSignature; // keep change detection
      await load(false);
      btn.classList.remove('spinning');
      toast(t('updated'), 'ok');
    });
    $('#trackPendingRefresh').addEventListener('click', () => {
      if (pendingWS) { WS = pendingWS; pendingWS = null; lastSignature = signature(WS); render(); }
      $('#trackPendingRefresh').classList.add('hidden');
      $('#trackNewDot').classList.add('hidden');
    });

    const bell = $('#trackBell'), panel = $('#trackNotifPanel');
    bell.addEventListener('click', () => {
      const open = panel.classList.toggle('hidden') === false;
      bell.setAttribute('aria-expanded', String(open));
      $('#trackNewDot').classList.add('hidden');
    });
    document.addEventListener('click', (e) => {
      if (!panel.contains(e.target) && !bell.contains(e.target)) panel.classList.add('hidden');
      if (!$('#trackSearchWrap').contains(e.target)) $('#trackSearchResults').classList.add('hidden');
    });

    const searchInput = $('#trackSearch'), results = $('#trackSearchResults');
    searchInput.addEventListener('input', () => {
      if (!WS) return;
      const hits = searchIndex(buildSearchIndex(WS), searchInput.value);
      if (searchInput.value.trim().length < 2) { results.classList.add('hidden'); return; }
      results.innerHTML = hits.length ? hits.map((h) => `
        <button type="button" class="track-search-item" role="option" data-search-goto="${esc(h.section)}">
          <span>${esc(h.title || t(NAV_LABEL[h.section] || 'search'))}</span>
          <small>${esc(t(NAV_LABEL[h.section] || 'search'))}${h.snippet ? ' · ' + esc(h.snippet) : ''}</small>
        </button>`).join('') : `<p class="muted" style="padding:12px">${esc(t('searchNone'))}</p>`;
      results.classList.remove('hidden');
      $$('[data-search-goto]', results).forEach((b) => b.addEventListener('click', () => {
        results.classList.add('hidden');
        gotoSection(b.dataset.searchGoto);
      }));
    });

    try {
      const settings = await DB.getSettings();
      const logo = settings.logo_url || 'assets/images/logo.png';
      $$('[data-brand-logo]').forEach((img) => { img.src = logo; });
      const wa = $('[data-wa-link]');
      if (wa && settings.whatsapp) {
        const href = settings.whatsapp.startsWith('http') ? settings.whatsapp : 'https://wa.me/' + settings.whatsapp.replace(/[^0-9]/g, '');
        if (href.length > 10) wa.href = href;
      } else if (wa && settings.email) wa.href = `mailto:${settings.email}`;
    } catch (e) { console.warn(e); }

    await load(true);
    // Polling refresh (not realtime): every 60s, paused while tab hidden.
    pollTimer = setInterval(() => { if (!document.hidden && WS) load(false); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && WS) load(false); });

    // PWA shell only; the service worker never caches RPC/token responses.
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      navigator.serviceWorker.register('track-sw.js', { scope: './' }).catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
