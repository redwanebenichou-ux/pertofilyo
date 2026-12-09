(async function () {
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  async function load() {
    let items = window.DEFAULT_DATA.experiences;
    try { const e = await DB.getAll('experiences', { publishedOnly: true, orderBy: 'sort_order', asc: true }); if (e && e.length) items = e; } catch(e){}
    const wrap = document.getElementById('experienceTimeline');
    if (!wrap) return;
    wrap.innerHTML = items.map(item => `
      <div class="timeline-item reveal visible">
        <div class="timeline-year">${esc(item.year || '')}</div>
        <div class="timeline-line"><span class="timeline-dot"></span><span class="timeline-bar"></span></div>
        <div class="timeline-content">
          <h3>${esc(I18n.pick(item.title))}</h3>
          <div class="place">${esc(I18n.pick(item.place))}</div>
          <p>${esc(I18n.pick(item.description))}</p>
        </div>
      </div>`).join('');
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();