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
      settings: { currency: 'EUR', locale: 'es-ES', language: 'es', name: '', createdAt: new Date().toISOString() },
      accounts: [], categories: defaultCategories(), transactions: [], budgets: [], goals: [],
      recurring: [], rules: [],
      dailyBudget: null,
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
    ['accounts', 'categories', 'transactions', 'budgets', 'goals', 'recurring', 'rules'].forEach(k => {
      if (!Array.isArray(out[k])) out[k] = [];
    });
    if (!Array.isArray(out.bank.connections)) out.bank.connections = [];
    if (!out.categories.length) out.categories = defaultCategories();
    out.meta = out.meta || {};
    // Repara monedas ausentes o marcadores ISO como "XXX" que algunos bancos devuelven.
    out.settings.currency = safeCurrency(out.settings.currency, 'EUR');
    out.settings.language = out.settings.language === 'en' ? 'en' : 'es';
    for (const a of out.accounts) a.currency = safeCurrency(a.currency, out.settings.currency);
    for (const tx of out.transactions) {
      const acc = out.accounts.find(a => a.id === tx.accountId);
      tx.currency = safeCurrency(tx.currency, (acc && acc.currency) || out.settings.currency);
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
        db.method = db.method === 'today' ? 'today' : 'split';
        db.dailyBudget = Math.max(0, round2(Number(db.dailyBudget) || 0));
        if (!db.dailyBudget) {
          const days = Math.max(1, Math.round((new Date(db.endDate + 'T12:00:00') - new Date(db.startDate + 'T12:00:00')) / 86400000) + 1);
          db.dailyBudget = round2(db.amount / days);
        }
        if (!okDate(db.lastChangeDate)) db.lastChangeDate = db.startDate;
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
  function monthSummary(state, ym) {
    let income = 0, expense = 0;
    const byCategory = {};
    for (const tx of monthTransactions(state, ym)) {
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
  function autoCategorize(state, description, payee) {
    const hay = normText(`${description || ''} ${payee || ''}`);
    if (!hay.trim()) return null;
    for (const r of state.rules || []) {
      if (!r.value || !r.categoryId) continue;
      const needle = normText(r.value);
      const ok = r.match === 'equals' ? hay.trim() === needle : hay.includes(needle);
      if (ok) {
        const cat = state.categories.find(c => c.id === r.categoryId);
        if (cat) return cat.id;
      }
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
    const daily = round2(Number(db.dailyBudget) || 0);
    const spentToday = (beforeStart || ended) ? 0 : p.spentToday;
    const availableToday = ended ? 0 : round2(daily - spentToday);
    return {
      ...db, today: t, totalDays, elapsedDays, restDays, beforeStart, ended,
      totalSpent: p.totalSpent, spentToday, remaining, dailyBudget: daily,
      availableToday, byDay: p.byDay, byCategory: p.byCategory, expenseCount: p.expenseCount
    };
  }
  function createDailyBudget(state, data, today) {
    const t = today || todayISO();
    const amount = Number(data.amount);
    if (!isFinite(amount) || amount <= 0) throw new Error('El presupuesto debe ser mayor que 0');
    if (!data.startDate || !data.endDate) throw new Error('Indica las fechas del periodo');
    if (data.endDate < data.startDate) throw new Error('La fecha fin no puede ser anterior al inicio');
    const days = Math.max(1, daysInclusive(data.startDate, data.endDate));
    state.dailyBudget = {
      amount: round2(amount), startDate: data.startDate, endDate: data.endDate,
      method: data.method === 'today' ? 'today' : 'split',
      dailyBudget: round2(amount / days), lastChangeDate: data.startDate,
      createdAt: new Date().toISOString()
    };
    // Si el periodo ya empezó antes de hoy, reparte lo que queda entre los días restantes.
    if (t > data.startDate && t <= data.endDate) syncDailyBudget(state, t);
    return dailyBudgetInfo(state, t);
  }
  function updateDailyBudget(state, data, today) {
    return createDailyBudget(state, data, today);
  }
  function syncDailyBudget(state, today) {
    const db = state.dailyBudget;
    if (!db) return false;
    const t = today || todayISO();
    if (t < db.startDate || t > db.endDate) return false;
    if (!db.lastChangeDate) db.lastChangeDate = db.startDate;
    if (t > db.lastChangeDate) {
      const p = dailyPeriodData(state, db, t);
      const remaining = round2(Number(db.amount) - p.totalSpent);
      const restDays = Math.max(1, daysInclusive(t, db.endDate));
      const oldDaily = Number(db.dailyBudget) || 0;
      if (db.method === 'today') {
        db.dailyBudget = Math.max(0, round2(remaining - oldDaily * (restDays - 1)));
      } else {
        db.dailyBudget = Math.max(0, round2(remaining / restDays));
      }
      db.lastChangeDate = t;
      return true;
    }
    return false;
  }
  function recalcDailyBudget(state, mode, today) {
    const db = state.dailyBudget;
    if (!db) return null;
    const t = today || todayISO();
    if (t < db.startDate || t > db.endDate) return null;
    const p = dailyPeriodData(state, db, t);
    const remaining = round2(Number(db.amount) - p.totalSpent);
    const restDays = Math.max(1, daysInclusive(t, db.endDate));
    const oldDaily = Number(db.dailyBudget) || 0;
    if (mode === 'today') {
      db.dailyBudget = Math.max(0, round2(remaining - oldDaily * (restDays - 1)));
    } else {
      db.dailyBudget = Math.max(0, round2(remaining / restDays));
    }
    db.lastChangeDate = t;
    return dailyBudgetInfo(state, t);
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
      if (!categoryId) categoryId = autoCategorize(state, description, payee);
      const type = amount < 0 ? 'expense' : 'income';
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
        currency: state.settings.currency, categoryId: autoCategorize(state, name, memo) || (type === 'income' ? 'cat_other_income' : 'cat_other'),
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
  async function httpJson(method, url, headers, body) {
    if (transport) {
      const res = await transport(method, url, headers || {}, body);
      let parsed = res.body;
      if (typeof parsed === 'string') { try { parsed = parsed ? JSON.parse(parsed) : {}; } catch (e) { /* texto */ } }
      return { status: res.status, ok: res.ok !== undefined ? res.ok : (res.status >= 200 && res.status < 300), body: parsed, text: typeof res.body === 'string' ? res.body : JSON.stringify(res.body) };
    }
    const res = await bridgeHttpRequest(method, url, headers || {}, body);
    let parsed = res.body;
    if (typeof parsed === 'string') { try { parsed = parsed ? JSON.parse(parsed) : {}; } catch (e) { /* texto */ } }
    return { status: res.status, ok: res.ok, body: parsed, text: typeof res.body === 'string' ? res.body : '' };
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
          const categoryId = autoCategorize(state, description, payee) ||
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
    txExternalIds, collectExternalIds, textSimilarity, linkTransfers,
    groupMembers, groupAmountFor, recomputeGroup, dissolveGroup,
    dayDiff, daysInclusive, netExpenseOfTx, dailyBudgetInfo, createDailyBudget,
    updateDailyBudget, syncDailyBudget, recalcDailyBudget, dailyBudgetAnalytics,
    calcMortgage, savingsFutureValue, calcSavings,
    detectDelimiter, parseCSV, parseDateFlexible, importCSVRows, importOFX, exportCSV,
    setTransport, httpJson, getPublicIp, saveFileNative, takeScreenshotNative, openImageNative, bridgeCall,
    pemToDer, makeEnableBankingJwt, EBError, ebRequest, ebListAspsps, ebStartAuth,
    ebExchangeCode, ebGetSession, ebGetAccountDetails, ebGetBalances, ebGetTransactions,
    ebTransactionExternalId, ebPickBalance, balanceAmountOf, ebAccountType, ebAccountIdentifier, extractPayeeFromText,
    ebSyncConnection, parseCallbackUrl, savePendingAuth, loadPendingAuth
  };
});
