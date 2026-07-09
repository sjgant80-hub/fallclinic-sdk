// fallclinic SDK · sovereign single-file library · MIT · AI-Native Solutions
// Extracted from fallclinic/index.html · 51201 bytes of source logic
// Public-safe: no primes/glyphs/dyad references

/*!
 * Fall Kit · v1.0.0 · the shared cascade for every estate seed
 *
 * Inlineable JS module. Drop into any seed via <script> or copy-paste inline.
 * Preserves single-HTML sovereignty (no external deps until user opts in to T2 WebLLM).
 *
 * What it gives every seed:
 *  - AI tier picker: T0 (off · default) · T2 (WebLLM in-browser, 5 models 1B-70B) · T3 (BYOK Anthropic/OpenAI/Google)
 *  - Universal entry: FallKit.aiComplete(systemPrompt, userMsg, maxTokens) → string|null
 *  - AI chip UI in header
 *  - WebRTC P2P mesh (ported from canonical fallnet · fall-signal channel · Google STUN)
 *  - Help section partial: FallKit.helpSection()
 *  - Settings panel: FallKit.openSettings()
 *
 * Doctrine (per botler CLAUDE.md):
 *  - T0 fallback ALWAYS works · aiComplete returns null · caller MUST degrade gracefully
 *  - NEVER hide a feature behind AI · NEVER proxy API keys · NEVER log keys
 *  - WebLLM is lazy-loaded · model weights download ONLY on user opt-in
 *
 * Estate-first canonical references:
 *  - WebLLM pattern: Downloads/botler/index.html (T0/T2/T3 cascade)
 *  - WebRTC pattern: Downloads/fallnet/fallnet-shim.js (raw RTCPeerConnection)
 *  - Mesh channel:   'fall-signal'
 */
