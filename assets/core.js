/* Securo Local - núcleo: cifrado, estado, finanzas, importación y Enable Banking */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SecuroCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VAULT_KEY = 'securolocal.vault.v1';
  const PENDING_AUTH_KEY = 'securolocal.pendingAuth.v1';
  const KDF_ITERATIONS = 250000;
  const EB_API = 'https://api.enablebanking.com';

  // ---------- utilidades ----------
  function getCrypto() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle) return globalThis.crypto;
    if (typeof crypto !== 'undefined' && crypto.subtle) return crypto;
    throw new Error('WebCrypto no disponible');
  }
  function te() { return new TextEncoder(); }
  function td() { return new TextDecoder(); }
  function bytesToB64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesToB64Url(bytes) {
    return bytesToB64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function strToB64Url(s) {
    return bytesToB64Url(te().encode(s));
  }
  function randomBytes(n) {
    const b = new Uint8Array(n);
    getCrypto().getRandomValues(b);
    return b;
  }
  function randomId(prefix) {
    const b = randomBytes(8);
    let s = '';
    for (let i = 0; i < b.length; i++) s += b[i].toString(16).padStart(2, '0');
    return (prefix || 'id') + '_' + Date.now().toString(36) + s;
  }
  function uuid() {
    const c = getCrypto();
    if (c.randomUUID) return c.randomUUID();
    const b = randomBytes(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  }
  async function sha256Hex(str) {
    const buf = await getCrypto().subtle.digest('SHA-256', te().encode(String(str)));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function todayISO(d) {
    const x = d ? new Date(d) : new Date();
    const y = x.getFullYear(), m = String(x.getMonth() + 1).padStart(2, '0'), day = String(x.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  function monthOf(dateStr) { return String(dateStr || '').slice(0, 7); }
  function addDaysISO(dateStr, days) {
    const d = new Date(dateStr + 'T12:00:00');
    d.setDate(d.getDate() + days);
    return todayISO(d);
  }
  function addMonthsISO(dateStr, months) {
    const d = new Date(dateStr + 'T12:00:00');
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + months);
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    return todayISO(d);
  }
  function parseAmount(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    let s = String(v == null ? '' : v).trim().replace(/\s/g, '').replace(/[€$£]/g, '');
    if (!s) return 0;
    const hasDot = s.includes('.'), hasComma = s.includes(',');
    if (hasDot && hasComma) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (hasComma) {
      const parts = s.split(',');
      if (parts.length > 2 || parts[parts.length - 1].length === 3) s = s.replace(/,/g, '');
      else s = s.replace(',', '.');
    } else if (hasDot && /^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      // Formato español de miles: 200.000 -> 200000
      s = s.replace(/\./g, '');
    }
    s = s.replace(/[^0-9.+-]/g, '');
    const n = parseFloat(s);
    return isFinite(n) ? n : 0;
  }
  function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }

  // ---------- cifrado ----------
  async function deriveKey(pin, saltB64, iterations) {
    const subtle = getCrypto().subtle;
    const baseKey = await subtle.importKey('raw', te().encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
    return subtle.deriveKey(
      { name: 'PBKDF2', salt: b64ToBytes(saltB64), iterations: iterations || KDF_ITERATIONS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }
  async function encryptJSON(obj, key) {
    const iv = randomBytes(12);
    const ct = await getCrypto().subtle.encrypt({ name: 'AES-GCM', iv }, key, te().encode(JSON.stringify(obj)));
    return { iv: bytesToB64(iv), ct: bytesToB64(new Uint8Array(ct)) };
  }
  async function decryptJSON(payload, key) {
    const pt = await getCrypto().subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBytes(payload.iv) }, key, b64ToBytes(payload.ct)
    );
    return JSON.parse(td().decode(pt));
  }
  function loadVaultRaw() {
    try {
      const raw = localStorage.getItem(VAULT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveVaultRaw(vault) { localStorage.setItem(VAULT_KEY, JSON.stringify(vault)); }
  function vaultExists() { return !!loadVaultRaw(); }
  async function createVault(pin, state) {
    const salt = bytesToB64(randomBytes(16));
    const key = await deriveKey(pin, salt, KDF_ITERATIONS);
    const enc = await encryptJSON(state, key);
    const vault = { v: 1, kdf: 'PBKDF2-SHA256', iterations: KDF_ITERATIONS, salt, iv: enc.iv, ct: enc.ct, updatedAt: Date.now() };
    saveVaultRaw(vault);
    return { vault, key };
  }
  async function unlockVault(pin) {
    const vault = loadVaultRaw();
    if (!vault) throw new Error('No hay bóveda');
    const key = await deriveKey(pin, vault.salt, vault.iterations);
    let state;
    try { state = await decryptJSON(vault, key); }
    catch (e) { const err = new Error('PIN incorrecto'); err.code = 'BAD_PIN'; throw err; }
    return { vault, key, state };
  }
  async function writeVault(state, key) {
    const vault = loadVaultRaw();
    if (!vault) throw new Error('No hay bóveda');
    const enc = await encryptJSON(state, key);
    vault.iv = enc.iv;
    vault.ct = enc.ct;
    vault.updatedAt = Date.now();
    saveVaultRaw(vault);
    return vault;
  }
  async function changePin(state, newPin) {
    const salt = bytesToB64(randomBytes(16));
    const key = await deriveKey(newPin, salt, KDF_ITERATIONS);
    const enc = await encryptJSON(state, key);
    const vault = { v: 1, kdf: 'PBKDF2-SHA256', iterations: KDF_ITERATIONS, salt, iv: enc.iv, ct: enc.ct, updatedAt: Date.now() };
    saveVaultRaw(vault);
    return { vault, key };
  }
  async function makeBackup(state, password) {
    const salt = bytesToB64(randomBytes(16));
    const key = await deriveKey(password, salt, KDF_ITERATIONS);
    const enc = await encryptJSON(state, key);
    return JSON.stringify({
      format: 'securolocal-backup-v1', createdAt: new Date().toISOString(),
      kdf: 'PBKDF2-SHA256', iterations: KDF_ITERATIONS, salt, iv: enc.iv, ct: enc.ct
    }, null, 1);
  }
  async function readBackup(text, password) {
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('Archivo de copia no válido'); }
    if (!data || data.format !== 'securolocal-backup-v1') throw new Error('Formato de copia no reconocido');
    const key = await deriveKey(password, data.salt, data.iterations || KDF_ITERATIONS);
    try {
      const state = await decryptJSON(data, key);
      return normalizeState(state);
    } catch (e) { throw new Error('Contraseña incorrecta o copia dañada'); }
  }

  // ---------- estado y datos por defecto ----------
  const ACCOUNT_TYPES = {
    checking: 'Cuenta corriente', savings: 'Ahorro', credit_card: 'Tarjeta de crédito',
    cash: 'Efectivo', investment: 'Inversión'
  };
  const FREQUENCIES = { monthly: 'Mensual', weekly: 'Semanal', yearly: 'Anual' };
  const CURRENCIES = ['EUR', 'USD', 'GBP', 'BRL', 'CHF', 'MXN', 'ARS', 'COP', 'CLP', 'PEN'];

  function defaultCategories() {
    const e = (id, name, emoji, color, kind) => ({ id, name, emoji, color, kind: kind || 'expense' });
    return [
      e('cat_food', 'Alimentación', '🛒', '#10b981'),
      e('cat_transport', 'Transporte', '🚗', '#3b82f6'),
      e('cat_housing', 'Vivienda', '🏠', '#8b5cf6'),
      e('cat_utilities', 'Suministros', '💡', '#f59e0b'),
      e('cat_restaurants', 'Restaurantes', '🍽️', '#ef4444'),
      e('cat_shopping', 'Compras', '🛍️', '#ec4899'),
      e('cat_health', 'Salud', '💊', '#14b8a6'),
      e('cat_leisure', 'Ocio', '🎬', '#6366f1'),
      e('cat_subscriptions', 'Suscripciones', '📱', '#a855f7'),
      e('cat_education', 'Educación', '📚', '#0ea5e9'),
      e('cat_travel', 'Viajes', '✈️', '#f97316'),
      e('cat_other', 'Otros gastos', '📦', '#64748b'),
      e('cat_salary', 'Nómina', '💼', '#16a34a', 'income'),
      e('cat_investment', 'Inversiones', '📈', '#0d9488', 'income'),
      e('cat_other_income', 'Otros ingresos', '💰', '#65a30d', 'income')
    ];
  }
  function defaultState() {
    return {
      version: 1,
      settings: { currency: 'EUR', locale: 'es-ES', language: 'es', theme: 'auto', name: '', createdAt: new Date().toISOString() },
      accounts: [], categories: defaultCategories(), transactions: [], budgets: [], goals: [],
      recurring: [], rules: [],
      dailyBudget: null,
      investments: { positions: [], lastSyncAt: null, source: 'trade_republic', trTrades: [], trOpenOrders: [], trChart: null, trPerf1m: null, trLedgerComplete: false },
      tradeRepublic: { phone: '', pin: '', cookies: {}, connected: false, lastSyncAt: null, securitiesAccountNumber: '' },
      bank: { appId: '', privateKeyPem: '', connections: [] },
      meta: {}
    };
  }
  function validCurrency(code) {
    if (typeof code !== 'string') return false;
    const c = code.trim().toUpperCase();
    return /^[A-Z]{3}$/.test(c) && c !== 'XXX' && c !== 'XTS' && c !== 'XAU' && c !== 'XAG';
  }
  function safeCurrency(code, fallback) {
    if (validCurrency(code)) return code.trim().toUpperCase();
    if (validCurrency(fallback)) return fallback.trim().toUpperCase();
    return 'EUR';
  }
  function normalizeState(s) {
    const d = defaultState();
    const out = Object.assign(d, s || {});
    out.settings = Object.assign(d.settings, out.settings || {});
    out.bank = Object.assign({ appId: '', privateKeyPem: '', connections: [] }, out.bank || {});
    out.investments = Object.assign({ positions: [], lastSyncAt: null, source: 'trade_republic', trTrades: [], trOpenOrders: [], trChart: null, trPerf1m: null, trLedgerComplete: false }, out.investments || {});
    if (!Array.isArray(out.investments.positions)) out.investments.positions = [];
    if (!Array.isArray(out.investments.trTrades)) out.investments.trTrades = [];
    if (!Array.isArray(out.investments.trOpenOrders)) out.investments.trOpenOrders = [];
    if (out.investments.trChart && typeof out.investments.trChart !== 'object') out.investments.trChart = null;
    if (out.investments.trPerf1m && typeof out.investments.trPerf1m !== 'object') out.investments.trPerf1m = null;
    if (typeof out.investments.trLedgerComplete !== 'boolean') out.investments.trLedgerComplete = false;
    out.tradeRepublic = Object.assign({ phone: '', pin: '', cookies: {}, connected: false, lastSyncAt: null, securitiesAccountNumber: '' }, out.tradeRepublic || {});
    if (!out.tradeRepublic.cookies || typeof out.tradeRepublic.cookies !== 'object') out.tradeRepublic.cookies = {};
    ['accounts', 'categories', 'transactions', 'budgets', 'goals', 'recurring', 'rules'].forEach(k => {
      if (!Array.isArray(out[k])) out[k] = [];
    });
    if (!Array.isArray(out.bank.connections)) out.bank.connections = [];
    if (!out.categories.length) out.categories = defaultCategories();
    out.meta = out.meta || {};
    if (!Array.isArray(out.meta.logs)) out.meta.logs = [];
    // Repara monedas ausentes o marcadores ISO como "XXX" que algunos bancos devuelven.
    out.settings.currency = safeCurrency(out.settings.currency, 'EUR');
    // Migración: separar bien Inversiones (compras, gasto) de Inversiones (ingreso).
    const invExpCat = out.categories.find(c => c && c.id === 'cat_investment_expense');
    if (invExpCat) {
      invExpCat.name = 'Inversiones (compras)';
      invExpCat.kind = 'expense';
    }
    for (const tx of out.transactions) {
      if (tx && tx.type === 'income' && tx.categoryId === 'cat_investment_expense') tx.categoryId = 'cat_investment';
    }
    out.settings.language = out.settings.language === 'en' ? 'en' : 'es';
    out.settings.theme = ['auto', 'light', 'dark'].includes(out.settings.theme) ? out.settings.theme : 'auto';
    for (const a of out.accounts) a.currency = safeCurrency(a.currency, out.settings.currency);
    for (const tx of out.transactions) {
      const acc = out.accounts.find(a => a.id === tx.accountId);
      tx.currency = safeCurrency(tx.currency, (acc && acc.currency) || out.settings.currency);
    }
    // Mantén al día las reglas automáticas de Trade Republic en estados ya existentes.
    if (out.tradeRepublic.phone && out.tradeRepublic.pin && out.rules.some(r => r && r.auto && r.source === 'trade_republic')) {
      ensureTradeRepublicRules(out);
    }
    // Extrae el remitente de Bizums antiguos si el concepto lo incluye y no había payee.
    for (const tx of out.transactions) {
      if (!tx.payee && tx.note) {
        const sender = extractPayeeFromText(tx.note);
        if (sender) tx.payee = sender;
      }
    }
    // Recalcula el importe de los traspasos asociados ya guardados (máx. entrada/salida).
    for (const g of out.transactions.filter(t => t.isGroup)) recomputeGroup(out, g.id);
    // Presupuesto diario estilo Buckwheat
    if (out.dailyBudget && typeof out.dailyBudget === 'object') {
      const db = out.dailyBudget;
      const okDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !isNaN(new Date(v + 'T12:00:00').getTime());
      const amount = Number(db.amount);
      if (okDate(db.startDate) && okDate(db.endDate) && db.endDate >= db.startDate && isFinite(amount) && amount > 0) {
        db.amount = round2(amount);
        delete db.method;
        delete db.dailyBudget;
        delete db.lastChangeDate;
      } else out.dailyBudget = null;
    } else out.dailyBudget = null;
    return out;
  }

  // ---------- finanzas ----------
  function txEffectOnAccount(tx, accountId) {
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') return tx.accountId === accountId ? amt : 0;
    if (tx.type === 'expense') return tx.accountId === accountId ? -amt : 0;
    if (tx.type === 'transfer') {
      let v = 0;
      if (tx.accountId === accountId) v -= amt;
      if (tx.toAccountId === accountId) v += amt;
      return v;
    }
    return 0;
  }
  function computeAccountBalance(state, account) {
    let bal = Number(account.initialBalance) || 0;
    for (const tx of state.transactions) bal += txEffectOnAccount(tx, account.id);
    return round2(bal);
  }
  function activeAccounts(state) { return state.accounts.filter(a => !a.archived); }
  function totalBalance(state) {
    return round2(activeAccounts(state).reduce((s, a) => s + computeAccountBalance(state, a), 0));
  }
  function monthTransactions(state, ym) {
    return state.transactions.filter(tx => monthOf(tx.date) === ym);
  }
  function isInvestmentTx(state, tx) {
    if (!tx) return false;
    const cid = tx.categoryId;
    if (cid === 'cat_investment' || cid === 'cat_investment_expense') return true;
    const c = (state.categories || []).find(x => x.id === cid);
    return !!(c && /^(inversiones|investments)( \(compras\)| purchases)?$/i.test(normText(c.name).trim()));
  }
  function monthSummary(state, ym) {
    let income = 0, expense = 0;
    const byCategory = {};
    for (const tx of monthTransactions(state, ym)) {
      if (isInvestmentTx(state, tx)) continue; // inversiones: fuera de ingresos/gastos corrientes
      const a = Number(tx.amount) || 0;
      if (tx.type === 'income') {
        const cat = state.categories.find(c => c.id === tx.categoryId);
        if (cat && cat.kind === 'expense') {
          // Ingreso asignado a una categoría de gasto (Bizum/reembolso): resta del gasto.
          expense -= a;
          byCategory[cat.id] = (byCategory[cat.id] || 0) - a;
        } else {
          income += a;
        }
      } else if (tx.type === 'expense') {
        expense += a;
        const cid = tx.categoryId || 'cat_other';
        byCategory[cid] = (byCategory[cid] || 0) + a;
      }
    }
    for (const k of Object.keys(byCategory)) byCategory[k] = round2(byCategory[k]);
    return { income: round2(income), expense: round2(expense), net: round2(income - expense), byCategory };
  }
  function budgetStatus(state, ym) {
    const sum = monthSummary(state, ym);
    return state.budgets.map(b => {
      const spent = round2(sum.byCategory[b.categoryId] || 0);
      const limit = round2(Number(b.amount) || 0);
      return { ...b, spent, limit, remaining: round2(limit - spent), pct: limit > 0 ? Math.max(0, Math.min(999, (spent / limit) * 100)) : 0 };
    });
  }
  function goalInfo(goal) {
    const target = Number(goal.target) || 0;
    const current = Number(goal.current) || 0;
    const remaining = Math.max(0, round2(target - current));
    const pct = target > 0 ? Math.min(100, (current / target) * 100) : 0;
    let monthsLeft = null, monthlyNeeded = null;
    if (goal.deadline) {
      const now = new Date(todayISO() + 'T12:00:00');
      const dl = new Date(goal.deadline + 'T12:00:00');
      monthsLeft = Math.max(0, (dl.getFullYear() - now.getFullYear()) * 12 + (dl.getMonth() - now.getMonth()));
      monthlyNeeded = monthsLeft > 0 ? round2(remaining / monthsLeft) : remaining;
    }
    return { ...goal, remaining, pct, monthsLeft, monthlyNeeded };
  }
  function nextDateFor(dateStr, freq) {
    if (freq === 'weekly') return addDaysISO(dateStr, 7);
    if (freq === 'yearly') return addMonthsISO(dateStr, 12);
    return addMonthsISO(dateStr, 1);
  }
  function generateRecurring(state, today) {
    const todayStr = today || todayISO();
    let created = 0;
    const existingKeys = new Set(state.transactions.filter(t => t.recurringKey).map(t => t.recurringKey));
    for (const r of state.recurring) {
      if (!r.active || !r.nextDate) continue;
      let guard = 0;
      while (r.nextDate <= todayStr && guard < 60) {
        const key = `${r.id}|${r.nextDate}`;
        if (!existingKeys.has(key)) {
          state.transactions.push({
            id: randomId('tx'), date: r.nextDate, accountId: r.accountId, type: r.type,
            amount: round2(Math.abs(Number(r.amount) || 0)), currency: state.settings.currency,
            categoryId: r.categoryId || null, payee: r.payee || r.description || '',
            note: r.description || '', recurringId: r.id, recurringKey: key,
            createdAt: new Date().toISOString()
          });
          existingKeys.add(key);
          created++;
        }
        r.nextDate = nextDateFor(r.nextDate, r.frequency || 'monthly');
        guard++;
      }
    }
    return created;
  }
  function normText(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  const BUILTIN_RULES = [
    [/mercadona|carrefour|lidl|alcampo|eroski|consum|hipercor|supermerc|dia |ahorramas|compra/i, 'cat_food'],
    [/renfe|metro|emt |uber(?! eats)|cabify|taxi|gasolina|repsol|cepsa|parking|peaje|autobus|alsa/i, 'cat_transport'],
    [/alquiler|hipoteca|comunidad de propietarios/i, 'cat_housing'],
    [/iberdrola|endesa|naturgy|holaluz|canal de isabel|aguas|movistar|vodafone|orange|digi|fibra|internet|gas natural/i, 'cat_utilities'],
    [/netflix|spotify|hbo|disney|prime video|suscrip|icloud|google one|chatgpt|openai/i, 'cat_subscriptions'],
    [/restaurante|bar |cafeter|glovo|deliveroo|uber eats|just eat|mcdonald|burger|telepizza/i, 'cat_restaurants'],
    [/farmacia|medico|clinica|salud|sanitas|adeslas|dentista|hospital/i, 'cat_health'],
    [/amazon|zalando|el corte ingles|aliexpress|shein|tienda|compra online/i, 'cat_shopping'],
    [/nomina|sueldo|salario|paga extra/i, 'cat_salary'],
    [/interes|dividendo|rentabilidad|inversion/i, 'cat_investment']
  ];
  function ruleMatches(r, description, payee) {
    if (!r || !r.value || !r.categoryId) return false;
    const needle = normText(r.value).trim();
    if (!needle) return false;
    const test = (raw) => {
      const hay = normText(raw || '').trim();
      if (!hay) return false;
      return r.match === 'equals' ? hay === needle : hay.includes(needle);
    };
    if (r.field === 'payee') return test(payee);
    // "Descripción" busca en la descripción/nota y también en el beneficiario/concepto,
    // pero comparando cada campo por separado (así "es igual a" funciona con ambos).
    return test(description) || test(payee);
  }
  function investCategoryForType(state, catId, txType) {
    if (catId !== 'cat_investment' && catId !== 'cat_investment_expense') return catId;
    if (txType === 'income') {
      if (catId === 'cat_investment_expense' && state.categories.some(c => c.id === 'cat_investment')) return 'cat_investment';
      return catId;
    }
    if (txType === 'expense') {
      if (catId === 'cat_investment') {
        let exp = state.categories.find(c => c.id === 'cat_investment_expense');
        if (!exp) {
          exp = { id: 'cat_investment_expense', name: 'Inversiones (compras)', emoji: '📈', color: '#4f46e5', kind: 'expense' };
          state.categories.push(exp);
        }
        return exp.id;
      }
    }
    return catId;
  }
  function applyRulesToTransactions(state) {
    let changed = 0;
    for (const tx of state.transactions || []) {
      if (!tx || tx.isGroup || tx.type === 'transfer') continue;
      for (const r of state.rules || []) {
        if (!ruleMatches(r, tx.note || '', tx.payee || '')) continue;
        const cat = state.categories.find(c => c.id === r.categoryId);
        if (!cat) continue;
        const target = investCategoryForType(state, cat.id, tx.type);
        if (tx.categoryId !== target) { tx.categoryId = target; changed++; }
        break;
      }
    }
    return changed;
  }
  function investmentTxKind(state, tx) {
    if (!isInvestmentTx(state, tx)) return null;
    const hay = normText(`${tx.payee || ''} ${tx.note || ''}`);
    if (/zins|interes|dividend/.test(hay)) return 'interest';
    if (tx.type === 'expense') return 'purchase';
    if (tx.type === 'income') return 'sale';
    return null;
  }
  function investmentTransactions(state) {
    return (state.transactions || [])
      .filter(tx => tx && !tx.isGroup && isInvestmentTx(state, tx))
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }
  function investmentMonthSummary(state, ym) {
    const month = ym || todayISO().slice(0, 7);
    let invested = 0, sold = 0, interest = 0, countInvested = 0, countReturned = 0;
    for (const tx of state.transactions || []) {
      if (!tx || tx.isGroup || monthOf(tx.date) !== month) continue;
      if (!isInvestmentTx(state, tx)) continue;
      const amt = Math.abs(Number(tx.amount) || 0);
      if (tx.type === 'expense') { invested += amt; countInvested++; }
      else if (tx.type === 'income') {
        const kind = investmentTxKind(state, tx);
        if (kind === 'interest') interest += amt; else sold += amt;
        countReturned++;
      }
    }
    invested = round2(invested); sold = round2(sold); interest = round2(interest);
    const returned = round2(sold + interest);
    const netInvested = round2(invested - sold);
    return { month, invested, sold, interest, returned, netInvested, net: netInvested, countInvested, countReturned };
  }
  function trLedgerForMonth(trades, ym) {
    const list = (Array.isArray(trades) ? trades : []).filter(t => t && t.isin && Number(t.quantity) > 0);
    const sorted = list.slice().sort((a, b) =>
      String(a.date || '').localeCompare(String(b.date || '')) ||
      String(a.timestamp || '').localeCompare(String(b.timestamp || '')) ||
      String(a.id || '').localeCompare(String(b.id || ''))
    );
    let units = 0, cost = 0, realized = 0, saleProceeds = 0, costSold = 0;
    let sellsCount = 0, buysCount = 0, sells = 0, buys = 0, costKnown = true;
    for (const t of sorted) {
      const q = Number(t.quantity) || 0, p = Number(t.price) || 0, f = Number(t.fee) || 0, amt = Number(t.amount) || 0;
      if (q <= 0) continue;
      if (t.side === 'buy') {
        const c = (q * p + f) || amt;
        units += q; cost += c;
        if (ym && monthOf(t.date) === ym) { buys += amt || c; buysCount++; }
      } else if (t.side === 'sell') {
        if (q > units + 0.000001) costKnown = false;
        const soldQty = units > 0 ? Math.min(q, units) : q;
        const avg = units > 0 ? cost / units : 0;
        const c = avg * soldQty;
        const proceeds = amt || Math.max(0, q * p - f);
        if (ym && monthOf(t.date) === ym) {
          realized += proceeds - c; saleProceeds += proceeds; costSold += c; sellsCount++; sells += proceeds;
        }
        units = Math.max(0, units - soldQty); cost -= c;
        if (cost < 0 && cost > -0.01) cost = 0;
      }
    }
    return {
      realized: round2(realized), saleProceeds: round2(saleProceeds), costSold: round2(costSold),
      sellsCount, buysCount, buys: round2(buys), sells: round2(sells), hasTrades: list.length > 0, costKnown
    };
  }
  function trParseMaybeNum(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const n = Number(String(v).replace(',', '.'));
    if (isFinite(n)) return n;
    const g = trParseGermanNumber(v);
    return isFinite(g) ? g : null;
  }
  function trNormalizeChartPoints(points) {
    const out = [];
    for (const p of Array.isArray(points) ? points : []) {
      if (!p || typeof p !== 'object') continue;
      let t = p.timestamp ?? p.t ?? p.time ?? p.date;
      if (typeof t === 'string') t = /^\d+$/.test(t) ? Number(t) : Date.parse(t);
      if (typeof t !== 'number' || !isFinite(t)) continue;
      if (t < 1e12) t *= 1000;
      const netRaw = p.netValue ?? p.net ?? p.securitiesValue ?? (p.value != null && p.cashBalance == null ? p.value : undefined);
      const net = Number(netRaw);
      if (!isFinite(net)) continue;
      const cash = Number(p.cashBalance ?? p.cash ?? 0);
      const perfRaw = p.performance && typeof p.performance === 'object' ? p.performance : null;
      const perfAbs = perfRaw ? trParseMaybeNum(perfRaw.absoluteValue ?? perfRaw.absolute) : null;
      const perfRel = perfRaw ? trParseMaybeNum(perfRaw.relativeValue ?? perfRaw.relative) : null;
      out.push({ t, net, cash: isFinite(cash) ? cash : 0, perfAbs, perfRel });
    }
    out.sort((a, b) => a.t - b.t);
    const dedup = [];
    for (const p of out) {
      if (dedup.length && dedup[dedup.length - 1].t === p.t) dedup[dedup.length - 1] = p;
      else dedup.push(p);
    }
    return dedup;
  }
  function trChartMonth(state, ym) {
    const chart = state && state.investments && state.investments.trChart;
    const pts = chart && Array.isArray(chart.points) ? chart.points : [];
    if (!pts.length || !ym) return null;
    const first = ym + '-01';
    const next = addMonthsISO(first, 1);
    let start = null, end = null;
    for (const p of pts) {
      if (!p || !isFinite(p.t) || !isFinite(p.net)) continue;
      const d = trBerlinDate(p.t);
      if (d < first) { if (!start || p.t >= start.t) start = p; }
      else if (d < next) { if (!end || p.t >= end.t) end = p; }
    }
    if (!start || !end || end.t <= start.t) return null;
    const perfDelta = (start.perfAbs != null && end.perfAbs != null && isFinite(start.perfAbs) && isFinite(end.perfAbs))
      ? round2(end.perfAbs - start.perfAbs) : null;
    return {
      startNet: Number(start.net), endNet: Number(end.net), startT: start.t, endT: end.t,
      startDate: trBerlinDate(start.t), endDate: trBerlinDate(end.t), perfDelta,
      endPerfAbs: end.perfAbs, endPerfRel: end.perfRel
    };
  }
  function parseTrOpenOrder(o, positions) {
    if (!o || typeof o !== 'object') return null;
    const status = String(o.status ?? o.state ?? '').toLowerCase();
    if (status && /(cancel|expired|rejected|filled|executed|done|completed|closed)/.test(status)) return null;
    const p = o.parameters && typeof o.parameters === 'object' ? o.parameters : {};
    const isin = String(
      o.instrumentId || o.isin || (o.instrument && (o.instrument.isin || o.instrument.instrumentId)) || p.instrumentId || ''
    ).toUpperCase();
    const sideCandidates = [o.side, o.direction, o.orderSide, o.orderDirection, p.type, p.side, o.type, o.orderType]
      .filter(Boolean).map(v => String(v).toLowerCase());
    let side = '';
    for (const c of sideCandidates) {
      if (/sell|verkauf|short/.test(c)) { side = 'sell'; break; }
      if (/buy|kauf|long/.test(c)) { side = 'buy'; break; }
    }
    if (!side) {
      if (o.isSell === true || o.sell === true) side = 'sell';
      else if (o.isSell === false || o.sell === false) side = 'buy';
    }
    if (!side) return null;
    const qty = Number(o.size ?? o.quantity ?? o.units ?? o.amount ?? p.size ?? 0) || 0;
    const priceRaw = o.limit ?? o.limitPrice ?? o.stop ?? o.stopPrice ?? o.triggerPrice ?? o.price ?? p.limit ?? p.stop ?? p.price ?? null;
    let price = typeof priceRaw === 'string' ? trParseGermanNumber(priceRaw) : Number(priceRaw);
    if (!isFinite(price) || price <= 0) price = null;
    const pos = (positions || []).find(x => x && x.isin === isin);
    if (price == null && pos) price = Number(pos.price) || Number(pos.averageBuyIn) || null;
    let estimated = Number(o.estimatedValue ?? o.value ?? o.amountValue ?? 0);
    if (!isFinite(estimated) || estimated <= 0) estimated = qty > 0 && price > 0 ? qty * price : 0;
    return {
      id: String(o.id ?? o.orderId ?? o.uuid ?? ''), isin,
      name: trCleanText(o.name || o.instrumentName || (o.instrument && (o.instrument.name || o.instrument.shortName)) || (pos && pos.name) || isin || 'Trade Republic', 200),
      side, quantity: qty, price: price || 0, estimatedValue: round2(estimated),
      status: String(o.status ?? o.state ?? ''), mode: String(o.mode ?? o.orderType ?? p.mode ?? o.type ?? ''),
      createdAt: o.createdAt ?? o.timestamp ?? o.validUntil ?? null
    };
  }
  function investmentMonthPerformance(state, ym) {
    const month = ym || todayISO().slice(0, 7);
    const summary = investmentMonthSummary(state, month);
    const inv = (state && state.investments) || {};
    const trades = Array.isArray(inv.trTrades) ? inv.trTrades : [];
    const ledger = trLedgerForMonth(trades, month);
    let realized = null;
    if (summary.sold === 0 && ledger.sellsCount === 0) realized = 0;
    else if (ledger.sellsCount > 0 && ledger.costKnown) realized = ledger.realized;
    const chart = trChartMonth(state, month);
    let securitiesPnl = null;
    if (chart) {
      if (chart.perfDelta != null) {
        // Rendimiento absoluto oficial de Trade Republic (incluye dividendos, comisiones e impuestos).
        securitiesPnl = round2(chart.perfDelta - summary.interest);
      } else {
        // Sin campo performance: valor final − valor inicial − compras + ventas.
        securitiesPnl = round2(chart.endNet - chart.startNet - summary.invested + summary.sold);
      }
    }
    const interest = summary.interest;
    let unrealized = null;
    let result;
    if (securitiesPnl != null) {
      result = round2(securitiesPnl + interest);
      if (realized != null) unrealized = round2(securitiesPnl - realized);
    } else {
      result = round2((realized || 0) + interest);
    }
    const openOrders = Array.isArray(inv.trOpenOrders) ? inv.trOpenOrders : [];
    const pendingSells = openOrders.filter(o => o && o.side === 'sell');
    const pendingSellValue = round2(pendingSells.reduce((s, o) => s + (Number(o.estimatedValue) || 0), 0));
    const perf1m = inv.trPerf1m && inv.trPerf1m.absolute != null && isFinite(Number(inv.trPerf1m.absolute))
      ? { absolute: round2(Number(inv.trPerf1m.absolute)), relative: trParseMaybeNum(inv.trPerf1m.relative), at: inv.trPerf1m.at || null }
      : null;
    return {
      month, invested: summary.invested, sold: summary.sold, interest,
      realized, unrealized, securitiesPnl, result,
      chartAvailable: !!chart, hasLedger: ledger.hasTrades, perf1m,
      pendingSellValue, pendingSellCount: pendingSells.length, pendingSells
    };
  }
  const TR_AUTO_RULES = ['Limit-Buy-Order', 'Limit-Sell-Order', 'Stop-Sell-Order', 'Stop-Buy-Order', 'Tilgung', 'Verkaufsorder', 'Kauforder', 'Sparplan ausgeführt', 'Saveback', 'Zinsen', 'Dividende', 'Dividend'];
  function ensureTradeRepublicRules(state) {
    if (!Array.isArray(state.rules)) state.rules = [];
    if (!Array.isArray(state.categories)) state.categories = [];
    let cat = state.categories.find(c => c.id === 'cat_investment_expense');
    if (!cat) {
      cat = state.categories.find(c => c.kind === 'expense' && /^(inversiones|investments)$/i.test(normText(c.name).trim()));
    }
    if (!cat) {
      cat = { id: 'cat_investment_expense', name: 'Inversiones (compras)', emoji: '📈', color: '#4f46e5', kind: 'expense' };
      state.categories.push(cat);
    } else if (cat.id === 'cat_investment_expense') {
      cat.name = 'Inversiones (compras)';
      cat.kind = 'expense';
    }
    let created = 0;
    for (const term of TR_AUTO_RULES) {
      const nterm = normText(term);
      const exists = state.rules.some(r => r && r.field === 'description' && r.match === 'contains' && normText(r.value).trim() === nterm);
      if (exists) continue;
      state.rules.push({
        id: randomId('rule'), field: 'description', match: 'contains',
        value: term, categoryId: cat.id, auto: true, source: 'trade_republic'
      });
      created++;
    }
    return created;
  }
  function autoCategorize(state, description, payee, txType) {
    const hay = normText(`${description || ''} ${payee || ''}`);
    if (!hay.trim()) return null;
    for (const r of state.rules || []) {
      if (!ruleMatches(r, description || '', payee || '')) continue;
      const cat = state.categories.find(c => c.id === r.categoryId);
      if (cat) return investCategoryForType(state, cat.id, txType || 'expense');
    }
    for (const [re, cid] of BUILTIN_RULES) {
      if (re.test(hay)) {
        const cat = state.categories.find(c => c.id === cid);
        if (cat) return cat.id;
      }
    }
    return null;
  }

  // ---------- presupuesto diario estilo Buckwheat ----------
  function dayDiff(a, b) {
    const da = new Date(a + 'T12:00:00').getTime();
    const db = new Date(b + 'T12:00:00').getTime();
    if (!isFinite(da) || !isFinite(db)) return 0;
    return Math.round((db - da) / 86400000);
  }
  function daysInclusive(a, b) {
    if (!a || !b) return 0;
    return Math.max(0, dayDiff(a, b) + 1);
  }
  function netExpenseOfTx(state, tx) {
    if (isInvestmentTx(state, tx)) return 0;
    const amt = Math.abs(Number(tx.amount) || 0);
    if (!amt) return 0;
    if (tx.type === 'expense') return amt;
    if (tx.type === 'income') {
      const cat = state.categories.find(c => c.id === tx.categoryId);
      if (cat && cat.kind === 'expense') return -amt;
    }
    return 0;
  }
  function dailyPeriodData(state, db, today) {
    const todayStr = today || todayISO();
    const txs = (state.transactions || []).filter(t => !t.isGroup && t.date >= db.startDate && t.date <= db.endDate);
    let totalSpent = 0, spentToday = 0;
    const byDay = {};
    const byCategory = {};
    let expenseCount = 0;
    for (const tx of txs) {
      const net = netExpenseOfTx(state, tx);
      if (!net) continue;
      totalSpent += net;
      if (tx.date === todayStr) spentToday += net;
      byDay[tx.date] = (byDay[tx.date] || 0) + net;
      const catId = tx.categoryId || (tx.type === 'income' ? 'cat_other_income' : 'cat_other');
      byCategory[catId] = (byCategory[catId] || 0) + net;
      if (tx.type === 'expense') expenseCount++;
    }
    for (const k of Object.keys(byDay)) byDay[k] = round2(byDay[k]);
    for (const k of Object.keys(byCategory)) byCategory[k] = round2(byCategory[k]);
    return { totalSpent: round2(totalSpent), spentToday: round2(spentToday), byDay, byCategory, expenseCount };
  }
  function dailyBudgetInfo(state, today) {
    const db = state.dailyBudget;
    if (!db) return null;
    const t = today || todayISO();
    const totalDays = Math.max(1, daysInclusive(db.startDate, db.endDate));
    const beforeStart = t < db.startDate;
    const ended = t > db.endDate;
    const elapsedDays = beforeStart ? 0 : Math.min(totalDays, daysInclusive(db.startDate, t));
    const restDays = ended ? 0 : beforeStart ? totalDays : Math.max(0, daysInclusive(t, db.endDate));
    const p = dailyPeriodData(state, db, t);
    const remaining = round2(Number(db.amount) - p.totalSpent);
    const spentToday = (beforeStart || ended) ? 0 : p.spentToday;
    // Tope asignado a hoy = (restante + gastado hoy) / días que quedan incluyendo hoy.
    // Es lo que te tocaba hoy antes de descontar los gastos de hoy.
    const todayBudget = ended ? 0 : Math.max(0, round2((remaining + spentToday) / Math.max(1, restDays)));
    // Disponible hoy nunca es negativo: si te has pasado del tope de hoy, es 0.
    const availableToday = (ended || beforeStart) ? (beforeStart ? todayBudget : 0) : Math.max(0, round2(todayBudget - spentToday));
    // Dinero por día para los días siguientes (mañana en adelante): restante / días restantes sin hoy.
    const daysAfterToday = Math.max(0, restDays - 1);
    const nextDaily = (ended || beforeStart || daysAfterToday <= 0) ? 0 : Math.max(0, round2(remaining / daysAfterToday));
    const daily = availableToday;
    return {
      ...db, today: t, totalDays, elapsedDays, restDays, beforeStart, ended,
      totalSpent: p.totalSpent, spentToday, remaining, todayBudget, dailyBudget: daily,
      availableToday, nextDaily, byDay: p.byDay, byCategory: p.byCategory, expenseCount: p.expenseCount
    };
  }
  function createDailyBudget(state, data, today) {
    const t = today || todayISO();
    const amount = Number(data.amount);
    if (!isFinite(amount) || amount <= 0) throw new Error('El presupuesto debe ser mayor que 0');
    if (!data.startDate || !data.endDate) throw new Error('Indica las fechas del periodo');
    if (data.endDate < data.startDate) throw new Error('La fecha fin no puede ser anterior al inicio');
    state.dailyBudget = {
      amount: round2(amount), startDate: data.startDate, endDate: data.endDate,
      createdAt: new Date().toISOString()
    };
    return dailyBudgetInfo(state, t);
  }
  function updateDailyBudget(state, data, today) {
    return createDailyBudget(state, data, today);
  }
  function syncDailyBudget(state, today) {
    // El cálculo es dinámico; no hace falta recalcular ni guardar nada al cambiar de día.
    return false;
  }
  function recalcDailyBudget(state, mode, today) {
    // Se mantiene por compatibilidad: el reparto ya es automático y continuo.
    return dailyBudgetInfo(state, today);
  }
  function dailyBudgetAnalytics(state, today) {
    const info = dailyBudgetInfo(state, today);
    if (!info) return null;
    const db = state.dailyBudget;
    const days = [];
    const total = Math.max(1, daysInclusive(db.startDate, db.endDate));
    let d = db.startDate;
    for (let i = 0; i < total; i++) {
      days.push({ date: d, spent: round2(info.byDay[d] || 0) });
      d = addDaysISO(d, 1);
    }
    const elapsed = days.filter(x => x.date <= info.today);
    const withSpend = elapsed.filter(x => x.spent > 0);
    let maxDay = null, minDay = null;
    for (const x of elapsed) {
      if (!maxDay || x.spent > maxDay.spent) maxDay = { ...x };
      if (x.spent > 0 && (!minDay || x.spent < minDay.spent)) minDay = { ...x };
    }
    const categories = Object.entries(info.byCategory)
      .filter(([, v]) => v > 0)
      .map(([id, amount]) => ({ id, amount: round2(amount) }))
      .sort((a, b) => b.amount - a.amount);
    return {
      ...info, days, maxDay, minDay, categories,
      elapsedCount: elapsed.length,
      avgPerDay: elapsed.length ? round2(info.totalSpent / elapsed.length) : 0,
      spendDaysCount: withSpend.length
    };
  }

  // ---------- Trade Republic: conector directo no oficial (solo lectura) ----------
  // Protocolo basado en pytr y securo-trade-republic (MIT).
  const TR_HOST = 'https://api.traderepublic.com';
  const TR_WS_URL = 'wss://api.traderepublic.com';
  const TR_USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36';
  const TR_APP_VERSION = '2.2631.13';
  const TR_WS_CONNECT = { locale: 'de', platformId: 'webtrading', platformVersion: 'chrome - 146.0.0.0', clientId: 'app.traderepublic.com', clientVersion: '5582' };
  const TR_ALLOWED = new Set(['cash', 'compactPortfolioByType', 'timelineTransactions', 'timelineActivityLog', 'timelineDetailV2', 'instrument', 'ticker', 'orders']);
  const TR_COOKIE_NAMES = new Set(['tr_session', 'tr_refresh', 'tr_device', 'tr_claims', 'tr_external_id', 'JSESSIONID']);
  const TR_LOGIN_ERRORS = {
    PROCESS_GONE: 'la solicitud de inicio de sesión ha caducado',
    ALREADY_PROCESSED: 'la solicitud fue rechazada o ya se usó',
    NOT_FOUND: 'Trade Republic no conoce esta solicitud',
    TOO_MANY_REQUESTS: 'demasiados intentos; espera antes de reintentar',
    AUTHENTICATION_ERROR: 'teléfono o PIN no aceptados'
  };
  const TR_EVENT_LABELS = {
    CARD_TRANSACTION: 'Pago con tarjeta',
    BANK_TRANSACTION_INCOMING: 'Transferencia recibida',
    BANK_TRANSACTION_OUTGOING: 'Transferencia enviada',
    ORDER_EXECUTED: 'Orden ejecutada',
    TRADING_TRADE_EXECUTED: 'Operación ejecutada',
    TRADING_SAVINGSPLAN_EXECUTED: 'Plan de ahorro ejecutado',
    SAVINGS_PLAN_EXECUTED: 'Plan de ahorro ejecutado',
    INTEREST_PAYOUT: 'Intereses',
    INTEREST_PAYOUT_CREATED: 'Intereses',
    DIVIDEND: 'Dividendo',
    TAX_OPTIMIZATION: 'Optimización fiscal'
  };
  function normalizeTrPhone(raw) {
    let digits = String(raw || '').replace(/[\s()./-]/g, '');
    if (digits.startsWith('00')) digits = '+' + digits.slice(2);
    else if (digits.startsWith('0')) digits = '+49' + digits.slice(1);
    if (!/^\+[1-9][0-9]{6,14}$/.test(digits)) throw new Error('El teléfono no es válido; escríbelo como +49… o 0…');
    return digits;
  }
  function applyTrDelta(previous, delta) {
    let i = 0, result = '';
    for (const diff of String(delta || '').split('\t')) {
      if (!diff) continue;
      const sign = diff[0], rest = diff.slice(1);
      if (sign === '+') result += decodeURIComponent(rest.replace(/\+/g, ' ')).trim();
      else if (sign === '-' || sign === '=') {
        if (sign === '=') result += previous.slice(i, i + parseInt(rest, 10));
        i += parseInt(rest, 10);
      } else throw new Error('Trade Republic envió una actualización que no se puede leer');
    }
    return result;
  }
  function trDeviceInfo(phone) {
    const deviceId = trSha512('securo-trade-republic|' + phone);
    const device = {
      stableDeviceId: deviceId, browser: 'Chrome', browserVersion: '146.0.0.0',
      os: 'Linux', osVersion: '', timezone: 'Europe/Berlin', timezoneOffset: -60,
      screen: '1920x1080x24', preferredLanguages: ['de'], numberOfCores: 4
    };
    return bytesToB64(te().encode(JSON.stringify(device)));
  }
  function trSha512(str) {
    // SHA-512 síncrono mínimo (solo para derivar el device id; no se usa para secretos)
    const K = [
      0x428a2f98d728ae22n,0x7137449123ef65cdn,0xb5c0fbcfec4d3b2fn,0xe9b5dba58189dbbcn,0x3956c25bf348b538n,0x59f111f1b605d019n,0x923f82a4af194f9bn,0xab1c5ed5da6d8118n,
      0xd807aa98a3030242n,0x12835b0145706fben,0x243185be4ee4b28cn,0x550c7dc3d5ffb4e2n,0x72be5d74f27b896fn,0x80deb1fe3b1696b1n,0x9bdc06a725c71235n,0xc19bf174cf692694n,
      0xe49b69c19ef14ad2n,0xefbe4786384f25e3n,0x0fc19dc68b8cd5b5n,0x240ca1cc77ac9c65n,0x2de92c6f592b0275n,0x4a7484aa6ea6e483n,0x5cb0a9dcbd41fbd4n,0x76f988da831153b5n,
      0x983e5152ee66dfabn,0xa831c66d2db43210n,0xb00327c898fb213fn,0xbf597fc7beef0ee4n,0xc6e00bf33da88fc2n,0xd5a79147930aa725n,0x06ca6351e003826fn,0x142929670a0e6e70n,
      0x27b70a8546d22ffcn,0x2e1b21385c26c926n,0x4d2c6dfc5ac42aedn,0x53380d139d95b3dfn,0x650a73548baf63den,0x766a0abb3c77b2a8n,0x81c2c92e47edaee6n,0x92722c851482353bn,
      0xa2bfe8a14cf10364n,0xa81a664bbc423001n,0xc24b8b70d0f89791n,0xc76c51a30654be30n,0xd192e819d6ef5218n,0xd69906245565a910n,0xf40e35855771202an,0x106aa07032bbd1b8n,
      0x19a4c116b8d2d0c8n,0x1e376c085141ab53n,0x2748774cdf8eeb99n,0x34b0bcb5e19b48a8n,0x391c0cb3c5c95a63n,0x4ed8aa4ae3418acbn,0x5b9cca4f7763e373n,0x682e6ff3d6b2b8a3n,
      0x748f82ee5defb2fcn,0x78a5636f43172f60n,0x84c87814a1f0ab72n,0x8cc702081a6439ecn,0x90befffa23631e28n,0xa4506cebde82bde9n,0xbef9a3f7b2c67915n,0xc67178f2e372532bn,
      0xca273eceea26619cn,0xd186b8c721c0c207n,0xeada7dd6cde0eb1en,0xf57d4f7fee6ed178n,0x06f067aa72176fban,0x0a637dc5a2c898a6n,0x113f9804bef90daen,0x1b710b35131c471bn,
      0x28db77f523047d84n,0x32caab7b40c72493n,0x3c9ebe0a15c9bebcn,0x431d67c49c100d4cn,0x4cc5d4becb3e42b6n,0x597f299cfc657e2an,0x5fcb6fab3ad6faecn,0x6c44198c4a475817n
    ];
    const rotr = (x, n) => ((x >> n) | (x << (64n - n))) & 0xffffffffffffffffn;
    const bytes = te().encode(String(str));
    const bitLen = BigInt(bytes.length) * 8n;
    const padded = new Uint8Array(((bytes.length + 17 + 127) >> 7) << 7);
    padded.set(bytes); padded[bytes.length] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setBigUint64(padded.length - 8, bitLen);
    const H = [0x6a09e667f3bcc908n,0xbb67ae8584caa73bn,0x3c6ef372fe94f82bn,0xa54ff53a5f1d36f1n,0x510e527fade682d1n,0x9b05688c2b3e6c1fn,0x1f83d9abfb41bd6bn,0x5be0cd19137e2179n];
    const w = new Array(80);
    for (let off = 0; off < padded.length; off += 128) {
      for (let i = 0; i < 16; i++) w[i] = dv.getBigUint64(off + i * 8);
      for (let i = 16; i < 80; i++) {
        const s0 = rotr(w[i-15], 1n) ^ rotr(w[i-15], 8n) ^ (w[i-15] >> 7n);
        const s1 = rotr(w[i-2], 19n) ^ rotr(w[i-2], 61n) ^ (w[i-2] >> 6n);
        w[i] = (w[i-16] + s0 + w[i-7] + s1) & 0xffffffffffffffffn;
      }
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 80; i++) {
        const S1 = rotr(e, 14n) ^ rotr(e, 18n) ^ rotr(e, 41n);
        const ch = (e & f) ^ ((~e & 0xffffffffffffffffn) & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) & 0xffffffffffffffffn;
        const S0 = rotr(a, 28n) ^ rotr(a, 34n) ^ rotr(a, 39n);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) & 0xffffffffffffffffn;
        h = g; g = f; f = e; e = (d + t1) & 0xffffffffffffffffn;
        d = c; c = b; b = a; a = (t1 + t2) & 0xffffffffffffffffn;
      }
      H[0]=(H[0]+a)&0xffffffffffffffffn; H[1]=(H[1]+b)&0xffffffffffffffffn; H[2]=(H[2]+c)&0xffffffffffffffffn; H[3]=(H[3]+d)&0xffffffffffffffffn;
      H[4]=(H[4]+e)&0xffffffffffffffffn; H[5]=(H[5]+f)&0xffffffffffffffffn; H[6]=(H[6]+g)&0xffffffffffffffffn; H[7]=(H[7]+h)&0xffffffffffffffffn;
    }
    return H.map(x => x.toString(16).padStart(16, '0')).join('');
  }
  async function trRequest(state, method, path, opts) {
    opts = opts || {};
    const tr = state.tradeRepublic;
    const headers = Object.assign({
      'User-Agent': TR_USER_AGENT, Accept: 'application/json', 'Accept-Language': 'de'
    }, opts.headers || {});
    const cookieStr = Object.entries(tr.cookies || {}).map(([k, v]) => `${k}=${v}`).join('; ');
    if (cookieStr) headers.Cookie = cookieStr;
    const safePath = path.split('?')[0].replace(/processes\/[^/]+/, 'processes/{id}');
    logLine('info', `TR ${method} ${safePath}`);
    const res = await httpJson(method, TR_HOST + path, headers, opts.body || null);
    if (!res.ok) logLine('warn', `TR ${method} ${safePath} -> HTTP ${res.status}: ${String(res.text || '').slice(0, 300)}`);
    if (Array.isArray(res.setCookies)) {
      let updated = false;
      for (const rawSc of res.setCookies) {
        // Un servidor puede mandar varias cookies en un mismo header separadas por comas.
        const pieces = String(rawSc || '').split(/,(?=\s*[A-Za-z0-9_\-]+=)/);
        for (const sc of pieces) {
          const pair = String(sc || '').split(';')[0];
          const idx = pair.indexOf('=');
          if (idx > 0) {
            const name = pair.slice(0, idx).trim();
            const value = pair.slice(idx + 1).trim();
            if (TR_COOKIE_NAMES.has(name)) {
              updated = true;
              if (value) tr.cookies[name] = value;
              else delete tr.cookies[name];
            }
          }
        }
      }
      if (updated) logLine('info', 'TR cookies actualizadas: ' + Object.keys(tr.cookies).join(', '));
    }
    return res;
  }
  function trLoginError(res) {
    try {
      const code = res.body.errors[0].errorCode;
      return 'Trade Republic rechazó el inicio de sesión: ' + (TR_LOGIN_ERRORS[code] || String(code).slice(0, 40));
    } catch (e) {
      return `Trade Republic rechazó el inicio de sesión (HTTP ${res.status})`;
    }
  }
  function sleepMs(ms) { return new Promise(r => setTimeout(r, ms)); }
  async function trLogin(state, opts) {
    const tr = state.tradeRepublic;
    tr.cookies = {};
    const headers = {
      'X-TR-Device-Info': trDeviceInfo(tr.phone), 'X-TR-App-Version': TR_APP_VERSION,
      'X-Tr-Platform': 'web-pro', 'Accept-Language': 'de'
    };
    const res = await trRequest(state, 'POST', '/api/v2/auth/web/login', { headers, body: { phoneNumber: tr.phone, pin: tr.pin } });
    if (res.status === 401 || res.status === 403 || (res.status >= 400 && res.status < 500 && res.status !== 429)) throw new Error(trLoginError(res));
    if (!res.ok) { const msg = trLoginError(res); logLine('error', msg); throw new Error(msg); }
    logLine('info', 'TR login iniciado; esperando confirmación en la app');
    const processId = res.body && res.body.processId;
    if (!processId || !/^[A-Za-z0-9-]{1,64}$/.test(String(processId))) throw new Error('Trade Republic no inició la confirmación de acceso');
    const deadline = Date.now() + ((opts && opts.waitSeconds) || 55) * 1000;
    if (opts && opts.onStatus) opts.onStatus('Esperando confirmación en la app de Trade Republic…');
    while (true) {
      let process;
      try {
        process = await trRequest(state, 'GET', `/api/v2/auth/web/login/processes/${encodeURIComponent(processId)}`, { headers });
      } catch (e) {
        // El polling es idempotente: un fallo puntual de red/DNS no debe abortar el login.
        logLine('warn', 'TR polling sin red, reintentando: ' + (e && e.message ? e.message : e));
        if (Date.now() >= deadline) throw new Error('No se pudo comprobar la confirmación en Trade Republic: ' + (e && e.message ? e.message : e));
        await sleepMs(2500);
        continue;
      }
      if (!process.ok) {
        if ((process.status === 429 || process.status >= 500) && Date.now() < deadline) {
          logLine('warn', `TR polling HTTP ${process.status}, reintentando`);
          await sleepMs(2500);
          continue;
        }
        throw new Error(trLoginError(process));
      }
      const body = process.body || {};
      if (body.requiredAction === 'AUTHENTICATOR_VERIFICATION') throw new Error('Esta cuenta usa código de autenticador; solo se admite confirmación en la app de Trade Republic');
      const status = body.status;
      if (status === 'CONFIRMED' || status === 'COMPLETED') { logLine('info', 'TR login confirmado'); return; }
      if (status !== 'PENDING') throw new Error('El inicio de sesión no se confirmó en la app de Trade Republic');
      if (Date.now() >= deadline) throw new Error('Confirma el inicio de sesión en la app de Trade Republic y vuelve a pulsar Sincronizar');
      await sleepMs(2000);
    }
  }
  async function trEnsureSession(state, opts) {
    const tr = state.tradeRepublic;
    if (!tr.phone || !tr.pin) throw new Error('Configura el teléfono y el PIN de Trade Republic');
    if (Object.keys(tr.cookies || {}).length) {
      const res = await trRequest(state, 'GET', '/api/v1/auth/web/session');
      if (res.ok) return;
      if (res.status !== 401 && res.status !== 403) throw new Error(`Trade Republic no renovó la sesión (HTTP ${res.status})`);
    }
    if (opts && opts.onStatus) opts.onStatus('Iniciando sesión en Trade Republic…');
    await trLogin(state, opts);
    // Tras confirmar, refrescar/establecer la sesión web (tr_session / tr_refresh).
    try {
      const sess = await trRequest(state, 'GET', '/api/v1/auth/web/session');
      logLine('info', `TR sesión tras login: HTTP ${sess.status} · cookies: ${Object.keys(tr.cookies || {}).join(', ')}`);
    } catch (e) {
      logLine('warn', 'TR no se pudo refrescar la sesión tras login: ' + e.message);
    }
  }
  function trOpenSocket(state) {
    const tr = state.tradeRepublic;
    const cookieStr = Object.entries(tr.cookies || {}).map(([k, v]) => `${k}=${v}`).join('; ');
    if (typeof AndroidBridge !== 'undefined' && AndroidBridge.setCookiesForUrl) {
      try { AndroidBridge.setCookiesForUrl(TR_HOST, cookieStr); } catch (e) { /* continuar */ }
    }
    logLine('info', 'TR WebSocket conectando…');
    return new Promise((resolve, reject) => {
      let ws;
      try {
        const headers = { 'Cookie': cookieStr, 'User-Agent': TR_USER_AGENT };
        ws = createSocket(TR_WS_URL, headers);
      } catch (e) { logLine('error', 'TR WebSocket: ' + e.message); reject(new Error('No se pudo abrir WebSocket con Trade Republic')); return; }
      let connected = false;
      const timer = setTimeout(() => { if (!connected) { try { ws.close(); } catch (e) {} reject(new Error('Tiempo de espera conectando con Trade Republic')); } }, 15000);
      ws.__handlers = new Map();
      ws.__nextId = 1;
      ws.onopen = () => { ws.send('connect 31 ' + JSON.stringify(TR_WS_CONNECT)); };
      ws.onmessage = (ev) => {
        const msg = String(ev.data);
        if (!connected) {
          clearTimeout(timer);
          if (msg === 'connected') { connected = true; logLine('info', 'TR WebSocket conectado'); resolve(ws); }
          else {
            const detail = msg ? ': ' + String(msg).slice(0, 120) : '';
            logLine('error', 'TR WebSocket rechazado' + detail);
            try { ws.close(); } catch (e) {}
            reject(new Error('Trade Republic rechazó la conexión WebSocket' + detail));
          }
          return;
        }
        const first = msg.indexOf(' ');
        if (first <= 0) return;
        const id = msg.slice(0, first);
        const handler = ws.__handlers.get(id);
        if (handler) handler(msg.slice(first + 1));
      };
      ws.onerror = (e) => {
        const detail = (e && e.message) || ws.__lastError || '';
        logLine('error', 'TR WebSocket error: ' + detail);
        if (!connected) { clearTimeout(timer); reject(new Error('No se pudo conectar con Trade Republic' + (detail ? ': ' + detail : ''))); }
      };
      ws.onclose = (e) => {
        if (!connected) { clearTimeout(timer); reject(new Error('Trade Republic cerró la conexión' + (e && e.reason ? ': ' + e.reason : ''))); }
      };
    });
  }
  function trRead(ws, kind, payload, timeoutMs) {
    if (!TR_ALLOWED.has(kind)) return Promise.reject(new Error(`${kind} no es una lectura permitida`));
    return new Promise((resolve, reject) => {
      const id = String(ws.__nextId++);
      let previous = null, done = false;
      const cleanup = (err, data) => {
        if (done) return; done = true;
        clearTimeout(timer); ws.__handlers.delete(id);
        try { ws.send('unsub ' + id); } catch (e) {}
        if (err) reject(err); else resolve(data);
      };
      const timer = setTimeout(() => { logLine('error', `TR timeout leyendo ${kind}`); cleanup(new Error(`Trade Republic no respondió a ${kind} a tiempo`)); }, timeoutMs || 20000);
      ws.__handlers.set(id, (rest) => {
        const sp = rest.indexOf(' ');
        const code = sp >= 0 ? rest.slice(0, sp) : rest;
        const body = sp >= 0 ? rest.slice(sp + 1) : '';
        if (code === 'A') previous = body;
        else if (code === 'D' && previous != null) { try { previous = applyTrDelta(previous, body); } catch (e) { cleanup(e); return; } }
        else if (code === 'E') { cleanup(new Error(`Trade Republic rechazó ${kind}`)); return; }
        else return;
        try { cleanup(null, previous ? JSON.parse(previous) : {}); } catch (e) { cleanup(new Error(`Trade Republic envió ${kind} ilegible`)); }
      });
      try { ws.send(`sub ${id} ${JSON.stringify(Object.assign({}, payload || {}, { type: kind }))}`); }
      catch (e) { cleanup(new Error('Conexión con Trade Republic cerrada')); }
    });
  }
  function trBerlinDate(timestamp) {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return todayISO();
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    } catch (e) { return todayISO(d); }
  }
  function trCleanText(v, size) {
    return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, size || 200);
  }
  function trParseGermanNumber(text) {
    let s = String(text == null ? '' : text).replace(/\u00a0/g, ' ').replace(/€/g, '').trim();
    if (!s) return 0;
    if (/^(kostenlos|gratis|free)$/i.test(s)) return 0;
    s = s.replace(/[^\d.,+-]/g, '');
    if (!s) return 0;
    if (s.includes(',')) return parseFloat(s.replace(/\./g, '').replace(',', '.')) || 0;
    if (/^[+-]?[1-9][0-9]{0,2}(\.[0-9]{3})+$/.test(s)) return parseFloat(s.replace(/\./g, '')) || 0;
    return parseFloat(s) || 0;
  }
  function trDetailRows(detail) {
    const found = {};
    const walk = (sections) => {
      if (!Array.isArray(sections)) return;
      for (const section of sections) {
        if (!section || typeof section !== 'object' || !Array.isArray(section.data)) continue;
        for (const r of section.data) {
          if (!r || typeof r !== 'object' || !r.title) continue;
          const d = r.detail;
          if (!d || typeof d !== 'object') continue;
          const info = d.action;
          if (info && typeof info === 'object' && info.payload && typeof info.payload === 'object') {
            walk(info.payload.sections);
          }
          const title = String(r.title).trim();
          if (typeof d.text === 'string' && !(title in found)) found[title] = d.text;
        }
      }
    };
    if (detail && typeof detail === 'object') walk(detail.sections);
    return found;
  }
  function trDetailCanceled(detail) {
    if (!detail || !Array.isArray(detail.sections)) return false;
    for (const s of detail.sections) {
      if (s && s.type === 'header' && s.data && typeof s.data === 'object') {
        const st = String(s.data.status || '').toLowerCase();
        if (st === 'canceled' || st === 'cancelled') return true;
      }
    }
    return false;
  }
  function trDetailIsin(detail, event) {
    if (detail && Array.isArray(detail.sections)) {
      for (const s of detail.sections) {
        const a = s && s.action;
        if (s && s.type === 'header' && a && a.type === 'instrumentDetail' && typeof a.payload === 'string' && a.payload) {
          return a.payload.toUpperCase();
        }
      }
    }
    const m = String((event && event.icon) || '').match(/logos\/([A-Z]{2}[A-Z0-9]{9}[0-9])\//);
    return m ? m[1] : '';
  }
  const TR_TRADE_EVENT_TYPES = new Set([
    'ORDER_EXECUTED', 'TRADING_SAVINGSPLAN_EXECUTED', 'TRADING_TRADE_EXECUTED', 'TRADE_INVOICE',
    'SAVINGS_PLAN_EXECUTED', 'SAVINGS_PLAN_INVOICE_CREATED', 'TRADE_CORRECTED',
    'BENEFITS_SAVEBACK_EXECUTION', 'BENEFITS_SPARE_CHANGE_EXECUTION', 'SAVEBACK_AGGREGATE', 'SPARE_CHANGE_AGGREGATE',
    'SSP_CORPORATE_ACTION_NO_CASH', 'SSP_CORPORATE_ACTION_INVOICE_SHARES', 'SSP_CORPORATE_ACTION_ACTIVITY',
    'SSP_SECURITIES_TRANSFER_INCOMING', 'STOCK_PERK_REFUNDED'
  ]);
  const TR_BUY_ONLY_TYPES = new Set([
    'BENEFITS_SAVEBACK_EXECUTION', 'SAVEBACK_AGGREGATE', 'BENEFITS_SPARE_CHANGE_EXECUTION', 'SPARE_CHANGE_AGGREGATE',
    'SSP_SECURITIES_TRANSFER_INCOMING', 'STOCK_PERK_REFUNDED'
  ]);
  const TR_SHARE_ADD_TYPES = new Set(['SSP_CORPORATE_ACTION_NO_CASH', 'SSP_CORPORATE_ACTION_INVOICE_SHARES', 'SSP_CORPORATE_ACTION_ACTIVITY']);
  function trIsShareAdd(event) {
    const et = String((event && event.eventType) || '').toUpperCase();
    const sub = String((event && event.subtitle) || '');
    return (TR_SHARE_ADD_TYPES.has(et) || !et) && /^(Aktiensplit|Bonusaktien)$/i.test(sub);
  }
  function trIsTradeEvent(event) {
    if (!event || typeof event !== 'object' || !event.id) return false;
    if (event.deleted || event.hidden) return false;
    const status = String(event.status || '').toUpperCase();
    if (status && status !== 'EXECUTED') return false;
    const et = String(event.eventType || '').toUpperCase();
    if (/PENDING|CANCEL|REJECT|EXPIRE|FAILED|ORDER_CREATED|ORDER_EXPIRED/.test(et)) return false;
    if (TR_TRADE_EVENT_TYPES.has(et)) return true;
    const sub = String(event.subtitle || '');
    if (/^(Kauforder|Verkaufsorder|Limit-Buy-Order|Limit-Sell-Order|Stop-Sell-Order|Stop-Buy-Order|Sparplan ausgeführt|Sparplan|Round up|Saveback|Aktiensplit|Bonusaktien|Aktien erhalten|Aktien hinzugefügt)$/i.test(sub)) return true;
    if (!et && event.amount && event.amount.value != null && /order|sparplan|verkauf|kauf|round|saveback|aktie/i.test(sub)) return true;
    return false;
  }
  function trBuildTradeFromDetail(event, detail) {
    if (!trIsTradeEvent(event) || !detail || typeof detail !== 'object' || trDetailCanceled(detail)) return null;
    const eventType = String(event.eventType || '').toUpperCase();
    const subtitle = String(event.subtitle || '');
    const rows = trDetailRows(detail);
    const isin = trDetailIsin(detail, event);
    if (!isin) return null;
    if (/^Tausch$/i.test(subtitle)) return null;
    const rawAmount = event.amount && event.amount.value != null && isFinite(Number(event.amount.value)) ? Number(event.amount.value) : null;
    let quantity = null, price = null, side = '';
    let fee = trParseGermanNumber(rows['Gebühr'] ?? rows['Fee'] ?? rows['Comisión'] ?? rows['Comision'] ?? '0');
    if (trIsShareAdd(event)) {
      const added = rows['Aktien hinzugefügt'] || rows['Shares added'];
      if (added == null) return null;
      quantity = trParseGermanNumber(added);
      price = 0; fee = 0; side = 'buy';
    } else {
      const units = rows['Aktien'] ?? rows['Anteile'] ?? rows['Shares'] ?? rows['Stück'] ?? null;
      let priceRow = rows['Aktienkurs'] ?? rows['Kurs'] ?? rows['Anteilspreis'] ?? rows['Price'] ?? null;
      if (units == null || priceRow == null) {
        const txRow = rows['Transaktion'];
        const m = txRow ? String(txRow).match(/^\s*([0-9][0-9.,]*)\s*[x×]\s*(.+)$/) : null;
        if (m) {
          if (units == null) { const u = m[1]; quantity = trParseGermanNumber(u.includes(',') ? u : u.replace('.', ',')); }
          if (priceRow == null) priceRow = m[2];
        }
      }
      if (quantity == null) { if (units == null) return null; quantity = trParseGermanNumber(units); }
      if (priceRow == null) return null;
      price = trParseGermanNumber(priceRow);
      const buyOnly = TR_BUY_ONLY_TYPES.has(eventType) || /sparplan|saveback|spare|round up|benefits/i.test(eventType + ' ' + subtitle);
      if (buyOnly) side = 'buy';
      else if (rawAmount != null && rawAmount < 0) side = 'buy';
      else if (rawAmount != null && rawAmount > 0) side = 'sell';
      else side = /verkauf|sell/i.test(subtitle) ? 'sell' : 'buy';
    }
    if (!(quantity > 0) || !isFinite(price) || price < 0) return null;
    let amount;
    if (rawAmount != null && rawAmount !== 0) amount = Math.abs(rawAmount);
    else amount = side === 'buy' ? quantity * price + fee : quantity * price - fee;
    return {
      id: String(event.id), isin, side, date: trBerlinDate(event.timestamp),
      timestamp: String(event.timestamp || ''), quantity, price, fee,
      amount: round2(Math.abs(amount)), title: trCleanText(event.title, 200) || trCleanText(event.subtitle, 200),
      eventType
    };
  }
  function trEventLabel(eventType) {
    const code = String(eventType || '').toUpperCase();
    if (!code) return '';
    const es = TR_EVENT_LABELS[code] || code.replace(/_/g, ' ').toLowerCase();
    try {
      if (typeof I18N !== 'undefined' && I18N.tr) return I18N.tr(es);
    } catch (e) { /* opcional */ }
    return es;
  }
  function mapTrTimelineItem(state, e, accountCurrency) {
    if (!e || !e.id) return null;
    const status = e.status;
    if (!['EXECUTED'].includes(status)) return null;
    if (e.deleted || e.hidden) return null;
    const amountObj = e.amount;
    if (!amountObj || amountObj.value == null) return null;
    const value = Number(amountObj.value);
    if (!isFinite(value) || value === 0) return null;
    const abs = Math.abs(value);
    const type = value < 0 ? 'expense' : 'income';
    const title = trCleanText(e.title, 200) || trCleanText(e.subtitle, 200) || trEventLabel(e.eventType) || 'Trade Republic';
    const subtitle = trCleanText(e.subtitle, 200);
    const payee = trCleanText(e.title, 200) || trCleanText(e.subtitle, 200) || title;
    const note = subtitle && subtitle !== payee ? subtitle : (payee ? title : 'Trade Republic');
    const date = trBerlinDate(e.timestamp);
    const categoryId = autoCategorize(state, `${title} ${subtitle}`, payee, type) ||
      (type === 'income' ? 'cat_other_income' : 'cat_other');
    return {
      externalId: 'tr:' + String(e.id).slice(0, 120),
      date, type, amount: round2(abs),
      currency: safeCurrency(amountObj.currency, accountCurrency || state.settings.currency),
      categoryId, payee, note, source: 'trade_republic',
      tr: { eventType: e.eventType || '', subtitle }
    };
  }
  function trHoldingType(typeId) {
    const t = String(typeId || '').toLowerCase();
    if (t === 'stock') return 'stock';
    if (t === 'fund') return 'etf';
    if (t === 'crypto') return 'crypto';
    if (t === 'bond') return 'bond';
    return 'investment';
  }
  function summarizeInvestments(state) {
    const positions = (state.investments && state.investments.positions) || [];
    let value = 0, invested = 0;
    for (const p of positions) { value += Number(p.marketValue) || 0; invested += Number(p.invested) || 0; }
    value = round2(value); invested = round2(invested);
    const pnl = round2(value - invested);
    const pnlPct = invested > 0 ? round2((pnl / invested) * 100) : 0;
    return { positions, count: positions.length, value, invested, pnl, pnlPct };
  }
  async function trFetchChartRange(state, secAccNo, currency, range) {
    const q = `secAccNo=${encodeURIComponent(String(secAccNo))}&range=${encodeURIComponent(range)}&currency=${encodeURIComponent(currency)}`;
    const paths = [`/api-gateway/portfolio-chart/v2/chart?${q}`, `/api-gateway/portfolio-chart/v2?${q}`];
    let lastStatus = 0;
    for (const path of paths) {
      try {
        const res = await trRequest(state, 'GET', path);
        lastStatus = res.status;
        if (!res.ok) continue;
        const raw = res.body;
        const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.points) ? raw.points : null);
        if (!list) continue;
        const points = trNormalizeChartPoints(list);
        if (points.length) return { points, status: res.status };
      } catch (e) {
        logLine('warn', 'TR chart: ' + e.message);
      }
    }
    return { points: [], status: lastStatus };
  }
  async function trSync(state, opts) {
    opts = opts || {};
    const progress = opts.onProgress || (() => {});
    const tr = state.tradeRepublic;
    const summary = { imported: 0, skipped: 0, positions: 0, balance: 0, errors: [], cashAccount: null };
    const invStore = state.investments = Object.assign({ positions: [], lastSyncAt: null, source: 'trade_republic', trTrades: [], trOpenOrders: [], trChart: null, trLedgerComplete: false }, state.investments || {});
    if (!Array.isArray(invStore.trTrades)) invStore.trTrades = [];
    if (!Array.isArray(invStore.trOpenOrders)) invStore.trOpenOrders = [];
    summary.rulesCreated = ensureTradeRepublicRules(state);
    if (summary.rulesCreated) logLine('info', `TR reglas automáticas creadas: ${summary.rulesCreated}`);
    await trEnsureSession(state, opts);
    progress('Leyendo cuenta de Trade Republic…');
    const acctRes = await trRequest(state, 'GET', '/api/v2/auth/account');
    if (!acctRes.ok) throw new Error(`Trade Republic no devolvió la cuenta (HTTP ${acctRes.status}) ${String(acctRes.text || '').slice(0, 160)}`);
    const secAccNo = (acctRes.body && acctRes.body.securitiesAccountNumber) || tr.securitiesAccountNumber;
    if (!secAccNo) throw new Error('Trade Republic no devolvió el número de cuenta de valores');
    tr.securitiesAccountNumber = String(secAccNo);
    const ws = await trOpenSocket(state);
    try {
      progress('Leyendo saldo en efectivo…');
      const cash = await trRead(ws, 'cash');
      if (!Array.isArray(cash) || !cash.length || !cash[0] || cash[0].amount == null) throw new Error('Trade Republic no devolvió la cuenta de efectivo');
      const cashAcc = cash[0];
      const cashBalance = round2(Number(cashAcc.amount));
      const cashCurrency = safeCurrency(cashAcc.currencyId, state.settings.currency);
      const acctNumber = String(cashAcc.accountNumber || '');
      // Cuenta local de efectivo TR
      let account = state.accounts.find(a => a.tr && a.tr.cash);
      if (!account) {
        account = { id: randomId('acc'), name: 'Trade Republic', type: 'checking', initialBalance: 0, currency: cashCurrency, archived: false, tr: { cash: true, accountNumber: acctNumber }, createdAt: new Date().toISOString() };
        state.accounts.push(account);
      } else {
        account.currency = safeCurrency(cashCurrency, account.currency || state.settings.currency);
        account.tr = Object.assign({ cash: true }, account.tr, { accountNumber: acctNumber });
      }
      summary.cashAccount = account.name;
      summary.balance = cashBalance;

      progress('Leyendo cartera…');
      let portfolio = {};
      try { portfolio = await trRead(ws, 'compactPortfolioByType', { secAccNo: String(secAccNo) }); }
      catch (e) { summary.errors.push('Cartera: ' + e.message); portfolio = {}; }
      const positions = [];
      for (const category of (portfolio && Array.isArray(portfolio.categories) ? portfolio.categories : [])) {
        for (const p of (category && Array.isArray(category.positions) ? category.positions : [])) {
          if (p && p.isin) positions.push(p);
        }
      }
      const newPositions = [];
      for (const p of positions) {
        const isin = String(p.isin || '');
        if (!isin) continue;
        let price = null, typeId = '';
        try {
          const instrument = await trRead(ws, 'instrument', { id: isin });
          const exchanges = instrument && instrument.exchangeIds;
          typeId = String((instrument && instrument.typeId) || '');
          if (exchanges && exchanges.length) {
            const ticker = await trRead(ws, 'ticker', { id: `${isin}.${exchanges[0]}` });
            const rawPrice = ticker && ticker.last && ticker.last.price;
            if (rawPrice != null) price = Number(rawPrice);
          }
        } catch (e) { /* precio best-effort */ }
        const qty = Number(p.netSize) || 0;
        const avg = Number(p.averageBuyIn) || 0;
        const usePrice = (isFinite(price) && price > 0) ? price : avg;
        newPositions.push({
          id: 'tr-pos-' + isin, isin, name: trCleanText(p.name, 255) || isin,
          type: trHoldingType(typeId), currency: 'EUR',
          quantity: qty, averageBuyIn: avg, price: round2(usePrice),
          marketValue: round2(qty * usePrice), invested: round2(qty * avg),
          updatedAt: new Date().toISOString()
        });
      }
      invStore.positions = newPositions;
      invStore.lastSyncAt = new Date().toISOString();
      invStore.source = 'trade_republic';
      summary.positions = newPositions.length;

      const prevSyncMs = tr.lastSyncAt ? new Date(tr.lastSyncAt).getTime() : 0;
      const incremental = prevSyncMs > 0 && isFinite(prevSyncMs) && invStore.trLedgerComplete === true;
      // Margen de 2 días por si el banco contabiliza o cambia algún movimiento tarde.
      const cutoffMs = incremental ? prevSyncMs - 2 * 86400000 : 0;
      progress(incremental ? 'Descargando movimientos nuevos…' : 'Descargando movimientos…');
      const events = [];
      let after = null;
      let pagesFetched = 0;
      const seenCursors = new Set();
      for (let page = 0; page < 300; page++) {
        const data = await trRead(ws, 'timelineTransactions', after ? { after } : null, 30000);
        if (!data || !Array.isArray(data.items)) throw new Error('Trade Republic envió una página de movimientos ilegible');
        const items = data.items;
        pagesFetched++;
        let oldestMs = null;
        for (const it of items) {
          events.push(it);
          const ts = it && it.timestamp ? new Date(it.timestamp).getTime() : NaN;
          if (isFinite(ts) && (oldestMs == null || ts < oldestMs)) oldestMs = ts;
        }
        // El timeline viene de más reciente a más antiguo: si ya hemos pasado el corte, paramos.
        if (incremental && oldestMs != null && oldestMs < cutoffMs) break;
        const next = data && data.cursors && data.cursors.after;
        if (!next || seenCursors.has(next)) break;
        seenCursors.add(next);
        after = next;
        if (page % 5 === 4) progress(incremental ? `Descargando movimientos nuevos… (${events.length})` : `Descargando movimientos… (${events.length})`);
      }
      logLine('info', `TR timeline ${incremental ? 'incremental' : 'completo'}: ${pagesFetched} página(s), ${events.length} evento(s) recibidos`);

      // Activity log (transferencias de valores, splits, bonos, etc.) para reconstruir el libro de operaciones.
      const activityEvents = [];
      try {
        let actAfter = null, actPages = 0;
        const seenAct = new Set();
        for (let page = 0; page < 100; page++) {
          const data = await trRead(ws, 'timelineActivityLog', actAfter ? { after: actAfter } : null, 30000);
          if (!data || !Array.isArray(data.items)) break;
          actPages++;
          let oldestMs = null;
          for (const it of data.items) {
            activityEvents.push(it);
            const ts = it && it.timestamp ? new Date(it.timestamp).getTime() : NaN;
            if (isFinite(ts) && (oldestMs == null || ts < oldestMs)) oldestMs = ts;
          }
          if (incremental && oldestMs != null && oldestMs < cutoffMs) break;
          const next = data && data.cursors && data.cursors.after;
          if (!next || seenAct.has(next)) break;
          seenAct.add(next);
          actAfter = next;
        }
        if (actPages) logLine('info', `TR activity log: ${actPages} página(s), ${activityEvents.length} evento(s)`);
      } catch (e) {
        summary.errors.push('Actividad: ' + e.message);
        logLine('warn', 'TR activity log: ' + e.message);
      }

      const existingExt = collectExternalIds(state);
      for (const ev of events) {
        const mapped = mapTrTimelineItem(state, ev, account.currency);
        if (!mapped) { summary.skipped++; continue; }
        if (existingExt.has(mapped.externalId)) {
          const existing = state.transactions.find(t => t.externalId === mapped.externalId || (Array.isArray(t.externalIds) && t.externalIds.includes(mapped.externalId)));
          if (existing && (!existing.payee || existing.payee === 'Movimiento bancario' || existing.payee === 'Trade Republic')) {
            existing.payee = mapped.payee; existing.note = mapped.note; existing.categoryId = mapped.categoryId;
          }
          summary.skipped++; continue;
        }
        state.transactions.push(Object.assign({ id: randomId('tx'), accountId: account.id, createdAt: new Date().toISOString(), status: 'posted' }, mapped));
        existingExt.add(mapped.externalId);
        summary.imported++;
      }

      // Libro de operaciones (compras/ventas con unidades, precio y comisión) para calcular la ganancia realizada.
      const seenEventIds = new Set();
      const tradeCandidates = [];
      for (const e of events.concat(activityEvents)) {
        if (!e || !e.id || seenEventIds.has(String(e.id))) continue;
        seenEventIds.add(String(e.id));
        if (trIsTradeEvent(e)) tradeCandidates.push(e);
      }
      const knownTradeIds = new Set(invStore.trTrades.map(t => String(t.id)));
      const missingTrades = tradeCandidates.filter(e => !knownTradeIds.has(String(e.id)));
      let detailFailed = false;
      if (missingTrades.length) {
        progress(`Analizando operaciones… (0/${missingTrades.length})`);
        for (let i = 0; i < missingTrades.length; i++) {
          const ev = missingTrades[i];
          try {
            const detail = await trRead(ws, 'timelineDetailV2', { id: ev.id }, 20000);
            const trade = trBuildTradeFromDetail(ev, detail);
            if (trade) {
              invStore.trTrades.push(trade);
              knownTradeIds.add(String(trade.id));
            }
          } catch (e) {
            detailFailed = true;
            logLine('warn', `TR detalle de operación ${String(ev.id).slice(0, 12)}: ${e.message}`);
          }
          if (i % 5 === 4 || i === missingTrades.length - 1) progress(`Analizando operaciones… (${i + 1}/${missingTrades.length})`);
        }
      }
      if (!incremental && !detailFailed) invStore.trLedgerComplete = true;
      if (!incremental && detailFailed) logLine('warn', 'TR libro de operaciones incompleto; se reintentará en la próxima sincronización');

      // Historial de valor de la cartera (Trade Republic portfolio chart) y rendimiento oficial.
      try {
        progress('Leyendo historial de la cartera…');
        const chart1y = await trFetchChartRange(state, secAccNo, cashCurrency, '1y');
        if (chart1y.points.length) {
          invStore.trChart = { fetchedAt: new Date().toISOString(), currency: cashCurrency, range: '1y', points: chart1y.points };
          logLine('info', `TR historial de cartera: ${chart1y.points.length} punto(s)`);
        } else {
          logLine('warn', `TR historial de cartera no disponible (HTTP ${chart1y.status})`);
        }
        const chart1m = await trFetchChartRange(state, secAccNo, cashCurrency, '1m');
        const last1m = chart1m.points.length ? chart1m.points[chart1m.points.length - 1] : null;
        if (last1m && last1m.perfAbs != null) {
          invStore.trPerf1m = { fetchedAt: new Date().toISOString(), range: '1m', at: last1m.t, absolute: last1m.perfAbs, relative: last1m.perfRel };
          logLine('info', `TR rendimiento 1M: ${invStore.trPerf1m.absolute}`);
        } else {
          logLine('warn', 'TR rendimiento 1M sin dato de performance');
        }
      } catch (e) {
        summary.errors.push('Historial: ' + e.message);
        logLine('warn', 'TR historial de cartera: ' + e.message);
      }

      // Órdenes abiertas (para mostrar lo pendiente de venta).
      try {
        progress('Leyendo órdenes abiertas…');
        const ordersData = await trRead(ws, 'orders', { terminated: false }, 12000);
        const rawOrders = Array.isArray(ordersData) ? ordersData : (ordersData && Array.isArray(ordersData.orders) ? ordersData.orders : []);
        invStore.trOpenOrders = rawOrders.map(o => parseTrOpenOrder(o, newPositions)).filter(Boolean);
        logLine('info', `TR órdenes abiertas: ${invStore.trOpenOrders.length}`);
      } catch (e) {
        summary.errors.push('Órdenes: ' + e.message);
        logLine('warn', 'TR órdenes abiertas: ' + e.message);
      }

      // Saldo real de la cuenta de efectivo TR
      let effects = 0;
      for (const tx of state.transactions) effects += txEffectOnAccount(tx, account.id);
      account.initialBalance = round2(cashBalance - effects);
      account.syncedBalance = cashBalance;
      account.syncedAt = new Date().toISOString();
      // Si se acaban de crear reglas automáticas (primer enlace), aplicarlas a lo ya existente.
      // En sincronizaciones posteriores no se reaplican para no pisar categorías editadas a mano.
      if (summary.rulesCreated > 0) applyRulesToTransactions(state);
      tr.connected = true;
      tr.lastSyncAt = new Date().toISOString();
      progress('Sincronización terminada');
      return summary;
    } finally {
      try { ws.close(); } catch (e) {}
    }
  }
  function trDisconnect(state) {
    const tr = state.tradeRepublic;
    tr.cookies = {};
    tr.connected = false;
    tr.lastSyncAt = null;
  }

  // ---------- calculadoras: hipoteca y ahorro ----------
  function calcMortgage(data) {
    const price = Math.max(0, Number(data.price) || 0);
    const downPct = Math.max(0, Number(data.downPct) || 0);
    const years = Math.max(0, Number(data.years) || 0);
    const rate = Math.max(0, Number(data.annualRate) || 0);
    const costsPct = Math.max(0, Number(data.costsPct) || 0);
    const downPayment = Math.min(price, price * downPct / 100);
    const costs = round2(price * costsPct / 100);
    const loanAmount = round2(Math.max(0, price - downPayment));
    const months = Math.round(years * 12);
    const r = rate / 100 / 12;
    let monthlyPayment = 0, totalPaid = 0, totalInterest = 0;
    if (months > 0 && loanAmount > 0) {
      monthlyPayment = r === 0 ? loanAmount / months : loanAmount * r / (1 - Math.pow(1 + r, -months));
      totalPaid = monthlyPayment * months;
      totalInterest = totalPaid - loanAmount;
    }
    return {
      price, downPct, years, annualRate: rate, costsPct,
      downPayment: round2(downPayment), costs, loanAmount, months,
      monthlyPayment: round2(monthlyPayment), totalPaid: round2(totalPaid),
      totalInterest: round2(totalInterest), initialCash: round2(downPayment + costs),
      totalPurchaseCost: round2(price + costs)
    };
  }
  function savingsFutureValue(initial, monthly, r, months) {
    if (months <= 0) return initial;
    if (r === 0) return initial + monthly * months;
    const f = Math.pow(1 + r, months);
    return initial * f + monthly * (f - 1) / r;
  }
  function calcSavings(data) {
    const goal = Math.max(0, Number(data.goal) || 0);
    const initial = Math.max(0, Number(data.initial) || 0);
    const monthly = Math.max(0, Number(data.monthly) || 0);
    const rate = Math.max(0, Number(data.annualRate) || 0);
    const years = Math.max(0, Number(data.years) || 0);
    const r = rate / 100 / 12;
    let monthsToGoal = null;
    if (goal <= 0) monthsToGoal = 0;
    else if (initial >= goal) monthsToGoal = 0;
    else if (r === 0) monthsToGoal = monthly > 0 ? Math.ceil((goal - initial) / monthly - 1e-9) : null;
    else {
      const base = monthly / r;
      const denom = initial + base;
      const numer = goal + base;
      if (denom > 0 && numer > denom) monthsToGoal = Math.max(0, Math.ceil(Math.log(numer / denom) / Math.log(1 + r) - 1e-9));
    }
    let totalContributedToGoal = null, valueAtGoal = null, interestAtGoal = null;
    if (monthsToGoal != null) {
      totalContributedToGoal = round2(initial + monthly * monthsToGoal);
      valueAtGoal = round2(savingsFutureValue(initial, monthly, r, monthsToGoal));
      interestAtGoal = round2(valueAtGoal - totalContributedToGoal);
    }
    const planMonths = Math.round(years * 12);
    let futureAtYears = null, contributionsAtYears = null, interestAtYears = null, requiredMonthly = null;
    if (planMonths > 0) {
      futureAtYears = round2(savingsFutureValue(initial, monthly, r, planMonths));
      contributionsAtYears = round2(initial + monthly * planMonths);
      interestAtYears = round2(futureAtYears - contributionsAtYears);
      if (goal > 0) {
        if (r === 0) requiredMonthly = round2(Math.max(0, (goal - initial) / planMonths));
        else {
          const f = Math.pow(1 + r, planMonths);
          requiredMonthly = round2(Math.max(0, (goal - initial * f) * r / (f - 1)));
        }
      }
    }
    return {
      goal, initial, monthly, annualRate: rate, years, planMonths,
      monthsToGoal, totalContributedToGoal, valueAtGoal, interestAtGoal,
      futureAtYears, contributionsAtYears, interestAtYears, requiredMonthly
    };
  }

  // ---------- identificación de traspasos internos ----------
  function txExternalIds(tx) {
    const ids = [];
    if (tx && tx.externalId) ids.push(tx.externalId);
    if (tx && Array.isArray(tx.externalIds)) for (const id of tx.externalIds) if (id && !ids.includes(id)) ids.push(id);
    return ids;
  }
  function collectExternalIds(state) {
    const set = new Set();
    for (const tx of state.transactions || []) {
      for (const id of txExternalIds(tx)) set.add(id);
    }
    return set;
  }
  function txConceptText(tx) {
    return normText([tx.payee || '', tx.note || ''].join(' ')).replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function textSimilarity(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    if (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))) return 0.9;
    const wordsA = a.split(' ').filter(w => w.length >= 3);
    const wordsB = b.split(' ').filter(w => w.length >= 3);
    if (!wordsA.length || !wordsB.length) return 0;
    const setA = new Set(wordsA), setB = new Set(wordsB);
    let inter = 0;
    for (const w of setA) if (setB.has(w)) inter++;
    const dice = (2 * inter) / (setA.size + setB.size);
    const transferWord = /traspaso|transferencia|ahorro|entre cuentas|cuenta propia/;
    if (transferWord.test(a) && transferWord.test(b) && dice >= 0.2) return Math.max(dice, 0.55);
    return dice;
  }
  function dateDiffDays(a, b) {
    const da = new Date(a + 'T12:00:00').getTime();
    const db = new Date(b + 'T12:00:00').getTime();
    if (!isFinite(da) || !isFinite(db)) return 999;
    return Math.abs(Math.round((da - db) / 86400000));
  }
  /**
   * Empareja un gasto de la cuenta A con un ingreso de la cuenta B del mismo
   * importe, fecha cercana y concepto parecido, y los fusiona en un único
   * movimiento type='transfer' para que no aparezcan dos entradas ni alteren
   * los totales de ingresos/gastos.
   */
  function linkTransfers(state) {
    const txs = state.transactions || [];
    const expenses = txs.filter(t => !t.isGroup && !t.groupId && t.type === 'expense' && t.accountId);
    const incomes = txs.filter(t => !t.isGroup && !t.groupId && t.type === 'income' && t.accountId);
    if (!expenses.length || !incomes.length) return 0;
    const candidates = [];
    for (const out of expenses) {
      const textOut = txConceptText(out);
      for (const inc of incomes) {
        if (out.accountId === inc.accountId) continue;
        if (Math.abs((Number(out.amount) || 0) - (Number(inc.amount) || 0)) > 0.005) continue;
        if ((out.currency || '') && (inc.currency || '') && out.currency !== inc.currency) continue;
        const dd = dateDiffDays(out.date, inc.date);
        if (dd > 3) continue;
        const sim = textSimilarity(textOut, txConceptText(inc));
        if (sim < 0.55) continue;
        const score = sim * 10 - dd * 0.4;
        candidates.push({ out, inc, score, sim, dd });
      }
    }
    if (!candidates.length) return 0;
    candidates.sort((a, b) => b.score - a.score);
    const used = new Set();
    const merged = [];
    for (const c of candidates) {
      if (used.has(c.out.id) || used.has(c.inc.id)) continue;
      used.add(c.out.id); used.add(c.inc.id);
      merged.push(c);
    }
    if (!merged.length) return 0;
    const removeIds = new Set();
    for (const { out, inc } of merged) {
      const ids = [];
      for (const id of txExternalIds(out)) if (!ids.includes(id)) ids.push(id);
      for (const id of txExternalIds(inc)) if (!ids.includes(id)) ids.push(id);
      out.type = 'transfer';
      out.toAccountId = inc.accountId;
      out.categoryId = null;
      out.amount = round2(Math.abs(Number(out.amount) || 0));
      if (inc.date && (!out.date || inc.date < out.date)) out.date = inc.date;
      if (!out.payee && inc.payee) out.payee = inc.payee;
      if ((!out.note || out.note.length < (inc.note || '').length) && inc.note) out.note = inc.note;
      if (ids.length) {
        out.externalIds = ids;
        if (!out.externalId) out.externalId = ids[0];
      }
      out.autoTransfer = true;
      removeIds.add(inc.id);
    }
    if (removeIds.size) state.transactions = state.transactions.filter(t => !removeIds.has(t.id));
    return merged.length;
  }

  // ---------- grupos de movimientos asociados (traspasos compuestos) ----------
  function groupMembers(state, groupId) {
    return (state.transactions || []).filter(t => t.groupId === groupId && !t.isGroup);
  }
  function groupAmountFor(members) {
    const incomes = [], expenses = [], transfers = [];
    let maxSingle = 0;
    for (const t of members || []) {
      const amt = Math.abs(Number(t.amount) || 0);
      if (!amt) continue;
      if (amt > maxSingle) maxSingle = amt;
      if (t.type === 'income') incomes.push(amt);
      else if (t.type === 'expense') expenses.push(amt);
      else transfers.push(amt);
    }
    // Cancela parejas ingreso/gasto del mismo importe (el mismo dinero que entra
    // y sale, p. ej. un Bizum que se transfiere a otra cuenta propia) para no
    // contar dos veces el mismo traspaso.
    const usedExp = new Array(expenses.length).fill(false);
    const usedInc = new Array(incomes.length).fill(false);
    for (let j = 0; j < incomes.length; j++) {
      let best = -1, bestDiff = 0.01;
      for (let i = 0; i < expenses.length; i++) {
        if (usedExp[i]) continue;
        const diff = Math.abs(expenses[i] - incomes[j]);
        if (diff < bestDiff) { bestDiff = diff; best = i; }
      }
      if (best >= 0) {
        usedExp[best] = true;
        usedInc[j] = true;
      }
    }
    let inflow = 0, outflow = 0, transferSum = 0;
    for (let j = 0; j < incomes.length; j++) if (!usedInc[j]) inflow += incomes[j];
    for (let i = 0; i < expenses.length; i++) if (!usedExp[i]) outflow += expenses[i];
    for (const tr of transfers) transferSum += tr;
    return round2(Math.max(inflow, outflow, transferSum, maxSingle));
  }
  function recomputeGroup(state, groupId) {
    const group = (state.transactions || []).find(t => t.id === groupId && t.isGroup);
    if (!group) return null;
    const members = groupMembers(state, groupId);
    group.memberIds = members.map(t => t.id);
    if (!members.length) {
      state.transactions = state.transactions.filter(t => t.id !== groupId);
      return null;
    }
    const dates = members.map(t => t.date).filter(Boolean).sort();
    if (dates.length) group.date = dates[0];
    group.amount = groupAmountFor(members);
    group.currency = safeCurrency(group.currency, state.settings.currency);
    return group;
  }
  function dissolveGroup(state, groupId) {
    for (const t of state.transactions) {
      if (t.groupId === groupId) delete t.groupId;
    }
    state.transactions = state.transactions.filter(t => !(t.id === groupId && t.isGroup));
  }

  // ---------- CSV / OFX ----------
  function detectDelimiter(text) {
    const line = String(text || '').split(/\r?\n/).find(l => l.trim().length) || '';
    const counts = [[';', (line.match(/;/g) || []).length], [',', (line.match(/,/g) || []).length], ['\t', (line.match(/\t/g) || []).length]];
    counts.sort((a, b) => b[1] - a[1]);
    return counts[0][1] > 0 ? counts[0][0] : ',';
  }
  function parseCSV(text, delim) {
    const d = delim || detectDelimiter(text);
    const rows = [];
    let row = [], cell = '', inQuotes = false;
    const s = String(text || '').replace(/^\uFEFF/, '');
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inQuotes) {
        if (ch === '"') {
          if (s[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false;
        } else cell += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === d) { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell.length || row.length) { row.push(cell.replace(/\r$/, '')); rows.push(row); }
    return rows.filter(r => r.some(c => String(c).trim() !== ''));
  }
  function parseDateFlexible(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
    if (m) {
      let y = m[3].length === 2 ? (Number(m[3]) > 70 ? '19' + m[3] : '20' + m[3]) : m[3];
      return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    }
    m = s.match(/^(\d{8})/);
    if (m) return `${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6, 8)}`;
    const dt = new Date(s);
    return isNaN(dt.getTime()) ? null : todayISO(dt);
  }
  function findCol(headers, candidates) {
    const norm = headers.map(h => normText(h).replace(/[^a-z0-9]/g, ''));
    for (const c of candidates) {
      const i = norm.findIndex(h => h === c || h.includes(c));
      if (i >= 0) return i;
    }
    return -1;
  }
  async function importCSVRows(state, text, accountId) {
    const rows = parseCSV(text);
    if (rows.length < 2) return { imported: 0, skipped: 0, error: 'El CSV no tiene filas de datos' };
    const headers = rows[0];
    const iDate = findCol(headers, ['fecha', 'date', 'fechavalor', 'fechaoperacion']);
    const iDesc = findCol(headers, ['concepto', 'descripcion', 'description', 'detalle', 'movimiento', 'memo']);
    const iAmount = findCol(headers, ['importe', 'amount', 'monto', 'cantidad', 'valor']);
    const iDebit = findCol(headers, ['debit', 'debe', 'cargo']);
    const iCredit = findCol(headers, ['credit', 'haber', 'abono']);
    const iPayee = findCol(headers, ['beneficiario', 'payee', 'comercio']);
    const iCat = findCol(headers, ['categoria', 'category']);
    if (iDate < 0 || (iAmount < 0 && iDebit < 0 && iCredit < 0)) {
      return { imported: 0, skipped: 0, error: 'No se reconocen las columnas de fecha e importe' };
    }
    const existing = collectExternalIds(state);
    let imported = 0, skipped = 0;
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const date = parseDateFlexible(row[iDate]);
      if (!date) { skipped++; continue; }
      let amount = 0;
      if (iAmount >= 0) amount = parseAmount(row[iAmount]);
      else {
        const debit = iDebit >= 0 ? parseAmount(row[iDebit]) : 0;
        const credit = iCredit >= 0 ? parseAmount(row[iCredit]) : 0;
        amount = credit - Math.abs(debit);
      }
      if (!amount) { skipped++; continue; }
      const description = String(row[iDesc >= 0 ? iDesc : iPayee] || '').trim() || 'Movimiento importado';
      const payee = iPayee >= 0 ? String(row[iPayee] || '').trim() : '';
      const ext = 'csv:' + (await sha256Hex(`${accountId}|${date}|${amount}|${description}`)).slice(0, 32);
      if (existing.has(ext)) { skipped++; continue; }
      const catTxt = iCat >= 0 ? String(row[iCat] || '').trim() : '';
      let categoryId = null;
      if (catTxt) {
        const c = state.categories.find(x => normText(x.name) === normText(catTxt));
        if (c) categoryId = c.id;
      }
      const type = amount < 0 ? 'expense' : 'income';
      if (!categoryId) categoryId = autoCategorize(state, description, payee, type);
      state.transactions.push({
        id: randomId('tx'), date, accountId, type, amount: round2(Math.abs(amount)),
        currency: state.settings.currency, categoryId: categoryId || (type === 'income' ? 'cat_other_income' : 'cat_other'),
        payee, note: description, externalId: ext, source: 'csv', createdAt: new Date().toISOString()
      });
      existing.add(ext);
      imported++;
    }
    const transfersLinked = linkTransfers(state);
    return { imported, skipped, transfersLinked };
  }
  async function importOFX(state, text, accountId) {
    const blocks = String(text || '').match(/<STMTTRN>[\s\S]*?<\/STMTTRN>/gi) || [];
    if (!blocks.length) return { imported: 0, skipped: 0, error: 'No se encontraron movimientos OFX' };
    const existing = collectExternalIds(state);
    let imported = 0, skipped = 0;
    for (const block of blocks) {
      const get = (tag) => {
        const m = block.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, 'i'));
        return m ? m[1].trim() : '';
      };
      const amount = parseAmount(get('TRNAMT'));
      const date = parseDateFlexible(get('DTPOSTED'));
      if (!date || !amount) { skipped++; continue; }
      const fitid = get('FITID');
      const name = get('NAME') || get('MEMO') || get('PAYEE') || 'Movimiento OFX';
      const memo = get('MEMO');
      const ext = 'ofx:' + (fitid ? (await sha256Hex(`${accountId}|${fitid}`)).slice(0, 32) : (await sha256Hex(`${accountId}|${date}|${amount}|${name}`)).slice(0, 32));
      if (existing.has(ext)) { skipped++; continue; }
      const type = amount < 0 ? 'expense' : 'income';
      state.transactions.push({
        id: randomId('tx'), date, accountId, type, amount: round2(Math.abs(amount)),
        currency: state.settings.currency, categoryId: autoCategorize(state, name, memo, type) || (type === 'income' ? 'cat_other_income' : 'cat_other'),
        payee: name, note: memo && memo !== name ? memo : '', externalId: ext, source: 'ofx', createdAt: new Date().toISOString()
      });
      existing.add(ext);
      imported++;
    }
    const transfersLinked = linkTransfers(state);
    return { imported, skipped, transfersLinked };
  }
  function csvQuote(v) {
    const s = String(v == null ? '' : v);
    return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCSV(state) {
    const accName = id => (state.accounts.find(a => a.id === id) || {}).name || '';
    const catName = id => (state.categories.find(c => c.id === id) || {}).name || '';
    const lines = [['Fecha', 'Cuenta', 'Tipo', 'Categoría', 'Descripción', 'Beneficiario', 'Importe', 'Moneda'].map(csvQuote).join(',')];
    const sorted = state.transactions.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    for (const t of sorted) {
      if (t.isGroup) continue;
      const signed = t.type === 'expense' ? -Number(t.amount) : t.type === 'income' ? Number(t.amount) : -Number(t.amount);
      const typeLabel = t.type === 'expense' ? 'Gasto' : t.type === 'income' ? 'Ingreso' : 'Transferencia';
      lines.push([
        t.date, accName(t.accountId), typeLabel, catName(t.categoryId), t.note || '', t.payee || '',
        String(round2(signed)).replace('.', ','), t.currency || state.settings.currency
      ].map(csvQuote).join(','));
    }
    return lines.join('\n');
  }

  // ---------- transporte HTTP (AndroidBridge o fetch) ----------
  let transport = null;
  const pendingHttp = new Map();
  function setTransport(fn) { transport = fn; }
  function bridgeHttpRequest(method, url, headers, body) {
    return new Promise((resolve, reject) => {
      if (typeof AndroidBridge === 'undefined' || !AndroidBridge.httpRequest) {
        reject(new Error('Puente nativo no disponible'));
        return;
      }
      const id = randomId('http');
      pendingHttp.set(id, { resolve, reject });
      try {
        AndroidBridge.httpRequest(id, method, url, JSON.stringify(headers || {}), body == null ? '' : JSON.stringify(body));
      } catch (e) {
        pendingHttp.delete(id);
        reject(e);
      }
    });
  }
  if (typeof window !== 'undefined') {
    window.__extraBridge = window.__extraBridge || {};
    window.__bridgeResult = function (id, result) {
      const extra = window.__extraBridge && window.__extraBridge[id];
      if (extra) {
        delete window.__extraBridge[id];
        extra(result);
        return;
      }
      const p = pendingHttp.get(id);
      if (!p) return;
      pendingHttp.delete(id);
      if (result && result.error) p.reject(new Error(result.error));
      else p.resolve(result);
    };
  }
  let appLogger = null;
  function setLogger(fn) { appLogger = fn; }
  function logLine(level, msg) {
    try { if (appLogger) appLogger(level, String(msg)); } catch (e) { /* no romper */ }
  }
  function createSocket(url, headers) {
    if (typeof AndroidBridge !== 'undefined' && AndroidBridge.wsConnect && typeof window !== 'undefined') {
      window.__sockets = window.__sockets || {};
      window.__wsEvent = window.__wsEvent || function (id, json) {
        const ws = window.__sockets && window.__sockets[id];
        if (!ws) return;
        let ev;
        try { ev = JSON.parse(json); } catch (e) { return; }
        if (ev.type === 'open') { ws.readyState = 1; if (ws.onopen) ws.onopen({}); }
        else if (ev.type === 'message') { if (ws.onmessage) ws.onmessage({ data: ev.data }); }
        else if (ev.type === 'error') { ws.__lastError = ev.message; if (ws.onerror) ws.onerror({ message: ev.message }); }
        else if (ev.type === 'close') {
          ws.readyState = 3;
          delete window.__sockets[id];
          if (ws.onclose) ws.onclose({ code: ev.code || 1000, reason: ev.reason || '' });
        }
      };
      const id = randomId('ws');
      const ws = {
        readyState: 0, onopen: null, onmessage: null, onerror: null, onclose: null, __native: true, __id: id, __lastError: '',
        send(data) {
          if (this.readyState !== 1) throw new Error('WebSocket no conectado');
          AndroidBridge.wsSend(id, String(data));
        },
        close() {
          if (this.readyState === 3) return;
          this.readyState = 3;
          try { AndroidBridge.wsClose(id); } catch (e) { /* ignorar */ }
          if (window.__sockets) delete window.__sockets[id];
        }
      };
      window.__sockets[id] = ws;
      try { AndroidBridge.wsConnect(id, url, JSON.stringify(headers || {})); }
      catch (e) { setTimeout(() => { if (ws.onerror) ws.onerror({ message: e.message || 'Error WebSocket' }); }, 0); }
      return ws;
    }
    return new WebSocket(url);
  }
  function bridgeCall(id, invoke, timeoutMs) {
    return new Promise((resolve, reject) => {
      let done = false;
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        delete window.__extraBridge[id];
        reject(new Error('Tiempo de espera agotado'));
      }, timeoutMs || 60000);
      window.__extraBridge[id] = function (result) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (result && result.error) reject(new Error(result.error));
        else resolve(result);
      };
      try { invoke(); } catch (e) { done = true; clearTimeout(timer); reject(e); }
    });
  }
  function saveFileNative(filename, mime, base64) {
    if (typeof AndroidBridge === 'undefined' || !AndroidBridge.saveFile) {
      return Promise.reject(new Error('Guardado nativo no disponible'));
    }
    const id = randomId('file');
    return bridgeCall(id, () => AndroidBridge.saveFile(id, filename, mime, base64), 60000);
  }
  function takeScreenshotNative() {
    if (typeof AndroidBridge === 'undefined' || !AndroidBridge.takeScreenshot) {
      return Promise.reject(new Error('Captura nativa no disponible'));
    }
    const id = randomId('shot');
    return bridgeCall(id, () => AndroidBridge.takeScreenshot(id), 20000);
  }
  function openImageNative(uri) {
    try {
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.openImage && uri) AndroidBridge.openImage(uri);
    } catch (e) { /* opcional */ }
  }
  function biometricStatus() {
    try {
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.biometricStatus) {
        const raw = AndroidBridge.biometricStatus();
        const st = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return { available: !!(st && st.available), enabled: !!(st && st.enabled) };
      }
    } catch (e) { /* opcional */ }
    return { available: false, enabled: false };
  }
  function biometricEnrollNative(pin, title, subtitle, negative) {
    if (typeof AndroidBridge === 'undefined' || !AndroidBridge.biometricEnroll) {
      return Promise.reject(new Error('Biometría no disponible en este dispositivo'));
    }
    const id = randomId('bio');
    return bridgeCall(id, () => AndroidBridge.biometricEnroll(id, String(pin || ''), title || '', subtitle || '', negative || ''), 120000);
  }
  function biometricUnlockNative(title, subtitle, negative) {
    if (typeof AndroidBridge === 'undefined' || !AndroidBridge.biometricUnlock) {
      return Promise.reject(new Error('Biometría no disponible en este dispositivo'));
    }
    const id = randomId('bio');
    return bridgeCall(id, () => AndroidBridge.biometricUnlock(id, title || '', subtitle || '', negative || ''), 120000);
  }
  function biometricDisableNative() {
    try {
      if (typeof AndroidBridge !== 'undefined' && AndroidBridge.biometricDisable) AndroidBridge.biometricDisable();
    } catch (e) { /* opcional */ }
  }
  async function httpJson(method, url, headers, body) {
    if (transport) {
      const res = await transport(method, url, headers || {}, body);
      let parsed = res.body;
      if (typeof parsed === 'string') { try { parsed = parsed ? JSON.parse(parsed) : {}; } catch (e) { /* texto */ } }
      return { status: res.status, ok: res.ok !== undefined ? res.ok : (res.status >= 200 && res.status < 300), body: parsed, text: typeof res.body === 'string' ? res.body : JSON.stringify(res.body), setCookies: res.setCookies || [] };
    }
    const res = await bridgeHttpRequest(method, url, headers || {}, body);
    let parsed = res.body;
    if (typeof parsed === 'string') { try { parsed = parsed ? JSON.parse(parsed) : {}; } catch (e) { /* texto */ } }
    return { status: res.status, ok: res.ok, body: parsed, text: typeof res.body === 'string' ? res.body : '', setCookies: res.setCookies || [] };
  }

  // ---------- Enable Banking ----------
  function pemToDer(pem) {
    const text = String(pem || '').replace(/\\n/g, '\n').trim();
    const m = text.match(/-----BEGIN ([A-Z ]+)-----([\s\S]+?)-----END \1-----/);
    if (!m) throw new Error('Clave privada PEM no válida');
    const label = m[1];
    if (!/PRIVATE KEY/.test(label)) throw new Error('La clave debe ser una clave privada PEM');
    const b64 = m[2].replace(/\s+/g, '');
    return { der: b64ToBytes(b64), pkcs8: label === 'PRIVATE KEY' };
  }
  const jwtCache = new Map();
  async function makeEnableBankingJwt(appId, pem) {
    if (!appId || !pem) throw new Error('Faltan App ID o clave privada de Enable Banking');
    const cacheKey = appId + '|' + pem.slice(0, 80) + '|' + pem.length;
    const now = Math.floor(Date.now() / 1000);
    const cached = jwtCache.get(cacheKey);
    if (cached && cached.exp - 600 > now) return cached.token;
    const { der } = pemToDer(pem);
    const subtle = getCrypto().subtle;
    const key = await subtle.importKey(
      'pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']
    );
    const header = strToB64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: appId }));
    const payload = strToB64Url(JSON.stringify({
      iss: 'enablebanking.com', aud: 'api.enablebanking.com', iat: now, exp: now + 3500
    }));
    const signingInput = `${header}.${payload}`;
    const sig = await subtle.sign('RSASSA-PKCS1-v1_5', key, te().encode(signingInput));
    const token = `${signingInput}.${bytesToB64Url(new Uint8Array(sig))}`;
    jwtCache.set(cacheKey, { token, exp: now + 3500 });
    return token;
  }
  class EBError extends Error {
    constructor(message, status, body) { super(message); this.name = 'EBError'; this.status = status; this.body = body; }
  }
  function ebErrorMessage(body, fallback) {
    if (!body) return fallback;
    if (typeof body === 'string') return body.slice(0, 300) || fallback;
    const d = body.detail || body.message || body.error;
    if (typeof d === 'string') return d;
    if (d && typeof d === 'object') return d.message || d.error || JSON.stringify(d).slice(0, 300);
    if (Array.isArray(body.errors)) return body.errors.map(e => (e && (e.message || e.title)) || '').filter(Boolean).join('; ') || fallback;
    return fallback;
  }
  async function ebRequest(creds, method, path, opts) {
    opts = opts || {};
    const token = await makeEnableBankingJwt(creds.appId, creds.privateKeyPem);
    const headers = Object.assign({
      Authorization: 'Bearer ' + token,
      Accept: 'application/json',
      'User-Agent': 'SecuroLocal/1.0'
    }, opts.headers || {});
    let url = EB_API + path;
    if (opts.query) {
      const q = new URLSearchParams();
      Object.keys(opts.query).forEach(k => { if (opts.query[k] !== undefined && opts.query[k] !== null && opts.query[k] !== '') q.set(k, opts.query[k]); });
      const qs = q.toString();
      if (qs) url += '?' + qs;
    }
    const res = await httpJson(method, url, headers, opts.body || null);
    if (!res.ok) {
      const msg = ebErrorMessage(res.body, `Enable Banking respondió ${res.status}`);
      const err = new EBError(msg, res.status, res.body);
      if (res.status === 401 || res.status === 410) err.code = 'session_expired';
      if (res.status === 429) err.code = 'rate_limited';
      throw err;
    }
    return res.body || {};
  }
  async function ebListAspsps(creds, country) {
    const data = await ebRequest(creds, 'GET', '/aspsps', { query: country ? { country: country.toUpperCase() } : null });
    return (data.aspsps || []).map(a => ({
      name: a.name || '', country: (a.country || '').toUpperCase(), logo: a.logo || '',
      bic: a.bic || '', psuTypes: a.psu_types || [], maxConsentDays: a.maximum_consent_validity || null,
      requiredPsuHeaders: a.required_psu_headers || null
    })).sort((a, b) => (a.country + a.name).localeCompare(b.country + b.name));
  }
  function ebValidUntil(days) {
    const d = new Date(Date.now() + ((Math.min(days || 179, 179) * 86400000)) - 10 * 60000);
    return d.toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
  async function ebStartAuth(creds, opts) {
    const body = {
      access: { valid_until: ebValidUntil(opts.validUntilDays) },
      aspsp: { name: opts.bankName, country: String(opts.country || '').toUpperCase() },
      state: opts.state,
      redirect_url: opts.redirectUrl,
      psu_type: opts.psuType || 'personal'
    };
    const data = await ebRequest(creds, 'POST', '/auth', { body });
    if (!data.url) throw new Error('Enable Banking no devolvió la URL de autorización');
    return data.url;
  }
  async function ebExchangeCode(creds, code) {
    return ebRequest(creds, 'POST', '/sessions', { body: { code } });
  }
  async function ebGetSession(creds, sessionId) {
    return ebRequest(creds, 'GET', `/sessions/${encodeURIComponent(sessionId)}`);
  }
  async function ebGetAccountDetails(creds, uid, psuHeaders) {
    return ebRequest(creds, 'GET', `/accounts/${encodeURIComponent(uid)}/details`, { headers: psuHeaders || {} });
  }
  async function ebGetBalances(creds, uid, psuHeaders) {
    return ebRequest(creds, 'GET', `/accounts/${encodeURIComponent(uid)}/balances`, { headers: psuHeaders || {} });
  }
  async function ebGetTransactions(creds, uid, opts) {
    opts = opts || {};
    const all = [];
    let continuation = null;
    const seen = new Set();
    for (let page = 0; page < 100; page++) {
      const query = { date_from: opts.dateFrom };
      if (opts.dateTo) query.date_to = opts.dateTo;
      if (opts.strategy) query.strategy = opts.strategy;
      if (continuation) query.continuation_key = continuation;
      const data = await ebRequest(creds, 'GET', `/accounts/${encodeURIComponent(uid)}/transactions`, { query, headers: opts.psuHeaders || {} });
      const body = data.transactions;
      if (Array.isArray(body)) {
        for (const raw of body) all.push({ raw, status: ebTxnStatus(raw) });
      } else if (body && typeof body === 'object') {
        for (const raw of body.booked || []) {
          const st = ebTxnStatus(raw);
          all.push({ raw, status: st === 'cancelled' ? 'cancelled' : st === 'pending' ? 'pending' : 'posted' });
        }
        for (const raw of body.pending || []) {
          const st = ebTxnStatus(raw);
          all.push({ raw, status: st === 'cancelled' ? 'cancelled' : 'pending' });
        }
      }
      const next = data.continuation_key || null;
      if (!next || seen.has(next)) break;
      seen.add(next);
      continuation = next;
    }
    return all;
  }
  function ebTxnStatus(raw) {
    const st = String((raw && raw.status) || '').toUpperCase();
    if (st === 'CNCL' || st === 'RJCT') return 'cancelled';
    if (['PDNG', 'PENDING', 'HOLD', 'SCHD'].includes(st)) return 'pending';
    if (st === 'OTHR' && !String(raw.entry_reference || '').trim()) return 'pending';
    return 'posted';
  }
  function ebEntryDate(raw) {
    const ok = (v) => /^\d{4}-\d{2}-\d{2}/.test(String(v || ''));
    const tx = ok(raw.transaction_date) ? String(raw.transaction_date).slice(0, 10) : null;
    if (tx) return tx;
    const value = ok(raw.value_date) ? String(raw.value_date).slice(0, 10) : null;
    const booking = ok(raw.booking_date) ? String(raw.booking_date).slice(0, 10) : null;
    if (value && booking) return value < booking ? value : booking;
    return value || booking;
  }
  function ebRemittance(v) {
    if (Array.isArray(v)) return v.filter(Boolean).join(' ').trim();
    return String(v || '').trim();
  }
  function ebCounterparty(raw, party) {
    const obj = raw[party];
    let name = obj && typeof obj === 'object' ? obj.name : null;
    if (!name) name = raw[`${party}_name`];
    if (!name) {
      const ult = raw[`ultimate_${party}`];
      if (ult && typeof ult === 'object') name = ult.name;
    }
    if (!name) {
      const acc = raw[`${party}_account`];
      if (acc && typeof acc === 'object') name = acc.holder_name || acc.name;
    }
    return String(name || '').trim();
  }
  function extractPayeeFromText(text) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    const m = s.match(/\bbizum\b(?:\s+(?:recibido|enviado|recibida|enviada))?\s*(?:de|a|por|:|-|–)\s*(.+)$/i);
    if (!m) return '';
    let name = m[1].trim().replace(/^[\-–:]\s*/, '').trim();
    if (name.length > 80) name = name.slice(0, 80).trim();
    if (!name || /^(bizum|ingreso|transferencia|pago)$/i.test(name)) return '';
    return name;
  }
  function ebCounterpartyId(raw, party) {
    const obj = raw[party];
    if (!obj || typeof obj !== 'object') return '';
    const acct = obj.account || obj;
    const id = (acct && acct.iban) || (acct && acct.other && acct.other.identification) || '';
    return String(id || obj.name || '');
  }
  function ebMaskLast4(ident) {
    const s = String(ident || '').replace(/\s+/g, '');
    return s.length >= 4 ? '•••• ' + s.slice(-4) : '';
  }
  async function ebTransactionExternalId(raw, amountObj, stableAccountId) {
    const entryRef = String(raw.entry_reference || '').trim();
    const amountStr = String(amountObj.amount || '');
    const currency = String(amountObj.currency || '');
    const remittance = ebRemittance(raw.remittance_information).slice(0, 80);
    const creditorId = ebCounterpartyId(raw, 'creditor');
    const debtorId = ebCounterpartyId(raw, 'debtor');
    const indicator = String(raw.credit_debit_indicator || '').toUpperCase();
    let parts;
    if (entryRef && entryRef !== '0') {
      parts = [stableAccountId, entryRef, amountStr, currency, raw.booking_date || '', raw.value_date || '',
        raw.transaction_date || '', indicator, remittance, creditorId, debtorId];
    } else {
      parts = [stableAccountId, raw.booking_date || '', raw.value_date || '', raw.transaction_date || '',
        amountStr, currency, indicator, remittance, creditorId, debtorId];
    }
    return 'eb:' + (await sha256Hex(parts.join('|'))).slice(0, 40);
  }
  function ebPickBalance(balances) {
    const order = ['CLBD', 'ITAV', 'CLAV', 'XPCD', 'OPBD', 'OPAV'];
    const list = Array.isArray(balances) ? balances : [];
    for (const type of order) {
      const found = list.find(b => String(b.balance_type || b.type || '').toUpperCase() === type);
      if (found) return found;
    }
    return list[0] || null;
  }
  function balanceAmountOf(b) {
    if (!b) return null;
    const amt = b.balance_amount || b.amount || b;
    if (amt && typeof amt === 'object') return { amount: parseAmount(amt.amount), currency: amt.currency || '' };
    return { amount: parseAmount(amt), currency: b.currency || '' };
  }
  function ebAccountType(cashType) {
    const map = { CACC: 'checking', SVGS: 'savings', CARD: 'credit_card', CASH: 'checking', LOAN: 'checking', OTHR: 'checking' };
    return map[String(cashType || '').toUpperCase()] || 'checking';
  }
  function ebAccountIdentifier(raw) {
    const aid = raw.account_id;
    if (aid && typeof aid === 'object') {
      if (aid.iban) return String(aid.iban);
      if (aid.other && aid.other.identification) return String(aid.other.identification);
    }
    for (const entry of raw.all_account_ids || []) {
      if (entry && entry.identification) return String(entry.identification);
    }
    return '';
  }
  async function getPublicIp() {
    try {
      const res = await httpJson('GET', 'https://api.ipify.org?format=json', { Accept: 'application/json' }, null);
      if (res.ok && res.body && res.body.ip) return String(res.body.ip);
    } catch (e) { /* opcional */ }
    return '';
  }
  async function ebSyncConnection(state, connection, creds, opts) {
    opts = opts || {};
    const progress = opts.onProgress || (() => {});
    const today = opts.today || todayISO();
    const summary = { accounts: 0, createdAccounts: 0, imported: 0, skipped: 0, errors: [], sessionExpired: false };
    progress('Comprobando sesión del banco…');
    let session;
    try {
      session = await ebGetSession(creds, connection.sessionId);
    } catch (e) {
      if (e.code === 'session_expired' || e.status === 401 || e.status === 410) {
        connection.status = 'expired';
        summary.sessionExpired = true;
        summary.errors.push('La sesión del banco ha caducado. Vuelve a conectar el banco.');
        return summary;
      }
      throw e;
    }
    const status = String(session.status || '').toUpperCase();
    if (['EXPIRED', 'REVOKED', 'CLOSED', 'CANCELLED', 'INVALID'].includes(status)) {
      connection.status = 'expired';
      summary.sessionExpired = true;
      summary.errors.push('La sesión del banco ha caducado. Vuelve a conectar el banco.');
      return summary;
    }
    connection.status = 'active';
    if (session.aspsp && session.aspsp.name) connection.aspspName = session.aspsp.name;
    if (session.access && session.access.valid_until) connection.validUntil = session.access.valid_until;

    // cuentas de la sesión
    let accountEntries = [];
    for (const entry of session.accounts_data || []) {
      if (entry && (entry.uid || entry.account_uid)) {
        accountEntries.push({ uid: entry.uid || entry.account_uid, stableId: entry.identification_hash || null });
      }
    }
    if (!accountEntries.length) {
      for (const a of session.accounts || []) {
        if (typeof a === 'string') accountEntries.push({ uid: a, stableId: null });
      }
    }
    if (!accountEntries.length) {
      summary.errors.push('El banco no devolvió cuentas. En modo restringido debes vincular tus cuentas en el panel de Enable Banking.');
      return summary;
    }

    // cabeceras PSU si el banco las pide
    let psuHeaders = {};
    try {
      const aspspName = (session.aspsp && session.aspsp.name) || connection.aspspName;
      const country = (session.aspsp && session.aspsp.country) || connection.country;
      const banks = await ebListAspsps(creds, country);
      const bank = banks.find(b => b.name === aspspName);
      if (bank && bank.maxConsentDays) connection.maxConsentDays = bank.maxConsentDays;
      const required = (bank && bank.requiredPsuHeaders) || [];
      if (required.length) {
        const ip = await getPublicIp();
        for (const h of required) {
          if (/psu-ip-address/i.test(h) && ip) psuHeaders[h] = ip;
          else if (/psu-user-agent/i.test(h)) psuHeaders[h] = 'Mozilla/5.0 (Linux; Android) SecuroLocal/1.0';
        }
      }
    } catch (e) { /* las cabeceras PSU son best-effort */ }

    const isInitial = !connection.lastSync;
    for (const entry of accountEntries) {
      const uid = entry.uid;
      try {
        progress(`Leyendo cuenta ${summary.accounts + 1} de ${accountEntries.length}…`);
        const details = await ebGetAccountDetails(creds, uid, psuHeaders);
        const stableId = entry.stableId || details.identification_hash || connection.accountCache?.[uid]?.stableId || uid;
        const ident = ebAccountIdentifier(details);
        const type = ebAccountType(details.cash_account_type);
        const name = details.display_name || details.product || details.name || 'Cuenta';
        let currency = safeCurrency(details.currency, state.settings.currency);
        let balanceObj = null;
        try {
          const balResp = await ebGetBalances(creds, uid, psuHeaders);
          const balances = balResp.balances || [];
          const picked = ebPickBalance(balances);
          balanceObj = balanceAmountOf(picked);
          if (balanceObj && validCurrency(balanceObj.currency)) currency = balanceObj.currency.trim().toUpperCase();
          if (type === 'credit_card' && ['ITAV', 'CLAV'].includes(String((picked && (picked.balance_type || picked.type)) || '').toUpperCase())) {
            const limit = details.credit_limit ? parseAmount(details.credit_limit.amount || details.credit_limit) : null;
            if (limit != null && balanceObj) {
              const debt = limit - balanceObj.amount;
              balanceObj = { amount: -Math.abs(debt), currency: balanceObj.currency || currency };
            }
          }
        } catch (e) {
          if (e.code === 'session_expired') throw e;
          summary.errors.push(`${name}: no se pudo leer el saldo (${e.message})`);
        }
        // buscar o crear cuenta local
        let account = state.accounts.find(a => a.bank && a.bank.connectionId === connection.id && a.bank.stableId === stableId);
        if (!account) account = state.accounts.find(a => a.bank && a.bank.connectionId === connection.id && a.bank.uid === uid);
        if (!account) {
          account = {
            id: randomId('acc'), name, type, initialBalance: 0, currency, archived: false,
            bank: { provider: 'enable_banking', connectionId: connection.id, uid, stableId, mask: ebMaskLast4(ident) },
            createdAt: new Date().toISOString()
          };
          state.accounts.push(account);
          summary.createdAccounts++;
        } else {
          account.name = account.name && account.name !== 'Cuenta' ? account.name : name;
          account.type = type || account.type;
          account.currency = safeCurrency(currency, account.currency || state.settings.currency);
          account.bank.uid = uid;
          account.bank.stableId = stableId;
          account.bank.mask = ebMaskLast4(ident) || account.bank.mask;
        }

        // transacciones
        let dateFrom;
        let queryOpts;
        if (isInitial) {
          const days = Math.max(30, Number(opts.initialDays) || 730);
          dateFrom = addDaysISO(today, -days);
          queryOpts = { dateFrom, strategy: 'longest' };
        } else {
          dateFrom = addDaysISO(connection.lastSync, -7);
          queryOpts = { dateFrom, dateTo: today };
        }
        progress(`Descargando movimientos de ${account.name}…`);
        let rawList;
        try {
          rawList = await ebGetTransactions(creds, uid, { ...queryOpts, psuHeaders });
        } catch (e) {
          // algunos bancos rechazan strategy/ventanas largas: reintentar con 90 días
          if (isInitial && e.status && e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 429) {
            rawList = await ebGetTransactions(creds, uid, { dateFrom: addDaysISO(today, -90), dateTo: today, psuHeaders });
          } else throw e;
        }
        const existingExt = collectExternalIds(state);
        for (const item of rawList) {
          if (item.status !== 'posted') { summary.skipped++; continue; }
          const raw = item.raw || {};
          const amountObj = raw.transaction_amount || {};
          let amount = parseAmount(amountObj.amount);
          if (!amount) { summary.skipped++; continue; }
          let indicator = String(raw.credit_debit_indicator || '').toUpperCase();
          if (indicator !== 'DBIT' && indicator !== 'CRDT') indicator = amount < 0 ? 'DBIT' : 'CRDT';
          amount = Math.abs(amount);
          const date = ebEntryDate(raw);
          if (!date) { summary.skipped++; continue; }
          const ext = await ebTransactionExternalId(raw, amountObj, stableId);
          const remittance = ebRemittance(raw.remittance_information);
          const additional = String(raw.additional_information || '').trim();
          const creditor = ebCounterparty(raw, 'creditor');
          const debtor = ebCounterparty(raw, 'debtor');
          // Solo la contraparte: en un gasto el acreedor y en un ingreso el deudor.
          // Si el banco no la envía, se intenta sacar el remitente del concepto (Bizum).
          const counterparty = indicator === 'DBIT' ? creditor : debtor;
          const payee = counterparty || extractPayeeFromText(`${remittance} ${additional}`) || '';
          const type = indicator === 'DBIT' ? 'expense' : 'income';
          const existingTx = state.transactions.find(t =>
            t.externalId === ext || (Array.isArray(t.externalIds) && t.externalIds.includes(ext)));
          if (existingExt.has(ext)) {
            // Actualiza movimientos ya guardados que se importaron sin remitente.
            if (existingTx && payee && !existingTx.payee) existingTx.payee = payee;
            summary.skipped++;
            continue;
          }
          let description = remittance || additional || counterparty;
          description = description.trim().slice(0, 500) || 'Movimiento bancario';
          const categoryId = autoCategorize(state, description, payee, type) ||
            (type === 'income' ? 'cat_other_income' : 'cat_other');
          state.transactions.push({
            id: randomId('tx'), date, accountId: account.id, type, amount: round2(amount),
            currency: safeCurrency(amountObj.currency, account.currency || state.settings.currency),
            categoryId, payee, note: description, externalId: ext, source: 'enable_banking',
            bank: { connectionId: connection.id, uid, entryReference: raw.entry_reference || '' },
            createdAt: new Date().toISOString()
          });
          existingExt.add(ext);
          summary.imported++;
        }
        // ajustar saldo inicial para que el saldo calculado coincida con el del banco
        if (balanceObj && isFinite(balanceObj.amount)) {
          let effects = 0;
          for (const tx of state.transactions) effects += txEffectOnAccount(tx, account.id);
          account.initialBalance = round2(balanceObj.amount - effects);
          account.syncedBalance = round2(balanceObj.amount);
          account.syncedAt = new Date().toISOString();
        }
        if (!connection.accountCache) connection.accountCache = {};
        connection.accountCache[uid] = { stableId, name, type, currency, mask: ebMaskLast4(ident) };
        summary.accounts++;
      } catch (e) {
        if (e.code === 'session_expired' || e.status === 401 || e.status === 410) {
          connection.status = 'expired';
          summary.sessionExpired = true;
          summary.errors.push('La sesión del banco ha caducado. Vuelve a conectar el banco.');
          break;
        }
        summary.errors.push(`Cuenta ${uid}: ${e.message || e}`);
      }
    }
    summary.transfersLinked = linkTransfers(state);
    connection.lastSync = today;
    connection.lastSyncAt = new Date().toISOString();
    if (!summary.sessionExpired) connection.status = 'active';
    progress('Sincronización terminada');
    return summary;
  }
  function parseCallbackUrl(url) {
    const out = { code: '', state: '', error: '', errorDescription: '' };
    if (!url) return out;
    const s = String(url);
    const qi = s.indexOf('?');
    const query = qi >= 0 ? s.slice(qi + 1) : s;
    const params = new URLSearchParams(query);
    out.code = params.get('code') || '';
    out.state = params.get('state') || '';
    out.error = params.get('error') || '';
    out.errorDescription = params.get('error_description') || params.get('error_message') || '';
    return out;
  }
  function savePendingAuth(obj) {
    if (obj) localStorage.setItem(PENDING_AUTH_KEY, JSON.stringify(obj));
    else localStorage.removeItem(PENDING_AUTH_KEY);
  }
  function loadPendingAuth() {
    try { const raw = localStorage.getItem(PENDING_AUTH_KEY); return raw ? JSON.parse(raw) : null; }
    catch (e) { return null; }
  }

  return {
    VAULT_KEY, PENDING_AUTH_KEY, KDF_ITERATIONS, EB_API,
    ACCOUNT_TYPES, FREQUENCIES, CURRENCIES, BUILTIN_RULES,
    te, td, bytesToB64, b64ToBytes, bytesToB64Url, strToB64Url, randomBytes, randomId, uuid,
    sha256Hex, esc, todayISO, monthOf, addDaysISO, addMonthsISO, parseAmount, round2,
    deriveKey, encryptJSON, decryptJSON, loadVaultRaw, saveVaultRaw, vaultExists,
    createVault, unlockVault, writeVault, changePin, makeBackup, readBackup,
    defaultCategories, defaultState, normalizeState, validCurrency, safeCurrency,
    txEffectOnAccount, computeAccountBalance, activeAccounts, totalBalance, monthTransactions,
    monthSummary, budgetStatus, goalInfo, nextDateFor, generateRecurring, normText, autoCategorize,
    txExternalIds, collectExternalIds, textSimilarity, linkTransfers, ruleMatches, applyRulesToTransactions, ensureTradeRepublicRules, TR_AUTO_RULES, investCategoryForType, investmentMonthSummary, investmentMonthPerformance, investmentTransactions, investmentTxKind, isInvestmentTx, trLedgerForMonth, trNormalizeChartPoints, trChartMonth, parseTrOpenOrder, trParseGermanNumber, trDetailRows, trBuildTradeFromDetail, trIsTradeEvent,
    groupMembers, groupAmountFor, recomputeGroup, dissolveGroup,
    dayDiff, daysInclusive, netExpenseOfTx, dailyBudgetInfo, createDailyBudget,
    updateDailyBudget, syncDailyBudget, recalcDailyBudget, dailyBudgetAnalytics,
    calcMortgage, savingsFutureValue, calcSavings,
    normalizeTrPhone, applyTrDelta, trDeviceInfo, mapTrTimelineItem, summarizeInvestments, trSync, trDisconnect, TR_EVENT_LABELS,
    detectDelimiter, parseCSV, parseDateFlexible, importCSVRows, importOFX, exportCSV,
    setTransport, httpJson, getPublicIp, saveFileNative, takeScreenshotNative, openImageNative, bridgeCall,
    biometricStatus, biometricEnrollNative, biometricUnlockNative, biometricDisableNative,
    setLogger, logLine, createSocket,
    pemToDer, makeEnableBankingJwt, EBError, ebRequest, ebListAspsps, ebStartAuth,
    ebExchangeCode, ebGetSession, ebGetAccountDetails, ebGetBalances, ebGetTransactions,
    ebTransactionExternalId, ebPickBalance, balanceAmountOf, ebAccountType, ebAccountIdentifier, extractPayeeFromText,
    ebSyncConnection, parseCallbackUrl, savePendingAuth, loadPendingAuth
  };
});
