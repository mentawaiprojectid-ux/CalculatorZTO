/* Zero To One — router, event, tema, PWA */
(function () {
  'use strict';
  const Z = window.Z, V = Z.views, rp = Z.rp;
  Z.app = { render: () => V.render() };

  /* ---------- tema ---------- */
  const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  function applyTheme() {
    const t = Z.state.settings.theme, dark = t === 'dark' || (t === 'auto' && mq && mq.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = dark ? '#0A0A0B' : '#F97316';
  }
  if (mq && mq.addEventListener) mq.addEventListener('change', () => { applyTheme(); V.render(); });

  /* ---------- router ---------- */
  function route() {
    const parts = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/'), p = parts[0];
    if (p === 'p' && parts[1] && Z.book(parts[1])) { Z.ui.ws = parts[1]; Z.ui.bpage = parts[2] || 'ringkas'; Z.closeSheet(true); V.render(); window.scrollTo(0, 0); return; }
    Z.ui.ws = 'pd';
    Z.ui.page = ['dashboard', 'jurnal', 'pricelist', 'reseller', 'keuangan', 'pengaturan'].includes(p) ? p : 'dashboard';
    if (p === 'jurnal' && parts[1] === 'remind') { Z.ui.jtab = 'beli'; Z.ui.jfilter = 'remind'; Z.ui.jq = ''; }
    Z.closeSheet(true); V.render(); window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);

  const rerenderKeep = (id) => { V.render(); const el = Z.$('#' + id); if (el) { el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) { /* abaikan */ } } };

  /* ---------- impor ---------- */
  function pickFile() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,.zip,application/json,application/zip';
    inp.onchange = () => {
      const f = inp.files[0]; if (!f) return;
      if (/\.zip$/i.test(f.name)) { Z.confirmBox('Pulihkan cadangan lengkap?', 'Data & foto di perangkat ini diganti isi <b>' + Z.esc(f.name) + '</b>. Salinan data sekarang dibuat otomatis.', 'Ya, pulihkan', async () => { try { await Z.importZip(f); applyTheme(); Z.toast('Cadangan lengkap dipulihkan'); route(); } catch (e) { Z.toast(e.message || 'File tidak valid', 'warn'); } }); return; }
      const rd = new FileReader();
      rd.onload = () => {
        const doit = () => { try { Z.importBackup(String(rd.result)); applyTheme(); Z.toast('Data berhasil diimpor'); route(); } catch (e) { Z.toast(e.message || 'File tidak valid', 'warn'); } };
        if (Z.state.pricelist.length || Z.state.journal.length || Z.state.expenses.length) Z.confirmBox('Timpa data saat ini?', 'Semua data di perangkat ini akan diganti dengan isi file <b>' + Z.esc(f.name) + '</b>. Disarankan cadangkan dulu.', 'Ya, timpa', doit, true); else doit();
      };
      rd.readAsText(f);
    };
    inp.click();
  }

  /* ---------- klik ---------- */
  const A = Object.assign({}, Z.pribadiActs, {
    'close-sheet': () => Z.closeSheet(),
    theme: () => { Z.state.settings.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; Z.save(); applyTheme(); V.render(); },
    'theme-set': (b) => { Z.state.settings.theme = b.dataset.v; Z.save(); applyTheme(); V.render(); },
    month: (b) => { Z.ui.month = Z.addMonths(Z.ui.month, +b.dataset.d); V.render(); },
    'month-now': () => { Z.ui.month = Z.monthKey(Z.todayISO()); V.render(); },
    year: (b) => { Z.ui.month = Z.addMonths(Z.ui.month, 12 * +b.dataset.d); V.render(); },
    span: (b) => { Z.ui.chartSpan = +b.dataset.n; Z.save(); V.render(); },
    jfilter: (b) => { Z.ui.jfilter = b.dataset.v; Z.save(); V.render(); },
    pcat: (b) => { Z.ui.pcat = b.dataset.v; V.render(); },
    pvend: (b) => { Z.ui.pvend = b.dataset.v; V.render(); },
    'p-vendfill': () => { Z.snapshotNow && Z.snapshotNow(); const r = Z.fillVendors(); Z.save(); V.render(); Z.toast(r.n + ' produk terisi vendor' + (r.miss ? ', ' + r.miss + ' belum cocok (isi manual lewat tombol ubah)' : ''), r.miss ? 'warn' : 'ok'); },
    ftab: (b) => { Z.ui.fTab = b.dataset.v; V.render(); },
    'goto-remind': () => { Z.ui.jtab = 'beli'; Z.ui.jfilter = 'remind'; Z.ui.jq = ''; Z.save(); location.hash = '#/jurnal'; if (Z.ui.page === 'jurnal') V.render(); },
    'j-add': () => Z.forms.journal(), 'j-edit': (b) => Z.forms.journal(b.dataset.id), 'j-renew': (b) => Z.forms.renew(b.dataset.id),
    'j-arsip': (b) => { const r = Z.journalRows().find((x) => x.id === b.dataset.id); if (!r) return; if (r.kurang > 0) { Z.toast('Masih kurang bayar ' + rp(r.kurang) + '. Lunasi dulu.', 'warn'); return; } Z.confirmBox('Berhenti langganan?', '<b>' + Z.esc(r.name) + '</b> · ' + Z.esc(r.product) + ' dipindahkan ke <b>Arsip</b>. Uang, laba, dan saldo tetap tercatat.', 'Arsipkan', () => { Z.arsipkan(r.id, 'berhenti'); Z.save(); Z.toast('Diarsipkan. Laba dan saldo tidak berubah.', 'ok'); V.render(); }); },
    'j-unarsip': (b) => { Z.unarsip(b.dataset.id); Z.save(); Z.toast('Dikembalikan ke daftar aktif', 'ok'); V.render(); },
    'habis-open': () => Z.forms.habis(), 'habis-renew': (b) => { Z.closeSheet(true); Z.forms.renew(b.dataset.id); },
    'habis-stop': (b) => { const r = Z.journalRows().find((x) => x.id === b.dataset.id); if (!r) return; if (r.kurang > 0) { Z.toast('Masih kurang bayar ' + rp(r.kurang) + '. Lunasi dulu.', 'warn'); return; } Z.arsipkan(r.id, 'berhenti'); Z.save(); Z.toast('Diarsipkan. Laba dan saldo tidak berubah.', 'ok'); Z.forms.habis(); V.render(); },
    'arsip-all': () => { const l = Z.habisRows().filter((r) => r.kurang <= 0); Z.confirmBox('Arsipkan semua akun yang habis?', l.length + ' akun dipindahkan ke Arsip. Uang, laba, dan saldo tetap tercatat.', 'Arsipkan semua', () => { l.forEach((r) => Z.arsipkan(r.id, 'berhenti')); Z.save(); Z.toast(l.length + ' akun diarsipkan', 'ok'); Z.closeSheet(true); V.render(); }); },
    'j-del': (b) => { const id = b.dataset.id, j = Z.state.journal.find((x) => x.id === id); Z.confirmBox('Hapus permanen?', 'Catatan <b>' + Z.esc(j ? j.name : '') + '</b> dihapus <b>permanen</b>: uang masuk dan <b>laba</b> dari pembelian ini ikut hilang dari saldo dan laporan. Kalau akunnya hanya sudah habis, pilih <b>Arsipkan</b> saja.', 'Hapus', () => { Z.state.journal = Z.state.journal.filter((x) => x.id !== id); Z.save(); Z.toast('Pembelian dihapus'); V.render(); }, true); },
    wa: (b) => Z.forms.reminder(b.dataset.id),
    'p-add': () => Z.forms.product(), 'p-edit': (b) => Z.forms.product(b.dataset.id),
    'p-del': (b) => { const id = b.dataset.id, p = Z.state.pricelist.find((x) => x.id === id); Z.confirmBox('Hapus produk?', '<b>' + Z.esc(p ? p.name : '') + '</b> dihapus dari pricelist. Transaksi lama tidak terpengaruh.', 'Hapus', () => { Z.state.pricelist = Z.state.pricelist.filter((x) => x.id !== id); Z.save(); V.render(); }, true); },
    'e-add': () => Z.forms.expense(), 'e-edit': (b) => Z.forms.expense(b.dataset.id),
    'e-del': (b) => { const id = b.dataset.id; Z.confirmBox('Hapus pengeluaran?', 'Catatan ini akan dihapus permanen.', 'Hapus', () => { Z.state.expenses = Z.state.expenses.filter((x) => x.id !== id); Z.save(); Z.toast('Dihapus'); V.render(); }, true); },
    'export-open': () => Z.forms.exportDialog(),
    'import-pick': pickFile, backup: () => { Z.exportBackup(); Z.toast('Cadangan diunduh'); },
    'start-empty': () => { Z.state.started = true; Z.save(); V.render(); },
    'reset-all': () => Z.confirmBox('Hapus semua data?', 'Pricelist, jurnal, reseller, dan pengeluaran di perangkat ini akan terhapus. Salinan terakhir disimpan otomatis, tapi tetap pastikan sudah dicadangkan.', 'Hapus semua', () => { Z.resetAll(); Z.toast('Data dihapus'); V.render(); }, true),
    'tpl-reset': () => { Z.state.template = Z.DEFAULT_TEMPLATE; Z.save(); V.render(); },
    ph: (b) => { const t = Z.$('#tpl'); const s = t.selectionStart || t.value.length, e = t.selectionEnd || s, ins = '{' + b.dataset.k + '}'; t.value = t.value.slice(0, s) + ins + t.value.slice(e); t.focus(); t.setSelectionRange(s + ins.length, s + ins.length); Z.state.template = t.value; Z.save(); V.refreshTplPreview(); },
    'rec-add': (b) => { Z.state.recs.push(b.dataset.k === 'text' ? { id: Z.uid(), kind: 'text', text: '', on: true } : { id: Z.uid(), kind: 'product', emoji: '🛒', label: '', cat: '', on: true }); Z.save(); V.render(); },
    'rec-del': (b) => { Z.state.recs.splice(+b.dataset.i, 1); Z.save(); V.render(); },
    'rec-up': (b) => { const i = +b.dataset.i, r = Z.state.recs; if (i > 0) { [r[i - 1], r[i]] = [r[i], r[i - 1]]; Z.save(); V.render(); } },
    'rec-down': (b) => { const i = +b.dataset.i, r = Z.state.recs; if (i < r.length - 1) { [r[i + 1], r[i]] = [r[i], r[i + 1]]; Z.save(); V.render(); } },
    'cat-add': () => { Z.state.categories.push({ name: 'Kategori baru', type: 'Operasional' }); Z.save(); V.render(); },
    'cat-del': (b) => { Z.state.categories.splice(+b.dataset.i, 1); Z.save(); V.render(); },
    jtab: (b) => { Z.ui.jtab = b.dataset.v; V.render(); },
    'claim-new': (b) => Z.forms.claim(b.dataset.id), 'claim-edit': (b) => Z.forms.claim(null, b.dataset.id), 'claim-msg': (b) => Z.forms.claimMsg(b.dataset.id),
    'claim-del': (b) => Z.confirmBox('Hapus klaim?', 'Catatan klaim dihapus permanen.', 'Hapus', () => { Z.state.claims = Z.state.claims.filter((x) => x.id !== b.dataset.id); Z.save(); V.render(); }, true),
    'p-params': () => Z.forms.params(), 'p-diff': () => Z.forms.diff(),
    'toggle-cost': (b) => { Z.ui.showCost = b.checked; Z.save(); V.render(); },
    'diff-one': (b) => { const p = Z.state.pricelist.find((x) => x.id === b.dataset.id); if (p) { p.ovR = null; p.ovE = null; Z.pricing.apply(p); Z.save(); Z.forms.diff(); V.render(); } },
    'diff-all': () => Z.confirmBox('Pakai rumus untuk semua?', 'Semua harga manual (M) diganti harga rumus SOP. Salinan data dibuat otomatis.', 'Ya, terapkan', () => { Z.snapshotNow(); Z.state.pricelist.forEach((p) => { p.ovR = null; p.ovE = null; Z.pricing.apply(p); }); Z.save(); Z.toast('Harga dihitung ulang'); V.render(); }),
    'r-add': () => Z.forms.reseller(), 'r-edit': (b) => Z.forms.reseller(b.dataset.id), 'r-topup': (b) => Z.forms.ledger(b.dataset.id, 'topup'), 'r-tarik': (b) => Z.forms.ledger(b.dataset.id, 'tarik'), 'r-akses': (b) => Z.forms.ledger(b.dataset.id, 'akses'), 'r-hist': (b) => Z.forms.history(b.dataset.id),
    'r-msg': (b) => { const r = Z.resellerById(b.dataset.id); Z.forms.library({ grp: r.tier === 'Reseller VIP' ? 'vip' : 'biasa', ctx: { resellerId: r.id } }); },
    'r-tier': (b) => { const r = Z.resellerById(b.dataset.id), t = b.dataset.t; Z.confirmBox(t === 'Reseller VIP' ? 'Jadikan VIP?' : 'Turunkan ke Reseller Biasa?', t === 'Reseller VIP' ? 'Catat top up & biaya akses setelahnya.' : 'Sisa saldo ' + rp(Z.saldoOf(r)) + ' tetap milik reseller (tarik atau pakai).', 'Ya', () => { Z.setTier(r, t); V.render(); }); },
    'r-del': (b) => { const r = Z.resellerById(b.dataset.id); Z.confirmBox('Hapus reseller?', '<b>' + Z.esc(r.name) + '</b> dihapus. Mutasi saldonya ikut hilang (saldo ' + rp(Z.saldoOf(r)) + ').', 'Hapus', () => { Z.snapshotNow(); Z.state.resellers = Z.state.resellers.filter((x) => x.id !== r.id); Z.state.ledger = Z.state.ledger.filter((x) => x.resellerId !== r.id); Z.state.journal.forEach((j) => { if (j.resellerId === r.id) { j.resellerId = ''; j.viaSaldo = false; } }); Z.save(); Z.closeSheet(true); V.render(); }, true); },
    'led-del': (b) => { Z.state.ledger = Z.state.ledger.filter((x) => x.id !== b.dataset.id); Z.save(); Z.forms.history(b.dataset.r); V.render(); },
    'tpl-open': (b) => Z.forms.library({ grp: b.dataset.g || null }), guide: (b) => Z.forms.guide(b.dataset.g),
    'close-books': () => Z.forms.closeBooks(), snaps: () => Z.forms.snaps(),
    'snap-restore': (b) => Z.confirmBox('Pulihkan salinan ini?', 'Data sekarang diganti isi salinan (data sekarang disimpan dulu sebagai salinan baru).', 'Pulihkan', () => { try { Z.restoreSnapshot(b.dataset.k); Z.toast('Data dipulihkan'); Z.closeSheet(true); route(); } catch (e) { Z.toast(e.message, 'warn'); } }),
    'wa-set': (b) => { Z.state.settings.waApp = b.dataset.v; Z.save(); V.render(); },
    persist: async () => { Z.toast((await Z.requestPersist()) ? 'Penyimpanan permanen aktif' : 'Browser belum mengizinkan — pasang app ke layar utama dulu', 'ok'); V.render(); },
    'notif-on': async () => { const r = await Z.notify.enable(); Z.toast(r.ok ? 'Notifikasi aktif' : r.msg, r.ok ? 'ok' : 'warn'); V.render(); },
    'notif-off': () => { Z.notify.disable(); V.render(); },
    'notif-test': async () => { Z.toast((await Z.notify.test()) ? 'Notifikasi tes dikirim' : 'Izin belum diberikan', 'ok'); },
    ics: () => { Z.download(new Blob([Z.buildICS()], { type: 'text/calendar' }), 'ZeroToOne-Expired.ics'); Z.toast('Buka file ini dengan Google Calendar'); },
    attn: (b) => { const g = b.dataset.go; if (g === 'reseller') location.hash = '#/reseller'; else if (g === 'claims') { Z.ui.jtab = 'klaim'; location.hash = '#/jurnal'; V.render(); } else if (g === 'kurang') { Z.ui.jtab = 'beli'; Z.ui.jfilter = 'kurang'; location.hash = '#/jurnal'; V.render(); } else if (g === 'shop') location.hash = '#/pengaturan'; else if (g === 'habis') Z.forms.habis(); else if (g === 'backup') { Z.exportBackup(); Z.toast('Cadangan diunduh'); V.render(); } else if (g === 'close') Z.forms.closeBooks(); else if (g === 'notif') location.hash = '#/pengaturan'; },
    install: async () => { const e = window.__installPrompt; if (!e) return; e.prompt(); await e.userChoice; window.__installPrompt = null; V.render(); }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.dataset.act === 'scrim') return;
    if (b.dataset.act === 'toggle-cost') return;
    const fn = A[b.dataset.act] || Z.syncActs[b.dataset.act]; if (fn) { if (b.tagName === 'A' && b.dataset.act === 'close-sheet') { Z.closeSheet(true); return; } e.preventDefault(); fn(b); }
  });

  /* ---------- input ---------- */
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'jq') { Z.ui.jq = t.value; rerenderKeep('jq'); }
    else if (t.id === 'pq') { Z.ui.pq = t.value; rerenderKeep('pq'); }
    else if (t.id === 'rq') { Z.ui.rq = t.value; rerenderKeep('rq'); }
    else if (t.id === 'eq') { Z.ui.eq = t.value; rerenderKeep('eq'); }
    else if (t.id === 'tpl') { Z.state.template = t.value; Z.save(); V.refreshTplPreview(); }
    else if (t.dataset && t.dataset.bind) bind(t);
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.act === 'toggle-cost') { A['toggle-cost'](t); return; }
    if (t.id === 'jsort') { Z.ui.jsort = t.value; Z.save(); V.render(); }
    else if (t.dataset && t.dataset.bind) { bind(t); if (/\.(cat|type)$/.test(t.dataset.bind) || /categories\.\d+\.name/.test(t.dataset.bind)) V.refreshTplPreview(); }
  });
  function bind(t) {
    const path = t.dataset.bind.split('.'); let o = Z.state; for (let i = 0; i < path.length - 1; i++) o = o[path[i]]; const k = path[path.length - 1];
    o[k] = t.type === 'checkbox' ? t.checked : t.type === 'number' ? Z.num(t.value) : t.value;
    if (t.type === 'checkbox') { const it = t.closest('.rec-item'); if (it) it.classList.toggle('off', !t.checked); }
    Z.save(); V.refreshTplPreview();
    if (path[0] === 'settings' && (k === 'warnDays')) V.renderNav();
  }

  /* ---------- resize: gambar ulang grafik ---------- */
  let lastW = 0;
  const onResize = Z.debounce(() => { const w = window.innerWidth; if (Z.ui.page === 'dashboard' && V._after && w !== lastW) V._after(); lastW = w; }, 150);
  window.addEventListener('resize', onResize); window.addEventListener('orientationchange', () => setTimeout(() => V.render(), 250));

  /* ---------- PWA ---------- */
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.__installPrompt = e; if (Z.ui.page === 'pengaturan') V.render(); });
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) Z.toast('Versi baru siap — muat ulang untuk memperbarui'); }); });
    }).catch(() => {}));
  }

  /* ---------- mulai ---------- */
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.type === 'goto') location.hash = '#/jurnal/remind'; });
  window.addEventListener('storage', (e) => { if (e.key === 'zto.data.v1' && e.newValue && Z.reloadFromStorage()) { applyTheme(); V.render(); } });
  Z.load(); applyTheme(); lastW = window.innerWidth;
  Z.evalVip();
  const afterLoad = async () => {
    if (!Z.loadedOk || Z.loadNote === 'restored-local') { const ok = await Z.restoreFromIdb(); if (ok) { Z._idbUsed = true; Z.toast('Data dipulihkan dari penyimpanan cadangan'); applyTheme(); route(); } else if (Z.needIdbRestore) Z.loadedOk = true; }
    if (Z.loadNote === 'restored-local' && !Z._idbUsed) Z.toast('Data utama rusak — dipulihkan dari salinan otomatis', 'warn');
    else if (Z.loadNote === 'corrupt') Z.toast('Data rusak & belum bisa dipulihkan. Buka Pengaturan → Data → Salinan otomatis.', 'warn');
    if (Z.loadedOk) { Z.requestPersist(); Z.save(); }
    Z.notify.check(false);
  };
  afterLoad();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { Z.evalVip(); Z.notify.check(false); } });
  if (!location.hash) history.replaceState(null, '', '#/dashboard');
  route();
  setInterval(() => { if (!document.hidden && !Z.$('.scrim')) { if (Z.todayISO() !== Z._day) { Z._day = Z.todayISO(); V.render(); } } }, 60000); Z._day = Z.todayISO();
})();
