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
    invMonth: C.todayISO().slice(0, 7), invFilter: 'all', invTab: 'positions', expandedPositionId: null, expandedGoalId: null,
    settingsSection: null, settingsEditId: null, settingsCatKind: 'expense', settingsOrgTab: 'recurring', bankFocus: null,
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
    fingerprint: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>',
    calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8"/><path d="M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 7 7 0 1 0 20 14.5z"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>'
  };
  function icon(name, extra) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${ICON_PATHS[name] || ''}</svg>`;
  }
  const CAT_ICON_PATHS = {
    cart: '<circle cx="9.5" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/><path d="M3 4h2l2.1 11.1a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.2L21 7H6"/>',
    car: '<path d="M5 16v-4l1.7-4.2A2 2 0 0 1 8.5 6h7a2 2 0 0 1 1.8 1.2L19 12v4"/><path d="M5 12h14"/><circle cx="7.5" cy="16.5" r="1.4"/><circle cx="16.5" cy="16.5" r="1.4"/><path d="M6 19h12"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    utensils: '<path d="M6 3v8a2 2 0 0 0 4 0V3"/><path d="M8 11v10"/><path d="M17 3v18"/><path d="M15 3c0 4 4 4 4 0"/>',
    bag: '<path d="M6 8h12l1 12H5z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    heart: '<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1z"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="m10 8 5 4-5 4z"/>',
    phone: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M10 18h4"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0 0 4h12"/><path d="M8 7h6"/>',
    plane: '<path d="m21 3-9 18-2-8-8-2z"/><path d="m21 3-11 11"/>',
    box: '<path d="m12 3 9 5-9 5-9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
    chart: '<path d="M4 19V5M4 19h16"/><path d="m7 15 4-5 3 3 6-7"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v10a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14" r="1"/>',
    tag: '<path d="M20 12 12 20l-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8"/><path d="M12 8v12"/><path d="M12 8C10 8 8 7 8 5a2 2 0 0 1 4 0zm0 0c2 0 4-1 4-3a2 2 0 0 0-4 0z"/>',
    paw: '<circle cx="12" cy="15" r="4"/><circle cx="6" cy="9" r="2"/><circle cx="10" cy="5.5" r="2"/><circle cx="14" cy="5.5" r="2"/><circle cx="18" cy="9" r="2"/>',
    dumbbell: '<path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/>',
    gamepad: '<path d="M6 8h12a4 4 0 0 1 4 4v2a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-2a4 4 0 0 1 4-4z"/><path d="M8 11v2M7 12h2"/><circle cx="16" cy="12" r=".8" fill="currentColor"/>',
    coffee: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 9h2a2 2 0 0 1 0 4h-2"/><path d="M7 2v2M11 2v2"/>',
    receipt: '<path d="M5 3h14v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L7 20z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
    wrench: '<path d="M14.5 6.5a4 4 0 0 0-5-5L12 4 9 7 6.5 4.5a4 4 0 0 0 5 5L4 17a2.8 2.8 0 0 0 4 4l7.5-7.5a4 4 0 0 0 5-5L18 11l-3 3z"/>',
    swap: ICON_PATHS.swap
  };
  const CAT_ICON_KEYS = ['cart','car','home','bolt','utensils','bag','heart','play','phone','book','plane','box','briefcase','chart','wallet','gift','paw','dumbbell','gamepad','coffee','receipt','wrench'];
  const DEFAULT_CAT_ICONS = {
    cat_food: 'cart', cat_transport: 'car', cat_housing: 'home', cat_utilities: 'bolt',
    cat_restaurants: 'utensils', cat_shopping: 'bag', cat_health: 'heart', cat_leisure: 'play',
    cat_subscriptions: 'phone', cat_education: 'book', cat_travel: 'plane', cat_other: 'box',
    cat_salary: 'briefcase', cat_investment: 'chart', cat_other_income: 'wallet', cat_investment_expense: 'chart'
  };
  const EMOJI_TO_ICON = {
    '🛒': 'cart', '🚗': 'car', '🏠': 'home', '💡': 'bolt', '🍽️': 'utensils', '🍽': 'utensils',
    '🛍️': 'bag', '🛍': 'bag', '💊': 'heart', '🎬': 'play', '📱': 'phone', '📚': 'book',
    '✈️': 'plane', '✈': 'plane', '📦': 'box', '💼': 'briefcase', '📈': 'chart', '💰': 'wallet',
    '🎁': 'gift', '🐾': 'paw', '🏋️': 'dumbbell', '🏋': 'dumbbell', '🎮': 'gamepad', '☕': 'coffee',
    '🧾': 'receipt', '🔧': 'wrench'
  };
  function catIconKey(catOrKey) {
    if (typeof catOrKey === 'string' && CAT_ICON_PATHS[catOrKey]) return catOrKey;
    if (!catOrKey) return 'box';
    if (catOrKey.icon && CAT_ICON_PATHS[catOrKey.icon]) return catOrKey.icon;
    if (DEFAULT_CAT_ICONS[catOrKey.id]) return DEFAULT_CAT_ICONS[catOrKey.id];
    if (catOrKey.emoji && EMOJI_TO_ICON[catOrKey.emoji]) return EMOJI_TO_ICON[catOrKey.emoji];
    const name = C.normText(catOrKey.name || '');
    const rules = [
      [/aliment|food|supermerc|grocer/, 'cart'], [/transport|car|vehic/, 'car'], [/viv|hous|rent|alquiler/, 'home'],
      [/suministr|util|light|agua|luz/, 'bolt'], [/restaur|comida|food|bar|cafe|coffee/, 'utensils'],
      [/compra|shop|tienda/, 'bag'], [/salud|health|medic|farmacia/, 'heart'], [/ocio|leisure|entreten|play/, 'play'],
      [/suscrip|subscrip|telef|phone/, 'phone'], [/educ|estudi|book/, 'book'], [/viaj|travel|vuelo/, 'plane'],
      [/nomina|salary|sueldo|ingreso/, 'briefcase'], [/invers|invest|bolsa|fondo/, 'chart'],
      [/ahorro|saving|wallet|efectivo/, 'wallet'], [/regalo|gift/, 'gift'], [/mascota|pet|paw/, 'paw'],
      [/gym|deporte|fit/, 'dumbbell'], [/juego|game/, 'gamepad'], [/caf|coffee/, 'coffee'],
      [/recibo|factura|receipt/, 'receipt'], [/repar|herramient|tool|wrench/, 'wrench']
    ];
    for (const [re, key] of rules) if (re.test(name)) return key;
    return catOrKey.kind === 'income' ? 'wallet' : 'tag';
  }
  function catIcon(catOrKey, size, extra) {
    const key = catIconKey(catOrKey);
    const s = size || 22;
    return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" class="cat-ico" ${extra || ''}>${CAT_ICON_PATHS[key] || CAT_ICON_PATHS.tag}</svg>`;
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
    return catIcon(catOf(tx.categoryId), 22);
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
    if (screen === 'settings' && unlocked) {
      ui.settingsSection = 'log'; ui.settingsEditId = null;
      closeModal(); renderApp(); window.scrollTo(0, 0); return;
    }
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
      let root = document.getElementById('confirm-root');
      if (!root) { root = document.createElement('div'); root.id = 'confirm-root'; document.body.appendChild(root); }
      window.__confirmResolve = (v) => {
        window.__confirmResolve = null;
        root.innerHTML = '';
        syncModalOpenState();
        resolve(v);
      };
      const tTitle = I.tr(title), tText = I.tr(text), tOk = I.tr(okLabel || 'Aceptar');
      root.innerHTML = `<div class="modal-backdrop confirm-backdrop" onclick="if(event.target===this)window.__confirmResolve(false)"><div class="sheet sheet-confirm"><div class="sheet-grip"></div>
        <div class="sheet-head"><h2>${C.esc(tTitle)}</h2></div>
        <div class="card"><p style="font-size:14px;color:var(--muted);line-height:1.5">${C.esc(tText)}</p>
          <div class="form-actions" style="margin-top:16px">
            <button type="button" class="btn" onclick="window.__confirmResolve(false)">Cancelar</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" onclick="window.__confirmResolve(true)">${C.esc(tOk)}</button>
          </div>
        </div></div></div>`;
      const sheetEl = root.querySelector('.sheet');
      const confActions = sheetEl.querySelector('.form-actions');
      if (confActions) convertModalActions(confActions, sheetEl);
      syncModalOpenState();
      I.translateDom(root);
    });
  }

  // ---------- Tema ----------
  const THEME_VALUES = ['auto', 'light', 'dark'];
  function themePref() {
    try {
      if (state && state.settings && THEME_VALUES.includes(state.settings.theme)) return state.settings.theme;
      const saved = localStorage.getItem('securolocal.theme');
      if (THEME_VALUES.includes(saved)) return saved;
    } catch (e) {}
    return 'auto';
  }
  function systemDarkTheme() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
  }
  function applyTheme() {
    const pref = themePref();
    const resolved = pref === 'dark' || (pref === 'auto' && systemDarkTheme()) ? 'dark' : 'light';
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.themePref = pref;
    document.documentElement.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#080808' : '#fbfcfb');
    try {
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.setStatusBarTheme) AndroidBridge.setStatusBarTheme(resolved === 'dark');
    } catch (e) {}
  }
  async function setTheme(pref) {
    if (!THEME_VALUES.includes(pref) || !state) return;
    if (!state.settings) state.settings = {};
    state.settings.theme = pref;
    try { localStorage.setItem('securolocal.theme', pref); } catch (e) {}
    applyTheme();
    await persist();
    renderApp();
  }

  // ---------- PIN / auth ----------
  function renderAuth(message) {
    applyTheme();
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
        <div class="keypad">
          ${[1,2,3,4,5,6,7,8,9].map(n => `<button class="key" tabindex="-1" onclick="App.pinKey('${n}')">${n}</button>`).join('')}
          ${showBio ? `<button type="button" class="biometric-btn" aria-label="${I.tr(auth.bioPrompting ? 'Esperando biometría…' : 'Usar huella o rostro')}" onclick="App.biometricUnlock()" ${auth.busy || auth.bioPrompting ? 'disabled' : ''}>${icon('fingerprint')}</button>` : `<span class="key-spacer" aria-hidden="true"></span>`}
          <button class="key" tabindex="-1" onclick="App.pinKey('0')">0</button>
          <button class="key ghost" tabindex="-1" aria-label="${I.tr('Borrar')}" onclick="App.pinBack()">${backspaceIcon}</button>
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
    if (state.settings) {
      state.settings.language = uiLang;
      state.settings.locale = I.locale();
      if (!THEME_VALUES.includes(state.settings.theme)) state.settings.theme = themePref();
      try { localStorage.setItem('securolocal.theme', state.settings.theme); } catch (e) {}
      applyTheme();
    }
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
    auth.bioPrompting = false; auth.bioAutoTried = false; // siempre intentar biometría al bloquear si está activada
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
    const croot = document.getElementById('confirm-root');
    if (croot && croot.innerHTML.trim() && window.__confirmResolve) { window.__confirmResolve(false); return true; }
    if ($('#modal-root').innerHTML.trim()) {
      if (modalType === 'bankWait') cancelBankFlow();
      else closeModal();
      return true;
    }
    if (ui.expandedGoalId) { collapseGoal(); return true; }
    if (ui.expandedPositionId) { collapsePosition(); return true; }
    if (ui.expandedGroups.size) { collapseGroups(); return true; }
    if (unlocked && screen === 'settings' && ui.bankFocus) { collapseBankFocus(); return true; }
    if (unlocked && screen === 'settings' && ui.settingsSection) { closeSettingsSection(); return true; }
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
    if (id !== 'investments') { ui.expandedPositionId = null; ui.invTab = 'positions'; }
    if (id !== 'goals') ui.expandedGoalId = null;
    if (id !== 'settings') { ui.settingsSection = null; ui.settingsEditId = null; ui.bankFocus = null; }
    if (screen === id) {
      if (id === 'settings') { ui.settingsSection = null; ui.settingsEditId = null; ui.bankFocus = null; }
      if (id === 'investments') { ui.invTab = 'positions'; ui.expandedPositionId = null; }
      renderApp(); return;
    }
    if (id === 'settings') { ui.settingsSection = null; ui.settingsEditId = null; ui.bankFocus = null; }
    screen = id;
    renderApp();
    window.scrollTo(0, 0);
  }
  function renderApp() {
    if (!unlocked) return;
    try { if (C.syncDailyBudget(state, C.todayISO())) persist(); } catch (e) { /* no bloquear la UI */ }
    const minimalScreen = screen === 'home' || screen === 'movements' || screen === 'budgets' || screen === 'investments' || screen === 'goals' || screen === 'settings';
    document.body.classList.toggle('home-v6-body', minimalScreen);
    const titles = { home: 'Inicio', movements: 'Movimientos', budgets: 'Presupuestos', investments: 'Inversiones', goals: 'Metas', settings: 'Ajustes' };
    const inSettingsSection = screen === 'settings' && !!ui.settingsSection;
    const topTitle = inSettingsSection ? settingsSectionTitle(ui.settingsSection) : (titles[screen] || 'Securo Local');
    const titleEl = $('#topbar-title');
    titleEl.textContent = topTitle;
    titleEl.style.fontSize = (inSettingsSection && topTitle.length > 17) ? '20px' : '';
    let subtitle = 'Datos cifrados en este dispositivo';
    if (minimalScreen) subtitle = '';
    $('#topbar-sub').textContent = subtitle;
    const backBtn = $('#topbar-back');
    if (backBtn) {
      backBtn.classList.toggle('hidden', !inSettingsSection);
      backBtn.innerHTML = inSettingsSection ? icon('back') : '';
      backBtn.setAttribute('aria-label', I.tr('Volver'));
    }
    const topActions = $('#topbar-actions');
    if (minimalScreen) {
      topActions.classList.add('home-actions');
      topActions.innerHTML = `<button type="button" class="home-icon-btn" aria-label="${I.tr('Bloquear')}" onclick="App.lock()">${icon('lock')}</button>`;
    } else {
      topActions.classList.remove('home-actions');
      topActions.innerHTML = `<button class="icon-btn" aria-label="Bloquear" onclick="App.lock()">${icon('lock')}</button>`;
    }
    $('#nav-inner').innerHTML = NAV.map(n => {
      const active = screen === n.id;
      return `<button class="nav-item ${active ? 'active' : ''}" onclick="App.go('${n.id}')">
        ${icon(n.icon)}<span>${n.label}</span>
      </button>`;
    }).join('');
    const fab = $('#fab');
    const showFab = screen === 'movements' || screen === 'home';
    fab.classList.toggle('hidden', !showFab);
    fab.innerHTML = icon('plus');
    fab.onclick = function () { openTxModal(); };
    $('#screen').innerHTML = screen === 'home' ? renderHome()
      : screen === 'movements' ? renderMovements()
      : screen === 'budgets' ? renderBudgets()
      : screen === 'investments' ? renderInvestments()
      : screen === 'goals' ? renderGoals()
      : (inSettingsSection ? renderSettingsSection(ui.settingsSection) : renderSettings());
    I.translateDom(document.body);
    if (screen === 'settings' && ui.settingsSection === 'mortgage') calcMortgage();
    else if (screen === 'settings' && ui.settingsSection === 'savings') calcSavings();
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
    const recent = state.transactions.filter(t => !t.groupId && !C.isInvestmentTx(state, t)).slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 5);
    const connections = (state.bank && state.bank.connections) || [];
    const trCfg = state.tradeRepublic || {};
    const trOn = !!(trCfg.phone && trCfg.pin);
    const connectionCount = connections.length + (trOn ? 1 : 0);
    const expired = connections.some(c => c.status === 'expired');
    const dinfo = C.dailyBudgetInfo(state);

    let html = '';
    if (expired) html += `<button type="button" class="home-alert" onclick="App.go('settings')">${I.tr('Alguna conexión bancaria ha caducado. Entra en Ajustes → Banco para reconectarla.')}</button>`;

    if (!accounts.length) {
      html += `<div class="home-empty" style="margin-bottom:8px">
        <div style="font-size:28px;margin-bottom:6px">👋</div>
        <b style="color:var(--text);font-size:15px">${I.tr('Empieza con tu primera cuenta')}</b>
        <p style="margin-top:6px">${I.tr('Añádela a mano o conecta tu banco europeo con Enable Banking. Todo se guarda cifrado en este móvil.')}</p>
        <div class="form-actions" style="margin-top:12px">
          <button class="btn btn-sm btn-primary" onclick="App.openAccountModal()">${I.tr('Añadir cuenta')}</button>
          <button class="btn btn-sm" onclick="App.openConnectBank()">${I.tr('Conectar banco')}</button>
        </div>
      </div>`;
    }

    // Bloque de saldo + conexiones + resumen de 3 columnas
    let connHtml = '';
    if (connectionCount > 0) {
      const avatars = [];
      if (connections.length) avatars.push(`<span class="home-avatar home-avatar-bank">${icon('bank')}</span>`);
      if (trOn) avatars.push(`<span class="home-avatar home-avatar-tr">TR</span>`);
      connHtml = `<div class="home-connections-row">
        <button type="button" class="home-connections-info" onclick="App.go('settings')">
          <span class="home-avatars">${avatars.join('')}</span>
          <span>${connectionCount} ${I.tr(connectionCount === 1 ? 'conexión' : 'conexiones')}</span>
        </button>
        <button type="button" class="home-sync-btn" onclick="App.syncAllBanks()">${icon('refresh')}<span>${I.tr('Sincronizar')}</span></button>
      </div>`;
    }
    html += `<section class="home-balance">
      <div class="home-balance-label">${I.tr('Saldo total')}</div>
      <div class="home-balance-amount">${fmtMoney(totalBalanceDisplay())}</div>
      ${connHtml}
      <div class="home-summary${dinfo ? ' before-band' : ''}">
        <div class="home-summary-item"><span>${I.tr('Ingresos')}</span><b class="income-text">+${fmtMoney(sum.income)}</b></div>
        <div class="home-summary-item"><span>${I.tr('Gastos')}</span><b class="${sum.expense < 0 ? 'income-text' : 'expense-text'}">${sum.expense >= 0 ? '−' : '+'}${fmtMoney(Math.abs(sum.expense))}</b></div>
        <div class="home-summary-item"><span>${I.tr('Ahorro')}</span><b class="${sum.net >= 0 ? 'income-text' : 'expense-text'}">${sum.net >= 0 ? '+' : '−'}${fmtMoney(Math.abs(sum.net))}</b></div>
      </div>
    </section>`;

    // Banda de presupuesto diario a sangre
    if (dinfo) {
      const pctRemaining = dinfo.amount > 0 ? Math.max(0, Math.min(100, (dinfo.remaining / dinfo.amount) * 100)) : 0;
      const sub = dinfo.beforeStart
        ? `${I.tr('Empieza el')} ${fmtDate(dinfo.startDate)}`
        : dinfo.ended ? I.tr('Periodo terminado')
        : `Mañana: ${fmtMoney(dinfo.nextDaily)}/día`;
      const rightLabel = dinfo.ended ? I.tr('Gastado') : I.tr('Hoy');
      const rightValue = dinfo.ended ? fmtMoney(dinfo.totalSpent) : `${fmtMoney(dinfo.availableToday)}/día`;
      html += `<button type="button" class="home-daily-band" onclick="App.openDailyBudgetModal()">
        <div class="home-daily-row">
          <div class="home-daily-left">
            <div class="home-daily-title">${I.tr('Presupuesto diario')}</div>
            <div class="home-daily-sub">${sub}</div>
          </div>
          <div class="home-daily-right">
            <div class="home-daily-label">${rightLabel}</div>
            <div class="home-daily-value">${rightValue}</div>
          </div>
        </div>
        <div class="home-daily-track"><span style="width:${pctRemaining}%"></span></div>
      </button>`;
    }

    // Gastos por categoría: con presupuesto muestra gasto/límite y %; sin presupuesto solo el gasto
    const budgetByCat = {};
    budgets.forEach(b => { budgetByCat[b.categoryId] = b; });
    const budgetRows = budgets.map(b => ({ cat: catOf(b.categoryId), spent: b.spent, budget: b }));
    const extraRows = [];
    Object.keys(sum.byCategory || {}).forEach(cid => {
      if (budgetByCat[cid]) return;
      const spent = Number(sum.byCategory[cid]) || 0;
      if (!spent) return;
      extraRows.push({ cat: catOf(cid), spent, budget: null });
    });
    extraRows.sort((a, b) => Number(b.spent || 0) - Number(a.spent || 0));
    const catRows = budgetRows.concat(extraRows);
    if (catRows.length) {
      html += `<div class="home-section-head"><h2>${I.tr('Gastos por categoría')}</h2></div>
      <div class="home-ledger">`;
      catRows.slice(0, 4).forEach(item => {
        const cat = item.cat;
        const b = item.budget;
        if (b) {
          const over = b.pct >= 100;
          const warn = !over && b.pct >= 80;
          const barColor = over ? 'var(--danger)' : warn ? 'var(--warn)' : 'var(--primary)';
          html += `<button type="button" class="home-ledger-row" onclick="App.openBudgetModal('${b.id}')">
            <div class="home-ledger-top">
              <div class="home-ledger-name-wrap">
                <span class="home-cat-ico">${catIcon(cat, 18)}</span>
                <div><div class="home-ledger-name">${C.esc(I.catName(cat))}</div></div>
              </div>
              <span class="home-ledger-amount">${fmtMoney(b.spent)} / ${fmtMoney(b.limit)}</span>
            </div>
            <div class="home-ledger-bar"><span style="width:${Math.min(100, b.pct)}%;background:${barColor}"></span></div>
          </button>`;
        } else {
          html += `<div class="home-ledger-row home-ledger-row-plain">
            <div class="home-ledger-top">
              <div class="home-ledger-name-wrap">
                <span class="home-cat-ico">${catIcon(cat, 18)}</span>
                <div><div class="home-ledger-name">${C.esc(I.catName(cat))}</div></div>
              </div>
              <span class="home-ledger-amount">${fmtMoney(item.spent)}</span>
            </div>
          </div>`;
        }
      });
      html += `</div>`;
    }

    // Movimientos como extracto, sin iconos
    html += `<div class="home-section-head"><h2>${I.tr('Movimientos')}</h2><button type="button" class="home-link-btn" onclick="App.go('movements')">${I.tr('Ver todos')}</button></div>`;
    if (!recent.length) {
      html += `<div class="home-empty">${I.tr('Sin movimientos todavía.')}<br>${I.tr('Añade uno con el botón + o importa un extracto.')}</div>`;
    } else {
      html += `<div class="home-moves">${recent.map(homeMovementRow).join('')}</div>`;
    }
    return html;
  }
  function homeMovementRow(tx) {
    let title, sub, amount, amountClass, onclick, ico;
    if (tx.isGroup) {
      title = tx.groupName || I.tr('Traspaso');
      sub = `${I.tr('Traspaso')} · ${I.tr(fmtDateLong(tx.date))}`;
      amount = fmtMoney(tx.amount, tx.currency);
      amountClass = '';
      onclick = `App.openGroupModal('${tx.id}')`;
      ico = icon('swap');
    } else {
      title = txTitle(tx);
      const cat = catOf(tx.categoryId);
      const kind = tx.type === 'transfer' ? I.tr('Traspaso') : I.catName(cat);
      sub = `${kind} · ${I.tr(fmtDateLong(tx.date))}`;
      const sign = tx.type === 'expense' ? '−' : tx.type === 'income' ? '+' : '';
      amount = `${sign}${fmtMoney(tx.amount, tx.currency)}`;
      amountClass = tx.type === 'income' ? ' income' : tx.type === 'expense' ? ' expense' : '';
      onclick = `App.openTxModal('${tx.id}')`;
      ico = tx.type === 'transfer' ? icon('swap') : catIcon(cat, 19);
    }
    return `<button type="button" class="home-move-row" onclick="${onclick}">
      <span class="home-move-ico">${ico}</span>
      <div class="home-move-main">
        <div class="home-move-title">${C.esc(title)}</div>
        <div class="home-move-sub">${C.esc(sub)}</div>
      </div>
      <div class="home-move-amount${amountClass}">${amount}</div>
    </button>`;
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
    else { ui.expandedGroups.clear(); ui.expandedGroups.add(gid); }
    renderApp();
  }
  function collapseGroups() {
    if (!ui.expandedGroups.size) return;
    ui.expandedGroups.clear();
    renderApp();
  }

  // ---------- Movimientos ----------
  function renderMovements() {
    const accs = C.activeAccounts(state);
    const sum = C.monthSummary(state, ui.month);
    const currentAcc = ui.accountFilter ? accs.find(a => a.id === ui.accountFilter) : null;
    const tabs = [['all', 'Todos'], ['expense', 'Gastos'], ['income', 'Ingresos'], ['transfer', 'Traspasos']];
    let html = `<div class="move-month-nav">
      <button type="button" class="move-month-btn" aria-label="${I.tr('Anterior')}" onclick="App.shiftMonth(-1)">${icon('back')}</button>
      <b>${monthLabel(ui.month)}</b>
      <button type="button" class="move-month-btn" aria-label="${I.tr('Siguiente')}" onclick="App.shiftMonth(1)">${icon('chevron')}</button>
    </div>
    <div class="home-summary move-summary move-summary-search">
      <div class="home-summary-item"><span>${I.tr('Ingresos')}</span><b class="income-text">+${fmtMoney(sum.income)}</b></div>
      <div class="home-summary-item"><span>${I.tr('Gastos')}</span><b class="${sum.expense < 0 ? 'income-text' : 'expense-text'}">${sum.expense >= 0 ? '−' : '+'}${fmtMoney(Math.abs(sum.expense))}</b></div>
      <div class="home-summary-item"><span>${I.tr('Ahorro')}</span><b class="${sum.net >= 0 ? 'income-text' : 'expense-text'}">${sum.net >= 0 ? '+' : '−'}${fmtMoney(Math.abs(sum.net))}</b></div>
    </div>
    <div class="move-search-row">
      ${icon('search')}
      <input id="move-search" type="search" placeholder="${I.tr('Buscar comercio, nota…')}" value="${C.esc(ui.search)}" oninput="App.onSearch(this.value)" autocomplete="off">
      <button type="button" id="move-search-clear" class="move-search-clear ${ui.search ? '' : 'hidden'}" aria-label="${I.tr('Limpiar búsqueda')}" onclick="App.clearSearch()">${icon('x')}</button>
    </div>
    <div class="move-filter-row">
      <div class="move-tabs">
        ${tabs.map(([k, l]) => `<button type="button" class="move-tab ${ui.filter === k ? 'active' : ''}" onclick="App.setFilter('${k}')">${I.tr(l)}</button>`).join('')}
      </div>
      ${accs.length > 1 ? `<button type="button" class="move-account-btn" onclick="App.openAccountFilterModal()"><span>${C.esc(currentAcc ? currentAcc.name : I.tr('Todas'))}</span>${icon('chevronDown')}</button>` : ''}
    </div>
    <div id="tx-list">${renderTxListHtml()}</div>`;
    return html;
  }
  function openAccountFilterModal() {
    const accs = C.activeAccounts(state);
    openModal('accountFilter', `
      <div class="sheet-head"><h2>${I.tr('Filtrar por cuenta')}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <div class="account-filter-list">
        <button type="button" class="account-filter-row ${!ui.accountFilter ? 'active' : ''}" onclick="App.pickAccountFilter('')">
          <span>${I.tr('Todas las cuentas')}</span>${!ui.accountFilter ? icon('check') : ''}
        </button>
        ${accs.map(a => `<button type="button" class="account-filter-row ${ui.accountFilter === a.id ? 'active' : ''}" onclick="App.pickAccountFilter('${a.id}')">
          <span>${C.esc(a.name)}</span>${ui.accountFilter === a.id ? icon('check') : ''}
        </button>`).join('')}
      </div>`);
  }
  function pickAccountFilter(id) {
    ui.accountFilter = id || '';
    closeModal();
    renderApp();
  }
  function clearSearch() {
    ui.search = '';
    const inp = $('#move-search');
    if (inp) inp.value = '';
    const clear = $('#move-search-clear');
    if (clear) clear.classList.add('hidden');
    updateTxList();
  }
  function filteredTx() {
    const q = C.normText(ui.search);
    return state.transactions.filter(tx => {
      if (tx.groupId) return false; // los miembros se ven dentro de su grupo
      if (C.isInvestmentTx(state, tx)) return false; // inversiones: solo en Inversiones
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
  function investmentRowTitle(tx) {
    const title = txTitle(tx);
    const cat = catOf(tx.categoryId);
    const names = [I.catName(cat), 'Inversiones', 'Investments', 'Inversiones (compras)', 'Investment purchases'];
    if (names.includes(title)) {
      const alt = (tx.note && tx.note !== title ? tx.note : '') || (tx.tr && tx.tr.subtitle) || '';
      if (alt && !names.includes(alt)) return alt;
    }
    return title;
  }
  function movementRowHtml(tx, openId, investmentMode) {
    if (tx.isGroup) return movementGroupRowHtml(tx, openId === tx.id);
    const sign = tx.type === 'expense' ? '−' : tx.type === 'income' ? '+' : '';
    if (investmentMode) {
      return `<button type="button" class="tx-row move-row inv-move-row" onclick="App.openTxModal('${tx.id}')">
        <div class="tx-main">
          <div class="tx-title">${C.esc(investmentRowTitle(tx))}</div>
          <div class="tx-sub">${C.esc(accName(tx.accountId))}</div>
        </div>
        <div class="tx-amount ${tx.type}">${sign}${fmtMoney(tx.amount, tx.currency)}</div>
      </button>`;
    }
    const cat = catOf(tx.categoryId);
    const kind = tx.type === 'transfer' ? I.tr('Traspaso') : `${tx.type === 'income' && cat.kind === 'expense' ? I.tr('Reembolso') + ' · ' : ''}${I.catName(cat)}`;
    const sub = tx.type === 'transfer'
      ? `${I.tr('Traspaso')} · ${accName(tx.accountId)} → ${accName(tx.toAccountId)}`
      : `${kind} · ${accName(tx.accountId)}`;
    return `<button type="button" class="tx-row move-row" onclick="App.openTxModal('${tx.id}')">
      <span class="move-row-ico">${txIcon(tx)}</span>
      <div class="tx-main">
        <div class="tx-title">${C.esc(txTitle(tx))}</div>
        <div class="tx-sub">${C.esc(sub)}</div>
      </div>
      ${tx.type === 'transfer'
        ? `<div class="tx-amount transfer"><span class="transfer-tag" hidden>${I.tr('Traspaso')}</span><span>${fmtMoney(tx.amount, tx.currency)}</span></div>`
        : `<div class="tx-amount ${tx.type}">${sign}${fmtMoney(tx.amount, tx.currency)}</div>`}
    </button>`;
  }
  function movementGroupRowHtml(g, focused) {
    const members = C.groupMembers(state, g.id);
    const expanded = ui.expandedGroups.has(g.id);
    const title = g.groupName || (members[0] ? txTitle(members[0]) : I.tr('Traspaso asociado'));
    const accNames = [];
    for (const m of members) {
      const from = accName(m.accountId), to = m.toAccountId ? accName(m.toAccountId) : '';
      if (from && from !== '—' && !accNames.includes(from)) accNames.push(from);
      if (to && to !== '—' && !accNames.includes(to)) accNames.push(to);
    }
    const sub = `${I.tr('Traspaso')}${accNames.length ? ' · ' + accNames.join(' ↔ ') : ''}`;
    return `<div class="move-group-block ${focused ? 'focus-group' : ''}">
      <div class="tx-row group-row move-row move-group-row">
        <button type="button" class="move-group-toggle" onclick="App.toggleGroup('${g.id}')">
          <span class="move-row-ico">${icon('swap')}</span>
          <div class="tx-main">
            <div class="tx-title">${C.esc(title)}</div>
            <div class="tx-sub">${C.esc(sub)}</div>
          </div>
          <div class="tx-amount transfer"><span>${fmtMoney(g.amount, g.currency)}</span></div>
          <span class="group-chevron ${expanded ? 'open' : ''}">${icon('chevron')}</span>
        </button>
      </div>
      ${expanded ? `<div class="group-detail move-group-detail">
        <div class="move-group-members">${members.map(m => movementRowHtml(m)).join('')}</div>
      </div>` : ''}
    </div>`;
  }
  function renderMovementsListHtml(list, openId, investmentMode) {
    if (!list.length) return `<div class="move-empty">${I.tr('No hay movimientos con estos filtros.')}</div>`;
    let html = '';
    let currentDate = null, dayItems = [];
    const flushDay = () => {
      if (!currentDate) return;
      html += `<div class="move-day-head"><span>${C.esc(I.tr(fmtDateLong(currentDate)))}</span></div>`;
      html += `<div class="move-day-rows">${dayItems.map(tx => movementRowHtml(tx, openId, investmentMode)).join('')}</div>`;
    };
    list.forEach(tx => {
      if (tx.date !== currentDate) {
        flushDay();
        currentDate = tx.date;
        dayItems = [];
      }
      dayItems.push(tx);
    });
    flushDay();
    return html;
  }
  function renderTxListHtml() {
    const list = filteredTx();
    const openId = (list.find(t => t.isGroup && ui.expandedGroups.has(t.id)) || {}).id || null;
    if (!openId) return renderMovementsListHtml(list, null);
    const actionBar = `<div class="group-action-bar">
      <div class="group-action-inner">
        <button type="button" class="group-action-btn" onclick="App.openGroupModal('${openId}')">${icon('edit')}<span>${I.tr('Editar grupo')}</span></button>
        <button type="button" class="group-action-btn danger" onclick="App.dissolveGroup('${openId}')">${icon('trash')}<span>${I.tr('Deshacer grupo')}</span></button>
      </div>
    </div>`;
    return renderMovementsListHtml(list, openId) + `<div class="group-focus-backdrop" onclick="App.collapseGroups()"></div>` + actionBar;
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
          <div class="row-icon" style="background:var(--warn-soft)">🌾</div>
          <div class="row-main"><div class="row-title">Presupuesto diario</div><div class="row-sub">Estilo Buckwheat: cuánto puedes gastar hoy</div></div>
          <span class="row-chevron">${icon('chevron')}</span>
        </div>
        <div class="btn btn-primary btn-block" style="margin-top:12px;pointer-events:none">Crear presupuesto diario</div>
      </button>`;
    }
    const avail = info.availableToday;
    return `<button class="card" style="display:block;width:100%;text-align:left;margin-bottom:14px;font:inherit;color:inherit;cursor:pointer" onclick="App.openDailyBudgetModal()">
      <div style="display:flex;align-items:center;gap:12px">
        <div class="row-icon" style="background:var(--warn-soft)">🌾</div>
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
    const available = C.round2(totalLimit - totalSpent);
    const dinfo = C.dailyBudgetInfo(state);

    let html = '';
    if (dinfo) {
      const pctRemaining = dinfo.amount > 0 ? Math.max(0, Math.min(100, (dinfo.remaining / dinfo.amount) * 100)) : 0;
      const sub = dinfo.beforeStart
        ? `${I.tr('Empieza el')} ${fmtDate(dinfo.startDate)}`
        : dinfo.ended ? I.tr('Periodo terminado')
        : `${I.tr('Mañana:')} ${fmtMoney(dinfo.nextDaily)}/${I.tr('día')} · ${dinfo.restDays} ${I.tr(dinfo.restDays === 1 ? 'día restante' : 'días restantes')}`;
      const rightLabel = dinfo.ended ? I.tr('Gastado') : I.tr('Hoy');
      const rightValue = dinfo.ended ? fmtMoney(dinfo.totalSpent) : `${fmtMoney(dinfo.availableToday)}/${I.tr('día')}`;
      html += `<button type="button" class="home-daily-band" onclick="App.openDailyBudgetModal()">
        <div class="home-daily-row">
          <div class="home-daily-left">
            <div class="home-daily-title">${I.tr('Presupuesto diario')}</div>
            <div class="home-daily-sub">${sub}</div>
          </div>
          <div class="home-daily-right">
            <div class="home-daily-label">${rightLabel}</div>
            <div class="home-daily-value">${rightValue}</div>
          </div>
        </div>
        <div class="home-daily-track"><span style="width:${pctRemaining}%"></span></div>
      </button>`;
    } else {
      html += `<button type="button" class="home-daily-band" onclick="App.openDailyBudgetModal()">
        <div class="home-daily-row">
          <div class="home-daily-left">
            <div class="home-daily-title">${I.tr('Presupuesto diario')}</div>
            <div class="home-daily-sub">${I.tr('Sin definir')}</div>
          </div>
          <div class="home-daily-right">
            <div class="home-daily-action">${I.tr('Crear')}</div>
          </div>
        </div>
      </button>`;
    }

    html += `<div class="move-month-nav">
      <button type="button" class="move-month-btn" aria-label="${I.tr('Anterior')}" onclick="App.shiftBudgetMonth(-1)">${icon('back')}</button>
      <b>${monthLabel(ym)}</b>
      <button type="button" class="move-month-btn" aria-label="${I.tr('Siguiente')}" onclick="App.shiftBudgetMonth(1)">${icon('chevron')}</button>
    </div>`;

    if (list.length) {
      html += `<div class="home-summary move-summary">
        <div class="home-summary-item"><span>${I.tr('Presupuestado')}</span><b>${fmtMoney(totalLimit)}</b></div>
        <div class="home-summary-item"><span>${I.tr('Gastado')}</span><b class="${totalSpent < 0 ? 'income-text' : 'expense-text'}">${totalSpent < 0 ? '+' : '−'}${fmtMoney(Math.abs(totalSpent))}</b></div>
        <div class="home-summary-item"><span>${I.tr('Disponible')}</span><b class="${available >= 0 ? 'income-text' : 'expense-text'}">${available >= 0 ? '' : '−'}${fmtMoney(Math.abs(available))}</b></div>
      </div>`;
    }

    html += `<div class="home-section-head"><h2>${I.tr('Por categoría')}</h2><button type="button" class="home-link-btn" onclick="App.openBudgetModal()">${I.tr('Añadir')}</button></div>`;
    if (!list.length) {
      html += `<div class="home-empty" style="text-align:left">${I.tr('Aún no tienes presupuestos.')}<br>${I.tr('Crea un límite mensual por categoría para controlar tus gastos.')}</div>`;
    } else {
      html += `<div class="home-ledger">`;
      list.forEach(b => {
        const cat = catOf(b.categoryId);
        const over = b.pct >= 100;
        const warn = !over && b.pct >= 80;
        const pctColor = over ? 'var(--danger)' : warn ? 'var(--warn)' : 'var(--muted)';
        const barColor = over ? 'var(--danger)' : warn ? 'var(--warn)' : 'var(--primary)';
        html += `<button type="button" class="home-ledger-row" onclick="App.openBudgetModal('${b.id}')">
          <div class="home-ledger-top">
            <div class="home-ledger-name-wrap">
              <span class="home-cat-ico">${catIcon(cat, 18)}</span>
              <div><div class="home-ledger-name">${C.esc(I.catName(cat))}</div><div class="home-ledger-sub">${fmtMoney(b.spent)} / ${fmtMoney(b.limit)}</div></div>
            </div>
            <span class="home-ledger-pct" style="color:${pctColor}">${Math.round(b.pct)}%</span>
          </div>
          <div class="home-ledger-bar"><span style="width:${Math.min(100, b.pct)}%;background:${barColor}"></span></div>
        </button>`;
      });
      html += `</div>`;
    }
    return html;
  }

  // ---------- Metas ----------
  function renderGoals() {
    const goals = state.goals.map(C.goalInfo);
    let html = `<div class="home-section-head" style="margin-top:12px"><h2>${I.tr('Tus metas')}</h2><button type="button" class="home-link-btn" onclick="App.openGoalModal()">${I.tr('Añadir')}</button></div>`;
    if (!goals.length) {
      html += `<div class="home-empty" style="text-align:left">${I.tr('Aún no tienes metas de ahorro.')}<br>${I.tr('Crea un objetivo (viaje, fondo de emergencia…) y la app calcula cuánto guardar al mes.')}</div>`;
      return html;
    }
    const expandedGoal = goals.find(g => g.id === ui.expandedGoalId) || null;
    html += `<div class="goals-list">`;
    goals.forEach(g => {
      const pct = Math.max(0, Math.min(100, Math.round(g.pct)));
      const expanded = expandedGoal && expandedGoal.id === g.id;
      const meta = g.deadline ? `${fmtDate(g.deadline)}${g.monthlyNeeded != null ? ` · ${fmtMoney(g.monthlyNeeded)}/${I.tr('mes')}` : ''}` : '';
      html += `<div class="goal-block ${expanded ? 'focus-goal' : ''}">
        <button type="button" class="goal-row" onclick="App.toggleGoal('${g.id}')">
          <span class="goal-ico">${icon('target')}</span>
          <span class="goal-name">${C.esc(g.name)}</span>
          <span class="goal-pct" style="color:${pct > 0 ? 'var(--primary)' : 'var(--muted)'}">${pct}%</span>
        </button>
        <div class="goal-bar"><span style="width:${pct}%"></span></div>
        <div class="goal-meta">
          <span>${fmtMoney(g.current)} ${I.tr('de')} ${fmtMoney(g.target)}</span>
          <span class="${g.remaining <= 0 ? 'goal-done' : ''}">${g.remaining > 0 ? `${I.tr('Faltan')} ${fmtMoney(g.remaining)}` : I.tr('Meta conseguida')}</span>
        </div>
        ${meta ? `<div class="goal-deadline">${C.esc(meta)}</div>` : ''}
        ${expanded ? (() => {
          const contribs = (Array.isArray(g.contributions) ? g.contributions : []).slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
          return `<div class="goal-history">
            <div class="goal-history-head">${I.tr('Aportaciones')} <span>· ${contribs.length}</span></div>
            ${contribs.length ? contribs.map(c => {
              const amt = Number(c.amount) || 0;
              const note = c.note ? ` · ${I.tr(c.note)}` : '';
              return `<div class="goal-contrib-row"><span>${C.esc(fmtDate(c.date))}${C.esc(note)}</span><b style="color:${amt >= 0 ? 'var(--income)' : 'var(--expense)'}">${amt > 0 ? '+' : ''}${fmtMoney(amt)}</b></div>`;
            }).join('') : `<div class="goal-history-empty">${I.tr('Sin aportaciones todavía.')}</div>`}
          </div>`;
        })() : ''}
      </div>`;
    });
    html += `</div>`;
    if (expandedGoal) {
      html += `<div class="group-focus-backdrop" onclick="App.collapseGoal()"></div>
      <div class="group-action-bar">
        <div class="group-action-inner">
          <button type="button" class="group-action-btn goal-primary" onclick="App.openGoalContribution('${expandedGoal.id}')">${icon('plus')}<span>${I.tr('Aportar')}</span></button>
          <button type="button" class="group-action-btn" onclick="App.openGoalModal('${expandedGoal.id}')">${icon('edit')}<span>${I.tr('Editar')}</span></button>
        </div>
      </div>`;
    }
    return html;
  }
  function toggleGoal(id) {
    if (!id) return;
    ui.expandedGoalId = ui.expandedGoalId === id ? null : id;
    renderApp();
  }
  function collapseGoal() {
    if (!ui.expandedGoalId) return;
    ui.expandedGoalId = null;
    renderApp();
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
        <div class="tx-icon" style="background:var(--warn-soft)">🌾</div>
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
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px"><span style="display:inline-flex;align-items:center;gap:6px;color:var(--ink)">${catIcon(cat, 16)} ${C.esc(I.catName(cat))}</span><b>${fmtMoney(amount)}</b></div>
          <div class="bar"><span style="width:${Math.max(4, (amount / maxCat) * 100)}%;background:${C.esc(cat.color || 'var(--primary)')}"></span></div>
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
    if (!ok) return;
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
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'mortgage'; closeModal(); renderApp(); window.scrollTo(0, 0); return; }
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
      <div class="settings-section-title">${I.tr('Resultado')}</div>
      <div class="settings-hero">
        <span class="settings-hero-label">${I.tr('Cuota mensual estimada')}</span>
        <b class="settings-hero-value" style="color:var(--primary)">${fmtMoney(r.monthlyPayment)}</b>
        ${r.months ? `<span class="settings-hero-sub">${r.months} mensualidades · interés ${String(r.annualRate).replace('.', ',')} %</span>` : ''}
      </div>
      <div class="settings-section-title">${I.tr('Préstamo')}</div>
      <div class="settings-list">
        <div class="settings-kv-row"><span>${I.tr('Importe financiado')}</span><b>${fmtMoney(r.loanAmount)}</b></div>
        <div class="settings-kv-row"><span>${I.tr('Intereses totales')}</span><b style="color:var(--expense)">${fmtMoney(r.totalInterest)}</b></div>
        <div class="settings-kv-row"><span>${I.tr('Total pagado al banco')}</span><b>${fmtMoney(r.totalPaid)}</b></div>
      </div>
      <div class="settings-section-title">${I.tr('Compra')}</div>
      <div class="settings-list">
        <div class="settings-kv-row"><span>${I.tr('Entrada')}</span><b>${fmtMoney(r.downPayment)}</b></div>
        <div class="settings-kv-row"><span>${I.tr('Gastos de compra')}</span><b>${fmtMoney(r.costs)}</b></div>
        <div class="settings-kv-row"><span>${I.tr('Coste total de la compra')}</span><b>${fmtMoney(r.totalPurchaseCost)}</b></div>
        <div class="settings-kv-row"><span>${I.tr('Dinero inicial necesario')}</span><b>${fmtMoney(r.initialCash)}</b></div>
      </div>
      <p class="hint" style="margin-top:10px">${I.tr('Los intereses son el')} ${interestPct.toFixed(1).replace('.', ',')} % ${I.tr('de lo que pagarás al banco.')}</p>`;
    I.translateDom(box);
  }
  function openSavingsCalc() {
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'savings'; closeModal(); renderApp(); window.scrollTo(0, 0); return; }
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
    const goalRows = [];
    if (r.monthsToGoal != null && r.goal > 0) {
      goalRows.push(`<div class="settings-kv-row"><span>${I.tr('Total aportado hasta la meta')}</span><b>${fmtMoney(r.totalContributedToGoal)}</b></div>`);
      goalRows.push(`<div class="settings-kv-row"><span>${I.tr('Intereses estimados')}</span><b style="color:var(--income)">${fmtMoney(r.interestAtGoal)}</b></div>`);
    }
    const planRows = [];
    if (r.planMonths > 0) {
      planRows.push(`<div class="settings-kv-row"><span>En ${C.esc(String(r.years).replace('.', ','))} año${r.years === 1 ? '' : 's'} tendrías</span><b>${fmtMoney(r.futureAtYears)}</b></div>`);
      planRows.push(`<div class="settings-kv-row"><span>${I.tr('De tu bolsillo')}</span><b>${fmtMoney(r.contributionsAtYears)}</b></div>`);
      planRows.push(`<div class="settings-kv-row"><span>${I.tr('Intereses generados')}</span><b style="color:var(--income)">${fmtMoney(r.interestAtYears)}</b></div>`);
      if (r.goal > 0 && r.requiredMonthly != null) planRows.push(`<div class="settings-kv-row"><span>Para llegar a ${fmtMoney(r.goal)} en ese plazo</span><b>${fmtMoney(r.requiredMonthly)}/mes</b></div>`);
    }
    let html = `<div class="settings-section-title">${I.tr('Resultado')}</div>
      <div class="settings-hero">
        <span class="settings-hero-label">${C.esc(mainLabel)}</span>
        <b class="settings-hero-value" style="color:var(--primary)">${C.esc(mainValue)}</b>
        ${sub ? `<span class="settings-hero-sub">${C.esc(sub)}</span>` : ''}
      </div>`;
    if (goalRows.length) html += `<div class="settings-section-title">${I.tr('Hasta la meta')}</div><div class="settings-list">${goalRows.join('')}</div>`;
    if (planRows.length) html += `<div class="settings-section-title">${I.tr('Simulación')}</div><div class="settings-list">${planRows.join('')}</div>`;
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
    const signMoney = (v) => `${v > 0 ? '+' : ''}${fmtMoney(v)}`;
    const colorVar = (v) => v >= 0 ? 'var(--income)' : 'var(--expense)';

    if (!inv.positions.length && !allInvTxs.length) {
      return `<div class="home-empty" style="text-align:left;padding:18px 0">
        <p>${I.tr('Conecta tu cuenta de Trade Republic para ver tus posiciones, su valor actual, lo invertido y la ganancia. También descargará tus movimientos con sus descripciones reales.')}</p>
        <div style="margin-top:14px"><button type="button" class="home-link-btn" style="padding:0" onclick="${configured ? 'App.syncTradeRepublic()' : 'App.openTrConfigModal()'}">${configured ? I.tr('Sincronizar Trade Republic') : I.tr('Configurar Trade Republic')}</button></div>
        <p class="hint" style="margin-top:12px">${I.tr('Conexión directa no oficial, solo lectura. Teléfono, PIN y sesión se guardan cifrados en este móvil.')}</p>
      </div>`;
    }

    const positions = inv.positions.slice().sort((a, b) => (Number(b.marketValue) || 0) - (Number(a.marketValue) || 0));
    const totalValue = Math.max(1, inv.value || 1);
    const invTab = ui.invTab === 'movements' ? 'movements' : 'positions';
    let html = '';

    if (positions.length) {
      html += `<section class="home-balance inv-balance">
        <div class="home-balance-label">${I.tr('Valor de la cartera')}</div>
        <div class="home-balance-amount">${fmtMoney(inv.value)}</div>
        <div class="home-summary move-summary inv-portfolio-summary">
          <div class="home-summary-item"><span>${I.tr('Invertido')}</span><b>${fmtMoney(inv.invested)}</b></div>
          <div class="home-summary-item"><span>${I.tr(inv.pnl >= 0 ? 'Ganancia' : 'Pérdida')}</span><b style="color:${colorVar(inv.pnl)}">${inv.pnl >= 0 ? '+' : ''}${fmtMoney(inv.pnl)}</b></div>
          <div class="home-summary-item"><span>${I.tr('Rentabilidad')}</span><b style="color:${colorVar(inv.pnl)}">${inv.pnlPct >= 0 ? '+' : ''}${String(inv.pnlPct).replace('.', ',')} %</b></div>
        </div>
      </section>`;
    }

    html += `<div class="move-filter-row inv-main-tabs"><div class="move-tabs">
      <button type="button" class="move-tab ${invTab === 'positions' ? 'active' : ''}" onclick="App.setInvTab('positions')">${I.tr('Posiciones')}</button>
      <button type="button" class="move-tab ${invTab === 'movements' ? 'active' : ''}" onclick="App.setInvTab('movements')">${I.tr('Movimientos')}</button>
    </div></div>`;

    if (invTab === 'positions') {
      html += `<div class="inv-tab-head"><span>${positions.length} ${I.tr(positions.length === 1 ? 'posición' : 'posiciones')}</span><button type="button" class="home-link-btn" onclick="App.syncTradeRepublic()">${I.tr('Sincronizar')}</button></div>`;
      if (!positions.length) {
        html += `<div class="home-empty" style="text-align:left">${I.tr('Sin posiciones sincronizadas todavía.')}</div>`;
      } else {
        html += `<div class="positions-list">`;
        positions.forEach(p => {
          const pnl = C.round2((Number(p.marketValue) || 0) - (Number(p.invested) || 0));
          const pnlPct = (Number(p.invested) || 0) > 0 ? C.round2((pnl / Number(p.invested)) * 100) : 0;
          const weight = Math.max(0, Math.min(100, ((Number(p.marketValue) || 0) / totalValue) * 100));
          const weightText = (weight >= 99.95 ? '100' : weight.toFixed(1).replace('.0', '')).replace('.', ',');
          const up = pnl >= 0;
          const expanded = ui.expandedPositionId === p.id;
          html += `<div class="position-block ${expanded ? 'focus-position' : ''}">
            <button type="button" class="position-row" onclick="App.togglePosition('${C.esc(p.id)}')">
              <span class="position-main">
                <span class="position-name">${C.esc(p.name || p.isin)}</span>
                <span class="position-weight-text">${weightText} % ${I.tr('de la cartera')}</span>
              </span>
              <span class="position-right">
                <span class="position-value">${fmtMoney(p.marketValue)}</span>
                <span class="position-pct ${up ? 'up' : 'down'}">${up ? '+' : ''}${String(pnlPct).replace('.', ',')} %</span>
              </span>
            </button>
            <div class="position-weight-bar"><span style="width:${Math.max(weight > 0 ? 2 : 0, weight)}%;background:var(--primary)"></span></div>
            ${expanded ? `<div class="position-detail">
              <div class="position-detail-head">
                <div class="position-detail-sub">${C.esc(String(p.type || '').toUpperCase())} · ${C.esc(p.isin || '')}</div>
                <div class="position-detail-pnl" style="color:${colorVar(pnl)}">${signMoney(pnl)}</div>
              </div>
              <div class="pos-metrics">
                <div class="pos-metric"><small>${I.tr('Cantidad')}</small><b>${C.esc(String(p.quantity))}</b></div>
                <div class="pos-metric"><small>${I.tr('Precio medio')}</small><b>${fmtMoney(p.averageBuyIn)}</b></div>
                <div class="pos-metric"><small>${I.tr('Precio actual')}</small><b>${fmtMoney(p.price)}</b></div>
                <div class="pos-metric"><small>${I.tr('Invertido')}</small><b>${fmtMoney(p.invested)}</b></div>
              </div>
            </div>` : ''}
          </div>`;
        });
        html += `</div>`;
        if (ui.expandedPositionId && positions.some(p => p.id === ui.expandedPositionId)) {
          html += `<div class="group-focus-backdrop" onclick="App.collapsePosition()"></div>`;
        }
      }
    } else {
      const perf = C.investmentMonthPerformance(state, invMonth);
      html += `<div class="move-month-nav inv-movements-nav">
        <button type="button" class="move-month-btn" aria-label="${I.tr('Anterior')}" onclick="App.shiftInvMonth(-1)">${icon('back')}</button>
        <b>${C.esc(monthLabel(invMonth))}</b>
        <button type="button" class="move-month-btn" aria-label="${I.tr('Siguiente')}" onclick="App.shiftInvMonth(1)">${icon('chevron')}</button>
      </div>`;
      html += `<button type="button" class="home-summary move-summary inv-month-summary" aria-label="${I.tr('Ver detalle')}" onclick="App.openInvestmentMonthModal()">
        <div class="home-summary-item"><span>${I.tr('Invertido')}</span><b>${fmtMoney(perf.invested)}</b></div>
        <div class="home-summary-item"><span>${I.tr('Vendido')}</span><b>${fmtMoney(perf.sold)}</b></div>
        <div class="home-summary-item"><span>${I.tr('Resultado')}</span><b style="color:${colorVar(perf.result)}">${signMoney(perf.result)}</b></div>
      </button>`;
      html += `<div class="move-filter-row"><div class="move-tabs">
        ${[['all', 'Todos'], ['interest', 'Intereses'], ['purchase', 'Compras'], ['sale', 'Ventas']].map(([k, l]) =>
          `<button type="button" class="move-tab ${ui.invFilter === k ? 'active' : ''}" onclick="App.setInvFilter('${k}')">${I.tr(l)}</button>`).join('')}
      </div></div>`;
      if (!invTxs.length) {
        html += `<div class="move-empty">${allInvTxs.length ? I.tr('No hay movimientos con este filtro.') : I.tr('Sin movimientos de inversión todavía.')}</div>`;
      } else {
        html += renderMovementsListHtml(invTxs, null, true);
      }
    }
    return html;
  }
  function setInvTab(tab) {
    ui.invTab = tab === 'movements' ? 'movements' : 'positions';
    ui.expandedPositionId = null;
    renderApp();
  }
  function togglePosition(id) {
    if (!id) return;
    ui.expandedPositionId = ui.expandedPositionId === id ? null : id;
    renderApp();
  }
  function collapsePosition() {
    if (!ui.expandedPositionId) return;
    ui.expandedPositionId = null;
    renderApp();
  }
  function openInvestmentMonthModal() {
    const invMonth = ui.invMonth || C.todayISO().slice(0, 7);
    const perf = C.investmentMonthPerformance(state, invMonth);
    const signMoney = (v) => `${v > 0 ? '+' : ''}${fmtMoney(v)}`;
    const isCurrent = invMonth === C.todayISO().slice(0, 7);
    const color = (v) => v >= 0 ? 'var(--income)' : 'var(--expense)';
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
    if (screen === 'settings') {
      ui.settingsEditId = null; ui.bankFocus = null; ui.settingsSection = 'trconfig';
      closeModal(); renderApp(); window.scrollTo(0, 0); return;
    }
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
      if (screen === 'settings') {
        ui.settingsEditId = null; ui.settingsSection = 'bancos';
        renderApp(); window.scrollTo(0, 0);
      }
      if (createdRules > 0) toast(`${createdRules} reglas automáticas de Trade Republic creadas`, 'success');
      await syncTradeRepublic();
    } catch (e) { logEvent('error', 'TR config: ' + (e.message || e)); toast(e.message || 'Datos no válidos', 'error'); }
  }
  function showTrSyncModal(text) {
    openModal('trSync', `
      <div class="sheet-head"><h2>Trade Republic</h2></div>
      <div class="card" style="text-align:center;padding:24px 16px">
        <div class="sync-spinner" style="border-color:var(--grip);border-top-color:var(--primary);width:28px;height:28px;margin-bottom:14px"></div>
        <p id="tr-sync-text" style="font-size:14px;font-weight:600">${C.esc(text || 'Sincronizando Trade Republic…')}</p>
        <p class="hint" style="margin-top:8px">Si es la primera vez hoy, confirma el inicio de sesión en la app de Trade Republic. Puede tardar unos segundos.</p>
      </div>`);
  }
  async function syncTradeRepublic() {
    const tr = state.tradeRepublic || {};
    if (!tr.phone || !tr.pin) { openTrConfigModal(); return; }
    if (screen === 'settings') ui.bankFocus = null;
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
    if (screen === 'settings') ui.bankFocus = null;
    C.trDisconnect(state);
    await persist();
    toast('Trade Republic desconectado');
    renderApp();
  }

  // ---------- Ajustes ----------
  function appInfoSafe() {
    try {
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.getAppInfo) return JSON.parse(AndroidBridge.getAppInfo());
    } catch (e) { /* opcional */ }
    return {};
  }
  const SETTINGS_TITLES = {
    bancos: 'Bancos y conexiones', tr: 'Trade Republic', banks: 'Bancos y cuentas', accounts: 'Cuentas', categories: 'Categorías',
    recurring: 'Recurrentes y reglas', security: 'Seguridad', pin: 'Cambiar PIN', data: 'Datos y copias',
    import: 'Importar extracto', export: 'Exportar CSV', backup: 'Copia de seguridad', restore: 'Restaurar copia',
    prefs: 'Idioma y moneda', appearance: 'Apariencia', calculators: 'Calculadoras', mortgage: 'Calculadora de hipoteca', savings: 'Calculadora de ahorro',
    about: 'Registro y acerca de',
    trconfig: 'Trade Republic', bankconfig: 'Enable Banking', connectbank: 'Añadir banco',
    accountedit: 'Cuenta', categoryedit: 'Categoría', recurringedit: 'Recurrente', ruleedit: 'Nueva regla',
    bioenable: 'Activar acceso biométrico', log: 'Registro de actividad'
  };
  function settingsSectionTitle(sec) {
    if (sec === 'accountedit') return I.tr(ui.settingsEditId ? 'Editar cuenta' : 'Nueva cuenta');
    if (sec === 'categoryedit') return I.tr(ui.settingsEditId ? 'Editar categoría' : 'Nueva categoría');
    if (sec === 'recurringedit') return I.tr(ui.settingsEditId ? 'Editar recurrente' : 'Nuevo recurrente');
    return I.tr(SETTINGS_TITLES[sec] || 'Ajustes');
  }
  function settingsSectionParent(sec) {
    if (sec === 'trconfig') return 'bancos';
    if (sec === 'bankconfig' || sec === 'connectbank') return 'bancos';
    if (sec === 'accountedit') return 'bancos';
    if (sec === 'categoryedit') return 'categories';
    if (sec === 'recurringedit' || sec === 'ruleedit') return 'recurring';
    if (sec === 'pin' || sec === 'bioenable') return 'security';
    if (sec === 'log') return 'about';
    if (['import', 'export', 'backup', 'restore'].includes(sec)) return 'data';
    if (sec === 'mortgage' || sec === 'savings') return 'calculators';
    return null;
  }
  function openSettingsSection(sec) {
    if (sec !== 'accountedit' && sec !== 'categoryedit' && sec !== 'recurringedit') ui.settingsEditId = null;
    closeModal();
    ui.bankFocus = null;
    ui.settingsSection = sec;
    renderApp();
    window.scrollTo(0, 0);
  }
  function openSettingsEdit(sec, id) {
    ui.settingsEditId = id || null;
    openSettingsSection(sec);
  }
  function closeSettingsSection() {
    const cur = ui.settingsSection;
    ui.settingsEditId = null;
    ui.bankFocus = null;
    ui.settingsSection = cur ? settingsSectionParent(cur) : null;
    renderApp();
    window.scrollTo(0, 0);
  }
  function toggleBankFocus(key) {
    if (!key) return;
    ui.bankFocus = ui.bankFocus === key ? null : key;
    renderApp();
  }
  function collapseBankFocus() {
    if (!ui.bankFocus) return;
    ui.bankFocus = null;
    renderApp();
  }
  function setSettingsCatKind(kind) { ui.settingsCatKind = kind === 'income' ? 'income' : 'expense'; renderApp(); }
  function setSettingsOrgTab(tab) { ui.settingsOrgTab = tab === 'rules' ? 'rules' : 'recurring'; renderApp(); }
  async function pickCurrency(code) {
    if (!C.validCurrency(code)) return;
    state.settings.currency = code.trim().toUpperCase();
    await persist();
    toast('Moneda actualizada', 'success');
    renderApp();
  }
  function renderSettings() {
    const b = state.bank || {};
    const connections = b.connections || [];
    const bankConfigured = !!(b.appId && b.privateKeyPem);
    const tr = state.tradeRepublic || {};
    const trConfigured = !!(tr.phone && tr.pin);
    const langName = I.getLang() === 'es' ? 'Español' : 'English';
    const bankConnSub = `Trade Republic · Enable Banking · ${state.accounts.length} ${I.tr(state.accounts.length === 1 ? 'cuenta' : 'cuentas')}`;
    const catSub = `${state.categories.length} ${I.tr('categorías')}`;
    const orgSub = `${state.recurring.length} ${I.tr('recurrentes')} · ${state.rules.length} ${I.tr('reglas')}`;
    const info = appInfoSafe();
    const row = (sec, ico, title, sub) => `<button type="button" class="settings-row" onclick="App.openSettingsSection('${sec}')">
      <span class="settings-row-ico">${ico}</span>
      <span class="settings-row-main"><span class="settings-row-title">${C.esc(title)}</span>${sub ? `<span class="settings-row-sub">${C.esc(sub)}</span>` : ''}</span>
      <span class="settings-row-chevron">${icon('chevron')}</span>
    </button>`;
    return `<div class="settings-v2">
      <div class="settings-section-title">${I.tr('Bancos')}</div>
      <div class="settings-list">
        ${row('bancos', icon('bank'), I.tr('Bancos y conexiones'), bankConnSub)}
      </div>
      <div class="settings-section-title">${I.tr('Organización')}</div>
      <div class="settings-list">
        ${row('categories', catIcon('tag', 19), I.tr('Categorías'), catSub)}
        ${row('recurring', icon('swap'), I.tr('Recurrentes y reglas'), orgSub)}
      </div>
      <div class="settings-section-title">${I.tr('Seguridad')}</div>
      <div class="settings-list">
        ${row('security', icon('shield'), I.tr('Seguridad'), I.tr('Biometría · PIN · Bloqueo'))}
      </div>
      <div class="settings-section-title">${I.tr('Datos')}</div>
      <div class="settings-list">
        ${row('data', catIcon('box', 19), I.tr('Datos y copias'), I.tr('Importar, exportar y copias de seguridad'))}
      </div>
      <div class="settings-section-title">${I.tr('Preferencias')}</div>
      <div class="settings-list">
        ${row('prefs', icon('globe'), I.tr('Idioma y moneda'), `${langName} · ${currency()}`)}
        ${row('appearance', icon('contrast'), I.tr('Apariencia'), I.tr(themePref() === 'dark' ? 'Oscuro' : (themePref() === 'light' ? 'Claro' : 'Automático')))}
      </div>
      <div class="settings-section-title">${I.tr('Más')}</div>
      <div class="settings-list">
        ${row('calculators', icon('calculator'), I.tr('Calculadoras'), I.tr('Hipoteca y ahorro'))}
        ${row('about', icon('info'), I.tr('Registro y acerca de'), `${I.tr('Actividad')} · ${I.tr('Versión')} ${C.esc(info.version || '1.7.7')}`)}
      </div>
    </div>`;
  }
  function renderSettingsSection(sec) {
    const b = state.bank || {};
    const connections = b.connections || [];
    const bankConfigured = !!(b.appId && b.privateKeyPem);
    if (sec === 'bancos' || sec === 'tr' || sec === 'banks' || sec === 'accounts') {
      const tr = state.tradeRepublic || {};
      const inv = C.summarizeInvestments(state);
      const trConfigured = !!(tr.phone && tr.pin);
      const focus = ui.bankFocus || null;
      const focusClass = (key) => focus === key ? ' focus-bank' : '';
      let html = `<div class="settings-page">`;

      // Trade Republic (sin etiqueta de grupo: la propia fila lo identifica)
      if (!trConfigured) {
        html += `<div class="settings-bank-block${focusClass('tr')}">
          <button type="button" class="settings-row" onclick="App.toggleBankFocus('tr')">
            <span class="settings-row-ico">${icon('chart')}</span>
            <span class="settings-row-main"><span class="settings-row-title">Trade Republic</span><span class="settings-row-sub">${I.tr('Sin conectar')} · ${I.tr('solo lectura')}</span></span>
          </button>
        </div>`;
      } else {
        html += `<div class="settings-bank-block${focusClass('tr')}">
          <button type="button" class="settings-row" onclick="App.toggleBankFocus('tr')">
            <span class="settings-row-ico">${icon('chart')}</span>
            <span class="settings-row-main"><span class="settings-row-title">Trade Republic</span><span class="settings-row-sub">${I.tr('Conectado')}${tr.lastSyncAt ? ` · ${I.tr('Última sync')}: ${C.esc(new Date(tr.lastSyncAt).toLocaleString(I.locale()))}` : ` · ${I.tr('Sin sincronizar todavía')}`}</span></span>
          </button>
        </div>`;
      }

      // Enable Banking: label agrupador con Añadir
      html += `<div class="settings-label-row">
        <span class="settings-section-title">Enable Banking</span>
        <button type="button" class="settings-link-btn" onclick="App.openConnectBank()">${I.tr('Añadir')}</button>
      </div>`;
      if (!bankConfigured) html += `<p class="hint" style="margin:2px 0 10px">${I.tr('Para leer tus movimientos necesitas tu propia aplicación de Enable Banking (gratuita en modo restringido). Configúrala una vez y sincroniza cuando quieras.')}</p>`;

      // Connected banks
      if (connections.length) {
        connections.forEach(conn => {
          const expired = conn.status === 'expired';
          const linked = state.accounts.filter(a => a.bank && a.bank.connectionId === conn.id);
          const key = 'conn:' + conn.id;
          html += `<button type="button" class="settings-conn settings-bank-block${focusClass(key)}" onclick="App.toggleBankFocus('${key}')">
            <span class="settings-conn-head">
              <span class="settings-row-ico">${icon('bank')}</span>
              <span class="settings-row-main"><span class="settings-row-title">${C.esc(conn.aspspName || conn.bankName || 'Banco')}</span><span class="settings-row-sub">${linked.length} ${I.tr(linked.length === 1 ? 'cuenta vinculada' : 'cuentas vinculadas')}</span></span>
              ${expired ? `<span class="settings-conn-status red">${I.tr('Caducada')}</span>` : ''}
            </span>
            <span class="settings-conn-meta">${conn.lastSyncAt ? I.tr('Última sync') + ': ' + C.esc(new Date(conn.lastSyncAt).toLocaleString(I.locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })) : I.tr('Pendiente de primera sincronización')}${conn.validUntil ? `<br>${I.tr('Consentimiento hasta')}: ${C.esc(String(conn.validUntil).slice(0, 10))}` : ''}</span>
          </button>`;
        });
      } else {
        html += `<div class="home-empty">${I.tr('Aún no hay bancos conectados. Pulsa «Conectar banco» para autorizar el acceso de solo lectura en tu banco.')}</div>`;
      }
      // Accounts
      html += `<div class="settings-label-row"><span class="settings-section-title">${I.tr('Cuentas')}</span><button type="button" class="settings-link-btn" onclick="App.openAccountModal()">${I.tr('Añadir')}</button></div>`;
      if (!state.accounts.length) html += `<div class="home-empty">${I.tr('Sin cuentas. Añade una para empezar.')}</div>`;
      else {
        html += `<div class="settings-list">`;
        state.accounts.forEach(a => {
          const bal = C.computeAccountBalance(state, a);
          const iconHtml = a.bank || a.tr ? icon('bank') : catIcon('wallet', 19);
          const key = 'acc:' + a.id;
          html += `<button type="button" class="settings-row${focusClass(key)}" onclick="App.toggleBankFocus('${key}')">
            <span class="settings-row-ico">${iconHtml}</span>
            <span class="settings-row-main"><span class="settings-row-title">${C.esc(a.name)}</span><span class="settings-row-sub">${C.esc(I.accountType(a.type))}${a.bank && a.bank.mask ? ' · ' + C.esc(a.bank.mask) : ''}</span></span>
            <span class="settings-row-value">${fmtMoney(bal, a.currency)}</span>
          </button>`;
        });
        html += `</div>`;
      }
      // Bottom action bar for the focused block
      const action = (ic, label, onclick, cls) => `<button type="button" class="group-action-btn ${cls || ''}" onclick="${onclick}">${icon(ic)}<span>${I.tr(label)}</span></button>`;
      let actions = '';
      if (focus === 'tr') {
        if (trConfigured) {
          actions = action('refresh', 'Sincronizar', 'App.syncTradeRepublic()')
            + action('edit', 'Editar', 'App.openTrConfigModal()')
            + action('x', 'Desconectar', 'App.disconnectTr()', 'danger');
        } else {
          actions = action('edit', 'Configurar', 'App.openTrConfigModal()');
        }
      } else if (focus && focus.indexOf('conn:') === 0) {
        const conn = connections.find(c => c.id === focus.slice(5));
        if (conn) {
          const expired = conn.status === 'expired';
          actions = action('refresh', expired ? 'Reconectar' : 'Sincronizar', `App.${expired ? 'reconnectBank' : 'syncConnection'}('${conn.id}')`)
            + action('link', 'Renovar acceso', `App.reconnectBank('${conn.id}')`)
            + action('x', 'Desconectar', `App.disconnectBank('${conn.id}')`, 'danger');
        }
      } else if (focus && focus.indexOf('acc:') === 0) {
        const acc = state.accounts.find(a => a.id === focus.slice(4));
        if (acc) actions = action('edit', 'Editar', `App.openAccountModal('${acc.id}')`);
      }
      if (actions) {
        html += `<div class="group-focus-backdrop" onclick="App.collapseBankFocus()"></div>
        <div class="group-action-bar"><div class="group-action-inner">${actions}</div></div>`;
      } else if (focus) {
        ui.bankFocus = null;
      }

      html += `</div>`;
      return html;
    }
    if (sec === 'categories') {
      const kind = ui.settingsCatKind === 'income' ? 'income' : 'expense';
      const cats = state.categories.filter(c => c.kind === kind);
      return `<div class="settings-page">
        <div class="move-filter-row" style="padding-top:0;margin-bottom:6px">
          <div class="move-tabs">
            <button type="button" class="move-tab ${kind === 'expense' ? 'active' : ''}" onclick="App.setSettingsCatKind('expense')">${I.tr('Gastos')}</button>
            <button type="button" class="move-tab ${kind === 'income' ? 'active' : ''}" onclick="App.setSettingsCatKind('income')">${I.tr('Ingresos')}</button>
          </div>
          <button type="button" class="home-link-btn" onclick="App.openCategoryModal()">${I.tr('Añadir')}</button>
        </div>
        <div class="settings-list">${cats.map(c => `<button type="button" class="settings-row" onclick="App.openCategoryModal('${c.id}')">
          <span class="settings-row-ico">${catIcon(c, 19)}</span>
          <span class="settings-row-main"><span class="settings-row-title">${C.esc(I.catName(c))}</span></span>
          <span class="settings-row-chevron">${icon('chevron')}</span>
        </button>`).join('')}</div>
      </div>`;
    }
    if (sec === 'recurring') {
      const tab = ui.settingsOrgTab === 'rules' ? 'rules' : 'recurring';
      let html = `<div class="settings-page"><div class="move-filter-row" style="padding-top:0;margin-bottom:6px">
        <div class="move-tabs">
          <button type="button" class="move-tab ${tab === 'recurring' ? 'active' : ''}" onclick="App.setSettingsOrgTab('recurring')">${I.tr('Recurrentes')}</button>
          <button type="button" class="move-tab ${tab === 'rules' ? 'active' : ''}" onclick="App.setSettingsOrgTab('rules')">${I.tr('Reglas')}</button>
        </div>`;
      if (tab === 'recurring') html += `<button type="button" class="home-link-btn" onclick="App.openRecurringModal()">${I.tr('Añadir')}</button>`;
      else html += `<button type="button" class="home-link-btn" onclick="App.openRuleModal()">${I.tr('Añadir')}</button>`;
      html += `</div>`;
      if (tab === 'recurring') {
        if (!state.recurring.length) html += `<div class="home-empty">${I.tr('Sin recurrentes. Crea nómina, alquiler, suscripciones… y se apuntarán solos.')}</div>`;
        else {
          html += `<div class="settings-list">`;
          state.recurring.forEach(r => {
            html += `<button type="button" class="settings-row" onclick="App.openRecurringModal('${r.id}')">
              <span class="settings-row-ico">${icon('swap')}</span>
              <span class="settings-row-main"><span class="settings-row-title">${C.esc(r.description || 'Recurrente')}${r.active ? '' : ` · ${I.tr('Pausado')}`}</span><span class="settings-row-sub">${C.esc(I.frequency(r.frequency || 'monthly'))} · ${fmtDate(r.nextDate)} · ${C.esc(accName(r.accountId))}</span></span>
              <span class="settings-row-value ${r.type === 'income' ? 'income' : 'red'}">${r.type === 'income' ? '+' : '−'}${fmtMoney(r.amount)}</span>
              <span class="settings-row-chevron">${icon('chevron')}</span>
            </button>`;
          });
          html += `</div>`;
        }
      } else {
        if (!state.rules.length) html += `<div class="home-empty">${I.tr('Crea reglas para que los movimientos importados o sincronizados se categoricen solos.')}</div>`;
        else {
          html += state.rules.map(r => `<div class="settings-rule-row">
            <div class="settings-rule-main"><div class="settings-rule-title">${C.esc(r.value)}</div><div class="settings-rule-sub">${I.tr('Si')} ${r.field === 'payee' ? I.tr('beneficiario') : I.tr('descripción')} ${r.match === 'equals' ? I.tr('es igual a') : I.tr('contiene')} → ${C.esc(I.catName(catOf(r.categoryId)))}</div></div>
            <button type="button" class="home-icon-btn" style="width:30px;height:30px;color:var(--expense)" aria-label="${I.tr('Borrar')}" onclick="App.deleteRule('${r.id}')">${icon('trash')}</button>
          </div>`).join('');
        }
      }
      if (tab === 'rules') html += `<button type="button" class="btn btn-primary btn-block" style="margin-top:18px" onclick="App.applyRulesNow()">${icon('refresh')}<span>${I.tr('Ejecutar todas')}</span></button>`;
      return html + `</div>`;
    }
    if (sec === 'security') {
      const bio = C.biometricStatus();
      const bioRow = bio.available
        ? `<button type="button" class="settings-row" onclick="App.toggleBiometric()">
            <span class="settings-row-ico">${icon('fingerprint')}</span>
            <span class="settings-row-main"><span class="settings-row-title">${I.tr('Acceso biométrico')}</span><span class="settings-row-sub">${I.tr(bio.enabled ? 'Huella o rostro activados' : 'Desbloqueo con huella o rostro')}</span></span>
            <span class="settings-toggle ${bio.enabled ? 'on' : ''}" aria-hidden="true"></span>
          </button>`
        : `<div class="settings-row" style="opacity:.6"><span class="settings-row-ico">${icon('fingerprint')}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr('Acceso biométrico')}</span><span class="settings-row-sub">${I.tr('No disponible en este dispositivo')}</span></span></div>`;
      return `<div class="settings-page"><div class="settings-list">
        ${bioRow}
        <button type="button" class="settings-row" onclick="App.openSettingsSection('pin')">
          <span class="settings-row-ico">${icon('lock')}</span>
          <span class="settings-row-main"><span class="settings-row-title">${I.tr('Cambiar PIN')}</span></span>
          <span class="settings-row-chevron">${icon('chevron')}</span>
        </button>
      </div></div>`;
    }
    if (sec === 'pin') {
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.saveNewPin(event)">
        ${field('Nuevo PIN (6 dígitos)', `<input class="input" id="new-pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" required autocomplete="new-password">`)}
        ${field('Repite el nuevo PIN', `<input class="input" id="new-pin2" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" required autocomplete="new-password">`)}
        <p class="hint" style="margin-bottom:14px">${I.tr('Los datos se vuelven a cifrar con el nuevo PIN. No se puede recuperar si lo olvidas.')}</p>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Cambiar PIN')}</button>
      </form></div>`;
    }
    if (sec === 'data') {
      return `<div class="settings-page"><div class="settings-list">
        <button type="button" class="settings-row" onclick="App.openSettingsSection('import')"><span class="settings-row-ico">${icon('upload')}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr('Importar CSV / OFX')}</span><span class="settings-row-sub">${I.tr('Desde un archivo del móvil')}</span></span><span class="settings-row-chevron">${icon('chevron')}</span></button>
        <button type="button" class="settings-row" onclick="App.openSettingsSection('export')"><span class="settings-row-ico">${icon('download')}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr('Exportar CSV')}</span><span class="settings-row-sub">${I.tr('En claro, para hojas de cálculo')}</span></span><span class="settings-row-chevron">${icon('chevron')}</span></button>
        <button type="button" class="settings-row" onclick="App.openSettingsSection('backup')"><span class="settings-row-ico">${icon('shield')}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr('Copia de seguridad')}</span><span class="settings-row-sub">${state.meta && state.meta.lastBackup ? `${I.tr('Última copia')}: ${C.esc(new Date(state.meta.lastBackup).toLocaleDateString(I.locale()))}` : I.tr('Cifrada con contraseña')}</span></span><span class="settings-row-chevron">${icon('chevron')}</span></button>
        <button type="button" class="settings-row" onclick="App.openSettingsSection('restore')"><span class="settings-row-ico">${icon('refresh')}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr('Restaurar copia')}</span><span class="settings-row-sub">${I.tr('Archivo .securobak')}</span></span><span class="settings-row-chevron">${icon('chevron')}</span></button>
      </div></div>`;
    }
    if (sec === 'import') {
      const accs = accountOptions();
      if (!accs.length) return `<div class="settings-page"><div class="home-empty">${I.tr('Añade primero una cuenta')}<div style="margin-top:14px"><button type="button" class="home-link-btn" style="padding-left:0" onclick="App.openAccountModal()">${I.tr('Añadir cuenta')}</button></div></div></div>`;
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.doImport(event)">
        ${field('Cuenta de destino', selectHtml('imp-account', accs, accs[0].value))}
        ${field('Archivo CSV, OFX o QFX', `<input class="input" id="imp-file" type="file" accept=".csv,.ofx,.qfx,.txt,text/csv,text/plain" required style="padding:10px">`)}
        <p class="hint" style="margin-bottom:14px">${I.tr('CSV: detecta columnas de fecha, concepto e importe (admite coma decimal y punto y coma). OFX/QFX: importa los bloques de movimientos. Los duplicados se omiten.')}</p>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Importar')}</button>
      </form></div>`;
    }
    if (sec === 'export') {
      return `<div class="settings-page"><p class="hint" style="line-height:1.6">${I.tr('Se exportan todos los movimientos, cuentas y categorías en un CSV legible. El archivo se guarda en claro en Descargas: guárdalo con cuidado.')}</p><div style="margin-top:16px"><button type="button" class="btn btn-primary btn-block" onclick="App.exportCSV()">${I.tr('Exportar CSV')}</button></div></div>`;
    }
    if (sec === 'backup') {
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.doBackup(event)">
        ${field('Contraseña de la copia', `<input class="input" id="bk-pass" type="password" minlength="6" required autocomplete="new-password">`)}
        ${field('Repite la contraseña', `<input class="input" id="bk-pass2" type="password" minlength="6" required autocomplete="new-password">`)}
        <p class="hint" style="margin-bottom:14px">${I.tr('El archivo se cifra con AES-256-GCM usando esta contraseña (puede ser distinta de tu PIN). Sin ella no se puede restaurar.')}</p>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Crear copia')}</button>
      </form></div>`;
    }
    if (sec === 'restore') {
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.doRestore(event)">
        ${field('Archivo de copia (.securobak)', `<input class="input" id="rs-file" type="file" accept="*/*" required style="padding:10px">`)}
        ${field('Contraseña de la copia', `<input class="input" id="rs-pass" type="password" required autocomplete="off">`)}
        <p class="hint" style="margin-bottom:14px">${I.tr('Al restaurar se sustituirán todos los datos actuales por los de la copia. El PIN actual se mantiene.')}</p>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Restaurar')}</button>
      </form></div>`;
    }
    if (sec === 'appearance') {
      const curTheme = themePref();
      const themeRow = (val, label, ico) => `<button type="button" class="settings-row" onclick="App.setTheme('${val}')"><span class="settings-row-ico">${icon(ico)}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr(label)}</span></span>${curTheme === val ? `<span class="settings-row-chevron" style="color:var(--primary)">${icon('check')}</span>` : ''}</button>`;
      return `<div class="settings-page"><div class="settings-list">
        ${themeRow('auto', 'Automático', 'contrast')}
        ${themeRow('light', 'Claro', 'sun')}
        ${themeRow('dark', 'Oscuro', 'moon')}
      </div></div>`;
    }
    if (sec === 'prefs') {
      const curLang = I.getLang();
      return `<div class="settings-page">
        <div class="settings-section-title">${I.tr('Idioma')}</div>
        <div class="settings-list">
          <button type="button" class="settings-row" onclick="App.setLanguage('es')"><span class="settings-row-ico">${icon('globe')}</span><span class="settings-row-main"><span class="settings-row-title">Español</span></span>${curLang === 'es' ? `<span class="settings-row-chevron" style="color:var(--primary)">${icon('check')}</span>` : ''}</button>
          <button type="button" class="settings-row" onclick="App.setLanguage('en')"><span class="settings-row-ico">${icon('globe')}</span><span class="settings-row-main"><span class="settings-row-title">English</span></span>${curLang === 'en' ? `<span class="settings-row-chevron" style="color:var(--primary)">${icon('check')}</span>` : ''}</button>
        </div>
        <div class="settings-section-title">${I.tr('Moneda')}</div>
        <div class="settings-list">
          ${C.CURRENCIES.map(code => `<button type="button" class="settings-row" onclick="App.pickCurrency('${code}')"><span class="settings-row-ico">${icon('wallet')}</span><span class="settings-row-main"><span class="settings-row-title">${C.esc(code)}</span></span>${currency() === code ? `<span class="settings-row-chevron" style="color:var(--primary)">${icon('check')}</span>` : ''}</button>`).join('')}
        </div>
      </div>`;
    }
    if (sec === 'calculators') {
      return `<div class="settings-page"><div class="settings-list">
        <button type="button" class="settings-row" onclick="App.openSettingsSection('mortgage')"><span class="settings-row-ico">${icon('calculator')}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr('Calculadora de hipoteca')}</span><span class="settings-row-sub">${I.tr('Cuota mensual, intereses y dinero inicial')}</span></span><span class="settings-row-chevron">${icon('chevron')}</span></button>
        <button type="button" class="settings-row" onclick="App.openSettingsSection('savings')"><span class="settings-row-ico">${icon('calculator')}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr('Calculadora de ahorro')}</span><span class="settings-row-sub">${I.tr('Cuánto tardarás en llegar a tu meta')}</span></span><span class="settings-row-chevron">${icon('chevron')}</span></button>
      </div></div>`;
    }
    if (sec === 'mortgage') {
      return `<div class="settings-page"><form class="settings-form" onsubmit="return false">
        ${field('Precio de la vivienda', `<input class="input" id="mc-price" type="text" inputmode="decimal" value="200000" oninput="App.calcMortgage()">`)}
        <div class="grid2">
          ${field('Entrada (%)', `<input class="input" id="mc-down" type="text" inputmode="decimal" value="20" oninput="App.calcMortgage()">`)}
          ${field('Gastos de compra (%)', `<input class="input" id="mc-costs" type="text" inputmode="decimal" value="10" oninput="App.calcMortgage()">`)}
        </div>
        <div class="settings-section-title">${I.tr('Financiación')}</div>
        <div class="grid2">
          ${field('Plazo (años)', `<input class="input" id="mc-years" type="text" inputmode="decimal" value="30" oninput="App.calcMortgage()">`)}
          ${field('Interés anual (%)', `<input class="input" id="mc-rate" type="text" inputmode="decimal" value="2,5" oninput="App.calcMortgage()">`)}
        </div>
      </form><div id="mc-results"></div></div>`;
    }
    if (sec === 'savings') {
      return `<div class="settings-page"><form class="settings-form" onsubmit="return false">
        <div class="grid2">
          ${field('Meta de ahorro', `<input class="input" id="ms-goal" type="text" inputmode="decimal" value="10000" oninput="App.calcSavings()">`)}
          ${field('Ya ahorrado', `<input class="input" id="ms-initial" type="text" inputmode="decimal" value="0" oninput="App.calcSavings()">`)}
        </div>
        <div class="settings-section-title">${I.tr('Plan mensual')}</div>
        <div class="grid2">
          ${field('Aportación mensual', `<input class="input" id="ms-monthly" type="text" inputmode="decimal" value="200" oninput="App.calcSavings()">`)}
          ${field('Rentabilidad anual (%)', `<input class="input" id="ms-rate" type="text" inputmode="decimal" value="2" oninput="App.calcSavings()">`)}
        </div>
        ${field('Plazo en años (opcional)', `<input class="input" id="ms-years" type="text" inputmode="decimal" value="5" oninput="App.calcSavings()">`)}
      </form><div id="ms-results"></div></div>`;
    }
    if (sec === 'about') {
      const info = appInfoSafe();
      return `<div class="settings-page">
        <div class="settings-section-title">${I.tr('Registro de actividad')}</div>
        <div class="settings-list">
          <button type="button" class="settings-row" onclick="App.openLog()"><span class="settings-row-ico">${icon('info')}</span><span class="settings-row-main"><span class="settings-row-title">${I.tr('Ver registro de actividad')}</span><span class="settings-row-sub">${I.tr('Guarda los últimos avisos y errores (por ejemplo de Trade Republic) para poder revisarlos o copiarlos.')}</span></span><span class="settings-row-chevron">${icon('chevron')}</span></button>
        </div>
        <div class="settings-section-title">${I.tr('Acerca de')}</div>
        <div class="settings-list">
          <div class="settings-kv-row"><span>${I.tr('Versión')}</span><b>Securo Local ${C.esc(info.version || '1.7.7')}</b></div>
          <div class="settings-kv-row"><span>${I.tr('Almacenamiento')}</span><b>${I.tr('Solo en este dispositivo')}</b></div>
          <div class="settings-kv-row"><span>${I.tr('Banco')}</span><b>Enable Banking (PSD2)</b></div>
          <div class="settings-kv-row"><span>${I.tr('Licencia')}</span><b>AGPL-3.0</b></div>
        </div>
        <p class="hint" style="margin-top:12px">${I.tr('Proyecto local inspirado en el gestor de finanzas open source Securo. No es la app oficial. Sin servidor desplegado: todo el backend vive dentro de esta APK.')}</p>
      </div>`;
    }
    if (sec === 'accountedit') {
      const a = ui.settingsEditId ? state.accounts.find(x => x.id === ui.settingsEditId) : null;
      if (ui.settingsEditId && !a) return `<div class="settings-page"><div class="home-empty">${I.tr('Cuenta no encontrada')}</div></div>`;
      const bankLinked = !!(a && a.bank);
      const linkedConn = bankLinked ? (state.bank.connections || []).find(c => c.id === a.bank.connectionId) : null;
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.saveAccount(event)">
        ${field('Nombre', `<input class="input" id="acc-name" required value="${C.esc(a ? a.name : '')}" placeholder="Ej. Cuenta nómina">`)}
        ${field('Tipo', selectHtml('acc-type', Object.keys(C.ACCOUNT_TYPES).map(k => ({ value: k, label: I.accountType(k) })), a ? a.type : 'checking', bankLinked ? 'disabled' : ''))}
        ${field('Saldo inicial', `<input class="input" id="acc-init" type="text" inputmode="decimal" value="${C.esc(a ? String(a.initialBalance || 0) : '0')}" ${bankLinked ? 'disabled' : ''}>`)}
        ${bankLinked ? `<p class="hint" style="margin-bottom:14px">${I.tr('Cuenta vinculada a')} ${C.esc((linkedConn && linkedConn.aspspName) || 'tu banco')}${a.bank.mask ? ' · ' + C.esc(a.bank.mask) : ''}. ${I.tr('El saldo se actualiza con cada sincronización.')}</p>` : ''}
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Guardar')}</button>
        ${a ? `<div class="settings-page-delete"><button type="button" class="settings-link-btn danger" onclick="App.deleteAccount('${a.id}')">${I.tr('Borrar cuenta')}</button></div>` : ''}
      </form></div>`;
    }
    if (sec === 'categoryedit') {
      const c = ui.settingsEditId ? state.categories.find(x => x.id === ui.settingsEditId) : null;
      if (ui.settingsEditId && !c) return `<div class="settings-page"><div class="home-empty">${I.tr('Categoría no encontrada')}</div></div>`;
      const curIcon = catIconKey(c);
      const defKind = ui.settingsCatKind === 'income' ? 'income' : 'expense';
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.saveCategory(event)">
        ${field('Nombre', `<input class="input" id="cat-name" required value="${C.esc(c ? I.catName(c) : '')}" placeholder="Ej. Mascotas">`)}
        ${field('Tipo', selectHtml('cat-kind', [{ value: 'expense', label: I.tr('Gasto') }, { value: 'income', label: I.tr('Ingreso') }], c ? c.kind : defKind))}
        <div class="field"><label>${I.tr('Icono')}</label><div id="cat-emoji-grid" class="cat-grid">${CAT_ICON_KEYS.map(k => `<button type="button" class="cat-opt ${curIcon === k ? 'active' : ''}" data-icon="${k}" onclick="App.pickEmoji('${k}')"><span class="emoji" style="color:var(--ink)">${catIcon(k, 22)}</span></button>`).join('')}</div></div>
        <input type="hidden" id="cat-emoji" value="${C.esc(curIcon)}">
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Guardar')}</button>
        ${c ? `<div class="settings-page-delete"><button type="button" class="settings-link-btn danger" onclick="App.deleteCategory('${c.id}')">${I.tr('Borrar categoría')}</button></div>` : ''}
      </form></div>`;
    }
    if (sec === 'recurringedit') {
      const r = ui.settingsEditId ? state.recurring.find(x => x.id === ui.settingsEditId) : null;
      const accs = accountOptions();
      if (!accs.length) return `<div class="settings-page"><div class="home-empty">${I.tr('Añade primero una cuenta')}<div style="margin-top:14px"><button type="button" class="home-link-btn" style="padding-left:0" onclick="App.openAccountModal()">${I.tr('Añadir cuenta')}</button></div></div></div>`;
      const recType = r ? r.type : 'expense';
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.saveRecurring(event)">
        ${field('Descripción', `<input class="input" id="rec-desc" required value="${C.esc(r ? r.description : '')}" placeholder="Ej. Alquiler">`)}
        <div class="grid2">
          ${field('Importe', `<input class="input" id="rec-amount" type="text" inputmode="decimal" required value="${C.esc(r ? r.amount : '')}" placeholder="0,00">`)}
          ${field('Tipo', selectHtml('rec-type', [{ value: 'expense', label: I.tr('Gasto') }, { value: 'income', label: I.tr('Ingreso') }], recType))}
        </div>
        <div class="grid2">
          ${field('Cuenta', selectHtml('rec-account', accs, r ? r.accountId : accs[0].value))}
          ${field('Frecuencia', selectHtml('rec-freq', Object.keys(C.FREQUENCIES).map(k => ({ value: k, label: I.frequency(k) })), r ? r.frequency : 'monthly'))}
        </div>
        ${field('Categoría', selectHtml('rec-cat', categoryOptions(recType), r ? r.categoryId : ''))}
        <div class="grid2">
          ${field('Próxima fecha', `<input class="input" id="rec-next" type="date" required value="${C.esc(r ? r.nextDate : C.todayISO())}">`)}
          ${field('Beneficiario', `<input class="input" id="rec-payee" value="${C.esc(r ? (r.payee || '') : '')}" placeholder="${I.tr('Opcional')}">`)}
        </div>
        <label class="settings-check"><input type="checkbox" id="rec-active" ${!r || r.active ? 'checked' : ''}> ${I.tr('Activo')}</label>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Guardar')}</button>
        ${r ? `<div class="settings-page-delete"><button type="button" class="settings-link-btn danger" onclick="App.deleteRecurring()">${I.tr('Borrar recurrente')}</button></div>` : ''}
      </form></div>`;
    }
    if (sec === 'ruleedit') {
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.saveRule(event)">
        <div class="grid2">
          ${field('Campo', selectHtml('rule-field', [{ value: 'description', label: I.tr('Descripción') }, { value: 'payee', label: I.tr('Beneficiario') }], 'description'))}
          ${field('Coincidencia', selectHtml('rule-match', [{ value: 'contains', label: I.tr('Contiene') }, { value: 'equals', label: I.tr('Es igual a') }], 'contains'))}
        </div>
        ${field('Texto a buscar', `<input class="input" id="rule-value" required placeholder="Ej. mercadona">`)}
        ${field('Categoría', selectHtml('rule-cat', categoryOptions('expense').concat(categoryOptions('income')), 'cat_food'))}
        <p class="hint" style="margin-bottom:14px">${I.tr('Se aplica a los movimientos nuevos que importes o sincronices.')}</p>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Guardar regla')}</button>
      </form></div>`;
    }
    if (sec === 'trconfig') {
      const tr = state.tradeRepublic || {};
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.saveTrConfig(event)">
        ${field('Teléfono', `<input class="input" id="tr-phone" type="tel" required value="${C.esc(tr.phone || '')}" placeholder="+49… o 0170…" autocomplete="off">`)}
        ${field('PIN', `<input class="input" id="tr-pin" type="password" inputmode="numeric" required value="${C.esc(tr.pin || '')}" autocomplete="off">`)}
        <p class="hint" style="margin-bottom:14px">${I.tr('Trade Republic no tiene API oficial: se usa su login web (el mismo de su web) y solo lecturas de saldo, movimientos, cartera y precios. Al sincronizar tendrás que confirmar el acceso en la app de Trade Republic (la sesión dura ~24 h). Si tu cuenta usa código de autenticador en vez de confirmación en la app, no funcionará. Tus credenciales y cookies se guardan cifradas en este móvil.')}</p>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Guardar y conectar')}</button>
      </form></div>`;
    }
    if (sec === 'bankconfig') {
      const b = state.bank || {};
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.saveBankConfig(event)">
        <p class="hint" style="margin-bottom:14px"><b>${I.tr('Cómo obtener tus credenciales (gratis):')}</b><br>
          1. ${I.tr('Entra en')} <b>enablebanking.com</b> ${I.tr('y crea una cuenta.')}<br>
          2. ${I.tr('Crea una aplicación en modo')} <b>Production</b> ${I.tr('con la URL de retorno exacta:')}<br>
          <span class="code">https://localhost:8443/callback</span><br>
          3. ${I.tr('Descarga el archivo .pem de clave privada y copia el Application ID.')}<br>
          4. ${I.tr('En modo restringido, vincula tus cuentas en el panel de Enable Banking.')}</p>
        ${field('Application ID', `<input class="input" id="eb-appid" required value="${C.esc(b.appId || '')}" placeholder="${I.tr('UUID de tu aplicación')}" autocomplete="off">`)}
        ${field('Clave privada PEM', `<textarea class="input" id="eb-pem" required placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----">${C.esc(b.privateKeyPem || '')}</textarea>`)}
        <p class="hint" style="margin-bottom:14px">${I.tr('La clave se guarda cifrada dentro de la bóveda de la app y nunca se envía a ningún servidor nuestro (no existe).')}</p>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Guardar')}</button>
        <div class="settings-page-delete"><button type="button" class="settings-link-btn muted" onclick="App.testBankConfig()">${I.tr('Probar conexión')}</button></div>
      </form></div>`;
    }
    if (sec === 'connectbank') {
      const b = state.bank || {};
      const configured = !!(b.appId && b.privateKeyPem);
      const configRow = `<button type="button" class="settings-row" onclick="App.openBankConfig()">
        <span class="settings-row-ico">${icon('bank')}</span>
        <span class="settings-row-main"><span class="settings-row-title">${configured ? I.tr('Enable Banking configurado') : I.tr('Enable Banking sin configurar')}</span><span class="settings-row-sub">${configured ? `App ID: ${C.esc(String(b.appId).slice(0, 8))}… · ${I.tr('clave privada cifrada en este móvil')}` : I.tr('Configura tus credenciales para buscar bancos')}</span></span>
        <span class="settings-row-value green">${configured ? I.tr('Editar') : I.tr('Configurar')}</span>
      </button>`;
      if (!configured) {
        return `<div class="settings-page">${configRow}<p class="hint" style="margin-top:12px">${I.tr('Configura primero Enable Banking para poder conectar tus bancos.')}</p></div>`;
      }
      return `<div class="settings-page">${configRow}
        <div class="settings-section-title" style="margin-top:20px">${I.tr('Buscar banco')}</div>
        <form class="settings-form" onsubmit="App.loadBanks(event)">
          <div class="grid2">
            ${field('País', selectHtml('bank-country', COUNTRIES.map(([v, l]) => ({ value: v, label: l })), 'ES'))}
            ${field('Historial inicial', selectHtml('bank-days', [{ value: '90', label: '90 ' + I.tr('días') }, { value: '365', label: '1 ' + I.tr('año') }, { value: '730', label: '2 ' + I.tr('años') }], '730'))}
          </div>
          <button class="btn btn-primary btn-block" type="submit">${I.tr('Buscar bancos')}</button>
        </form>
        <div id="bank-list" style="margin-top:14px"></div>
      </div>`;
    }
    if (sec === 'bioenable') {
      return `<div class="settings-page"><form class="settings-form" onsubmit="App.saveBiometricEnable(event)">
        ${field('PIN actual', `<input class="input" id="bio-pin" type="password" inputmode="numeric" maxlength="6" pattern="\\d{6}" required autocomplete="current-password">`)}
        <p class="hint" style="margin-bottom:14px">${I.tr('Confirma tu PIN y después tu huella o rostro. Tu PIN se guardará cifrado con una clave protegida por la biometría del dispositivo.')}</p>
        <button type="submit" class="btn btn-primary btn-block">${I.tr('Activar')}</button>
      </form></div>`;
    }
    if (sec === 'log') {
      const logs = (state.meta && Array.isArray(state.meta.logs)) ? state.meta.logs : [];
      const text = logs.slice().reverse().map(x => `${x.t} [${x.l}] ${x.m}`).join('\n');
      const rows = logs.slice().reverse().map(x => {
        let dt = x.t;
        try { dt = new Date(x.t).toLocaleString(I.locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) {}
        return `<div class="settings-log-row"><div class="settings-log-time">${C.esc(dt)}</div><div class="settings-log-msg">${C.esc(x.m)}</div></div>`;
      }).join('');
      return `<div class="settings-page">
        <div class="settings-inline-links" style="padding-top:0">
          <button type="button" class="settings-link-btn" onclick="App.copyLog()">${I.tr('Copiar')}</button>
          <button type="button" class="settings-link-btn danger" onclick="App.clearLog()">${I.tr('Vaciar')}</button>
        </div>
        <pre id="log-text" hidden>${C.esc(text)}</pre>
        ${rows || `<div class="home-empty">${I.tr('No hay registros todavía.')}</div>`}
      </div>`;
    }
    return '';
  }

  // ---------- Modal helpers ----------
  const FULL_MODALS = new Set(['tx', 'groupEdit', 'dailyBudget', 'trConfig', 'bankConfig', 'connectBank', 'investmentMonth', 'bankWait', 'syncResult', 'trResult', 'trError', 'log']);
  function convertModalActions(container, sheet) {
    if (!container) return;
    const buttons = Array.from(container.querySelectorAll('button'));
    if (!buttons.length) return;
    const bar = document.createElement('div');
    bar.className = 'group-action-bar modal-action-bar';
    const inner = document.createElement('div');
    inner.className = 'group-action-inner';
    buttons.forEach(btn => {
      const label = (btn.textContent || '').trim();
      const danger = btn.classList.contains('btn-danger');
      const primary = btn.classList.contains('btn-primary');
      let ic = 'x';
      if (/probar/i.test(label)) ic = 'refresh';
      else if (/copiar/i.test(label)) ic = 'download';
      else if (/ver registro/i.test(label)) ic = 'info';
      else if (danger) ic = 'trash';
      else if (primary || /guardar|entendido|continuar|aportar|crear/i.test(label)) ic = 'check';
      const nb = document.createElement('button');
      nb.type = btn.getAttribute('type') || 'button';
      const oc = btn.getAttribute('onclick');
      if (oc) nb.setAttribute('onclick', oc);
      nb.className = 'group-action-btn' + (danger ? ' danger' : (primary ? ' primary' : ' muted'));
      nb.innerHTML = `${icon(ic)}<span>${C.esc(label)}</span>`;
      inner.appendChild(nb);
    });
    bar.appendChild(inner);
    container.replaceWith(bar);
    sheet.classList.add('has-action-bar');
  }
  function syncModalOpenState() {
    const main = ($('#modal-root').innerHTML || '').trim().length > 0;
    const croot = document.getElementById('confirm-root');
    const confirm = !!(croot && croot.innerHTML.trim().length > 0);
    const open = main || confirm;
    document.documentElement.classList.toggle('modal-open', open);
    document.body.classList.toggle('modal-open', open);
  }
  function openModal(type, html) {
    modalType = type;
    const full = FULL_MODALS.has(type);
    const root = $('#modal-root');
    syncModalOpenState();
    root.innerHTML = `<div class="modal-backdrop${full ? ' full-page' : ''}" onclick="if(event.target===this)App.closeModal()"><div class="sheet sheet-${type}${full ? ' sheet-full' : ''}"><div class="sheet-grip"></div>${html}</div></div>`;
    if (full) {
      const sheet = root.querySelector('.sheet');
      const head = sheet.querySelector('.sheet-head');
      let titleHtml = '';
      if (head) {
        const h = head.querySelector('h2');
        if (h) titleHtml = h.innerHTML;
        head.remove();
      }
      sheet.insertAdjacentHTML('afterbegin', `<header class="sheet-full-head"><button type="button" class="sheet-full-back" aria-label="${I.tr('Volver')}" onclick="App.closeModal()">${icon('back')}</button><h2>${titleHtml}</h2><button type="button" class="sheet-full-lock" aria-label="${I.tr('Bloquear')}" onclick="App.lock()">${icon('lock')}</button></header>`);
      sheet.querySelectorAll('.btn-block[onclick="App.closeModal()"]').forEach(b => b.remove());
    }
    const sheetEl = root.querySelector('.sheet');
    let actions = sheetEl.querySelector('.form-actions');
    if (!actions) {
      const single = sheetEl.querySelector('.card > .btn-primary.btn-block[onclick="App.closeModal()"]');
      if (single) {
        const holder = document.createElement('div');
        single.replaceWith(holder);
        holder.appendChild(single);
        actions = holder;
      }
    }
    if (actions) convertModalActions(actions, sheetEl);
    syncModalOpenState();
    I.translateDom(root);
  }
  function closeModal() {
    $('#modal-root').innerHTML = '';
    const croot = document.getElementById('confirm-root');
    if (croot) croot.innerHTML = '';
    modalType = null;
    window.__confirmResolve = null;
    syncModalOpenState();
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
    return state.categories.filter(c => c.kind === (kind || 'expense')).map(c => ({ value: c.id, label: I.catName(c) }));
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
          ${field('Nombre del traspaso asociado (opcional)', `<input class="input" id="tx-group-name" type="text" placeholder="Ej. Dinero recibido de Juan" value="${C.esc(draft.groupName)}">`)}
          <div class="field">
            <label>Movimientos asociados</label>
            <div class="search-box">${icon('search', 'style="width:18px;height:18px;color:var(--muted)"')}<input id="tx-group-search" placeholder="Buscar movimiento…" value="${C.esc(draft.groupQuery)}" oninput="App.groupPickSearch(this.value)"></div>
            <div id="tx-group-list" class="group-pick-list"></div>
          </div>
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
      `<button type="button" class="cat-opt ${d.categoryId === c.id ? 'active' : ''}" onclick="App.txSelectCat('${c.id}')"><span class="emoji">${catIcon(c, 22)}</span><span class="nm">${C.esc(I.catName(c))}</span></button>`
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
    return `<button type="button" class="pick-row ${checked ? 'active' : ''}" aria-pressed="${checked ? 'true' : 'false'}" onclick="${onclick}">
      <div class="tx-icon">${txIcon(t)}</div>
      <div class="row-main"><div class="row-title">${C.esc(txTitle(t))}</div><div class="row-sub">${fmtDate(t.date)} · ${C.esc(accName(t.accountId))}</div></div>
      <div class="tx-amount ${t.type}">${t.type === 'transfer' ? '' : sign}${fmtMoney(t.amount, t.currency)}</div>
    </button>`;
  }
  function renderGroupPickList() {
    const d = App._txDraft;
    const wrap = $('#tx-group-list');
    if (!wrap) return;
    const q = C.normText(d.groupQuery || '');
    const list = groupPickCandidates(null, null).filter(t => {
      if (txEdit && t.id === txEdit) return true;
      if (!q) return true;
      return C.normText([txTitle(t), txSubtitle(t), catOf(t.categoryId).name, fmtDate(t.date)].join(' ')).includes(q);
    }).sort((a, b) => {
      if (txEdit) {
        if (a.id === txEdit) return -1;
        if (b.id === txEdit) return 1;
      }
      return (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    wrap.innerHTML = list.length
      ? list.map(t => pickRowHtml(t, d.groupSelected.includes(t.id), `App.toggleGroupPick('${t.id}')`)).join('')
      : `<div class="empty" style="padding:12px">Sin movimientos disponibles para asociar</div>`;
    I.translateDom(wrap);
  }
  function toggleGroupPick(id) {
    if (txEdit && id === txEdit) return;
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
    if (!ok) return;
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
          <div class="search-box">${icon('search', 'style="width:18px;height:18px;color:var(--muted)"')}<input id="grp-search" placeholder="Buscar movimiento…" oninput="App.groupEditSearch(this.value)"></div>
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
    if (screen === 'settings' && !accCashFlow) {
      ui.settingsEditId = id || null;
      ui.bankFocus = null;
      ui.settingsSection = 'accountedit';
      closeModal(); renderApp(); window.scrollTo(0, 0); return;
    }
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
    if (screen === 'settings' && !accCashFlow) {
      closeModal(); accEdit = null; ui.settingsEditId = null;
      ui.settingsSection = 'bancos';
      toast('Cuenta guardada', 'success');
      renderApp(); window.scrollTo(0, 0); return;
    }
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
    if (!ok) return;
    state.accounts = state.accounts.filter(x => x.id !== id);
    state.transactions = state.transactions.filter(t => t.accountId !== id && t.toAccountId !== id);
    state.budgets = state.budgets; // sin cambios
    state.recurring = state.recurring.filter(r => r.accountId !== id);
    for (const g of state.transactions.filter(t => t.isGroup)) {
      const g2 = C.recomputeGroup(state, g.id);
      if (g2 && g2.memberIds.length < 2) C.dissolveGroup(state, g.id);
    }
    await persist(); closeModal();
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'bancos'; }
    toast('Cuenta borrada'); renderApp();
    if (screen === 'settings') window.scrollTo(0, 0);
  }

  // ---------- Modal: categoría ----------
  let catEdit = null;
  function openCategoryModal(id) {
    catEdit = id || null;
    const c = id ? state.categories.find(x => x.id === id) : null;
    if (screen === 'settings') {
      ui.settingsEditId = id || null;
      ui.settingsSection = 'categoryedit';
      closeModal(); renderApp(); window.scrollTo(0, 0); return;
    }
    const curIcon = catIconKey(c);
    openModal('category', `
      <div class="sheet-head"><h2>${c ? 'Editar categoría' : 'Nueva categoría'}</h2><button class="icon-btn" style="border:0;background:transparent" onclick="App.closeModal()">${icon('x')}</button></div>
      <form onsubmit="App.saveCategory(event)">
        ${field('Nombre', `<input class="input" id="cat-name" required value="${C.esc(c ? I.catName(c) : '')}" placeholder="Ej. Mascotas">`)}
        ${field('Tipo', selectHtml('cat-kind', [{ value: 'expense', label: 'Gasto' }, { value: 'income', label: 'Ingreso' }], c ? c.kind : 'expense'))}
        <div class="field"><label>Icono</label><div id="cat-emoji-grid" class="cat-grid">${CAT_ICON_KEYS.map(k => `<button type="button" class="cat-opt ${curIcon === k ? 'active' : ''}" data-icon="${k}" onclick="App.pickEmoji('${k}')"><span class="emoji" style="color:var(--ink)">${catIcon(k, 22)}</span></button>`).join('')}</div></div>
        <input type="hidden" id="cat-emoji" value="${C.esc(curIcon)}">
        <div class="form-actions">
          ${c ? `<button type="button" class="btn btn-danger" onclick="App.deleteCategory('${c.id}')">${icon('trash')} Borrar</button>` : ''}
          <button type="submit" class="btn btn-primary">Guardar</button>
        </div>
      </form>`);
  }
  function pickEmoji(e) {
    const key = EMOJI_TO_ICON[e] || (CAT_ICON_PATHS[e] ? e : 'box');
    const inp = $('#cat-emoji');
    if (inp) inp.value = key;
    $$('#cat-emoji-grid .cat-opt').forEach(b => b.classList.toggle('active', b.getAttribute('data-icon') === key));
  }
  async function saveCategory(ev) {
    ev.preventDefault();
    const name = $('#cat-name').value.trim();
    if (!name) { toast('Ponle un nombre', 'error'); return; }
    const kind = $('#cat-kind').value;
    const iconKey = $('#cat-emoji').value || 'box';
    if (catEdit) {
      const c = state.categories.find(x => x.id === catEdit);
      if (c) Object.assign(c, { name, kind, icon: iconKey, emoji: '' });
    } else {
      const palette = ['#10b981','#3b82f6','#8b5cf6','#f59e0b','#ef4444','#ec4899','#14b8a6','#6366f1'];
      state.categories.push({ id: C.randomId('cat'), name, kind, icon: iconKey, emoji: '', color: palette[state.categories.length % palette.length] });
    }
    await persist();
    if (screen === 'settings') {
      closeModal(); catEdit = null; ui.settingsEditId = null;
      ui.settingsCatKind = kind;
      ui.settingsSection = 'categories';
      toast('Categoría guardada', 'success');
      renderApp(); window.scrollTo(0, 0); return;
    }
    closeModal(); toast('Categoría guardada', 'success'); renderApp();
  }
  async function deleteCategory(id) {
    const c = state.categories.find(x => x.id === id);
    if (!c) return;
    const fallback = c.kind === 'income' ? 'cat_other_income' : 'cat_other';
    if (id === fallback) { toast('La categoría «Otros» no se puede borrar', 'error'); return; }
    const used = state.transactions.filter(t => t.categoryId === id).length;
    const ok = await confirmDialog('Borrar categoría', `Se borrará «${c.name}»${used ? ` y sus ${used} movimiento(s) pasarán a «Otros»` : ''}.`, 'Borrar', true);
    if (!ok) return;
    state.categories = state.categories.filter(x => x.id !== id);
    state.transactions.forEach(t => { if (t.categoryId === id) t.categoryId = fallback; });
    state.budgets = state.budgets.filter(b => b.categoryId !== id);
    state.rules = state.rules.filter(r => r.categoryId !== id);
    await persist(); closeModal();
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'categories'; }
    toast('Categoría borrada'); renderApp();
    if (screen === 'settings') window.scrollTo(0, 0);
  }

  // ---------- Modal: presupuesto ----------
  let budgetEdit = null;
  function openBudgetModal(id) {
    budgetEdit = id || null;
    const b = id ? state.budgets.find(x => x.id === id) : null;
    const cats = state.categories.filter(c => c.kind === 'expense').map(c => ({ value: c.id, label: I.catName(c) }));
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
    if (!ok) return;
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
    const data = { name, target: C.round2(target), current: C.round2(Math.max(0, current)), deadline: $('#goal-deadline').value || '' };
    if (goalEdit) {
      const g = state.goals.find(x => x.id === goalEdit);
      if (g) {
        const prev = Number(g.current) || 0;
        Object.assign(g, data);
        if (!Array.isArray(g.contributions)) g.contributions = [];
        const diff = C.round2(g.current - prev);
        if (diff !== 0) g.contributions.push({ id: C.randomId('contrib'), amount: diff, date: C.todayISO(), createdAt: new Date().toISOString(), note: 'Ajuste' });
      }
    } else {
      const contributions = C.round2(current) > 0 ? [{ id: C.randomId('contrib'), amount: C.round2(current), date: C.todayISO(), createdAt: new Date().toISOString(), note: 'Saldo inicial' }] : [];
      state.goals.push(Object.assign({ id: C.randomId('goal'), color: '#7a5af8', contributions }, data));
    }
    await persist(); closeModal(); toast('Meta guardada', 'success'); renderApp();
  }
  async function deleteGoal() {
    if (!goalEdit) return;
    const ok = await confirmDialog('Borrar meta', '¿Seguro que quieres borrar esta meta?', 'Borrar', true);
    if (!ok) return;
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
    const amt = C.round2(amount);
    g.current = C.round2((Number(g.current) || 0) + amt);
    if (!Array.isArray(g.contributions)) g.contributions = [];
    g.contributions.push({ id: C.randomId('contrib'), amount: amt, date: C.todayISO(), createdAt: new Date().toISOString() });
    await persist(); closeModal(); toast('Aportación guardada', 'success'); renderApp();
  }

  // ---------- Modal: recurrente ----------
  let recEdit = null;
  function openRecurringModal(id) {
    recEdit = id || null;
    const r = id ? state.recurring.find(x => x.id === id) : null;
    const accs = accountOptions();
    if (!accs.length) { toast('Añade primero una cuenta', 'error'); App.openAccountModal(); return; }
    if (screen === 'settings') {
      ui.settingsEditId = id || null;
      ui.settingsSection = 'recurringedit';
      closeModal(); renderApp(); window.scrollTo(0, 0); return;
    }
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
    await persist();
    if (screen === 'settings') {
      closeModal(); recEdit = null; ui.settingsEditId = null;
      ui.settingsOrgTab = 'recurring'; ui.settingsSection = 'recurring';
    } else closeModal();
    const created = C.generateRecurring(state, C.todayISO());
    if (created > 0) await persist();
    toast(created > 0 ? `Recurrente guardado · ${created} movimiento(s) generado(s)` : 'Recurrente guardado', 'success');
    renderApp();
    if (screen === 'settings') window.scrollTo(0, 0);
  }
  async function deleteRecurring() {
    if (!recEdit) return;
    const ok = await confirmDialog('Borrar recurrente', 'Los movimientos ya generados se conservarán.', 'Borrar', true);
    if (!ok) return;
    state.recurring = state.recurring.filter(r => r.id !== recEdit);
    await persist(); closeModal();
    if (screen === 'settings') { recEdit = null; ui.settingsEditId = null; ui.settingsOrgTab = 'recurring'; ui.settingsSection = 'recurring'; }
    renderApp();
    if (screen === 'settings') window.scrollTo(0, 0);
  }

  // ---------- Modal: regla ----------
  function openRuleModal() {
    if (screen === 'settings') {
      ui.settingsEditId = null;
      ui.settingsSection = 'ruleedit';
      closeModal(); renderApp(); window.scrollTo(0, 0); return;
    }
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
    await persist();
    if (screen === 'settings') {
      closeModal(); ui.settingsEditId = null;
      ui.settingsOrgTab = 'rules'; ui.settingsSection = 'recurring';
    } else closeModal();
    toast('Regla creada', 'success'); renderApp();
    if (screen === 'settings') window.scrollTo(0, 0);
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
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'prefs'; closeModal(); renderApp(); window.scrollTo(0, 0); return; }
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
    if (screen === 'settings') {
      ui.settingsEditId = null; ui.settingsSection = 'pin';
      closeModal(); renderApp(); window.scrollTo(0, 0); return;
    }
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
      const onSettings = screen === 'settings';
      if (onSettings) { ui.settingsEditId = null; ui.settingsSection = 'security'; }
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
        if (onSettings) window.scrollTo(0, 0);
      } else {
        closeModal(); toast('PIN actualizado', 'success');
        renderApp();
        if (onSettings) window.scrollTo(0, 0);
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
    if (screen === 'settings') {
      ui.settingsEditId = null; ui.settingsSection = 'bioenable';
      closeModal(); renderApp(); window.scrollTo(0, 0); return;
    }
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
    const onSettings = screen === 'settings';
    closeModal();
    if (onSettings) { ui.settingsEditId = null; ui.settingsSection = 'security'; }
    try {
      await C.biometricEnrollNative(pin, I.tr('Activar acceso biométrico'), I.tr('Confirma tu huella o rostro'), I.tr('Cancelar'));
      toast('Acceso biométrico activado', 'success');
    } catch (e) {
      const msg = (e && e.message) || '';
      if (!/cancel/i.test(msg)) toast('No se pudo activar: ' + msg, 'error');
    }
    renderApp();
    if (onSettings) window.scrollTo(0, 0);
  }

  // ---------- Importar / exportar / copias ----------
  function utf8ToB64(str) {
    return C.bytesToB64(new TextEncoder().encode(str));
  }
  function openImport() {
    const accs = accountOptions();
    if (!accs.length) { toast('Añade primero una cuenta', 'error'); App.openAccountModal(); return; }
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'import'; closeModal(); renderApp(); window.scrollTo(0, 0); return; }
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
      if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'data'; }
      toast(`Importados ${res.imported} movimiento(s)${res.skipped ? ` · ${res.skipped} omitido(s)` : ''}${res.transfersLinked ? ` · ${res.transfersLinked} traspaso(s)` : ''}`, 'success');
      renderApp();
      if (screen === 'settings') window.scrollTo(0, 0);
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
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'backup'; closeModal(); renderApp(); window.scrollTo(0, 0); return; }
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
      if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'data'; }
      toast('Copia guardada en ' + res.path, 'success');
      renderApp();
      if (screen === 'settings') window.scrollTo(0, 0);
    } catch (e) { toast('No se pudo crear la copia: ' + e.message, 'error'); }
  }
  function openRestore() {
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'restore'; closeModal(); renderApp(); window.scrollTo(0, 0); return; }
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
      if (!ok) return;
      state = restored;
      C.generateRecurring(state, C.todayISO());
      try { localStorage.setItem('securolocal.theme', (state.settings && state.settings.theme) || 'auto'); } catch (e) {}
      applyTheme();
      await persist(); closeModal();
      toast('Copia restaurada', 'success');
      ui.settingsSection = null; ui.settingsEditId = null;
      screen = 'home'; renderApp();
    } catch (e) { toast(e.message || 'No se pudo restaurar', 'error'); }
  }

  // ---------- Banco: configuración ----------
  function bankCreds() {
    const b = state.bank || {};
    return { appId: (b.appId || '').trim(), privateKeyPem: b.privateKeyPem || '' };
  }
  function openBankConfig() {
    if (screen === 'settings') { ui.settingsEditId = null; ui.bankFocus = null; ui.settingsSection = 'bankconfig'; closeModal(); renderApp(); window.scrollTo(0, 0); return; }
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
    await persist(); closeModal();
    if (screen === 'settings') { ui.settingsEditId = null; ui.settingsSection = 'bancos'; }
    toast('Credenciales guardadas', 'success'); renderApp();
    if (screen === 'settings') window.scrollTo(0, 0);
  }

  // ---------- Banco: conectar / callback / sync ----------
  const COUNTRIES = [
    ['ES', 'España'], ['PT', 'Portugal'], ['FR', 'Francia'], ['DE', 'Alemania'], ['IT', 'Italia'],
    ['NL', 'Países Bajos'], ['BE', 'Bélgica'], ['IE', 'Irlanda'], ['AT', 'Austria'], ['FI', 'Finlandia'],
    ['SE', 'Suecia'], ['DK', 'Dinamarca'], ['NO', 'Noruega'], ['PL', 'Polonia'], ['CZ', 'Chequia'], ['GR', 'Grecia']
  ];
  function openConnectBank() {
    const b = state.bank || {};
    if (screen === 'settings') { ui.settingsEditId = null; ui.bankFocus = null; ui.settingsSection = 'connectbank'; closeModal(); renderApp(); window.scrollTo(0, 0); return; }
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
    box.innerHTML = `<div class="move-empty"><span class="sync-spinner" style="border-color:var(--grip);border-top-color:var(--primary)"></span><br>Consultando bancos de ${C.esc((COUNTRIES.find(c => c[0] === country) || ['', country])[1])}…</div>`;
    try {
      const list = await C.ebListAspsps(bankCreds(), country);
      if (!list.length) { box.innerHTML = `<div class="move-empty">No hay bancos disponibles para este país.</div>`; return; }
      box.innerHTML = `<div class="settings-section-title" style="margin-top:4px">${I.tr('Bancos disponibles')}</div>
        <div class="settings-search-row">${icon('search')}<input id="bank-search" placeholder="${I.tr('Buscar banco…')}" oninput="App.filterBanks(this.value)"></div>
        <div style="max-height:44vh;overflow-y:auto" id="bank-items">${list.map((bk, i) => bankItemHtml(bk, i)).join('')}</div>
        <p class="hint" style="margin-top:10px">Al pulsar un banco se abrirá su página de autorización en el navegador. Al terminar, volverás a esta app. En modo restringido solo aparecen las cuentas que hayas vinculado en el panel de Enable Banking.</p>`;
      App._banks = list;
    } catch (e) {
      box.innerHTML = `<div class="hint-box danger">No se pudo conectar con Enable Banking: ${C.esc(e.message)}</div><button class="btn btn-block" style="margin-top:10px" onclick="App.openBankConfig()">Revisar credenciales</button>`;
    }
  }
  function bankItemHtml(bk, i) {
    return `<button class="bank-result-row" onclick="App.startBankAuth(${i})">
      <span class="settings-row-ico">${icon('bank')}</span>
      <span class="settings-row-main"><span class="settings-row-title">${C.esc(bk.name)}</span><span class="settings-row-sub">${C.esc(bk.country)}${bk.maxConsentDays ? ' · consentimiento ' + Math.round(bk.maxConsentDays / 86400) + ' días' : ''}</span></span>
      <span class="settings-row-chevron">${icon('chevron')}</span>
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
        <div class="sync-spinner" style="border-color:var(--grip);border-top-color:var(--primary);width:28px;height:28px;margin-bottom:14px"></div>
        <p id="sync-text" style="font-size:14px;font-weight:600">${C.esc(text || 'Sincronizando…')}</p>
        <p class="hint" style="margin-top:8px">Esto puede tardar unos segundos según el banco.</p>
      </div>`);
  }
  function setSyncText(t) { const el = $('#sync-text'); if (el) el.textContent = I.tr(t); }
  async function runSync(conn, initialDays) {
    if (screen === 'settings') ui.bankFocus = null;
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
      if (screen === 'settings' && ui.settingsSection === 'connectbank') { ui.settingsSection = 'bancos'; ui.settingsEditId = null; }
      if (screen !== 'settings' && screen !== 'home') screen = 'home';
      renderApp();
      if (screen === 'settings') window.scrollTo(0, 0);
    } catch (e) {
      closeModal();
      toast('Error de sincronización: ' + e.message, 'error');
      renderApp();
    }
  }
  async function syncConnection(id) {
    const conn = (state.bank.connections || []).find(c => c.id === id);
    if (!conn) return;
    if (screen === 'settings') ui.bankFocus = null;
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
          onProgress: (t) => setSyncText(`${conn.aspspName || 'Banco'}: ${I.tr(t)}`)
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
            onStatus: (t) => setSyncText('Trade Republic: ' + I.tr(t)),
            onProgress: (t) => setSyncText('Trade Republic: ' + I.tr(t))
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
    if (screen === 'settings' && ui.bankFocus) ui.bankFocus = null;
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
    shiftMonth(d) { ui.month = shiftMonth(ui.month, d); renderApp(); }, clearSearch, openAccountFilterModal, pickAccountFilter, collapseGroups,
    shiftBudgetMonth(d) { ui.budgetMonth = shiftMonth(ui.budgetMonth, d); renderApp(); },
    onSearch(v) { ui.search = v; const c = $('#move-search-clear'); if (c) c.classList.toggle('hidden', !v); updateTxList(); },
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
    openCurrency, saveCurrency, openChangePin, saveNewPin, openSettingsSection, closeSettingsSection, openSettingsEdit, setSettingsCatKind, setSettingsOrgTab, toggleBankFocus, collapseBankFocus, setTheme,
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
    shiftInvMonth, setInvFilter, setInvTab, openInvestmentMonthModal, togglePosition, collapsePosition, toggleGoal, collapseGoal
  };
  window.App = App;
  // alias para los botones con onclick="App.closeModal()"
  App.closeModal = function () {
    if (modalType === 'bankWait') { cancelBankFlow(); return; }
    closeModal();
  };

  // ---------- arranque ----------
  function boot() {
    applyTheme();
    try {
      const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
      if (mq && mq.addEventListener) mq.addEventListener('change', () => applyTheme());
      else if (mq && mq.addListener) mq.addListener(() => applyTheme());
    } catch (e) {}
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
