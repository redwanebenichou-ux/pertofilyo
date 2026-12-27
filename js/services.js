/* Page: Services */
(function () {
  const esc = (s) => R1.esc(s);
  async function load() {
    let services = DB.isConfigured() ? [] : (window.DEFAULT_DATA.services || []);
    try {
      const s = await DB.getAll('services', { publishedOnly:true, orderBy:'sort_order', asc:true });
      if (Array.isArray(s)) services = s;
    } catch (e) {}
    services = services
      .map(svc => ({ title: String(I18n.pick(svc.title) || '').trim(), desc: String(I18n.pick(svc.description) || '').trim() }))
      .filter(svc => svc.title || svc.desc);
    const wrap = document.getElementById('servicesGrid');
    if (!wrap) return;
    wrap.className = 'services-list';
    wrap.innerHTML = services.map((s, i) => `
      <article class="service-row reveal visible" tabindex="0" role="button" aria-expanded="false">
        <span class="service-num">${String(i + 1).padStart(2,'0')}</span>
        <div>${s.title ? `<h3>${esc(s.title)}</h3>` : ''}${s.desc ? `<p>${esc(s.desc)}</p>` : ''}</div>
        <span class="service-arrow" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>
      </article>`).join('');
    wrap.querySelectorAll('.service-row').forEach(row => {
      const toggle = () => row.setAttribute('aria-expanded', row.classList.toggle('open') ? 'true' : 'false');
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    });
    if (window.R1) R1.refresh();
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
