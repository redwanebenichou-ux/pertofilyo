(async function () {
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  async function load() {
    let techs = window.DEFAULT_DATA.technologies;
    try { const t = await DB.getAll('technologies', { publishedOnly: true, orderBy: 'sort_order', asc: true }); if (t && t.length) techs = t; } catch(e){}
    const wrap = document.getElementById('techGroups');
    if (!wrap) return;
    const groups = {};
    techs.forEach(t => { const c = t.category || 'Other'; (groups[c] = groups[c] || []).push(t); });
    wrap.innerHTML = Object.keys(groups).map(cat => `
      <div class="tech-group reveal visible">
        <h3>${esc(cat)}</h3>
        <div class="tech-tags">${groups[cat].map(t => `<span class="tech-tag">${esc(t.name)}</span>`).join('')}</div>
      </div>`).join('');
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
