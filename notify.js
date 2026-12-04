/* Zero To One — WhatsApp Business & notifikasi HP */
(function () {
  'use strict';
  const Z = window.Z;
  const ua = navigator.userAgent || '';
  Z.isAndroid = /Android/i.test(ua);
  Z.isIOS = /iPhone|iPad|iPod/i.test(ua);
  Z.WA_LABEL = { business: 'WhatsApp Business', personal: 'WhatsApp biasa', auto: 'Otomatis (WA bawaan)' };

  /** Tautan chat. app: business | personal | auto. Android → intent langsung ke paket WA Business. */
  Z.waLink = function (app, num, msg) {
    const n = Z.waNumber(num), text = encodeURIComponent(msg || '');
    const web = 'https://wa.me/' + n + (text ? '?text=' + text : '');
    if (!n) return '';
    if (Z.isAndroid && app !== 'auto') {
      const pkg = app === 'personal' ? 'com.whatsapp' : 'com.whatsapp.w4b';
      return 'intent://send?phone=' + n + (text ? '&text=' + text : '') + '#Intent;scheme=whatsapp;package=' + pkg + ';S.browser_fallback_url=' + encodeURIComponent(web) + ';end';
    }
    if (Z.isIOS && app === 'business') return 'whatsapp-business://send?phone=' + n + (text ? '&text=' + text : '');
    return web;
  };
  /** Buka chat. Pesan juga disalin sebagai cadangan. */
  Z.waOpen = function (phone, msg, opts) {
    opts = opts || {};
    const app = opts.app || (Z.state.settings.waApp || 'business'), url = Z.waLink(app, phone, msg);
    if (!url) { Z.toast && Z.toast('Nomor HP belum diisi / tidak valid', 'warn'); return false; }
    Z.copy(msg).catch(() => {});
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    if (opts.journalId) { const j = Z.state.journal.find((x) => x.id === opts.journalId); if (j) { j.remindedAt = Z.todayISO(); Z.save(); } }
    return true;
  };

  /* ---------- notifikasi ---------- */
  const N = Z.notify = {};
  N.supported = () => 'Notification' in window && 'serviceWorker' in navigator;
  N.permission = () => (N.supported() ? Notification.permission : 'unsupported');
  N.build = function () {
    const list = Z.needsReminder().filter((r) => r.sisa >= 0);
    if (!list.length) return null;
    const exp = list.filter((r) => r.sisa === 0).length;
    const title = list.length + ' akun hampir expired';
    const body = list.slice(0, 4).map((r) => r.name + ' — ' + r.product + ' (' + (r.sisa === 0 ? 'hari ini' : r.sisa + ' hari') + ')').join('\n') + (list.length > 4 ? '\n+' + (list.length - 4) + ' lainnya' : '') + (exp ? '' : '');
    return { title, body, count: list.length };
  };
  N.reg = () => navigator.serviceWorker.getRegistration().then((r) => r || navigator.serviceWorker.ready);
  N.show = async function (n) {
    const reg = await N.reg();
    await reg.showNotification(n.title, { body: n.body, icon: 'icon-192.png', badge: 'badge-96.png', tag: 'zto-expiry', renotify: true, data: { url: './#/jurnal/remind' } });
  };
  N.setBadge = function (c) { try { if (navigator.setAppBadge) { c > 0 ? navigator.setAppBadge(c) : navigator.clearAppBadge(); } } catch (e) { /* abaikan */ } };
  /** Cek harian: kirim notifikasi sekali per hari bila ada yang hampir expired. */
  N.check = async function (force) {
    const n = N.build(); N.setBadge(n ? n.count : 0);
    if (!Z.state.settings.notify || N.permission() !== 'granted' || !n) return false;
    try {
      const day = Z.todayISO(), last = await Z.idb.get('notifiedDay').catch(() => null);
      if (!force && last === day) return false;
      await N.show(n); await Z.idb.put('notifiedDay', day); return true;
    } catch (e) { return false; }
  };
  N.periodicActive = async function () { try { const r = await N.reg(); return !!(r && r.periodicSync && (await r.periodicSync.getTags()).includes('zto-expiry-check')); } catch (e) { return false; } };
  N.registerPeriodic = async function () { try { const r = await N.reg(); if (r && r.periodicSync) { await r.periodicSync.register('zto-expiry-check', { minInterval: 12 * 3600 * 1000 }); return true; } } catch (e) { /* tidak didukung */ } return false; };
  N.enable = async function () {
    if (!N.supported()) return { ok: false, msg: 'Browser ini tidak mendukung notifikasi.' };
    let p = Notification.permission; if (p === 'default') p = await Notification.requestPermission();
    if (p !== 'granted') return { ok: false, msg: 'Izin notifikasi ditolak. Aktifkan lewat pengaturan situs/app di HP.' };
    Z.state.settings.notify = true; Z.save(); await N.registerPeriodic(); await N.check(true); return { ok: true };
  };
  N.disable = function () { Z.state.settings.notify = false; Z.save(); N.setBadge(0); };
  N.test = async function () {
    if (N.permission() !== 'granted') return false;
    await N.show(N.build() || { title: 'Tes notifikasi Zero To One', body: 'Notifikasi berfungsi. Tidak ada akun yang hampir expired saat ini.' }); return true;
  };
})();