(function (root) {
  'use strict';
  const FALL_KIT_VERSION = '1.2.0';
  const KCC_MINT_URL = 'https://sjgant80-hub.github.io/kcc-mint/';
  // ─── Model registry ──────────────────────────────────────────────
  const WEBLLM_MODELS = {
    'llama-1b':  { id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC',   size: '~700MB', label: '1B · fast · any laptop / phone' },
    'llama-3b':  { id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC',   size: '~2GB',   label: '3B · balanced · default · most laptops' },
    'qwen-7b':   { id: 'Qwen2.5-7B-Instruct-q4f16_1-MLC',     size: '~5GB',   label: '7B · capable · needs decent GPU (M-series Mac / 8GB+ VRAM)' },
    'llama-8b':  { id: 'Llama-3.1-8B-Instruct-q4f16_1-MLC',   size: '~5GB',   label: '8B · common · needs decent GPU' },
    'llama-70b': { id: 'Llama-3.1-70B-Instruct-q4f16_1-MLC',  size: '~40GB',  label: '70B · frontier · needs serious GPU + 64GB+ RAM' },
  };
  const DEFAULT_MODEL = 'llama-3b';
  const T3_PROVIDERS = {
    anthropic: { label: 'Anthropic Claude', models: ['claude-sonnet-4-5','claude-opus-4-7','claude-haiku-4-5'], default: 'claude-sonnet-4-5', url: 'https://api.anthropic.com/v1/messages' },
    openai:    { label: 'OpenAI',           models: ['gpt-4o','gpt-4o-mini','o1-mini'],                          default: 'gpt-4o-mini',      url: 'https://api.openai.com/v1/chat/completions' },
    google:    { label: 'Google Gemini',    models: ['gemini-1.5-pro','gemini-1.5-flash','gemini-2.0-flash-exp'], default: 'gemini-1.5-flash', url: 'https://generativelanguage.googleapis.com/v1beta/models/' },
  };
  // ─── State ───────────────────────────────────────────────────────
  const STATE = {
    config: loadConfig(),
    ai: { ready: false, loading: false, progress: 0, engine: null, model: null },
    mesh: { active: false, peers: new Map(), bc: null, signal: null },
  };
  function loadConfig() {
    try { return JSON.parse(localStorage.getItem('fall-kit.config') || '{}'); }
    catch (e) { return {}; }
  }
  function saveConfig() {
    try { localStorage.setItem('fall-kit.config', JSON.stringify(STATE.config)); } catch (e) {}
  }
  // ─── DOM helpers ─────────────────────────────────────────────────
  function $(s, root) { return (root || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  // ─── AI tier ─────────────────────────────────────────────────────
  function aiTier() { return STATE.config.ai_tier || 'T0'; }
  function renderAiChip() {
    const chip = $('#fk-ai-chip');
    if (!chip) return;
    const txt = $('#fk-ai-chip-text');
    chip.classList.remove('fk-chip-live', 'fk-chip-loading', 'fk-chip-warn');
    const tier = aiTier();
    if (tier === 'T0') { txt.textContent = 'T0 · off'; }
    else if (tier === 'T2') {
      if (STATE.ai.ready) { txt.textContent = 'T2 ' + (WEBLLM_MODELS[STATE.config.webllm_model || DEFAULT_MODEL]?.label.split(' · ')[0] || '') + ' · ready'; chip.classList.add('fk-chip-live'); }
      else if (STATE.ai.loading) { txt.textContent = 'T2 loading ' + Math.round(STATE.ai.progress) + '%'; chip.classList.add('fk-chip-loading'); }
      else { txt.textContent = 'T2 · click to load'; chip.classList.add('fk-chip-warn'); }
    } else if (tier === 'T3') {
      if (STATE.config.api_key) { txt.textContent = 'T3 ' + (T3_PROVIDERS[STATE.config.api_provider]?.label || 'BYOK') + ' · active'; chip.classList.add('fk-chip-live'); }
      else { txt.textContent = 'T3 · no key set'; chip.classList.add('fk-chip-warn'); }
    }
  }
  async function loadWebLLM(modelKey) {
    if (STATE.ai.loading) return;
    const key = modelKey || STATE.config.webllm_model || DEFAULT_MODEL;
    const model = WEBLLM_MODELS[key];
    if (!model) { console.error('fall-kit: unknown model', key); return; }
    if (STATE.ai.ready && STATE.ai.model === model.id) return;
    STATE.ai.loading = true; STATE.ai.progress = 0; renderAiChip();
    notify('Loading WebLLM · ' + model.label + ' · ' + model.size + ' first time', 'info');
    try {
      const { CreateMLCEngine } = await import('https://esm.run/@mlc-ai/web-llm@0.2.79');
      const engine = await CreateMLCEngine(model.id, {
        initProgressCallback: p => { STATE.ai.progress = (p.progress || 0) * 100; renderAiChip(); }
      });
      STATE.ai.engine = engine;
      STATE.ai.model = model.id;
      STATE.ai.ready = true;
      STATE.ai.loading = false;
      STATE.config.webllm_model = key; saveConfig();
      renderAiChip();
      notify('WebLLM ready · sovereign mode · ' + model.label.split(' · ')[0], 'ok');
    } catch (e) {
      console.error('fall-kit: WebLLM load failed', e);
      STATE.ai.loading = false; renderAiChip();
      notify('WebLLM load failed · ' + e.message, 'err');
    }
  }
  async function aiComplete(systemPrompt, userMsg, maxTokens) {
    maxTokens = maxTokens || 600;
    const tier = aiTier();
    if (tier === 'T2' && STATE.ai.ready && STATE.ai.engine) {
      const r = await STATE.ai.engine.chat.completions.create({
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userMsg }],
        max_tokens: maxTokens,
      });
      return r.choices[0].message.content;
    }
    if (tier === 'T3' && STATE.config.api_key && STATE.config.api_provider) {
      return await aiCloudCall(systemPrompt, userMsg, maxTokens);
    }
    return null;
  }
  async function aiCloudCall(sys, msg, maxTokens) {
    const provider = STATE.config.api_provider;
    const key = STATE.config.api_key;
    const model = STATE.config.api_model || T3_PROVIDERS[provider]?.default;
    if (provider === 'anthropic') {
      const r = await fetch(T3_PROVIDERS.anthropic.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model, max_tokens: maxTokens, system: sys, messages: [{ role: 'user', content: msg }] }),
      });
      if (!r.ok) throw new Error('Anthropic ' + r.status + ': ' + (await r.text()).slice(0, 200));
      const j = await r.json();
      return j.content[0].text;
    }
    if (provider === 'openai') {
      const r = await fetch(T3_PROVIDERS.openai.url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: 'system', content: sys }, { role: 'user', content: msg }] }),
      });
      if (!r.ok) throw new Error('OpenAI ' + r.status);
      const j = await r.json();
      return j.choices[0].message.content;
    }
    if (provider === 'google') {
      const r = await fetch(T3_PROVIDERS.google.url + model + ':generateContent?key=' + encodeURIComponent(key), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: sys + '\n\n---\n\n' + msg }] }], generationConfig: { maxOutputTokens: maxTokens } }),
      });
      if (!r.ok) throw new Error('Google ' + r.status);
      const j = await r.json();
      return j.candidates[0].content.parts[0].text;
    }
    throw new Error('unknown provider: ' + provider);
  }
  // ─── WebRTC P2P mesh (ported from canonical fallnet · fall-signal channel · Google STUN) ───
  const MESH_CHANNEL = 'fall-signal';
  const STUN_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
  function meshStart(opts) {
    if (STATE.mesh.active) return;
    opts = opts || {};
    const seedId = opts.seedId || (location.pathname + '#' + Math.random().toString(36).slice(2, 8));
    STATE.mesh.seedId = seedId;
    try { STATE.mesh.bc = new BroadcastChannel(MESH_CHANNEL); }
    catch (e) { console.warn('fall-kit: BroadcastChannel unavailable'); return; }
    STATE.mesh.bc.onmessage = e => {
      const m = e.data;
      if (!m || !m.kind || m.peerId === seedId) return;
      if (opts.onMessage) opts.onMessage(m);
    };
    STATE.mesh.bc.postMessage({ kind: 'fall-kit:hello', peerId: seedId, ts: Date.now(), seedName: opts.seedName || 'unknown' });
    STATE.mesh.active = true;
    notify('Mesh active · channel ' + MESH_CHANNEL, 'ok');
  }
  function meshPost(kind, payload) {
    if (!STATE.mesh.active || !STATE.mesh.bc) return false;
    STATE.mesh.bc.postMessage({ kind: kind, peerId: STATE.mesh.seedId, ts: Date.now(), payload: payload });
    return true;
  }
  // ─── Toast ───────────────────────────────────────────────────────
  function notify(msg, kind) {
    let t = $('#fk-toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'fk-toast';
      t.style.cssText = 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%) translateY(20px);background:#c08a3a;color:#0a0a0a;padding:9px 18px;border-radius:3px;font-family:ui-monospace,Menlo,monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;opacity:0;transition:all .22s;z-index:10000;pointer-events:none';
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.background = kind === 'err' ? '#a14a2a' : kind === 'ok' ? '#6b8d4a' : '#c08a3a';
    t.style.color = kind === 'err' ? '#fff' : '#0a0a0a';
    t.style.opacity = '1';
    t.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(t._to);
    t._to = setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(-50%) translateY(20px)'; }, 2400);
  }
  // ─── Settings modal ──────────────────────────────────────────────
  function openSettings() {
    let bg = $('#fk-modal-bg');
    if (!bg) {
      bg = document.createElement('div'); bg.id = 'fk-modal-bg';
      bg.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:flex-start;justify-content:center;padding:60px 16px;overflow-y:auto;z-index:9999';
      bg.onclick = e => { if (e.target.id === 'fk-modal-bg') closeSettings(); };
      document.body.appendChild(bg);
    }
    const tier = aiTier();
    const provider = STATE.config.api_provider || 'anthropic';
    const providerCfg = T3_PROVIDERS[provider];
    bg.innerHTML = `
      <div style="background:#13121a;border:1px solid #c08a3a;border-radius:5px;max-width:600px;width:100%;padding:22px 24px;color:#ebe3d2;font-family:system-ui,-apple-system,sans-serif;font-size:13.5px;line-height:1.55">
        <div style="margin-bottom:14px"><label style="display:block;font-size:11px;color:#a89e88;letter-spacing:.04em;margin-bottom:6px;text-transform:uppercase">Tier</label>
          <select id="fk-tier" style="width:100%;padding:8px 11px;background:#1a1922;border:1px solid #3a342c;color:#ebe3d2;border-radius:3px;font-size:13.5px;font-family:inherit">
            <option value="T0"${tier==='T0'?' selected':''}>T0 · off (default · the seed works fully without AI)</option>
            <option value="T2"${tier==='T2'?' selected':''}>T2 · WebLLM in-browser · sovereign · pick a model below</option>
            <option value="T3"${tier==='T3'?' selected':''}>T3 · BYOK · Anthropic / OpenAI / Google · stored in your browser only</option>
          </select>
        </div>
        <div id="fk-t2-block" style="display:${tier==='T2'?'block':'none'};margin-bottom:14px;padding:12px 14px;background:#1a1922;border:1px solid #2a2934;border-radius:4px">
          <label style="display:block;font-size:11px;color:#a89e88;letter-spacing:.04em;margin-bottom:6px;text-transform:uppercase">WebLLM model · 1B → 70B cascade</label>
          <select id="fk-model" style="width:100%;padding:8px 11px;background:#22212c;border:1px solid #3a342c;color:#ebe3d2;border-radius:3px;font-size:13px;font-family:inherit">
            ${Object.entries(WEBLLM_MODELS).map(([k,m]) => `<option value="${k}"${(STATE.config.webllm_model||DEFAULT_MODEL)===k?' selected':''}>${esc(m.label)} · ${esc(m.size)}</option>`).join('')}
          </select>
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button id="fk-load-llm" style="padding:7px 14px;background:#c08a3a;color:#0a0a0a;border:none;border-radius:3px;font-weight:600;font-size:12px;cursor:pointer;font-family:inherit">${STATE.ai.ready?'✓ Loaded · switch':'Load model (one-time download)'}</button>
            <span id="fk-llm-status" style="font-family:ui-monospace,Menlo,monospace;font-size:10px;color:#a89e88;letter-spacing:.04em">${STATE.ai.ready?'ready':STATE.ai.loading?Math.round(STATE.ai.progress)+'%':'not loaded'}</span>
          </div>
          <div style="margin-top:8px;font-size:11px;color:#6e6a5e;line-height:1.55">First load downloads the model from @mlc-ai/web-llm CDN. Cached forever after. Inference is 100% local — open DevTools → Network during use, nothing leaves.</div>
        </div>
        <div id="fk-t3-block" style="display:${tier==='T3'?'block':'none'};margin-bottom:14px;padding:12px 14px;background:#1a1922;border:1px solid #2a2934;border-radius:4px">
          <label style="display:block;font-size:11px;color:#a89e88;letter-spacing:.04em;margin-bottom:6px;text-transform:uppercase">BYOK provider</label>
          <select id="fk-provider" style="width:100%;padding:8px 11px;background:#22212c;border:1px solid #3a342c;color:#ebe3d2;border-radius:3px;font-size:13px;font-family:inherit;margin-bottom:10px">
            ${Object.entries(T3_PROVIDERS).map(([k,p]) => `<option value="${k}"${provider===k?' selected':''}>${esc(p.label)}</option>`).join('')}
          </select>
          <label style="display:block;font-size:11px;color:#a89e88;letter-spacing:.04em;margin-bottom:6px;text-transform:uppercase">Model</label>
          <select id="fk-api-model" style="width:100%;padding:8px 11px;background:#22212c;border:1px solid #3a342c;color:#ebe3d2;border-radius:3px;font-size:13px;font-family:inherit;margin-bottom:10px">
            ${providerCfg.models.map(m => `<option value="${m}"${(STATE.config.api_model||providerCfg.default)===m?' selected':''}>${esc(m)}</option>`).join('')}
          </select>
          <label style="display:block;font-size:11px;color:#a89e88;letter-spacing:.04em;margin-bottom:6px;text-transform:uppercase">API key</label>
          <input type="password" id="fk-key" value="${esc(STATE.config.api_key || '')}" placeholder="${STATE.config.api_key ? '(set · leave empty to keep)' : 'sk-ant-... or sk-... or AIza...'}" autocomplete="off" style="width:100%;padding:8px 11px;background:#22212c;border:1px solid #3a342c;color:#ebe3d2;border-radius:3px;font-size:13px;font-family:ui-monospace,Menlo,monospace">
          <div style="margin-top:8px;font-size:11px;color:#6e6a5e;line-height:1.55">Key lives in this browser only (localStorage). Sent direct to the provider — never to us. Wipe with Reset.</div>
        </div>
        <div style="margin-bottom:14px;padding:12px 14px;background:#1a1922;border:1px solid #2a2934;border-radius:4px">
          <label style="display:block;font-size:11px;color:#a89e88;letter-spacing:.04em;margin-bottom:6px;text-transform:uppercase">Cross-seed mesh</label>
          <div style="display:flex;gap:8px;align-items:center">
            <button id="fk-mesh-toggle" style="padding:6px 12px;background:${STATE.mesh.active?'#6b8d4a':'#1a1922'};color:${STATE.mesh.active?'#fff':'#a89e88'};border:1px solid ${STATE.mesh.active?'#6b8d4a':'#3a342c'};border-radius:3px;font-size:11px;cursor:pointer;font-family:inherit">${STATE.mesh.active?'✓ Active · disconnect':'Activate mesh'}</button>
            <span style="font-family:ui-monospace,Menlo,monospace;font-size:10px;color:#6e6a5e;letter-spacing:.04em">channel · <code style="background:#22212c;padding:1px 5px;border-radius:2px">${MESH_CHANNEL}</code></span>
          </div>
          <div style="margin-top:8px;font-size:11px;color:#6e6a5e;line-height:1.55">BroadcastChannel for same-device · WebRTC for cross-device (planned). Other estate seeds on the same channel discover each other automatically.</div>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
          <button onclick="FallKit.closeSettings()" style="padding:7px 14px;background:transparent;color:#a89e88;border:1px solid #3a342c;border-radius:3px;font-size:12px;cursor:pointer;font-family:inherit">Close</button>
          <button id="fk-save" style="padding:7px 14px;background:#c08a3a;color:#0a0a0a;border:none;border-radius:3px;font-weight:600;font-size:12px;cursor:pointer;font-family:inherit">Save</button>
        </div>
      </div>`;
    // Wire interactions
    $('#fk-tier').onchange = () => {
      const t = $('#fk-tier').value;
      $('#fk-t2-block').style.display = t === 'T2' ? 'block' : 'none';
      $('#fk-t3-block').style.display = t === 'T3' ? 'block' : 'none';
    };
    $('#fk-provider') && ($('#fk-provider').onchange = () => {
      const p = $('#fk-provider').value;
      const sel = $('#fk-api-model');
      sel.innerHTML = T3_PROVIDERS[p].models.map(m => `<option value="${m}">${esc(m)}</option>`).join('');
    });
    $('#fk-load-llm') && ($('#fk-load-llm').onclick = () => {
      const m = $('#fk-model').value;
      loadWebLLM(m);
    });
    $('#fk-mesh-toggle').onclick = () => {
      if (STATE.mesh.active) { STATE.mesh.bc?.close(); STATE.mesh.active = false; STATE.mesh.bc = null; notify('Mesh disconnected'); }
      else meshStart({ seedName: STATE.config.seedName || 'seed' });
      openSettings();  // refresh modal
    };
    $('#fk-save').onclick = () => {
      STATE.config.ai_tier = $('#fk-tier').value;
      if ($('#fk-model')) STATE.config.webllm_model = $('#fk-model').value;
      if ($('#fk-provider')) STATE.config.api_provider = $('#fk-provider').value;
      if ($('#fk-api-model')) STATE.config.api_model = $('#fk-api-model').value;
      const newKey = $('#fk-key')?.value;
      if (newKey) STATE.config.api_key = newKey;
      saveConfig(); renderAiChip(); notify('Saved', 'ok'); closeSettings();
    };
  }
  function closeSettings() { const bg = $('#fk-modal-bg'); if (bg) bg.remove(); }
  // ─── Help section (returns HTML string for inclusion in seed Help tabs) ───
  function helpSection() {
    return `<div style="background:rgba(192,138,58,.05);border:1px solid #3a342c;border-radius:4px;padding:18px 22px;margin:14px 0">
      <p style="font-size:13px;color:#a89e88;line-height:1.7;margin-bottom:10px">This seed runs fully without AI (<strong style="color:#c08a3a">T0</strong>, default). Enable a tier in settings if you want AI-assist features:</p>
      <table style="width:100%;border-collapse:collapse;font-size:12.5px">
        <thead><tr><th style="padding:6px 10px;text-align:left;background:rgba(0,0,0,.2);font-family:ui-monospace,Menlo,monospace;font-size:10px;color:#a89e88;letter-spacing:.08em;text-transform:uppercase">Tier</th><th style="padding:6px 10px;text-align:left;background:rgba(0,0,0,.2);font-family:ui-monospace,Menlo,monospace;font-size:10px;color:#a89e88;letter-spacing:.08em;text-transform:uppercase">What it is</th></tr></thead>
        <tbody>
          <tr><td style="padding:6px 10px;border-top:1px solid #2a2934;color:#c08a3a;font-weight:600">T0</td><td style="padding:6px 10px;border-top:1px solid #2a2934;color:#a89e88">Off. The seed works fully. No AI · no downloads · no API calls.</td></tr>
          <tr><td style="padding:6px 10px;border-top:1px solid #2a2934;color:#c08a3a;font-weight:600">T2</td><td style="padding:6px 10px;border-top:1px solid #2a2934;color:#a89e88">WebLLM in-browser. Pick a model: 1B (700MB, fast) → 3B (2GB, balanced) → 7B (5GB, capable) → 70B (40GB, frontier). One-time download, runs offline forever after. Zero data leaves your device.</td></tr>
          <tr><td style="padding:6px 10px;border-top:1px solid #2a2934;color:#c08a3a;font-weight:600">T3</td><td style="padding:6px 10px;border-top:1px solid #2a2934;color:#a89e88">BYOK · Anthropic Claude · OpenAI GPT · Google Gemini. You bring the API key, you pay the provider direct. Key stays in your browser, sent direct to the provider, never proxied.</td></tr>
        </tbody>
      </table>
      <p style="font-size:12px;color:#6e6a5e;line-height:1.6;margin-top:10px">Open the AI chip in the header to switch tier or check status. Cross-seed mesh activates a BroadcastChannel on <code style="background:#1a1922;padding:1px 5px;border-radius:2px">${MESH_CHANNEL}</code> so other estate seeds on the same device discover this one.</p>
    </div>`;
  }
  // ─── CSS for AI chip ─────────────────────────────────────────────
  function injectCss() {
    const s = document.createElement('style');
    s.id = 'fk-css';
    s.textContent = `
      #fk-ai-chip { display:inline-flex; align-items:center; gap:6px; padding:4px 9px; border-radius:3px; font-family:ui-monospace,Menlo,monospace; font-size:10px; letter-spacing:.08em; text-transform:uppercase; font-weight:600; cursor:pointer; border:1px solid #3a342c; background:#1a1922; color:#a89e88; user-select:none; vertical-align:middle }
      #fk-ai-chip:hover { border-color:#c08a3a; color:#ebe3d2 }
      #fk-ai-chip.fk-chip-live { border-color:#6b8d4a; color:#6b8d4a; background:rgba(107,141,74,.10) }
      #fk-ai-chip.fk-chip-loading { border-color:#e8a83a; color:#e8a83a; background:rgba(232,168,58,.10) }
      #fk-ai-chip.fk-chip-warn { border-color:#a14a2a; color:#a14a2a; background:rgba(161,74,42,.08) }
      #fk-ai-chip .fk-dot { width:6px; height:6px; border-radius:50%; background:currentColor; flex-shrink:0 }
      #fk-ai-chip.fk-chip-loading .fk-dot { animation:fk-pulse 1s infinite }
      @keyframes fk-pulse { 0%,100%{opacity:1}50%{opacity:.3} }
      .fk-ai-assist { display:inline-flex; align-items:center; gap:5px; padding:4px 9px; font-size:11px; border:1px solid #c08a3a; color:#c08a3a; background:transparent; border-radius:3px; cursor:pointer; font-family:inherit }
      .fk-ai-assist:hover { background:#c08a3a; color:#0a0a0a }
      .fk-ai-assist::before { content:'✦'; font-size:12px }
    `;
    document.head.appendChild(s);
  }
  // ─── KCC Mint launcher (v1.2 · fork-this-seed shortcut) ──────────
  function openMint() {
    const slug = (STATE.config.seedName || location.hostname.split('.')[0] || 'seed').replace(/[^a-z0-9-]/gi, '-').toLowerCase();
    const url = location.href.split('?')[0].split('#')[0];
    const params = new URLSearchParams({ fork: '1', parent_slug: slug, parent_name: name, parent_url: url, parent_desc: desc });
  }
  // ─── Init ────────────────────────────────────────────────────────
  function init(opts) {
    opts = opts || {};
    injectCss();
    if (opts.seedName) STATE.config.seedName = opts.seedName;
    if ($('#fk-ai-chip')) { renderAiChip(); return { version: FALL_KIT_VERSION, mounted: false }; }
    const chip = document.createElement('button');
    chip.id = 'fk-ai-chip';
    chip.title = 'AI cascade · click to configure tier and model';
    chip.innerHTML = '<span class="fk-dot"></span><span id="fk-ai-chip-text">T0 · off</span>';
    chip.onclick = openSettings;
    // Try anchor first, fall back to floating bottom-right
    const anchor = opts.chipAnchor ? $(opts.chipAnchor) : null;
    if (anchor) { anchor.appendChild(chip); }
    else {
      chip.style.cssText += ';position:fixed;bottom:14px;left:14px;z-index:9998;box-shadow:0 4px 14px rgba(0,0,0,.4)';
      document.body.appendChild(chip);
    }
    // v1.2 · floating mint button next to chip
    if (!$('#fk-mint-btn') && !opts.hideMint) {
      const mintBtn = document.createElement('button');
      mintBtn.id = 'fk-mint-btn';
      mintBtn.title = 'Mint a fork of this seed as a KCC bundle · provenance economy';
      mintBtn.innerHTML = '<span style="font-size:13px">✦</span> mint fork';
      mintBtn.style.cssText = 'position:fixed;bottom:14px;left:130px;z-index:9998;display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:3px;font-family:ui-monospace,Menlo,monospace;font-size:10px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;cursor:pointer;border:1px solid #c08a3a;color:#c08a3a;background:rgba(10,10,15,.7);box-shadow:0 4px 14px rgba(0,0,0,.4)';
      mintBtn.onmouseover = () => { mintBtn.style.background = '#c08a3a'; mintBtn.style.color = '#0a0a0a'; };
      mintBtn.onmouseout  = () => { mintBtn.style.background = 'rgba(10,10,15,.7)'; mintBtn.style.color = '#c08a3a'; };
      mintBtn.onclick = openMint;
      document.body.appendChild(mintBtn);
    }
    renderAiChip();
    return { version: FALL_KIT_VERSION, mounted: true };
  }
  // ─── Public API ──────────────────────────────────────────────────
  root.FallKit = {
    version: FALL_KIT_VERSION,
    init: init,
    aiTier: aiTier,
    aiComplete: aiComplete,
    loadWebLLM: loadWebLLM,
    openSettings: openSettings,
    closeSettings: closeSettings,
    renderAiChip: renderAiChip,
    helpSection: helpSection,
    meshStart: meshStart,
    meshPost: meshPost,
    notify: notify,
    openMint: openMint,  // v1.2 · launch kcc-mint with this seed prefilled as parent
    MODELS: WEBLLM_MODELS,
    PROVIDERS: T3_PROVIDERS,
    state: STATE,
  };
})(typeof window !== 'undefined' ? window : globalThis);
  // fall-kit init · auto-mounts a floating AI chip bottom-left
  (function () {
    function go() { if (typeof FallKit !== 'undefined') FallKit.init({ seedName: "fallclinic" }); }
    else go();
  })();
