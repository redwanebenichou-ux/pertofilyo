(async function () {
  function esc(s){ return String(s ?? '').replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
  const clean = (v) => String(v ?? '').trim();
  async function load() {
    // Demo copy only when Supabase is unconfigured; a blank admin about
    // hides its text/stats instead of resurrecting sample content.
    let about = DB.isConfigured() ? {} : (window.DEFAULT_DATA.about || {});
    try { const a = await DB.getContent('about'); if (a) about = a; else if (DB.isConfigured()) about = {}; } catch(e){}
    const t = document.getElementById('aboutTitle');
    const s = document.getElementById('aboutSubtitle');
    const b = document.getElementById('aboutBody');
    const st = document.getElementById('aboutStats');
    const title = clean(I18n.pick(about.title));
    const subtitle = clean(I18n.pick(about.subtitle));
    const body = clean(I18n.pick(about.body));
    if (t) t.textContent = title || I18n.t('nav.about');
    if (s) { s.textContent = subtitle; s.hidden = !subtitle; }
    if (b) { b.textContent = body; b.hidden = !body; }
    const highlights = (Array.isArray(about.highlights) ? about.highlights : [])
      .map(h => ({ value: clean(h && h.value), label: clean(I18n.pick(h && h.label)) }))
      .filter(h => h.value && h.label && !(window.R1Empty && (R1Empty.isBlank(h.value) || R1Empty.isBlank(h.label))));
    if (st) {
      st.hidden = !highlights.length;
      st.innerHTML = highlights.map(h => `<div class="stat"><span class="num">${esc(h.value)}</span><span class="lbl">${esc(h.label)}</span></div>`).join('');
    }
  }
  document.addEventListener('app:ready', load);
  document.addEventListener('langchange', load);
})();
