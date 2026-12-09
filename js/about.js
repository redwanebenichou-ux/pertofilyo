(async function () {
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  async function load() {
    let about = window.DEFAULT_DATA.about;
    try { const a = await DB.getContent('about'); if (a) about = a; } catch(e){}
    const t = document.getElementById('aboutTitle');
    const s = document.getElementById('aboutSubtitle');
    const b = document.getElementById('aboutBody');
    const st = document.getElementById('aboutStats');
    if (t) t.textContent = I18n.pick(about.title) || I18n.t('nav.about');
    if (s) s.textContent = I18n.pick(about.subtitle) || '';
    if (b) b.textContent = I18n.pick(about.body) || '';
    if (st && about.highlights) {
      st.innerHTML = about.highlights.map(h => `<div class="stat"><span class="num">${esc(h.value)}</span><span class="lbl">${esc(I18n.pick(h.label))}</span></div>`).join('');
    }
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
