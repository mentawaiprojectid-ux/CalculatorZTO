/* Zero To One — util: format, tanggal, ikon, helper DOM */
(function () {
  'use strict';
  const Z = (window.Z = window.Z || {});

  /* ---------- escape & DOM ---------- */
  Z.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Z.$ = (sel, root) => (root || document).querySelector(sel);
  Z.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  Z.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  Z.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  /* ---------- angka ---------- */
  Z.num = (v) => { const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^\d.-]/g, '')); return Number.isFinite(n) ? n : 0; };
  Z.isNum = (v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v));
  Z.thousands = (n) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  Z.rp = (n) => { n = Z.num(n); return (n < 0 ? '-Rp' : 'Rp') + Z.thousands(n); };
  Z.rpDash = (n) => (Z.num(n) === 0 ? '–' : Z.rp(n));
  Z.rpShort = (n) => {
    n = Z.num(n); const a = Math.abs(n), s = n < 0 ? '-' : '';
    if (a >= 1e9) return s + (a / 1e9).toFixed(1).replace('.0', '').replace('.', ',') + ' M';
    if (a >= 1e6) return s + (a / 1e6).toFixed(1).replace('.0', '').replace('.', ',') + ' jt';
    if (a >= 1e3) return s + Math.round(a / 1e3) + ' rb';
    return s + a;
  };
  Z.pct = (n, d = 1) => (Number.isFinite(n) ? n.toFixed(d).replace('.', ',') + '%' : '–');

  /* ---------- tanggal (ISO yyyy-mm-dd, zona waktu lokal perangkat) ---------- */
  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  Z.MONTHS = MONTHS; Z.MON3 = MON3;
  const p2 = (n) => String(n).padStart(2, '0');
  Z.todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  Z.dayNum = (iso) => { if (!iso) return NaN; const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  Z.fromDayNum = (n) => { const d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); };
  Z.addDays = (iso, n) => (iso ? Z.fromDayNum(Z.dayNum(iso) + Number(n || 0)) : '');
  Z.diffDays = (a, b) => Z.dayNum(a) - Z.dayNum(b);
  Z.monthKey = (iso) => (iso ? iso.slice(0, 7) : '');
  Z.addMonths = (key, n) => { let [y, m] = key.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return y + '-' + p2(m); };
  Z.monthLabel = (key) => { const [y, m] = key.split('-').map(Number); return MONTHS[m - 1] + ' ' + y; };
  Z.monthShort = (key) => { const [y, m] = key.split('-').map(Number); return MON3[m - 1] + ' ' + String(y).slice(2); };
  Z.dateLong = (iso) => { if (!iso) return '–'; const [y, m, d] = iso.split('-').map(Number); return d + ' ' + MONTHS[m - 1] + ' ' + y; };
  Z.dateMed = (iso) => { if (!iso) return '–'; const [y, m, d] = iso.split('-').map(Number); return p2(d) + ' ' + MON3[m - 1] + ' ' + y; };
  Z.dateShort = (iso) => { if (!iso) return '–'; const [y, m, d] = iso.split('-').map(Number); return p2(d) + '/' + p2(m) + '/' + String(y).slice(2); };

  /* ---------- nomor HP -> format WhatsApp (62…) ---------- */
  Z.waNumber = (raw) => {
    let d = String(raw || '').replace(/\D/g, '');
    if (!d) return '';
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('0')) d = '62' + d.slice(1);
    else if (d.startsWith('8')) d = '62' + d;
    return d;
  };
  Z.phoneShow = (raw) => { const d = Z.waNumber(raw); if (!d) return ''; return d.startsWith('62') ? '0' + d.slice(2) : '+' + d; };

  /* ---------- clipboard ---------- */
  Z.copy = async (text) => {
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* fallback */ }
    try {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
      document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  };

  Z.download = (blob, name) => {
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
  };
  Z.loadScript = (src) => new Promise((res, rej) => {
    if (document.querySelector('script[data-lib="' + src + '"]')) return res();
    const s = document.createElement('script'); s.src = src; s.dataset.lib = src; s.onload = () => res(); s.onerror = () => rej(new Error('Gagal memuat ' + src)); document.head.appendChild(s);
  });

  /* ---------- ikon (SVG stroke, 24x24) ---------- */
  const P = {
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    pie: '<path d="M21.2 15.9A10 10 0 1 1 8 2.8"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    book: '<path d="M5 3h11a3 3 0 0 1 3 3v15H8a3 3 0 0 1-3-3z"/><path d="M9 8h7M9 12h7"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
    wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.2"/>',
    settings: '<path d="M4 6h7M17 6h3M4 12h3M13 12h7M4 18h9M19 18h1"/><circle cx="14" cy="6" r="2.2"/><circle cx="10" cy="12" r="2.2"/><circle cx="16" cy="18" r="2.2"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 16V5M7 9.5 12 4.5l5 5M5 20h14"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V7a3 3 0 0 1 3-3h8"/>',
    chat: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.7-5.1A8.5 8.5 0 1 1 21 11.5z"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6.5 2.5 8 2.5 8h-17S6 15.500 6 9"/><path d="M10 20.500a2 2 0 0 0 4 0"/>',
    edit: '<path d="M4 20h4L19.500 8.500a2.100 2.100 0 0 0-3-3L5 17z"/><path d="m14.500 7.500 2 2"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevR: '<path d="m9 6 6 6-6 6"/>',
    chevL: '<path d="m15 6-6 6 6 6"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.200 5.200 7 7M17 17l1.800 1.800M18.800 5.200 17 7M7 17l-1.800 1.800"/>',
    moon: '<path d="M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z"/>',
    sheet: '<rect x="4" y="3" width="16" height="18" rx="2.500"/><path d="M4 9h16M4 15h16M10 3v18"/>',
    pdf: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 14h6M9 17.500h4"/>',
    check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
    arrowUR: '<path d="M7 17 17 7M8.500 7H17v8.500"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3 4.500 6v5.500c0 4.600 3.200 8 7.500 9.500 4.300-1.500 7.500-4.900 7.500-9.500V6z"/><path d="m9 12 2.200 2.200L15.500 10"/>',
    users: '<circle cx="9" cy="8.500" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 5.200a3.500 3.500 0 0 1 0 6.600M18 14.200a6.500 6.500 0 0 1 3.500 5.800"/>',
    trend: '<path d="M3 17 9 11l4 4 8-9"/><path d="M15 6h6v6"/>',
    box: '<path d="m12 3 8.500 4.500v9L12 21l-8.500-4.500v-9z"/><path d="m3.500 7.500 8.500 4.500 8.500-4.500M12 12v9"/>',
    repeat: '<path d="M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3"/>',
    phone: '<path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2 2A16 16 0 0 1 4.500 5.500a2 2 0 0 1 2-2z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500h.01"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    filter: '<path d="M4 5h16l-6 7.500V19l-4 1.500v-8z"/>',
    star: '<path d="m12 3.500 2.700 5.500 6 .9-4.400 4.200 1 6-5.300-2.800L6.700 20l1-6L3.300 9.900l6-.9z"/>'
  };
  Z.icon = (name, cls) => '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
})();
