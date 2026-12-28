/* ==========================================
   Supabase client + Data API
   ========================================== */
(function () {
  /* ---------- empty / placeholder rules (shared by every public page,
     the client portal and the admin shell) ----------
     Blank, whitespace-only, empty-array/object and placeholder values
     ( "#", example.*, your-..., placehold.*, dummy/sample URLs, bare
     social roots, all-zero phone numbers ) count as "not set": callers
     must hide the element instead of rendering a placeholder. */
  const PLACEHOLDER_RE = /(^|\b)(your[-_ ]|example\.(com|org|net)|placeholder|placehold\.|dummy|sample[-_ ]?(url|link|image)|lorem|paste_your|xxx+|todo\b|tbd\b|n\/a\b)/i;
  function cleanText(v) {
    if (v == null) return '';
    if (typeof v === 'string') return v.trim();
    if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
    if (Array.isArray(v)) return v.map(cleanText).filter(Boolean).join(' ');
    if (typeof v === 'object') return ['ar', 'en', 'fr'].map(k => cleanText(v[k])).filter(Boolean)[0] || '';
    return '';
  }
  function isBlank(v) {
    if (v == null) return true;
    if (Array.isArray(v)) return v.every(isBlank);
    if (typeof v === 'object') return Object.values(v).every(isBlank);
    const s = String(v).trim();
    return !s || s === '-' || s === '—' || s === '–' || /^(null|undefined)$/i.test(s);
  }
  function isPlaceholderUrl(u) {
    const s = String(u ?? '').trim();
    if (!s || s === '#' || /^#/.test(s) || /^javascript:/i.test(s)) return true;
    if (PLACEHOLDER_RE.test(s)) return true;
    if (/^https?:\/\/(www\.)?(facebook|instagram|linkedin|github|x|twitter|youtube|tiktok)\.com\/?$/i.test(s)) return true;
    if (/^https?:\/\/(www\.)?linkedin\.com\/in\/?$/i.test(s)) return true;
    if (/wa\.me\/0{6,}/.test(s) || /2130{9}/.test(s.replace(/\D/g, ''))) return true;
    if (/^(mailto|tel):\s*$/.test(s)) return true;
    return false;
  }
  // Returns the trimmed URL when it is a real, usable link, else ''.
  // opts: { image:true } also accepts data:image; relative paths and
  // mailto:/tel: are accepted unless opts.externalOnly is set.
  function realUrl(u, opts) {
    const s = String(u ?? '').trim();
    if (isPlaceholderUrl(s)) return '';
    if (/^data:image\//i.test(s)) return opts && opts.image ? s : '';
    if (/^https?:\/\//i.test(s)) return s;
    if (/^(mailto|tel):/i.test(s)) {
      if (opts && opts.externalOnly) return '';
      const rest = s.replace(/^(mailto|tel):/i, '').trim();
      if (!rest || PLACEHOLDER_RE.test(rest)) return '';
      if (/^tel:/i.test(s) && rest.replace(/\D/g, '').length < 7) return '';
      return s;
    }
    if (opts && opts.externalOnly) return '';
    if (/^(\/|\.\.?\/|assets\/|[\w-]+\.html(\?|#|$))/i.test(s)) return s;
    return '';
  }
  function realEmail(v) {
    const s = String(v ?? '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) || PLACEHOLDER_RE.test(s)) return '';
    return s;
  }
  window.R1Empty = { cleanText, isBlank, isPlaceholderUrl, realUrl, realEmail };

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
    _saveLocalTable(table, list) { this._lsSet("table_" + table, list); return list; },
    _newId() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ("local-" + Date.now() + "-" + Math.random().toString(36).slice(2,9)); },
    /* Remember the last time ANY content was saved so the public site can show it. */
    _touch() {
      const iso = new Date().toISOString();
      try { localStorage.setItem("r1_site_updated_at", iso); } catch {}
      // Admin writes also stamp the public settings row, so visitors on other
      // devices/browsers see the real last-updated date. Never called by the
      // public site: window.R1_ADMIN_WRITES is set only by the admin dashboard.
      if (this.enabled && window.R1_ADMIN_WRITES) {
        clearTimeout(this._touchTimer);
        this._touchTimer = setTimeout(async () => {
          try { await sb.from("settings").update({ updated_at: iso }).eq("id", 1); } catch (e) { console.warn('[DB] last-updated sync skipped:', e.message || e); }
        }, 350);
      }
    },
    getLastUpdated() {
      try { return localStorage.getItem("r1_site_updated_at") || null; } catch { return null; }
    },

    /* ---------- settings (single row) ---------- */
    // Demo defaults are only for the unconfigured local preview. Once
    // Supabase is configured, a blank admin field must stay blank (the
    // public site hides it) instead of resurrecting sample contact data.
    _structuralSettings(row) {
      const d = (window.DEFAULT_DATA && window.DEFAULT_DATA.settings) || {};
      return {
        accent_color: d.accent_color, theme_default: d.theme_default,
        default_currency: d.default_currency, invoice_prefix: d.invoice_prefix,
        ...(row || {})
      };
    },
    getCachedSettings() {
      const cached = this._lsGet("settings", null);
      if (cached) return cached;
      return this.enabled ? {} : ((window.DEFAULT_DATA && window.DEFAULT_DATA.settings) || {});
    },
    async getSettings() {
      if (this.enabled) {
        const { data, error } = await sb.from("settings").select("*").eq("id", 1).maybeSingle();
        if (!error && data) {
          const merged = this._structuralSettings(data);
          this._lsSet("settings", merged);
          return merged;
        }
        return this._lsGet("settings", null) || {};
      }
      return this._lsGet("settings", null) || window.DEFAULT_DATA.settings;
    },
    _droppedColumns: [],
    consumeDroppedColumns() { const out = [...new Set(this._droppedColumns || [])]; this._droppedColumns = []; return out; },
    _missingColumn(msg) {
      const m = String(msg || '').match(/column\s+\"?([a-z0-9_]+)\"?\s+does not exist/i) || String(msg || '').match(/Could not find the '([a-z0-9_]+)' column/i);
      return m ? m[1] : null;
    },
    async _retryWithoutMissingColumns(payload, run) {
      let p = { ...payload };
      const dropped = [];
      for (let i = 0; i < 16; i++) {
        const res = await run(p);
        if (!res.error) {
          if (dropped.length) {
            this._droppedColumns = [...(this._droppedColumns || []), ...dropped];
            try { window.dispatchEvent(new CustomEvent('r1:missing-columns', { detail: { columns: [...new Set(dropped)] } })); } catch {}
            return { ...res, droppedColumns: [...new Set(dropped)] };
          }
          return res;
        }
        const code = String(res.error.code || '');
        const col = this._missingColumn(res.error.message || '');
        // Only exact schema-cache / undefined-column errors may drop a field.
        // Constraint, RLS, type and network errors must fail loudly.
        if (!col || !(col in p) || (code && !['PGRST204','42703'].includes(code))) return res;
        dropped.push(col);
        console.warn(`[DB] Column ${col} missing; retrying without it. Run the Supabase migration.`);
        delete p[col];
      }
      return run(p);
    },
    async saveSettings(settings) {
      this._touch();
      if (!this.enabled) { const cur = this._lsGet("settings", window.DEFAULT_DATA.settings) || {}; const merged = { ...cur, ...settings }; this._lsSet("settings", merged); return merged; }
      const payload = { id: 1, ...settings, updated_at: new Date().toISOString() };
      const res = await this._retryWithoutMissingColumns(payload, (p) => sb.from("settings").upsert(p).select().single());
      if (res.error) throw res.error;
      return res.data;
    },
    async upsertSettings(settings) { return this.saveSettings(settings); },

    /* ---------- generic table helpers ---------- */
    _publicProjectColumns() {
      return [
        'id','slug','title','category','type','short_description','full_description',
        'problem','solution','role','result','features','tech_stack','image_url',
        'cover_images','cover_display_mode','logo','gallery','live_url','github_url',
        'download_url','video_url','sort_order','featured','published',
        'is_completed','project_type','created_at','updated_at',
        'case_year','case_platform','case_status','challenge_points','solution_images',
        'future_plans','showcase_screens','mockup_style','mockup_settings',
        'sections_config','sections_order','sections_visibility','gallery_items',
        'custom_links','app_store_url','play_store_url','figma_url','behance_url'
      ].join(',');
    },
    async getAll(table, { publishedOnly = true, completedOnly = false, orderBy = "sort_order", asc = true } = {}) {
      if (this.enabled) {
        const columns = table === 'projects' && publishedOnly ? this._publicProjectColumns() : '*';
        let q = sb.from(table).select(columns);
        if (publishedOnly) q = q.eq("published", true);
        if (completedOnly) q = q.eq("is_completed", true);
        if (orderBy) q = q.order(orderBy, { ascending: asc });
        let { data, error } = await q;
        // Before the is_completed migration runs, the column does not exist.
        // Retry without that filter so published projects stay visible (the
        // RLS policy is the second safety layer after the migration).
        if (error && completedOnly && this._missingColumn(error.message || '') === 'is_completed') {
          console.warn('[DB] is_completed column missing — run supabase/upgrade-projects.sql');
          let q2 = sb.from(table).select(columns);
          if (publishedOnly) q2 = q2.eq("published", true);
          if (orderBy) q2 = q2.order(orderBy, { ascending: asc });
          const r2 = await q2;
          data = r2.data; error = r2.error;
        }
        if (!error && data) return data;
        console.warn(`[DB] getAll ${table}:`, error);
        // Configured but unreadable/empty: show nothing, never demo rows.
        if (publishedOnly) return [];
        throw error;
      }
      return this._filterLocal(this._localTable(table), { publishedOnly, completedOnly });
    },
    // Local/demo fallback must respect the same visibility rules as RLS:
    // in-progress (is_completed = false) projects never appear publicly.
    _filterLocal(list, { publishedOnly, completedOnly }) {
      let out = Array.isArray(list) ? list.slice() : [];
      if (publishedOnly) out = out.filter(x => x && x.published !== false);
      if (completedOnly) out = out.filter(x => x && x.is_completed !== false);
      return out;
    },
    async insert(table, row) { return this.upsert(table, row); },
    async update(table, id, patch) {
      this._touch();
      if (!this.enabled) { const list=this._localTable(table); const idx=list.findIndex(x=>String(x.id)===String(id)); const row={ ...(idx>=0?list[idx]:{id}), ...patch, updated_at:new Date().toISOString() }; if(!('id' in row)||!row.id) row.id=id; if(idx>=0) list[idx]=row; else list.push(row); this._saveLocalTable(table,list); return row; }
      const payload = { ...patch, updated_at: new Date().toISOString() };
      const res = await this._retryWithoutMissingColumns(payload, (p) => sb.from(table).update(p).eq("id", id).select().single());
      if (res.error) throw res.error;
      return res.data;
    },
    async bulkUpdate(table, ids, patch) {
      if (!ids.length) return [];
      this._touch();
      if (!this.enabled) { const list= table==="messages" ? this._lsGet("messages",[]) : this._localTable(table); const out=list.map(x=> ids.some(i=>String(i)===String(x.id)) ? {...x,...patch, ...(table==="messages"?{}:{updated_at:new Date().toISOString()})} : x); if(table==="messages") this._lsSet("messages",out); else this._saveLocalTable(table,out); return out.filter(x=>ids.some(i=>String(i)===String(x.id))); }
      const withTs = table === "messages" ? { ...patch } : { ...patch, updated_at: new Date().toISOString() };
      const res = await this._retryWithoutMissingColumns(withTs, (p) => sb.from(table).update(p).in("id", ids).select());
      if (res.error) throw res.error;
      return res.data || [];
    },
    async bulkDelete(table, ids) {
      if (!ids.length) return true;
      this._touch();
      if (!this.enabled) { const src= table==="messages" ? this._lsGet("messages",[]) : this._localTable(table); const list=src.filter(x=>!ids.some(i=>String(i)===String(x.id))); if(table==="messages") this._lsSet("messages",list); else this._saveLocalTable(table,list); return true; }
      const { error } = await sb.from(table).delete().in("id", ids);
      if (error) throw error;
      return true;
    },

    async getBySlug(table, slug) {
      if (this.enabled) {
        const columns = table === 'projects' ? this._publicProjectColumns() : '*';
        const { data, error } = await sb.from(table).select(columns).eq("slug", slug).maybeSingle();
        if (!error && data) return data;
        return null;
      }
      const list = this._localTable(table);
      return list.find(x => x.slug === slug) || null;
    },

    async getById(table, id) {
      if (this.enabled) {
        const { data, error } = await sb.from(table).select("*").eq("id", id).maybeSingle();
        if (!error && data) return data;
        return null;
      }
      return this._localTable(table).find(x => String(x.id) === String(id)) || null;
    },

    async upsert(table, row) {
      this._touch();
      if (!this.enabled) { const list=this._localTable(table); const payload={...row, updated_at:new Date().toISOString()}; if(!payload.id) payload.id=this._newId(); const idx=list.findIndex(x=>String(x.id)===String(payload.id)); if(idx>=0) list[idx]={...list[idx],...payload}; else list.unshift(payload); this._saveLocalTable(table,list); return payload; }
      const payload = { ...row, updated_at: new Date().toISOString() };
      if (!payload.id) delete payload.id;
      const res = await this._retryWithoutMissingColumns(payload, (p) => sb.from(table).upsert(p).select().single());
      if (res.error) throw res.error;
      return res.data;
    },

    async remove(table, id) {
      this._touch();
      if (!this.enabled) { if(table==="messages"){ this._lsSet("messages", this._lsGet("messages",[]).filter(x=>String(x.id)!==String(id))); return true; } const list=this._localTable(table).filter(x=>String(x.id)!==String(id)); this._saveLocalTable(table,list); return true; }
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
        return null; // configured: no admin row = no content, not demo copy
      }
      const local = this._lsGet("content_" + key, null);
      return local || window.DEFAULT_DATA[key] || null;
    },
    async getSingleton(key) { return this.getContent(key); },
    async saveContent(key, value) {
      this._touch();
      if (!this.enabled) { const saved={key,...value,updated_at:new Date().toISOString()}; this._lsSet("content_"+key, saved); return saved; }
      const payload = { key, ...value, updated_at: new Date().toISOString() };
      const res = await this._retryWithoutMissingColumns(payload, (p) => sb.from("site_content").upsert(p).select().single());
      if (res.error) throw res.error;
      return res.data;
    },
    async upsertContent(payload) { return this.saveContent(payload.key, payload); },

    /* ---------- messages ---------- */
    async sendMessage(msg) {
      this._touch();
      if (this.enabled) {
        const payload = {
          name: msg.name,
          email: msg.email || "",
          phone: msg.phone || "",
          subject: msg.subject || "",
          message: msg.message,
          source: msg.source || "website",
          is_read: false,
        };
        // Anon may INSERT but not SELECT messages; requesting the row back
        // would make valid public submissions fail under RLS.
        const { error } = await sb.from("messages").insert(payload);
        if (error) throw error;
        return { ok: true };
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
      this._touch();
      if (!this.enabled) { const list=this._lsGet("messages",[]); const idx=list.findIndex(x=>String(x.id)===String(id)); if(idx>=0){ list[idx]={...list[idx],...patch}; this._lsSet("messages",list); return list[idx]; } return patch; }
      const { data, error } = await sb.from("messages").update(patch).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    async markMessageRead(id, isRead = true) { return this.updateMessage(id, { is_read: isRead }); },
    async deleteMessage(id) {
      this._touch();
      if (!this.enabled) { const list=this._lsGet("messages",[]).filter(x=>String(x.id)!==String(id)); this._lsSet("messages",list); return; }
      const { error } = await sb.from("messages").delete().eq("id", id);
      if (error) throw error;
    },

    /* ---------- storage ---------- */
    async listStorageFiles(folder = "") {
      if (!this.enabled) return [];
      const { data, error } = await sb.storage.from("portfolio").list(folder, { limit: 200, sortBy: { column: "created_at", order: "desc" } });
      if (error) throw error;
      return (data || []).filter(f => f.id);
    },
    async listAllStorageFiles() {
      // one level deep for known folders + root
      const folders = ["", "projects", "designs", "branding", "uploads"];
      const out = [];
      for (const f of folders) {
        try { const files = await this.listStorageFiles(f); files.forEach(x => out.push({ ...x, folder: f, path: f ? `${f}/${x.name}` : x.name })); } catch(e) { console.warn(e); }
      }
      return out;
    },
    async deleteStorageFile(path) {
      if (!this.enabled) throw new Error("لم يتم إعداد الاتصال بقاعدة البيانات.");
      const { error } = await sb.storage.from("portfolio").remove([path]);
      if (error) throw error;
      return true;
    },
    /* ---------- finance + client portal ---------- */
    async getInvoices() { return this.getAll("invoices", { publishedOnly: false, orderBy: "created_at", asc: false }); },
    async getPayments() { return this.getAll("payments", { publishedOnly: false, orderBy: "created_at", asc: false }); },
    async getPortalTokens() { return this.getAll("portal_tokens", { publishedOnly: false, orderBy: "created_at", asc: false }); },
    randomToken() {
      const bytes = new Uint8Array(32);
      if (!window.crypto || !crypto.getRandomValues) throw new Error('التوليد الآمن للرابط غير متاح. افتح لوحة التحكم عبر اتصال آمن HTTPS.');
      crypto.getRandomValues(bytes);
      return Array.from(bytes).map(b => b.toString(16).padStart(2,'0')).join('');
    },
    async hashToken(token) {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
      }
      throw new Error('التشفير الآمن للرابط غير متاح. افتح لوحة التحكم عبر اتصال آمن HTTPS.');
    },
    async getClientProject(token) {
      if (!this.enabled) return null; // local fallback handled by track.js via local tables
      const { data, error } = await sb.rpc("get_client_project", { p_token: token });
      if (error) throw error;
      return data || null;
    },
    async postClientMessage(token, kind, body) {
      if (!this.enabled) return null;
      const { data, error } = await sb.rpc("post_client_message", { p_token: token, p_kind: kind, p_body: body });
      if (error) throw error;
      return data || null;
    },
    async confirmDelivery(token) {
      if (!this.enabled) return false;
      const { data, error } = await sb.rpc("confirm_project_delivery", { p_token: token });
      if (error) throw error;
      return !!data;
    },
    /* ---------- simple client portal (track.html) ----------
       Read-only minimal payload: project summary, stages, latest update,
       and this project's visible invoices. The comprehensive workspace
       RPC/data remain available to admin/legacy flows, but the simplified
       client page never requests that broad payload. */
    async getClientPortal(token, pin) {
      if (!this.enabled) return null; // local fallback handled by track.js
      const { data, error } = await sb.rpc("get_client_portal", { p_token: token, p_pin: pin || null });
      if (error) throw error;
      return data || null;
    },
    /* ---------- client workspace (legacy/admin data) ----------
       get_client_workspace(token, pin) returns null for an invalid link,
       { pin_required:true, locked_until } when a PIN gate applies, or the
       legacy 9-section project object merged with role + workspace arrays.
       client_workspace_action(token, pin, action, payload) performs every
       client write; the server re-checks token, PIN and role per action. */
    async getClientWorkspace(token, pin) {
      if (!this.enabled) return null; // local fallback handled by track.js
      const { data, error } = await sb.rpc("get_client_workspace", { p_token: token, p_pin: pin || null });
      if (error) throw error;
      return data || null;
    },
    async clientWorkspaceAction(token, pin, action, payload) {
      if (!this.enabled) return null;
      const { data, error } = await sb.rpc("client_workspace_action", {
        p_token: token, p_pin: pin || null, p_action: action, p_payload: payload || {},
      });
      if (error) throw error;
      return data ?? null;
    },
    /* Private client files go through the `client-files` Edge Function,
       which validates token/PIN/role server-side and returns a short-lived
       signed URL for a PRIVATE bucket. Client files are never uploaded to
       the public `portfolio` bucket. If the function is not deployed yet
       this throws with code CLIENT_FILES_UNAVAILABLE so the UI can offer a
       link submission instead of silently falling back to public storage. */
    async _clientFilesInvoke(body) {
      if (!this.enabled || !sb.functions || !sb.functions.invoke) {
        const e = new Error("client-files function unavailable"); e.code = "CLIENT_FILES_UNAVAILABLE"; throw e;
      }
      const { data, error } = await sb.functions.invoke("client-files", { body });
      if (error) {
        const msg = String((error && error.message) || error || "");
        const status = error && error.context && error.context.status;
        if (status === 404 || /not found|failed to send|fetch/i.test(msg)) {
          const e = new Error("client-files function unavailable"); e.code = "CLIENT_FILES_UNAVAILABLE"; throw e;
        }
        throw error;
      }
      if (data && data.error) throw new Error(String(data.error));
      return data || {};
    },
    /* Returns { storage_path } after uploading via the signed URL. */
    async clientFileSignedUpload(token, pin, file, meta = {}) {
      const res = await this._clientFilesInvoke({
        action: "signed-upload", token, pin: pin || null,
        file_name: file.name, content_type: file.type || "application/octet-stream",
        size_bytes: file.size, category: meta.category || "client", purpose: meta.purpose || "file",
      });
      const signedUrl = res.signed_url || res.signedUrl || res.upload_url || res.url;
      const storagePath = res.storage_path || res.path;
      if (!signedUrl || !storagePath) {
        const e = new Error("client-files function unavailable"); e.code = "CLIENT_FILES_UNAVAILABLE"; throw e;
      }
      const put = await fetch(signedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" },
        body: file,
      });
      if (!put.ok) throw new Error("upload failed (" + put.status + ")");
      return { storage_path: storagePath };
    },
    /* Returns a short-lived signed download URL for a private file. */
    async clientFileSignedDownload(token, pin, fileRef = {}) {
      const res = await this._clientFilesInvoke({
        action: "signed-download", token, pin: pin || null,
        file_id: fileRef.file_id || fileRef.id || null,
        storage_path: fileRef.storage_path || null,
      });
      const url = res.signed_url || res.signedUrl || res.download_url || res.url;
      if (!url) {
        const e = new Error("client-files function unavailable"); e.code = "CLIENT_FILES_UNAVAILABLE"; throw e;
      }
      return url;
    },
    uploadFile(file, folder = "uploads") { return this.uploadImage(file, folder); },
    storagePublicUrl(path) {
      if (!this.enabled || !sb) return path;
      return sb.storage.from("portfolio").getPublicUrl(path).data.publicUrl;
    },
    async getSiteContentAll() {
      if (!this.enabled) { const keys=["about","hero","studio"]; const out=[]; keys.forEach(k=>{ const v=this._lsGet("content_"+k,null); if(v) out.push(v); }); return out; }
      const { data, error } = await sb.from("site_content").select("*");
      if (error) throw error;
      return data || [];
    },
    async uploadImage(file, folder = "uploads") {
      if (!this.enabled) { // local trial: return data URL so previews/db fields work without Storage
        return await new Promise((resolve,reject)=>{ const r=new FileReader(); r.onload=()=>resolve(r.result); r.onerror=()=>reject(r.error||new Error("تعذّرت قراءة الملف.")); r.readAsDataURL(file); });
      }
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 40);
      const path = `${folder}/${Date.now()}-${safe}`;
      const { error } = await sb.storage.from("portfolio").upload(path, file, { upsert: false, cacheControl: "3600" });
      if (error) {
        const msg = String(error.message || '');
        if (/bucket/i.test(msg) && /not found/i.test(msg)) {
          throw new Error('مساحة التخزين «portfolio» غير موجودة — نفّذ ملف supabase/setup.sql أو أنشئ المساحة من لوحة قاعدة البيانات.');
        }
        if (/row-level security|permission|unauthorized/i.test(msg)) {
          throw new Error('رُفض الرفع بسبب الصلاحيات — تأكد من تنفيذ سياسات التخزين في supabase/setup.sql وأنك مسجّل الدخول كمدير.');
        }
        throw error;
      }
      const { data } = sb.storage.from("portfolio").getPublicUrl(path);
      return data.publicUrl;
    },

    /* Shrink large photos in the browser before upload (faster site, smaller storage). */
    async compressImage(file, { maxDim = 1800, quality = 0.85 } = {}) {
      const type = file.type || '';
      if (!/^image\/(jpeg|png|webp)$/.test(type)) return file;      // gif/svg: keep as-is
      if (typeof file.size === 'number' && file.size < 350 * 1024) return file; // already small
      try {
        const bmp = await createImageBitmap(file);
        const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
        if (scale >= 1 && file.size < 1024 * 1024) return file;
        const w = Math.max(1, Math.round(bmp.width * scale));
        const h = Math.max(1, Math.round(bmp.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
        const outType = type === 'image/png' ? 'image/png' : 'image/webp';
        const blob = await new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new Error('فشل ضغط الصورة.')), outType, quality));
        if (!blob || blob.size >= file.size) return file;
        const name = file.name.replace(/\.[^.]+$/, '') + (outType === 'image/png' ? '.png' : '.webp');
        return new File([blob], name, { type: outType, lastModified: Date.now() });
      } catch { return file; }
    },

    /* ---------- auth ---------- */
    async signIn(email, password) {
      if (!this.enabled) throw new Error("لم يتم إعداد الاتصال بقاعدة البيانات.");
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
      out.download_url = window.R1Empty ? R1Empty.realUrl(out.download_url, { externalOnly: true }) : (out.download_url || '');
      out.video_url = window.R1Empty ? R1Empty.realUrl(out.video_url, { externalOnly: true }) : (out.video_url || '');
      out.live_url = window.R1Empty ? R1Empty.realUrl(out.live_url, { externalOnly: true }) : (out.live_url || '');
      out.github_url = window.R1Empty ? R1Empty.realUrl(out.github_url, { externalOnly: true }) : (out.github_url || '');
      // Blank category/type stay blank so the public site can hide the
      // pill instead of inventing a default the admin never chose.
      out.category = String(out.category || '').trim().toLowerCase();
      out.type = String(out.type || '').trim().toLowerCase();
      out.project_type = ['prototype', 'mvp', 'full'].includes(String(out.project_type || '').trim().toLowerCase())
        ? String(out.project_type).trim().toLowerCase() : '';
      out.published = out.published !== false;
      out.is_completed = out.is_completed === true;
      out.featured = !!out.featured;
      out.logo = window.R1Empty ? R1Empty.realUrl(out.logo, { image: true }) : (out.logo || '');
      out.cover_images = Array.isArray(out.cover_images) ? out.cover_images : [];
      out.cover_display_mode = out.cover_display_mode || 'auto';
      out.mockup_style = out.mockup_style || 'auto';
      out.showcase_screens = Array.isArray(out.showcase_screens) ? out.showcase_screens : [];
      out.client_name = out.client_name || '';
      out.client_email = out.client_email || '';
      out.client_phone = out.client_phone || '';
      out.company = out.company || '';
      out.budget = Number(out.budget || 0);
      out.currency = out.currency || 'DZD';
      out.status = out.status || 'inquiry';
      out.progress_percent = Math.max(0, Math.min(100, Number(out.progress_percent || 0)));
      out.preview_url = window.R1Empty ? R1Empty.realUrl(out.preview_url, { externalOnly: true }) : (out.preview_url || '');
      out.start_date = out.start_date || '';
      out.deadline = out.deadline || '';
      out.internal_notes = out.internal_notes || '';
      out.milestones = Array.isArray(out.milestones) ? out.milestones : [];
      const yearNum = Number(out.case_year);
      out.case_year = out.case_year === null || out.case_year === undefined || out.case_year === '' || !Number.isFinite(yearNum) ? null : yearNum;
      out.case_platform = ['web','mobile','desktop','saas'].includes(out.case_platform) ? out.case_platform : '';
      out.case_status = ['live','in_development','prototype'].includes(out.case_status) ? out.case_status : '';
      out.challenge_points = out.challenge_points || { ar: [], en: [], fr: [] };
      out.solution_images = Array.isArray(out.solution_images) ? out.solution_images : [];
      out.future_plans = out.future_plans || { ar: '', en: '', fr: '' };
      // Portfolio v2 optional structured fields (empty by default; never invented)
      out.mockup_settings = (out.mockup_settings && typeof out.mockup_settings === 'object' && !Array.isArray(out.mockup_settings)) ? out.mockup_settings : {};
      out.sections_config = Array.isArray(out.sections_config) ? out.sections_config : [];
      out.sections_order = Array.isArray(out.sections_order) ? out.sections_order : [];
      out.sections_visibility = (out.sections_visibility && typeof out.sections_visibility === 'object' && !Array.isArray(out.sections_visibility)) ? out.sections_visibility : {};
      out.gallery_items = Array.isArray(out.gallery_items) ? out.gallery_items : [];
      out.custom_links = Array.isArray(out.custom_links) ? out.custom_links : [];
      out.app_store_url = window.R1Empty ? R1Empty.realUrl(out.app_store_url, { externalOnly: true }) : (out.app_store_url || '');
      out.play_store_url = window.R1Empty ? R1Empty.realUrl(out.play_store_url, { externalOnly: true }) : (out.play_store_url || '');
      out.figma_url = window.R1Empty ? R1Empty.realUrl(out.figma_url, { externalOnly: true }) : (out.figma_url || '');
      out.behance_url = window.R1Empty ? R1Empty.realUrl(out.behance_url, { externalOnly: true }) : (out.behance_url || '');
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

