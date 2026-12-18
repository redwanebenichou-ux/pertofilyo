/* ==========================================
   R1Translate — automatic AR -> EN/FR translation
   Free MyMemory API (no key). Used by the admin
   dashboard to translate project content that the
   owner writes once in Arabic.
   - Chunks long text (<= 450 chars per request)
   - Caches results in localStorage (no repeat cost)
   - Never throws into the save flow (callers catch)
   Only PUBLIC project copy is sent here. Client data,
   finance and internal notes are never translated.
   ========================================== */
(function () {
  'use strict';

  const ENDPOINT = 'https://api.mymemory.translated.net/get';
  const MAX_CHUNK = 420;
  const CACHE_KEY = 'r1_tr_cache_v1';
  const CACHE_MAX = 600;

  function loadCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; }
    catch { return {}; }
  }
  function saveCache(cache) {
    try {
      const keys = Object.keys(cache);
      if (keys.length > CACHE_MAX) {
        keys.slice(0, keys.length - CACHE_MAX).forEach(k => delete cache[k]);
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch { /* quota — ignore */ }
  }
  function hash(s) {
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < s.length; i++) {
      h1 = Math.imul(h1 ^ s.charCodeAt(i), 2654435761) >>> 0;
      h2 = (h2 + s.charCodeAt(i) * (i + 7)) >>> 0;
    }
    return h1.toString(36) + '-' + h2.toString(36) + '-' + s.length.toString(36);
  }
  function cacheGet(from, to, text) {
    const c = loadCache();
    return c[`${from}|${to}|${hash(text)}`];
  }
  function cacheSet(from, to, text, out) {
    const c = loadCache();
    c[`${from}|${to}|${hash(text)}`] = out;
    saveCache(c);
  }

  function splitChunks(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    if (clean.length <= MAX_CHUNK) return [clean];
    const sentences = clean.split(/(?<=[.!?؟،؛:])\s+/);
    const chunks = [];
    let cur = '';
    for (const s of sentences) {
      const piece = s.length > MAX_CHUNK ? s.match(new RegExp('.{1,' + MAX_CHUNK + '}(\\s|$)', 'g')) : [s];
      for (const p of piece) {
        if ((cur + ' ' + p.trim()).trim().length <= MAX_CHUNK) {
          cur = (cur + ' ' + p.trim()).trim();
        } else {
          if (cur) chunks.push(cur);
          cur = p.trim().slice(0, MAX_CHUNK);
        }
      }
    }
    if (cur) chunks.push(cur);
    return chunks;
  }

  async function requestChunk(text, from, to, email, tries) {
    const url = ENDPOINT + '?' + new URLSearchParams({
      q: text,
      langpair: `${from}|${to}`,
      ...(email && /.+@.+\..+/.test(email) ? { de: email } : {})
    }).toString();
    let lastErr = null;
    for (let i = 0; i < (tries || 2); i++) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        if (data && data.responseData && data.responseData.translatedText) {
          const out = String(data.responseData.translatedText)
            .replace(/&#39;/g, "'").replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
          if (data.responseStatus && Number(data.responseStatus) >= 400) {
            throw new Error(data.responseDetails || 'Translation quota/service error');
          }
          return out;
        }
        throw new Error((data && data.responseDetails) || 'Empty translation response');
      } catch (e) {
        lastErr = e;
        await new Promise(r => setTimeout(r, 350 * (i + 1)));
      }
    }
    throw lastErr || new Error('Translation failed');
  }

  /** Translate a single string. Returns the translated text. Throws on failure. */
  async function translate(text, from, to, email) {
    const src = String(text || '').trim();
    if (!src) return '';
    const cached = cacheGet(from, to, src);
    if (cached) return cached;
    const chunks = splitChunks(src);
    const out = [];
    for (const c of chunks) {
      out.push(await requestChunk(c, from, to, email));
    }
    const joined = out.join(' ').trim();
    if (joined) cacheSet(from, to, src, joined);
    return joined;
  }

  /** Translate an array of short lines (features), preserving the line order. */
  async function translateLines(lines, from, to, email) {
    const out = [];
    for (const line of (lines || [])) {
      const t = String(line || '').trim();
      out.push(t ? await translate(t, from, to, email) : '');
    }
    return out;
  }

  window.R1Translate = { translate, translateLines, splitChunks };
})();
