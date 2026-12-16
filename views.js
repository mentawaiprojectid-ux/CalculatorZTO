/* Zero To One — halaman */
(function () {
  'use strict';
  const Z = window.Z, { esc, icon, rp, rpDash } = Z;
  const V = (Z.views = {});

  const PAGES = [
    ['dashboard', 'Dashboard', 'home'], ['jurnal', 'Jurnal', 'book'], ['pricelist', 'Pricelist', 'tag'], ['reseller', 'Reseller', 'users'], ['keuangan', 'Keuangan', 'wallet'], ['pengaturan', 'Pengaturan', 'settings']
  ];
  const TITLES = {
    dashboard: ['Dashboard', 'Ringkasan bisnis, garansi, dan saldo kas'],
    jurnal: ['Jurnal Pembelian', 'Catat pembeli, nomor HP, dan kirim pengingat perpanjangan'],
    pricelist: ['Master Pricelist', 'Atur produk, durasi, modal, dan harga jual'],
    reseller: ['Reseller & VIP', 'Saldo VIP, target bulanan, dan pesan SOP untuk reseller'],
    keuangan: ['Keuangan & Saldo Kas', 'Pemasukan, pengeluaran, laba bersih, dan rekap bulanan'],
    pengaturan: ['Pengaturan', 'WhatsApp, notifikasi, template pesan, data & Tutup Buku']
  };
  const badge = (st) => st ? '<span class="badge ' + (st === 'Aktif' ? 'aktif' : st === 'Segera Habis' ? 'segera' : 'expired') + '">' + st + '</span>' : '';
  V.badge = badge;
  V.resAttn = () => { const a = Z.attention(); return a.lowSaldo.length + a.evalDue.length; };
  const logo = () => (document.documentElement.dataset.theme === 'dark' ? 'logo-mark-dark.png' : 'logo-mark-light.png');
  V.logoSrc = logo;

  /* ---------- nav + topbar ---------- */
  V.renderNav = function () {
    const n = Z.needsReminder().length;
    Z.$('#nav').innerHTML =
      '<div class="brand"><img src="' + logo() + '" alt="Zero To One"><b>ZERO<br>TO ONE</b></div><nav class="links">' +
      PAGES.map(([id, label, ic]) => '<a class="link' + (Z.ui.page === id ? ' on' : '') + '" href="#/' + id + '" ' + (Z.ui.page === id ? 'aria-current="page"' : '') + '>' + icon(ic) + '<span>' + label + '</span>' + (id === 'jurnal' && n ? '<span class="pill">' + n + '</span>' : '') + (id === 'reseller' && V.resAttn() ? '<span class="pill">' + V.resAttn() + '</span>' : '') + '</a>').join('') +
      '</nav><div class="spacer"></div>' +
      (n ? '<div class="nav-cta"><b>' + n + ' akun perlu diingatkan</b><small>Segera habis / sudah expired</small><button data-act="goto-remind">Kirim pengingat</button></div>' : '<div class="nav-cta"><b>Semua aman ✨</b><small>Tidak ada garansi yang mendekati expired.</small></div>');
  };
  V.renderTop = function () {
    const [t, s] = TITLES[Z.ui.page];
    const dark = document.documentElement.dataset.theme === 'dark';
    let extra = '';
    if (Z.ui.page === 'dashboard' || Z.ui.page === 'keuangan') extra += V.monthNav();
    extra += '<button class="btn dark sm" data-act="export-open">' + icon('download') + '<span class="hide-sm">Export</span></button>';
    extra += '<button class="icon-btn" data-act="theme" aria-label="Ganti tema">' + icon(dark ? 'sun' : 'moon') + '</button>';
    Z.$('#topbar').innerHTML = '<img class="t-logo" src="' + logo() + '" alt=""><div class="t-title"><h1>' + t + '</h1><div class="sub">' + s + '</div></div><div class="ws-tabs">' + Z.pribadi.tabs() + '</div><div class="row t-actions" style="flex-wrap:nowrap;gap:8px">' + extra + '</div>';
  };
  V.monthNav = () => '<div class="month-nav"><button class="mn" data-act="month" data-d="-1" aria-label="Bulan sebelumnya">' + icon('chevL') + '</button><button class="ml" data-act="month-now" title="Kembali ke bulan ini">' + Z.monthLabel(Z.ui.month) + '</button><button class="mn" data-act="month" data-d="1" aria-label="Bulan berikutnya">' + icon('chevR') + '</button></div>';

  /* ---------- DASHBOARD ---------- */
  const delta = (cur, prev) => {
    if (!prev && !cur) return '<span class="delta down">–</span>'; if (!prev) return '<span class="delta">' + icon('arrowUR') + ' baru</span>';
    const p = ((cur - prev) / Math.abs(prev)) * 100; const up = p >= 0;
    return '<span class="delta ' + (up ? '' : 'down') + '">' + icon(up ? 'arrowUR' : 'down') + ' ' + Z.pct(Math.abs(p)) + '</span>';
  };
  V.dashboard = function () {
    const o = Z.overall(), key = Z.ui.month, prevKey = Z.addMonths(key, -1);
    const cur = Z.monthAgg(key, o.rows, o.exps), prev = Z.monthAgg(prevKey, o.rows, o.exps);
    let html = '';
    if (!Z.state.started && !Z.state.pricelist.length && !Z.state.journal.length) {
      html += '<section class="glass card welcome" style="margin-top:12px"><img src="' + logo() + '" alt=""><h2>Selamat datang di Zero To One</h2><p>Mulai dengan mengimpor data awal dari Excel kamu (file <b>DATA-AWAL-Zero-To-One.json</b>), atau mulai dari kosong lalu isi Pricelist dan Jurnal sendiri.</p><div class="row" style="justify-content:center"><button class="btn pri" data-act="import-pick">' + icon('upload') + 'Impor data awal (.json)</button><button class="btn" data-act="start-empty">Mulai dari kosong</button></div></section>';
    }
    // KPI
    html += '<div class="grid kpis">' +
      kpi('wallet', 'Saldo Kas', rp(o.saldo), '<span>Bisa ditarik bulan ini ' + rp(Z.kolam(key).bisa) + '</span>' + (o.titipan > 0 ? '<span>Termasuk titipan VIP ' + rp(o.titipan) + '</span>' : ''), 'hero') +
      kpi('trend', 'Omzet ' + Z.MON3[+key.slice(5) - 1], rp(cur.omzet), delta(cur.omzet, prev.omzet) + '<span>vs bulan lalu</span>') +
      kpi('star', 'Laba Bersih ' + Z.MON3[+key.slice(5) - 1], rp(cur.laba), delta(cur.laba, prev.laba) + '<span>vs bulan lalu</span>') +
      kpi('shield', 'Garansi Aktif', String(o.status.Aktif + o.status['Segera Habis']), '<span>' + o.status['Segera Habis'] + ' segera habis · ' + o.status.Expired + ' expired</span>') + '</div>';

    html += V.attention();

    // grafik + donut
    const span = Z.ui.chartSpan, months = Z.monthsBack(key, span), aggs = months.map((k) => Z.monthAgg(k, o.rows, o.exps));
    html += '<div class="grid row-2"><section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('trend') + '</span>Omzet & Laba</h3><div class="seg" role="group"><button data-act="span" data-n="6" class="' + (span === 6 ? 'on' : '') + '">6 bln</button><button data-act="span" data-n="12" class="' + (span === 12 ? 'on' : '') + '">12 bln</button></div></div>' +
      '<div class="chart-big"><b>' + rp(aggs.reduce((s, a) => s + a.omzet, 0)) + '</b><span class="muted">omzet ' + span + ' bulan terakhir</span></div>' +
      '<div class="legend" style="margin-bottom:6px"><span><i style="background:#F97316"></i>Omzet</span><span><i style="background:currentColor"></i>Laba bersih</span></div><div class="chart-wrap" id="chart-area"></div></section>' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('shield') + '</span>Status Garansi</h3></div><div class="donut-box">' +
      Z.donut([{ v: o.status.Aktif, color: '#F97316' }, { v: o.status['Segera Habis'], color: '#0C0C0D' }, { v: o.status.Expired, color: '#9A9AA5' }], String(o.count), 'transaksi') +
      '<div class="legend-list">' + [['Aktif', o.status.Aktif, '#F97316'], ['Segera Habis', o.status['Segera Habis'], '#0C0C0D'], ['Expired', o.status.Expired, '#9A9AA5']].map(([l, v, c]) => '<div class="li"><i style="background:' + c + '"></i>' + l + '<span>' + v + '<small>' + (o.count ? Math.round((v / o.count) * 100) : 0) + '%</small></span></div>').join('') + '</div></div>' +
      '<div class="row" style="margin-top:14px"><button class="btn sm" data-act="goto-remind">' + icon('bell') + 'Lihat yang perlu diingatkan</button></div></section></div>';

    // tipe pembeli, pengeluaran, pengingat
    const tipe = Z.BUYER_TYPES.map((t) => { const rows = o.rows.filter((r) => r.type === t); return { label: t, n: rows.length, v: rows.reduce((s, r) => s + r.price, 0) }; });
    const maxT = Math.max(1, ...tipe.map((t) => t.v));
    const cats = Z.byKey(o.exps, (e) => e.cat, (e) => e.amount).sort((a, b) => b.v - a.v).slice(0, 5); const maxC = Math.max(1, ...cats.map((c) => c.v));
    const remind = Z.needsReminder().slice(0, 5);
    html += '<div class="grid row-3">' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('users') + '</span>Omzet per Tipe Pembeli</h3></div><div class="bars">' + tipe.map((t, i) => bar(t.label + ' · ' + t.n + ' trx', rp(t.v), (t.v / maxT) * 100, i === 1)).join('') + '</div></section>' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('wallet') + '</span>Pengeluaran Terbesar</h3></div>' + (cats.length ? '<div class="bars">' + cats.map((c, i) => bar(c.key, rp(c.v), (c.v / maxC) * 100, true)).join('') + '</div>' : '<div class="empty"><b>Belum ada pengeluaran</b>Catat di menu Keuangan.</div>') + '</section>' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('bell') + '</span>Perlu Diingatkan</h3>' + (remind.length ? '<span class="pill">' + Z.needsReminder().length + '</span>' : '') + '</div>' +
      (remind.length ? '<div class="list">' + remind.map((r) => '<div class="li-row"><div class="rank">' + icon('clock') + '</div><div class="t"><button class="name-link" data-act="wa" data-id="' + r.id + '">' + esc(r.name) + icon('chat') + '</button><small>' + esc(r.product) + '</small></div><div class="r">' + badge(r.status) + '<small>' + (r.sisa <= 0 ? (r.sisa === 0 ? 'hari ini' : Math.abs(r.sisa) + ' hr lalu') : r.sisa + ' hari lagi') + '</small></div></div>').join('') + '</div>' : '<div class="empty">' + icon('check') + '<b>Semua aman</b>Tidak ada akun yang mendekati expired.</div>') + '</section></div>';

    // produk terlaris + transaksi terbaru
    const top = Z.byKey(o.rows, (r) => r.product, (r) => r.price).sort((a, b) => b.n - a.n || b.v - a.v).slice(0, 5);
    const recent = o.rows.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || 0).slice(0, 6);
    html += '<div class="grid row-2b"><section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('box') + '</span>Produk Terlaris</h3></div>' +
      (top.length ? '<div class="list">' + top.map((t, i) => '<div class="li-row"><div class="rank">' + (i + 1) + '</div><div class="t">' + esc(t.key) + '<small>' + t.n + ' terjual</small></div><div class="r">' + rp(t.v) + '</div></div>').join('') + '</div>' : '<div class="empty"><b>Belum ada transaksi</b>Tambah di menu Jurnal.</div>') + '</section>' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('book') + '</span>Transaksi Terbaru</h3><a class="btn sm ghost" href="#/jurnal">Semua</a></div>' +
      (recent.length ? '<div class="list">' + recent.map((r) => '<div class="li-row"><div class="avatar" style="width:34px;height:34px;font-size:14px">' + esc((r.name || '?')[0].toUpperCase()) + '</div><div class="t"><button class="name-link" data-act="wa" data-id="' + r.id + '">' + esc(r.name) + icon('chat') + '</button><small>' + esc(r.product) + ' · ' + Z.dateMed(r.date) + '</small></div><div class="r">' + rp(r.paid || r.price) + badge(r.status).replace('class="badge', 'style="margin-top:3px" class="badge') + '</div></div>').join('') + '</div>' : '<div class="empty"><b>Belum ada transaksi</b></div>') + '</section></div>';

    Z.$('#view').innerHTML = html;
    V._after = () => { const el = Z.$('#chart-area'); if (el) Z.areaChart(el, months.map(Z.monthShort), [{ name: 'Omzet', data: aggs.map((a) => a.omzet), color: '#F97316', area: true }, { name: 'Laba bersih', data: aggs.map((a) => Math.max(0, a.laba)), color: document.documentElement.dataset.theme === 'dark' ? '#F6F6F7' : '#0C0C0D', dash: true }]); };
  };
  V.backupDue = () => { const st = Z.state.settings, has = Z.state.journal.length + Z.state.pricelist.length > 0; if (!has) return 0; if (!st.lastBackupAt) return 99; return Z.diffDays(Z.todayISO(), st.lastBackupAt); };
  V.attention = function () {
    const a = Z.attention(), items = [], bd = V.backupDue(), td = Z.todayISO(), lastDay = Z.addDays(Z.addMonths(Z.monthKey(td), 1) + '-01', -1);
    a.lowSaldo.forEach((r) => items.push(['wallet', '<b>' + esc(r.name) + '</b> saldo VIP rendah (' + rp(Z.saldoOf(r)) + ')', 'reseller']));
    a.evalDue.forEach((r) => items.push(['shield', '<b>' + esc(r.name) + '</b> 2 bulan tidak capai target — konfirmasi turun ke Biasa', 'reseller']));
    if (a.claimsOpen.length) items.push(['shield', '<b>' + a.claimsOpen.length + ' klaim garansi</b> belum selesai', 'claims']);
    if (a.kurang.length) items.push(['info', '<b>' + a.kurang.length + ' pembelian</b> kurang bayar (' + rp(a.kurang.reduce((s, r) => s + r.kurang, 0)) + ')', 'kurang']);
    if (Z.habisRows().length) items.push(['clock', '<b>' + Z.habisRows().length + ' akun sudah habis.</b> Perpanjang atau berhenti langganan?', 'habis']);
    if (Z.sync && Z.sync.todo().length) items.push(['wallet', '<b>' + Z.sync.todo().length + ' pesanan toko</b> selesai belum dicatat di jurnal', 'shop']);
    if (bd >= 7) items.push(['save', bd === 99 ? '<b>Belum pernah backup.</b> Unduh cadangan data sekarang' : '<b>Backup terakhir ' + bd + ' hari lalu.</b> Unduh cadangan baru', 'backup']);
    if (td >= Z.addDays(lastDay, -2) || Z.num(td.slice(8)) <= 3) { const prevKey = Z.addMonths(Z.monthKey(td), Z.num(td.slice(8)) <= 3 ? -1 : 0); if (Z.state.settings.lastClosed < prevKey && Z.state.journal.length) items.push(['book', '<b>Akhir bulan:</b> Tutup Buku ' + Z.monthLabel(prevKey) + ' (arsip + bersihkan memori)', 'close']); }
    if (Z.notify.supported() && !Z.state.settings.notify && Z.state.journal.length) items.push(['bell', 'Aktifkan <b>notifikasi HP</b> untuk akun hampir expired', 'notif']);
    if (!items.length) return '';
    return '<section class="glass card attn"><div class="card-head"><h3><span class="hic">' + icon('bell') + '</span>Perlu Perhatian</h3></div><div class="list">' + items.map(([ic, t, go]) => '<button class="attn-row" data-act="attn" data-go="' + go + '"><span class="rank">' + icon(ic) + '</span><span class="t">' + t + '</span>' + icon('chevR') + '</button>').join('') + '</div></section>';
  };
  const kpi = (ic, lbl, val, sub, cls) => '<section class="glass kpi ' + (cls || '') + '"><div class="k-top"><div class="k-ic">' + icon(ic) + '</div><div class="k-lbl">' + lbl + '</div></div><div class="k-val">' + val + '</div><div class="k-sub">' + sub + '</div></section>';
  const bar = (l, v, pct, dk) => '<div class="bar-row"><span class="bl">' + esc(l) + '</span><span class="bv">' + v + '</span><div class="track"><div class="fill ' + (dk ? 'dk' : '') + '" style="width:' + Math.max(2, pct) + '%"></div></div></div>';

  /* ---------- JURNAL (Pembelian + Klaim Garansi) ---------- */
  const payTag = (r) => (r.viaSaldo ? '<span class="badge type">Saldo VIP</span>' : r.method ? '<span class="badge type">' + esc(r.method) + '</span>' : '');
  V.jurnal = function () {
    const tab = Z.ui.jtab === 'klaim' ? 'klaim' : 'beli', nOpen = Z.state.claims.filter((c) => c.status === 'Diterima' || c.status === 'Diproses').length;
    let html = '<div class="tab-row"><div class="seg"><button data-act="jtab" data-v="beli" class="' + (tab === 'beli' ? 'on' : '') + '">Pembelian</button><button data-act="jtab" data-v="klaim" class="' + (tab === 'klaim' ? 'on' : '') + '">Klaim Garansi' + (nOpen ? ' · ' + nOpen : '') + '</button></div></div>';
    html += tab === 'klaim' ? V.klaimList() : V.beliList();
    Z.$('#view').innerHTML = html;
  };
  V.beliList = function () {
    const all = Z.journalRows(), rows = all.filter((r) => !r.arsip), arch = all.filter((r) => r.arsip); const q = Z.ui.jq.trim().toLowerCase(), f = Z.ui.jfilter, warnD = Z.num(Z.state.settings.warnDays) || 3;
    const isRemind = (r) => r.sisa !== null && r.sisa <= warnD && r.sisa >= -30;
    const cnt = { arsip: arch.length, all: rows.length, Aktif: 0, 'Segera Habis': 0, Expired: 0, remind: rows.filter(isRemind).length, kurang: rows.filter((r) => r.kurang > 0).length }; rows.forEach((r) => { if (cnt[r.status] != null) cnt[r.status]++; });
    let list = (f === 'arsip' ? arch : rows).filter((r) => (f === 'all' || f === 'arsip' || (f === 'remind' ? isRemind(r) : f === 'kurang' ? r.kurang > 0 : r.status === f)) && (!q || [r.name, r.phone, r.email, r.product, r.type, r.supplier].join(' ').toLowerCase().includes(q)));
    const s = f === 'remind' ? 'sisa' : Z.ui.jsort;
    list.sort(s === 'old' ? (a, b) => (a.date || '').localeCompare(b.date || '') : s === 'sisa' ? (a, b) => (a.sisa == null ? 9e9 : a.sisa) - (b.sisa == null ? 9e9 : b.sisa) : s === 'name' ? (a, b) => a.name.localeCompare(b.name) : (a, b) => (b.date || '').localeCompare(a.date || '') || (b.ts || 0) - (a.ts || 0));
    const no = (r) => Z.state.journal.findIndex((x) => x.id === r.id) + 1;
    const chipsDef = [['all', 'Semua'], ['remind', 'Perlu diingatkan'], ['Aktif', 'Aktif'], ['Segera Habis', 'Segera Habis'], ['Expired', 'Expired']].concat(cnt.kurang ? [['kurang', 'Kurang bayar']] : []).concat(cnt.arsip ? [['arsip', 'Arsip']] : []);
    let html = '<div class="toolbar"><div class="searchbox">' + icon('search') + '<input class="inp" id="jq" type="search" placeholder="Cari nama, HP, email, produk…" value="' + esc(Z.ui.jq) + '" autocomplete="off"></div>' +
      '<select class="inp" id="jsort" style="width:auto;min-width:160px" aria-label="Urutkan">' + [['new', 'Terbaru'], ['old', 'Terlama'], ['sisa', 'Sisa hari (terdekat)'], ['name', 'Nama A–Z']].map(([v, l]) => '<option value="' + v + '"' + (Z.ui.jsort === v ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
      '<button class="btn pri" data-act="j-add">' + icon('plus') + 'Tambah Pembelian</button></div>' +
      '<div class="chips">' + chipsDef.map(([v, l]) => '<button class="chip ' + (f === v ? 'on' : '') + '" data-act="jfilter" data-v="' + v + '">' + l + '<span class="n">' + cnt[v] + '</span></button>').join('') + '</div>' +
      '<div class="callout" style="margin:10px 0 4px">' + icon('chat') + '<div>Klik <b>nama pembeli</b> → pesan pengingat langsung terbuka di <b>' + Z.WA_LABEL[Z.state.settings.waApp || 'business'] + '</b> (nama, produk, tanggal expired terisi otomatis).</div></div>' +
      '<section class="glass table-card"><div class="thead j"><span>#</span><span>Pembeli</span><span>No. HP</span><span>Produk</span><span>Harga</span><span>Expired</span><span>Status</span><span></span></div>';
    if (!list.length) html += '<div class="empty">' + icon('book') + '<b>' + (rows.length ? 'Tidak ada hasil' : 'Belum ada pembelian') + '</b>' + (rows.length ? 'Coba kata kunci atau filter lain.' : 'Tekan “Tambah Pembelian” untuk mulai mencatat.') + '</div>';
    list.forEach((r) => {
      const warn = r.status === 'Segera Habis' || r.status === 'Expired', rm = r.remindedAt ? ' · diingatkan ' + Z.dateShort(r.remindedAt) : '';
      html += '<div class="jrow"><div class="c-no">' + no(r) + '</div>' +
        '<div class="c-name"><button class="name-link" data-act="wa" data-id="' + r.id + '" title="Kirim pengingat via WhatsApp">' + esc(r.name) + icon('chat') + '</button><small>' + esc(r.email || '') + '</small></div>' +
        '<div class="c-phone">' + (r.phone ? '<span class="ph">' + icon('phone') + esc(Z.phoneShow(r.phone)) + '</span>' : '<button class="ph none" data-act="j-edit" data-id="' + r.id + '">+ nomor HP</button>') + '</div>' +
        '<div class="c-prod">' + esc(r.product) + '<small>' + esc(r.type) + (r.supplier ? ' · ' + esc(r.supplier) : '') + ' · ' + Z.dateMed(r.date) + '</small></div>' +
        '<div class="c-price"><b>' + rp(r.price) + '</b><small>' + (r.viaSaldo ? 'dipotong saldo VIP' : 'dibayar ' + rp(r.paid)) + (r.donasi ? ' · donasi ' + rp(r.donasi) : '') + '</small>' + (r.kurang ? '<small class="neg">kurang ' + rp(r.kurang) + '</small>' : '') + '<span class="tags">' + payTag(r) + '</span></div>' +
        '<div class="c-exp ' + (warn ? 'warn' : '') + '"><b>' + Z.dateMed(r.expiry) + '</b><small>' + (r.sisa == null ? '' : r.sisa < 0 ? Math.abs(r.sisa) + ' hari lalu' : r.sisa === 0 ? 'berakhir hari ini' : r.sisa + ' hari lagi') + rm + '</small>' + (r.garansi !== '' && r.garExpiry !== r.expiry ? '<small>' + (r.garansi === 0 ? 'Tanpa garansi' : 'Garansi s/d ' + Z.dateShort(r.garExpiry) + (r.garSisa > 0 ? ' (' + r.garSisa + ' hr)' : ' · selesai')) + '</small>' : '') + '</div>' +
        '<div class="c-status">' + (r.arsip ? '<span class="badge expired">Arsip</span>' : badge(r.status)) + '</div>' +
        '<div class="c-act row-actions"><button class="ibtn" data-act="claim-new" data-id="' + r.id + '" title="Klaim garansi" aria-label="Klaim garansi">' + icon('shield') + '</button><button class="ibtn" data-act="j-renew" data-id="' + r.id + '" title="Perpanjang" aria-label="Perpanjang">' + icon('repeat') + '</button>' + (r.arsip ? '<button class="ibtn" data-act="j-unarsip" data-id="' + r.id + '" title="Kembalikan ke daftar aktif" aria-label="Kembalikan">' + icon('upload') + '</button>' : Z.isHabis(r) ? '<button class="ibtn" data-act="j-arsip" data-id="' + r.id + '" title="Berhenti langganan (arsipkan)" aria-label="Arsipkan">' + icon('book') + '</button>' : '') + '<button class="ibtn" data-act="j-edit" data-id="' + r.id + '" title="Ubah" aria-label="Ubah">' + icon('edit') + '</button><button class="ibtn danger" data-act="j-del" data-id="' + r.id + '" title="Hapus" aria-label="Hapus">' + icon('trash') + '</button></div></div>';
    });
    return html + '</section>';
  };
  V.klaimList = function () {
    const cl = Z.state.claims.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.no.localeCompare(a.no));
    let html = '<div class="toolbar"><div class="callout" style="flex:1;margin:0">' + icon('shield') + '<div>Klaim dibuat dari baris pembelian (ikon perisai). Ubah status lalu kirim pesan SOP ke pembeli.</div></div></div><div class="grid" style="margin-top:12px;gap:12px">';
    if (!cl.length) html += '<div class="empty glass card">' + icon('shield') + '<b>Belum ada klaim garansi</b>Tekan ikon perisai pada pembelian untuk mencatat klaim.</div>';
    cl.forEach((c) => {
      const cls = c.status === 'Selesai' ? 'aktif' : c.status === 'Ditolak' ? 'expired' : 'segera';
      html += '<section class="glass card claim"><div class="card-head"><h3>' + esc(c.no) + ' · ' + esc(c.name) + '</h3><span class="badge ' + cls + '">' + esc(c.status) + '</span></div>' +
        '<div class="kv"><div class="r"><span>Produk</span><b>' + esc(c.product) + '</b></div><div class="r"><span>Tanggal klaim</span><b>' + Z.dateMed(c.date) + '</b></div><div class="r"><span>Kendala</span><b>' + esc(c.issue || '–') + '</b></div>' + (c.replacement ? '<div class="r"><span>Akun pengganti</span><b>' + esc(c.replacement) + '</b></div>' : '') + (c.note ? '<div class="r"><span>Catatan</span><b>' + esc(c.note) + '</b></div>' : '') + '</div>' +
        '<div class="row" style="margin-top:12px"><button class="btn sm pri" data-act="claim-msg" data-id="' + c.id + '">' + icon('chat') + 'Kirim pesan</button><button class="btn sm" data-act="claim-edit" data-id="' + c.id + '">' + icon('edit') + 'Ubah status</button><button class="btn sm danger" data-act="claim-del" data-id="' + c.id + '">' + icon('trash') + '</button></div></section>';
    });
    return html + '</div>';
  };

  /* ---------- PRICELIST (harga otomatis SOP) ---------- */
  V.pricelist = function () {
    const q = Z.ui.pq.trim().toLowerCase(), cats = Z.categoriesOfPricelist(), P = Z.state.settings.pricing, showCost = Z.ui.showCost !== false;
    const calcs = new Map(); Z.state.pricelist.forEach((p) => calcs.set(p.id, Z.pricing.calc(Z.num(p.modal), p.ovR, p.ovE, P)));
    const bad = Z.state.pricelist.filter((p) => !calcs.get(p.id).valid).length, manual = Z.state.pricelist.filter((p) => p.ovR != null || p.ovE != null).length;
    const vends = Z.vendorsOf().filter((v) => Z.state.pricelist.some((p) => p.vendor === v)), noV = Z.state.pricelist.filter((p) => !p.vendor).length;
    const items = Z.state.pricelist.filter((p) => (Z.ui.pcat === 'all' || p.cat === Z.ui.pcat) && (Z.ui.pvend === 'all' || (Z.ui.pvend === '-' ? !p.vendor : p.vendor === Z.ui.pvend)) && (!q || (p.name + ' ' + p.cat).toLowerCase().includes(q)));
    let html = '<div class="toolbar"><div class="searchbox">' + icon('search') + '<input class="inp" id="pq" type="search" placeholder="Cari produk / kategori…" value="' + esc(Z.ui.pq) + '" autocomplete="off"></div><button class="btn" data-act="p-params">' + icon('settings') + 'Parameter</button><button class="btn" data-act="p-diff">' + icon('repeat') + 'Cek rumus' + (manual ? ' · ' + manual : '') + '</button><button class="btn pri" data-act="p-add">' + icon('plus') + 'Tambah Produk</button></div>' +
      '<div class="callout" style="margin:2px 0 8px">' + icon('info') + '<div>Harga <b>Reseller, VIP, dan End User</b> dihitung otomatis dari modal (rumus SOP). Tanda <b>M</b> = harga manual (tidak ikut rumus). ' + (bad ? '<b style="color:#D92D20">' + bad + ' produk melanggar aturan margin (CEK).</b>' : 'Semua produk lolos aturan margin ✓') + '</div></div>' +
      '<div class="chips"><button class="chip ' + (Z.ui.pcat === 'all' ? 'on' : '') + '" data-act="pcat" data-v="all">Semua<span class="n">' + Z.state.pricelist.length + '</span></button>' + cats.map((c) => '<button class="chip ' + (Z.ui.pcat === c ? 'on' : '') + '" data-act="pcat" data-v="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div>' +
      '<div class="chips"><span class="hint" style="align-self:center">Vendor:</span><button class="chip ' + (Z.ui.pvend === 'all' ? 'on' : '') + '" data-act="pvend" data-v="all">Semua</button>' + vends.map((v) => '<button class="chip ' + (Z.ui.pvend === v ? 'on' : '') + '" data-act="pvend" data-v="' + esc(v) + '">' + esc(v) + '<span class="n">' + Z.state.pricelist.filter((p) => p.vendor === v).length + '</span></button>').join('') + (noV ? '<button class="chip ' + (Z.ui.pvend === '-' ? 'on' : '') + '" data-act="pvend" data-v="-">Belum diisi<span class="n">' + noV + '</span></button><button class="btn" data-act="p-vendfill">' + icon('check') + 'Isi vendor otomatis</button>' : '') + '</div>' +
      '<div class="row" style="margin:4px 0 8px"><label class="row" style="gap:10px"><span class="switch"><input type="checkbox" data-act="toggle-cost" ' + (showCost ? 'checked' : '') + '><span></span></span><span class="hint">Tampilkan modal & margin</span></label></div>' +
      '<section class="glass table-card"><div class="thead p"><span>Produk & durasi</span><span>Hari</span><span>Modal</span><span>Reseller</span><span>End-user</span><span>VIP</span><span>Margin</span><span></span></div>';
    if (!items.length) html += '<div class="empty">' + icon('tag') + '<b>' + (Z.state.pricelist.length ? 'Tidak ada hasil' : 'Pricelist masih kosong') + '</b>' + (Z.state.pricelist.length ? '' : 'Tambah produk, atau impor data awal di menu Pengaturan.') + '</div>';
    let last = null;
    items.forEach((p) => {
      const c = calcs.get(p.id);
      if (p.cat !== last) { last = p.cat; html += '<div class="pcat">' + esc(p.cat || 'Tanpa kategori') + '<span class="n">' + Z.state.pricelist.filter((x) => x.cat === p.cat).length + '</span></div>'; }
      const mk = (m) => (m ? '<i class="mk" title="Harga manual">M</i>' : '');
      html += '<div class="prow' + (c.valid ? '' : ' bad') + '"><div class="c-name">' + esc(p.name) + (c.valid ? '' : ' <span class="badge expired" title="' + esc(c.issues.join('; ')) + '">CEK</span>') + '</div><div class="c-days">' + p.days + ' hr</div>' +
        '<div class="c-tags"><span class="badge type">' + p.days + ' hari</span>' + (p.vendor ? ' <span class="badge" style="background:rgba(124,58,237,.14);color:#6D28D9">' + esc(p.vendor) + '</span>' : ' <span class="badge expired">vendor?</span>') + '</div>' +
        '<div class="c-prices">' + (showCost ? '<div><small>Modal</small><b>' + rp(p.modal) + '</b></div>' : '<div class="nomodal"><b>•••</b></div>') + '<div><small>Reseller</small><b>' + rp(c.reseller) + mk(p.ovR != null) + '</b></div><div><small>End-user</small><b>' + rp(c.enduser) + mk(p.ovE != null) + '</b></div><div><small>VIP</small><b>' + rp(c.vip) + '</b></div></div>' +
        (showCost ? '<div class="c-margin"><span>Res. <b>' + rp(c.pAbangBiasa) + '</b></span><span>VIP <b>' + rp(c.pAbangVip) + '</b></span><span>End <b>' + rp(Z.num(c.enduser) - Z.num(p.modal)) + '</b></span></div>' : '<div class="c-margin"></div>') +
        '<div class="c-act"><button class="ibtn" data-act="p-edit" data-id="' + p.id + '" aria-label="Ubah">' + icon('edit') + '</button><button class="ibtn danger" data-act="p-del" data-id="' + p.id + '" aria-label="Hapus">' + icon('trash') + '</button></div></div>';
    });
    html += '</section>';
    Z.$('#view').innerHTML = html;
  };

  /* ---------- RESELLER ---------- */
  V.reseller = function () {
    const q = Z.ui.rq.trim().toLowerCase(), all = Z.state.resellers.slice().sort((a, b) => (a.tier === b.tier ? a.name.localeCompare(b.name) : a.tier === 'Reseller VIP' ? -1 : 1));
    const list = all.filter((r) => !q || (r.name + ' ' + r.phone).toLowerCase().includes(q)), vip = all.filter((r) => r.tier === 'Reseller VIP');
    const titip = Z.titipanVip(), low = vip.filter(Z.isLowSaldo).length, key = Z.monthKey(Z.todayISO());
    let html = '<div class="grid kpis">' + kpi('users', 'Reseller VIP', String(vip.length), '<span>' + (all.length - vip.length) + ' Reseller Biasa</span>', 'hero') + kpi('wallet', 'Total Saldo VIP', rp(titip), '<span>titipan, bukan laba</span>') + kpi('info', 'Saldo Rendah', String(low), '<span>di bawah ' + rp(Z.state.settings.pricing.lowSaldo) + '</span>') +
      kpi('trend', 'Target ' + Z.monthShort(key), vip.filter((r) => Z.vipProgress(r).ok).length + '/' + vip.length, '<span>capai ' + Z.state.settings.pricing.vipTarget + ' trx</span>') + '</div>' +
      '<div class="toolbar" style="margin-top:14px"><div class="searchbox">' + icon('search') + '<input class="inp" id="rq" type="search" placeholder="Cari reseller…" value="' + esc(Z.ui.rq) + '" autocomplete="off"></div><button class="btn" data-act="tpl-open" data-g="biasa">' + icon('chat') + 'Pesan SOP</button><button class="btn pri" data-act="r-add">' + icon('plus') + 'Tambah Reseller</button></div>';
    if (!list.length) html += '<div class="empty glass card">' + icon('users') + '<b>' + (all.length ? 'Tidak ada hasil' : 'Belum ada reseller') + '</b>Reseller otomatis tercatat saat kamu menambah pembelian bertipe Reseller. Atau tekan “Tambah Reseller”.</div>';
    html += '<div class="grid res-grid" style="margin-top:12px;gap:14px">';
    list.forEach((r) => {
      const isV = r.tier === 'Reseller VIP', pr = Z.vipProgress(r), saldo = Z.saldoOf(r), cnt = Z.monthCount(r, key);
      html += '<section class="glass card res"><div class="card-head"><h3><span class="avatar" style="width:34px;height:34px;font-size:14px">' + esc((r.name || '?')[0].toUpperCase()) + '</span>' + esc(r.name) + '</h3><span class="badge ' + (isV ? 'aktif' : 'type') + '">' + (isV ? 'VIP' : 'Biasa') + '</span></div>' +
        '<div class="hint">' + (r.phone ? icon('phone') + ' ' + esc(Z.phoneShow(r.phone)) : 'Belum ada nomor HP') + ' · bergabung ' + Z.dateMed(r.joinDate) + '</div>';
      if (isV) {
        html += '<div class="saldo-box' + (Z.isLowSaldo(r) ? ' low' : '') + '"><small>Saldo VIP</small><b>' + rp(saldo) + '</b>' + (Z.isLowSaldo(r) ? '<span class="badge expired">Rendah</span>' : '') + '</div>' +
          '<div class="prog"><div class="prog-h"><span>Transaksi ' + Z.monthLabel(key) + '</span><b>' + pr.count + ' / ' + pr.target + '</b></div><div class="track"><div class="fill ' + (pr.ok ? '' : 'dk') + '" style="width:' + Math.max(2, pr.pct) + '%"></div></div><small class="hint">' + (pr.ok ? 'Target bulan ini tercapai ✓' : 'Butuh ' + (pr.target - pr.count) + ' lagi · sisa ' + pr.left + ' hari') + (r.failMonths ? ' · gagal berturut ' + r.failMonths + ' bln' : '') + '</small></div>';
        if (Z.pendingDowngrade(r)) html += '<div class="callout warn">' + icon('info') + '<div>2 bulan berturut tidak capai target. Sesuai SOP, turunkan ke Reseller Biasa.</div></div>';
        html += '<div class="row" style="margin-top:10px"><button class="btn sm pri" data-act="r-topup" data-id="' + r.id + '">' + icon('plus') + 'Top up</button><button class="btn sm" data-act="r-tarik" data-id="' + r.id + '">Tarik</button><button class="btn sm" data-act="r-akses" data-id="' + r.id + '">Biaya akses</button><button class="btn sm" data-act="r-hist" data-id="' + r.id + '">' + icon('clock') + 'Riwayat</button></div>';
      } else {
        html += '<div class="kv" style="margin-top:8px"><div class="r"><span>Transaksi bulan ini</span><b>' + cnt + '</b></div></div>' +
          (cnt >= Z.state.settings.pricing.vipTarget ? '<div class="callout">' + icon('star') + '<div>Sudah ' + cnt + ' transaksi — layak ditawari upgrade VIP.</div></div>' : '');
      }
      html += '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="r-msg" data-id="' + r.id + '">' + icon('chat') + 'Pesan</button><button class="btn sm" data-act="r-edit" data-id="' + r.id + '">' + icon('edit') + 'Ubah</button>' +
        (isV ? '<button class="btn sm" data-act="r-tier" data-id="' + r.id + '" data-t="Reseller Biasa">Turunkan</button>' : '<button class="btn sm" data-act="r-tier" data-id="' + r.id + '" data-t="Reseller VIP">Jadikan VIP</button>') + '</div></section>';
    });
    Z.$('#view').innerHTML = html + '</div>';
  };

  /* ---------- KEUANGAN (+ pengeluaran) ---------- */
  V.keuangan = function () {
    const o = Z.overall(), key = Z.ui.month, prevKey = Z.addMonths(key, -1), cur = Z.monthAgg(key, o.rows, o.exps), prev = Z.monthAgg(prevKey, o.rows, o.exps), tab = Z.ui.fTab;
    let html = '<div class="tab-row"><div class="seg"><button data-act="ftab" data-v="ringkas" class="' + (tab === 'ringkas' ? 'on' : '') + '">Saldo & Laba</button><button data-act="ftab" data-v="bulanan" class="' + (tab === 'bulanan' ? 'on' : '') + '">Rekap Bulanan</button><button data-act="ftab" data-v="pengeluaran" class="' + (tab === 'pengeluaran' ? 'on' : '') + '">Pengeluaran</button></div></div>';
    if (tab === 'ringkas') {
      const kl = Z.kolam(key);
      html += '<section class="glass card" style="margin-bottom:16px"><div class="card-head"><h3><span class="hic">' + icon('wallet') + '</span>Pembagian Dana · ' + Z.monthLabel(key) + '</h3></div><div class="kv">' +
        kv('Modal awal bulan (saldo akhir bulan lalu)', rp(kl.modalAwalBulan), 'sub') + kv('Laba bersih bulan ini', rp(kl.laba)) + kv('Cadangan (' + kl.pct + '% dari laba)', '− ' + rp(kl.cad), 'sub') + kv('Sudah diambil pribadi (Prive)', '− ' + rp(kl.prive), 'sub') +
        kv('Modal berputar (dipakai belanja stok)', rp(kl.modal)) + kv('Cadangan ditahan', rp(kl.cadR)) + kv('BISA DITARIK SEKARANG', rp(kl.bisa), 'big') +
        (kl.titip ? kv('Titipan saldo VIP (bukan milikmu)', rp(kl.titip), 'sub') : '') + '</div><div class="hint" style="margin-top:10px">Modal = uang yang kamu putar (laba bulan-bulan lalu). Hanya laba bulan ini yang boleh ditarik, dikurangi cadangan dan Prive yang sudah diambil. Catat penarikan sebagai Pengeluaran tipe <b>Prive</b>.</div></section>';
      html += '<div class="grid kpis"><section class="glass kpi hero"><div class="k-top"><div class="k-ic">' + icon('wallet') + '</div><div class="k-lbl">Saldo Kas Sekarang</div></div><div class="k-val">' + rp(o.saldo) + '</div><div class="k-sub">Modal awal + uang masuk − pengeluaran</div></section>' +
        kpi('trend', 'Total Uang Masuk', rp(o.masuk), '<span>Order ' + rp(o.bayarOrder) + (o.topup ? ' · top up ' + rp(o.topup) : '') + '</span>') + kpi('download', 'Total Pengeluaran', rp(o.keluar), '<span>Stok ' + rpDash(o.stok) + ' · Ops ' + rpDash(o.opex) + '</span>') + kpi('star', 'Laba Bersih', rp(o.labaBersih), '<span>Margin ' + Z.pct(o.margin) + '</span>') + '</div>';
      html += '<div class="grid row-2b"><section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('wallet') + '</span>Saldo Kas & Laba (keseluruhan)</h3></div><div class="kv">' +
        kv('Modal Awal', rp(o.modalAwal)) + kv('Total Uang Masuk', rp(o.masuk)) + kv('Pembayaran order (tunai, incl. donasi)', rp(o.bayarOrder), 'sub') + kv('Top up saldo VIP', rp(o.topup), 'sub') + kv('Biaya akses sistem', rp(o.lain), 'sub') + kv('Total Pengeluaran', '− ' + rp(o.keluar)) + kv('Tarik saldo VIP', rp(o.tarik), 'sub') + kv('Beli stok / modal vendor', rp(o.stok), 'sub') + kv('Operasional', rp(o.opex), 'sub') + kv('Prive (tarik pribadi)', rp(o.prive), 'sub') + kv('SALDO KAS SEKARANG', rp(o.saldo), 'big') + kv('Titipan saldo VIP (bukan milikmu)', '− ' + rp(o.titipan), 'sub') + kv('Kas bebas', rp(o.saldo - o.titipan)) + (o.kurang ? kv('Piutang (kurang bayar)', rp(o.kurang), 'sub') : '') + '</div></section>' +
        '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('trend') + '</span>Laba</h3></div><div class="kv">' + kv('Omzet penjualan', rp(o.omzet)) + kv('Modal produk terjual (HPP)', '− ' + rp(o.hpp)) + kv('Laba penjualan', rp(o.labaJual)) + kv('Profit donasi', '+ ' + rp(o.donasi)) + kv('Biaya akses sistem', '+ ' + rp(o.lain)) + kv('Laba kotor', rp(o.labaKotor)) + kv('Pengeluaran operasional', '− ' + rp(o.opex)) + kv('LABA BERSIH', rp(o.labaBersih), 'big') + '</div><div class="hint" style="margin-top:10px">Beli stok & prive tidak mengurangi laba (stok sudah masuk HPP; prive = tarik pribadi).</div></section></div>';
      const row = (l, a, b) => '<tr><td>' + l + '</td><td>' + rp(a) + '</td><td>' + rp(b) + '</td><td class="' + (a - b >= 0 ? 'pos' : '') + '">' + (a - b >= 0 ? '+' : '−') + rp(Math.abs(a - b)) + '</td></tr>';
      html += '<section class="glass card" style="margin-top:16px"><div class="card-head"><h3><span class="hic">' + icon('clock') + '</span>' + Z.monthLabel(key) + ' vs ' + Z.monthLabel(prevKey) + '</h3></div><div class="scroll-x"><table class="fin-table"><thead><tr><th>Indikator</th><th>Bulan dipilih</th><th>Bulan lalu</th><th>Selisih</th></tr></thead><tbody>' +
        row('Omzet', cur.omzet, prev.omzet) + row('Donasi', cur.donasi, prev.donasi) + row('Uang masuk', cur.masuk, prev.masuk) + row('Top up saldo VIP', cur.topup, prev.topup) + row('Modal produk (HPP)', cur.hpp, prev.hpp) + row('Pengeluaran operasional', cur.opex, prev.opex) + row('Total pengeluaran', cur.keluar, prev.keluar) + row('Laba bersih', cur.laba, prev.laba) + row('Arus kas bersih', cur.kas, prev.kas) + '</tbody></table></div></section>';
    }
    if (tab === 'bulanan') {
      const start = Z.ui.month.slice(0, 4) + '-01', months = Array.from({ length: 12 }, (_, i) => Z.addMonths(start, i)), ag = months.map((k) => Z.monthAgg(k, o.rows, o.exps));
      const T = (f) => ag.reduce((s, a) => s + a[f], 0);
      html += '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('book') + '</span>Rekap Per Bulan · ' + Z.ui.month.slice(0, 4) + '</h3><div class="row"><button class="btn sm" data-act="year" data-d="-1">' + icon('chevL') + '</button><button class="btn sm" data-act="year" data-d="1">' + icon('chevR') + '</button></div></div><div class="scroll-x"><table class="fin-table"><thead><tr><th>Bulan</th><th>Trx</th><th>Omzet</th><th>Donasi</th><th>HPP</th><th>Ops</th><th>Laba Bersih</th><th>Uang Masuk</th><th>Pengeluaran</th><th>Saldo Akhir</th></tr></thead><tbody>' +
        ag.map((a) => '<tr class="' + (a.key === Z.ui.month ? 'cur' : '') + '"><td>' + Z.monthLabel(a.key) + '</td><td>' + a.count + '</td><td>' + rpDash(a.omzet) + '</td><td>' + rpDash(a.donasi) + '</td><td>' + rpDash(a.hpp) + '</td><td>' + rpDash(a.opex) + '</td><td class="pos">' + rpDash(a.laba) + '</td><td>' + rpDash(a.masuk) + '</td><td>' + rpDash(a.keluar) + '</td><td>' + rp(a.saldo) + '</td></tr>').join('') +
        '<tr class="tot"><td>Total</td><td>' + T('count') + '</td><td>' + rp(T('omzet')) + '</td><td>' + rp(T('donasi')) + '</td><td>' + rp(T('hpp')) + '</td><td>' + rp(T('opex')) + '</td><td>' + rp(T('laba')) + '</td><td>' + rp(T('masuk')) + '</td><td>' + rp(T('keluar')) + '</td><td></td></tr></tbody></table></div></section>';
    }
    if (tab === 'pengeluaran') {
      const q = Z.ui.eq.trim().toLowerCase(), list = o.exps.filter((e) => !q || (e.item + ' ' + e.cat + ' ' + e.purpose).toLowerCase().includes(q)).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const total = list.reduce((s, e) => s + e.amount, 0);
      const byCat = Z.byKey(o.exps, (e) => e.cat, (e) => e.amount).sort((a, b) => b.v - a.v);
      html += '<div class="toolbar"><div class="searchbox">' + icon('search') + '<input class="inp" id="eq" type="search" placeholder="Cari pengeluaran…" value="' + esc(Z.ui.eq) + '"></div><button class="btn pri" data-act="e-add">' + icon('plus') + 'Catat Pengeluaran</button></div>' +
        '<div class="grid row-2" style="margin-top:0"><section class="glass table-card"><div class="thead e"><span>Item</span><span>Detail</span><span style="text-align:right">Jumlah</span><span></span></div>' +
        (list.length ? list.map((e) => '<div class="erow"><div class="c-item">' + esc(e.item) + '</div><div class="c-amt">' + rp(e.amount) + '</div><div class="c-meta"><span class="mt"><span class="badge type">' + Z.dateMed(e.date) + '</span><span class="badge type">' + esc(e.cat) + '</span><span class="badge ' + (e.type === 'Operasional' ? 'aktif' : 'type') + '">' + e.type + '</span></span>' + (e.purpose ? '<small>' + esc(e.purpose) + '</small>' : '') + '</div><div class="c-act"><button class="ibtn" data-act="e-edit" data-id="' + e.id + '" aria-label="Ubah">' + icon('edit') + '</button><button class="ibtn danger" data-act="e-del" data-id="' + e.id + '" aria-label="Hapus">' + icon('trash') + '</button></div></div>').join('') : '<div class="empty">' + icon('wallet') + '<b>Belum ada pengeluaran</b>Catat beli stok, iklan, pulsa, dll.</div>') +
        (list.length ? '<div style="text-align:right;padding:10px 14px;font-weight:800">Total: ' + rp(total) + '</div>' : '') + '</section>' +
        '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('box') + '</span>Per Kategori</h3></div>' + (byCat.length ? '<div class="bars">' + byCat.map((c) => bar(c.key, rp(c.v), (c.v / byCat[0].v) * 100, true)).join('') + '</div>' : '<div class="empty">Belum ada data</div>') + '</section></div>';
    }
    Z.$('#view').innerHTML = html;
  };
  const kv = (l, v, cls) => '<div class="r ' + (cls || '') + '"><span>' + l + '</span><b>' + v + '</b></div>';

  /* ---------- PENGATURAN ---------- */
  V.pengaturan = function () {
    const S = Z.state, st = S.settings;
    const cats = Z.categoriesOfPricelist();
    let html = '<div class="set-grid">';
    html += '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('sun') + '</span>Tampilan & Keuangan</h3></div><div class="form">' +
      '<div class="field"><label>Tema</label><div class="seg" id="theme-seg">' + [['auto', 'Otomatis'], ['light', 'Terang'], ['dark', 'Gelap']].map(([v, l]) => '<button data-act="theme-set" data-v="' + v + '" class="' + (st.theme === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>' +
      '<div class="grid2"><div class="field"><label>Modal awal (saldo kas awal)</label><input class="inp" type="number" inputmode="numeric" min="0" step="1000" data-bind="settings.modalAwal" value="' + st.modalAwal + '"></div>' +
      '<div class="field"><label>“Segera habis” jika sisa ≤ (hari)</label><input class="inp" type="number" inputmode="numeric" min="1" max="30" data-bind="settings.warnDays" value="' + st.warnDays + '"></div></div>' +
      '<div class="field"><label>Cadangan dari laba bulanan (%)</label><input class="inp" type="number" inputmode="numeric" min="0" max="100" step="1" data-bind="settings.cadanganPct" value="' + st.cadanganPct + '"><span class="hint">Bagian laba yang ditahan dan tidak boleh ditarik (saran 20%).</span></div>' +
      '<div class="field"><label>Supplier utama (default di jurnal)</label><input class="inp" data-bind="settings.supplierDefault" value="' + esc(st.supplierDefault) + '" placeholder="mis. Reborn Store"></div></div></section>';

    const np = Z.notify.permission(), pay = st.pay;
    html += '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('chat') + '</span>WhatsApp & Notifikasi</h3></div><div class="form">' +
      '<div class="field"><label>Buka chat di</label><div class="seg">' + [['business', 'WA Business'], ['personal', 'WA biasa'], ['auto', 'Otomatis']].map(([v, l]) => '<button data-act="wa-set" data-v="' + v + '" class="' + ((st.waApp || 'business') === v ? 'on' : '') + '">' + l + '</button>').join('') + '</div><span class="hint">Tombol chat langsung membuka aplikasi yang dipilih dengan pesan sudah terisi. Jika aplikasinya tidak terpasang, otomatis membuka WhatsApp web (wa.me).</span></div>' +
      '<div class="field"><label>Notifikasi akun hampir expired</label><div class="row">' + (st.notify && np === 'granted' ? '<button class="btn sm" data-act="notif-off">Matikan</button><button class="btn sm" data-act="notif-test">Tes notifikasi</button>' : '<button class="btn sm pri" data-act="notif-on">' + icon('bell') + 'Aktifkan notifikasi</button>') + '<button class="btn sm" data-act="ics">' + icon('download') + 'Kalender alarm (.ics)</button></div>' +
      '<span class="hint" id="notif-st">' + (np === 'unsupported' ? 'Browser ini tidak mendukung notifikasi.' : np === 'denied' ? 'Izin notifikasi diblokir di pengaturan HP/browser.' : st.notify && np === 'granted' ? 'Aktif. Muncul di bar notifikasi saat app dibuka atau dicek di latar belakang.' : 'Belum aktif.') + '</span></div>' +
      '<div class="callout">' + icon('info') + '<div>Android bisa menunda pengecekan di latar belakang saat app lama tidak dibuka. Untuk alarm yang <b>pasti berbunyi</b>, unduh <b>Kalender alarm (.ics)</b> lalu buka dengan Google Calendar — alarm muncul H-3 jam 09.00 dan di hari expired.</div></div></div></section>';

    html += Z.syncPanel();
    html += '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('save') + '</span>Data & Keamanan</h3></div><div class="form"><div class="callout">' + icon('info') + '<div>Data tersimpan <b>di perangkat ini saja</b>, disalin otomatis (harian + sebelum tindakan besar) dan dicerminkan ke penyimpanan kedua. Tetap rutin <b>Cadangkan</b>.</div></div>' +
      '<div class="hint" id="store-info">Memeriksa penyimpanan…</div><div class="hint">Cadangan terakhir: <b>' + (st.lastBackupAt ? Z.dateMed(st.lastBackupAt) : 'belum pernah') + '</b> · ' + S.pricelist.length + ' produk · ' + S.journal.length + ' pembelian · ' + S.expenses.length + ' pengeluaran · ' + S.resellers.length + ' reseller.</div>' +
      '<div class="row"><button class="btn dark" data-act="backup">' + icon('download') + 'Cadangkan (.json)</button><button class="btn" data-act="import-pick">' + icon('upload') + 'Pulihkan / Impor (.json / .zip)</button></div><div class="row"><button class="btn" data-act="backup-full">' + icon('save') + 'Cadangan lengkap + foto (.zip)</button></div>' +
      '<div class="row"><button class="btn" data-act="close-books">' + icon('book') + 'Tutup Buku bulanan</button><button class="btn" data-act="snaps">' + icon('clock') + 'Salinan otomatis</button></div>' +
      '<div class="hint">Tutup Buku: unduh arsip bulan lalu, lalu bersihkan transaksi lama agar memori HP lega. Saldo kas dan saldo VIP <b>tidak berubah</b>.</div>' +
      '<div class="row"><button class="btn danger sm" data-act="reset-all">' + icon('trash') + 'Hapus semua data</button></div></div></section>';

    html += '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('wallet') + '</span>Info Pembayaran & Link</h3></div><div class="form"><div class="hint">Dipakai otomatis di pesan SOP (tagihan, top up, dll).</div>' +
      '<div class="grid2"><div class="field"><label>Bank / e-wallet</label><input class="inp" data-bind="settings.pay.bank" value="' + esc(pay.bank) + '" placeholder="mis. DANA"></div><div class="field"><label>No. rekening / HP</label><input class="inp" inputmode="numeric" data-bind="settings.pay.rekening" value="' + esc(pay.rekening) + '"></div></div>' +
      '<div class="field"><label>Atas nama</label><input class="inp" data-bind="settings.pay.atasNama" value="' + esc(pay.atasNama) + '"></div>' +
      '<div class="grid2"><div class="field"><label>Link aplikasi/web</label><input class="inp" data-bind="settings.pay.linkApp" value="' + esc(pay.linkApp) + '" placeholder="https://…"></div><div class="field"><label>Link grup VIP</label><input class="inp" data-bind="settings.pay.linkGrup" value="' + esc(pay.linkGrup) + '" placeholder="https://chat.whatsapp.com/…"></div></div></div></section>';

    html += '<section class="glass card full"><div class="card-head"><h3><span class="hic">' + icon('chat') + '</span>Template Pesan Pengingat</h3><div class="row"><button class="btn sm" data-act="tpl-open">' + icon('chat') + 'Semua template SOP</button><button class="btn sm" data-act="tpl-reset">Kembalikan bawaan</button></div></div>' +
      '<div class="grid2" style="align-items:start"><div><div class="lbl">Isi pesan — ketuk variabel untuk menyisipkan</div><div class="ph-chips">' + Z.PLACEHOLDERS.map(([k, d]) => '<button data-act="ph" data-k="' + k + '" title="' + esc(d) + '">{' + k + '}</button>').join('') + '</div>' +
      '<textarea class="inp" id="tpl" rows="13" style="min-height:300px">' + esc(S.template) + '</textarea><div class="hint" style="margin-top:6px">Gunakan *tebal* ala WhatsApp. {rekomendasi} diambil dari daftar di bawah.</div></div>' +
      '<div><div class="lbl" style="margin-bottom:8px">Pratinjau</div><div class="wa-preview" id="tpl-prev"></div></div></div></section>';

    html += '<section class="glass card full"><div class="card-head"><h3><span class="hic">' + icon('star') + '</span>Produk Rekomendasi di Pesan</h3><div class="row"><button class="btn sm" data-act="rec-add" data-k="product">' + icon('plus') + 'Produk</button><button class="btn sm" data-act="rec-add" data-k="text">' + icon('plus') + 'Teks bebas</button></div></div>' +
      '<div class="hint" style="margin-bottom:10px">Harga <b>“mulai Rp…”</b> otomatis mengikuti harga end-user termurah di kategori Pricelist — jadi ikut berubah saat kamu update Pricelist. Matikan saklar untuk menyembunyikan sebuah baris tanpa menghapusnya.</div><div id="recs">' +
      (S.recs.length ? S.recs.map((r, i) => recRow(r, i, cats)).join('') : '<div class="empty">Belum ada. Tambahkan produk rekomendasi.</div>') + '</div></section>';

    html += '<section class="glass card full"><div class="card-head"><h3><span class="hic">' + icon('wallet') + '</span>Kategori Pengeluaran</h3><button class="btn sm" data-act="cat-add">' + icon('plus') + 'Kategori</button></div><div class="hint" style="margin-bottom:10px"><b>Stok</b> = beli stok/modal vendor (kurangi kas, tidak kurangi laba). <b>Operasional</b> = biaya usaha (kurangi kas & laba). <b>Prive</b> = tarik pribadi (kurangi kas saja).</div><div id="cats">' +
      S.categories.map((c, i) => '<div class="cat-item"><input class="inp" data-bind="categories.' + i + '.name" value="' + esc(c.name) + '"><select class="inp" data-bind="categories.' + i + '.type">' + ['Stok', 'Operasional', 'Prive'].map((t) => '<option' + (c.type === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select><button class="ibtn danger" data-act="cat-del" data-i="' + i + '" aria-label="Hapus">' + icon('trash') + '</button></div>').join('') + '</div></section>';

    html += '<section class="glass card full"><div class="card-head"><h3><span class="hic">' + icon('book') + '</span>Panduan SOP</h3></div><div class="row">' + Z.SOP_GROUPS.map(([g, l]) => '<button class="btn" data-act="guide" data-g="' + g + '">' + l + '</button>').join('') + '</div></section>';
    html += '<section class="glass card full"><div class="card-head"><h3><span class="hic">' + icon('phone') + '</span>Pasang sebagai Aplikasi</h3></div><div class="form"><div>Buka di Chrome Android → menu <b>⋮</b> → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>. Setelah dibuka sekali dengan internet, aplikasi ini <b>jalan offline</b>. Untuk membuat file APK, pakai <b>pwabuilder.com</b> dengan alamat Vercel kamu (langkah lengkap ada di README).</div><div class="row" id="install-row"></div></div></section>';
    html += '</div>';
    Z.$('#view').innerHTML = html;
    V.refreshTplPreview();
    Z.persistInfo().then((i) => { const el = Z.$('#store-info'); if (!el) return; el.innerHTML = (i.persisted ? '🔒 Penyimpanan permanen aktif' : '⚠️ Penyimpanan belum permanen') + (i.usage != null ? ' · terpakai ' + (i.usage / 1048576).toFixed(1) + ' MB' : '') + (i.persisted ? '' : ' · <button class="btn sm" data-act="persist">Minta permanen</button>'); });
    if (window.__installPrompt) Z.$('#install-row').innerHTML = '<button class="btn pri" data-act="install">' + icon('download') + 'Instal sekarang</button>';
  };
  const recRow = (r, i, cats) => {
    const on = r.on !== false;
    const body = r.kind === 'text'
      ? '<textarea class="inp" rows="2" data-bind="recs.' + i + '.text" placeholder="Teks bebas, mis. promo e-book + link">' + esc(r.text || '') + '</textarea>'
      : '<input class="inp" data-bind="recs.' + i + '.label" value="' + esc(r.label) + '" placeholder="Nama produk"><select class="inp" data-bind="recs.' + i + '.cat"><option value="">(tanpa harga otomatis)</option>' + cats.map((c) => '<option value="' + esc(c) + '"' + (r.cat === c ? ' selected' : '') + '>Harga dari: ' + esc(c) + '</option>').join('') + '</select>';
    return '<div class="rec-item ' + (on ? '' : 'off') + '"><label class="switch"><input type="checkbox" data-bind="recs.' + i + '.on" ' + (on ? 'checked' : '') + ' aria-label="Tampilkan"><span></span></label>' +
      (r.kind === 'text' ? '<div class="emo" style="font-size:12px;color:var(--ink-3)">Teks</div>' : '<input class="inp emo" data-bind="recs.' + i + '.emoji" value="' + esc(r.emoji) + '" aria-label="Emoji" maxlength="6">') +
      '<div class="mid">' + body + '</div><div class="acts"><button class="ibtn" data-act="rec-up" data-i="' + i + '" aria-label="Naik">' + icon('up') + '</button><button class="ibtn" data-act="rec-down" data-i="' + i + '" aria-label="Turun">' + icon('down') + '</button><button class="ibtn danger" data-act="rec-del" data-i="' + i + '" aria-label="Hapus">' + icon('trash') + '</button></div></div>';
  };
  V.refreshTplPreview = function () {
    const el = Z.$('#tpl-prev'); if (!el) return;
    const sample = Z.journalRows().find((r) => r.status === 'Segera Habis') || Z.journalRows()[0] || { name: 'Budi', product: 'Claude Pro Share (1 Bln)', expiry: Z.addDays(Z.todayISO(), 3), sisa: 3, date: Z.todayISO(), price: 94900 };
    el.innerHTML = V.waHtml(Z.buildMessage(sample, (Z.$('#tpl') || {}).value != null ? Z.$('#tpl').value : Z.state.template));
  };
  V.waHtml = (txt) => esc(txt).replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(https?:\/\/[^\s<]+)/g, '<span style="text-decoration:underline;color:#0B6BCB">$1</span>');

  V.render = function () {
    if (Z.ui.ws && Z.ui.ws !== 'pd') { if (Z.book()) { Z.pribadi.render(); return; } Z.ui.ws = 'pd'; }
    Z.ui.page = Z.ui.page in TITLES ? Z.ui.page : 'dashboard';
    V.renderNav(); V.renderTop(); V._after = null;
    V[Z.ui.page]();
    if (V._after) requestAnimationFrame(V._after);
  };
})();
