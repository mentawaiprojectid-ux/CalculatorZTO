/* Zero To One — Ruang Pribadi & buku keuangan lain (pemasukan, pengeluaran, alokasi %, jurnal + foto bukti) */
(function () {
  'use strict';
  const Z = window.Z, { esc, icon, rp } = Z, V = Z.views, uid = Z.uid, num = Z.num;
  Object.assign(Z.ui, { ws: 'pd', bpage: 'ringkas', bmonth: Z.monthKey(Z.todayISO()), bf: 'all', bq: '', qc: '' });
  const PB = (Z.pribadi = {}); Z.pribadiActs = {};
  const $ = (id, r) => Z.$('#' + id, r);

  /* ---------- foto: disimpan di IndexedDB (terpisah dari data utama, hemat & aman) ---------- */
  const PH = (Z.photos = { cache: {} });
  const pdb = () => new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error('no idb')); const r = indexedDB.open('zto-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const tx = (mode, fn) => pdb().then((db) => new Promise((res, rej) => { const t = db.transaction('p', mode), st = t.objectStore('p'), rq = fn(st); t.oncomplete = () => { db.close(); res(rq && rq.result); }; t.onerror = () => { db.close(); rej(t.error); }; }));
  PH.put = (blob, id) => { id = id || 'f' + uid(); return tx('readwrite', (s) => s.put(blob, id)).then(() => id); };
  PH.get = (id) => tx('readonly', (s) => s.get(id));
  PH.del = (id) => { if (PH.cache[id]) { URL.revokeObjectURL(PH.cache[id]); delete PH.cache[id]; } return tx('readwrite', (s) => s.delete(id)).catch(() => {}); };
  PH.url = async (id) => { if (PH.cache[id]) return PH.cache[id]; const b = await PH.get(id); if (!b) return ''; return (PH.cache[id] = URL.createObjectURL(b)); };
  PH.hydrate = (root) => Z.$$('img[data-ph]', root || document).forEach((im) => { PH.url(im.dataset.ph).then((u) => { if (u) im.src = u; else im.alt = 'foto tidak ada'; }); });
  PH.fromFile = (file) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const M = 1400, k = Math.min(1, M / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob((b) => (b ? res(b) : rej(new Error('Gagal memproses foto'))), 'image/jpeg', 0.72); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Foto tidak bisa dibaca')); }; im.src = url;
  });
  PH.all = () => tx('readonly', (s) => s.getAllKeys());

  /* ---------- model buku ---------- */
  Z.newBook = function (name, emoji, blank) {
    const A = { keb: uid(), bis: uid(), tab: uid(), kul: uid(), sos: uid() }, c = (n, a, extra) => Object.assign({ id: uid(), name: n, allocId: a || '', budget: 0 }, extra || {});
    const b = { id: uid(), name: name || 'Pribadi', emoji: emoji || '👤', saldoAwal: 0, sources: [], cats: [], allocs: [], tx: [], notes: [] };
    if (blank) { b.sources = [{ id: uid(), name: 'Pemasukan', alloc: true }]; b.cats = [c('Pengeluaran', '')]; return b; }
    b.allocs = [{ id: A.keb, name: 'Kebutuhan pokok', pct: 50 }, { id: A.bis, name: 'Bisnis Zero To One', pct: 20, toBiz: true, cap: 0 }, { id: A.tab, name: 'Tabungan & dana darurat', pct: 15 }, { id: A.kul, name: 'Kuliah & pengembangan diri', pct: 10 }, { id: A.sos, name: 'Sosial & sedekah', pct: 5 }];
    b.sources = [{ id: uid(), name: 'Gaji guru', alloc: true }, { id: uid(), name: 'Tunjangan / honor', alloc: true }, { id: uid(), name: 'Beasiswa / kiriman', alloc: true }, { id: uid(), name: 'Dari bisnis Zero To One (prive)', alloc: false, prive: true }, { id: uid(), name: 'Pemasukan lain', alloc: true }];
    b.cats = [c('Makan & minum', A.keb), c('Transport', A.keb), c('Kos / listrik / air', A.keb), c('Pulsa & internet', A.keb), c('Belanja harian & rumah tangga', A.keb), c('Kesehatan', A.keb), c('Mengajar: alat & bahan', A.keb), c('Hiburan', A.keb), c('Kuliah: UKT, buku, tugas', A.kul), c('Modal ke bisnis', A.bis), c('Tabungan', A.tab), c('Dana darurat', A.tab), c('Sedekah / zakat', A.sos), c('Lain-lain', '')];
    return b;
  };
  Z.normBooks = function (st) {
    if (!Array.isArray(st.books)) st.books = [Z.newBook('Pribadi')];
    st.books = st.books.filter((b) => b && typeof b === 'object');
    st.books.forEach((b) => { b.id = b.id || uid(); b.name = b.name || 'Buku'; b.emoji = b.emoji || '📒'; b.saldoAwal = num(b.saldoAwal); ['sources', 'cats', 'allocs', 'tx', 'notes'].forEach((k) => { if (!Array.isArray(b[k])) b[k] = []; });
      b.tx.forEach((t, i) => { if (!t.id) t.id = uid(); t.amount = num(t.amount); if (t.ts == null) t.ts = Z.dayNum(t.date) * 864e5 + 43200000 + i; if (!Array.isArray(t.photos)) t.photos = []; });
      b.notes.forEach((n) => { if (!n.id) n.id = uid(); if (!Array.isArray(n.photos)) n.photos = []; }); });
  };
  Z.book = (id) => Z.state.books.find((b) => b.id === (id || Z.ui.ws));
  const catOf = (b, id) => b.cats.find((c) => c.id === id), srcOf = (b, id) => b.sources.find((c) => c.id === id), allocOf = (b, id) => b.allocs.find((a) => a.id === id);
  const txAlloc = (b, t) => (t.allocId === '-' ? '' : t.allocId || (catOf(b, t.cat) || {}).allocId || '');
  PB.catOf = catOf; PB.srcOf = srcOf;

  /* ---------- perhitungan ---------- */
  Z.bookAgg = function (b, key) {
    const inM = (t) => !key || Z.monthKey(t.date) === key, ins = b.tx.filter((t) => t.type === 'in' && inM(t)), outs = b.tx.filter((t) => t.type === 'out' && inM(t));
    const S = (a) => a.reduce((s, t) => s + t.amount, 0), basis = S(ins.filter((t) => (srcOf(b, t.cat) || {}).alloc !== false));
    const allocs = b.allocs.map((a) => { let target = Math.round((basis * num(a.pct)) / 100); if (a.toBiz && num(a.cap) > 0) target = Math.min(target, num(a.cap)); const used = S(outs.filter((t) => txAlloc(b, t) === a.id)); return { a, target, used, left: target - used }; });
    const un = S(outs.filter((t) => !allocOf(b, txAlloc(b, t)))), byCat = {}; outs.forEach((t) => { byCat[t.cat] = (byCat[t.cat] || 0) + t.amount; });
    const pct = b.allocs.reduce((s, a) => s + num(a.pct), 0);
    return { masuk: S(ins), keluar: S(outs), basis, allocs, un, byCat, pct, net: S(ins) - S(outs), n: ins.length + outs.length };
  };
  Z.bookSaldo = (b, uptoKey) => { const lim = uptoKey ? Z.addMonths(uptoKey, 1) + '-01' : '9999'; return num(b.saldoAwal) + b.tx.reduce((s, t) => (t.date < lim ? s + (t.type === 'in' ? t.amount : -t.amount) : s), 0); };
  Z.priveMonth = (key) => Z.expRows().filter((e) => e.type === 'Prive' && Z.monthKey(e.date) === key).reduce((s, e) => s + e.amount, 0);

  /* ---------- tab ruang di bagian atas + navigasi ---------- */
  PB.tabs = function () {
    return '<a class="ws-tab' + (Z.ui.ws === 'pd' ? ' on' : '') + '" href="#/dashboard">📦 Produk Digital</a>' + Z.state.books.map((b) => '<a class="ws-tab' + (Z.ui.ws === b.id ? ' on' : '') + '" href="#/p/' + b.id + '/ringkas">' + esc(b.emoji) + ' ' + esc(b.name) + '</a>').join('') + '<button class="ws-tab add" data-act="b-new" aria-label="Tambah ruang">' + icon('plus') + '</button>';
  };
  const BPAGES = [['ringkas', 'Ringkasan', 'home'], ['jurnal', 'Jurnal', 'book'], ['alokasi', 'Alokasi', 'pie'], ['catatan', 'Catatan', 'note'], ['atur', 'Atur', 'settings']];
  const BT = { ringkas: ['Ringkasan', 'Pemasukan, pengeluaran, dan sisa alokasi bulan ini'], jurnal: ['Jurnal Transaksi', 'Catat pemasukan & pengeluaran, lengkap dengan foto bukti'], alokasi: ['Alokasi', 'Bagi pemasukan dengan persen, dan batas dana ke bisnis'], catatan: ['Catatan Harian', 'Jurnal tulisan dengan foto'], atur: ['Atur Ruang', 'Kategori, sumber pemasukan, saldo awal, arsip'] };
  PB.render = function () {
    const b = Z.book(); const pg = Z.ui.bpage in BT ? Z.ui.bpage : 'ringkas'; Z.ui.bpage = pg;
    const agg = Z.bookAgg(b, Z.ui.bmonth), bizL = agg.allocs.filter((x) => x.a.toBiz);
    Z.$('#nav').innerHTML = '<div class="brand"><img src="' + V.logoSrc() + '" alt="Zero To One"><b>ZERO<br>TO ONE</b></div><nav class="links">' + BPAGES.map(([id, l, ic]) => '<a class="link' + (pg === id ? ' on' : '') + '" href="#/p/' + b.id + '/' + id + '">' + icon(ic) + '<span>' + l + '</span></a>').join('') + '</nav><div class="spacer"></div>' +
      '<div class="nav-cta"><b>' + esc(b.emoji + ' ' + b.name) + '</b><small>Saldo ' + rp(Z.bookSaldo(b)) + (bizL.length ? '<br>Boleh ke bisnis bln ini: ' + rp(bizL.reduce((s, x) => s + Math.max(0, x.left), 0)) : '') + '</small></div>';
    const dark = document.documentElement.dataset.theme === 'dark', [t, s] = BT[pg];
    Z.$('#topbar').innerHTML = '<img class="t-logo" src="' + V.logoSrc() + '" alt=""><div class="t-title"><h1>' + t + '</h1><div class="sub">' + s + '</div></div><div class="ws-tabs">' + PB.tabs() + '</div><div class="row t-actions" style="flex-wrap:nowrap;gap:8px">' + (pg === 'ringkas' || pg === 'jurnal' || pg === 'alokasi' ? V.monthNavB() : '') + '<button class="btn dark sm" data-act="b-export">' + icon('download') + '<span class="hide-sm">Laporan</span></button><button class="icon-btn" data-act="theme" aria-label="Ganti tema">' + icon(dark ? 'sun' : 'moon') + '</button></div>';
    PB['p_' + pg](b, agg); PH.hydrate(Z.$('#view'));
  };
  V.monthNavB = () => '<div class="month-nav"><button class="mn" data-act="b-month" data-d="-1" aria-label="Bulan sebelumnya">' + icon('chevL') + '</button><button class="ml" data-act="b-month-now">' + Z.monthLabel(Z.ui.bmonth) + '</button><button class="mn" data-act="b-month" data-d="1" aria-label="Bulan berikutnya">' + icon('chevR') + '</button></div>';
  const kpi = (ic, lbl, val, sub, cls) => '<section class="glass kpi ' + (cls || '') + '"><div class="k-top"><div class="k-ic">' + icon(ic) + '</div><div class="k-lbl">' + lbl + '</div></div><div class="k-val">' + val + '</div><div class="k-sub">' + (sub || '') + '</div></section>';
  const bar = (used, target) => { const p = target > 0 ? Math.min(100, (used / target) * 100) : used > 0 ? 100 : 0, over = used > target; return '<div class="track"><div class="fill ' + (over ? 'dk' : '') + '" style="width:' + Math.max(1.5, p) + '%;' + (over ? 'background:#D92D20' : '') + '"></div></div>'; };
  const thumbs = (ids, arch) => (ids && ids.length ? '<div class="thumbs">' + ids.map((id) => '<img data-ph="' + id + '" data-act="b-photo" data-id="' + id + '" alt="bukti" loading="lazy">').join('') + '</div>' : arch ? '<small class="hint">📎 foto sudah diarsipkan</small>' : '');
  const chart6 = (b) => { const keys = Z.monthsBack(Z.ui.bmonth, 6), d = keys.map((k) => { const a = Z.bookAgg(b, k); return [k, a.masuk, a.keluar]; }), mx = Math.max(1, ...d.map((x) => Math.max(x[1], x[2]))), H = 120, W = 100 / d.length;
    return '<svg viewBox="0 0 100 ' + (H + 16) + '" preserveAspectRatio="none" style="width:100%;height:170px">' + d.map((x, i) => { const h1 = (x[1] / mx) * H, h2 = (x[2] / mx) * H, X = i * W; return '<rect x="' + (X + W * 0.12) + '" y="' + (H - h1) + '" width="' + W * 0.36 + '" height="' + h1 + '" rx="1.2" fill="#F97316"/><rect x="' + (X + W * 0.52) + '" y="' + (H - h2) + '" width="' + W * 0.36 + '" height="' + h2 + '" rx="1.2" fill="#444"/><text x="' + (X + W / 2) + '" y="' + (H + 11) + '" font-size="5" text-anchor="middle" fill="#888">' + Z.MON3[+x[0].slice(5) - 1] + '</text>'; }).join('') + '</svg><div class="hint" style="display:flex;gap:14px"><span><i class="dot" style="background:#F97316"></i> Pemasukan</span><span><i class="dot" style="background:#444"></i> Pengeluaran</span></div>'; };

  /* ---------- RINGKASAN ---------- */
  PB.p_ringkas = function (b, a) {
    const key = Z.ui.bmonth, saldo = Z.bookSaldo(b, key), biz = a.allocs.filter((x) => x.a.toBiz), pv = Z.priveMonth(key), pvDone = b.tx.filter((t) => t.fromPrive === key).reduce((s, t) => s + t.amount, 0);
    let h = '<div class="grid kpis">' + kpi('wallet', 'Saldo ' + esc(b.name), rp(saldo), '<span>sampai akhir ' + Z.monthLabel(key) + '</span>', 'hero') + kpi('trend', 'Pemasukan', rp(a.masuk), '<span>' + Z.monthLabel(key) + '</span>') + kpi('down', 'Pengeluaran', rp(a.keluar), '<span>' + (a.masuk ? Z.pct((a.keluar / a.masuk) * 100) + ' dari pemasukan' : '–') + '</span>') + kpi('target', 'Sisa bulan ini', rp(a.net), '<span>' + (a.net >= 0 ? 'masih surplus' : 'defisit') + '</span>') + '</div>';
    if (biz.length) { const t = biz.reduce((s, x) => s + x.target, 0), u = biz.reduce((s, x) => s + x.used, 0); h += '<section class="glass card" style="margin-top:14px"><div class="card-head"><h3><span class="hic">' + icon('target') + '</span>Dana untuk bisnis bulan ini</h3></div><div class="saldo-box"><small>Boleh dialirkan</small><b>' + rp(Math.max(0, t - u)) + '</b></div><div class="hint">Batas ' + rp(t) + ' (' + biz.map((x) => num(x.a.pct) + '%').join(' + ') + ' dari pemasukan ' + rp(a.basis) + ') · sudah dialirkan ' + rp(u) + (u > t ? ' · <b style="color:#D92D20">melebihi batas ' + rp(u - t) + '</b>' : '') + '</div></section>'; }
    if (pv > pvDone && b.sources.some((s) => s.prive)) h += '<section class="glass card attn" style="margin-top:14px"><div class="card-head"><h3><span class="hic">' + icon('wallet') + '</span>Prive dari bisnis belum dicatat</h3></div><div class="hint">Di ruang Produk Digital, prive ' + Z.monthLabel(key) + ' tercatat ' + rp(pv) + '. Sudah dicatat di sini ' + rp(pvDone) + '.</div><div class="row" style="margin-top:8px"><button class="btn sm pri" data-act="b-prive" data-m="' + key + '">Catat ' + rp(pv - pvDone) + ' sebagai pemasukan</button></div></section>';
    h += '<div class="grid res-grid" style="margin-top:14px;gap:14px"><section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('pie') + '</span>Alokasi ' + Z.monthLabel(key) + '</h3></div>' + (a.allocs.length ? a.allocs.map((x) => '<div class="prog" style="margin:0 0 12px"><div class="prog-h"><span>' + esc(x.a.name) + ' <small class="hint">' + num(x.a.pct) + '%</small></span><b>' + rp(x.used) + ' / ' + rp(x.target) + '</b></div>' + bar(x.used, x.target) + '<small class="hint">' + (x.left >= 0 ? 'sisa ' + rp(x.left) : '<b style="color:#D92D20">lebih ' + rp(-x.left) + '</b>') + '</small></div>').join('') + (a.un ? '<div class="hint">Tanpa alokasi: ' + rp(a.un) + '</div>' : '') : '<div class="empty">Belum ada alokasi. Atur di tab Alokasi.</div>') + '</section>' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('trend') + '</span>6 bulan terakhir</h3></div>' + chart6(b) + '</section>' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('box') + '</span>Pengeluaran per kategori</h3></div>' + (Object.keys(a.byCat).length ? Object.entries(a.byCat).sort((x, y) => y[1] - x[1]).map(([id, v]) => { const c = catOf(b, id) || { name: 'Lainnya', budget: 0 }, bd = num(c.budget); return '<div class="prog" style="margin:0 0 10px"><div class="prog-h"><span>' + esc(c.name) + '</span><b>' + rp(v) + (bd ? ' / ' + rp(bd) : '') + '</b></div>' + (bd ? bar(v, bd) : '') + '</div>'; }).join('') : '<div class="empty">Belum ada pengeluaran bulan ini.</div>') + '</section></div>';
    h += '<div class="row" style="margin-top:14px"><button class="btn pri" data-act="b-tx-add" data-t="in">' + icon('plus') + 'Pemasukan</button><button class="btn dark" data-act="b-tx-add" data-t="out">' + icon('plus') + 'Pengeluaran</button></div>';
    Z.$('#view').innerHTML = h;
  };

  /* ---------- JURNAL ---------- */
  PB.p_jurnal = function (b, a) {
    const f = Z.ui.bf || 'all', q = (Z.ui.bq || '').toLowerCase(), key = Z.ui.bmonth;
    const rows = b.tx.filter((t) => Z.monthKey(t.date) === key && (f === 'all' || t.type === f || (f === 'foto' && t.photos.length)) && (!q || ((catOf(b, t.cat) || srcOf(b, t.cat) || {}).name + ' ' + (t.note || '')).toLowerCase().includes(q))).sort((x, y) => y.date.localeCompare(x.date) || y.ts - x.ts);
    let h = '<div class="toolbar"><div class="searchbox">' + icon('search') + '<input class="inp" id="bq" type="search" placeholder="Cari kategori / catatan…" value="' + esc(Z.ui.bq || '') + '" autocomplete="off"></div><button class="btn pri" data-act="b-tx-add" data-t="in">' + icon('plus') + 'Pemasukan</button><button class="btn dark" data-act="b-tx-add" data-t="out">' + icon('plus') + 'Pengeluaran</button></div>' +
      '<div class="chips">' + [['all', 'Semua'], ['in', 'Pemasukan'], ['out', 'Pengeluaran'], ['foto', 'Ada foto']].map(([v, l]) => '<button class="chip ' + (f === v ? 'on' : '') + '" data-act="b-filter" data-v="' + v + '">' + l + '</button>').join('') + '</div>' +
      '<div class="hint" style="margin:6px 2px">Masuk ' + rp(a.masuk) + ' · Keluar ' + rp(a.keluar) + ' · ' + rows.length + ' transaksi</div><section class="glass card" style="padding:6px 14px"><div class="list">';
    if (!rows.length) h += '<div class="empty">' + icon('book') + '<b>Belum ada transaksi</b>Tekan tombol Pemasukan / Pengeluaran di atas.</div>';
    rows.forEach((t) => { const c = t.type === 'out' ? catOf(b, t.cat) : srcOf(b, t.cat), al = t.type === 'out' ? allocOf(b, txAlloc(b, t)) : null;
      h += '<div class="li-row" style="align-items:flex-start"><div class="rank" style="color:' + (t.type === 'in' ? '#16A34A' : 'var(--orange)') + '">' + icon(t.type === 'in' ? 'plus' : 'down') + '</div><div class="t"><b>' + esc((c || {}).name || (t.type === 'in' ? 'Pemasukan' : 'Pengeluaran')) + '</b><small>' + Z.dateMed(t.date) + (al ? ' · ' + esc(al.name) : '') + (t.note ? ' · ' + esc(t.note) : '') + '</small>' + thumbs(t.photos, t.arch) + '</div><div class="r"><b style="color:' + (t.type === 'in' ? '#16A34A' : 'inherit') + '">' + (t.type === 'in' ? '+' : '−') + rp(t.amount) + '</b><span class="row" style="gap:4px"><button class="ibtn" data-act="b-tx-edit" data-id="' + t.id + '" aria-label="Ubah">' + icon('edit') + '</button><button class="ibtn danger" data-act="b-tx-del" data-id="' + t.id + '" aria-label="Hapus">' + icon('trash') + '</button></span></div></div>'; });
    Z.$('#view').innerHTML = h + '</div></section>';
  };

  /* ---------- ALOKASI ---------- */
  PB.p_alokasi = function (b, a) {
    const tot = a.pct, st = tot > 100 ? '<b style="color:#D92D20">' + tot + '% (melebihi 100%)</b>' : tot < 100 ? tot + '% (sisa ' + (100 - tot) + '% belum dialokasikan)' : '100% ✓';
    let h = '<div class="grid res-grid" style="gap:14px"><section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('target') + '</span>Hitung cepat</h3></div><div class="form"><div class="field"><label>Kalau pemasukan masuk Rp…</label><input class="inp" id="qc" type="number" inputmode="numeric" min="0" placeholder="mis. 3500000" value="' + esc(Z.ui.qc || '') + '"></div><div id="qc-out"></div><button class="btn sm pri" data-act="b-tx-add" data-t="in">' + icon('plus') + 'Catat sebagai pemasukan</button></div></section>' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('pie') + '</span>Atur persen alokasi</h3></div><div class="hint" style="margin-bottom:8px">Total: ' + st + '. Persen dihitung dari pemasukan yang ikut dialokasikan.</div><div class="form">' +
      b.allocs.map((x) => '<div class="field" style="border-top:1px solid var(--line);padding-top:10px"><div class="grid2"><input class="inp" data-bb="allocs:' + x.id + ':name" value="' + esc(x.name) + '" aria-label="Nama alokasi"><input class="inp" type="number" inputmode="decimal" min="0" max="100" step="0.5" data-bb="allocs:' + x.id + ':pct" value="' + num(x.pct) + '" aria-label="Persen"></div><div class="row" style="justify-content:space-between"><label class="row" style="gap:8px"><span class="switch"><input type="checkbox" data-bb="allocs:' + x.id + ':toBiz" ' + (x.toBiz ? 'checked' : '') + '><span></span></span><small class="hint">Untuk bisnis</small></label>' + (x.toBiz ? '<input class="inp" style="max-width:190px" type="number" inputmode="numeric" min="0" placeholder="Batas Rp/bln (opsional)" data-bb="allocs:' + x.id + ':cap" value="' + (num(x.cap) || '') + '">' : '') + '<button class="btn sm danger" data-act="b-alloc-del" data-id="' + x.id + '">' + icon('trash') + '</button></div></div>').join('') +
      '<button class="btn" data-act="b-alloc-add">' + icon('plus') + 'Tambah jenis alokasi</button></div></section></div>';
    h += '<section class="glass card" style="margin-top:14px"><div class="card-head"><h3><span class="hic">' + icon('pie') + '</span>Terpakai ' + Z.monthLabel(Z.ui.bmonth) + '</h3></div>' + a.allocs.map((x) => '<div class="prog" style="margin:0 0 12px"><div class="prog-h"><span>' + esc(x.a.name) + (x.a.toBiz ? ' 🏢' : '') + '</span><b>' + rp(x.used) + ' / ' + rp(x.target) + '</b></div>' + bar(x.used, x.target) + '</div>').join('') + '</section>';
    Z.$('#view').innerHTML = h; PB.qcRender(b);
  };
  PB.qcRender = function (b) { const el = Z.$('#qc-out'); if (!el) return; const v = num(Z.ui.qc), base = v; el.innerHTML = v > 0 ? '<div class="kv">' + b.allocs.map((x) => { let amt = Math.round((base * num(x.pct)) / 100); if (x.toBiz && num(x.cap) > 0) amt = Math.min(amt, num(x.cap)); return '<div class="r"><span>' + esc(x.name) + ' (' + num(x.pct) + '%)</span><b>' + rp(amt) + '</b></div>'; }).join('') + '<div class="r"><span>Belum dialokasikan</span><b>' + rp(Math.max(0, Math.round(base * (100 - b.allocs.reduce((s, x) => s + num(x.pct), 0)) / 100))) + '</b></div></div>' : ''; };

  /* ---------- CATATAN ---------- */
  PB.p_catatan = function (b) {
    const list = b.notes.slice().sort((x, y) => y.date.localeCompare(x.date) || (y.ts || 0) - (x.ts || 0));
    let h = '<div class="toolbar"><div style="flex:1"></div><button class="btn pri" data-act="b-note-add">' + icon('plus') + 'Tulis catatan</button></div>';
    if (!list.length) h += '<div class="empty glass card">' + icon('note') + '<b>Belum ada catatan</b>Tulis jurnal harian, rencana, atau bukti yang mau kamu simpan, boleh dengan foto.</div>';
    h += '<div class="grid" style="gap:12px">' + list.map((n) => '<section class="glass card"><div class="card-head"><h3>' + esc(n.title || 'Tanpa judul') + '</h3><small class="hint">' + Z.dateMed(n.date) + '</small></div><div style="white-space:pre-wrap;color:var(--ink-2)">' + esc(n.text || '') + '</div>' + thumbs(n.photos, n.arch) + '<div class="row" style="margin-top:10px"><button class="btn sm" data-act="b-note-edit" data-id="' + n.id + '">' + icon('edit') + 'Ubah</button><button class="btn sm danger" data-act="b-note-del" data-id="' + n.id + '">' + icon('trash') + '</button></div></section>').join('') + '</div>';
    Z.$('#view').innerHTML = h;
  };

  /* ---------- ATUR ---------- */
  PB.p_atur = function (b) {
    const alOpts = (sel) => '<option value="">Tanpa alokasi</option>' + b.allocs.map((x) => '<option value="' + x.id + '"' + (sel === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('');
    let h = '<div class="grid res-grid" style="gap:14px"><section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('settings') + '</span>Ruang ini</h3></div><div class="form"><div class="grid2"><div class="field"><label>Nama</label><input class="inp" data-bb="self:name" value="' + esc(b.name) + '"></div><div class="field"><label>Ikon (emoji)</label><input class="inp" data-bb="self:emoji" maxlength="4" value="' + esc(b.emoji) + '"></div></div><div class="field"><label>Saldo awal (uang yang sudah ada)</label><input class="inp" type="number" inputmode="numeric" data-bb="self:saldoAwal" value="' + num(b.saldoAwal) + '"></div><div class="row"><button class="btn" data-act="b-archive">' + icon('save') + 'Arsip & hemat memori</button><button class="btn danger" data-act="b-del">' + icon('trash') + 'Hapus ruang</button></div></div></section>' +
      '<section class="glass card"><div class="card-head"><h3><span class="hic">' + icon('trend') + '</span>Sumber pemasukan</h3></div><div class="form">' + b.sources.map((s) => '<div class="grid2" style="grid-template-columns:1fr auto auto;align-items:center"><input class="inp" data-bb="sources:' + s.id + ':name" value="' + esc(s.name) + '"><label class="row" style="gap:6px" title="Ikut dihitung untuk alokasi persen"><span class="switch"><input type="checkbox" data-bb="sources:' + s.id + ':alloc" ' + (s.alloc !== false ? 'checked' : '') + '><span></span></span><small class="hint">alokasi</small></label><button class="ibtn danger" data-act="b-src-del" data-id="' + s.id + '" aria-label="Hapus">' + icon('trash') + '</button></div>').join('') + '<button class="btn" data-act="b-src-add">' + icon('plus') + 'Tambah sumber</button></div></section></div>' +
      '<section class="glass card" style="margin-top:14px"><div class="card-head"><h3><span class="hic">' + icon('box') + '</span>Kategori pengeluaran</h3></div><div class="hint" style="margin-bottom:8px">Tiap kategori terhubung ke satu alokasi, dan boleh punya batas anggaran bulanan (opsional).</div><div class="form">' + b.cats.map((c) => '<div class="grid2" style="grid-template-columns:1.3fr 1fr 110px auto;align-items:center"><input class="inp" data-bb="cats:' + c.id + ':name" value="' + esc(c.name) + '"><select class="inp" data-bb="cats:' + c.id + ':allocId">' + alOpts(c.allocId) + '</select><input class="inp" type="number" inputmode="numeric" min="0" placeholder="Anggaran" data-bb="cats:' + c.id + ':budget" value="' + (num(c.budget) || '') + '"><button class="ibtn danger" data-act="b-cat-del" data-id="' + c.id + '" aria-label="Hapus">' + icon('trash') + '</button></div>').join('') + '<button class="btn" data-act="b-cat-add">' + icon('plus') + 'Tambah kategori</button></div></section>';
    Z.$('#view').innerHTML = h;
  };

  /* ---------- aksi (klik) ---------- */
  const A = Z.pribadiActs, R = () => Z.app.render(), save = () => Z.save();
  A['b-month'] = (el) => { Z.ui.bmonth = Z.addMonths(Z.ui.bmonth, +el.dataset.d); R(); };
  A['b-month-now'] = () => { Z.ui.bmonth = Z.monthKey(Z.todayISO()); R(); };
  A['b-filter'] = (el) => { Z.ui.bf = el.dataset.v; R(); };
  A['b-photo'] = async (el) => { const u = await PH.url(el.dataset.id); if (u) Z.openSheet(Z.sheetHead('Foto bukti') + '<img src="' + u + '" alt="bukti" style="width:100%;border-radius:14px">', { wide: true }); };
  A['b-new'] = () => Z.openSheet(Z.sheetHead('Tambah ruang', 'Satu ruang = satu buku keuangan sendiri') + '<div class="form"><div class="grid2"><div class="field"><label>Nama</label><input class="inp" id="nb-n" placeholder="mis. Sekolah, Kuliah, Keluarga"></div><div class="field"><label>Ikon</label><input class="inp" id="nb-e" maxlength="4" value="📒"></div></div><div class="field"><label>Mulai dari</label><select class="inp" id="nb-t"><option value="isi">Lengkap (alokasi & kategori contoh, bisa diedit)</option><option value="kosong">Kosong (atur sendiri dari nol)</option></select></div><div class="s-foot"><button class="btn" data-act="close-sheet">Batal</button><button class="btn pri" id="nb-ok">' + icon('check') + 'Buat</button></div></div>', { onMount: (sh) => { $('nb-ok', sh).onclick = () => { const n = $('nb-n', sh).value.trim(); if (!n) return Z.toast('Isi nama ruang', 'warn'); const b = Z.newBook(n, $('nb-e', sh).value.trim() || '📒', $('nb-t', sh).value === 'kosong'); Z.state.books.push(b); save(); Z.closeSheet(true); location.hash = '#/p/' + b.id + '/ringkas'; }; } });
  A['b-del'] = () => { const b = Z.book(); Z.confirmBox('Hapus ruang "' + esc(b.name) + '"?', 'Semua transaksi, catatan, dan fotonya ikut terhapus. Salinan data dibuat otomatis, tapi foto tidak bisa dikembalikan. Unduh laporan/arsip dulu jika perlu.', 'Hapus', async () => { Z.snapshotNow(); const ids = []; b.tx.concat(b.notes).forEach((x) => ids.push(...x.photos)); await Promise.all(ids.map(PH.del)); Z.state.books = Z.state.books.filter((x) => x.id !== b.id); save(); location.hash = '#/dashboard'; }, true); };
  A['b-prive'] = (el) => { const b = Z.book(), key = el.dataset.m, src = b.sources.find((s) => s.prive); if (!src) return; const done = b.tx.filter((t) => t.fromPrive === key).reduce((s, t) => s + t.amount, 0), amt = Z.priveMonth(key) - done; if (amt <= 0) return; b.tx.push({ id: uid(), type: 'in', date: Z.todayISO(), ts: Date.now(), amount: amt, cat: src.id, allocId: '', note: 'Prive dari bisnis ' + Z.monthLabel(key), photos: [], fromPrive: key }); save(); Z.toast('Prive dicatat'); R(); };
  A['b-alloc-add'] = () => { Z.book().allocs.push({ id: uid(), name: 'Alokasi baru', pct: 0 }); save(); R(); };
  A['b-alloc-del'] = (el) => { const b = Z.book(), id = el.dataset.id; Z.confirmBox('Hapus alokasi?', 'Kategori yang terhubung jadi "Tanpa alokasi".', 'Hapus', () => { b.allocs = b.allocs.filter((x) => x.id !== id); b.cats.forEach((c) => { if (c.allocId === id) c.allocId = ''; }); b.tx.forEach((t) => { if (t.allocId === id) t.allocId = ''; }); save(); R(); }, true); };
  A['b-src-add'] = () => { Z.book().sources.push({ id: uid(), name: 'Sumber baru', alloc: true }); save(); R(); };
  A['b-src-del'] = (el) => { const b = Z.book(); if (b.tx.some((t) => t.type === 'in' && t.cat === el.dataset.id)) return Z.toast('Sumber ini dipakai transaksi — tidak bisa dihapus', 'warn'); b.sources = b.sources.filter((x) => x.id !== el.dataset.id); save(); R(); };
  A['b-cat-add'] = () => { Z.book().cats.push({ id: uid(), name: 'Kategori baru', allocId: '', budget: 0 }); save(); R(); };
  A['b-cat-del'] = (el) => { const b = Z.book(); if (b.tx.some((t) => t.type === 'out' && t.cat === el.dataset.id)) return Z.toast('Kategori ini dipakai transaksi — tidak bisa dihapus', 'warn'); b.cats = b.cats.filter((x) => x.id !== el.dataset.id); save(); R(); };
  A['b-tx-del'] = (el) => { const b = Z.book(), t = b.tx.find((x) => x.id === el.dataset.id); Z.confirmBox('Hapus transaksi?', rp(t.amount) + ' tanggal ' + Z.dateMed(t.date) + ' dan foto buktinya akan terhapus.', 'Hapus', async () => { Z.snapshotNow(); await Promise.all(t.photos.map(PH.del)); b.tx = b.tx.filter((x) => x.id !== t.id); save(); R(); }, true); };
  A['b-note-del'] = (el) => { const b = Z.book(), n = b.notes.find((x) => x.id === el.dataset.id); Z.confirmBox('Hapus catatan?', 'Catatan dan fotonya akan terhapus.', 'Hapus', async () => { await Promise.all(n.photos.map(PH.del)); b.notes = b.notes.filter((x) => x.id !== n.id); save(); R(); }, true); };
  A['b-tx-add'] = (el) => PB.txForm(null, el.dataset.t); A['b-tx-edit'] = (el) => PB.txForm(el.dataset.id);
  A['b-note-add'] = () => PB.noteForm(); A['b-note-edit'] = (el) => PB.noteForm(el.dataset.id);

  /* ---------- input: edit langsung (change) + pencarian + hitung cepat ---------- */
  document.addEventListener('change', (e) => { const t = e.target, bb = t.dataset && t.dataset.bb; if (!bb || Z.ui.ws === 'pd') return; const b = Z.book(); if (!b) return; const p = bb.split(':');
    const val = t.type === 'checkbox' ? t.checked : t.type === 'number' ? num(t.value) : t.value;
    if (p[0] === 'self') b[p[1]] = p[1] === 'saldoAwal' ? num(val) : String(val).trim() || b[p[1]]; else { const it = b[p[0]].find((x) => x.id === p[1]); if (!it) return; it[p[2]] = (p[2] === 'name') ? (String(val).trim() || it.name) : val; if (p[2] === 'pct') it.pct = Math.max(0, Math.min(100, num(val))); }
    save(); R(); });
  document.addEventListener('input', (e) => { const t = e.target; if (Z.ui.ws === 'pd') return;
    if (t.id === 'bq') { Z.ui.bq = t.value; R(); const el = Z.$('#bq'); if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (x) { /* abaikan */ } } }
    else if (t.id === 'qc') { Z.ui.qc = t.value; PB.qcRender(Z.book()); } });

  /* ---------- form transaksi (dengan foto) ---------- */
  const photoField = () => '<div class="field"><label>Foto bukti (struk, nota, dll)</label><div class="row"><button type="button" class="btn sm" id="ph-cam">' + icon('camera') + 'Kamera</button><button type="button" class="btn sm" id="ph-gal">' + icon('image') + 'Galeri</button></div><div class="thumbs" id="ph-list"></div></div>';
  function photoCtl(sh, ids, fresh) {
    const draw = () => { const box = $('ph-list', sh); box.innerHTML = ids.map((id) => '<span class="th"><img data-ph="' + id + '" alt="foto"><button type="button" class="x" data-rm="' + id + '" aria-label="Hapus foto">×</button></span>').join(''); PH.hydrate(box); };
    const pick = (cam) => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (cam) inp.capture = 'environment'; else inp.multiple = true;
      inp.onchange = async () => { for (const f of Array.from(inp.files || [])) { try { const id = await PH.put(await PH.fromFile(f)); ids.push(id); fresh.push(id); } catch (e) { Z.toast(e.message, 'warn'); } } draw(); }; inp.click(); };
    $('ph-cam', sh).onclick = () => pick(true); $('ph-gal', sh).onclick = () => pick(false);
    $('ph-list', sh).addEventListener('click', (e) => { const x = e.target.closest('[data-rm]'); if (x) { const id = x.dataset.rm; ids.splice(ids.indexOf(id), 1); draw(); } }); draw();
  }
  PB.txForm = function (id, type) {
    const b = Z.book(), ed = id ? b.tx.find((x) => x.id === id) : null, t = Object.assign({ type: type || 'out', date: Z.todayISO(), amount: '', cat: '', allocId: '', note: '', photos: [] }, ed || {}), isIn = t.type === 'in', ids = t.photos.slice(), fresh = [], orig = t.photos.slice();
    const opts = (isIn ? b.sources : b.cats).map((c) => '<option value="' + c.id + '"' + (t.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');
    const html = Z.sheetHead((ed ? 'Ubah ' : '') + (isIn ? 'Pemasukan' : 'Pengeluaran')) + '<form class="form" id="tf" autocomplete="off"><div class="grid2"><div class="field"><label>Tanggal</label><input class="inp" id="t-d" type="date" required value="' + t.date + '"></div><div class="field"><label>Jumlah (Rp)</label><input class="inp" id="t-a" type="number" inputmode="numeric" min="1" required value="' + (t.amount || '') + '"></div></div>' +
      '<div class="field"><label>' + (isIn ? 'Sumber' : 'Kategori') + '</label><select class="inp" id="t-c">' + opts + '<option value="__new">＋ Baru…</option></select></div><div class="field" id="t-nw" style="display:none"><label>Nama baru</label><input class="inp" id="t-nn"></div>' +
      (isIn ? '' : '<div class="field"><label>Alokasi</label><select class="inp" id="t-al"><option value="">Otomatis (ikut kategori)</option><option value="-"' + (t.allocId === '-' ? ' selected' : '') + '>Tanpa alokasi</option>' + b.allocs.map((x) => '<option value="' + x.id + '"' + (t.allocId === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></div>') +
      '<div class="field"><label>Catatan</label><input class="inp" id="t-n" value="' + esc(t.note) + '" placeholder="mis. beli buku, makan siang"></div>' + photoField() + '<div class="s-foot"><button type="button" class="btn" data-act="close-sheet">Batal</button><button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>';
    Z.openSheet(html, { onClose: () => { fresh.forEach(PH.del); }, onMount(sh) {
      photoCtl(sh, ids, fresh); const sel = $('t-c', sh); sel.onchange = () => { $('t-nw', sh).style.display = sel.value === '__new' ? '' : 'none'; };
      $('tf', sh).addEventListener('submit', (e) => { e.preventDefault(); const amt = num($('t-a', sh).value); if (amt <= 0) return Z.toast('Isi jumlah', 'warn');
        let cat = sel.value; if (cat === '__new') { const n = $('t-nn', sh).value.trim(); if (!n) return Z.toast('Isi nama baru', 'warn'); cat = uid(); (isIn ? b.sources : b.cats).push(isIn ? { id: cat, name: n, alloc: true } : { id: cat, name: n, allocId: '', budget: 0 }); }
        if (!cat) return Z.toast('Pilih ' + (isIn ? 'sumber' : 'kategori'), 'warn');
        const rec = Object.assign(ed || { id: uid(), type: t.type }, { date: $('t-d', sh).value, ts: ed ? ed.ts : Date.now(), amount: amt, cat, allocId: isIn ? '' : $('t-al', sh).value, note: $('t-n', sh).value.trim(), photos: ids });
        if (!ed) b.tx.push(rec); orig.filter((x) => !ids.includes(x)).forEach(PH.del); fresh.length = 0; save(); Z.closeSheet(true); Z.toast('Tersimpan'); R(); }); } });
  };
  PB.noteForm = function (id) {
    const b = Z.book(), ed = id ? b.notes.find((x) => x.id === id) : null, n = Object.assign({ date: Z.todayISO(), title: '', text: '', photos: [] }, ed || {}), ids = n.photos.slice(), fresh = [], orig = n.photos.slice();
    Z.openSheet(Z.sheetHead(ed ? 'Ubah catatan' : 'Catatan baru') + '<form class="form" id="nf" autocomplete="off"><div class="grid2"><div class="field"><label>Tanggal</label><input class="inp" id="n-d" type="date" value="' + n.date + '"></div><div class="field"><label>Judul</label><input class="inp" id="n-t" value="' + esc(n.title) + '"></div></div><div class="field"><label>Isi catatan</label><textarea class="inp" id="n-x" rows="7">' + esc(n.text) + '</textarea></div>' + photoField() + '<div class="s-foot"><button type="button" class="btn" data-act="close-sheet">Batal</button><button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>', { onClose: () => fresh.forEach(PH.del), onMount(sh) {
      photoCtl(sh, ids, fresh); $('nf', sh).addEventListener('submit', (e) => { e.preventDefault(); const rec = Object.assign(ed || { id: uid(), ts: Date.now() }, { date: $('n-d', sh).value, title: $('n-t', sh).value.trim(), text: $('n-x', sh).value, photos: ids }); if (!rec.title && !rec.text.trim() && !ids.length) return Z.toast('Catatan masih kosong', 'warn'); if (!ed) b.notes.push(rec); orig.filter((x) => !ids.includes(x)).forEach(PH.del); fresh.length = 0; save(); Z.closeSheet(true); R(); }); } });
  };
})();
