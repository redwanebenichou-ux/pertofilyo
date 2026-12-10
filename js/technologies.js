(async function () {
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  const GROUP_ORDER = ['frontend', 'backend', 'database', 'design'];
  const GROUP_META = {
    frontend:  { titleKey: 'tech.group_frontend',  descKey: 'tech.group_frontend_desc' },
    backend:   { titleKey: 'tech.group_backend',   descKey: 'tech.group_backend_desc' },
    database:  { titleKey: 'tech.group_database',  descKey: 'tech.group_database_desc' },
    design:    { titleKey: 'tech.group_design',    descKey: 'tech.group_design_desc' }
  };
  /* Legacy category names -> new group keys (backward compatible with old Supabase rows) */
  const LEGACY = { Frontend: 'frontend', Backend: 'backend', Database: 'database', Mobile: 'frontend', Tools: 'design', Design: 'design', Other: 'design' };
  function groupKey(t){
    const c = (t.category || '').trim();
    if (GROUP_META[c]) return c;
    return LEGACY[c] || 'design';
  }
  async function load() {
    let techs = window.DEFAULT_DATA.technologies;
    try { const t = await DB.getAll('technologies', { publishedOnly: true, orderBy: 'sort_order', asc: true }); if (t && t.length) techs = t; } catch(e){}
    const wrap = document.getElementById('techGroups');
    if (!wrap) return;
    const groups = {};
    techs.forEach(t => { const g = groupKey(t); (groups[g] = groups[g] || []).push(t); });
    const ordered = GROUP_ORDER.filter(g => groups[g] && groups[g].length);
    Object.keys(groups).forEach(g => { if (!ordered.includes(g)) ordered.push(g); });
    wrap.innerHTML = ordered.map(g => {
      const meta = GROUP_META[g] || { titleKey: null, descKey: null };
      const title = meta.titleKey ? I18n.t(meta.titleKey) : g;
      const desc = meta.descKey ? I18n.t(meta.descKey) : '';
      const items = groups[g].slice().sort((a,b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      return `
      <div class="tech-group-card reveal visible">
        <div class="tech-group-head">
          <h3>${esc(title)}</h3>
          ${desc ? `<p>${esc(desc)}</p>` : ''}
        </div>
        <div class="tech-tags">${items.map(t => `<span class="tech-tag">${esc(t.name)}</span>`).join('')}</div>
      </div>`;
    }).join('');
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
