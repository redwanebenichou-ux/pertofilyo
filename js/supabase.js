/* ==========================================
   Supabase client + Data API
   ========================================== */
(function () {
  const CFG = window.APP_CONFIG || {};
  const hasConfig =
    CFG.SUPABASE_URL &&
    CFG.SUPABASE_ANON_KEY &&
    !CFG.SUPABASE_URL.includes("PASTE_YOUR_") &&
    !CFG.SUPABASE_ANON_KEY.includes("PASTE_YOUR_");

  let sb = null;
  if (hasConfig && window.supabase && window.supabase.createClient) {
    sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  }

  const DB = {
    client: sb,
    enabled: !!sb,
    isConfigured() { return !!sb; },

    /* ---------- helpers ---------- */
    _lsKey(key) { return "r1_" + key; },
    _lsGet(key, fallback = null) {
      try { const v = localStorage.getItem(this._lsKey(key)); return v ? JSON.parse(v) : fallback; }
      catch { return fallback; }
    },
    _lsSet(key, val) { try { localStorage.setItem(this._lsKey(key), JSON.stringify(val)); } catch {} },

    /* ---------- settings (single row) ---------- */
    async getSettings() {
      if (this.enabled) {
        const { data, error } = await sb.from("settings").select("*").eq("id", 1).maybeSingle();
        if (!error && data) return { ...window.DEFAULT_DATA.settings, ...data };
      }
      return this._lsGet("settings", null) || window.DEFAULT_DATA.settings;
    },
    async saveSettings(settings) {
      if (!this.enabled) throw new Error("Supabase not configured");
      const payload = { id: 1, ...settings, updated_at: new Date().toISOString() };
      let res = await sb.from("settings").upsert(payload).select().single();
      if (res.error && /cv_url/.test(res.error.message || '')) {
        // Migration not run yet: keep existing settings save working.
        console.warn('[DB] settings.cv_url column missing; run supabase/setup.sql migration. Saving without cv_url.');
        const { cv_url, ...rest } = payload;
        res = await sb.from("settings").upsert(rest).select().single();
      }
      if (res.error) throw res.error;
      return res.data;
    },
    async upsertSettings(settings) { return this.saveSettings(settings); },

    /* ---------- generic table helpers ---------- */
    async getAll(table, { publishedOnly = true, orderBy = "sort_order", asc = true } = {}) {
      if (this.enabled) {
        let q = sb.from(table).select("*");
        if (publishedOnly) q = q.eq("published", true);
        if (orderBy) q = q.order(orderBy, { ascending: asc });
        const { data, error } = await q;
        if (!error && data) return data;
        console.warn(`[DB] getAll ${table}:`, error);
        if (publishedOnly) return this._localTable(table);
        throw error;
      }
      return this._localTable(table);
    },
    async insert(table, row) { return this.upsert(table, row); },
    async update(table, id, patch) {
      if (!this.enabled) throw new Error("Supabase not configured");
      const payload = { ...patch, updated_at: new Date().toISOString() };
      let res = await sb.from(table).update(payload).eq("id", id).select().single();
      if (res.error && /(download_url|video_url)/.test(res.error.message || '')) {
        console.warn('[DB] projects download/video columns missing; run supabase/setup.sql migration. Saving without them.');
        const { download_url, video_url, ...rest } = payload;
        res = await sb.from(table).update(rest).eq("id", id).select().single();
      }
      if (res.error) throw res.error;
      return res.data;
    },

    async getBySlug(table, slug) {
      if (this.enabled) {
        const { data, error } = await sb.from(table).select("*").eq("slug", slug).maybeSingle();
        if (!error && data) return data;
      }
      const list = this._localTable(table);
      return list.find(x => x.slug === slug) || null;
    },

    async getById(table, id) {
      if (this.enabled) {
        const { data, error } = await sb.from(table).select("*").eq("id", id).maybeSingle();
        if (!error && data) return data;
      }
      return this._localTable(table).find(x => String(x.id) === String(id)) || null;
    },

    async upsert(table, row) {
      if (!this.enabled) throw new Error("Supabase not configured");
      const payload = { ...row, updated_at: new Date().toISOString() };
      if (!payload.id) delete payload.id;
      let res = await sb.from(table).upsert(payload).select().single();
      if (res.error && /(download_url|video_url)/.test(res.error.message || '')) {
        console.warn('[DB] projects download/video columns missing; run supabase/setup.sql migration. Saving without them.');
        const { download_url, video_url, ...rest } = payload;
        res = await sb.from(table).upsert(rest).select().single();
      }
      if (res.error) throw res.error;
      return res.data;
    },

    async remove(table, id) {
      if (!this.enabled) throw new Error("Supabase not configured");
      const { error } = await sb.from(table).delete().eq("id", id);
      if (error) throw error;
      return true;
    },

    /* ---------- content (about page single row) ---------- */
    async getContent(key) {
      if (this.enabled) {
        const { data, error } = await sb.from("site_content").select("*").eq("key", key).maybeSingle();
        if (!error && data) {
          if (data.value) return data.value;
          return data;
        }
      }
      const local = this._lsGet("content_" + key, null);
      return local || window.DEFAULT_DATA[key] || null;
    },
    async getSingleton(key) { return this.getContent(key); },
    async saveContent(key, value) {
      if (!this.enabled) throw new Error("Supabase not configured");
      const payload = { key, ...value, updated_at: new Date().toISOString() };
      const { data, error } = await sb.from("site_content").upsert(payload).select().single();
      if (error) throw error;
      return data;
    },
    async upsertContent(payload) { return this.saveContent(payload.key, payload); },

    /* ---------- messages ---------- */
    async sendMessage(msg) {
      if (this.enabled) {
        const payload = {
          name: msg.name,
          email: msg.email || "",
          phone: msg.phone || "",
          subject: msg.subject || "",
          message: msg.message,
          source: msg.source || "website",
          is_read: false,
          created_at: new Date().toISOString()
        };
        const { data, error } = await sb.from("messages").insert(payload).select().single();
        if (error) throw error;
        return data;
      }
      // fallback: store locally so the form still "works" during local preview
      const list = this._lsGet("messages", []);
      list.unshift({ id: Date.now(), ...msg, is_read: false, created_at: new Date().toISOString() });
      this._lsSet("messages", list);
      return { ok: true, local: true };
    },
    async getMessages() {
      if (!this.enabled) return this._lsGet("messages", []);
      const { data, error } = await sb.from("messages").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    async updateMessage(id, patch) {
      if (!this.enabled) throw new Error("Supabase not configured");
      const { data, error } = await sb.from("messages").update(patch).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    async markMessageRead(id, isRead = true) { return this.updateMessage(id, { is_read: isRead }); },
    async deleteMessage(id) {
      if (!this.enabled) throw new Error("Supabase not configured");
      const { error } = await sb.from("messages").delete().eq("id", id);
      if (error) throw error;
    },

    /* ---------- storage ---------- */
    async uploadImage(file, folder = "uploads") {
      if (!this.enabled) throw new Error("Supabase not configured");
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 40);
      const path = `${folder}/${Date.now()}-${safe}`;
      const { error } = await sb.storage.from("portfolio").upload(path, file, { upsert: false, cacheControl: "3600" });
      if (error) throw error;
      const { data } = sb.storage.from("portfolio").getPublicUrl(path);
      return data.publicUrl;
    },

    /* ---------- auth ---------- */
    async signIn(email, password) {
      if (!this.enabled) throw new Error("Supabase not configured");
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data;
    },
    async signOut() { if (this.enabled) await sb.auth.signOut(); },
    async getSession() {
      if (!this.enabled) return { data: { session: null } };
      return await sb.auth.getSession();
    },
    async getUser() {
      if (!this.enabled) return { data: { user: null } };
      return await sb.auth.getUser();
    },
    onAuthStateChange(cb) { if (this.enabled) return sb.auth.onAuthStateChange(cb); return { data: { subscription: { unsubscribe(){} } } }; },
    onAuthChange(cb) { return this.onAuthStateChange(cb); },

    /* ---------- local fallback ---------- */
    _localTable(table) {
      const map = {
        projects: window.DEFAULT_DATA.projects,
        services: window.DEFAULT_DATA.services,
        technologies: window.DEFAULT_DATA.technologies,
        experiences: window.DEFAULT_DATA.experiences,
      designs: (window.DEFAULT_DATA && window.DEFAULT_DATA.designs) || []
      };
      const base = map[table] || [];
      const local = this._lsGet("table_" + table, null);
      return local || base;
    },

    normalizeProject(p) {
      if (!p) return p;
      const out = { ...p };
      out.image = out.image || out.image_url || out.cover_image || '';
      out.image_url = out.image_url || out.image || '';
      out.summary = out.summary || out.short_description || out.description || {en:'',fr:'',ar:''};
      out.short_description = out.short_description || out.summary || {en:'',fr:'',ar:''};
      out.full_description = out.full_description || out.long_description || out.description || out.summary || {en:'',fr:'',ar:''};
      out.tech = Array.isArray(out.tech) ? out.tech : (Array.isArray(out.tech_stack) ? out.tech_stack : (typeof out.tech_stack === 'string' ? out.tech_stack.split(',').map(s=>s.trim()).filter(Boolean) : []));
      out.tech_stack = Array.isArray(out.tech_stack) ? out.tech_stack : out.tech;
      if (Array.isArray(out.features)) { /* ok */ }
      else if (out.features && typeof out.features === 'object' && !Array.isArray(out.features)) { /* multilingual */ }
      else if (typeof out.features === 'string') { out.features = out.features.split('\n').map(s=>s.trim()).filter(Boolean); }
      else { out.features = []; }
      out.results = out.results || out.result || {en:'',fr:'',ar:''};
      out.result = out.result || out.results;
      out.problem = out.problem || {en:'',fr:'',ar:''};
      out.solution = out.solution || {en:'',fr:'',ar:''};
      out.role = out.role || {en:'',fr:'',ar:''};
      out.download_url = out.download_url || '';
      out.video_url = out.video_url || '';
      out.live_url = out.live_url || '';
      out.github_url = out.github_url || '';
      out.category = out.category || 'web';
    out.type = out.type || (out.category === 'mobile' ? 'mobile' : 'web');
      out.published = out.published !== false;
      out.featured = !!out.featured;
      return out;
    },
    normalizeProjects(list){ return (list||[]).map(p => this.normalizeProject(p)); },
  };

  // Wrap project-returning methods to normalize shape for public pages
  const _getAll = DB.getAll.bind(DB);
  DB.getAll = async function(table, opts) {
    const res = await _getAll(table, opts);
    if (table === 'projects') return DB.normalizeProjects(res);
    return res;
  };
  const _getBySlug = DB.getBySlug ? DB.getBySlug.bind(DB) : null;
  if (_getBySlug) {
    DB.getBySlug = async function(table, slug) {
      const res = await _getBySlug(table, slug);
      if (table === 'projects') return res ? DB.normalizeProject(res) : res;
      return res;
    };
  }
  const _getById = DB.getById ? DB.getById.bind(DB) : null;
  if (_getById) {
    DB.getById = async function(table, id) {
      const res = await _getById(table, id);
      if (table === 'projects') return res ? DB.normalizeProject(res) : res;
      return res;
    };
  }

  window.DB = DB;
})();

