/* Zero To One — data, penyimpanan aman, perhitungan, template pesan */
(function () {
  'use strict';
  const Z = window.Z;
  const KEY = 'zto.data.v1';           // kunci sama dengan versi lama → data lama otomatis terbaca & dimigrasi
  const PREV = KEY + '.prev', SNAPD = 'zto.snapd.', SNAPP = 'zto.snapp.', UIKEY = 'zto.ui.v1', CORR = 'zto.corrupt.';
  const STATE_V = 2;

  Z.DEFAULT_TEMPLATE =
    'Halo kak {nama} 👋\n' +
    'Mau ngingetin, akun *{produk}* kakak {kata_berakhir} *{expired}* ya.\n\n' +
    'Mau diperpanjang? Balas *"perpanjang"*, nanti kami proses 😊\n\n' +
    '💡 *Produk lain di Zero To One:*\n' +
    '{rekomendasi}\n\n' +
    'Mau tambah yang mana kak? 🙏';

  const DEFAULT_RECS = () => [
    { id: 'r1', kind: 'product', emoji: '🤖', label: 'ChatGPT', cat: 'ChatGPT 6.1', on: true },
    { id: 'r2', kind: 'product', emoji: '🧠', label: 'Claude Pro', cat: 'Claude AI', on: true },
    { id: 'r3', kind: 'product', emoji: '✨', label: 'Gemini Pro + 5TB', cat: 'Gemini Pro 4.0 + 5TB GDrive', on: true },
    { id: 'r4', kind: 'product', emoji: '🎬', label: 'Gemini Flow 1000 Credit', cat: 'AI Gemini Flow 1000 Credit', on: true },
    { id: 'r5', kind: 'product', emoji: '👨‍👩‍👧', label: 'Famhead Gemini + Flow', cat: 'Famhead Gemini Inc 1000 Flow Credit', on: true },
    { id: 'r6', kind: 'product', emoji: '⚡', label: 'SuperGrok', cat: 'SuperGrok AI', on: true },
    { id: 'r7', kind: 'product', emoji: '🎨', label: 'Canva Pro', cat: 'Canva Pro', on: true },
    { id: 'r8', kind: 'product', emoji: '🎞️', label: 'CapCut Pro', cat: 'CapCut Pro', on: true },
    { id: 'r9', kind: 'product', emoji: '🎥', label: 'Alight Motion', cat: 'Alight Motion', on: true },
    { id: 'r10', kind: 'product', emoji: '📸', label: 'Meitu/Wink', cat: 'Meitu / Wink VIP', on: true },
    { id: 'r11', kind: 'product', emoji: '💻', label: 'Zoom Premium', cat: 'Zoom Premium Host', on: true },
    { id: 'r12', kind: 'text', emoji: '', label: '', cat: '', on: true, text: '📘 E-book "120 Prompt AI untuk Mahasiswa" (promo):\nhttp://lynk.id/ferdiricson/347zq2y2eg7d/checkout' }
  ];
  const DEFAULT_CATS = () => [
    { name: 'Beli Stok / Modal Vendor', type: 'Stok' }, { name: 'Iklan & Promosi', type: 'Operasional' }, { name: 'Biaya Admin / Payment', type: 'Operasional' },
    { name: 'Langganan Tools', type: 'Operasional' }, { name: 'Internet & Pulsa', type: 'Operasional' }, { name: 'Gaji / Bagi Hasil Admin', type: 'Operasional' },
    { name: 'Refund / Ganti Akun Garansi', type: 'Operasional' }, { name: 'Biaya Lain-lain', type: 'Operasional' }, { name: 'Prive (Tarik Pribadi)', type: 'Prive' }
  ];
  const DEFAULTS = () => ({
    v: STATE_V, started: false,
    settings: { theme: 'auto', modalAwal: 0, cadanganPct: 20, warnDays: 3, supplierDefault: '', waApp: 'business', notify: false, lastBackupAt: '', lastClosed: '', pay: { bank: '', rekening: '', atasNama: '', linkApp: '', linkGrup: '' }, pricing: Z.DEFAULT_PRICING() },
    pricelist: [], journal: [], expenses: [], resellers: [], ledger: [], claims: [], books: Z.newBook ? [Z.newBook('Pribadi')] : [],
    categories: DEFAULT_CATS(), template: Z.DEFAULT_TEMPLATE, tpls: {}, recs: DEFAULT_RECS()
  });
  Z.state = DEFAULTS();
  Z.ui = { page: 'dashboard', month: Z.monthKey(Z.todayISO()), chartSpan: 6, jq: '', jfilter: 'all', jsort: 'new', jtab: 'beli', pq: '', pcat: 'all', pvend: 'all', fTab: 'ringkas', eq: '', rq: '', showCost: true };

  /* =========================================================
   *  MIGRASI & NORMALISASI (data v1 → v2, import cadangan lama)
   * ========================================================= */
  const normalize = (s) => {
    const base = DEFAULTS(), st = Object.assign(base, s || {});
    const set = (s && s.settings) || {};
    st.settings = Object.assign(DEFAULTS().settings, set);
    st.settings.pay = Object.assign({ bank: '', rekening: '', atasNama: '', linkApp: '', linkGrup: '' }, set.pay || {});
    const dp = Z.DEFAULT_PRICING(), sp = set.pricing || {};
    st.settings.pricing = Object.assign(dp, sp); if (!Array.isArray(st.settings.pricing.tiers) || !st.settings.pricing.tiers.length) st.settings.pricing.tiers = dp.tiers;
    ['pricelist', 'journal', 'expenses', 'categories', 'recs', 'resellers', 'ledger', 'claims'].forEach((k) => { if (!Array.isArray(st[k])) st[k] = base[k]; });
    if (!st.categories.length) st.categories = DEFAULT_CATS();
    if (!st.template) st.template = Z.DEFAULT_TEMPLATE;
    if (!st.tpls || typeof st.tpls !== 'object') st.tpls = {};
    st.shop = Object.assign({ orders: [], lastPull: 0, ignored: [] }, st.shop && typeof st.shop === 'object' ? st.shop : {});
    const P = st.settings.pricing;
    st.pricelist.forEach((p) => {
      if (!p.id) p.id = Z.uid();
      p.modal = Z.num(p.modal); p.days = Math.max(1, Math.round(Z.num(p.days)) || 30);
      if (!('ovR' in p) && !('ovE' in p)) Z.pricing.migrate(p, P); else Z.pricing.apply(p, P);
    });
    st.journal.forEach((j, i) => { if (j.ts == null) j.ts = Z.dayNum(j.date) * 864e5 + 43200000 + i; if (j.method == null) j.method = ''; });
    st.journal.forEach((j) => { if (j.type && j.type !== 'User Biasa' && !j.resellerId && j.name) {
      const k = Z.nameKey(j.name); let r = st.resellers.find((x) => Z.nameKey(x.name) === k);
      if (!r) { r = { id: Z.uid(), name: Z.normName(j.name), phone: j.phone || '', tier: j.type, joinDate: j.date || Z.todayISO(), vipSince: j.type === 'Reseller VIP' ? j.date : '', failMonths: 0, lastEval: j.type === 'Reseller VIP' ? Z.monthKey(Z.todayISO()) : '', hist: {}, evals: [], note: '', saldoBase: 0 }; st.resellers.push(r); }
      j.resellerId = r.id; } });
    st.resellers.forEach((r) => { r.hist = r.hist || {}; r.evals = r.evals || []; r.failMonths = Z.num(r.failMonths); r.saldoBase = Z.num(r.saldoBase); r.phone = r.phone || ''; });
    st.ledger.forEach((e, i) => { if (e.ts == null) e.ts = Z.dayNum(e.date) * 864e5 + 43200000 + i; });
    if (Z.normBooks) Z.normBooks(st);
    st.v = STATE_V; return st;
  };
  const tryParse = (raw) => { try { const s = JSON.parse(raw); return s && typeof s === 'object' && Array.isArray(s.journal) ? s : null; } catch (e) { return null; } };

  /* =========================================================
   *  PENYIMPANAN: localStorage (tulis langsung) + salinan otomatis + cermin IndexedDB
   * ========================================================= */
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) { /* abaikan */ } };
  const lsKeys = (prefix) => { const out = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(prefix) === 0) out.push(k); } } catch (e) { /* abaikan */ } return out.sort(); };
  Z.loadNote = ''; Z.needIdbRestore = false; Z.loadedOk = true;

  Z.idb = {
    open: () => new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error('no idb')); const r = indexedDB.open('zto-db', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }),
    put: (k, v) => Z.idb.open().then((db) => new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => { db.close(); res(true); }; tx.onerror = () => { db.close(); rej(tx.error); }; })),
    get: (k) => Z.idb.open().then((db) => new Promise((res, rej) => { const g = db.transaction('kv', 'readonly').objectStore('kv').get(k); g.onsuccess = () => { db.close(); res(g.result); }; g.onerror = () => { db.close(); rej(g.error); }; }))
  };
  let idbT, idbPending = null;
  const idbFlush = () => { if (idbPending == null) return Promise.resolve(); const j = idbPending; idbPending = null; return Z.idb.put('data', j).catch(() => {}); };
  Z.idbFlush = idbFlush;
  const idbQueue = (json) => { idbPending = json; clearTimeout(idbT); idbT = setTimeout(idbFlush, 250); };
  window.addEventListener('pagehide', idbFlush); document.addEventListener('visibilitychange', () => { if (document.hidden) idbFlush(); });

  Z.load = function () {
    const raw = lsGet(KEY); let st = null; Z.needIdbRestore = false; Z.loadNote = '';
    if (raw) {
      st = tryParse(raw);
      if (!st) {
        lsSet(CORR + Date.now(), raw); Z.loadNote = 'corrupt';
        const prev = lsGet(PREV); st = prev && tryParse(prev);
        if (!st) { const snaps = lsKeys(SNAPD).concat(lsKeys(SNAPP)).reverse(); for (const k of snaps) { st = tryParse(lsGet(k) || ''); if (st) break; } }
        if (st) Z.loadNote = 'restored-local';
      }
    } else Z.needIdbRestore = true;
    Z.state = st ? normalize(st) : DEFAULTS();
    Z.loadedOk = Z.needIdbRestore ? false : !!st;       // kunci tulis bila data korup & belum pulih (agar tidak menimpa)
    try { const u = JSON.parse(lsGet(UIKEY) || '{}'); ['chartSpan', 'jfilter', 'jsort', 'showCost'].forEach((k) => { if (u[k] != null) Z.ui[k] = u[k]; }); } catch (e) { /* abaikan */ }
  };
  Z.restoreFromIdb = async function () {
    try { const j = await Z.idb.get('data'); const st = j && tryParse(typeof j === 'string' ? j : JSON.stringify(j)); const size = (x) => x.journal.length + x.pricelist.length + x.expenses.length + (x.resellers || []).length + (x.ledger || []).length;
      if (st && size(st) > 0 && (!Z.loadedOk || Z.loadNote === 'restored-local' && size(st) > size(Z.state))) { Z.state = normalize(st); Z.loadedOk = true; Z.save(); return true; } } catch (e) { /* abaikan */ }
    return false;
  };
  Z.reloadFromStorage = function () { const raw = lsGet(KEY), st = raw && tryParse(raw); if (st) { Z.state = normalize(st); Z.loadedOk = true; return true; } return false; };
  const prune = (prefix, keep) => { const ks = lsKeys(prefix); while (ks.length > keep) lsDel(ks.shift()); };
  let prevAt = 0;
  Z.save = function () {
    if (Z.loadedOk === false) { if (!Z._warnedBlock && Z.toast) { Z._warnedBlock = true; Z.toast('Penyimpanan dikunci: data lama rusak & belum dipulihkan. Buka Pengaturan → Data.', 'warn'); } return false; }
    const json = JSON.stringify(Z.state), cur = lsGet(KEY);
    const write = () => {
      if (cur && cur !== json && Date.now() - prevAt > 60000 && lsSet(PREV, cur)) prevAt = Date.now();
      const sk = SNAPD + Z.todayISO();
      if (cur && !lsGet(sk) && tryParse(cur) && (Z.state.journal.length + Z.state.pricelist.length) > 0) { lsSet(sk, cur); prune(SNAPD, 7); }
      return lsSet(KEY, json);
    };
    let ok = write();
    if (!ok) { lsKeys(PREV).concat(lsKeys(SNAPD), lsKeys(SNAPP), lsKeys(CORR)).forEach(lsDel); ok = lsSet(KEY, json); }
    Z.saveError = !ok;
    if (!ok && Z.toast) Z.toast('Penyimpanan penuh / diblokir browser — segera ekspor cadangan!', 'warn');
    idbQueue(json);
    lsSet(UIKEY, JSON.stringify({ chartSpan: Z.ui.chartSpan, jfilter: Z.ui.jfilter, jsort: Z.ui.jsort, showCost: Z.ui.showCost }));
    return ok;
  };
  Z.snapshotNow = function () { const cur = lsGet(KEY); if (cur && tryParse(cur)) { lsSet(SNAPP + Date.now(), cur); prune(SNAPP, 4); } };
  Z.listSnapshots = function () {
    const out = [];
    lsKeys(SNAPD).forEach((k) => out.push({ key: k, label: 'Otomatis harian · ' + Z.dateMed(k.slice(SNAPD.length)) }));
    lsKeys(SNAPP).forEach((k) => { const d = new Date(+k.slice(SNAPP.length)); out.push({ key: k, label: 'Sebelum tindakan besar · ' + Z.dateMed(Z.todayISO()).slice(0, 0) + d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }); });
    return out.map((o) => { const st = tryParse(lsGet(o.key) || ''); return st ? Object.assign(o, { n: st.journal.length, p: st.pricelist.length, e: st.expenses.length }) : null; }).filter(Boolean).reverse();
  };
  Z.restoreSnapshot = function (key) { const st = tryParse(lsGet(key) || ''); if (!st) throw new Error('Salinan rusak'); Z.snapshotNow(); Z.state = normalize(st); Z.loadedOk = true; Z.save(); };
  Z.resetAll = function () { Z.snapshotNow(); const keep = Z.state.settings.lastBackupAt; Z.state = DEFAULTS(); Z.state.settings.lastBackupAt = keep; Z.loadedOk = true; Z.save(); };
  Z.persistInfo = async function () {
    const o = { persisted: null, usage: null };
    try { if (navigator.storage && navigator.storage.persisted) o.persisted = await navigator.storage.persisted(); } catch (e) { /* abaikan */ }
    try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); o.usage = e.usage; o.quota = e.quota; } } catch (e) { /* abaikan */ }
    return o;
  };
  Z.requestPersist = async function () { try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) { /* abaikan */ } return false; };

  /* ---------- cadangan ---------- */
  Z.backupPayload = () => ({ app: 'zero-to-one', version: 2, exportedAt: new Date().toISOString(), data: Z.state });
  Z.exportBackup = function () {
    Z.download(new Blob([JSON.stringify(Z.backupPayload(), null, 1)], { type: 'application/json' }), 'Cadangan-Zero-To-One-' + Z.todayISO() + '.json');
    Z.state.settings.lastBackupAt = Z.todayISO(); Z.save();
  };
  Z.importBackup = function (text) {
    const j = JSON.parse(text);
    if (!j || j.app !== 'zero-to-one' || !j.data || !Array.isArray(j.data.journal || [])) throw new Error('Bukan file cadangan Zero To One.');
    const keep = Z.state.settings.lastBackupAt; Z.snapshotNow();
    const st = normalize(j.data); if (!j.data.recs || !j.data.recs.length) st.recs = DEFAULT_RECS();
    st.started = true; if (!st.settings.lastBackupAt) st.settings.lastBackupAt = keep || '';
    Z.state = st; Z.loadedOk = true; Z.save();
  };

  /* =========================================================
   *  PRICELIST
   * ========================================================= */
  Z.vendorsOf = () => { const out = ['Reborn Store', 'Raflex.id']; Z.state.pricelist.forEach((p) => { if (p.vendor && !out.includes(p.vendor)) out.push(p.vendor); }); return out; };
  Z.vendorOfName = (p) => { const nk = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); return (Z.VENDOR_BY_NAME || {})[nk(p.name)] || (Z.VENDOR_BY_SPEC || {})[String(p.cat || '').split(' ')[0].toLowerCase() + '|' + p.days + '|' + Z.num(p.modal)] || ''; };
  Z.fillVendors = () => { let n = 0, miss = 0; Z.state.pricelist.forEach((p) => { if (p.vendor) return; const v = Z.vendorOfName(p); if (v) { p.vendor = v; n++; } else miss++; }); return { n, miss }; };
  Z.productByName = (name) => Z.state.pricelist.find((p) => p.name === name);
  Z.priceFor = (prod, type) => {
    if (!prod) return 0;
    if (type === 'Reseller Biasa') return Z.num(prod.reseller);
    if (type === 'Reseller VIP') return Z.num(prod.vip != null && prod.vip !== '' ? prod.vip : prod.reseller);
    return Z.num(prod.enduser);
  };
  Z.categoriesOfPricelist = () => { const out = []; Z.state.pricelist.forEach((p) => { if (p.cat && !out.includes(p.cat)) out.push(p.cat); }); return out; };
  Z.BUYER_TYPES = ['User Biasa', 'Reseller Biasa', 'Reseller VIP'];
  Z.recalcPrices = () => { Z.state.pricelist.forEach((p) => Z.pricing.apply(p)); };
  Z.pricingDiff = () => Z.state.pricelist.map((p) => { const c = Z.pricing.calc(Z.num(p.modal), null, null); const withR = Z.pricing.calc(Z.num(p.modal), null, null); return { p, recR: c.recR, recE: withR.recE, curR: Z.num(p.reseller), curE: Z.num(p.enduser), manualR: p.ovR != null, manualE: p.ovE != null }; }).filter((x) => x.manualR || x.manualE);
  Z.avgVipDiscount = () => { const l = Z.state.pricelist; return l.length ? l.reduce((s, p) => s + (Z.num(p.reseller) - Z.num(p.vip)), 0) / l.length : 0; };

  /* =========================================================
   *  JURNAL: baris turunan
   * ========================================================= */
  // Garansi (hari) dibaca dari nama produk: FulGar/Full Garansi = sama dengan durasi; "Gar 25H" = 25 hari; NoGar/Tanpa Garansi = 0. '' = tidak diketahui (dianggap sama dengan durasi).
  Z.garansiDefault = function (name, days) {
    const s = String(name || '').toLowerCase();
    if (/no ?gar|tanpa garansi|non ?garansi/.test(s)) return 0;
    let m = s.match(/\bgar(?:ansi)?\s*(\d+)\s*(?:h|hr|hari)\b/); if (m) return Z.num(m[1]);
    m = s.match(/\bgar(?:ansi)?\s*(\d+)\s*(?:b|bln|bulan)\b/); if (m) return Z.num(m[1]) * 30;
    if (/ful+ ?gar|full ?garansi|garansi sesuai|sesuai (?:durasi|paket)/.test(s)) return Z.num(days) || '';
    return '';
  };
  Z.jr = function (j) {
    const today = Z.todayISO();
    const expiry = j.expiry || (j.date && j.days ? Z.addDays(j.date, j.days) : '');
    const sisa = expiry ? Z.diffDays(expiry, today) : null;
    const warn = Z.num(Z.state.settings.warnDays) || 3;
    let status = ''; if (sisa !== null) status = sisa <= 0 ? 'Expired' : sisa <= warn ? 'Segera Habis' : 'Aktif';
    const price = Z.num(j.price), modal = Z.num(j.modal), viaSaldo = !!j.viaSaldo, paid = viaSaldo ? price : Z.num(j.paid);
    const donasi = viaSaldo ? 0 : Math.max(0, paid - price);
    const hasG = j.garansi !== '' && j.garansi != null && isFinite(Number(j.garansi)), garansi = hasG ? Math.max(0, Math.round(Number(j.garansi))) : '';
    const garExpiry = hasG && j.date ? (garansi > 0 ? Z.addDays(j.date, garansi) : j.date) : expiry;
    const garSisa = garExpiry ? Z.diffDays(garExpiry, today) : null;
    return Object.assign({}, j, { expiry, sisa, status, garansi, garExpiry, garSisa, price, modal, paid, viaSaldo, donasi, kurang: viaSaldo ? 0 : Math.max(0, price - paid), laba: price - modal });
  };
  Z.journalRows = () => Z.state.journal.map(Z.jr);
  Z.normName = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const nameKey = (s) => Z.normName(s).toLowerCase();
  Z.nameKey = nameKey;

  /* =========================================================
   *  RESELLER, SALDO VIP, TARGET, EVALUASI
   * ========================================================= */
  Z.findReseller = (name) => { const k = nameKey(name); return k ? Z.state.resellers.find((r) => nameKey(r.name) === k) : null; };
  Z.resellerById = (id) => Z.state.resellers.find((r) => r.id === id);
  Z.newReseller = function (name, tier, phone) {
    const t = Z.todayISO();
    const r = { id: Z.uid(), name: Z.normName(name), phone: phone || '', tier: tier || 'Reseller Biasa', joinDate: t, vipSince: tier === 'Reseller VIP' ? t : '', failMonths: 0, lastEval: tier === 'Reseller VIP' ? Z.monthKey(t) : '', hist: {}, evals: [], note: '', saldoBase: 0 };
    Z.state.resellers.push(r); return r;
  };
  Z.saldoOf = function (rs, rows) {
    rows = rows || Z.state.journal;
    let s = Z.num(rs.saldoBase);
    Z.state.ledger.forEach((e) => { if (e.resellerId !== rs.id) return; if (e.type === 'topup') s += Z.num(e.amount); else if (e.type === 'tarik') s -= Z.num(e.amount); });
    rows.forEach((j) => { if (j.viaSaldo && j.resellerId === rs.id) s -= Z.num(j.price); });
    return s;
  };
  Z.saldoHistory = function (rs) {
    const items = [];
    Z.state.ledger.forEach((e) => { if (e.resellerId === rs.id) items.push({ ts: e.ts, date: e.date, kind: e.type, amount: Z.num(e.amount), label: e.type === 'topup' ? 'Top up' + (e.method ? ' · ' + e.method : '') : e.type === 'tarik' ? 'Tarik saldo' : 'Biaya akses sistem', note: e.note || '', id: e.id }); });
    Z.state.journal.forEach((j) => { if (j.viaSaldo && j.resellerId === rs.id) items.push({ ts: j.ts, date: j.date, kind: 'potong', amount: Z.num(j.price), label: 'Order · ' + j.product, note: '', id: j.id }); });
    items.sort((a, b) => a.ts - b.ts); let run = Z.num(rs.saldoBase);
    items.forEach((it) => { if (it.kind === 'topup') run += it.amount; else if (it.kind === 'tarik' || it.kind === 'potong') run -= it.amount; it.after = run; });
    return { base: Z.num(rs.saldoBase), items };
  };
  Z.monthCount = (rs, key) => Z.num((rs.hist || {})[key]) + Z.state.journal.filter((j) => j.resellerId === rs.id && Z.monthKey(j.date) === key).length;
  Z.vipProgress = function (rs) {
    const now = Z.todayISO(), key = Z.monthKey(now), target = Z.num(Z.state.settings.pricing.vipTarget) || 15, count = Z.monthCount(rs, key);
    const [y, m] = key.split('-').map(Number), last = new Date(y, m, 0).getDate(), left = last - Number(now.slice(8, 10));
    return { count, target, left, pct: Math.min(100, Math.round((count / target) * 100)), ok: count >= target };
  };
  Z.isLowSaldo = (rs) => rs.tier === 'Reseller VIP' && Z.saldoOf(rs) < Z.num(Z.state.settings.pricing.lowSaldo);
  Z.pendingDowngrade = (rs) => rs.tier === 'Reseller VIP' && Z.num(rs.failMonths) >= 2;
  /** Evaluasi bulanan VIP: dijalankan otomatis; hanya mencatat hasil, tidak menurunkan tanpa konfirmasi admin. */
  Z.evalVip = function () {
    const cur = Z.monthKey(Z.todayISO()), target = Z.num(Z.state.settings.pricing.vipTarget) || 15; let changed = false;
    Z.state.resellers.forEach((rs) => {
      if (rs.tier !== 'Reseller VIP') return;
      if (!rs.lastEval) { rs.lastEval = Z.monthKey(rs.vipSince || rs.joinDate || Z.todayISO()); changed = true; }
      let guard = 0;
      while (Z.addMonths(rs.lastEval, 1) < cur && guard++ < 24) {
        const m = Z.addMonths(rs.lastEval, 1), c = Z.monthCount(rs, m), ok = c >= target;
        rs.failMonths = ok ? 0 : Z.num(rs.failMonths) + 1; rs.lastEval = m; rs.evals = (rs.evals || []).concat([{ m, c, ok }]).slice(-6); changed = true;
      }
    });
    if (changed) Z.save(); return changed;
  };
  Z.setTier = function (rs, tier) {
    rs.tier = tier; rs.failMonths = 0; rs.evals = [];
    if (tier === 'Reseller VIP') { rs.vipSince = Z.todayISO(); rs.lastEval = Z.monthKey(Z.todayISO()); } else { rs.lastEval = ''; }
    Z.save();
  };
  Z.addLedger = function (rs, type, amount, o) {
    o = o || {}; const e = { id: Z.uid(), ts: Date.now(), date: o.date || Z.todayISO(), resellerId: rs.id, type, amount: Z.num(amount), method: o.method || '', note: o.note || '' };
    Z.state.ledger.push(e); Z.save(); return e;
  };

  /* =========================================================
   *  KLAIM GARANSI
   * ========================================================= */
  Z.CLAIM_STATUS = ['Diterima', 'Diproses', 'Selesai', 'Ditolak'];
  Z.nextClaimNo = () => { let n = 0; Z.state.claims.forEach((c) => { const m = /(\d+)$/.exec(c.no || ''); if (m) n = Math.max(n, +m[1]); }); return 'K-' + String(n + 1).padStart(3, '0'); };

  /* =========================================================
   *  AGREGAT KEUANGAN (satu sumber untuk dashboard, laporan, export)
   * ========================================================= */
  Z.catType = (name, fallback) => { const c = Z.state.categories.find((x) => x.name === name); return c ? c.type : fallback || 'Operasional'; };
  Z.expRows = () => Z.state.expenses.map((e) => Object.assign({}, e, { amount: Z.num(e.amount), type: Z.catType(e.cat, e.type) }));
  const S = (a, f) => a.reduce((s, x) => s + f(x), 0);
  Z.aggregate = function (inP, rows, exps, led) {
    rows = (rows || Z.journalRows()).filter((r) => inP(r.date)); exps = (exps || Z.expRows()).filter((e) => inP(e.date)); led = (led || Z.state.ledger).filter((e) => inP(e.date));
    const tunai = rows.filter((r) => !r.viaSaldo), a = {
      count: rows.length, omzet: S(rows, (r) => r.price), donasi: S(rows, (r) => r.donasi), hpp: S(rows, (r) => r.modal),
      bayarOrder: S(tunai, (r) => r.paid), omzetSaldo: S(rows.filter((r) => r.viaSaldo), (r) => r.price), kurang: S(tunai, (r) => r.kurang),
      topup: S(led.filter((e) => e.type === 'topup'), (e) => Z.num(e.amount)), tarik: S(led.filter((e) => e.type === 'tarik'), (e) => Z.num(e.amount)), lain: S(led.filter((e) => e.type === 'akses'), (e) => Z.num(e.amount)),
      keluarExp: S(exps, (e) => e.amount), stok: S(exps.filter((e) => e.type === 'Stok'), (e) => e.amount), opex: S(exps.filter((e) => e.type === 'Operasional'), (e) => e.amount), prive: S(exps.filter((e) => e.type === 'Prive'), (e) => e.amount)
    };
    a.masuk = a.bayarOrder + a.topup + a.lain; a.keluar = a.keluarExp + a.tarik;
    a.labaJual = a.omzet - a.hpp; a.labaKotor = a.labaJual + a.donasi + a.lain; a.laba = a.labaKotor - a.opex; a.labaBersih = a.laba;
    a.margin = a.omzet + a.donasi + a.lain ? (a.laba / (a.omzet + a.donasi + a.lain)) * 100 : 0; a.kas = a.masuk - a.keluar;
    return a;
  };
  Z.monthAgg = function (key, rows, exps) {
    rows = rows || Z.journalRows(); exps = exps || Z.expRows();
    const a = Z.aggregate((d) => Z.monthKey(d) === key, rows, exps), endDay = Z.addMonths(key, 1) + '-01';
    const upto = Z.aggregate((d) => !!d && d < endDay, rows, exps);
    a.key = key; a.saldo = Z.num(Z.state.settings.modalAwal) + upto.masuk - upto.keluar; return a;
  };
  // Pembagian dana bulan terpilih: modal berputar (dari laba bulan lalu), cadangan, dan yang boleh ditarik.
  Z.kolam = function (key) {
    key = key || Z.ui.month; const a = Z.monthAgg(key), pm = Z.monthAgg(Z.addMonths(key, -1)), pct = Math.min(100, Math.max(0, Z.num(Z.state.settings.cadanganPct)));
    const titip = Z.titipanVip(), free = Math.max(0, a.saldo - titip), laba = a.labaBersih, prive = a.prive;
    const cad = Math.max(0, laba) * pct / 100, cap = Math.max(0, laba - cad - prive);
    const bisa = Math.min(cap, free), cadR = Math.min(cad, Math.max(0, free - bisa)), modal = Math.max(0, free - bisa - cadR);
    return { key, pct, modalAwalBulan: pm.saldo, laba, prive, cad, cadR, bisa, modal, saldo: a.saldo, titip, free };
  };
  Z.titipanVip = () => S(Z.state.resellers, (r) => Z.saldoOf(r));
  Z.overall = function () {
    const rows = Z.journalRows(), exps = Z.expRows(), a = Z.aggregate(() => true, rows, exps);
    const st = { Aktif: 0, 'Segera Habis': 0, Expired: 0 }; rows.forEach((r) => { if (st[r.status] != null) st[r.status]++; });
    return Object.assign(a, { rows, exps, status: st, modalAwal: Z.num(Z.state.settings.modalAwal), saldo: Z.num(Z.state.settings.modalAwal) + a.masuk - a.keluar, titipan: Z.titipanVip() });
  };
  Z.monthsBack = (endKey, n) => { const out = []; for (let i = n - 1; i >= 0; i--) out.push(Z.addMonths(endKey, -i)); return out; };
  Z.byKey = (rows, keyFn, valFn) => { const m = new Map(); rows.forEach((r) => { const k = keyFn(r); if (k === '' || k == null) return; const o = m.get(k) || { key: k, n: 0, v: 0 }; o.n++; o.v += valFn ? valFn(r) : 1; m.set(k, o); }); return Array.from(m.values()); };
  Z.needsReminder = () => Z.journalRows().filter((r) => r.sisa !== null && r.sisa <= (Z.num(Z.state.settings.warnDays) || 3) && r.sisa >= -30).sort((a, b) => a.sisa - b.sisa);
  Z.attention = () => ({
    lowSaldo: Z.state.resellers.filter(Z.isLowSaldo), evalDue: Z.state.resellers.filter(Z.pendingDowngrade),
    claimsOpen: Z.state.claims.filter((c) => c.status === 'Diterima' || c.status === 'Diproses'), kurang: Z.journalRows().filter((r) => r.kurang > 0)
  });

  /* =========================================================
   *  TUTUP BUKU: arsipkan lalu bersihkan data lama; saldo kas & saldo VIP TETAP
   * ========================================================= */
  Z.closeBooksPlan = function (monthKey) {
    const rows = Z.journalRows(), exps = Z.expRows(), keepActive = [];
    const rmJ = rows.filter((r) => { if (!r.date || Z.monthKey(r.date) > monthKey) return false; if ((r.sisa !== null && r.sisa > 0) || (r.garSisa != null && r.garSisa > 0)) { keepActive.push(r.id); return false; } return true; });
    const rmE = exps.filter((e) => e.date && Z.monthKey(e.date) <= monthKey);
    const rmL = Z.state.ledger.filter((e) => e.date && Z.monthKey(e.date) <= monthKey);
    const delta = S(rmJ.filter((r) => !r.viaSaldo), (r) => r.paid) + S(rmL.filter((e) => e.type !== 'tarik'), (e) => Z.num(e.amount)) - S(rmL.filter((e) => e.type === 'tarik'), (e) => Z.num(e.amount)) - S(rmE, (e) => e.amount);
    return { rmJ: rmJ.map((r) => r.id), rmE: rmE.map((e) => e.id), rmL: rmL.map((e) => e.id), keepActive: keepActive.length, delta, saldo: Z.overall().saldo, newModalAwal: Z.num(Z.state.settings.modalAwal) + delta };
  };
  Z.closeBooks = function (monthKey) {
    const p = Z.closeBooksPlan(monthKey), before = Z.overall().saldo, sb = {}; Z.state.resellers.forEach((r) => { sb[r.id] = Z.saldoOf(r); });
    Z.snapshotNow(); const keep = JSON.stringify(Z.state);
    // simpan hitungan transaksi bulanan reseller agar evaluasi target tetap akurat
    Z.state.journal.filter((j) => p.rmJ.includes(j.id)).forEach((j) => {
      const rs = Z.resellerById(j.resellerId); if (!rs) return; const m = Z.monthKey(j.date); rs.hist[m] = Z.num(rs.hist[m]) + 1;
      if (j.viaSaldo) rs.saldoBase -= Z.num(j.price);
    });
    Z.state.ledger.filter((e) => p.rmL.includes(e.id)).forEach((e) => { const rs = Z.resellerById(e.resellerId); if (!rs) return; if (e.type === 'topup') rs.saldoBase += Z.num(e.amount); else if (e.type === 'tarik') rs.saldoBase -= Z.num(e.amount); });
    Z.state.journal = Z.state.journal.filter((j) => !p.rmJ.includes(j.id)); Z.state.expenses = Z.state.expenses.filter((e) => !p.rmE.includes(e.id)); Z.state.ledger = Z.state.ledger.filter((e) => !p.rmL.includes(e.id));
    Z.state.settings.modalAwal = p.newModalAwal; Z.state.settings.lastClosed = monthKey;
    const after = Z.overall().saldo; let same = Math.round(after) === Math.round(before);
    Z.state.resellers.forEach((r) => { if (Math.round(Z.saldoOf(r)) !== Math.round(sb[r.id])) same = false; });
    if (!same) { Z.state = normalize(JSON.parse(keep)); Z.save(); throw new Error('Saldo tidak cocok setelah tutup buku — dibatalkan, data dikembalikan seperti semula.'); }
    Z.save(); return p;
  };

  /* =========================================================
   *  TEMPLATE PESAN (SOP + pengingat) — mesin pengisi otomatis
   * ========================================================= */
  Z.tplList = function () {
    const out = [{ id: 'remind-user', grp: 'enduser', title: 'Pengingat expired (template kamu)', dir: 'Admin → Pembeli', body: Z.state.template, custom: true }];
    Z.SOP_TEMPLATES().forEach((t) => { const ov = Z.state.tpls[t.id]; out.push(Object.assign({}, t, { body: ov != null ? ov : t.body, edited: ov != null && ov !== t.body })); });
    return out;
  };
  Z.tplById = (id) => Z.tplList().find((t) => t.id === id);
  Z.tplSet = (id, body) => { if (id === 'remind-user') Z.state.template = body; else { const d = Z.SOP_TEMPLATES().find((t) => t.id === id); if (d && d.body === body) delete Z.state.tpls[id]; else Z.state.tpls[id] = body; } Z.save(); };
  Z.tplReset = (id) => { if (id === 'remind-user') Z.state.template = Z.DEFAULT_TEMPLATE; else delete Z.state.tpls[id]; Z.save(); };
  Z.tplDefaultBody = (id) => (id === 'remind-user' ? Z.DEFAULT_TEMPLATE : (Z.SOP_TEMPLATES().find((t) => t.id === id) || {}).body || '');
  Z.reminderTplId = (type) => (type === 'User Biasa' || !type ? 'remind-user' : 'rb8');
  const TOKEN = /\{([^{}\n]+)\}/g;
  Z.tplTokens = (body) => { const seen = [], out = []; String(body).replace(TOKEN, (m, k) => { const key = k.trim().toLowerCase(); if (!seen.includes(key)) { seen.push(key); out.push({ key, label: k.trim() }); } return m; }); return out; };
  Z.tplRender = (body, vars, inbound) => String(body).replace(TOKEN, (m, k) => { const key = k.trim().toLowerCase(); const v = vars[key]; if (inbound) return '[' + k.trim() + ']'; return v != null && v !== '' ? v : m; });
  const th = (n) => Z.thousands(n);
  const salam = () => { const h = new Date().getHours(); return h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam'; };
  Z.tplVars = function (src) {
    src = src || {}; const pay = Z.state.settings.pay, P = Z.state.settings.pricing, v = {};
    const put = (keys, val) => { (Array.isArray(keys) ? keys : [keys]).forEach((k) => { if (val != null && val !== '') v[k] = String(val); }); };
    put('pagi/siang/sore/malam', salam()); put('link grup', pay.linkGrup); put('link', pay.linkApp);
    put('bank/e-wallet', pay.bank); put('no. rekening', pay.rekening); put('nama rekening', pay.atasNama);
    put(['batas saldo'], th(P.lowSaldo)); put('target', P.vipTarget); put('rekomendasi', Z.recLines());
    const j = src.journal ? Z.jr(src.journal) : null, rs = src.reseller || (j && j.resellerId ? Z.resellerById(j.resellerId) : null), cl = src.claim || null;
    const prod = src.product || (j ? Z.productByName(j.product) : cl ? Z.productByName(cl.product) : null);
    const name = (j && j.name) || (rs && rs.name) || (cl && cl.name) || src.name || '';
    put(['nama', 'nama vip', 'nama reseller'], name);
    const pname = (j && j.product) || (cl && cl.product) || (prod && prod.name) || '';
    put(['produk', 'produk & varian', 'nama produk & varian'], pname);
    if (prod) {
      put('harga end user', th(prod.enduser)); put('harga reseller biasa', th(prod.reseller)); put('harga vip', th(prod.vip));
      const m = /\(([^)]+)\)\s*$/.exec(prod.name); put('durasi', m ? m[1] : prod.days + ' hari'); put('hari aktif', prod.days);
      put('keterangan garansi varian ini', /no garansi/i.test(prod.name) ? 'Tanpa garansi (varian tanpa garansi)' : 'Sesuai masa aktif paket selama aturan dipatuhi');
    }
    if (j) {
      put(['tanggal order', 'tanggal pembelian', 'tanggal_beli', 'tanggal beli'], Z.dateLong(j.date)); put(['tanggal expired', 'expired'], j.expiry ? Z.dateLong(j.expiry) : '');
      put(['email akun', 'email'], j.email); put('harga', th(j.price)); put('nominal diterima', th(j.paid)); put('nominal', th(j.paid));
      if (j.paid !== j.price) put('selisih', th(Math.abs(j.paid - j.price)));
      put('sisa_hari', j.sisa === null ? '' : String(Math.max(0, j.sisa))); put('kata_berakhir', j.sisa !== null && j.sisa <= 0 ? 'sudah berakhir' : 'akan berakhir');
    }
    if (cl) { put(['tanggal pembelian', 'tanggal_beli'], cl.dateBuy ? Z.dateLong(cl.dateBuy) : ''); put(['email akun', 'email'], cl.email); put('no. klaim', cl.no); put(['tanggal expired', 'expired'], cl.expiry ? Z.dateLong(cl.expiry) : ''); }
    if (rs) {
      const prog = Z.vipProgress(rs), last = (rs.evals || []).slice(-1)[0];
      put('saldo', th(Z.saldoOf(rs))); put(['progres', 'jumlah transaksi'], prog.count); put('sisa hari', prog.left); put('tanggal bergabung', Z.dateLong(rs.vipSince || rs.joinDate));
      put('estimasi hemat', th(prog.count * Z.avgVipDiscount()));
      if (last) { put('bulan', Z.monthLabel(last.m)); put('jumlah transaksi', last.c); put('bulan ke', Math.max(1, Z.num(rs.failMonths))); }
    }
    if (src.extra) Object.keys(src.extra).forEach((k) => put(k.toLowerCase(), src.extra[k]));
    return v;
  };
  /** Pesan pengingat expired untuk sebuah baris jurnal (template menurut tipe pembeli). */
  Z.buildMessage = function (jrow, tplOverride) {
    const id = Z.reminderTplId(jrow.type), t = Z.tplById(id), body = tplOverride != null ? tplOverride : t.body;
    return Z.tplRender(body, Z.tplVars({ journal: Z.state.journal.find((x) => x.id === jrow.id) || jrow }));
  };
  Z.PLACEHOLDERS = [['nama', 'Nama pembeli'], ['produk', 'Produk dibeli'], ['expired', 'Tanggal expired'], ['kata_berakhir', 'akan/sudah berakhir'], ['sisa_hari', 'Sisa hari'], ['tanggal_beli', 'Tanggal beli'], ['harga', 'Harga jual'], ['rekomendasi', 'Daftar produk rekomendasi']];

  Z.recLines = function () {
    const lines = [];
    (Z.state.recs || []).forEach((r) => {
      if (r.on === false) return;
      if (r.kind === 'text') { if ((r.text || '').trim()) lines.push(r.text.trim()); return; }
      let priceTxt = '';
      if (r.cat) { const items = Z.state.pricelist.filter((p) => p.cat === r.cat); if (items.length) { const min = Math.min(...items.map((p) => Z.num(p.enduser))); priceTxt = (items.length > 1 ? ' mulai ' : ' ') + Z.rp(min); } }
      if (r.manualPrice) priceTxt = ' ' + r.manualPrice;
      lines.push(((r.emoji ? r.emoji + ' ' : '') + r.label + priceTxt).trim());
    });
    return lines.join('\n');
  };

  /* ---------- kalender (.ics) — alarm bawaan HP, andal walau app tertutup ---------- */
  Z.buildICS = function () {
    const esc = (s) => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zero To One//Pengingat Expired//ID', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Zero To One — Expired Akun'];
    Z.journalRows().filter((r) => r.expiry && r.sisa !== null && r.sisa > -1).forEach((r) => {
      const d = r.expiry.replace(/-/g, ''), nx = Z.addDays(r.expiry, 1).replace(/-/g, '');
      L.push('BEGIN:VEVENT', 'UID:' + r.id + '@zerotoone', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d, 'DTEND;VALUE=DATE:' + nx,
        'SUMMARY:' + esc('Expired: ' + r.name + ' — ' + r.product), 'DESCRIPTION:' + esc('Tipe: ' + r.type + (r.phone ? '\nHP: ' + Z.phoneShow(r.phone) : '') + '\nBuka app Zero To One → Jurnal → klik nama untuk kirim pengingat.'),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Expired 3 hari lagi: ' + esc(r.name), 'TRIGGER:-P2DT15H', 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Expired hari ini: ' + esc(r.name), 'TRIGGER:PT8H', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.join('\r\n');
  };
})();
