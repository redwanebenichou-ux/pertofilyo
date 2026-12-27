/* Page: All projects — reference-style editorial rows + preserved filters */
(function () {
  const wrap = document.getElementById('projectsGrid');
  if (!wrap) return;
  let all = [];
  let filter = 'all';
  let typeFilter = 'all';
  const esc = (s) => R1.esc(s);

  const bySortOrder = (list) => [...list].sort((a, b) =>
    Number(a.sort_order || 0) - Number(b.sort_order || 0) ||
    String(a.slug || a.id || '').localeCompare(String(b.slug || b.id || '')));
  const matchesCategory = (p, value) => value === 'all' || p.category === value;
  const matchesType = (p, value) => value === 'all' || p.project_type === value;

  function setCount(btn, count) {
    let badge = btn.querySelector('.filter-count');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'filter-count';
      btn.appendChild(badge);
    }
    badge.textContent = `(${count})`;
  }

  function render() {
    const list = all.filter(p => matchesCategory(p, filter) && matchesType(p, typeFilter));
    const countEl = document.getElementById('projectsCount');
    if (countEl) countEl.innerHTML = `<b>${list.length}</b> ${esc(I18n.t('projects.total'))}`;

    // Counts stay synchronized with the other active filter, so every
    // number predicts exactly what choosing that button will show.
    document.querySelectorAll('.filter-btn[data-filter]').forEach(btn => {
      const value = btn.dataset.filter;
      const count = all.filter(p => matchesCategory(p, value) && matchesType(p, typeFilter)).length;
      setCount(btn, count);
      btn.classList.toggle('active', value === filter);
      btn.setAttribute('aria-pressed', String(value === filter));
    });
    document.querySelectorAll('.project-type-filter [data-type]').forEach(btn => {
      const value = btn.dataset.type;
      const count = all.filter(p => matchesCategory(p, filter) && matchesType(p, value)).length;
      setCount(btn, count);
      btn.classList.toggle('active', value === typeFilter);
      btn.setAttribute('aria-pressed', String(value === typeFilter));
    });

    const filterBar = document.querySelector('.projects-filter-bar');
    if (filterBar) filterBar.hidden = all.length === 0;
    if (countEl) countEl.hidden = all.length === 0;
    wrap.innerHTML = list.length
      ? list.map((p, i) => R1.projectRow(p, i)).join('')
      : `<div class="empty-state"><h3>${esc(I18n.t('projects.empty'))}</h3></div>`;
    if (window.R1) R1.refresh();
  }

  async function load() {
    // Local demo fallback only — with Supabase configured, show only what is
    // published AND completed there (never the sample data).
    all = DB.isConfigured() ? [] : bySortOrder(window.DEFAULT_DATA.projects || []);
    try {
      const p = await DB.getAll('projects', { publishedOnly:true, completedOnly:true, orderBy:'sort_order', asc:true });
      if (Array.isArray(p)) all = bySortOrder(p);
    } catch (e) { console.warn('projects fallback', e); }
    render();
  }
  document.querySelectorAll('.filter-btn[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => { filter = btn.dataset.filter; render(); });
  });
  document.querySelectorAll('.project-type-filter [data-type]').forEach(btn => {
    btn.addEventListener('click', () => { typeFilter = btn.dataset.type; render(); });
  });
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', render);
})();
