/* Page: Experience / journey */
(function () {
  const esc = (s) => R1.esc(s);
  async function load() {
    let items = DB.isConfigured() ? [] : (window.DEFAULT_DATA.experiences || []);
    try {
      const e = await DB.getAll('experiences', { publishedOnly:true, orderBy:'sort_order', asc:true });
      if (Array.isArray(e)) items = e;
    } catch (err) {}
    items = items
      .map(item => ({ year: String(item.year || '').trim(), title: String(I18n.pick(item.title) || '').trim(), place: String(I18n.pick(item.place) || '').trim(), desc: String(I18n.pick(item.description) || '').trim() }))
      .filter(item => item.year || item.title || item.place || item.desc);
    const wrap = document.getElementById('experienceTimeline');
    if (!wrap) return;
    wrap.className = 'journey';
    wrap.innerHTML = '<span class="journey-progress"></span>' + items.map(item => `
      <article class="journey-item reveal visible">
        ${item.year ? `<div class="journey-year">${esc(item.year)}</div>` : ''}
        ${item.title ? `<h3>${esc(item.title)}</h3>` : ''}
        ${item.place ? `<div class="journey-place">${esc(item.place)}</div>` : ''}
        ${item.desc ? `<p>${esc(item.desc)}</p>` : ''}
      </article>`).join('');
    if (window.R1) { R1.setupJourneyProgress(); R1.refresh(); }
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
