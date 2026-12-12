/* Zero To One — sambungan ke toko (kirim produk, ambil pesanan, produk terlaris).
   Hanya data produk (nama, jenis, vendor, durasi, harga jual) yang dikirim. Saldo, laba, modal, dan data klien tidak pernah dikirim.
   Alamat & kunci disimpan terpisah di perangkat (tidak ikut file cadangan). */
(function () {
  'use strict';
  const Z = window.Z, { esc, icon, rp } = Z;
  const LS = 'zto-sync-cfg', DEF = 'https://zerotoone-store.vercel.app';
  const cfg = () => { try { const c = JSON.parse(localStorage.getItem(LS) || '{}'); return { url: String(c.url || DEF).replace(/\/+$/, ''), key: String(c.key || '') }; } catch (e) { return { url: DEF, key: '' }; } };
  const setCfg = (c) => { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) { /* abaikan */ } };
  const S = (Z.sync = {}); Z.syncActs = {}; let busy = false;
  const shop = () => { const s = Z.state; if (!s.shop || typeof s.shop !== 'object') s.shop = {}; const h = s.shop; h.orders = Array.isArray(h.orders) ? h.orders : []; h.ignored = Array.isArray(h.ignored) ? h.ignored : []; h.lastPull = Z.num(h.lastPull); return h; };
  const nk = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const wib = (ms) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
  const imported = (id) => Z.state.journal.some((j) => j.orderId === id);

  S.payload = () => Z.state.pricelist.map((p) => ({ id: p.id, name: p.name, cat: p.cat, vendor: p.vendor || Z.vendorOfName(p) || '', days: p.days, enduser: Z.num(p.enduser), reseller: Z.num(p.reseller), vip: p.vip != null && p.vip !== '' ? Z.num(p.vip) : Z.num(p.reseller) })).filter((p) => p.name && p.enduser > 0);
  S.call = async function (path, opt) {
    const c = cfg(); if (!c.key) throw new Error('Isi kunci sinkron dulu.');
    if (!/^https:\/\//.test(c.url)) throw new Error('Alamat toko harus diawali https://');
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 25000);
    try {
      const r = await fetch(c.url + '/api/sync' + path, Object.assign({ signal: ac.signal, headers: Object.assign({ 'x-sync-key': c.key }, opt && opt.body ? { 'content-type': 'application/json' } : {}) }, opt || {}));
      let j = null; try { j = await r.json(); } catch (e) { /* kosong */ }
      if (!r.ok) { const e = (j && j.error) || r.status; throw new Error(e === 'kunci' ? 'Kunci sinkron salah.' : e === 'belum-aktif' ? 'Toko belum mengaktifkan SYNC_KEY di Vercel.' : e === 'rate' ? 'Terlalu banyak percobaan. Coba lagi nanti.' : e === 'terlalu-sedikit' ? 'Daftar produk di kalkulator jauh lebih sedikit dari toko. Dibatalkan agar katalog tidak terhapus.' : 'Toko menolak (' + e + ').'); }
      return j;
    } catch (e) { if (e.name === 'AbortError') throw new Error('Toko tidak menjawab. Periksa internet.'); if (e instanceof TypeError) throw new Error('Tidak bisa terhubung. Periksa internet dan alamat toko.'); throw e; } finally { clearTimeout(t); }
  };
  const run = async (fn) => { if (busy) return; busy = true; try { await fn(); } catch (e) { Z.toast(e.message || 'Gagal', 'warn'); } finally { busy = false; if (Z.ui.page === 'pengaturan') Z.app.render(); } };

  // ---- aksi ----
  Z.syncActs['sy-test'] = () => run(async () => { const j = await S.call('?ping=1'); Z.toast('Tersambung. Toko punya ' + j.products + ' produk.', 'ok'); });
  Z.syncActs['sy-push'] = () => run(async () => {
    const products = S.payload(); if (!products.length) throw new Error('Pricelist kalkulator masih kosong.');
    const j = await S.call('', { method: 'POST', body: JSON.stringify({ mode: 'dry', products }) }), m = j.summary, n = m.baru + m.ubah + m.hilang + m.kembali;
    const lab = { baru: 'Baru', ubah: 'Ubah', hilang: 'Disembunyikan', kembali: 'Tampil lagi' };
    const list = j.changes.length ? '<div class="sy-list">' + j.changes.map((c) => '<div class="r"><span><b>' + lab[c.t] + '</b> · ' + esc(c.n) + '</span><small>' + esc(c.d) + '</small></div>').join('') + '</div>' + (n > j.changes.length ? '<div class="hint">…dan ' + (n - j.changes.length) + ' lainnya.</div>' : '') : '<div class="empty">Tidak ada perubahan. Toko sudah sama dengan kalkulator.</div>';
    Z.openSheet(Z.sheetHead('Kirim ke toko', 'Pratinjau perubahan katalog') +
      '<div class="calc-chips"><div class="cc"><small>Baru</small>' + m.baru + '</div><div class="cc"><small>Berubah</small>' + m.ubah + '</div><div class="cc"><small>Disembunyikan</small>' + m.hilang + '</div><div class="cc"><small>Sama</small>' + m.sama + '</div></div>' + list +
      (j.newCats.length ? '<div class="hint">Kategori baru di toko: <b>' + esc(j.newCats.join(', ')) + '</b></div>' : '') +
      '<div class="hint">Stok, status sembunyi, dan kode grup yang kamu atur di toko tidak berubah. Produk baru tampil tanpa batas stok.</div>' +
      '<div class="s-foot"><button class="btn" data-act="close-sheet">Batal</button><button class="btn pri" data-act="sy-apply"' + (n ? '' : ' disabled') + '>' + icon('upload') + 'Terapkan ke toko</button></div>', { wide: true });
    S._pending = products;
  });
  Z.syncActs['sy-apply'] = () => run(async () => {
    const products = S._pending || S.payload(); const j = await S.call('', { method: 'POST', body: JSON.stringify({ mode: 'apply', products }) });
    Z.closeSheet(true); Z.state.settings.lastSyncAt = new Date().toISOString().slice(0, 16); Z.save(); Z.toast('Katalog diperbarui (' + (j.summary.baru + j.summary.ubah + j.summary.hilang + j.summary.kembali) + ' perubahan)', 'ok');
  });
  Z.syncActs['sy-pull'] = () => run(async () => {
    const h = shop(), j = await S.call('?orders=1&since=' + Math.max(0, h.lastPull - 7 * 864e5)), byId = new Map(h.orders.map((o) => [o.id, o]));
    let fresh = 0; (j.orders || []).forEach((o) => { if (!byId.has(o.id)) fresh++; byId.set(o.id, o); });
    h.orders = Array.from(byId.values()).sort((a, b) => b.ts - a.ts).slice(0, 300); h.lastPull = Date.now(); Z.save();
    Z.toast(fresh ? fresh + ' pesanan baru diambil' : 'Tidak ada pesanan baru', 'ok');
  });
  Z.syncActs['sy-log'] = (b) => {
    const o = shop().orders.find((x) => x.id === b.dataset.id); if (!o) return;
    const pr = Z.productByName(o.prodName) || Z.state.pricelist.find((p) => nk(p.name) === nk(o.prodName));
    const q = o.qty > 1 ? o.qty : 1, date = wib(o.doneAt || o.ts), days = pr ? pr.days : Z.num(o.days);
    Z.forms.journal(null, { name: o.nama, phone: o.wa || '', email: o.email || '', product: pr ? pr.name : o.prodName, date, orderId: o.id, modal: pr ? Z.num(pr.modal) * q : '', price: Z.num(o.price) * q, paid: Z.num(o.total) || Z.num(o.price) * q, expiry: days ? Z.addDays(date, days) : '', garansi: pr ? Z.garansiDefault(pr.name, pr.days) : '', note: 'Pesanan toko ' + o.id + (o.qty > 1 ? ' (x' + o.qty + ')' : '') });
  };
  Z.syncActs['sy-skip'] = (b) => { const h = shop(); if (!h.ignored.includes(b.dataset.id)) h.ignored.push(b.dataset.id); Z.save(); Z.app.render(); };
  document.addEventListener('change', (e) => {
    const t = e.target; if (!t || (t.id !== 'sy-url' && t.id !== 'sy-key')) return;
    const c = cfg(); if (t.id === 'sy-url') c.url = t.value.trim() || DEF; else c.key = t.value.trim(); setCfg(c); Z.toast('Tersimpan di perangkat ini', 'ok');
  });

  // ---- tampilan ----
  S.todo = () => shop().orders.filter((o) => o.status === 'selesai' && !imported(o.id) && !shop().ignored.includes(o.id));
  S.best = function () {
    const since = Date.now() - 30 * 864e5, rows = shop().orders.filter((o) => o.status === 'selesai' && (o.doneAt || o.ts) >= since), by = (f) => { const m = new Map(); rows.forEach((o) => { const k = f(o); if (!k) return; m.set(k, (m.get(k) || 0) + (o.qty || 1)); }); return Array.from(m, ([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n).slice(0, 5); };
    const vend = (o) => { const p = Z.productByName(o.prodName) || Z.state.pricelist.find((x) => nk(x.name) === nk(o.prodName)); return p ? (p.vendor || Z.vendorOfName(p)) : ''; };
    return { total: rows.reduce((s, o) => s + (o.qty || 1), 0), prod: by((o) => o.prodName), cat: by((o) => o.cat), vend: by(vend) };
  };
  Z.syncPanel = function () {
    const c = cfg(), h = shop(), todo = S.todo(), wait = h.orders.filter((o) => o.status === 'menunggu' && !h.ignored.includes(o.id)).length, b = S.best();
    const rank = (a, u) => a.length ? a.map((x, i) => '<div class="r"><span>' + (i + 1) + '. ' + esc(x.k) + '</span><b>' + x.n + ' ' + u + '</b></div>').join('') : '<div class="hint">Belum ada data.</div>';
    return '<section class="glass card full"><div class="card-head"><h3><span class="hic">' + icon('upload') + '</span>Sambungan Toko</h3></div><div class="form">' +
      '<div class="hint">Yang dikirim ke toko hanya <b>nama produk, jenis, vendor, durasi, dan harga jual</b>. Saldo, laba, modal, dan data klien tidak pernah dikirim. Alamat dan kunci disimpan di perangkat ini saja dan tidak ikut file cadangan.</div>' +
      '<div class="grid2"><div class="field"><label for="sy-url">Alamat toko</label><input class="inp" id="sy-url" value="' + esc(c.url) + '" placeholder="https://…vercel.app"></div>' +
      '<div class="field"><label for="sy-key">Kunci sinkron</label><input class="inp" id="sy-key" type="password" autocomplete="off" value="' + esc(c.key) + '" placeholder="tempel kunci dari Vercel"></div></div>' +
      '<div class="row"><button class="btn" data-act="sy-test">Tes sambungan</button><button class="btn pri" data-act="sy-push">' + icon('upload') + 'Kirim produk ke toko</button><button class="btn dark" data-act="sy-pull">' + icon('download') + 'Ambil pesanan toko</button></div>' +
      '<div class="hint">Pembaruan terakhir ke toko: <b>' + (Z.state.settings.lastSyncAt ? esc(Z.state.settings.lastSyncAt.replace('T', ' ')) : 'belum pernah') + '</b> · Pesanan terakhir diambil: <b>' + (h.lastPull ? esc(new Date(h.lastPull + 7 * 3600e3).toISOString().slice(0, 16).replace('T', ' ')) : 'belum pernah') + '</b></div>' +
      '<div class="lbl" style="margin-top:6px">Pesanan selesai yang belum dicatat (' + todo.length + ')' + (wait ? ' · ' + wait + ' masih menunggu bayar di toko' : '') + '</div>' +
      (todo.length ? todo.slice(0, 15).map((o) => '<div class="rec-item" style="align-items:center;gap:8px"><div style="flex:1;min-width:0"><b>' + esc(o.nama || 'Pelanggan') + '</b> · ' + esc(o.prodName) + (o.qty > 1 ? ' ×' + o.qty : '') + '<br><small>' + rp(o.total) + ' · ' + esc(o.id) + ' · ' + (o.via === 'telegram' ? 'bot Telegram' : o.via === 'manual' ? 'manual' : 'situs') + '</small></div><button class="btn sm pri" data-act="sy-log" data-id="' + esc(o.id) + '">Catat</button><button class="btn sm" data-act="sy-skip" data-id="' + esc(o.id) + '">Abaikan</button></div>').join('') : '<div class="empty">Tidak ada. Tekan “Ambil pesanan toko” untuk memeriksa.</div>') +
      '<div class="grid2" style="align-items:start;margin-top:10px"><div><div class="lbl">Produk terlaris 30 hari (' + b.total + ' terjual)</div><div class="kv">' + rank(b.prod, 'x') + '</div></div><div><div class="lbl">Vendor terlaris</div><div class="kv">' + rank(b.vend, 'x') + '</div><div class="lbl" style="margin-top:8px">Kategori terlaris</div><div class="kv">' + rank(b.cat, 'x') + '</div></div></div>' +
      '</div></section>';
  };
})();
