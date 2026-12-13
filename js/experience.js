/* Page: Experience / journey */
(function () {
  const esc = (s) => R1.esc(s);
  async function load() {
    let items = window.DEFAULT_DATA.experiences || [];
    try {
      const e = await DB.getAll('experiences', { publishedOnly:true, orderBy:'sort_order', asc:true });
      if (e && e.length) items = e;
    } catch (err) {}
    const wrap = document.getElementById('experienceTimeline');
    if (!wrap) return;
    wrap.className = 'journey';
    wrap.innerHTML = '<span class="journey-progress"></span>' + items.map(item => `
      <article class="journey-item reveal visible">
        <div class="journey-year">${esc(item.year || '')}</div>
        <h3>${esc(I18n.pick(item.title))}</h3>
        <div class="journey-place">${esc(I18n.pick(item.place))}</div>
        <p>${esc(I18n.pick(item.description))}</p>
      </article>`).join('');
    if (window.R1) { R1.setupJourneyProgress(); R1.refresh(); }
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
