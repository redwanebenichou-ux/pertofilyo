(async function () {
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  function normalizeTags(item){
    if (Array.isArray(item.tags) && item.tags.length) return item.tags;
    if (Array.isArray(item.skills) && item.skills.length) return item.skills;
    if (typeof item.tags === 'string') return item.tags.split(',').map(s => s.trim()).filter(Boolean);
    return [];
  }
  async function load() {
    let items = window.DEFAULT_DATA.experiences;
    try { const e = await DB.getAll('experiences', { publishedOnly: true, orderBy: 'sort_order', asc: true }); if (e && e.length) items = e; } catch(e){}
    const wrap = document.getElementById('experienceTimeline');
    if (!wrap) return;
    const sorted = items.slice().sort((a,b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    wrap.innerHTML = sorted.map(item => {
      const tags = normalizeTags(item);
      return `
      <div class="timeline-item reveal visible">
        <div class="timeline-year">${esc(item.year || '')}</div>
        <div class="timeline-line"><span class="timeline-dot"></span><span class="timeline-bar"></span></div>
        <div class="timeline-content">
          <h3>${esc(I18n.pick(item.title))}</h3>
          <div class="place">${esc(I18n.pick(item.place))}</div>
          <p>${esc(I18n.pick(item.description))}</p>
          ${tags.length ? `<div class="timeline-tags">${tags.map(t => `<span class="tech-tag sm">${esc(t)}</span>`).join('')}</div>` : ''}
        </div>
      </div>`;
    }).join('');
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
