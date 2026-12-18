/* Page: All projects (editorial rows + filters + count) */
(function () {
  const wrap = document.getElementById('projectsGrid');
  if (!wrap) return;
  let all = [];
  let filter = 'all';
  const esc = (s) => R1.esc(s);

  function render() {
    const list = filter === 'all' ? all : all.filter(p => p.category === filter);
    const countEl = document.getElementById('projectsCount');
    if (countEl) countEl.innerHTML = `<b>${all.length}</b> ${esc(I18n.t('projects.total'))}`;
    document.querySelectorAll('.filter-btn[data-filter]').forEach(btn => {
      const f = btn.dataset.filter;
      const n = f === 'all' ? all.length : all.filter(p => p.category === f).length;
      let badge = btn.querySelector('.filter-count');
      if (!badge) { badge = document.createElement('span'); badge.className = 'filter-count'; btn.appendChild(badge); }
      badge.textContent = `(${n})`;
      btn.classList.toggle('active', f === filter);
    });
    wrap.innerHTML = list.length
      ? list.map((p, i) => R1.projectRow(p, i)).join('')
      : `<div class="empty-state"><h3>${esc(I18n.t('projects.empty'))}</h3><p class="muted">${esc(I18n.t('projects.desc'))}</p></div>`;
    if (window.R1) R1.refresh();
  }

  async function load() {
    // Local demo fallback only — with Supabase configured, show only what is
    // published AND completed there (never the sample data).
    all = DB.isConfigured() ? [] : (window.DEFAULT_DATA.projects || []);
    try {
      const p = await DB.getAll('projects', { publishedOnly:true, completedOnly:true, orderBy:'sort_order', asc:true });
      if (p && p.length) all = p;
    } catch (e) { console.warn('projects fallback', e); }
    render();
  }
  document.querySelectorAll('.filter-btn[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => { filter = btn.dataset.filter; render(); });
  });
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', render);
})();
