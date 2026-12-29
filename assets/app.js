/* Securo Local - interfaz */
(function () {
  'use strict';
  const C = window.SecuroCore;
  const I = window.I18N || { getLang: () => 'es', setLang: () => 'es', tr: s => s, translateDom: () => {}, catName: c => (c ? c.name : ''), accountType: t => t, frequency: f => f, locale: () => 'es-ES' };
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));

  let state = null;
  let vaultKey = null;
  let unlocked = false;
  let screen = 'home';
  let modalType = null;
  let bankFlow = null;
  let bankPollTimer = null;
  let hiddenAt = 0;
  const ui = {
    month: C.todayISO().slice(0, 7),
    budgetMonth: C.todayISO().slice(0, 7),
    search: '', filter: 'all', accountFilter: '',
    invMonth: C.todayISO().slice(0, 7), invFilter: 'all',
    expandedGroups: new Set(),
    mathInitial: null
  };
  const auth = { mode: 'unlock', buffer: '', first: '', busy: false, bioPrompting: false, bioAutoTried: false };

  // ---------- iconos ----------
  const ICON_PATHS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    pie: '<path d="M21.2 15.9A10 10 0 1 1 8.1 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6h.09A1.7 1.7 0 0 0 10.1 3V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    bank: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14" r="1"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
    download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
    edit: '<path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1 1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1-1"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    back: '<path d="m15 6-6 6 6 6"/>',
    swap: '<path d="M7 4 3 8l4 4M3 8h14"/><path d="m17 20 4-4-4-4M21 16H7"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
    chart: '<path d="M4 19V5M4 19h16"/><path d="m7 15 4-5 3 3 6-7"/>',
    fingerprint: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>'
  };
  function icon(name, extra) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${ICON_PATHS[name] || ''}</svg>`;
  }

  // ---------- formato ----------
  function currency() { return (state && state.settings.currency) || 'EUR'; }
  // Posición y símbolo propios de cada moneda (independiente del idioma de la interfaz).
  const CURRENCY_META = {
    EUR: { symbol: '€', position: 'suffix' },
    USD: { symbol: '$', position: 'prefix' },
    GBP: { symbol: '£', position: 'prefix' },
    BRL: { symbol: 'R$', position: 'prefix', space: true },
    CHF: { symbol: 'CHF', position: 'prefix', space: true },
    MXN: { symbol: '$', position: 'prefix' },
    ARS: { symbol: '$', position: 'prefix' },
    COP: { symbol: '$', position: 'prefix' },
    CLP: { symbol: '$', position: 'prefix' },
    PEN: { symbol: 'S/', position: 'prefix', space: true }
  };
  function fmtMoney(n, cur) {
    const val = Number(n) || 0;
    const code = C.safeCurrency(cur, currency());
    const meta = CURRENCY_META[code] || { symbol: code, position: 'suffix' };
    try {
      const num = new Intl.NumberFormat(I.locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(val));
      const body = meta.position === 'suffix'
        ? `${num} ${meta.symbol}`
        : (meta.space ? `${meta.symbol} ${num}` : `${meta.symbol}${num}`);
      return (val < 0 ? '-' : '') + body;
    } catch (e) {
      return `${val.toFixed(2)} ${code}`;
    }
  }
  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00');
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(I.locale(), { day: 'numeric', month: 'short', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  }
  function fmtDateLong(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00');
    const today = C.todayISO();
    if (iso === today) return I.tr('Hoy');
    const y = new Date(Date.now() - 86400000); const yIso = C.todayISO(y);
    if (iso === yIso) return I.tr('Ayer');
    return d.toLocaleDateString(I.locale(), { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function monthLabel(ym) {
    const [y, m] = String(ym).split('-').map(Number);
    const d = new Date(y, m - 1, 1);
    const s = d.toLocaleDateString(I.locale(), { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function shiftMonth(ym, delta) {
    const [y, m] = ym.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  function accName(id) { const a = state.accounts.find(x => x.id === id); return a ? a.name : '—'; }
  function catOf(id) {
    const c = state.categories.find(x => x.id === id) ||
      { id: 'none', name: I.tr('Sin categoría'), emoji: '📦', color: '#64748b', kind: 'expense' };
    return Object.assign({}, c, { name: I.catName(c) });
  }
  function txTitle(tx) {
    if (tx.type === 'transfer') return tx.payee || tx.note || 'Traspaso';
    return tx.payee || tx.note || catOf(tx.categoryId).name;
  }
  function txSubtitle(tx) {
    if (tx.type === 'transfer') return `${accName(tx.accountId)} → ${accName(tx.toAccountId)}`;
    const cat = catOf(tx.categoryId);
    const parts = [];
    if (tx.type === 'income' && cat.kind === 'expense') parts.push(I.tr('Reembolso'));
    parts.push(cat.name);
    if (tx.payee && tx.note && tx.note !== tx.payee) parts.push(tx.note);
    parts.push(accName(tx.accountId));
    return parts.join(' · ');
  }
  function txIcon(tx) {
    if (tx.type === 'transfer') return icon('swap');
    return catOf(tx.categoryId).emoji || '📦';
  }
  function toast(msg, type) {
    const t = $('#toast');
    logEvent(type === 'error' ? 'error' : 'info', (type === 'error' ? '[error] ' : '') + String(msg));
    t.textContent = typeof I.tr === 'function' ? I.tr(msg) : msg;
    t.className = 'show ' + (type || '');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { t.className = ''; }, type === 'error' ? 7000 : 3200);
  }
  let logSaveTimer = null;
  function logEvent(level, msg) {
    if (!state) return;
    try {
      if (!state.meta) state.meta = {};
      if (!Array.isArray(state.meta.logs)) state.meta.logs = [];
      state.meta.logs.push({ t: new Date().toISOString(), l: level || 'info', m: String(msg == null ? '' : msg).slice(0, 1200) });
      if (state.meta.logs.length > 300) state.meta.logs.splice(0, state.meta.logs.length - 300);
      clearTimeout(logSaveTimer);
      logSaveTimer = setTimeout(() => { if (state && vaultKey) persist(); }, 800);
    } catch (e) { /* no romper */ }
  }
  function openLog() {
    const logs = (state.meta && Array.isArray(state.meta.logs)) ? state.meta.logs : [];
    const text = logs.slice().reverse().map(x => `${x.t} [${x.l}] ${x.m}`).join('\n');
    openModal('log', `
      <div class="sheet-head"><h2>Registro de actividad</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <div class="card">
        ${text ? `<pre class="log-box" id="log-text">${C.esc(text)}</pre>` : `<div class="empty">No hay registros todavía.</div>`}
        <div class="form-actions" style="margin-top:12px">
          <button class="btn" onclick="App.copyLog()">${icon('check')} Copiar</button>
          <button class="btn btn-danger" onclick="App.clearLog()">${icon('trash')} Vaciar</button>
        </div>
        <button class="btn btn-block" style="margin-top:8px" onclick="App.closeModal()">Cerrar</button>
      </div>`);
  }
  function copyLog() {
    const el = $('#log-text');
    const text = el ? el.textContent : '';
    if (!text) { toast('No hay registros'); return; }
    try {
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.copyText) AndroidBridge.copyText(text);
      else if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(() => {});
      toast('Copiado', 'success');
    } catch (e) { toast('No se pudo copiar', 'error'); }
  }
  async function clearLog() {
    if (state.meta) state.meta.logs = [];
    await persist();
    openLog();
    toast('Registro vaciado');
  }
  function confirmDialog(title, text, okLabel, danger) {
    return new Promise(resolve => {
      window.__confirmResolve = (v) => { window.__confirmResolve = null; closeModal(); resolve(v); };
      const tTitle = I.tr(title), tText = I.tr(text), tOk = I.tr(okLabel || 'Aceptar');
      openModal('confirm', `
        <div class="sheet-head"><h2>${C.esc(tTitle)}</h2></div>
        <div class="card"><p style="font-size:14px;color:var(--muted);line-height:1.5">${C.esc(tText)}</p>
          <div class="form-actions" style="margin-top:16px">
            <button class="btn" onclick="window.__confirmResolve(false)">Cancelar</button>
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" onclick="window.__confirmResolve(true)">${C.esc(tOk)}</button>
          </div>
        </div>`);
    });
  }

  // ---------- PIN / auth ----------
  function renderAuth(message) {
    const el = $('#auth-screen');
    const isSetup = auth.mode === 'setup';
    const title = isSetup ? (auth.first ? 'Repite el PIN' : 'Crea tu PIN') : 'Desbloquear';
    const sub = isSetup
      ? (auth.first ? 'Introduce otra vez el mismo PIN de 6 dígitos.' : 'Elige un PIN de 6 dígitos para cifrar tus datos. Solo se guarda en este móvil.')
      : 'Introduce tu PIN para descifrar tus finanzas.';
    const dots = Array.from({ length: 6 }, (_, i) => `<div class="pin-dot ${i < auth.buffer.length ? 'on' : ''}"></div>`).join('');
    const curLang = I.getLang();
    const logoWallet = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14" r="1.1" fill="currentColor" stroke="none"/></svg>`;
    const shieldNote = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/></svg>`;
    const backspaceIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="m13 9 5 6M18 9l-5 6"/></svg>`;
    const step = isSetup ? `<div class="auth-step">${auth.first ? '2 / 2' : '1 / 2'}</div>` : '';
    const note = isSetup && !auth.first
      ? 'Si olvidas el PIN no podrás recuperar los datos salvo que tengas una copia de seguridad.'
      : (!isSetup ? 'Datos cifrados AES-256-GCM en este dispositivo. Sin servidor ni nube.' : '');
    const bio = !isSetup ? C.biometricStatus() : { available: false, enabled: false };
    const showBio = !isSetup && bio.available && bio.enabled;
    el.innerHTML = `
      <div class="auth-lang" data-no-i18n>
        <button type="button" class="${curLang === 'es' ? 'active' : ''}" onclick="App.setLanguage('es')">ES</button>
        <button type="button" class="${curLang === 'en' ? 'active' : ''}" onclick="App.setLanguage('en')">EN</button>
      </div>
      <div class="auth-top">
        <div class="auth-brand">
          <div class="auth-logo">${logoWallet}</div>
          <h1>Securo Local</h1>
          <div class="auth-tagline">Tus finanzas, solo tuyas</div>
        </div>
        <div class="auth-panel">
          ${step}
          <div class="auth-heading">${title}</div>
          <div class="auth-sub">${C.esc(sub)}</div>
          <div class="pin-dots ${message ? 'shake' : ''}" id="pin-dots">${dots}</div>
          <div class="pin-error" id="pin-error">${C.esc(message || '')}</div>
        </div>
      </div>
      <div class="keypad-wrap">
        ${showBio ? `<button type="button" class="biometric-btn" onclick="App.biometricUnlock()" ${auth.busy || auth.bioPrompting ? 'disabled' : ''}>${icon('fingerprint')}<span>${I.tr(auth.bioPrompting ? 'Esperando biometría…' : 'Usar huella o rostro')}</span></button>` : ''}
        <div class="keypad">
          ${[1,2,3,4,5,6,7,8,9].map(n => `<button class="key" tabindex="-1" onclick="App.pinKey('${n}')">${n}</button>`).join('')}
          <button class="key ghost" tabindex="-1" onclick="App.pinClear()">Limpiar</button>
          <button class="key" tabindex="-1" onclick="App.pinKey('0')">0</button>
          <button class="key ghost" tabindex="-1" aria-label="Borrar" onclick="App.pinBack()">${backspaceIcon}</button>
        </div>
        ${note ? `<div class="auth-note">${shieldNote}<span>${C.esc(note)}</span></div>` : ''}
      </div>`;
    I.translateDom(el);
    el.scrollTop = 0;
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => { el.scrollTop = 0; });
    if (showBio) maybeAutoBiometric();
  }
  function refreshPinDots() {
    const dots = $('#pin-dots');
    if (!dots) return;
    dots.classList.remove('shake');
    $$('.pin-dot', dots).forEach((d, i) => d.classList.toggle('on', i < auth.buffer.length));
  }
  async function pinSubmit() {
    if (auth.busy) return;
    const pin = auth.buffer;
    if (auth.mode === 'setup') {
      if (!auth.first) {
        auth.first = pin; auth.buffer = ''; renderAuth(); return;
      }
      if (pin !== auth.first) {
        auth.first = ''; auth.buffer = '';
        renderAuth('Los PIN no coinciden. Empieza de nuevo.');
        return;
      }
      auth.busy = true;
      try {
        const st = C.defaultState();
        st.settings.language = I.getLang();
        st.settings.locale = I.locale();
        const res = await C.createVault(pin, st);
        state = st; vaultKey = res.key;
        auth.buffer = ''; auth.first = '';
        enterApp();
      } catch (e) { auth.busy = false; auth.buffer = ''; renderAuth('No se pudo crear la bóveda: ' + e.message); }
      return;
    }
    await unlockWithPin(pin, false);
  }
  async function unlockWithPin(pin, fromBiometric) {
    if (auth.busy) return;
    auth.busy = true;
    try {
      const res = await C.unlockVault(pin);
      state = C.normalizeState(res.state);
      vaultKey = res.key;
      auth.buffer = '';
      auth.bioPrompting = false;
      enterApp();
    } catch (e) {
      auth.busy = false; auth.buffer = ''; auth.bioPrompting = false;
      if (fromBiometric && e && e.code === 'BAD_PIN') {
        C.biometricDisableNative();
        renderAuth('El acceso biométrico ya no es válido. Usa tu PIN.');
      } else {
        renderAuth(e.code === 'BAD_PIN' ? 'PIN incorrecto. Inténtalo de nuevo.' : 'Error al desbloquear: ' + e.message);
      }
    }
  }
  function maybeAutoBiometric() {
    if (auth.mode !== 'unlock' || auth.bioAutoTried || unlocked || auth.busy || auth.bioPrompting) return;
    const bio = C.biometricStatus();
    if (!bio.available || !bio.enabled) return;
    auth.bioAutoTried = true;
    setTimeout(() => {
      if (!unlocked && auth.mode === 'unlock' && !auth.busy && !auth.bioPrompting && !(($('#modal-root') || {}).innerHTML || '').trim()) {
        triggerBiometricUnlock();
      }
    }, 350);
  }
  async function triggerBiometricUnlock() {
    if (unlocked || auth.mode !== 'unlock' || auth.busy || auth.bioPrompting) return;
    const bio = C.biometricStatus();
    if (!bio.available || !bio.enabled) { renderAuth(); return; }
    auth.bioAutoTried = true;
    auth.bioPrompting = true;
    const btn = $('.biometric-btn'); if (btn) { btn.disabled = true; }
    try {
      const res = await C.biometricUnlockNative(I.tr('Desbloquear Securo Local'), I.tr('Usa tu huella o rostro'), I.tr('Usar PIN'));
      const pin = res && res.pin;
      if (!/^\d{6}$/.test(String(pin || ''))) throw new Error('Credencial biométrica no válida');
      auth.bioPrompting = false;
      await unlockWithPin(pin, true);
    } catch (e) {
      auth.bioPrompting = false;
      const msg = (e && e.message) ? String(e.message) : '';
      if (/cancel/i.test(msg)) {
        renderAuth();
      } else if (/válida|cambi|activado|disponible/i.test(msg)) {
        if (/válida|cambi|activado/i.test(msg)) C.biometricDisableNative();
        renderAuth(msg);
      } else {
        toast('No se pudo desbloquear con biometría', 'error');
        renderAuth();
      }
    }
  }
  function enterApp() {
    unlocked = true;
    const uiLang = I.getLang();
    if (state.settings) { state.settings.language = uiLang; state.settings.locale = I.locale(); }
    $('#auth-screen').classList.add('hidden');
    $('#app-shell').classList.remove('hidden');
    $('#bottom-nav').classList.remove('hidden');
    const created = C.generateRecurring(state, C.todayISO());
    const linkedTransfers = C.linkTransfers(state);
    persist();
    if (created > 0) toast(`${created} movimiento${created === 1 ? '' : 's'} recurrente${created === 1 ? '' : 's'} generado${created === 1 ? '' : 's'}`, 'success');
    else if (linkedTransfers > 0) toast(`${linkedTransfers} traspaso${linkedTransfers === 1 ? '' : 's'} detectado${linkedTransfers === 1 ? '' : 's'}`, 'success');
    screen = 'home';
    renderApp();
    if (window.__pendingBankCallbackUrl) {
      const pendingUrl = window.__pendingBankCallbackUrl;
      window.__pendingBankCallbackUrl = null;
      setTimeout(() => handleBankCallback(pendingUrl), 400);
    }
    if (window.__pendingCashExpense) {
      window.__pendingCashExpense = false;
      setTimeout(() => openCashExpense(), 350);
    }
    // recordatorio de copia
    const last = state.meta && state.meta.lastBackup;
    if (state.transactions.length > 8 && (!last || (Date.now() - new Date(last).getTime()) > 30 * 86400000)) {
      setTimeout(() => toast('Recuerda hacer una copia de seguridad en Ajustes'), 1400);
    }
    if (!window.__pendingBankCallbackUrl && typeof AndroidBridge !== 'undefined' && AndroidBridge.getCapturedCallback) {
      try {
        const captured = AndroidBridge.getCapturedCallback();
        if (captured && C.loadPendingAuth()) {
          window.__pendingBankCallbackUrl = captured;
          setTimeout(() => {
            const u = window.__pendingBankCallbackUrl;
            window.__pendingBankCallbackUrl = null;
            if (u) handleBankCallback(u);
          }, 300);
        }
      } catch (e) {}
    }
  }
  function lockApp(skipBio) {
    if (!unlocked) return;
    unlocked = false; state = null; vaultKey = null; bankFlow = null;
    stopBankPolling();
    if (typeof AndroidBridge !== 'undefined' && AndroidBridge.stopCallbackServer) { try { AndroidBridge.stopCallbackServer(); } catch (e) {} }
    closeModal();
    auth.mode = 'unlock'; auth.buffer = ''; auth.first = ''; auth.busy = false;
    auth.bioPrompting = false; auth.bioAutoTried = !!skipBio;
    $('#app-shell').classList.add('hidden');
    $('#bottom-nav').classList.add('hidden');
    $('#fab').classList.add('hidden');
    const scr = $('#screen'); if (scr) scr.innerHTML = '';
    $('#auth-screen').classList.remove('hidden');
    renderAuth();
  }
  window.__onAppPause = function () { if (!document.hidden) hiddenAt = Date.now(); };
  window.__onAppResume = function () {
    if (unlocked && !bankFlow && hiddenAt && Date.now() - hiddenAt > 120000) lockApp();
    hiddenAt = 0;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (unlocked && !bankFlow && hiddenAt && Date.now() - hiddenAt > 120000) lockApp();
  });
  window.__handleBack = function () {
    if ($('#modal-root').innerHTML.trim()) {
      if (modalType === 'bankWait') cancelBankFlow();
      else closeModal();
      return true;
    }
    if (unlocked && screen !== 'home') { go('home'); return true; }
    return false;
  };

  // ---------- persistencia ----------
  let savePromise = Promise.resolve();
  function persist() {
    if (!state || !vaultKey) return savePromise;
    const st = state, key = vaultKey;
    savePromise = savePromise.then(() => C.writeVault(st, key)).catch(e => console.error(e));
    return savePromise;
  }

  // ---------- navegación / render ----------
  const NAV = [
    { id: 'home', label: 'Inicio', icon: 'home' },
    { id: 'movements', label: 'Movimientos', icon: 'list' },
    { id: 'budgets', label: 'Presupuestos', icon: 'pie' },
    { id: 'investments', label: 'Inversión', icon: 'chart' },
    { id: 'goals', label: 'Metas', icon: 'target' },
    { id: 'settings', label: 'Ajustes', icon: 'settings' }
  ];
  function go(id) {
    if (screen === id) { renderApp(); return; }
    screen = id;
    renderApp();
    window.scrollTo(0, 0);
  }
  function renderApp() {
    if (!unlocked) return;
    try { if (C.syncDailyBudget(state, C.todayISO())) persist(); } catch (e) { /* no bloquear la UI */ }
    const titles = { home: 'Inicio', movements: 'Movimientos', budgets: 'Presupuestos', investments: 'Inversiones', goals: 'Metas', settings: 'Ajustes' };
    $('#topbar-title').textContent = titles[screen] || 'Securo Local';
    const total = C.totalBalance(state);
    let subtitle = 'Datos cifrados en este dispositivo';
    if (screen === 'home') subtitle = `${C.activeAccounts(state).length} cuenta${C.activeAccounts(state).length === 1 ? '' : 's'}`;
    $('#topbar-sub').textContent = subtitle;
    $('#topbar-actions').innerHTML = `
      <button class="icon-btn" aria-label="Bloquear" onclick="App.lock()">${icon('lock')}</button>`;
    $('#nav-inner').innerHTML = NAV.map(n => {
      const active = screen === n.id;
      return `<button class="nav-item ${active ? 'active' : ''}" onclick="App.go('${n.id}')">
        ${icon(n.icon)}<span>${n.label}</span>
      </button>`;
    }).join('');
    const fab = $('#fab');
    const showFab = ['home', 'movements'].includes(screen);
    fab.classList.toggle('hidden', !showFab);
    fab.innerHTML = icon('plus');
    fab.onclick = function () { openTxModal(); };
    $('#screen').innerHTML = screen === 'home' ? renderHome()
      : screen === 'movements' ? renderMovements()
      : screen === 'budgets' ? renderBudgets()
      : screen === 'investments' ? renderInvestments()
      : screen === 'goals' ? renderGoals()
      : renderSettings();
    I.translateDom(document.body);
    updateDailyWidget();
  }
  function updateDailyWidget() {
    try {
      if (typeof AndroidBridge === 'undefined' || !AndroidBridge.updateDailyWidget) return;
      const info = C.dailyBudgetInfo(state);
      AndroidBridge.updateDailyWidget(info ? fmtMoney(info.availableToday) : '—', info ? '1' : '0');
    } catch (e) { /* widget opcional */ }
  }

  // ---------- Inicio ----------
  function renderHome() {
    const ym = C.todayISO().slice(0, 7);
    const sum = C.monthSummary(state, ym);
    const accounts = C.activeAccounts(state);
    const budgets = C.budgetStatus(state, ym);
    const totalBudget = budgets.reduce((s, b) => s + b.limit, 0);
    const totalSpentBudget = budgets.reduce((s, b) => s + b.spent, 0);
    const recent = state.transactions.filter(t => !t.groupId).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 6);
    const connections = (state.bank && state.bank.connections) || [];
    const trCfg = state.tradeRepublic || {};
    const trConfigured = !!(trCfg.phone && trCfg.pin);
    const connectionCount = connections.length + (trConfigured ? 1 : 0);
    const expired = connections.some(c => c.status === 'expired');
    const topCats = Object.entries(sum.byCategory).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maxCat = topCats.length ? topCats[0][1] : 1;

    let html = `
      <div class="balance-card">
        <div class="balance-label">Saldo total</div>
        <div class="balance-amount">${fmtMoney(totalBalanceDisplay())}</div>
        <div class="balance-row">
          <div class="balance-chip"><small>Ingresos del mes</small><b>+${fmtMoney(sum.income)}</b></div>
          <div class="balance-chip"><small>Gastos del mes</small><b>${sum.expense >= 0 ? '−' : '+'}${fmtMoney(Math.abs(sum.expense))}</b></div>
        </div>
      </div>`;

    if (!accounts.length) {
      html += `
        <div class="card" style="margin-top:14px;text-align:center">
          <div style="font-size:34px;margin-bottom:6px">👋</div>
          <h2 style="font-size:17px">Empieza con tu primera cuenta</h2>
          <p class="hint" style="margin:6px 0 14px">Añádela a mano o conecta tu banco europeo con Enable Banking. Todo se guarda cifrado en este móvil.</p>
          <div class="form-actions">
            <button class="btn btn-primary" onclick="App.openAccountModal()">Añadir cuenta</button>
            <button class="btn" onclick="App.openConnectBank()">Conectar banco</button>
          </div>
        </div>`;
    }

    if (connectionCount) {
      const lastSync = connections.filter(c => c.lastSyncAt).map(c => c.lastSyncAt)
        .concat(trConfigured && trCfg.lastSyncAt ? [trCfg.lastSyncAt] : [])
        .sort().pop();
      html += `
        <div class="card" style="margin-top:12px;display:flex;align-items:center;gap:12px">
          <div class="row-icon">${icon('bank')}</div>
          <div class="row-main">
            <div class="row-title">Bancos conectados</div>
            <div class="row-sub">${connectionCount} conexión${connectionCount === 1 ? '' : 'es'} · ${lastSync ? 'Última sync: ' + new Date(lastSync).toLocaleDateString(I.locale()) : 'Sin sincronizar'}</div>
          </div>
          <button class="btn btn-sm ${expired ? 'btn-danger' : 'btn-primary'}" onclick="App.syncAllBanks()">${expired ? 'Reconectar' : 'Sincronizar'}</button>
        </div>`;
      if (expired) html += `<div class="hint-box warn" style="margin-top:10px">Alguna conexión bancaria ha caducado. Entra en Ajustes → Banco para reconectarla.</div>`;
    }

    const dinfo = C.dailyBudgetInfo(state);
    const savedStat = `<div class="stat-card"><small>Ahorro del mes</small><b class="${sum.net >= 0 ? 'income-text' : 'expense-text'}">${sum.net >= 0 ? '+' : '−'}${fmtMoney(Math.abs(sum.net))}</b></div>`;
    const tomorrowSub = dinfo ? `<span class="hint" style="display:block;margin-top:2px;font-size:10.5px">Mañana: ${fmtMoney(dinfo.nextDaily)}/día</span>` : '';
    const dailyStatBtn = (span) => span
      ? `<button class="stat-card" style="grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;font:inherit;color:inherit;cursor:pointer" onclick="App.openDailyBudgetModal()">
          <span><small style="margin:0">Presupuesto diario</small>${tomorrowSub}</span><b style="white-space:nowrap">${fmtMoney(dinfo.availableToday)}/día</b>
        </button>`
      : `<button class="stat-card" style="display:block;text-align:left;font:inherit;color:inherit;cursor:pointer" onclick="App.openDailyBudgetModal()">
          <small>Presupuesto diario</small><b style="white-space:nowrap">${fmtMoney(dinfo.availableToday)}/día</b>${tomorrowSub}
        </button>`;
    html += `<div class="grid2" style="margin-top:14px">${savedStat}`;
    if (budgets.length) {
      html += `<div class="stat-card"><small>Presupuestos</small><b>${fmtMoney(Math.max(0, totalBudget - totalSpentBudget))} libres</b></div>`;
      if (dinfo) html += dailyStatBtn(true);
    } else if (dinfo) {
      html += dailyStatBtn(false);
    } else {
      html += `<div class="stat-card"><small>Presupuestos</small><b>Sin definir</b></div>`;
    }
    html += `</div>`;

    if (budgets.length) {
      html += `<div class="section-head"><h2>Presupuestos del mes</h2><button class="link-btn" onclick="App.go('budgets')">Ver todos</button></div>
        <div class="card">`;
      budgets.slice(0, 3).forEach(b => {
        const cat = catOf(b.categoryId);
        const cls = b.pct >= 100 ? 'over' : b.pct >= 80 ? 'warn' : '';
        html += `<div class="budget-item">
          <div class="budget-top"><span style="font-size:20px">${cat.emoji}</span><div style="flex:1"><b style="font-size:14px">${C.esc(cat.name)}</b></div><span style="font-size:13px;font-weight:600">${fmtMoney(b.spent)} <span style="color:var(--muted);font-weight:400">/ ${fmtMoney(b.limit)}</span></span></div>
          <div class="bar ${cls}"><span style="width:${Math.min(100, b.pct)}%"></span></div>
        </div>`;
      });
      html += `</div>`;
    }

    if (topCats.length) {
      html += `<div class="section-head"><h2>Gastos por categoría</h2></div><div class="card">`;
      topCats.forEach(([cid, amt]) => {
        const cat = catOf(cid);
        html += `<div style="padding:7px 0">
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px">
            <span>${cat.emoji} ${C.esc(cat.name)}</span><b>${fmtMoney(amt)}</b>
          </div>
          <div class="bar"><span style="width:${Math.max(4, (amt / maxCat) * 100)}%;background:${C.esc(cat.color || '#0f9d7a')}"></span></div>
        </div>`;
      });
      html += `</div>`;
    }

    html += `<div class="section-head"><h2>Movimientos recientes</h2><button class="link-btn" onclick="App.go('movements')">Ver todos</button></div>`;
    if (!recent.length) {
      html += `<div class="card empty"><span class="big">🧾</span>Sin movimientos todavía.<br>Añade uno con el botón + o importa un extracto.</div>`;
    } else {
      html += `<div class="card"><div class="list">${recent.map(txRowHtml).join('')}</div></div>`;
    }
    return html;
  }
  function totalBalanceDisplay() {
    return C.totalBalance(state);
  }
  function txRowHtml(tx) {
    if (tx.isGroup) return groupRowHtml(tx);
    const sign = tx.type === 'expense' ? '−' : tx.type === 'income' ? '+' : '';
    const amountHtml = tx.type === 'transfer'
      ? `<div class="tx-amount transfer"><span class="transfer-tag">Traspaso</span><span>${fmtMoney(tx.amount, tx.currency)}</span></div>`
      : `<div class="tx-amount ${tx.type}">${sign}${fmtMoney(tx.amount, tx.currency)}</div>`;
    return `<button class="tx-row" onclick="App.openTxModal('${tx.id}')">
      <div class="tx-icon">${txIcon(tx)}</div>
      <div class="tx-main"><div class="tx-title">${C.esc(txTitle(tx))}</div><div class="tx-sub">${C.esc(txSubtitle(tx))} · ${fmtDate(tx.date)}</div></div>
      ${amountHtml}
    </button>`;
  }
  function groupRowHtml(g) {
    const members = C.groupMembers(state, g.id);
    const expanded = ui.expandedGroups.has(g.id);
    const title = g.groupName || (members[0] ? txTitle(members[0]) : 'Traspaso asociado');
    const accNames = [];
    for (const m of members) {
      const from = accName(m.accountId), to = m.toAccountId ? accName(m.toAccountId) : '';
      if (from && from !== '—' && !accNames.includes(from)) accNames.push(from);
      if (to && to !== '—' && !accNames.includes(to)) accNames.push(to);
    }
    const sub = `${members.length} movimiento${members.length === 1 ? '' : 's'} asociado${members.length === 1 ? '' : 's'}${accNames.length ? ' · ' + accNames.join(' ↔ ') : ''}`;
    return `<div class="group-block">
      <button class="tx-row group-row" onclick="App.toggleGroup('${g.id}')">
        <div class="tx-icon">${icon('swap')}</div>
        <div class="tx-main"><div class="tx-title">${C.esc(title)}</div><div class="tx-sub">${C.esc(sub)}</div></div>
        <div class="tx-amount transfer"><span class="transfer-tag">Traspaso</span><span>${fmtMoney(g.amount, g.currency)}</span></div>
        <span class="group-chevron ${expanded ? 'open' : ''}">${icon('chevron')}</span>
      </button>
      ${expanded ? `<div class="group-detail">
        <div class="list">${members.map(m => txRowHtml(m)).join('')}</div>
        <div class="inline-actions">
          <button class="btn btn-sm" onclick="App.openGroupModal('${g.id}')">Editar grupo</button>
          <button class="btn btn-sm btn-danger" onclick="App.dissolveGroup('${g.id}')">Deshacer</button>
        </div>
      </div>` : ''}
    </div>`;
  }
  function toggleGroup(gid) {
    if (ui.expandedGroups.has(gid)) ui.expandedGroups.delete(gid);
    else ui.expandedGroups.add(gid);
    renderApp();
  }

  // ---------- Movimientos ----------
  function renderMovements() {
    const accs = C.activeAccounts(state);
    return `
      <div class="month-nav">
        <button class="icon-btn" onclick="App.shiftMonth(-1)">${icon('back')}</button>
        <b>${monthLabel(ui.month)}</b>
        <button class="icon-btn" onclick="App.shiftMonth(1)">${icon('chevron')}</button>
      </div>
      <div class="search-box">${icon('search', 'style="width:18px;height:18px;color:#94a3b8"')}<input placeholder="Buscar concepto, comercio, nota…" value="${C.esc(ui.search)}" oninput="App.onSearch(this.value)"></div>
      <div class="chip-row">
        ${[['all', 'Todos'], ['expense', 'Gastos'], ['income', 'Ingresos'], ['transfer', 'Traspasos']].map(([k, l]) =>
          `<button class="chip ${ui.filter === k ? 'active' : ''}" onclick="App.setFilter('${k}')">${l}</button>`).join('')}
        ${accs.length > 1 ? `<select class="chip" style="padding:7px 10px" onchange="App.setAccountFilter(this.value)">
          <option value="">Todas las cuentas</option>
          ${accs.map(a => `<option value="${a.id}" ${ui.accountFilter === a.id ? 'selected' : ''}>${C.esc(a.name)}</option>`).join('')}
        </select>` : ''}
      </div>
      <div id="tx-list">${renderTxListHtml()}</div>`;
  }
  function filteredTx() {
    const q = C.normText(ui.search);
    return state.transactions.filter(tx => {
      if (tx.groupId) return false; // los miembros se ven dentro de su grupo
      if (C.monthOf(tx.date) !== ui.month) return false;
      if (ui.filter !== 'all' && tx.type !== ui.filter) return false;
      const members = tx.isGroup ? C.groupMembers(state, tx.id) : null;
      if (ui.accountFilter) {
        if (tx.isGroup) {
          if (!members.some(m => m.accountId === ui.accountFilter || m.toAccountId === ui.accountFilter)) return false;
        } else if (tx.accountId !== ui.accountFilter && tx.toAccountId !== ui.accountFilter) return false;
      }
      if (q) {
        let hay;
        if (tx.isGroup) {
          hay = C.normText([tx.groupName, ...members.map(m => [txTitle(m), txSubtitle(m), catOf(m.categoryId).name].join(' '))].join(' '));
        } else {
          hay = C.normText([tx.payee, tx.note, catOf(tx.categoryId).name, txTitle(tx), accName(tx.accountId)].join(' '));
        }
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }
  function renderGroupedTxHtml(list) {
    if (!list.length) return '';
    let html = '';
    let currentDate = null;
    list.forEach(tx => {
      if (tx.date !== currentDate) {
        if (currentDate) html += `</div></div>`;
        currentDate = tx.date;
        html += `<div class="day-head"><span>${C.esc(fmtDateLong(tx.date))}</span><span>${C.esc(fmtDate(tx.date))}</span></div><div class="card" style="padding:6px 14px"><div class="list">`;
      }
      html += txRowHtml(tx);
    });
    if (currentDate) html += `</div></div>`;
    return html;
  }
  function renderTxListHtml() {
    const list = filteredTx();
    if (!list.length) return `<div class="card empty" style="margin-top:12px"><span class="big">🔎</span>No hay movimientos con estos filtros.</div>`;
    let html = '';
    let currentDate = null, dayTotal = 0;
    const flushDay = () => {
      if (!currentDate) return;
      // el total del día se muestra en la cabecera siguiente; simplificamos
    };
    list.forEach(tx => {
      if (tx.date !== currentDate) {
        if (currentDate) html += `</div></div>`;
        currentDate = tx.date;
        html += `<div class="day-head"><span>${C.esc(fmtDateLong(tx.date))}</span><span>${C.esc(fmtDate(tx.date))}</span></div><div class="card" style="padding:6px 14px"><div class="list">`;
      }
      html += txRowHtml(tx);
    });
    if (currentDate) html += `</div></div>`;
    const sum = C.monthSummary(state, ui.month);
    html += `<div class="grid2" style="margin-top:14px">
      <div class="stat-card"><small>Ingresos del mes</small><b class="income-text">+${fmtMoney(sum.income)}</b></div>
      <div class="stat-card"><small>Gastos del mes</small><b class="${sum.expense >= 0 ? 'expense-text' : 'income-text'}">${sum.expense >= 0 ? '−' : '+'}${fmtMoney(Math.abs(sum.expense))}</b></div>
    </div>`;
    return html;
  }
  function updateTxList() {
    const el = $('#tx-list');
    if (el) { el.innerHTML = renderTxListHtml(); I.translateDom(el); }
  }

  // ---------- Presupuestos ----------
  function dailyBudgetCardHtml() {
    const info = C.dailyBudgetInfo(state);
    if (!info) {
      return `<button class="card" style="display:block;width:100%;text-align:left;margin-bottom:14px;font:inherit;color:inherit;cursor:pointer" onclick="App.openDailyBudgetModal()">
        <div style="display:flex;gap:12px;align-items:center">
          <div class="row-icon" style="background:#fff4e0">🌾</div>
          <div class="row-main"><div class="row-title">Presupuesto diario</div><div class="row-sub">Estilo Buckwheat: cuánto puedes gastar hoy</div></div>
          <span class="row-chevron">${icon('chevron')}</span>
        </div>
        <div class="btn btn-primary btn-block" style="margin-top:12px;pointer-events:none">Crear presupuesto diario</div>
      </button>`;
    }
    const avail = info.availableToday;
    return `<button class="card" style="display:block;width:100%;text-align:left;margin-bottom:14px;font:inherit;color:inherit;cursor:pointer" onclick="App.openDailyBudgetModal()">
      <div style="display:flex;align-items:center;gap:12px">
        <div class="row-icon" style="background:#fff4e0">🌾</div>
        <div class="row-main">
          <div class="row-title">Presupuesto diario ${info.ended ? '· finalizado' : ''}</div>
          <div class="row-sub">${info.ended ? 'Periodo terminado' : (info.beforeStart ? `Empieza el ${fmtDate(info.startDate)} · Mañana: ${fmtMoney(info.nextDaily)}/día` : `Quedan ${fmtMoney(info.remaining)} · ${info.restDays} día${info.restDays === 1 ? '' : 's'} · Mañana: ${fmtMoney(info.nextDaily)}/día`)}</div>
        </div>
        <div style="text-align:right">
          <div class="hint">${info.ended ? 'Gastado' : 'Disponible hoy'}</div>
          <b style="font-size:17px" class="${!info.ended && avail < 0 ? 'expense-text' : ''}">${fmtMoney(info.ended ? info.totalSpent : avail)}</b>
        </div>
      </div>
    </button>`;
  }

  function renderBudgets() {
    const ym = ui.budgetMonth;
    const list = C.budgetStatus(state, ym);
    const totalLimit = list.reduce((s, b) => s + b.limit, 0);
    const totalSpent = list.reduce((s, b) => s + b.spent, 0);
    const pct = totalLimit > 0 ? Math.min(100, (totalSpent / totalLimit) * 100) : 0;
    let html = dailyBudgetCardHtml() + `
      <div class="section-head" style="margin-top:4px"><h2>Presupuestos por categoría</h2></div>
      <div class="month-nav">
        <button class="icon-btn" onclick="App.shiftBudgetMonth(-1)">${icon('back')}</button>
        <b>${monthLabel(ym)}</b>
        <button class="icon-btn" onclick="App.shiftBudgetMonth(1)">${icon('chevron')}</button>
      </div>`;
    if (!list.length) {
      html += `<div class="card empty"><span class="big">🎯</span>Aún no tienes presupuestos.<br>Crea un límite mensual por categoría para controlar tus gastos.</div>`;
    } else {
      html += `<div class="card">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px">
          <div><small style="color:var(--muted);font-size:12px">Total presupuestado</small><div style="font-size:22px;font-weight:800">${fmtMoney(totalSpent)} <span style="font-size:13px;color:var(--muted);font-weight:500">de ${fmtMoney(totalLimit)}</span></div></div>
          <span class="badge ${pct >= 100 ? 'red' : pct >= 80 ? 'amber' : 'green'}">${Math.round((totalSpent / totalLimit) * 100)}%</span>
        </div>
        <div class="bar ${pct >= 100 ? 'over' : pct >= 80 ? 'warn' : ''}"><span style="width:${pct}%"></span></div>
        <div class="hint" style="margin-top:8px">${totalLimit - totalSpent >= 0 ? `Te quedan ${fmtMoney(totalLimit - totalSpent)} este mes.` : `Has superado el presupuesto en ${fmtMoney(totalSpent - totalLimit)}.`}</div>
      </div>
      <div class="section-head"><h2>Por categoría</h2><button class="link-btn" onclick="App.openBudgetModal()">+ Añadir</button></div>
      <div class="card">`;
      list.forEach(b => {
        const cat = catOf(b.categoryId);
        const cls = b.pct >= 100 ? 'over' : b.pct >= 80 ? 'warn' : '';
        html += `<button class="budget-item" style="display:block;width:100%;border:0;background:none;text-align:left" onclick="App.openBudgetModal('${b.id}')">
          <div class="budget-top">
            <div class="tx-icon" style="background:${C.esc(cat.color || '#0f9d7a')}22">${cat.emoji}</div>
            <div style="flex:1"><b style="font-size:14.5px">${C.esc(cat.name)}</b><div class="hint">${b.remaining >= 0 ? `Quedan ${fmtMoney(b.remaining)}` : `Excedido ${fmtMoney(-b.remaining)}`}</div></div>
            <div style="text-align:right"><b style="font-size:14px">${fmtMoney(b.spent)}</b><div class="hint">de ${fmtMoney(b.limit)}</div></div>
          </div>
          <div class="bar ${cls}"><span style="width:${Math.min(100, b.pct)}%"></span></div>
        </button>`;
      });
      html += `</div>`;
    }
    html += `<div style="margin-top:14px"><button class="btn btn-primary btn-block" onclick="App.openBudgetModal()">${icon('plus')} Añadir presupuesto</button></div>`;
    return html;
  }

  // ---------- Metas ----------
  function renderGoals() {
    const goals = state.goals.map(C.goalInfo);
    let html = '';
    if (!goals.length) {
      html += `<div class="card empty"><span class="big">🏆</span>Aún no tienes metas de ahorro.<br>Crea un objetivo (viaje, fondo de emergencia…) y la app calcula cuánto guardar al mes.</div>`;
    } else {
      goals.forEach(g => {
        html += `<div class="card goal-card">
          <div class="goal-top">
            <div class="goal-emoji">${C.esc(g.emoji || '🎯')}</div>
            <div style="flex:1;min-width:0">
              <div style="font-weight:700;font-size:15.5px">${C.esc(g.name)}</div>
              <div class="hint">${g.deadline ? `Objetivo: ${fmtDate(g.deadline)}${g.monthlyNeeded != null ? ` · ${fmtMoney(g.monthlyNeeded)}/mes` : ''}` : 'Sin fecha límite'}</div>
            </div>
            <button class="icon-btn" style="width:34px;height:34px" onclick="App.openGoalModal('${g.id}')">${icon('edit')}</button>
          </div>
          <div class="goal-amounts"><b>${fmtMoney(g.current)}</b><span>de ${fmtMoney(g.target)} · ${Math.round(g.pct)}%</span></div>
          <div class="bar ${g.pct >= 100 ? '' : ''}"><span style="width:${g.pct}%;background:${C.esc(g.color || '#0f9d7a')}"></span></div>
          <div class="goal-actions">
            <button class="btn btn-sm btn-primary" style="flex:1" onclick="App.openGoalContribution('${g.id}')">${icon('plus')} Aportar</button>
            <span class="hint" style="align-self:center">${g.remaining > 0 ? `Faltan ${fmtMoney(g.remaining)}` : '¡Meta conseguida! 🎉'}</span>
          </div>
        </div>`;
      });
    }
    html += `<div style="margin-top:14px"><button class="btn btn-primary btn-block" onclick="App.openGoalModal()">${icon('plus')} Añadir meta</button></div>`;
    return html;
  }

  // ---------- Presupuesto diario estilo Buckwheat ----------
  function renderDaily() {
    const linkBack = `<button class="link-btn" style="padding-left:0;margin-bottom:6px" onclick="App.go('budgets')">← Presupuestos</button>`;
    const info = C.dailyBudgetInfo(state);
    if (!info) {
      return `${linkBack}
        <div class="card" style="text-align:center;padding:24px 18px">
          <div style="font-size:40px;margin-bottom:8px">🌾</div>
          <h2 style="font-size:18px">Presupuesto diario</h2>
          <p class="hint" style="margin:8px 0 16px;line-height:1.55">Al estilo Buckwheat: fijas un presupuesto total para un periodo (un mes, un viaje, unos días) y la app calcula cuánto puedes gastar cada día. Si un día gastas menos, el sobrante se reparte entre los días que quedan; si gastas más, el límite diario baja. Usa tus movimientos reales, así que no tienes que apuntar nada dos veces.</p>
          <button class="btn btn-primary btn-block" onclick="App.openDailyBudgetModal()">${icon('plus')} Crear presupuesto diario</button>
        </div>`;
    }
    const db = state.dailyBudget;
    const analytics = C.dailyBudgetAnalytics(state) || info;
    const ended = info.ended, before = info.beforeStart;
    const avail = info.availableToday;
    const pctTotal = db.amount > 0 ? Math.max(0, Math.min(100, (info.totalSpent / db.amount) * 100)) : 0;
    const periodTxs = state.transactions.filter(t => !t.isGroup && t.date >= db.startDate && t.date <= db.endDate && C.netExpenseOfTx(state, t) !== 0)
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const maxBar = Math.max(1, ...analytics.days.map(d => Math.max(0, d.spent)), info.dailyBudget || 0);
    const today = C.todayISO();

    let html = linkBack;
    if (ended) {
      html += `<div class="hint-box warn" style="margin-bottom:12px">Este periodo terminó el ${fmtDate(db.endDate)}. Puedes revisar la analítica o crear un presupuesto nuevo.</div>`;
    } else if (before) {
      html += `<div class="hint-box" style="margin-bottom:12px">El periodo empieza el ${fmtDate(db.startDate)}.</div>`;
    }

    html += `<div class="balance-card">
      <div class="balance-label">${ended ? 'Periodo finalizado' : before ? 'Empieza el ' + fmtDate(db.startDate) : 'Puedes gastar hoy'}</div>
      <div class="balance-amount">${ended ? fmtMoney(info.totalSpent) : fmtMoney(avail)}</div>
      <div class="balance-row">
        <div class="balance-chip"><small>Gastado hoy</small><b>${fmtMoney(info.spentToday)}</b></div>
        <div class="balance-chip"><small>Restante del periodo</small><b>${fmtMoney(info.remaining)}</b></div>
      </div>
    </div>`;

    html += `<div class="card" style="margin-top:12px">
      <div class="budget-top">
        <div class="tx-icon" style="background:#fff4e0">🌾</div>
        <div style="flex:1"><b style="font-size:14.5px">${fmtDate(db.startDate)} – ${fmtDate(db.endDate)}</b>
          <div class="hint">${info.totalDays} día${info.totalDays === 1 ? '' : 's'} · ${ended ? 'finalizado' : `${info.restDays} día${info.restDays === 1 ? '' : 's'} restantes`}</div></div>
        <span class="badge ${info.remaining < 0 ? 'red' : 'green'}">${fmtMoney(info.remaining)} restantes</span>
      </div>
      <div style="margin-top:10px">
        <div class="bar ${pctTotal >= 100 ? 'over' : pctTotal >= 80 ? 'warn' : ''}"><span style="width:${pctTotal}%"></span></div>
        <div class="hint" style="margin-top:5px">${Math.round(pctTotal)}% del presupuesto total usado${info.remaining < 0 ? ` · excedido en ${fmtMoney(-info.remaining)}` : ''}</div>
      </div>
      ${!before && !ended ? `<div class="hint" style="margin-top:8px">Tope de hoy: <b>${fmtMoney(info.todayBudget)}</b> · Mañana: <b>${fmtMoney(info.nextDaily)}/día</b></div>` : ''}
      ${!ended && !before && info.spentToday > info.todayBudget ? `<div class="hint-box warn" style="margin-top:8px">Hoy has gastado ${fmtMoney(info.spentToday)}; has superado el tope de hoy (${fmtMoney(info.todayBudget)}). Mañana tendrás ${fmtMoney(info.nextDaily)}/día.</div>` : ''}
      ${!ended ? `<div class="inline-actions" style="margin-top:12px">
        <button class="btn btn-sm btn-primary" onclick="App.dailyAddExpense()">${icon('plus')} Añadir gasto</button>
        <button class="btn btn-sm" onclick="App.openDailyBudgetModal()">${icon('edit')} Editar</button>
      </div>` : `<div class="inline-actions" style="margin-top:12px">
        <button class="btn btn-sm btn-primary" onclick="App.openDailyBudgetModal()">${icon('plus')} Nuevo presupuesto</button>
        <button class="btn btn-sm" onclick="App.openDailyBudgetModal()">${icon('edit')} Editar</button>
      </div>`}
    </div>`;

    html += `<div class="grid2" style="margin-top:12px">
      <div class="stat-card"><small>Presupuesto total</small><b>${fmtMoney(db.amount)}</b></div>
      <div class="stat-card"><small>Gastado</small><b class="${info.remaining < 0 ? 'expense-text' : ''}">${fmtMoney(info.totalSpent)}</b></div>
      <div class="stat-card"><small>Restante</small><b class="${info.remaining < 0 ? 'expense-text' : 'income-text'}">${fmtMoney(info.remaining)}</b></div>
      <div class="stat-card"><small>Días restantes</small><b>${ended ? 0 : info.restDays}</b></div>
    </div>`;

    // Analítica
    html += `<div class="section-head"><h2>Analítica del periodo</h2></div>
      <div class="card">
        <div class="hint" style="margin-bottom:4px">Gasto por día</div>
        <div class="daily-chart">${analytics.days.map(d => {
          const h = d.spent > 0 ? Math.max(3, Math.round((d.spent / maxBar) * 100)) : 0;
          const cls = d.spent > info.todayBudget && info.todayBudget > 0 ? 'over' : d.spent > 0 ? 'has' : '';
          return `<div class="daily-bar-wrap" title="${C.esc(d.date)}: ${C.esc(fmtMoney(d.spent))}"><div class="daily-bar ${cls} ${d.date === today ? 'today' : ''}" style="height:${h}%"></div></div>`;
        }).join('')}</div>
        <div class="hint" style="display:flex;justify-content:space-between;margin-top:4px"><span>${fmtDate(db.startDate)}</span><span>${fmtDate(db.endDate)}</span></div>
        <div class="divider"></div>
        <div class="kv"><span>Media por día</span><b>${fmtMoney(analytics.avgPerDay)}</b></div>
        <div class="kv"><span>Día con más gasto</span><b>${analytics.maxDay && analytics.maxDay.spent > 0 ? `${fmtDate(analytics.maxDay.date)} · ${fmtMoney(analytics.maxDay.spent)}` : '—'}</b></div>
        <div class="kv"><span>Días con gasto</span><b>${analytics.spendDaysCount} de ${analytics.elapsedCount || 0} transcurridos</b></div>
        <div class="kv"><span>Nº de gastos</span><b>${analytics.expenseCount}</b></div>
      </div>`;

    if (analytics.categories.length) {
      const maxCat = analytics.categories[0].amount || 1;
      html += `<div class="section-head"><h2>Por categoría</h2></div><div class="card">`;
      analytics.categories.slice(0, 8).forEach(({ id, amount }) => {
        const cat = catOf(id);
        html += `<div style="padding:7px 0">
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px"><span>${cat.emoji} ${C.esc(cat.name)}</span><b>${fmtMoney(amount)}</b></div>
          <div class="bar"><span style="width:${Math.max(4, (amount / maxCat) * 100)}%;background:${C.esc(cat.color || '#0f9d7a')}"></span></div>
        </div>`;
      });
      html += `</div>`;
    }

    html += `<div class="section-head"><h2>Movimientos del periodo</h2><span class="hint">${periodTxs.length}</span></div>`;
    if (!periodTxs.length) {
      html += `<div class="card empty"><span class="big">🧾</span>Sin gastos en este periodo todavía.<br>Añade uno con el botón +.</div>`;
    } else {
      html += `<div class="card"><div class="list">${periodTxs.map(txRowHtml).join('')}</div></div>`;
    }
    return html;
  }
  function openDailyBudgetModal() {
    const db = state.dailyBudget;
    const today = C.todayISO();
    const [y, m] = today.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    const eom = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
    const amount = db ? db.amount : '';
    const start = db ? db.startDate : today;
    const end = db ? db.endDate : eom;
    openModal('dailyBudget', `
      <div class="sheet-head"><h2>${db ? 'Editar presupuesto diario' : 'Nuevo presupuesto diario'}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveDailyBudget(event)">
        ${field('Presupuesto total', `<input class="input input-amount" id="db-amount" type="text" inputmode="decimal" placeholder="0,00" required value="${C.esc(amount)}" oninput="App.updateDailyPreview()" autocomplete="off">`)}
        <div class="grid2">
          ${field('Fecha inicio', `<input class="input" id="db-start" type="date" required value="${C.esc(start)}" onchange="App.updateDailyPreview()">`)}
          ${field('Fecha fin', `<input class="input" id="db-end" type="date" required value="${C.esc(end)}" onchange="App.updateDailyPreview()">`)}
        </div>
        <div class="field"><div class="hint-box" id="db-preview"></div></div>
        <div class="hint-box" style="margin-bottom:12px">El tope diario se calcula automáticamente: presupuesto restante ÷ días que quedan (hoy incluido). Si hoy gastas mucho, el restante baja y el tope diario de hoy y de los próximos días baja contigo. Los gastos del periodo salen de tus movimientos (gastos y Bizums/reembolsos con categoría de gasto). Los traspasos entre cuentas no cuentan.</div>
        <div class="form-actions">
          ${db ? `<button type="button" class="btn btn-danger" onclick="App.deleteDailyBudget()">${icon('trash')} Borrar</button>` : ''}
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
    updateDailyPreview();
  }
  function updateDailyPreview() {
    const el = $('#db-preview');
    if (!el) return;
    const amount = C.parseAmount(($('#db-amount') || {}).value || '');
    const start = ($('#db-start') || {}).value || '';
    const end = ($('#db-end') || {}).value || '';
    if (!(amount > 0) || !start || !end) { el.textContent = I.tr('Introduce un presupuesto y un periodo para ver cuánto tocaría por día.'); return; }
    if (end < start) { el.textContent = I.tr('La fecha fin no puede ser anterior al inicio.'); return; }
    const days = C.daysInclusive(start, end);
    el.textContent = I.tr(`${fmtMoney(amount)} en ${days} día${days === 1 ? '' : 's'} → unos ${fmtMoney(C.round2(amount / Math.max(1, days)))} por día.`);
  }
  async function saveDailyBudget(ev) {
    ev.preventDefault();
    const amount = C.parseAmount($('#db-amount').value);
    const startDate = $('#db-start').value;
    const endDate = $('#db-end').value;
    try {
      C.createDailyBudget(state, { amount, startDate, endDate }, C.todayISO());
      await persist();
      closeModal();
      renderApp();
      toast('Presupuesto diario guardado', 'success');
    } catch (e) { toast(e.message || 'Datos no válidos', 'error'); }
  }
  async function deleteDailyBudget() {
    const ok = await confirmDialog('Borrar presupuesto diario', 'Se borrará el presupuesto y su analítica. Los movimientos se conservan.', 'Borrar', true);
    if (!ok) { openDailyBudgetModal(); return; }
    state.dailyBudget = null;
    await persist();
    closeModal();
    toast('Presupuesto diario borrado');
    renderApp();
  }
  function dailyAddExpense() {
    App._newTxType = 'expense';
    openTxModal();
  }
  // ---------- Calculadoras ----------
  function fmtMonthsText(months) {
    const total = Math.max(0, Math.round(Number(months) || 0));
    const y = Math.floor(total / 12), m = total % 12;
    const isEn = I.getLang() === 'en';
    const parts = [];
    if (y > 0) parts.push(isEn ? `${y} year${y === 1 ? '' : 's'}` : `${y} año${y === 1 ? '' : 's'}`);
    if (m > 0 || !parts.length) parts.push(isEn ? `${m} month${m === 1 ? '' : 's'}` : `${m} mes${m === 1 ? '' : 'es'}`);
    return parts.join(isEn ? ' and ' : ' y ');
  }
  function openMortgageCalc() {
    openModal('mortgageCalc', `
      <div class="sheet-head"><h2>Calculadora de hipoteca</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <div class="card">
        ${field('Precio de la vivienda', `<input class="input" id="mc-price" type="text" inputmode="decimal" value="200000" oninput="App.calcMortgage()">`)}
        <div class="grid2">
          ${field('Entrada (%)', `<input class="input" id="mc-down" type="text" inputmode="decimal" value="20" oninput="App.calcMortgage()">`)}
          ${field('Plazo (años)', `<input class="input" id="mc-years" type="text" inputmode="decimal" value="30" oninput="App.calcMortgage()">`)}
        </div>
        <div class="grid2">
          ${field('Interés anual (%)', `<input class="input" id="mc-rate" type="text" inputmode="decimal" value="2,5" oninput="App.calcMortgage()">`)}
          ${field('Gastos de compra (%)', `<input class="input" id="mc-costs" type="text" inputmode="decimal" value="10" oninput="App.calcMortgage()">`)}
        </div>
        <div id="mc-results"></div>
        <button class="btn btn-block" style="margin-top:12px" onclick="App.closeModal()">Cerrar</button>
      </div>`);
    calcMortgage();
  }
  function calcMortgage() {
    const box = $('#mc-results');
    if (!box) return;
    const data = {
      price: C.parseAmount(($('#mc-price') || {}).value || ''),
      downPct: C.parseAmount(($('#mc-down') || {}).value || ''),
      years: C.parseAmount(($('#mc-years') || {}).value || ''),
      annualRate: C.parseAmount(($('#mc-rate') || {}).value || ''),
      costsPct: C.parseAmount(($('#mc-costs') || {}).value || '')
    };
    const r = C.calcMortgage(data);
    const interestPct = r.totalPaid > 0 ? (r.totalInterest / r.totalPaid) * 100 : 0;
    box.innerHTML = `
      <div class="balance-card" style="margin-top:14px;padding:16px">
        <div class="balance-label">Cuota mensual estimada</div>
        <div class="balance-amount" style="font-size:30px;margin:4px 0 0">${fmtMoney(r.monthlyPayment)}</div>
        ${r.months ? `<div class="hint" style="color:rgba(255,255,255,.78);margin-top:4px">${r.months} mensualidades · interés ${String(r.annualRate).replace('.', ',')} %</div>` : ''}
      </div>
      <div class="grid2" style="margin-top:10px">
        <div class="stat-card"><small>Importe financiado</small><b>${fmtMoney(r.loanAmount)}</b></div>
        <div class="stat-card"><small>Intereses totales</small><b class="expense-text">${fmtMoney(r.totalInterest)}</b></div>
        <div class="stat-card"><small>Total pagado al banco</small><b>${fmtMoney(r.totalPaid)}</b></div>
        <div class="stat-card"><small>Entrada</small><b>${fmtMoney(r.downPayment)}</b></div>
        <div class="stat-card"><small>Gastos de compra</small><b>${fmtMoney(r.costs)}</b></div>
        <div class="stat-card"><small>Dinero inicial necesario</small><b>${fmtMoney(r.initialCash)}</b></div>
      </div>
      <div class="card" style="margin-top:10px;box-shadow:none">
        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px"><span>Capital</span><b>${fmtMoney(r.loanAmount)}</b></div>
        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:8px"><span>Intereses</span><b>${fmtMoney(r.totalInterest)}</b></div>
        <div class="bar"><span style="width:${Math.max(0, Math.min(100, 100 - interestPct))}%;background:var(--primary)"></span></div>
        <div class="hint" style="margin-top:6px">Los intereses son el ${interestPct.toFixed(1).replace('.', ',')} % de lo que pagarás al banco. Coste total de la compra (precio + gastos): ${fmtMoney(r.totalPurchaseCost)}.</div>
      </div>`;
    I.translateDom(box);
  }
  function openSavingsCalc() {
    openModal('savingsCalc', `
      <div class="sheet-head"><h2>Calculadora de ahorro</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <div class="card">
        ${field('Meta de ahorro', `<input class="input" id="ms-goal" type="text" inputmode="decimal" value="10000" oninput="App.calcSavings()">`)}
        <div class="grid2">
          ${field('Ya ahorrado', `<input class="input" id="ms-initial" type="text" inputmode="decimal" value="0" oninput="App.calcSavings()">`)}
          ${field('Aportación mensual', `<input class="input" id="ms-monthly" type="text" inputmode="decimal" value="200" oninput="App.calcSavings()">`)}
        </div>
        <div class="grid2">
          ${field('Rentabilidad anual (%)', `<input class="input" id="ms-rate" type="text" inputmode="decimal" value="2" oninput="App.calcSavings()">`)}
          ${field('Plazo en años (opcional)', `<input class="input" id="ms-years" type="text" inputmode="decimal" value="5" oninput="App.calcSavings()">`)}
        </div>
        <div id="ms-results"></div>
        <button class="btn btn-block" style="margin-top:12px" onclick="App.closeModal()">Cerrar</button>
      </div>`);
    calcSavings();
  }
  function calcSavings() {
    const box = $('#ms-results');
    if (!box) return;
    const data = {
      goal: C.parseAmount(($('#ms-goal') || {}).value || ''),
      initial: C.parseAmount(($('#ms-initial') || {}).value || ''),
      monthly: C.parseAmount(($('#ms-monthly') || {}).value || ''),
      annualRate: C.parseAmount(($('#ms-rate') || {}).value || ''),
      years: C.parseAmount(($('#ms-years') || {}).value || '')
    };
    const r = C.calcSavings(data);
    let mainLabel, mainValue, sub = '';
    if (r.goal <= 0) {
      mainLabel = 'Tiempo hasta la meta'; mainValue = '—';
    } else if (r.monthsToGoal === 0) {
      mainLabel = 'Meta conseguida'; mainValue = '¡Ya la tienes!';
      sub = `Tienes ${fmtMoney(r.initial)} de ${fmtMoney(r.goal)}.`;
    } else if (r.monthsToGoal == null) {
      mainLabel = 'Tiempo hasta la meta'; mainValue = 'No llegas';
      sub = 'Con estos datos nunca alcanzarías la meta. Sube la aportación mensual o el ahorro inicial.';
    } else {
      mainLabel = 'Tiempo estimado hasta la meta';
      mainValue = fmtMonthsText(r.monthsToGoal);
      const when = C.addMonthsISO(C.todayISO(), r.monthsToGoal);
      sub = `Llegarías alrededor de ${fmtDate(when)} (${r.monthsToGoal} mes${r.monthsToGoal === 1 ? '' : 'es'}).`;
    }
    let html = `
      <div class="balance-card" style="margin-top:14px;padding:16px">
        <div class="balance-label">${C.esc(mainLabel)}</div>
        <div class="balance-amount" style="font-size:${String(mainValue).length > 10 ? '24px' : '30px'};margin:4px 0 0">${C.esc(mainValue)}</div>
        ${sub ? `<div class="hint" style="color:rgba(255,255,255,.8);margin-top:6px">${C.esc(sub)}</div>` : ''}
      </div>`;
    if (r.monthsToGoal != null && r.goal > 0) {
      html += `<div class="grid2" style="margin-top:10px">
        <div class="stat-card"><small>Total aportado hasta la meta</small><b>${fmtMoney(r.totalContributedToGoal)}</b></div>
        <div class="stat-card"><small>Intereses estimados</small><b class="income-text">${fmtMoney(r.interestAtGoal)}</b></div>
      </div>`;
    }
    if (r.planMonths > 0) {
      html += `<div class="card" style="margin-top:10px;box-shadow:none">
        <b style="font-size:14px">En ${C.esc(String(r.years).replace('.', ','))} año${r.years === 1 ? '' : 's'}</b>
        <div class="kv"><span>Tendrías ahorrado</span><b>${fmtMoney(r.futureAtYears)}</b></div>
        <div class="kv"><span>De tu bolsillo</span><span>${fmtMoney(r.contributionsAtYears)}</span></div>
        <div class="kv"><span>Intereses generados</span><b class="income-text">${fmtMoney(r.interestAtYears)}</b></div>
        ${r.goal > 0 && r.requiredMonthly != null ? `<div class="divider"></div><div class="kv"><span>Para llegar a ${fmtMoney(r.goal)} en ese plazo necesitas</span><b>${fmtMoney(r.requiredMonthly)}/mes</b></div>` : ''}
      </div>`;
    }
    box.innerHTML = html;
    I.translateDom(box);
  }

  // ---------- Inversiones / Trade Republic ----------
  function renderInvestments() {
    const inv = C.summarizeInvestments(state);
    const tr = state.tradeRepublic || {};
    const configured = !!(tr.phone && tr.pin);
    const allInvTxs = C.investmentTransactions(state);
    const invMonth = ui.invMonth || C.todayISO().slice(0, 7);
    const monthInvTxs = allInvTxs.filter(t => C.monthOf(t.date) === invMonth);
    const invTxs = ui.invFilter === 'all' ? monthInvTxs : monthInvTxs.filter(t => C.investmentTxKind(state, t) === ui.invFilter);
    if (!inv.positions.length && !allInvTxs.length) {
      return `<div class="card" style="text-align:center;padding:24px 18px">
        <div style="font-size:40px;margin-bottom:6px">📈</div>
        <h2 style="font-size:18px">Inversiones</h2>
        <p class="hint" style="margin:8px 0 16px;line-height:1.55">Conecta tu cuenta de Trade Republic para ver tus posiciones, su valor actual, lo invertido y la ganancia. También descargará tus movimientos con sus descripciones reales.</p>
        <button class="btn btn-primary btn-block" onclick="${configured ? 'App.syncTradeRepublic()' : 'App.openTrConfigModal()'}">${configured ? 'Sincronizar Trade Republic' : 'Configurar Trade Republic'}</button>
        <p class="hint" style="margin-top:10px">Conexión directa no oficial, solo lectura. Teléfono, PIN y sesión se guardan cifrados en este móvil.</p>
      </div>`;
    }
    const positions = inv.positions.slice().sort((a, b) => (Number(b.marketValue) || 0) - (Number(a.marketValue) || 0));
    const totalValue = Math.max(1, inv.value || 1);
    let html = '';
    if (positions.length) {
      html += `<div class="balance-card" style="background:linear-gradient(145deg,#1e1b4b 0%,#3730a3 60%,#4f46e5 100%);box-shadow:0 12px 28px rgba(49,46,129,.28)">
        <div class="balance-label">Valor de la cartera</div>
        <div class="balance-amount">${fmtMoney(inv.value)}</div>
        <div class="balance-row">
          <div class="balance-chip"><small>Invertido</small><b>${fmtMoney(inv.invested)}</b></div>
          <div class="balance-chip"><small>Ganancia / pérdida</small><b>${inv.pnl >= 0 ? '+' : ''}${fmtMoney(inv.pnl)} (${inv.pnlPct >= 0 ? '+' : ''}${String(inv.pnlPct).replace('.', ',')} %)</b></div>
        </div>
      </div>`;
    } else {
      html += `<div class="card" style="text-align:center;padding:16px">
        <div class="hint" style="margin-bottom:10px">Sin posiciones sincronizadas todavía.</div>
        <button class="btn btn-sm btn-primary" onclick="${configured ? 'App.syncTradeRepublic()' : 'App.openTrConfigModal()'}">${configured ? 'Sincronizar Trade Republic' : 'Configurar Trade Republic'}</button>
      </div>`;
    }
    const perf = C.investmentMonthPerformance(state, invMonth);
    const signMoney = (v) => `${v > 0 ? '+' : ''}${fmtMoney(v)}`;
    html += `<div class="card inv-month-card" role="button" tabindex="0" aria-label="${I.tr('Ver detalle')}" onclick="App.openInvestmentMonthModal()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();App.openInvestmentMonthModal();}">
      <div class="inv-month-head">
        <span class="inv-month-month">${C.esc(monthLabel(perf.month))}</span>
        <span class="inv-month-more">${icon('chevron')}</span>
      </div>
      <div class="inv-month-main">
        <span>${I.tr('Resultado del mes')}</span>
        <b style="color:${perf.result >= 0 ? '#16a34a' : '#dc2626'}">${signMoney(perf.result)}</b>
      </div>
    </div>`;
    if (positions.length) {
      html += `<div class="section-head">
        <h2>Posiciones <span class="hint" style="font-weight:500">· ${positions.length}</span></h2>
        <button class="link-btn" onclick="App.syncTradeRepublic()">${icon('refresh')} Sincronizar</button>
      </div>`;
      html += `<div class="card" style="padding:0 16px">`;
      positions.forEach((p, idx) => {
        const pnl = C.round2((Number(p.marketValue) || 0) - (Number(p.invested) || 0));
        const pnlPct = (Number(p.invested) || 0) > 0 ? C.round2((pnl / Number(p.invested)) * 100) : 0;
        const weight = Math.max(0, Math.min(100, ((Number(p.marketValue) || 0) / totalValue) * 100));
        const border = idx < positions.length - 1 ? 'border-bottom:1px solid var(--border);' : '';
        const up = pnl >= 0;
        html += `<div style="padding:16px 0;${border}">
          <div class="pos-head">
            <div style="min-width:0">
              <div class="pos-name">${C.esc(p.name || p.isin)}</div>
              <div class="pos-sub">${C.esc(String(p.type || '').toUpperCase())} · ${C.esc(p.isin || '')}</div>
            </div>
            <div class="pos-value">
              <b>${fmtMoney(p.marketValue)}</b>
              <span class="pos-change ${up ? '' : 'down'}">${up ? '+' : ''}${fmtMoney(pnl)} · ${up ? '+' : ''}${String(pnlPct).replace('.', ',')} %</span>
            </div>
          </div>
          <div class="pos-metrics">
            <div class="pos-metric"><small>${I.tr('Cantidad')}</small><b>${C.esc(String(p.quantity))}</b></div>
            <div class="pos-metric"><small>${I.tr('Precio medio')}</small><b>${fmtMoney(p.averageBuyIn)}</b></div>
            <div class="pos-metric"><small>${I.tr('Precio actual')}</small><b>${fmtMoney(p.price)}</b></div>
            <div class="pos-metric"><small>${I.tr('Invertido')}</small><b>${fmtMoney(p.invested)}</b></div>
          </div>
          <div class="pos-weight">
            <div class="pos-weight-head"><span>${I.tr('Peso en cartera')}</span><b>${weight.toFixed(1).replace('.', ',')} %</b></div>
            <div class="bar" style="height:5px"><span style="width:${Math.max(weight > 0 ? 2 : 0, weight)}%;background:#4f46e5"></span></div>
          </div>
        </div>`;
      });
      html += `</div>`;
    }
    html += `<div class="section-head">
      <h2>Movimientos de inversión <span class="hint" style="font-weight:500">· ${invTxs.length}</span></h2>
    </div>`;
    html += `<div class="month-nav">
      <button class="icon-btn" onclick="App.shiftInvMonth(-1)">${icon('back')}</button>
      <b>${monthLabel(invMonth)}</b>
      <button class="icon-btn" onclick="App.shiftInvMonth(1)">${icon('chevron')}</button>
    </div>`;
    html += `<div class="chip-row">
      ${[['all', 'Todos'], ['interest', 'Intereses'], ['purchase', 'Compras'], ['sale', 'Ventas']].map(([k, l]) =>
        `<button class="chip ${ui.invFilter === k ? 'active' : ''}" onclick="App.setInvFilter('${k}')">${l}</button>`).join('')}
    </div>`;
    if (!invTxs.length) {
      html += `<div class="card empty">${allInvTxs.length ? 'No hay movimientos con este filtro.' : 'Sin movimientos de inversión todavía.'}</div>`;
    } else {
      html += renderGroupedTxHtml(invTxs);
    }
    html += `<div class="hint" style="text-align:center;margin-top:12px">Datos de Trade Republic${tr.lastSyncAt ? ' · última sync: ' + C.esc(new Date(tr.lastSyncAt).toLocaleString(I.locale())) : ''}</div>`;
    return html;
  }
  function openInvestmentMonthModal() {
    const invMonth = ui.invMonth || C.todayISO().slice(0, 7);
    const perf = C.investmentMonthPerformance(state, invMonth);
    const signMoney = (v) => `${v > 0 ? '+' : ''}${fmtMoney(v)}`;
    const isCurrent = invMonth === C.todayISO().slice(0, 7);
    const color = (v) => v >= 0 ? '#16a34a' : '#dc2626';
    openModal('investmentMonth', `
      <div class="sheet-head"><h2>Balance del mes · ${C.esc(monthLabel(perf.month))}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <div class="card" style="padding:14px 16px">
        <div class="hint">${I.tr('Ganancia / pérdida del mes')}</div>
        <div style="font-size:28px;font-weight:800;letter-spacing:-.02em;margin:2px 0 12px;color:${color(perf.result)}">${signMoney(perf.result)}</div>
        <div class="kv"><span>Total invertido</span><b>${fmtMoney(perf.invested)}</b></div>
        <div class="kv"><span>Total vendido</span><b>${fmtMoney(perf.sold)}</b></div>
        ${perf.realized != null ? `<div class="kv"><span>Ganancia / pérdida realizada</span><b style="color:${color(perf.realized)}">${signMoney(perf.realized)}</b></div>` : ''}
        <div class="kv"><span>Dividendos e intereses</span><b>${signMoney(perf.interest)}</b></div>
        ${perf.unrealized != null ? `<div class="kv"><span>Variación de cartera</span><b style="color:${color(perf.unrealized)}">${signMoney(perf.unrealized)}</b></div>` : ''}
        ${isCurrent && perf.perf1m ? `<div class="kv"><span>Últimos 30 días (Trade Republic)</span><b style="color:${color(perf.perf1m.absolute)}">${signMoney(perf.perf1m.absolute)}</b></div>` : ''}
        <div class="divider" style="margin:10px 0"></div>
        <div class="kv"><span><b>Ganancia / pérdida del mes</b></span><b style="color:${color(perf.result)}">${signMoney(perf.result)}</b></div>
        ${perf.pendingSellCount
          ? `<div class="kv" style="margin-top:6px"><span>Pendiente de venta <span class="hint" style="display:inline">· ${perf.pendingSellCount} ${I.tr(perf.pendingSellCount === 1 ? 'orden' : 'órdenes')}</span></span><b>${fmtMoney(perf.pendingSellValue)}</b></div>
             <div class="hint" style="margin-top:2px">No cuenta en el resultado hasta que se ejecute.</div>`
          : `<div class="kv" style="margin-top:6px"><span>Pendiente de venta</span><span class="hint" style="display:inline">Ninguna</span></div>`}
        ${!perf.chartAvailable ? `<div class="hint" style="margin-top:8px">Sin histórico de cartera; se muestra solo lo realizado.</div>` : ''}
      </div>
      <button class="btn btn-block" style="margin-top:12px" onclick="App.closeModal()">Cerrar</button>`);
  }
  function shiftInvMonth(d) {
    ui.invMonth = shiftMonth(ui.invMonth || C.todayISO().slice(0, 7), d);
    renderApp();
  }
  function setInvFilter(f) {
    ui.invFilter = f;
    renderApp();
  }
  function openTrConfigModal() {
    const tr = state.tradeRepublic || {};
    openModal('trConfig', `
      <div class="sheet-head"><h2>Trade Republic</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveTrConfig(event)">
        ${field('Teléfono', `<input class="input" id="tr-phone" type="tel" required value="${C.esc(tr.phone || '')}" placeholder="+49… o 0170…" autocomplete="off">`)}
        ${field('PIN', `<input class="input" id="tr-pin" type="password" inputmode="numeric" required value="${C.esc(tr.pin || '')}" autocomplete="off">`)}
        <div class="hint-box warn" style="margin-bottom:12px">Trade Republic no tiene API oficial: se usa su login web (el mismo de su web) y solo lecturas de saldo, movimientos, cartera y precios. Al sincronizar tendrás que confirmar el acceso en la app de Trade Republic (la sesión dura ~24 h). Si tu cuenta usa código de autenticador en vez de confirmación en la app, no funcionará. Tus credenciales y cookies se guardan cifradas en este móvil.</div>
        <div class="form-actions">
          <button type="button" class="btn" onclick="App.closeModal()">Cancelar</button>
          <button type="submit" class="btn btn-primary">Guardar y conectar</button>
        </div>
      </form>`);
  }
  async function saveTrConfig(ev) {
    ev.preventDefault();
    try {
      const phone = C.normalizeTrPhone($('#tr-phone').value);
      const pin = $('#tr-pin').value.trim();
      if (!pin) { toast('Introduce el PIN de Trade Republic', 'error'); return; }
      if (!state.tradeRepublic) state.tradeRepublic = { phone: '', pin: '', cookies: {}, connected: false, lastSyncAt: null, securitiesAccountNumber: '' };
      state.tradeRepublic.phone = phone;
      state.tradeRepublic.pin = pin;
      const createdRules = C.ensureTradeRepublicRules(state);
      if (createdRules > 0) C.applyRulesToTransactions(state);
      await persist();
      closeModal();
      if (createdRules > 0) toast(`${createdRules} reglas automáticas de Trade Republic creadas`, 'success');
      await syncTradeRepublic();
    } catch (e) { logEvent('error', 'TR config: ' + (e.message || e)); toast(e.message || 'Datos no válidos', 'error'); }
  }
  function showTrSyncModal(text) {
    openModal('trSync', `
      <div class="sheet-head"><h2>Trade Republic</h2></div>
      <div class="card" style="text-align:center;padding:24px 16px">
        <div class="sync-spinner" style="border-color:#cbd5e1;border-top-color:var(--primary);width:28px;height:28px;margin-bottom:14px"></div>
        <p id="tr-sync-text" style="font-size:14px;font-weight:600">${C.esc(text || 'Sincronizando Trade Republic…')}</p>
        <p class="hint" style="margin-top:8px">Si es la primera vez hoy, confirma el inicio de sesión en la app de Trade Republic. Puede tardar unos segundos.</p>
      </div>`);
  }
  async function syncTradeRepublic() {
    const tr = state.tradeRepublic || {};
    if (!tr.phone || !tr.pin) { openTrConfigModal(); return; }
    showTrSyncModal('Preparando conexión con Trade Republic…');
    const setText = (t) => { const el = $('#tr-sync-text'); if (el) el.textContent = I.tr(t); };
    try {
      const summary = await C.trSync(state, { waitSeconds: 55, onStatus: setText, onProgress: setText });
      await persist();
      closeModal();
      if (summary.errors && summary.errors.length) {
        openModal('trResult', `
          <div class="sheet-head"><h2>Trade Republic</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
          <div class="card">
            <p style="font-size:14px;margin-bottom:8px">Movimientos: <b>${summary.imported}</b> · Posiciones: <b>${summary.positions}</b> · Saldo: <b>${fmtMoney(summary.balance)}</b></p>
            <div class="hint-box warn" style="margin:10px 0">${summary.errors.map(e => C.esc(e)).join('<br>')}</div>
            <button class="btn btn-primary btn-block" onclick="App.closeModal()">Entendido</button>
          </div>`);
      } else {
        toast(`Trade Republic · ${summary.imported} movimiento(s), ${summary.positions} posición(es)`, 'success');
      }
      renderApp();
    } catch (e) {
      closeModal();
      const msg = e && (e.message || String(e)) || 'Error desconocido';
      logEvent('error', 'Trade Republic: ' + (e && e.stack ? e.stack : msg));
      logEvent('info', 'TR estado: ' + JSON.stringify({ cookies: Object.keys((state.tradeRepublic && state.tradeRepublic.cookies) || {}), phone: !!(state.tradeRepublic && state.tradeRepublic.phone) }));
      openModal('trError', `
        <div class="sheet-head"><h2>Error de Trade Republic</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
        <div class="card">
          <div class="hint-box danger" style="word-break:break-word">${C.esc(msg)}</div>
          <div class="form-actions" style="margin-top:12px">
            <button class="btn" onclick="App.openLog()">Ver registro</button>
            <button class="btn btn-primary" onclick="App.closeModal()">Cerrar</button>
          </div>
        </div>`);
      renderApp();
    }
  }
  async function disconnectTr() {
    const ok = await confirmDialog('Desconectar Trade Republic', 'Se borrarán las cookies de sesión de Trade Republic. Los movimientos y posiciones guardados en local se conservan.', 'Desconectar', true);
    if (!ok) return;
    C.trDisconnect(state);
    await persist();
    toast('Trade Republic desconectado');
    renderApp();
  }

  // ---------- Ajustes ----------
  function renderSettings() {
    const info = (typeof AndroidBridge !== 'undefined' && AndroidBridge.getAppInfo) ? (() => { try { return JSON.parse(AndroidBridge.getAppInfo()); } catch (e) { return {}; } })() : {};
    const b = state.bank || {};
    const connections = b.connections || [];
    const bankConfigured = !!(b.appId && b.privateKeyPem);
    let html = '';

    // Trade Republic · Inversiones
    {
      const tr = state.tradeRepublic || {};
      const inv = C.summarizeInvestments(state);
      const configured = !!(tr.phone && tr.pin);
      html += `<div class="settings-group"><h3>Trade Republic · Inversiones</h3><div class="card">
        <div style="display:flex;gap:12px;align-items:center">
          <div class="row-icon" style="background:#eef2ff">📈</div>
          <div class="row-main"><div class="row-title">${configured ? 'Trade Republic configurado' : 'Conecta Trade Republic'}</div>
          <div class="row-sub">${configured ? (tr.lastSyncAt ? `Última sync: ${C.esc(new Date(tr.lastSyncAt).toLocaleString(I.locale()))}` : 'Sin sincronizar todavía') : 'Conexión directa no oficial · solo lectura'}</div></div>
        </div>
        ${configured ? `<p class="hint" style="margin:10px 0">Cuenta: ${C.esc(tr.phone)} · ${inv.count} posición${inv.count === 1 ? '' : 'es'} · cartera ${fmtMoney(inv.value)}</p>
          <div class="inline-actions">
            <button class="btn btn-sm btn-primary" onclick="App.syncTradeRepublic()">${icon('refresh')} Sincronizar</button>
            <button class="btn btn-sm" onclick="App.openTrConfigModal()">Editar</button>
            <button class="btn btn-sm btn-danger" onclick="App.disconnectTr()">Desconectar</button>
          </div>` : `<p class="hint" style="margin:10px 0">Usa tu teléfono y PIN de Trade Republic y confirma el acceso en su app. Descarga movimientos con su descripción real y tu cartera de inversiones. Si tenías Trade Republic por Enable Banking, desconéctalo para no duplicar.</p>
          <div class="form-actions"><button class="btn btn-primary" onclick="App.openTrConfigModal()">Configurar Trade Republic</button></div>`}
      </div></div>`;
    }

    html += `<div class="settings-group"><h3>Banco · Enable Banking</h3>`;
    if (!bankConfigured) {
      html += `<div class="card">
        <div style="display:flex;gap:12px;align-items:center">
          <div class="row-icon">${icon('bank')}</div>
          <div class="row-main"><div class="row-title">Conecta tus bancos europeos</div><div class="row-sub">Open Banking PSD2 · solo lectura</div></div>
        </div>
        <p class="hint" style="margin:12px 0">Para leer tus movimientos necesitas tu propia aplicación de Enable Banking (gratuita en modo restringido). Configúrala una vez y sincroniza cuando quieras.</p>
        <div class="form-actions"><button class="btn btn-primary" onclick="App.openBankConfig()">Configurar Enable Banking</button></div>
      </div>`;
    } else {
      html += `<div class="card">
        <div style="display:flex;align-items:center;gap:12px">
          <div class="row-icon" style="background:#e7f6f1">${icon('bank')}</div>
          <div class="row-main"><div class="row-title">Enable Banking configurado</div><div class="row-sub"><span data-no-i18n>App ID:</span> ${C.esc(String(b.appId).slice(0, 8))}…· ${I.tr('clave privada cifrada en este móvil')}</div></div>
        </div>
        <div class="inline-actions">
          <button class="btn btn-sm" onclick="App.openBankConfig()">Editar credenciales</button>
          <button class="btn btn-sm btn-primary" onclick="App.openConnectBank()">${icon('link')} Conectar banco</button>
        </div>
      </div>`;
      if (connections.length) {
        connections.forEach(conn => {
          const expired = conn.status === 'expired';
          const linked = state.accounts.filter(a => a.bank && a.bank.connectionId === conn.id);
          html += `<div class="card bank-card" style="margin-top:10px">
            <div class="bank-head">
              <div><div class="bank-name">${C.esc(conn.aspspName || conn.bankName || 'Banco')}</div>
                <div class="bank-meta">${linked.length} cuenta${linked.length === 1 ? '' : 's'} vinculada${linked.length === 1 ? '' : 's'} · ${conn.lastSyncAt ? 'Última sync: ' + new Date(conn.lastSyncAt).toLocaleString(I.locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Pendiente de primera sincronización'}</div>
                ${conn.validUntil ? `<div class="bank-meta">Consentimiento hasta: ${C.esc(String(conn.validUntil).slice(0, 10))}</div>` : ''}
              </div>
              <span class="badge ${expired ? 'red' : 'green'}">${expired ? 'Caducada' : 'Activa'}</span>
            </div>
            <div class="inline-actions">
              ${expired
                ? `<button class="btn btn-sm btn-primary" onclick="App.reconnectBank('${conn.id}')">Reconectar</button>`
                : `<button class="btn btn-sm btn-primary" onclick="App.syncConnection('${conn.id}')">${icon('refresh')} Sincronizar</button>`}
              <button class="btn btn-sm" onclick="App.reconnectBank('${conn.id}')">Renovar acceso</button>
              <button class="btn btn-sm btn-danger" onclick="App.disconnectBank('${conn.id}')">Desconectar</button>
            </div>
          </div>`;
        });
      } else {
        html += `<div class="card" style="margin-top:10px"><p class="hint">Aún no hay bancos conectados. Pulsa «Conectar banco» para autorizar el acceso de solo lectura en tu banco.</p></div>`;
      }
    }
    html += `</div>`;

    // Cuentas
    html += `<div class="settings-group"><h3>Cuentas</h3><div class="card" style="padding:6px 14px">`;
    if (!state.accounts.length) html += `<div class="empty" style="padding:16px">Sin cuentas. Añade una para empezar.</div>`;
    state.accounts.forEach(a => {
      const bal = C.computeAccountBalance(state, a);
      html += `<button class="row-item" onclick="App.openAccountModal('${a.id}')">
        <div class="row-icon">${a.bank || a.tr ? icon('bank') : (a.type === 'savings' ? '🐖' : a.type === 'credit_card' ? '💳' : a.type === 'cash' ? '💵' : a.type === 'investment' ? '📈' : '🏦')}</div>
        <div class="row-main"><div class="row-title">${C.esc(a.name)} ${a.bank ? `<span class="badge green">Banco</span>` : (a.tr ? `<span class="badge green">TR</span>` : '')}</div><div class="row-sub">${C.esc(I.accountType(a.type))}${a.bank && a.bank.mask ? ' · ' + C.esc(a.bank.mask) : ''}</div></div>
        <b style="font-size:13.5px">${fmtMoney(bal, a.currency)}</b>
      </button>`;
    });
    html += `</div><button class="btn btn-block" style="margin-top:10px" onclick="App.openAccountModal()">${icon('plus')} Añadir cuenta</button></div>`;

    // Categorías
    html += `<div class="settings-group"><h3>Categorías</h3><div class="card" style="padding:6px 14px;max-height:330px;overflow-y:auto">`;
    state.categories.forEach(c => {
      html += `<button class="row-item" onclick="App.openCategoryModal('${c.id}')">
        <div class="row-icon" style="background:${C.esc(c.color)}22">${c.emoji}</div>
        <div class="row-main"><div class="row-title">${C.esc(I.catName(c))}</div><div class="row-sub">${c.kind === 'income' ? 'Ingreso' : 'Gasto'}</div></div>
        <span class="row-chevron">${icon('chevron')}</span>
      </button>`;
    });
    html += `</div><button class="btn btn-block" style="margin-top:10px" onclick="App.openCategoryModal()">${icon('plus')} Añadir categoría</button></div>`;

    // Recurrentes
    html += `<div class="settings-group"><h3>Movimientos recurrentes</h3><div class="card" style="padding:6px 14px">`;
    if (!state.recurring.length) html += `<div class="empty" style="padding:14px">Sin recurrentes. Crea nómina, alquiler, suscripciones… y se apuntarán solos.</div>`;
    state.recurring.forEach(r => {
      html += `<button class="row-item" onclick="App.openRecurringModal('${r.id}')">
        <div class="row-icon">${r.type === 'income' ? '💰' : '🔁'}</div>
        <div class="row-main"><div class="row-title">${C.esc(r.description || 'Recurrente')} ${r.active ? '' : '<span class="badge gray">Pausado</span>'}</div><div class="row-sub">${C.esc(I.frequency(r.frequency || 'monthly'))} · próximo ${fmtDate(r.nextDate)} · ${C.esc(accName(r.accountId))}</div></div>
        <b style="font-size:13px" class="${r.type === 'income' ? 'income-text' : 'expense-text'}">${fmtMoney(r.amount)}</b>
      </button>`;
    });
    html += `</div><button class="btn btn-block" style="margin-top:10px" onclick="App.openRecurringModal()">${icon('plus')} Añadir recurrente</button></div>`;

    // Reglas
    html += `<div class="settings-group"><h3>Reglas de categorización</h3><div class="card" style="padding:6px 14px">`;
    if (!state.rules.length) html += `<div class="empty" style="padding:14px">Crea reglas para que los movimientos importados o sincronizados se categoricen solos.</div>`;
    state.rules.forEach(r => {
      html += `<div class="row-item">
        <div class="row-icon">⚙️</div>
        <div class="row-main"><div class="row-title">${C.esc(r.value)}</div><div class="row-sub">Si ${r.field === 'payee' ? 'beneficiario' : 'descripción'} ${r.match === 'equals' ? 'es igual a' : 'contiene'} → ${C.esc(catOf(r.categoryId).name)}</div></div>
        <button class="icon-btn" style="width:34px;height:34px;border:0;background:transparent;color:var(--danger)" onclick="App.deleteRule('${r.id}')">${icon('trash')}</button>
      </div>`;
    });
    html += `</div><div class="form-actions" style="margin-top:10px">
      <button class="btn btn-primary" onclick="App.applyRulesNow()">${icon('refresh')} Ejecutar reglas</button>
      <button class="btn" onclick="App.openRuleModal()">${icon('plus')} Añadir regla</button>
    </div></div>`;

    // Importar / exportar
    html += `<div class="settings-group"><h3>Importar y exportar</h3><div class="card">
      <div class="inline-actions" style="margin-top:0">
        <button class="btn btn-sm" onclick="App.openImport()">${icon('upload')} Importar CSV / OFX</button>
        <button class="btn btn-sm" onclick="App.exportCSV()">${icon('download')} Exportar CSV</button>
      </div>
      <div class="divider"></div>
      <div class="inline-actions" style="margin-top:0">
        <button class="btn btn-sm" onclick="App.openBackup()">${icon('shield')} Copia de seguridad</button>
        <button class="btn btn-sm" onclick="App.openRestore()">${icon('refresh')} Restaurar copia</button>
      </div>
      <p class="hint" style="margin-top:10px">La copia de seguridad se cifra con la contraseña que elijas. El CSV se exporta en claro: guárdalo con cuidado.</p>
      ${state.meta && state.meta.lastBackup ? `<p class="hint" style="margin-top:4px">Última copia: ${C.esc(new Date(state.meta.lastBackup).toLocaleString(I.locale()))}</p>` : ''}
    </div></div>`;

    // Idioma
    {
      const curLang = I.getLang();
      html += `<div class="settings-group"><h3>Idioma</h3><div class="card">
        <div class="seg" data-no-i18n>
          <button type="button" class="${curLang === 'es' ? 'active' : ''}" onclick="App.setLanguage('es')">Español</button>
          <button type="button" class="${curLang === 'en' ? 'active' : ''}" onclick="App.setLanguage('en')">English</button>
        </div>
      </div></div>`;
    }

    // Calculadoras
    html += `<div class="settings-group"><h3>Calculadoras</h3><div class="card" style="padding:6px 14px">
      <button class="row-item" onclick="App.openMortgageCalc()">
        <div class="row-icon" style="background:#eef4ff">🏠</div>
        <div class="row-main"><div class="row-title">Calculadora de hipoteca</div><div class="row-sub">Cuota mensual, intereses y dinero inicial</div></div>
        <span class="row-chevron">${icon('chevron')}</span>
      </button>
      <button class="row-item" onclick="App.openSavingsCalc()">
        <div class="row-icon" style="background:#fff4e0">🐖</div>
        <div class="row-main"><div class="row-title">Calculadora de ahorro</div><div class="row-sub">Cuánto tardarás en llegar a tu meta</div></div>
        <span class="row-chevron">${icon('chevron')}</span>
      </button>
    </div></div>`;

    // Seguridad
    {
      const bio = C.biometricStatus();
      const bioRow = bio.available
        ? `<div class="row-item" style="padding-left:2px;padding-right:2px;border-bottom:0">
            <div class="row-icon" style="background:#eef2ff">${icon('fingerprint')}</div>
            <div class="row-main"><div class="row-title">${I.tr('Acceso biométrico')}</div><div class="row-sub">${I.tr(bio.enabled ? 'Huella o rostro activados' : 'Desbloqueo con huella o rostro')}</div></div>
            <button class="btn btn-sm ${bio.enabled ? 'btn-danger' : 'btn-primary'}" onclick="App.toggleBiometric()">${I.tr(bio.enabled ? 'Desactivar' : 'Activar')}</button>
          </div>`
        : `<div class="row-item" style="padding-left:2px;padding-right:2px;border-bottom:0;opacity:.65">
            <div class="row-icon" style="background:#eef2ff">${icon('fingerprint')}</div>
            <div class="row-main"><div class="row-title">${I.tr('Acceso biométrico')}</div><div class="row-sub">${I.tr('No disponible en este dispositivo')}</div></div>
          </div>`;
      html += `<div class="settings-group"><h3>Seguridad</h3><div class="card" style="padding-top:6px;padding-bottom:6px">
      ${bioRow}
      <div class="divider" style="margin:0 0 12px"></div>
      <div class="inline-actions" style="margin-top:0">
        <button class="btn btn-sm" onclick="App.openChangePin()">${icon('lock')} Cambiar PIN</button>
        <button class="btn btn-sm" onclick="App.lock()">${icon('lock')} Bloquear ahora</button>
      </div>
      <p class="hint" style="margin-top:10px">${I.tr('Tus datos se guardan cifrados con AES-256-GCM y una clave derivada de tu PIN (PBKDF2-SHA256, 250.000 iteraciones). No permite copias de seguridad de Android y se bloquea sola tras 2 minutos en segundo plano. No hay servidor propio ni cuentas en la nube.')}</p>
    </div></div>`;
    }
    // Registro de actividad
    html += `<div class="settings-group"><h3>Registro de actividad</h3><div class="card">
      <p class="hint" style="margin-bottom:10px">Guarda los últimos avisos y errores (por ejemplo de Trade Republic) para poder revisarlos o copiarlos.</p>
      <button class="btn btn-block" onclick="App.openLog()">Ver registro</button>
    </div></div>`;

    // Acerca de
    html += `<div class="settings-group"><h3>Acerca de</h3><div class="card">
      <div class="kv"><span>Versión</span><span>Securo Local ${C.esc(info.version || '1.0.0')}</span></div>
      <div class="kv"><span>Almacenamiento</span><span>Solo en este dispositivo</span></div>
      <div class="kv"><span>Banco</span><span>Enable Banking (PSD2, solo lectura)</span></div>
      <div class="kv"><span>Moneda</span><span>${C.esc(currency())}</span></div>
      <div class="inline-actions"><button class="btn btn-sm" onclick="App.openCurrency()">Cambiar moneda</button></div>
      <p class="hint" style="margin-top:10px">Proyecto local inspirado en el gestor de finanzas open source Securo. No es la app oficial. Sin servidor desplegado: todo el backend vive dentro de esta APK y tus datos nunca salen del móvil salvo cuando tú sincronizas con tu banco a través de Enable Banking.</p>
    </div></div>`;
    return html;
  }

  // ---------- Modal helpers ----------
  function openModal(type, html) {
    modalType = type;
    $('#modal-root').innerHTML = `<div class="modal-backdrop" onclick="if(event.target===this)App.closeModal()"><div class="sheet"><div class="sheet-grip"></div>${html}</div></div>`;
    I.translateDom($('#modal-root'));
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    modalType = null;
  }
  function field(label, inputHtml) {
    return `<div class="field"><label>${C.esc(label)}</label>${inputHtml}</div>`;
  }
  function selectHtml(id, options, value, extra) {
    return `<select class="select" id="${id}" ${extra || ''}>${options.map(o => {
      const v = typeof o === 'string' ? o : o.value;
      const l = typeof o === 'string' ? o : o.label;
      return `<option value="${C.esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${C.esc(l)}</option>`;
    }).join('')}</select>`;
  }
  function accountOptions() {
    return C.activeAccounts(state).map(a => ({ value: a.id, label: a.name }));
  }
  function categoryOptions(kind) {
    return state.categories.filter(c => c.kind === (kind || 'expense')).map(c => ({ value: c.id, label: `${c.emoji} ${I.catName(c)}` }));
  }

  // ---------- Modal: movimiento ----------
  let txEdit = null;
  function openTxModal(id) {
    txEdit = id || null;
    const tx = id ? state.transactions.find(t => t.id === id) : null;
    if (id && !tx) return;
    const accs = accountOptions();
    if (!accs.length && !(tx && tx.type === 'transfer')) { toast('Añade primero una cuenta', 'error'); App.openAccountModal(); return; }
    const type = tx ? tx.type : (App._newTxType || 'expense');
    const presetAcc = App._presetAccountId && accs.some(a => a.value === App._presetAccountId) ? App._presetAccountId : '';
    App._presetAccountId = null;
    const canChooseMode = !tx || !tx.groupId;
    const draft = {
      type,
      categoryId: tx ? tx.categoryId : null,
      accountId: tx ? tx.accountId : (presetAcc || (accs[0] ? accs[0].value : '')),
      toAccountId: tx && tx.toAccountId ? tx.toAccountId : (accs[1] ? accs[1].value : (accs[0] ? accs[0].value : '')),
      date: tx ? tx.date : C.todayISO(),
      amount: tx ? tx.amount : '',
      payee: tx ? (tx.payee || '') : '',
      note: tx ? (tx.note || '') : '',
      mode: 'single',
      groupName: '',
      groupQuery: '',
      groupSelected: tx ? [tx.id] : []
    };
    App._txDraft = draft;
    const title = tx ? 'Editar movimiento' : 'Nuevo movimiento';
    openModal('tx', `
      <div class="sheet-head"><h2>${title}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveTx(event)">
        <div class="seg" id="tx-type-seg">
          ${[['expense', 'Gasto'], ['income', 'Ingreso'], ['transfer', 'Traspaso']].map(([k, l]) =>
            `<button type="button" data-type="${k}" class="${draft.type === k ? 'active ' + k : ''}" onclick="App.txSetType('${k}')">${l}</button>`).join('')}
        </div>
        <div class="seg ${type === 'transfer' && canChooseMode ? '' : 'hidden'}" id="tx-mode-seg" style="margin-top:10px">
          <button type="button" data-mode="single" class="active" onclick="App.txSetMode('single')">Solo una transacción</button>
          <button type="button" data-mode="group" onclick="App.txSetMode('group')">Varios asociados</button>
        </div>
        <div class="field" style="margin-top:14px" id="tx-amount-field">
          <input class="input input-amount" id="tx-amount" type="text" inputmode="decimal" placeholder="0,00" value="${C.esc(draft.amount)}" autocomplete="off">
        </div>
        <div class="field ${draft.type === 'transfer' ? 'hidden' : ''}" id="tx-cat-field">
          <label>Categoría</label>
          <div class="cat-grid" id="tx-cat-grid">${txCatGridHtml()}</div>
          <div id="tx-cat-hint" class="hint" style="margin-top:8px"></div>
        </div>
        <div class="field" id="tx-account-field">${`<label>Cuenta</label>${selectHtml('tx-account', accs, draft.accountId)}`}</div>
        <div class="field ${draft.type === 'transfer' ? '' : 'hidden'}" id="tx-to-field">
          <label>Cuenta destino</label>${selectHtml('tx-to', accs, draft.toAccountId)}
        </div>
        <div class="field" id="tx-date-field"><label>Fecha</label><input class="input" id="tx-date" type="date" value="${C.esc(draft.date)}"></div>
        <div class="field" id="tx-payee-field"><label>Beneficiario o comercio</label><input class="input" id="tx-payee" type="text" placeholder="Ej. Mercadona" value="${C.esc(draft.payee)}"></div>
        <div class="field" id="tx-note-field"><label>Nota</label><input class="input" id="tx-note" type="text" placeholder="Opcional" value="${C.esc(draft.note)}"></div>
        <div id="tx-group-wrap" class="hidden">
          ${tx ? `<div class="hint-box" style="margin-bottom:12px">Se incluirá este movimiento en el grupo: <b>${C.esc(txTitle(tx))} · ${fmtMoney(tx.amount, tx.currency)}</b></div>` : ''}
          ${field('Nombre del traspaso asociado (opcional)', `<input class="input" id="tx-group-name" type="text" placeholder="Ej. Dinero recibido de Juan" value="${C.esc(draft.groupName)}">`)}
          <div class="field">
            <label>Movimientos asociados (elige 2 o más)</label>
            <div class="search-box">${icon('search', 'style="width:18px;height:18px;color:#94a3b8"')}<input id="tx-group-search" placeholder="Buscar movimiento…" value="${C.esc(draft.groupQuery)}" oninput="App.groupPickSearch(this.value)"></div>
            <div id="tx-group-list" class="group-pick-list"></div>
            <div class="hint" id="tx-group-summary" style="margin-top:6px"></div>
          </div>
          <div class="hint-box" style="margin-bottom:12px">Cada movimiento conserva su cuenta y su efecto real en los saldos. Aquí solo se agrupan como un único traspaso desplegable.</div>
        </div>
        <div class="form-actions">
          ${tx ? `<button type="button" class="btn btn-danger" onclick="App.deleteTx()">${icon('trash')} Borrar</button>` : ''}
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
    updateTxCatHint();
    applyTxModeVisibility();
    setTimeout(() => { const el = $('#tx-amount'); if (el && !tx && !el.closest('.hidden')) el.focus(); }, 120);
  }
  function txCatGridHtml() {
    const d = App._txDraft;
    if (d.type === 'transfer') return '<p class="hint">Los traspasos entre cuentas propias no llevan categoría.</p>';
    const cats = d.type === 'income'
      ? state.categories.filter(c => c.id !== 'cat_investment_expense')
      : state.categories.filter(c => c.kind === 'expense');
    return cats.map(c =>
      `<button type="button" class="cat-opt ${d.categoryId === c.id ? 'active' : ''}" onclick="App.txSelectCat('${c.id}')"><span class="emoji">${c.emoji}</span><span class="nm">${C.esc(I.catName(c))}</span></button>`
    ).join('');
  }
  function updateTxCatHint() {
    const el = $('#tx-cat-hint');
    if (!el) return;
    const d = App._txDraft;
    el.textContent = d.type === 'income'
      ? I.tr('Si eliges una categoría de gasto (p. ej. Alimentación), este ingreso se restará de ese gasto y de los gastos del mes (Bizum/reembolso).')
      : '';
  }
  function txReadFields() {
    const d = App._txDraft;
    d.amount = $('#tx-amount') ? $('#tx-amount').value : d.amount;
    d.accountId = $('#tx-account') ? $('#tx-account').value : d.accountId;
    d.toAccountId = $('#tx-to') ? $('#tx-to').value : d.toAccountId;
    d.date = $('#tx-date') ? $('#tx-date').value : d.date;
    d.payee = $('#tx-payee') ? $('#tx-payee').value : d.payee;
    d.note = $('#tx-note') ? $('#tx-note').value : d.note;
    d.groupName = $('#tx-group-name') ? $('#tx-group-name').value : d.groupName;
  }
  function applyTxModeVisibility() {
    const d = App._txDraft;
    const isTransfer = d.type === 'transfer';
    const groupMode = isTransfer && d.mode === 'group';
    const setHidden = (id, h) => { const el = $('#' + id); if (el) el.classList.toggle('hidden', h); };
    setHidden('tx-cat-field', isTransfer);
    setHidden('tx-amount-field', groupMode);
    setHidden('tx-account-field', groupMode);
    setHidden('tx-to-field', !isTransfer || groupMode);
    setHidden('tx-date-field', groupMode);
    setHidden('tx-payee-field', groupMode);
    setHidden('tx-note-field', groupMode);
    setHidden('tx-group-wrap', !groupMode);
    if (groupMode) renderGroupPickList();
  }
  function txSetType(type) {
    txReadFields();
    const d = App._txDraft;
    const editing = txEdit ? state.transactions.find(t => t.id === txEdit) : null;
    d.type = type;
    if (type === 'expense') {
      const cat = state.categories.find(c => c.id === d.categoryId);
      if (cat && cat.kind !== 'expense') d.categoryId = null;
    }
    // Al pasar a ingreso se puede mantener/escoger cualquier categoría (también de gasto, para reembolsos).
    // En traspaso se conserva la categoría interna por si se elige «Varios asociados» al editar.
    const canChooseMode = !editing || !editing.groupId;
    const showMode = canChooseMode && type === 'transfer';
    const modeSeg = $('#tx-mode-seg');
    if (modeSeg) modeSeg.classList.toggle('hidden', !showMode);
    if (type !== 'transfer') d.mode = 'single';
    if (type === 'transfer' && !d.groupSelected.length && txEdit) d.groupSelected = [txEdit];
    $$('#tx-type-seg button').forEach(b => b.className = b.dataset.type === type ? 'active ' + type : '');
    $$('#tx-mode-seg button').forEach(b => b.className = b.dataset.mode === d.mode ? 'active' : '');
    const grid = $('#tx-cat-grid');
    if (grid) grid.innerHTML = txCatGridHtml();
    updateTxCatHint();
    applyTxModeVisibility();
  }
  function txSetMode(mode) {
    txReadFields();
    App._txDraft.mode = mode;
    $$('#tx-mode-seg button').forEach(b => b.className = b.dataset.mode === mode ? 'active' : '');
    applyTxModeVisibility();
    if (mode === 'single') {
      const el = $('#tx-amount'); if (el) el.focus();
    }
  }
  function txSelectCat(id) {
    txReadFields();
    App._txDraft.categoryId = id;
    $('#tx-cat-grid').innerHTML = txCatGridHtml();
    updateTxCatHint();
  }
  function groupPickCandidates(editGroupId, excludeTxId) {
    return state.transactions.filter(t => !t.isGroup && (!t.groupId || (editGroupId && t.groupId === editGroupId)) && t.id !== excludeTxId);
  }
  function pickRowHtml(t, checked, onclick) {
    const sign = t.type === 'expense' ? '−' : t.type === 'income' ? '+' : '';
    return `<button type="button" class="pick-row ${checked ? 'active' : ''}" onclick="${onclick}">
      <div class="tx-icon">${txIcon(t)}</div>
      <div class="row-main"><div class="row-title">${C.esc(txTitle(t))}</div><div class="row-sub">${fmtDate(t.date)} · ${C.esc(accName(t.accountId))}</div></div>
      <div class="tx-amount ${t.type}">${t.type === 'transfer' ? '' : sign}${fmtMoney(t.amount, t.currency)}</div>
      <span class="pick-check ${checked ? 'on' : ''}">${checked ? icon('check') : ''}</span>
    </button>`;
  }
  function renderGroupPickList() {
    const d = App._txDraft;
    const wrap = $('#tx-group-list');
    if (!wrap) return;
    const q = C.normText(d.groupQuery || '');
    const list = groupPickCandidates(null, txEdit).filter(t => {
      if (!q) return true;
      return C.normText([txTitle(t), txSubtitle(t), catOf(t.categoryId).name, fmtDate(t.date)].join(' ')).includes(q);
    }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    wrap.innerHTML = list.length
      ? list.map(t => pickRowHtml(t, d.groupSelected.includes(t.id), `App.toggleGroupPick('${t.id}')`)).join('')
      : `<div class="empty" style="padding:12px">Sin movimientos disponibles para asociar</div>`;
    const sel = state.transactions.filter(t => !t.isGroup && !t.groupId && d.groupSelected.includes(t.id));
    const total = C.groupAmountFor(sel);
    const sum = $('#tx-group-summary');
    if (sum) sum.textContent = sel.length < 2
      ? I.tr(`${sel.length} seleccionado${sel.length === 1 ? '' : 's'} · ${txEdit ? 'elige al menos otro movimiento' : 'elige al menos 2'}`)
      : I.tr(`${sel.length} movimientos asociados · importe ${fmtMoney(total)}`);
    I.translateDom(wrap);
  }
  function toggleGroupPick(id) {
    const d = App._txDraft;
    const i = d.groupSelected.indexOf(id);
    if (i >= 0) d.groupSelected.splice(i, 1);
    else d.groupSelected.push(id);
    renderGroupPickList();
  }
  function groupPickSearch(v) {
    App._txDraft.groupQuery = v;
    renderGroupPickList();
  }
  async function saveNewTransferGroup() {
    const d = App._txDraft;
    const selected = state.transactions.filter(t => !t.isGroup && !t.groupId && d.groupSelected.includes(t.id));
    if (selected.length < 2) { toast('Selecciona al menos 2 movimientos para asociar', 'error'); return; }
    const gid = C.randomId('grp');
    const group = {
      id: gid, type: 'transfer', isGroup: true,
      groupName: ((($('#tx-group-name') || {}).value) || '').trim(),
      memberIds: [], amount: 0, currency: currency(), date: C.todayISO(), categoryId: null,
      createdAt: new Date().toISOString(), source: 'manual'
    };
    state.transactions.push(group);
    selected.forEach(t => { t.groupId = gid; });
    C.recomputeGroup(state, gid);
    ui.expandedGroups.add(gid);
    await persist();
    closeModal();
    txEdit = null;
    toast(`Traspaso asociado creado (${selected.length} movimientos)`, 'success');
    renderApp();
  }
  async function saveEditTransferGroup() {
    const d = App._txDraft;
    const tx = state.transactions.find(t => t.id === txEdit);
    if (!tx) return;
    const others = state.transactions.filter(t => !t.isGroup && !t.groupId && t.id !== tx.id && d.groupSelected.includes(t.id));
    if (others.length < 1) { toast('Selecciona al menos otro movimiento para asociar', 'error'); return; }
    const amount = C.parseAmount(d.amount);
    if (!(amount > 0)) { toast('Introduce un importe mayor que 0', 'error'); return; }
    if (!d.accountId) { toast('Elige una cuenta', 'error'); return; }
    if (!d.date) { toast('Elige una fecha', 'error'); return; }
    tx.amount = C.round2(amount);
    tx.accountId = d.accountId;
    tx.date = d.date;
    tx.payee = (d.payee || '').trim();
    tx.note = (d.note || '').trim();
    if (tx.type === 'transfer') tx.categoryId = null;
    else if (d.categoryId) tx.categoryId = d.categoryId;
    tx.currency = C.safeCurrency((state.accounts.find(a => a.id === d.accountId) || {}).currency, currency());
    const gid = C.randomId('grp');
    const groupNameInput = ((($('#tx-group-name') || {}).value) || '').trim();
    const group = {
      id: gid, type: 'transfer', isGroup: true,
      groupName: groupNameInput || txTitle(tx),
      memberIds: [], amount: 0, currency: currency(), date: tx.date, categoryId: null,
      createdAt: new Date().toISOString(), source: 'manual'
    };
    tx.groupId = gid;
    others.forEach(t => { t.groupId = gid; });
    state.transactions.push(group);
    C.recomputeGroup(state, gid);
    ui.expandedGroups.add(gid);
    await persist();
    closeModal();
    txEdit = null;
    toast(`Traspaso asociado creado (${others.length + 1} movimientos)`, 'success');
    renderApp();
  }
  async function saveTx(ev) {
    ev.preventDefault();
    txReadFields();
    const d = App._txDraft;
    if (d.type === 'transfer' && d.mode === 'group') {
      if (txEdit) await saveEditTransferGroup();
      else await saveNewTransferGroup();
      return;
    }
    const amount = C.parseAmount(d.amount);
    if (!(amount > 0)) { toast('Introduce un importe mayor que 0', 'error'); return; }
    if (!d.accountId) { toast('Elige una cuenta', 'error'); return; }
    if (d.type === 'transfer' && (!d.toAccountId || d.toAccountId === d.accountId)) { toast('Elige una cuenta destino distinta', 'error'); return; }
    if (!d.date) { toast('Elige una fecha', 'error'); return; }
    if (!d.categoryId && d.type !== 'transfer') {
      d.categoryId = d.type === 'income' ? 'cat_other_income' : 'cat_other';
    }
    const base = {
      date: d.date, accountId: d.accountId, type: d.type, amount: C.round2(amount),
      currency: C.safeCurrency((state.accounts.find(a => a.id === d.accountId) || {}).currency, currency()),
      categoryId: d.type === 'transfer' ? null : d.categoryId,
      payee: d.payee.trim(), note: d.note.trim(),
      toAccountId: d.type === 'transfer' ? d.toAccountId : null
    };
    if (txEdit) {
      const tx = state.transactions.find(t => t.id === txEdit);
      if (tx) {
        Object.assign(tx, base);
        if (tx.groupId) C.recomputeGroup(state, tx.groupId);
      }
    } else {
      state.transactions.push(Object.assign({ id: C.randomId('tx'), createdAt: new Date().toISOString(), source: 'manual' }, base));
    }
    await persist();
    closeModal();
    toast(txEdit ? 'Movimiento actualizado' : 'Movimiento añadido', 'success');
    txEdit = null;
    renderApp();
  }
  async function deleteTx() {
    if (!txEdit) return;
    const ok = await confirmDialog('Borrar movimiento', '¿Seguro que quieres borrar este movimiento? Esta acción no se puede deshacer.', 'Borrar', true);
    if (!ok) { openTxModal(txEdit); return; }
    const removed = state.transactions.find(t => t.id === txEdit);
    const gid = removed && removed.groupId;
    state.transactions = state.transactions.filter(t => t.id !== txEdit);
    if (gid) {
      const g = C.recomputeGroup(state, gid);
      if (g && g.memberIds.length < 2) C.dissolveGroup(state, gid);
    }
    await persist();
    txEdit = null;
    closeModal();
    toast('Movimiento borrado');
    renderApp();
  }

  // ---------- Modal: editar traspaso asociado ----------
  let groupEdit = null;
  function openGroupModal(gid) {
    const g = state.transactions.find(t => t.id === gid && t.isGroup);
    if (!g) return;
    groupEdit = { id: gid, selected: C.groupMembers(state, gid).map(t => t.id), query: '' };
    openModal('groupEdit', `
      <div class="sheet-head"><h2>Editar traspaso asociado</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveGroupEdit(event)">
        ${field('Nombre del traspaso (opcional)', `<input class="input" id="grp-name" type="text" value="${C.esc(g.groupName || '')}" placeholder="Ej. Dinero recibido de Juan">`)}
        <div class="field">
          <label>Movimientos asociados (elige 2 o más)</label>
          <div class="search-box">${icon('search', 'style="width:18px;height:18px;color:#94a3b8"')}<input id="grp-search" placeholder="Buscar movimiento…" oninput="App.groupEditSearch(this.value)"></div>
          <div id="grp-list" class="group-pick-list"></div>
          <div class="hint" id="grp-summary" style="margin-top:6px"></div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-danger" onclick="App.dissolveGroup('${gid}')">Deshacer grupo</button>
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
    renderGroupEditList();
  }
  function renderGroupEditList() {
    if (!groupEdit) return;
    const wrap = $('#grp-list');
    if (!wrap) return;
    const q = C.normText(groupEdit.query || '');
    const list = groupPickCandidates(groupEdit.id).filter(t => {
      if (!q) return true;
      return C.normText([txTitle(t), txSubtitle(t), catOf(t.categoryId).name, fmtDate(t.date)].join(' ')).includes(q);
    }).sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    wrap.innerHTML = list.length
      ? list.map(t => pickRowHtml(t, groupEdit.selected.includes(t.id), `App.toggleGroupEditPick('${t.id}')`)).join('')
      : `<div class="empty" style="padding:12px">Sin movimientos disponibles</div>`;
    const sel = state.transactions.filter(t => !t.isGroup && (!t.groupId || t.groupId === groupEdit.id) && groupEdit.selected.includes(t.id));
    const total = C.groupAmountFor(sel);
    const sum = $('#grp-summary');
    if (sum) sum.textContent = sel.length < 2
      ? I.tr(`${sel.length} seleccionado${sel.length === 1 ? '' : 's'} · elige al menos 2`)
      : I.tr(`${sel.length} movimientos asociados · importe ${fmtMoney(total)}`);
    I.translateDom(wrap);
  }
  function toggleGroupEditPick(id) {
    if (!groupEdit) return;
    const i = groupEdit.selected.indexOf(id);
    if (i >= 0) groupEdit.selected.splice(i, 1);
    else groupEdit.selected.push(id);
    renderGroupEditList();
  }
  function groupEditSearch(v) {
    if (groupEdit) { groupEdit.query = v; renderGroupEditList(); }
  }
  async function saveGroupEdit(ev) {
    ev.preventDefault();
    if (!groupEdit) return;
    const gid = groupEdit.id;
    const g = state.transactions.find(t => t.id === gid && t.isGroup);
    if (!g) return;
    const selected = state.transactions.filter(t => !t.isGroup && (!t.groupId || t.groupId === gid) && groupEdit.selected.includes(t.id));
    if (selected.length < 2) { toast('Selecciona al menos 2 movimientos', 'error'); return; }
    g.groupName = ((($('#grp-name') || {}).value) || '').trim();
    for (const t of state.transactions) {
      if (!t.isGroup && t.groupId === gid && !groupEdit.selected.includes(t.id)) delete t.groupId;
    }
    selected.forEach(t => { t.groupId = gid; });
    C.recomputeGroup(state, gid);
    groupEdit = null;
    await persist();
    closeModal();
    toast('Traspaso asociado actualizado', 'success');
    renderApp();
  }
  async function dissolveGroup(gid) {
    const ok = await confirmDialog('Deshacer traspaso asociado', 'Los movimientos seguirán existiendo por separado, sin estar agrupados.', 'Deshacer', true);
    if (!ok) return;
    C.dissolveGroup(state, gid);
    ui.expandedGroups.delete(gid);
    groupEdit = null;
    await persist();
    closeModal();
    toast('Grupo deshecho');
    renderApp();
  }

  // ---------- Modal: cuenta ----------
  let accEdit = null;
  let accCashFlow = false;
  function openAccountModal(id, opts) {
    accEdit = id || null;
    accCashFlow = !!(opts && opts.cashFlow && !id);
    const a = id ? state.accounts.find(x => x.id === id) : null;
    if (id && !a) return;
    const bankLinked = !!(a && a.bank);
    const presetType = a ? a.type : (accCashFlow ? 'cash' : 'checking');
    const presetName = a ? a.name : (accCashFlow ? I.tr('Efectivo') : '');
    openModal('account', `
      <div class="sheet-head"><h2>${a ? 'Editar cuenta' : (accCashFlow ? 'Cuenta de efectivo' : 'Nueva cuenta')}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveAccount(event)">
        ${field('Nombre', `<input class="input" id="acc-name" required value="${C.esc(presetName)}" placeholder="Ej. Cuenta nómina">`)}
        ${field('Tipo', selectHtml('acc-type', Object.keys(C.ACCOUNT_TYPES).map(k => ({ value: k, label: I.accountType(k) })), presetType, bankLinked ? 'disabled' : ''))}
        ${field('Saldo inicial', `<input class="input" id="acc-init" type="text" inputmode="decimal" value="${C.esc(a ? String(a.initialBalance || 0) : '0')}" ${bankLinked ? 'disabled' : ''}>`)}
        ${bankLinked ? `<div class="hint-box" style="margin-bottom:14px">Cuenta vinculada a ${C.esc((state.bank.connections.find(c => c.id === a.bank.connectionId) || {}).aspspName || 'tu banco')}${a.bank.mask ? ' · ' + C.esc(a.bank.mask) : ''}. El saldo se actualiza con cada sincronización.</div>` : ''}
        <div class="form-actions">
          ${a ? `<button type="button" class="btn btn-danger" onclick="App.deleteAccount('${a.id}')">${icon('trash')} Borrar</button>` : ''}
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
  }
  async function saveAccount(ev) {
    ev.preventDefault();
    const name = $('#acc-name').value.trim();
    if (!name) { toast('Ponle un nombre', 'error'); return; }
    const type = $('#acc-type').value;
    const initial = C.parseAmount($('#acc-init').value);
    let newAccountId = null;
    if (accEdit) {
      const a = state.accounts.find(x => x.id === accEdit);
      if (a) {
        a.name = name;
        if (!a.bank) { a.type = type; a.initialBalance = C.round2(initial); }
      }
    } else {
      newAccountId = C.randomId('acc');
      state.accounts.push({ id: newAccountId, name, type, initialBalance: C.round2(initial), currency: currency(), archived: false, createdAt: new Date().toISOString() });
    }
    await persist();
    closeModal();
    if (accCashFlow && newAccountId) {
      accCashFlow = false;
      const cashAccount = state.accounts.find(a => a.id === newAccountId);
      if (cashAccount && cashAccount.type !== 'cash') {
        cashAccount.type = 'cash';
        await persist();
      }
      App._presetAccountId = newAccountId;
      App._newTxType = 'expense';
      renderApp();
      openTxModal();
      return;
    }
    accCashFlow = false;
    toast('Cuenta guardada', 'success');
    renderApp();
  }
  async function deleteAccount(id) {
    const a = state.accounts.find(x => x.id === id);
    if (!a) return;
    const n = state.transactions.filter(t => t.accountId === id || t.toAccountId === id).length;
    const ok = await confirmDialog('Borrar cuenta', `Se borrará «${a.name}»${n ? ` y sus ${n} movimiento(s)` : ''}. No se puede deshacer.`, 'Borrar', true);
    if (!ok) { openAccountModal(id); return; }
    state.accounts = state.accounts.filter(x => x.id !== id);
    state.transactions = state.transactions.filter(t => t.accountId !== id && t.toAccountId !== id);
    state.budgets = state.budgets; // sin cambios
    state.recurring = state.recurring.filter(r => r.accountId !== id);
    for (const g of state.transactions.filter(t => t.isGroup)) {
      const g2 = C.recomputeGroup(state, g.id);
      if (g2 && g2.memberIds.length < 2) C.dissolveGroup(state, g.id);
    }
    await persist(); closeModal(); toast('Cuenta borrada'); renderApp();
  }

  // ---------- Modal: categoría ----------
  let catEdit = null;
  function openCategoryModal(id) {
    catEdit = id || null;
    const c = id ? state.categories.find(x => x.id === id) : null;
    const emojis = ['🛒','🚗','🏠','💡','🍽️','🛍️','💊','🎬','📱','📚','✈️','📦','💼','📈','💰','🎁','🐾','🏋️','🎮','☕','🧾','🔧'];
    openModal('category', `
      <div class="sheet-head"><h2>${c ? 'Editar categoría' : 'Nueva categoría'}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveCategory(event)">
        ${field('Nombre', `<input class="input" id="cat-name" required value="${C.esc(c ? I.catName(c) : '')}" placeholder="Ej. Mascotas">`)}
        ${field('Tipo', selectHtml('cat-kind', [{ value: 'expense', label: 'Gasto' }, { value: 'income', label: 'Ingreso' }], c ? c.kind : 'expense'))}
        <div class="field"><label>Icono</label><div id="cat-emoji-grid" class="cat-grid">${emojis.map(e => `<button type="button" class="cat-opt ${((c && c.emoji) || '📦') === e ? 'active' : ''}" onclick="App.pickEmoji('${e}')"><span class="emoji">${e}</span></button>`).join('')}</div></div>
        <input type="hidden" id="cat-emoji" value="${C.esc((c && c.emoji) || '📦')}">
        <div class="form-actions">
          ${c ? `<button type="button" class="btn btn-danger" onclick="App.deleteCategory('${c.id}')">${icon('trash')} Borrar</button>` : ''}
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
  }
  function pickEmoji(e) {
    const inp = $('#cat-emoji');
    if (inp) inp.value = e;
    $$('#cat-emoji-grid .cat-opt').forEach(b => b.classList.toggle('active', b.textContent.trim() === e));
  }
  async function saveCategory(ev) {
    ev.preventDefault();
    const name = $('#cat-name').value.trim();
    if (!name) { toast('Ponle un nombre', 'error'); return; }
    const kind = $('#cat-kind').value;
    const emoji = $('#cat-emoji').value || '📦';
    if (catEdit) {
      const c = state.categories.find(x => x.id === catEdit);
      if (c) Object.assign(c, { name, kind, emoji });
    } else {
      const palette = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#ec4899','#14b8a6','#6366f1'];
      state.categories.push({ id: C.randomId('cat'), name, kind, emoji, color: palette[state.categories.length % palette.length] });
    }
    await persist(); closeModal(); toast('Categoría guardada', 'success'); renderApp();
  }
  async function deleteCategory(id) {
    const c = state.categories.find(x => x.id === id);
    if (!c) return;
    const fallback = c.kind === 'income' ? 'cat_other_income' : 'cat_other';
    if (id === fallback) { toast('La categoría «Otros» no se puede borrar', 'error'); return; }
    const used = state.transactions.filter(t => t.categoryId === id).length;
    const ok = await confirmDialog('Borrar categoría', `Se borrará «${c.name}»${used ? ` y sus ${used} movimiento(s) pasarán a «Otros»` : ''}.`, 'Borrar', true);
    if (!ok) { openCategoryModal(id); return; }
    state.categories = state.categories.filter(x => x.id !== id);
    state.transactions.forEach(t => { if (t.categoryId === id) t.categoryId = fallback; });
    state.budgets = state.budgets.filter(b => b.categoryId !== id);
    state.rules = state.rules.filter(r => r.categoryId !== id);
    await persist(); closeModal(); toast('Categoría borrada'); renderApp();
  }

  // ---------- Modal: presupuesto ----------
  let budgetEdit = null;
  function openBudgetModal(id) {
    budgetEdit = id || null;
    const b = id ? state.budgets.find(x => x.id === id) : null;
    const cats = state.categories.filter(c => c.kind === 'expense').map(c => ({ value: c.id, label: `${c.emoji} ${I.catName(c)}` }));
    openModal('budget', `
      <div class="sheet-head"><h2>${b ? 'Editar presupuesto' : 'Nuevo presupuesto'}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveBudget(event)">
        ${field('Categoría', selectHtml('bg-cat', cats, b ? b.categoryId : (cats[0] && cats[0].value), b ? '' : ''))}
        ${field('Límite mensual', `<input class="input" id="bg-amount" type="text" inputmode="decimal" placeholder="300,00" required value="${C.esc(b ? b.amount : '')}">`)}
        <p class="hint" style="margin-bottom:12px">El límite se aplica todos los meses a los gastos de esa categoría.</p>
        <div class="form-actions">
          ${b ? `<button type="button" class="btn btn-danger" onclick="App.deleteBudget()">${icon('trash')} Borrar</button>` : ''}
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
  }
  async function saveBudget(ev) {
    ev.preventDefault();
    const categoryId = $('#bg-cat').value;
    const amount = C.parseAmount($('#bg-amount').value);
    if (!categoryId || !(amount > 0)) { toast('Introduce un límite válido', 'error'); return; }
    if (budgetEdit) {
      const b = state.budgets.find(x => x.id === budgetEdit);
      if (b) Object.assign(b, { categoryId, amount: C.round2(amount) });
    } else {
      const existing = state.budgets.find(b => b.categoryId === categoryId);
      if (existing) { Object.assign(existing, { amount: C.round2(amount) }); toast('Presupuesto actualizado', 'success'); }
      else { state.budgets.push({ id: C.randomId('bg'), categoryId, amount: C.round2(amount) }); toast('Presupuesto añadido', 'success'); }
    }
    await persist(); closeModal(); renderApp();
  }
  async function deleteBudget() {
    if (!budgetEdit) return;
    const ok = await confirmDialog('Borrar presupuesto', '¿Quitar este límite mensual?', 'Borrar', true);
    if (!ok) { openBudgetModal(budgetEdit); return; }
    state.budgets = state.budgets.filter(b => b.id !== budgetEdit);
    await persist(); closeModal(); renderApp();
  }

  // ---------- Modal: metas ----------
  let goalEdit = null;
  function openGoalModal(id) {
    goalEdit = id || null;
    const g = id ? state.goals.find(x => x.id === id) : null;
    openModal('goal', `
      <div class="sheet-head"><h2>${g ? 'Editar meta' : 'Nueva meta'}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveGoal(event)">
        ${field('Nombre', `<input class="input" id="goal-name" required value="${C.esc(g ? g.name : '')}" placeholder="Ej. Viaje a Japón">`)}
        <div class="grid2">
          ${field('Objetivo', `<input class="input" id="goal-target" type="text" inputmode="decimal" required value="${C.esc(g ? g.target : '')}" placeholder="2000">`)}
          ${field('Ahorrado', `<input class="input" id="goal-current" type="text" inputmode="decimal" value="${C.esc(g ? g.current : '0')}">`)}
        </div>
        ${field('Fecha límite (opcional)', `<input class="input" id="goal-deadline" type="date" value="${C.esc(g && g.deadline ? g.deadline : '')}">`)}
        ${field('Icono', `<input class="input" id="goal-emoji" maxlength="4" value="${C.esc(g ? (g.emoji || '🎯') : '🎯')}">`)}
        <div class="form-actions">
          ${g ? `<button type="button" class="btn btn-danger" onclick="App.deleteGoal()">${icon('trash')} Borrar</button>` : ''}
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
  }
  async function saveGoal(ev) {
    ev.preventDefault();
    const name = $('#goal-name').value.trim();
    const target = C.parseAmount($('#goal-target').value);
    const current = C.parseAmount($('#goal-current').value);
    if (!name || !(target > 0)) { toast('Completa nombre y objetivo', 'error'); return; }
    const data = { name, target: C.round2(target), current: C.round2(Math.max(0, current)), deadline: $('#goal-deadline').value || '', emoji: $('#goal-emoji').value.trim() || '🎯' };
    if (goalEdit) {
      const g = state.goals.find(x => x.id === goalEdit);
      if (g) Object.assign(g, data);
    } else {
      state.goals.push(Object.assign({ id: C.randomId('goal'), color: '#0f9d7a' }, data));
    }
    await persist(); closeModal(); toast('Meta guardada', 'success'); renderApp();
  }
  async function deleteGoal() {
    if (!goalEdit) return;
    const ok = await confirmDialog('Borrar meta', '¿Seguro que quieres borrar esta meta?', 'Borrar', true);
    if (!ok) { openGoalModal(goalEdit); return; }
    state.goals = state.goals.filter(g => g.id !== goalEdit);
    await persist(); closeModal(); renderApp();
  }
  let goalContributionId = null;
  function openGoalContribution(id) {
    const g = state.goals.find(x => x.id === id);
    if (!g) return;
    goalContributionId = id;
    openModal('contribution', `
      <div class="sheet-head"><h2>Aportar a «${C.esc(g.name)}»</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveContribution(event)">
        ${field('Importe a aportar', `<input class="input input-amount" id="contrib-amount" type="text" inputmode="decimal" placeholder="0,00" required autofocus>`)}
        <p class="hint" style="margin-bottom:12px">Ahorrado actual: ${fmtMoney(g.current)} de ${fmtMoney(g.target)}.</p>
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Cancelar</button><button type="submit" class="btn btn-primary">Aportar</button></div>
      </form>`);
  }
  async function saveContribution(ev) {
    ev.preventDefault();
    const g = state.goals.find(x => x.id === goalContributionId);
    const amount = C.parseAmount($('#contrib-amount').value);
    if (!g || !(amount > 0)) { toast('Importe no válido', 'error'); return; }
    g.current = C.round2((Number(g.current) || 0) + amount);
    await persist(); closeModal(); toast('Aportación guardada', 'success'); renderApp();
  }

  // ---------- Modal: recurrente ----------
  let recEdit = null;
  function openRecurringModal(id) {
    recEdit = id || null;
    const r = id ? state.recurring.find(x => x.id === id) : null;
    const accs = accountOptions();
    if (!accs.length) { toast('Añade primero una cuenta', 'error'); App.openAccountModal(); return; }
    openModal('recurring', `
      <div class="sheet-head"><h2>${r ? 'Editar recurrente' : 'Nuevo recurrente'}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveRecurring(event)">
        ${field('Descripción', `<input class="input" id="rec-desc" required value="${C.esc(r ? r.description : '')}" placeholder="Ej. Alquiler">`)}
        <div class="grid2">
          ${field('Importe', `<input class="input" id="rec-amount" type="text" inputmode="decimal" required value="${C.esc(r ? r.amount : '')}" placeholder="0,00">`)}
          ${field('Tipo', selectHtml('rec-type', [{ value: 'expense', label: 'Gasto' }, { value: 'income', label: 'Ingreso' }], r ? r.type : 'expense'))}
        </div>
        <div class="grid2">
          ${field('Cuenta', selectHtml('rec-account', accs, r ? r.accountId : accs[0].value))}
          ${field('Frecuencia', selectHtml('rec-freq', Object.keys(C.FREQUENCIES).map(k => ({ value: k, label: I.frequency(k) })), r ? r.frequency : 'monthly'))}
        </div>
        ${field('Categoría', selectHtml('rec-cat', categoryOptions(r ? r.type : 'expense'), r ? r.categoryId : ''))}
        <div class="grid2">
          ${field('Próxima fecha', `<input class="input" id="rec-next" type="date" required value="${C.esc(r ? r.nextDate : C.todayISO())}">`)}
          ${field('Beneficiario', `<input class="input" id="rec-payee" value="${C.esc(r ? (r.payee || '') : '')}" placeholder="Opcional">`)}
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;margin-bottom:12px"><input type="checkbox" id="rec-active" ${!r || r.active ? 'checked' : ''}> Activo</label>
        <div class="form-actions">
          ${r ? `<button type="button" class="btn btn-danger" onclick="App.deleteRecurring()">${icon('trash')} Borrar</button>` : ''}
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
  }
  async function saveRecurring(ev) {
    ev.preventDefault();
    const type = $('#rec-type').value;
    const desc = $('#rec-desc').value.trim();
    const amount = C.parseAmount($('#rec-amount').value);
    if (!desc || !(amount > 0)) { toast('Completa descripción e importe', 'error'); return; }
    const data = {
      description: desc, amount: C.round2(amount), type, accountId: $('#rec-account').value,
      categoryId: $('#rec-cat').value || (type === 'income' ? 'cat_other_income' : 'cat_other'),
      frequency: $('#rec-freq').value, nextDate: $('#rec-next').value || C.todayISO(),
      payee: $('#rec-payee').value.trim(), active: $('#rec-active').checked
    };
    if (recEdit) {
      const r = state.recurring.find(x => x.id === recEdit);
      if (r) Object.assign(r, data);
    } else {
      state.recurring.push(Object.assign({ id: C.randomId('rec'), createdAt: new Date().toISOString() }, data));
    }
    await persist(); closeModal();
    const created = C.generateRecurring(state, C.todayISO());
    if (created > 0) await persist();
    toast(created > 0 ? `Recurrente guardado · ${created} movimiento(s) generado(s)` : 'Recurrente guardado', 'success');
    renderApp();
  }
  async function deleteRecurring() {
    if (!recEdit) return;
    const ok = await confirmDialog('Borrar recurrente', 'Los movimientos ya generados se conservarán.', 'Borrar', true);
    if (!ok) { openRecurringModal(recEdit); return; }
    state.recurring = state.recurring.filter(r => r.id !== recEdit);
    await persist(); closeModal(); renderApp();
  }

  // ---------- Modal: regla ----------
  function openRuleModal() {
    openModal('rule', `
      <div class="sheet-head"><h2>Nueva regla automática</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveRule(event)">
        <div class="grid2">
          ${field('Campo', selectHtml('rule-field', [{ value: 'description', label: 'Descripción' }, { value: 'payee', label: 'Beneficiario' }], 'description'))}
          ${field('Coincidencia', selectHtml('rule-match', [{ value: 'contains', label: 'Contiene' }, { value: 'equals', label: 'Es igual a' }], 'contains'))}
        </div>
        ${field('Texto a buscar', `<input class="input" id="rule-value" required placeholder="Ej. mercadona">`)}
        ${field('Categoría', selectHtml('rule-cat', categoryOptions('expense').concat(categoryOptions('income')), 'cat_food'))}
        <p class="hint" style="margin-bottom:12px">Se aplica a los movimientos nuevos que importes o sincronices.</p>
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Cancelar</button><button type="submit" class="btn btn-primary">Guardar regla</button></div>
      </form>`);
  }
  async function saveRule(ev) {
    ev.preventDefault();
    const value = $('#rule-value').value.trim();
    if (!value) { toast('Escribe el texto a buscar', 'error'); return; }
    state.rules.push({ id: C.randomId('rule'), field: $('#rule-field').value, match: $('#rule-match').value, value, categoryId: $('#rule-cat').value });
    await persist(); closeModal(); toast('Regla creada', 'success'); renderApp();
  }
  async function deleteRule(id) {
    state.rules = state.rules.filter(r => r.id !== id);
    await persist(); toast('Regla borrada'); renderApp();
  }
  async function applyRulesNow() {
    if (!state.rules || !state.rules.length) { toast('No hay reglas para ejecutar'); return; }
    const changed = C.applyRulesToTransactions(state);
    await persist();
    if (changed > 0) toast(`${changed} movimiento${changed === 1 ? '' : 's'} actualizado${changed === 1 ? '' : 's'}`, 'success');
    else toast('Ningún movimiento actualizado');
    renderApp();
  }

  // ---------- Modal: moneda / cambiar PIN ----------
  function openCurrency() {
    openModal('currency', `
      <div class="sheet-head"><h2>Moneda principal</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveCurrency(event)">
        ${field('Moneda', selectHtml('cur-select', C.CURRENCIES, currency()))}
        <p class="hint" style="margin-bottom:12px">Se usa para mostrar totales y como moneda por defecto de cuentas y movimientos nuevos.</p>
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Cancelar</button><button type="submit" class="btn btn-primary">Guardar</button></div>
      </form>`);
  }
  async function saveCurrency(ev) {
    ev.preventDefault();
    state.settings.currency = $('#cur-select').value;
    await persist(); closeModal(); toast('Moneda actualizada', 'success'); renderApp();
  }
  function openChangePin() {
    openModal('changepin', `
      <div class="sheet-head"><h2>Cambiar PIN</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveNewPin(event)">
        ${field('Nuevo PIN (6 dígitos)', `<input class="input" id="new-pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" required autocomplete="new-password">`)}
        ${field('Repite el nuevo PIN', `<input class="input" id="new-pin2" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" required autocomplete="new-password">`)}
        <p class="hint" style="margin-bottom:12px">Los datos se vuelven a cifrar con el nuevo PIN. No se puede recuperar si lo olvidas.</p>
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Cancelar</button><button type="submit" class="btn btn-primary">Cambiar PIN</button></div>
      </form>`);
  }
  async function saveNewPin(ev) {
    ev.preventDefault();
    const p1 = $('#new-pin').value, p2 = $('#new-pin2').value;
    if (!/^\d{6}$/.test(p1)) { toast('El PIN debe tener 6 dígitos', 'error'); return; }
    if (p1 !== p2) { toast('Los PIN no coinciden', 'error'); return; }
    try {
      const res = await C.changePin(state, p1);
      vaultKey = res.key;
      const bio = C.biometricStatus();
      if (bio.available && bio.enabled) {
        closeModal();
        try {
          await C.biometricEnrollNative(p1, I.tr('Actualizar acceso biométrico'), I.tr('Confirma tu huella o rostro'), I.tr('Cancelar'));
          toast('PIN actualizado', 'success');
        } catch (e) {
          C.biometricDisableNative();
          const msg = (e && e.message) || '';
          if (/cancel/i.test(msg)) toast('PIN actualizado · vuelve a activar el acceso biométrico');
          else toast('PIN actualizado · vuelve a activar el acceso biométrico', 'error');
        }
        renderApp();
      } else {
        closeModal(); toast('PIN actualizado', 'success');
      }
    } catch (e) { toast('No se pudo cambiar: ' + e.message, 'error'); }
  }
  function toggleBiometric() {
    const bio = C.biometricStatus();
    if (!bio.available) { toast('La biometría no está disponible en este dispositivo', 'error'); return; }
    if (bio.enabled) {
      C.biometricDisableNative();
      toast('Acceso biométrico desactivado', 'success');
      renderApp();
      return;
    }
    openBiometricEnable();
  }
  function openBiometricEnable() {
    openModal('bioPin', `
      <div class="sheet-head"><h2>Activar acceso biométrico</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveBiometricEnable(event)">
        ${field('PIN actual', `<input class="input" id="bio-pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" required autocomplete="current-password">`)}
        <p class="hint" style="margin-bottom:12px">Confirma tu PIN y después tu huella o rostro. Tu PIN se guardará cifrado con una clave protegida por la biometría del dispositivo.</p>
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Cancelar</button><button type="submit" class="btn btn-primary">Activar</button></div>
      </form>`);
  }
  async function saveBiometricEnable(ev) {
    ev.preventDefault();
    const pin = (($('#bio-pin') || {}).value || '').trim();
    if (!/^\d{6}$/.test(pin)) { toast('El PIN debe tener 6 dígitos', 'error'); return; }
    try {
      const check = await C.unlockVault(pin);
      if (!check || !check.key) throw new Error('PIN incorrecto');
    } catch (e) {
      toast(e && e.code === 'BAD_PIN' ? 'PIN incorrecto' : 'No se pudo comprobar el PIN', 'error');
      return;
    }
    closeModal();
    try {
      await C.biometricEnrollNative(pin, I.tr('Activar acceso biométrico'), I.tr('Confirma tu huella o rostro'), I.tr('Cancelar'));
      toast('Acceso biométrico activado', 'success');
    } catch (e) {
      const msg = (e && e.message) || '';
      if (!/cancel/i.test(msg)) toast('No se pudo activar: ' + msg, 'error');
    }
    renderApp();
  }

  // ---------- Importar / exportar / copias ----------
  function utf8ToB64(str) {
    return C.bytesToB64(new TextEncoder().encode(str));
  }
  function openImport() {
    const accs = accountOptions();
    if (!accs.length) { toast('Añade primero una cuenta', 'error'); App.openAccountModal(); return; }
    openModal('import', `
      <div class="sheet-head"><h2>Importar extracto</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.doImport(event)">
        ${field('Cuenta de destino', selectHtml('imp-account', accs, accs[0].value))}
        ${field('Archivo CSV, OFX o QFX', `<input class="input" id="imp-file" type="file" accept=".csv,.ofx,.qfx,.txt,text/csv,text/plain" required style="padding:10px">`)}
        <div class="hint-box" style="margin-bottom:12px">CSV: detecta columnas de fecha, concepto e importe (admite coma decimal y punto y coma). OFX/QFX: importa los bloques de movimientos. Los duplicados se omiten.</div>
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Cancelar</button><button type="submit" class="btn btn-primary">Importar</button></div>
      </form>`);
  }
  async function doImport(ev) {
    ev.preventDefault();
    const fileInput = $('#imp-file');
    const accountId = $('#imp-account').value;
    if (!fileInput.files || !fileInput.files[0]) { toast('Elige un archivo', 'error'); return; }
    try {
      const text = await fileInput.files[0].text();
      const isOfx = /<OFX|<STMTTRN/i.test(text) || /\.(ofx|qfx)$/i.test(fileInput.files[0].name);
      const res = isOfx ? await C.importOFX(state, text, accountId) : await C.importCSVRows(state, text, accountId);
      if (res.error) { toast(res.error, 'error'); return; }
      await persist(); closeModal();
      toast(`Importados ${res.imported} movimiento(s)${res.skipped ? ` · ${res.skipped} omitido(s)` : ''}${res.transfersLinked ? ` · ${res.transfersLinked} traspaso(s)` : ''}`, 'success');
      renderApp();
    } catch (e) { toast('Error al importar: ' + e.message, 'error'); }
  }
  async function exportCSV() {
    try {
      const csv = C.exportCSV(state);
      const res = await C.saveFileNative(`securo-local-movimientos-${C.todayISO()}.csv`, 'text/csv', utf8ToB64(csv));
      toast('CSV guardado en ' + res.path, 'success');
    } catch (e) { toast('No se pudo exportar: ' + e.message, 'error'); }
  }
  function openBackup() {
    openModal('backup', `
      <div class="sheet-head"><h2>Crear copia de seguridad</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.doBackup(event)">
        ${field('Contraseña de la copia', `<input class="input" id="bk-pass" type="password" minlength="6" required autocomplete="new-password">`)}
        ${field('Repite la contraseña', `<input class="input" id="bk-pass2" type="password" minlength="6" required autocomplete="new-password">`)}
        <div class="hint-box" style="margin-bottom:12px">El archivo se cifra con AES-256-GCM usando esta contraseña (puede ser distinta de tu PIN). Sin ella no se puede restaurar.</div>
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Cancelar</button><button type="submit" class="btn btn-primary">Crear copia</button></div>
      </form>`);
  }
  async function doBackup(ev) {
    ev.preventDefault();
    const p1 = $('#bk-pass').value, p2 = $('#bk-pass2').value;
    if (p1.length < 6) { toast('Usa al menos 6 caracteres', 'error'); return; }
    if (p1 !== p2) { toast('Las contraseñas no coinciden', 'error'); return; }
    try {
      const data = await C.makeBackup(state, p1);
      const res = await C.saveFileNative(`securo-local-copia-${C.todayISO()}.securobak`, 'application/json', utf8ToB64(data));
      state.meta.lastBackup = new Date().toISOString();
      await persist(); closeModal();
      toast('Copia guardada en ' + res.path, 'success');
      renderApp();
    } catch (e) { toast('No se pudo crear la copia: ' + e.message, 'error'); }
  }
  function openRestore() {
    openModal('restore', `
      <div class="sheet-head"><h2>Restaurar copia</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.doRestore(event)">
        ${field('Archivo de copia (.securobak)', `<input class="input" id="rs-file" type="file" accept="*/*" required style="padding:10px">`)}
        ${field('Contraseña de la copia', `<input class="input" id="rs-pass" type="password" required autocomplete="off">`)}
        <div class="hint-box warn" style="margin-bottom:12px">Al restaurar se sustituirán todos los datos actuales por los de la copia. El PIN actual se mantiene.</div>
        <div class="form-actions"><button type="button" class="btn" onclick="App.closeModal()">Cancelar</button><button type="submit" class="btn btn-primary">Restaurar</button></div>
      </form>`);
  }
  async function doRestore(ev) {
    ev.preventDefault();
    const input = $('#rs-file');
    const pass = $('#rs-pass').value;
    if (!input.files || !input.files[0]) { toast('Elige un archivo', 'error'); return; }
    try {
      const text = await input.files[0].text();
      const restored = await C.readBackup(text, pass);
      const ok = await confirmDialog('Restaurar copia', 'Se reemplazarán tus datos actuales por los de la copia. ¿Continuar?', 'Restaurar', true);
      if (!ok) { openRestore(); return; }
      state = restored;
      C.generateRecurring(state, C.todayISO());
      await persist(); closeModal();
      toast('Copia restaurada', 'success');
      screen = 'home'; renderApp();
    } catch (e) { toast(e.message || 'No se pudo restaurar', 'error'); }
  }

  // ---------- Banco: configuración ----------
  function bankCreds() {
    const b = state.bank || {};
    return { appId: (b.appId || '').trim(), privateKeyPem: b.privateKeyPem || '' };
  }
  function openBankConfig() {
    const b = state.bank || {};
    openModal('bankConfig', `
      <div class="sheet-head"><h2>Enable Banking</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveBankConfig(event)">
        <div class="hint-box" style="margin-bottom:12px">
          <b>Cómo obtener tus credenciales (gratis):</b><br>
          1. Entra en <b>enablebanking.com</b> y crea una cuenta.<br>
          2. Crea una aplicación en modo <b>Production</b> con la URL de retorno exacta:<br>
          <span class="code">https://localhost:8443/callback</span><br>
          3. Descarga el archivo <b>.pem</b> de clave privada y copia el <b>Application ID</b>.<br>
          4. En modo restringido, vincula tus cuentas en el panel de Enable Banking.
        </div>
        ${field('Application ID', `<input class="input" id="eb-appid" required value="${C.esc(b.appId || '')}" placeholder="UUID de tu aplicación" autocomplete="off">`)}
        ${field('Clave privada PEM', `<textarea class="input" id="eb-pem" required placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----">${C.esc(b.privateKeyPem || '')}</textarea>`)}
        <p class="hint" style="margin-bottom:10px">La clave se guarda cifrada dentro de la bóveda de la app y nunca se envía a ningún servidor nuestro (no existe).</p>
        <div class="form-actions">
          <button type="button" class="btn" onclick="App.testBankConfig()">Probar conexión</button>
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
  }
  function readBankConfigForm() {
    return { appId: ($('#eb-appid') ? $('#eb-appid').value : '').trim(), privateKeyPem: ($('#eb-pem') ? $('#eb-pem').value : '').trim() };
  }
  async function testBankConfig() {
    const creds = readBankConfigForm();
    if (!creds.appId || !creds.privateKeyPem) { toast('Rellena App ID y clave PEM', 'error'); return; }
    toast('Probando credenciales…');
    try {
      const list = await C.ebListAspsps(creds, 'ES');
      toast(`Conexión correcta · ${list.length} bancos disponibles en España`, 'success');
    } catch (e) { toast('Error: ' + e.message, 'error'); }
  }
  async function saveBankConfig(ev) {
    ev.preventDefault();
    const creds = readBankConfigForm();
    state.bank.appId = creds.appId;
    state.bank.privateKeyPem = creds.privateKeyPem;
    await persist(); closeModal(); toast('Credenciales guardadas', 'success'); renderApp();
  }

  // ---------- Banco: conectar / callback / sync ----------
  const COUNTRIES = [
    ['ES', 'España'], ['PT', 'Portugal'], ['FR', 'Francia'], ['DE', 'Alemania'], ['IT', 'Italia'],
    ['NL', 'Países Bajos'], ['BE', 'Bélgica'], ['IE', 'Irlanda'], ['AT', 'Austria'], ['FI', 'Finlandia'],
    ['SE', 'Suecia'], ['DK', 'Dinamarca'], ['NO', 'Noruega'], ['PL', 'Polonia'], ['CZ', 'Chequia'], ['GR', 'Grecia']
  ];
  function openConnectBank() {
    const b = state.bank || {};
    if (!b.appId || !b.privateKeyPem) { toast('Configura primero Enable Banking', 'error'); openBankConfig(); return; }
    openModal('connectBank', `
      <div class="sheet-head"><h2>Conectar banco</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.loadBanks(event)">
        <div class="grid2">
          ${field('País', selectHtml('bank-country', COUNTRIES.map(([v, l]) => ({ value: v, label: l })), 'ES'))}
          ${field('Historial inicial', selectHtml('bank-days', [{ value: '90', label: '90 días' }, { value: '365', label: '1 año' }, { value: '730', label: '2 años' }], '730'))}
        </div>
        <button class="btn btn-primary btn-block" type="submit">Buscar bancos</button>
      </form>
      <div id="bank-list" style="margin-top:14px"></div>`);
  }
  async function loadBanks(ev) {
    if (ev) ev.preventDefault();
    const country = $('#bank-country').value;
    const days = $('#bank-days').value;
    App._connectDays = Number(days) || 730;
    App._connectCountry = country;
    const box = $('#bank-list');
    box.innerHTML = `<div class="card empty"><span class="sync-spinner" style="border-color:#cbd5e1;border-top-color:var(--primary)"></span><br>Consultando bancos de ${C.esc((COUNTRIES.find(c => c[0] === country) || ['', country])[1])}…</div>`;
    try {
      const list = await C.ebListAspsps(bankCreds(), country);
      if (!list.length) { box.innerHTML = `<div class="card empty">No hay bancos disponibles para este país.</div>`; return; }
      box.innerHTML = `<div class="search-box" style="margin-bottom:10px">${icon('search', 'style="width:18px;height:18px;color:#94a3b8"')}<input id="bank-search" placeholder="Buscar banco…" oninput="App.filterBanks(this.value)"></div>
        <div class="card" style="padding:6px 14px;max-height:44vh;overflow-y:auto" id="bank-items">${list.map((bk, i) => bankItemHtml(bk, i)).join('')}</div>
        <p class="hint" style="margin-top:10px">Al pulsar un banco se abrirá su página de autorización en el navegador. Al terminar, volverás a esta app. En modo restringido solo aparecen las cuentas que hayas vinculado en el panel de Enable Banking.</p>`;
      App._banks = list;
    } catch (e) {
      box.innerHTML = `<div class="hint-box danger">No se pudo conectar con Enable Banking: ${C.esc(e.message)}</div><button class="btn btn-block" style="margin-top:10px" onclick="App.openBankConfig()">Revisar credenciales</button>`;
    }
  }
  function bankItemHtml(bk, i) {
    return `<button class="row-item" onclick="App.startBankAuth(${i})">
      <div class="row-icon">${icon('bank')}</div>
      <div class="row-main"><div class="row-title">${C.esc(bk.name)}</div><div class="row-sub">${C.esc(bk.country)}${bk.maxConsentDays ? ' · consentimiento ' + Math.round(bk.maxConsentDays / 86400) + ' días' : ''}</div></div>
      <span class="row-chevron">${icon('chevron')}</span>
    </button>`;
  }
  function filterBanks(q) {
    const nq = C.normText(q);
    const list = App._banks || [];
    const wrap = $('#bank-items');
    if (!wrap) return;
    const filtered = list.map((bk, i) => ({ bk, i })).filter(x => !nq || C.normText(x.bk.name).includes(nq));
    wrap.innerHTML = filtered.length ? filtered.map(x => bankItemHtml(x.bk, x.i)).join('') : `<div class="empty">Sin resultados</div>`;
  }
  function stopBankPolling() {
    if (bankPollTimer) { clearInterval(bankPollTimer); bankPollTimer = null; }
  }
  function cancelBankFlow() {
    stopBankPolling();
    if (bankFlow) bankFlow.cancelled = true;
    bankFlow = null;
    C.savePendingAuth(null);
    if (typeof AndroidBridge !== 'undefined' && AndroidBridge.stopCallbackServer) { try { AndroidBridge.stopCallbackServer(); } catch (e) {} }
    closeModal();
  }
  async function startBankAuth(index) {
    const bk = (App._banks || [])[index];
    if (!bk) return;
    await beginBankAuth({ country: bk.country || App._connectCountry, bankName: bk.name, initialDays: App._connectDays || 730, connectionId: null, maxConsentDays: bk.maxConsentDays || null });
  }
  async function reconnectBank(connectionId) {
    const conn = (state.bank.connections || []).find(c => c.id === connectionId);
    if (!conn) return;
    await beginBankAuth({ country: conn.country || 'ES', bankName: conn.bankName || conn.aspspName, initialDays: conn.initialDays || 730, connectionId, maxConsentDays: conn.maxConsentDays || null });
  }
  async function beginBankAuth(opts) {
    const creds = bankCreds();
    if (!creds.appId || !creds.privateKeyPem) { toast('Configura Enable Banking', 'error'); openBankConfig(); return; }
    let serverStatus = 'OK:8443';
    if (typeof AndroidBridge !== 'undefined' && AndroidBridge.startCallbackServer) {
      try { serverStatus = AndroidBridge.startCallbackServer(); } catch (e) { serverStatus = 'ERR:' + e.message; }
    }
    if (String(serverStatus).startsWith('ERR:')) {
      toast('No se pudo abrir el puerto local 8443: ' + String(serverStatus).slice(4), 'error');
    }
    const stateParam = C.uuid();
    const redirectUrl = 'https://localhost:8443/callback';
    const maxConsentSeconds = Number(opts.maxConsentDays) || 0;
    const pending = {
      state: stateParam, country: opts.country, bankName: opts.bankName,
      connectionId: opts.connectionId || null, initialDays: opts.initialDays || 730,
      maxConsentDays: maxConsentSeconds || null,
      redirectUrl, createdAt: Date.now()
    };
    bankFlow = { pending, cancelled: false };
    C.savePendingAuth(pending);
    showBankWaitModal(opts.bankName);
    try {
      // Cada banco limita la validez del consentimiento (Trade Republic, por ejemplo, 90 días).
      let validDays = maxConsentSeconds > 0 ? Math.min(179, Math.max(1, Math.floor(maxConsentSeconds / 86400))) : 90;
      let url;
      try {
        url = await C.ebStartAuth(creds, {
          country: opts.country, bankName: opts.bankName, state: stateParam,
          redirectUrl, validUntilDays: validDays, psuType: 'personal'
        });
      } catch (e1) {
        const m = String(e1.message || '').match(/more than\s+(\d+)\s+seconds/i);
        if (!m) throw e1;
        const maxSec = Number(m[1]) || 0;
        validDays = Math.max(1, Math.floor(maxSec / 86400));
        pending.maxConsentDays = maxSec;
        C.savePendingAuth(pending);
        url = await C.ebStartAuth(creds, {
          country: opts.country, bankName: opts.bankName, state: stateParam,
          redirectUrl, validUntilDays: validDays, psuType: 'personal'
        });
      }
      if (bankFlow && bankFlow.cancelled) return;
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.openExternal) {
        AndroidBridge.openExternal(url);
      } else {
        window.open(url, '_blank');
      }
      bankPollTimer = setInterval(async () => {
        if (!bankFlow || bankFlow.cancelled) return;
        try {
          if (typeof AndroidBridge !== 'undefined' && AndroidBridge.getCapturedCallback) {
            const captured = AndroidBridge.getCapturedCallback();
            if (captured) { await handleBankCallback(captured); }
          }
        } catch (e) { /* seguir esperando */ }
      }, 1200);
    } catch (e) {
      stopBankPolling();
      bankFlow = null;
      C.savePendingAuth(null);
      toast('Enable Banking: ' + e.message, 'error');
      closeModal();
      if (String(serverStatus).startsWith('OK') && typeof AndroidBridge !== 'undefined' && AndroidBridge.stopCallbackServer) AndroidBridge.stopCallbackServer();
    }
  }
  function showBankWaitModal(bankName) {
    openModal('bankWait', `
      <div class="sheet-head"><h2>Autorizando en ${C.esc(bankName)}</h2></div>
      <div class="card" style="text-align:center">
        <div style="margin:8px auto 12px" class="sync-spinner"></div>
        <p style="font-size:14px;font-weight:600">Esperando la autorización del banco…</p>
        <p class="hint" style="margin:8px 0 14px">Se ha abierto el navegador. Inicia sesión y acepta el acceso de solo lectura. Cuando termines, el banco redirigirá a <span class="code">https://localhost:8443/callback</span> y volverás aquí automáticamente. Si el navegador avisa del certificado, pulsa «Avanzado» → «Continuar».</p>
        <div class="divider"></div>
        <p class="hint" style="margin-bottom:8px">¿No vuelve solo? Pega aquí la URL completa a la que llegó el navegador:</p>
        <input class="input" id="cb-manual" placeholder="https://localhost:8443/callback?code=..." autocomplete="off" style="font-size:12px">
        <div class="form-actions" style="margin-top:12px">
          <button class="btn" onclick="App.cancelBankFlow()">Cancelar</button>
          <button class="btn btn-primary" onclick="App.manualCallback()">Continuar</button>
        </div>
      </div>`);
  }
  async function manualCallback() {
    const inp = $('#cb-manual');
    const url = inp ? inp.value.trim() : '';
    if (!url) { toast('Pega la URL completa de retorno', 'error'); return; }
    await handleBankCallback(url);
  }
  let processingBankCallback = false;
  async function handleBankCallback(url) {
    if (processingBankCallback) return;
    processingBankCallback = true;
    try {
      const pending = (bankFlow && bankFlow.pending) || C.loadPendingAuth();
      if (!pending) { toast('No hay ninguna conexión bancaria en curso', 'error'); return; }
      if (bankFlow && bankFlow.cancelled) return;
      const cb = C.parseCallbackUrl(url);
      if (cb.error) throw new Error(cb.errorDescription || cb.error || 'El banco rechazó la autorización');
      if (!cb.code) throw new Error('La URL de retorno no contiene ningún código de autorización');
      if (cb.state && pending.state && cb.state !== pending.state) throw new Error('El estado de autorización no coincide. Vuelve a intentarlo.');
      stopBankPolling();
      const creds = bankCreds();
      showSyncModal('Creando sesión bancaria con Enable Banking…');
      const data = await C.ebExchangeCode(creds, cb.code);
      const sessionId = data.session_id || data.sessionId;
      if (!sessionId) throw new Error('Enable Banking no devolvió session_id');
      let conn = pending.connectionId ? (state.bank.connections || []).find(c => c.id === pending.connectionId) : null;
      if (conn) {
        conn.sessionId = sessionId;
        conn.status = 'active';
        conn.validUntil = (data.access && data.access.valid_until) || conn.validUntil;
        conn.aspspName = (data.aspsp && data.aspsp.name) || conn.aspspName || pending.bankName;
        conn.country = pending.country || conn.country;
        conn.bankName = pending.bankName || conn.bankName;
        conn.maxConsentDays = pending.maxConsentDays || conn.maxConsentDays || null;
      } else {
        conn = {
          id: C.randomId('conn'), provider: 'enable_banking',
          aspspName: (data.aspsp && data.aspsp.name) || pending.bankName,
          bankName: pending.bankName, country: pending.country,
          maxConsentDays: pending.maxConsentDays || null,
          sessionId, status: 'active', validUntil: (data.access && data.access.valid_until) || null,
          createdAt: new Date().toISOString(), lastSync: null, lastSyncAt: null,
          initialDays: pending.initialDays || 730, accountCache: {}
        };
        state.bank.connections = state.bank.connections || [];
        state.bank.connections.push(conn);
      }
      C.savePendingAuth(null);
      bankFlow = null;
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.stopCallbackServer) { try { AndroidBridge.stopCallbackServer(); } catch (e) {} }
      await persist();
      await runSync(conn, pending.initialDays || conn.initialDays || 730);
    } catch (e) {
      stopBankPolling();
      bankFlow = null;
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.stopCallbackServer) { try { AndroidBridge.stopCallbackServer(); } catch (err) {} }
      closeModal();
      toast('No se pudo conectar: ' + e.message, 'error');
    } finally {
      processingBankCallback = false;
    }
  }
  function showSyncModal(text) {
    openModal('sync', `
      <div class="sheet-head"><h2>Sincronizando</h2></div>
      <div class="card" style="text-align:center;padding:24px 16px">
        <div class="sync-spinner" style="border-color:#cbd5e1;border-top-color:var(--primary);width:28px;height:28px;margin-bottom:14px"></div>
        <p id="sync-text" style="font-size:14px;font-weight:600">${C.esc(text || 'Sincronizando…')}</p>
        <p class="hint" style="margin-top:8px">Esto puede tardar unos segundos según el banco.</p>
      </div>`);
  }
  function setSyncText(t) { const el = $('#sync-text'); if (el) el.textContent = I.tr(t); }
  async function runSync(conn, initialDays) {
    showSyncModal('Preparando sincronización…');
    try {
      const summary = await C.ebSyncConnection(state, conn, bankCreds(), {
        initialDays: initialDays || 730,
        onProgress: (t) => setSyncText(t)
      });
      await persist();
      closeModal();
      if (summary.errors && summary.errors.length) {
        openModal('syncResult', `
          <div class="sheet-head"><h2>Resultado de la sincronización</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
          <div class="card">
            <p style="font-size:14px;margin-bottom:8px">Cuentas: <b>${summary.accounts}</b> · Movimientos nuevos: <b>${summary.imported}</b> · Omitidos: <b>${summary.skipped}</b>${summary.transfersLinked ? ` · Traspasos detectados: <b>${summary.transfersLinked}</b>` : ''}</p>
            <div class="hint-box warn" style="margin:10px 0">${summary.errors.map(e => C.esc(e)).join('<br>')}</div>
            <button class="btn btn-primary btn-block" onclick="App.closeModal()">Entendido</button>
          </div>`);
      } else {
        toast(`Sincronizado · ${summary.accounts} cuenta(s), ${summary.imported} movimiento(s) nuevo(s)${summary.transfersLinked ? `, ${summary.transfersLinked} traspaso(s)` : ''}`, 'success');
      }
      if (screen !== 'settings' && screen !== 'home') screen = 'home';
      renderApp();
    } catch (e) {
      closeModal();
      toast('Error de sincronización: ' + e.message, 'error');
      renderApp();
    }
  }
  async function syncConnection(id) {
    const conn = (state.bank.connections || []).find(c => c.id === id);
    if (!conn) return;
    await runSync(conn, conn.initialDays || 730);
  }
  async function syncAllBanks() {
    const allConns = state.bank.connections || [];
    const conns = allConns.filter(c => c.status !== 'expired');
    const trCfg = state.tradeRepublic || {};
    const trConfigured = !!(trCfg.phone && trCfg.pin);
    if (!conns.length && !trConfigured) {
      const expired = allConns.length > 0;
      if (expired) { go('settings'); } else { openConnectBank(); }
      return;
    }
    showSyncModal('Sincronizando conexiones…');
    let totalAccounts = 0, totalImported = 0, totalLinked = 0;
    let trImported = 0, trPositions = 0, trSynced = false;
    const errors = [];
    try {
      for (const conn of conns) {
        const summary = await C.ebSyncConnection(state, conn, bankCreds(), {
          initialDays: conn.initialDays || 730,
          onProgress: (t) => setSyncText(`${conn.aspspName || 'Banco'}: ${t}`)
        });
        totalAccounts += summary.accounts;
        totalImported += summary.imported;
        totalLinked += summary.transfersLinked || 0;
        if (summary.errors) errors.push(...summary.errors);
        await persist();
      }
      if (trConfigured) {
        try {
          const summary = await C.trSync(state, {
            waitSeconds: 55,
            onStatus: (t) => setSyncText('Trade Republic: ' + t),
            onProgress: (t) => setSyncText('Trade Republic: ' + t)
          });
          trImported = summary.imported || 0;
          trPositions = summary.positions || 0;
          if (summary.errors) errors.push(...summary.errors);
          trSynced = true;
          await persist();
        } catch (e) {
          const msg = e && (e.message || String(e)) || 'Error desconocido';
          errors.push('Trade Republic: ' + msg);
          logEvent('error', 'TR sync: ' + (e && e.stack ? e.stack : msg));
        }
      }
      closeModal();
      if (errors.length) {
        openModal('syncResult', `
          <div class="sheet-head"><h2>Resultado de la sincronización</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
          <div class="card">
            <div class="hint-box warn" style="margin-bottom:10px">${errors.map(e => C.esc(e)).join('<br>')}</div>
            <button class="btn btn-primary btn-block" onclick="App.closeModal()">Entendido</button>
          </div>`);
      } else {
        const parts = [];
        if (conns.length) parts.push(`${totalAccounts} cuenta(s), ${totalImported} movimiento(s) nuevo(s)${totalLinked ? `, ${totalLinked} traspaso(s)` : ''}`);
        if (trSynced) parts.push(`Trade Republic: ${trImported} movimiento(s), ${trPositions} posición(es)`);
        toast('Sincronizado · ' + parts.join(' · '), 'success');
      }
      renderApp();
    } catch (e) {
      closeModal();
      toast('Error de sincronización: ' + e.message, 'error');
      renderApp();
    }
  }
  async function disconnectBank(id) {
    const conn = (state.bank.connections || []).find(c => c.id === id);
    if (!conn) return;
    const ok = await confirmDialog('Desconectar banco', `Se dejará de sincronizar «${conn.aspspName || conn.bankName}». Las cuentas y movimientos ya guardados se conservarán en local.`, 'Desconectar', true);
    if (!ok) return;
    state.bank.connections = state.bank.connections.filter(c => c.id !== id);
    state.accounts.forEach(a => {
      if (a.bank && a.bank.connectionId === id) { delete a.bank; }
    });
    await persist(); toast('Banco desconectado'); renderApp();
  }

  // ---------- captura de pantalla ----------
  async function captureScreenshot() {
    try {
      const res = await C.takeScreenshotNative();
      window.__lastScreenshot = res;
    } catch (e) {
      toast('No se pudo sacar la captura: ' + e.message, 'error');
    }
  }
  function confirmScreenshot() { captureScreenshot(); }
  function openLastScreenshot() {
    if (window.__lastScreenshot && window.__lastScreenshot.uri) {
      C.openImageNative(window.__lastScreenshot.uri);
    }
  }

  // ---------- widget: gasto en efectivo ----------
  function openCashExpense() {
    if (!unlocked || !state) { window.__pendingCashExpense = true; return; }
    const cash = state.accounts.find(a => !a.archived && a.type === 'cash');
    if (cash) {
      App._presetAccountId = cash.id;
      App._newTxType = 'expense';
      openTxModal();
    } else {
      toast('Crea tu cuenta de efectivo para usar el widget');
      openAccountModal(null, { cashFlow: true });
    }
  }
  window.__openCashExpense = function () {
    if (!unlocked) { window.__pendingCashExpense = true; return; }
    openCashExpense();
  };

  // ---------- idioma ----------
  function setLanguage(lang) {
    const l = I.setLang(lang);
    if (state) {
      if (!state.settings) state.settings = {};
      state.settings.language = l;
      state.settings.locale = I.locale();
      persist();
    }
    if (!unlocked) {
      renderAuth();
    } else {
      renderApp();
      toast('Idioma cambiado');
    }
  }

  // ---------- eventos externos ----------
  window.__bankCallback = function (url) {
    if (!unlocked) {
      window.__pendingBankCallbackUrl = url;
      return;
    }
    handleBankCallback(url);
  };

  // ---------- API pública de la UI ----------
  const App = {
    go, lock: () => lockApp(true), closeModal,
    pinKey(d) { if (auth.busy || auth.buffer.length >= 6) return; auth.buffer += d; refreshPinDots(); if (auth.buffer.length === 6) setTimeout(pinSubmit, 120); },
    pinBack() { if (auth.busy) return; auth.buffer = auth.buffer.slice(0, -1); refreshPinDots(); },
    pinClear() { if (auth.busy) return; auth.buffer = ''; refreshPinDots(); },
    shiftMonth(d) { ui.month = shiftMonth(ui.month, d); renderApp(); },
    shiftBudgetMonth(d) { ui.budgetMonth = shiftMonth(ui.budgetMonth, d); renderApp(); },
    onSearch(v) { ui.search = v; updateTxList(); },
    setFilter(v) { ui.filter = v; renderApp(); },
    setAccountFilter(v) { ui.accountFilter = v; renderApp(); },
    openTxModal, saveTx, deleteTx, txSetType, txSelectCat, txSetMode,
    toggleGroupPick, groupPickSearch, toggleGroup, openGroupModal,
    toggleGroupEditPick, groupEditSearch, saveGroupEdit, dissolveGroup,
    openAccountModal, saveAccount, deleteAccount,
    openCategoryModal, saveCategory, deleteCategory, pickEmoji,
    openBudgetModal, saveBudget, deleteBudget,
    openGoalModal, saveGoal, deleteGoal, openGoalContribution, saveContribution,
    openRecurringModal, saveRecurring, deleteRecurring,
    openRuleModal, saveRule, deleteRule, applyRulesNow,
    openCurrency, saveCurrency, openChangePin, saveNewPin,
    biometricUnlock: triggerBiometricUnlock, toggleBiometric, openBiometricEnable, saveBiometricEnable,
    openImport, doImport, exportCSV, openBackup, doBackup, openRestore, doRestore,
    openBankConfig, saveBankConfig, testBankConfig,
    openConnectBank, loadBanks, filterBanks, startBankAuth, reconnectBank,
    manualCallback, cancelBankFlow, syncConnection, syncAllBanks, disconnectBank,
    captureScreenshot, confirmScreenshot, openLastScreenshot,
    openDailyBudgetModal, updateDailyPreview, saveDailyBudget, deleteDailyBudget,
    dailyAddExpense, openCashExpense,
    openMortgageCalc, calcMortgage, openSavingsCalc, calcSavings, setLanguage,
    openTrConfigModal, saveTrConfig, syncTradeRepublic, disconnectTr, openLog, copyLog, clearLog,
    shiftInvMonth, setInvFilter, openInvestmentMonthModal
  };
  window.App = App;
  // alias para los botones con onclick="App.closeModal()"
  App.closeModal = function () {
    if (modalType === 'bankWait') { cancelBankFlow(); return; }
    closeModal();
  };

  // ---------- arranque ----------
  function boot() {
    try { C.setLogger(logEvent); } catch (e) { /* opcional */ }
    window.addEventListener('error', (e) => { logEvent('error', 'JS error: ' + (e.message || (e.error && e.error.message) || e.error)); });
    window.addEventListener('unhandledrejection', (e) => { const r = e.reason; logEvent('error', 'Promise rechazada: ' + (r && (r.stack || r.message) || r)); });
    auth.bioAutoTried = false;
    if (C.vaultExists()) {
      auth.mode = 'unlock';
      renderAuth();
    } else {
      auth.mode = 'setup';
      renderAuth();
    }
    if (typeof AndroidBridge !== 'undefined' && AndroidBridge.getCapturedCallback) {
      // si la app se abrió desde un callback bancario antes de estar lista, se entrega tras desbloquear
      setTimeout(() => {
        try {
          const captured = AndroidBridge.getCapturedCallback();
          if (captured && !bankFlow && C.loadPendingAuth()) window.__pendingBankCallbackUrl = captured;
        } catch (e) {}
      }, 500);
    }
  }
  boot();
})();
