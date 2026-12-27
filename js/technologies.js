/* Page: Technologies */
(function () {
  const esc = (s) => R1.esc(s);
  function keyOf(cat) {
    const c = String(cat || '').toLowerCase();
    if (c.includes('front')) return 'frontend';
    if (c.includes('back')) return 'backend';
    if (c.includes('mobile') || c.includes('data') || c.includes('database')) return 'mobile_data';
    if (c.includes('tool') || c.includes('design')) return 'tools_design';
    return 'other';
  }
  async function load() {
    let techs = DB.isConfigured() ? [] : (window.DEFAULT_DATA.technologies || []);
    try {
      const t = await DB.getAll('technologies', { publishedOnly:true, orderBy:'sort_order', asc:true });
      if (Array.isArray(t)) techs = t;
    } catch (e) {}
    techs = techs.filter(t => String((t && t.name) || '').trim() && !(window.R1Empty && R1Empty.isBlank(t.name)));
    const wrap = document.getElementById('techGroups');
    if (!wrap) return;
    wrap.className = 'tech-categories';
    const groups = {};
    techs.forEach(t => { const k = keyOf(t.category); (groups[k] = groups[k] || []).push(t); });
    wrap.innerHTML = ['frontend','backend','mobile_data','tools_design','other']
      .filter(k => groups[k] && groups[k].length)
      .map(k => `<div class="tech-category reveal visible">
        <h3>${esc(I18n.t('tech.' + k))}</h3><p>${esc(I18n.t('tech.' + k + '_desc'))}</p>
        <div class="tech-tags">${groups[k].map(t => R1.techTag(t.name)).join('')}</div></div>`).join('');
    if (window.R1) R1.refresh();
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