// ════════════════════════════════════════════════════════════════
// FallClinic v1.0.0 · sovereign UK private healthcare
// prime 919 · CQC · DSPT · Controlled Drugs · Caldicott
// SOVEREIGN · INFORMATIONAL · NOT A PRESCRIBING SYSTEM
// ════════════════════════════════════════════════════════════════
const TOOLNAME='fallclinic';const VERSION='1.0.0';const PRIME=919;const STORE='fallclinic-v1';const CONFIG_V='fallclinic@'+VERSION;
const KLOES=[
  {id:'safe',name:'Safe',desc:'People are protected from abuse and avoidable harm.'},
  {id:'effective',name:'Effective',desc:'Care, treatment and support achieves good outcomes, helps people maintain quality of life.'},
  {id:'caring',name:'Caring',desc:'Staff involve and treat people with compassion, kindness, dignity and respect.'},
  {id:'responsive',name:'Responsive',desc:'Services are organised so that they meet people’s needs.'},
  {id:'well-led',name:'Well-led',desc:'Leadership, management and governance assures high-quality, person-centred care.'}
];
const PROF_BODIES=['GMC','GDC','NMC','HCPC','GPhC','GOC','GOsC','GCC','other'];
// CD register · Misuse of Drugs Regulations 2001 · Schedule 2 & 3
const CD_SCHEDULES={
  '2':'Schedule 2 (e.g. morphine, diamorphine, methadone, oxycodone, fentanyl, pethidine, cocaine)',
  '3':'Schedule 3 (e.g. midazolam, temazepam, buprenorphine, tramadol, gabapentin, pregabalin)'
};
// Embedded BNF-shaped interaction list (~50 common pairs · NOT exhaustive)
const INTERACTIONS=[
  ['warfarin','aspirin','SEVERE','Increased bleeding risk · INR'],
  ['warfarin','ibuprofen','SEVERE','GI bleeding risk · avoid'],
  ['warfarin','amiodarone','SEVERE','Potentiates warfarin · halve dose'],
  ['warfarin','clarithromycin','SEVERE','Raises INR significantly'],
  ['warfarin','metronidazole','SEVERE','Raises INR'],
  ['warfarin','fluconazole','MODERATE','Raises INR'],
  ['warfarin','paracetamol','MODERATE','Prolonged use may raise INR'],
  ['simvastatin','clarithromycin','SEVERE','Rhabdomyolysis risk · stop statin'],
  ['simvastatin','erythromycin','SEVERE','Rhabdomyolysis risk'],
  ['simvastatin','amiodarone','MODERATE','Max 20mg simva'],
  ['simvastatin','amlodipine','MODERATE','Max 20mg simva'],
  ['amiodarone','digoxin','SEVERE','Reduce digoxin 50%'],
  ['digoxin','furosemide','MODERATE','Hypokalaemia ↑ digoxin toxicity'],
  ['lithium','ibuprofen','SEVERE','NSAIDs raise lithium · toxicity'],
  ['lithium','diuretics','SEVERE','Raises lithium · toxicity'],
  ['lithium','ACE-inhibitor','SEVERE','Raises lithium'],
  ['methotrexate','trimethoprim','SEVERE','Pancytopenia risk · avoid'],
  ['methotrexate','NSAID','MODERATE','Reduces clearance'],
  ['SSRI','tramadol','SEVERE','Serotonin syndrome'],
  ['SSRI','triptan','MODERATE','Serotonin syndrome'],
  ['SSRI','MAOI','SEVERE','Serotonin syndrome · 14-day washout'],
  ['SSRI','NSAID','MODERATE','GI bleeding risk'],
  ['SSRI','warfarin','MODERATE','Bleeding risk'],
  ['MAOI','tyramine-foods','SEVERE','Hypertensive crisis'],
  ['MAOI','pethidine','SEVERE','Serotonin syndrome'],
  ['clopidogrel','omeprazole','MODERATE','Reduces clopidogrel · prefer pantoprazole'],
  ['clopidogrel','aspirin','MODERATE','Bleeding · per cardiology'],
  ['ACE-inhibitor','spironolactone','SEVERE','Hyperkalaemia'],
  ['ACE-inhibitor','NSAID','MODERATE','Renal failure · esp elderly'],
  ['ACE-inhibitor','lithium','SEVERE','Lithium toxicity'],
  ['beta-blocker','verapamil','SEVERE','Bradycardia · AV block'],
  ['beta-blocker','diltiazem','SEVERE','Bradycardia · AV block'],
  ['theophylline','ciprofloxacin','SEVERE','Theophylline toxicity'],
  ['theophylline','erythromycin','SEVERE','Theophylline toxicity'],
  ['phenytoin','fluconazole','MODERATE','Phenytoin toxicity'],
  ['phenytoin','warfarin','MODERATE','Initial INR rise then fall'],
  ['carbamazepine','warfarin','MODERATE','Reduces warfarin effect'],
  ['carbamazepine','clarithromycin','SEVERE','Carbamazepine toxicity'],
  ['oral-contraceptive','rifampicin','SEVERE','Contraceptive failure'],
  ['oral-contraceptive','antiepileptic','MODERATE','Reduced contraceptive effect'],
  ['oral-contraceptive','antibiotic','LOW','Most antibiotics no longer thought to interact'],
  ['metformin','contrast-iodinated','SEVERE','Stop 48h pre/post · lactic acidosis'],
  ['ciclosporin','grapefruit','SEVERE','Raises ciclosporin'],
  ['ciclosporin','statin','MODERATE','Myopathy risk'],
  ['allopurinol','azathioprine','SEVERE','Pancytopenia · reduce azathioprine 75%'],
  ['allopurinol','warfarin','MODERATE','Raises INR'],
  ['NSAID','ACE-inhibitor','MODERATE','Renal impairment'],
  ['NSAID','diuretic','MODERATE','Reduces diuretic effect'],
  ['opioid','benzodiazepine','SEVERE','Respiratory depression'],
  ['opioid','alcohol','SEVERE','Respiratory depression']
];
const TABS=[
  {id:'dashboard',name:'Dashboard',ico:'◐'},
  {id:'patient',name:'Patient',ico:'§'},
  {id:'episodes',name:'Episodes',ico:'≡'},
  {id:'prescriptions',name:'Rx',ico:'℞'},
  {id:'cd-register',name:'CD Register',ico:'⚕'},
  {id:'safeguarding',name:'Safeguarding',ico:'△'},
  {id:'cqc',name:'CQC',ico:'⊞'},
  {id:'dspt',name:'DSPT',ico:'⊡'},
  {id:'qa',name:'Q & A',ico:'?'},
  {id:'audit',name:'Audit',ico:'∴'},
  {id:'clinic',name:'Clinic',ico:'⌂'}
];
let state={
  active:'dashboard',
  activePatientId:null,
  activeEpisodeId:null,
  patientTab:'overview',
  firm:null,
  clinicians:[],
  patients:[],
  episodes:[],
  prescriptions:[],
  cdRegister:[],
  safeguardingLog:[],
  audit:[],
  settings:{anthropicKey:'',geminiKey:'',openaiKey:'',openrouterKey:'',auditChain:true,currentClinicianId:null},
  chat:[],
  drawerOpen:false,
  filters:{q:'',active:false,vulnerable:false,dueSoon:false}
};
const $=(s,p)=>{p=p||document;return p.querySelector(s)};
const $$=(s,p)=>{p=p||document;return Array.from(p.querySelectorAll(s))};
const uid=(pfx)=>(pfx||'')+(crypto.randomUUID?crypto.randomUUID().replace(/-/g,'').slice(0,12):Math.random().toString(36).slice(2,14));
const now=()=>Date.now();
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateStr=ts=>ts?new Date(ts).toISOString().slice(0,10):'—';
const dateTimeStr=ts=>ts?new Date(ts).toISOString().replace('T',' ').slice(0,16):'—';
const ageFromDob=dob=>{if(!dob)return null;const d=new Date(dob);const a=new Date();let age=a.getFullYear()-d.getFullYear();const m=a.getMonth()-d.getMonth();if(m<0||(m===0&&a.getDate()<d.getDate()))age--;return age};
function toast(m){const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(t._to);t._to=setTimeout(()=>t.classList.remove('show'),1900)}
async function sha256(s){const buf=new TextEncoder().encode(s);const h=await crypto.subtle.digest('SHA-256',buf);return Array.from(new Uint8Array(h)).map(b=>b.toString(16).padStart(2,'0')).join('')}
function downloadFile(name,content,type){const blob=new Blob([content],{type:type||'text/plain'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function daysFromNow(ts){if(!ts)return null;return Math.floor((ts-Date.now())/(24*3600*1000))}
// ════════════════════════════════════════════════════════════════
// IDB
// ════════════════════════════════════════════════════════════════
let db;const DB_VERSION=1;const STORES=['firms','clinicians','patients','episodes','prescriptions','controlledDrugRegister','safeguardingLog','audit','settings'];
function openDB(){return new Promise((res)=>{
  try{
    const r=indexedDB.open(STORE,DB_VERSION);
    r.onupgradeneeded=e=>{const d=e.target.result;for(const s of STORES){if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:s==='settings'?undefined:'id'})}};
    r.onsuccess=e=>{db=e.target.result;res(db)};
    r.onerror=()=>{db=null;res(null)};
  }catch(e){db=null;res(null)}
})}
function idbPut(store,rec,key){return new Promise((res)=>{
  if(!db){lsPut(store,rec,key);return res()}
  try{const tx=db.transaction(store,'readwrite');const s=tx.objectStore(store);const req=key?s.put(rec,key):s.put(rec);tx.oncomplete=()=>res();tx.onerror=()=>{lsPut(store,rec,key);res()};
  }catch(e){lsPut(store,rec,key);res()}
})}
function idbGet(store,key){return new Promise((res)=>{
  if(!db){return res(lsGet(store,key))}
  try{const tx=db.transaction(store,'readonly');const req=tx.objectStore(store).get(key);req.onsuccess=()=>res(req.result);req.onerror=()=>res(lsGet(store,key));
  }catch(e){res(lsGet(store,key))}
})}
function idbAll(store){return new Promise((res)=>{
  if(!db){return res(lsAll(store))}
  try{const tx=db.transaction(store,'readonly');const req=tx.objectStore(store).getAll();req.onsuccess=()=>res(req.result||[]);req.onerror=()=>res(lsAll(store));
  }catch(e){res(lsAll(store))}
})}
function idbDel(store,key){return new Promise((res)=>{
  if(!db){lsDel(store,key);return res()}
  try{const tx=db.transaction(store,'readwrite');const req=tx.objectStore(store).delete(key);tx.oncomplete=()=>res();tx.onerror=()=>{lsDel(store,key);res()};
  }catch(e){lsDel(store,key);res()}
})}
const LSKEY=k=>STORE+'::'+k;
function lsPut(s,r,k){try{const all=JSON.parse(localStorage.getItem(LSKEY(s))||'{}');all[k||r.id]=r;localStorage.setItem(LSKEY(s),JSON.stringify(all))}catch(e){}}
function lsGet(s,k){try{const all=JSON.parse(localStorage.getItem(LSKEY(s))||'{}');return all[k]}catch(e){return null}}
function lsAll(s){try{return Object.values(JSON.parse(localStorage.getItem(LSKEY(s))||'{}'))}catch(e){return[]}}
function lsDel(s,k){try{const all=JSON.parse(localStorage.getItem(LSKEY(s))||'{}');delete all[k];localStorage.setItem(LSKEY(s),JSON.stringify(all))}catch(e){}}
async function loadAllStores(){
  state.firm=(await idbAll('firms'))[0]||null;
  state.clinicians=(await idbAll('clinicians'))||[];
  state.patients=(await idbAll('patients'))||[];
  state.episodes=(await idbAll('episodes'))||[];
  state.prescriptions=(await idbAll('prescriptions'))||[];
  state.cdRegister=(await idbAll('controlledDrugRegister'))||[];
  state.safeguardingLog=(await idbAll('safeguardingLog'))||[];
  state.audit=(await idbAll('audit'))||[];
  state.audit.sort((a,b)=>(a.i||0)-(b.i||0));
  const s=await idbGet('settings','app');if(s)state.settings=Object.assign({},state.settings,s);
  const meta=await idbGet('settings','meta');
  if(meta){state.activePatientId=meta.activePatientId||null;state.activeEpisodeId=meta.activeEpisodeId||null;state.active=meta.active||'dashboard';state.patientTab=meta.patientTab||'overview';state.chat=meta.chat||[];state.filters=meta.filters||state.filters}
}
async function saveMeta(){await idbPut('settings',{activePatientId:state.activePatientId,activeEpisodeId:state.activeEpisodeId,active:state.active,patientTab:state.patientTab,chat:state.chat.slice(-100),filters:state.filters},'meta')}
async function saveSettingsRec(){await idbPut('settings',state.settings,'app');await saveMeta()}
async function saveFirm(noBroadcast){if(!state.firm)return;state.firm.updatedAt=Date.now();await idbPut('firms',state.firm);await audit('firm.updated','Clinic record updated · Caldicott P1 (justify purpose)',{id:state.firm.id,name:state.firm.name});if(!noBroadcast)broadcast('firm.updated',state.firm)}
async function saveClinician(c,reason,noBroadcast){c.updatedAt=Date.now();await idbPut('clinicians',c);const ix=state.clinicians.findIndex(x=>x.id===c.id);if(ix<0)state.clinicians.push(c);else state.clinicians[ix]=c;await audit('clinician.updated',reason||'Clinician record updated',{id:c.id,name:c.name});if(!noBroadcast)broadcastDebounced('clinician.updated',c)}
async function savePatient(p,reason,noBroadcast){p.updatedAt=Date.now();await idbPut('patients',p);const ix=state.patients.findIndex(x=>x.id===p.id);if(ix<0)state.patients.push(p);else state.patients[ix]=p;await audit('patient.updated',reason||'Patient record updated · Caldicott P3 (minimum PCD)',{id:p.id,name:patientName(p)});if(!noBroadcast)broadcastDebounced('patient.updated',p)}
async function saveEpisode(ep,reason,noBroadcast){ep.updatedAt=Date.now();await idbPut('episodes',ep);const ix=state.episodes.findIndex(x=>x.id===ep.id);if(ix<0)state.episodes.push(ep);else state.episodes[ix]=ep;await audit('episode.updated',reason||'Episode updated',{id:ep.id,patientId:ep.patientId});if(!noBroadcast)broadcastDebounced('episode.updated',ep)}
async function savePrescription(rx,reason,noBroadcast){rx.updatedAt=Date.now();await idbPut('prescriptions',rx);const ix=state.prescriptions.findIndex(x=>x.id===rx.id);if(ix<0)state.prescriptions.push(rx);else state.prescriptions[ix]=rx;await audit('prescription.issued',reason||'Prescription issued',{id:rx.id,drug:rx.drug,patientId:rx.patientId});if(!noBroadcast)broadcast('prescription.issued',rx)}
async function saveCDEntry(e,reason,noBroadcast){e.updatedAt=Date.now();await idbPut('controlledDrugRegister',e);const ix=state.cdRegister.findIndex(x=>x.id===e.id);if(ix<0)state.cdRegister.push(e);else state.cdRegister[ix]=e;await audit('controlled-drug.entry',reason||('CD '+e.tx+' · '+e.drug),{id:e.id,drug:e.drug,tx:e.tx});if(!noBroadcast)broadcast('controlled-drug.entry',e)}
async function saveSafeguarding(s,reason,noBroadcast){s.updatedAt=Date.now();await idbPut('safeguardingLog',s);const ix=state.safeguardingLog.findIndex(x=>x.id===s.id);if(ix<0)state.safeguardingLog.push(s);else state.safeguardingLog[ix]=s;await audit('safeguarding.raised',reason||'Safeguarding concern logged',{id:s.id,type:s.type});if(!noBroadcast)broadcast('safeguarding.raised',s)}
async function audit(action,reasoning,payload){
  if(!state.settings.auditChain)return;
  const prevHash=state.audit.length?state.audit[state.audit.length-1].docHash:'';
  const i=state.audit.length;const ts=Date.now();
  const clinicianId=state.settings.currentClinicianId||'';
  const patientId=(payload&&payload.patientId)||(state.activePatientId||'');
  const payloadStr=JSON.stringify(payload||{});
  const docHash=await sha256(prevHash+ts+action+clinicianId+patientId+payloadStr);
  const entry={id:'au_'+i+'_'+ts,i,ts,tool:TOOLNAME,clinicianId,patientId,action,reasoning:reasoning||'',configVersion:CONFIG_V,prevHash,docHash,payload:payload||{}};
  state.audit.push(entry);
  if(state.audit.length>200000)state.audit=state.audit.slice(-200000);
  await idbPut('audit',entry);
}
// ════════════════════════════════════════════════════════════════
// BROADCAST · fall-clinic + fall-signal
// ════════════════════════════════════════════════════════════════
let chClinic,chSignal;const broadcastTimers={};
function broadcast(type,payload){try{chClinic&&chClinic.postMessage({v:1,type,ts:Date.now(),source:TOOLNAME,payload})}catch(e){}}
function broadcastDebounced(type,payload){const k=type+':'+((payload&&payload.id)||'');clearTimeout(broadcastTimers[k]);broadcastTimers[k]=setTimeout(()=>broadcast(type,payload),300)}
async function handleMeshMessage(m){
  if(!m||m.source===TOOLNAME)return;
  try{
    if(m.type==='sync.request'){broadcast('sync.snapshot',{patients:state.patients,clinicians:state.clinicians,episodes:state.episodes,firm:state.firm});return}
    if(m.type==='sync.snapshot'){
      const p=m.payload||{};
      if(p.firm&&(!state.firm||(p.firm.updatedAt||0)>(state.firm.updatedAt||0))){state.firm=p.firm;await idbPut('firms',p.firm)}
      for(const c of(p.clinicians||[])){const local=state.clinicians.find(x=>x.id===c.id);if(!local||(c.updatedAt||0)>(local.updatedAt||0))await saveClinician(c,'sync from '+m.source,true)}
      for(const pt of(p.patients||[])){const local=state.patients.find(x=>x.id===pt.id);if(!local||(pt.updatedAt||0)>(local.updatedAt||0))await savePatient(pt,'sync from '+m.source,true)}
      for(const ep of(p.episodes||[])){const local=state.episodes.find(x=>x.id===ep.id);if(!local||(ep.updatedAt||0)>(local.updatedAt||0))await saveEpisode(ep,'sync from '+m.source,true)}
      render();return;
    }
    if(m.type==='patient.created'||m.type==='patient.updated'){const pt=m.payload;if(!pt||!pt.id)return;const local=state.patients.find(x=>x.id===pt.id);if(!local||(pt.updatedAt||0)>(local.updatedAt||0)){await savePatient(pt,'mesh '+m.type+' from '+m.source,true);render()}}
    else if(m.type==='clinician.updated'){const c=m.payload;if(!c||!c.id)return;const local=state.clinicians.find(x=>x.id===c.id);if(!local||(c.updatedAt||0)>(local.updatedAt||0)){await saveClinician(c,'mesh '+m.type+' from '+m.source,true);render()}}
    else if(m.type==='firm.updated'){const f=m.payload;if(!f)return;if(!state.firm||(f.updatedAt||0)>(state.firm.updatedAt||0)){state.firm=f;await idbPut('firms',f);render()}}
  }catch(e){console.warn('mesh err',e)}
}
function initMesh(){
  try{chClinic=new BroadcastChannel('fall-clinic');chClinic.addEventListener('message',e=>handleMeshMessage(e.data));setTimeout(()=>broadcast('sync.request',{}),350)}catch(e){}
  try{chSignal=new BroadcastChannel('fall-signal');chSignal.postMessage({source:TOOLNAME,type:'hello',prime:PRIME,version:VERSION,ts:Date.now()});chSignal.addEventListener('message',async e=>{const m=e.data;if(!m)return;if(m.type==='ping')chSignal.postMessage({source:TOOLNAME,type:'pong',prime:PRIME});if(m.source==='si-didy'&&m.type==='query'&&m.intent){const ans=await answerQuestion(m.intent);chSignal.postMessage({source:TOOLNAME,type:'answer',replyTo:m.id,text:ans.text})}})}catch(e){}
}
// ════════════════════════════════════════════════════════════════
// HELPERS · active records, blanks
// ════════════════════════════════════════════════════════════════
function activePatient(){return state.patients.find(p=>p.id===state.activePatientId)}
function activeClinician(){return state.clinicians.find(c=>c.id===state.settings.currentClinicianId)||state.clinicians[0]}
function activeEpisode(){return state.episodes.find(e=>e.id===state.activeEpisodeId)}
function patientName(p){if(!p)return '—';return [p.title,p.firstName,p.lastName].filter(Boolean).join(' ')||'unnamed'}
function patientEpisodes(p){if(!p)return [];return state.episodes.filter(e=>e.patientId===p.id)}
function activePatientEpisodes(p){return patientEpisodes(p).filter(e=>!e.closedAt)}
function patientPrescriptions(p){if(!p)return [];return state.prescriptions.filter(r=>r.patientId===p.id)}
function newBlankFirm(){return{id:'fm_'+uid(),createdAt:Date.now(),updatedAt:Date.now(),name:'',tradingName:'',cqcRegistered:true,cqcRegNo:'',cqcRegisteredManager:'',odsCode:'',companiesHouseNo:'',vatNumber:'',registeredAddress:{line1:'',line2:'',city:'',postcode:'',country:'GB'},piInsurer:'',piPolicyNo:'',piCover:0,piExpiresAt:null,dsptStatus:'not-applicable',dsptLastSubmittedAt:null,caldicottGuardian:'',informationGovernanceLead:'',brandColor:'#7a1818',setupCompletedAt:null}}
function newBlankClinician(){return{id:'cn_'+uid(),firmId:(state.firm&&state.firm.id)||'',createdAt:Date.now(),updatedAt:Date.now(),archivedAt:null,name:'',role:'GP',email:'',phone:'',professionalBody:'GMC',registrationNo:'',revalidationDue:null,appraisalLastAt:null,dbsCheckedAt:null,indemnityProvider:'',indemnityCover:0,indemnityExpiry:null,status:'active',startedAt:Date.now(),leftAt:null}}
function newBlankPatient(clinicianId){
  const fid=(state.firm&&state.firm.id)||'';
  return{
    id:'pt_'+uid(),firmId:fid,ts:Date.now(),updatedAt:Date.now(),dischargedAt:null,
    title:'',firstName:'',lastName:'',dob:'',sex:'',nhsNumber:'',preferredPronouns:'',ethnicity:'',languagePreference:'en',
    email:'',phone:'',address:{line1:'',line2:'',city:'',postcode:'',country:'GB'},
    nextOfKin:{name:'',relationship:'',phone:''},
    gpName:'',gpAddress:{line1:'',city:'',postcode:''},gpEmail:'',
    consentToTreatment:{given:false,givenAt:null,by:'',scope:'',withdrawAt:null},
    consentToShare:{givenAt:null,recipients:[],scope:'',withdrawAt:null},
    marketingOptIn:false,
    vulnerabilityFlag:false,vulnerabilityNotes:'',safeguardingConcerns:[],capacityNotes:'',
    allergies:[],regularMedications:[],conditions:[],familyHistory:'',
    episodes:[],
    nextAppointmentAt:null,
    primaryClinicianId:clinicianId||(state.clinicians[0]&&state.clinicians[0].id)||''
  };
}
function newBlankEpisode(patientId,clinicianId){return{id:'ep_'+uid(),patientId,clinicianId:clinicianId||state.settings.currentClinicianId||'',openedAt:Date.now(),closedAt:null,presenting:'',diagnosis:'',plan:'',notes:[],prescriptionIds:[],procedures:[],documentsHeld:[],invoices:[]}}
function newBlankPrescription(patientId,episodeId,clinicianId){return{id:'rx_'+uid(),patientId,episodeId:episodeId||null,clinicianId:clinicianId||state.settings.currentClinicianId||'',ts:Date.now(),drug:'',formulation:'',dose:'',frequency:'',duration:'',quantity:'',batchNo:'',expiry:'',prescribedBy:'',dispensedBy:'',dispensedAt:null,notes:''}}
function newBlankCD(){return{id:'cd_'+uid(),firmId:(state.firm&&state.firm.id)||'',ts:Date.now(),drug:'',schedule:'2',strength:'',tx:'received',qty:0,unit:'mg',patientId:null,prescriptionRef:'',supplier:'',invoiceNo:'',batchNo:'',expiry:'',destructionMethod:'',destructionReason:'',clinicianId1:state.settings.currentClinicianId||'',clinicianId2:'',witnessNote:''}}
function newBlankSafeguarding(){return{id:'sg_'+uid(),firmId:(state.firm&&state.firm.id)||'',ts:Date.now(),patientId:state.activePatientId||null,type:'adult',concern:'',raisedBy:state.settings.currentClinicianId||'',referredTo:'',referralDate:null,outcome:'',status:'open',caldicottJustification:''}}
// Critical date flagging
function clinicianFlags(c){
  const f=[];if(!c)return f;
  const r=c.revalidationDue?daysFromNow(c.revalidationDue):null;
  if(r!==null&&r<0)f.push({sev:'red',msg:'Revalidation overdue'});else if(r!==null&&r<90)f.push({sev:'amber',msg:'Revalidation due in '+r+'d'});
  const a=c.appraisalLastAt?daysFromNow(c.appraisalLastAt+365*24*3600*1000):null;
  if(a!==null&&a<0)f.push({sev:'amber',msg:'Annual appraisal overdue'});
  const ix=c.indemnityExpiry?daysFromNow(c.indemnityExpiry):null;
  if(ix!==null&&ix<0)f.push({sev:'red',msg:'Indemnity expired'});else if(ix!==null&&ix<30)f.push({sev:'amber',msg:'Indemnity in '+ix+'d'});
  return f;
}
function firmFlags(f){const out=[];if(!f)return out;const ix=f.piExpiresAt?daysFromNow(f.piExpiresAt):null;if(ix!==null&&ix<0)out.push({sev:'red',msg:'Clinic PII expired'});else if(ix!==null&&ix<30)out.push({sev:'amber',msg:'Clinic PII in '+ix+'d'});return out}
function patientFlags(p){const f=[];if(!p)return f;if(p.vulnerabilityFlag)f.push({sev:'amber',msg:'Vulnerable patient flag'});const ap=p.nextAppointmentAt?daysFromNow(p.nextAppointmentAt):null;if(ap!==null&&ap<0)f.push({sev:'amber',msg:'Missed appointment'});const open=activePatientEpisodes(p).length;if(open>0)f.push({sev:'green',msg:open+' open episode'+(open>1?'s':'')});return f}
// Drug interaction check
function checkInteractions(patient,newRxName){
  const out=[];if(!patient||!newRxName)return out;
  const meds=(patient.regularMedications||[]).map(m=>typeof m==='string'?m:m.name).filter(Boolean);
  const existing=patientPrescriptions(patient).map(r=>r.drug).filter(Boolean);
  const all=[...meds,...existing].map(x=>x.toLowerCase());
  const n=newRxName.toLowerCase();
  for(const [a,b,sev,note] of INTERACTIONS){
    const al=a.toLowerCase(),bl=b.toLowerCase();
    if((n.includes(al)||al.includes(n))&&all.some(m=>m.includes(bl)||bl.includes(m)))out.push({a:newRxName,b,sev,note});
    else if((n.includes(bl)||bl.includes(n))&&all.some(m=>m.includes(al)||al.includes(m)))out.push({a:newRxName,b:a,sev,note});
  }
  return out;
}
// CD balance per drug
function cdBalance(drug){
  let bal=0;
  for(const e of state.cdRegister){if(e.drug!==drug)continue;const q=+e.qty||0;if(e.tx==='received')bal+=q;else bal-=q}
  return bal;
}
function cdUniqueDrugs(){return Array.from(new Set(state.cdRegister.map(e=>e.drug).filter(Boolean)))}

// Named exports for the primary API surface
export { loadConfig };
export { saveConfig };
export { $ };
export { esc };
export { aiTier };
export { renderAiChip };
export { loadWebLLM };
export { aiComplete };
export { aiCloudCall };
export { meshStart };

export { FALL_KIT_VERSION };
export { KCC_MINT_URL };
export { WEBLLM_MODELS };
export { DEFAULT_MODEL };
export { T3_PROVIDERS };
export { STATE };
export { MESH_CHANNEL };
export { STUN_SERVERS };
export { TOOLNAME };
export { KLOES };
