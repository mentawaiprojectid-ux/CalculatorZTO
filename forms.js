/* Zero To One — formulir: jurnal, pricelist, pengeluaran, pengingat WhatsApp */
(function () {
  'use strict';
  const Z = window.Z, { esc, icon, rp } = Z;
  const F = (Z.forms = {});
  const val = (sh, id) => (Z.$('#' + id, sh) || {}).value;

  /* ---------- JURNAL ---------- */
  F.journal = function (id, preset) {
    const editing = id ? Z.state.journal.find((x) => x.id === id) : null;
    const j = Object.assign({ date: Z.todayISO(), name: '', phone: '', type: 'User Biasa', email: '', product: '', supplier: Z.state.settings.supplierDefault || '', days: 0, garansi: '', orderId: '', renewOf: '', modal: '', price: '', paid: '', expiry: '', note: '', method: '', viaSaldo: false, resellerId: '' }, editing || {}, preset || {});
    const dirty = { gar: !!editing, modal: !!editing, price: !!editing, paid: !!editing, expiry: !!editing && !!j.expiry };
    const groups = Z.categoriesOfPricelist();
    const supp = Array.from(new Set(Z.state.journal.map((x) => x.supplier).concat(Z.state.settings.supplierDefault).filter(Boolean)));
    const prodOpts = '<option value="">— pilih produk —</option>' + groups.map((g) => '<optgroup label="' + esc(g) + '">' + Z.state.pricelist.filter((p) => p.cat === g).map((p) => '<option value="' + esc(p.name) + '"' + (p.name === j.product ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</optgroup>').join('') +
      (j.product && !Z.productByName(j.product) ? '<option value="' + esc(j.product) + '" selected>' + esc(j.product) + ' (tidak ada di pricelist)</option>' : '');
    const html = Z.sheetHead(editing ? 'Ubah Pembelian' : preset ? 'Perpanjang Pembelian' : 'Tambah Pembelian') +
      '<form class="form" id="jf" autocomplete="off"><div class="grid2"><div class="field"><label for="f-name">Nama pembeli *</label><input class="inp" id="f-name" required value="' + esc(j.name) + '" list="res-list" placeholder="mis. Yolan"><datalist id="res-list">' + Z.state.resellers.map((r) => '<option value="' + esc(r.name) + '">').join('') + '</datalist></div>' +
      '<div class="field"><label for="f-phone">Nomor HP / WhatsApp</label><input class="inp" id="f-phone" type="tel" inputmode="tel" value="' + esc(j.phone) + '" placeholder="08123456789"><span class="hint" id="f-phone-h"></span></div></div>' +
      '<div class="grid2"><div class="field"><label for="f-type">Tipe pembeli</label><select class="inp" id="f-type">' + Z.BUYER_TYPES.map((t) => '<option' + (j.type === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="f-email">Email pembeli</label><input class="inp" id="f-email" type="email" inputmode="email" value="' + esc(j.email) + '" placeholder="nama@gmail.com"></div></div>' +
      '<div class="field"><label for="f-prod">Produk *</label><select class="inp" id="f-prod" required>' + prodOpts + '</select>' + (Z.state.pricelist.length ? '' : '<span class="hint">Pricelist masih kosong — tambah produk dulu di menu Pricelist.</span>') + '</div>' +
      '<div class="grid2"><div class="field"><label for="f-date">Tanggal beli</label><input class="inp" id="f-date" type="date" required value="' + esc(j.date) + '"></div>' +
      '<div class="field"><label for="f-exp">Tanggal expired</label><input class="inp" id="f-exp" type="date" value="' + esc(j.expiry) + '"><span class="hint">Otomatis = tanggal beli + durasi produk. Boleh diubah.</span></div></div>' +
      '<div class="field"><label for="f-gar">Garansi (hari)</label><input class="inp" id="f-gar" type="number" inputmode="numeric" min="0" step="1" value="' + esc(j.garansi) + '" placeholder="kosong = sama dengan durasi paket"><span class="hint" id="f-gar-h"></span></div>' +
      '<div class="grid3"><div class="field"><label for="f-modal">Harga modal</label><input class="inp" id="f-modal" type="number" inputmode="numeric" min="0" step="100" value="' + esc(j.modal) + '"></div>' +
      '<div class="field"><label for="f-price">Harga jual</label><input class="inp" id="f-price" type="number" inputmode="numeric" min="0" step="100" value="' + esc(j.price) + '"></div>' +
      '<div class="field"><label for="f-paid">Dibayar</label><input class="inp" id="f-paid" type="number" inputmode="numeric" min="0" step="100" value="' + esc(j.paid) + '"></div></div>' +
      '<div class="grid2"><div class="field"><label for="f-method">Metode pembayaran</label><select class="inp" id="f-method">' + ['', 'Transfer', 'QRIS', 'E-Wallet', 'Tunai', 'Lainnya'].map((m) => '<option' + (j.method === m ? ' selected' : '') + '>' + m + '</option>').join('') + '</select></div>' +
      '<div class="field" id="f-over-w" style="display:none"><label for="f-over">Kelebihan bayar</label><select class="inp" id="f-over"><option value="donasi">Catat sebagai donasi</option><option value="kembali">Dikembalikan ke pembeli</option></select></div></div>' +
      '<label class="row" id="f-vs-w" style="gap:12px;display:none"><span class="switch"><input type="checkbox" id="f-vs"' + (j.viaSaldo ? ' checked' : '') + '><span></span></span><span><b>Bayar via saldo VIP</b><br><small id="f-vs-h"></small></span></label>' +
      '<div class="field"><label for="f-supp">Supplier</label><input class="inp" id="f-supp" list="supp-list" value="' + esc(j.supplier) + '"><datalist id="supp-list">' + supp.map((s) => '<option value="' + esc(s) + '">').join('') + '</datalist></div>' +
      '<div class="field"><label for="f-note">Catatan</label><input class="inp" id="f-note" value="' + esc(j.note) + '" placeholder="opsional"></div>' +
      '<div class="calc-chips" id="calc"></div>' +
      '<div class="s-foot">' + (editing ? '<button type="button" class="btn danger" data-act="j-del" data-id="' + id + '">' + icon('trash') + 'Hapus</button>' : '<button type="button" class="btn" data-act="close-sheet">Batal</button>') + '<button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>';
    Z.openSheet(html, {
      onMount(sh) {
        const $ = (i) => Z.$('#' + i, sh);
        const calc = () => {
          const price = Z.num($('f-price').value), modal = Z.num($('f-modal').value), paid = $('f-paid').value === '' ? 0 : Z.num($('f-paid').value);
          const rowv = Z.jr({ date: $('f-date').value, expiry: $('f-exp').value, garansi: $('f-gar').value, price, modal, paid: $('f-paid').value });
          $('f-gar-h').textContent = $('f-gar').value === '' ? 'Kosong = Full Garansi (sama dengan durasi paket).' : Z.num($('f-gar').value) === 0 ? 'Tanpa garansi.' : 'Tanggung jawabmu sampai ' + Z.dateShort(rowv.garExpiry) + '. Setelah itu kamu lepas tanggung jawab.';
          $('calc').innerHTML = '<div class="cc"><small>Laba</small>' + rp(price - modal) + '</div><div class="cc"><small>Donasi</small>' + rp($('f-paid').value === '' ? 0 : Math.max(0, paid - price)) + '</div><div class="cc"><small>Status</small>' + (rowv.status ? rowv.status + ' · ' + (rowv.sisa < 0 ? 'lewat ' + Math.abs(rowv.sisa) : rowv.sisa) + ' hr' : '–') + '</div>';
          const ph = Z.waNumber($('f-phone').value); $('f-phone-h').textContent = ph ? 'WhatsApp: +' + ph : '';
          const rs = Z.findReseller($('f-name').value), isV = $('f-type').value === 'Reseller VIP' && rs && rs.tier === 'Reseller VIP';
          $('f-vs-w').style.display = isV ? '' : 'none'; if (!isV) $('f-vs').checked = false;
          if (isV) { const own = editing && editing.viaSaldo && editing.resellerId === rs.id ? Z.num(editing.price) : 0; sh._saldo = Z.saldoOf(rs) + own; $('f-vs-h').textContent = 'Saldo ' + rp(sh._saldo) + (sh._saldo < price ? ' — kurang dari harga!' : ''); }
          const vs = $('f-vs').checked; $('f-paid').disabled = vs;
          $('f-over-w').style.display = !vs && $('f-paid').value !== '' && paid > price ? '' : 'none';
          if (!vs && $('f-paid').value !== '' && paid < price) $('calc').innerHTML += '<div class="cc neg"><small>Kurang bayar</small>' + rp(price - paid) + '</div>';
        };
        const auto = (changedProduct) => {
          const prod = Z.productByName($('f-prod').value);
          if (prod) {
            const price = Z.priceFor(prod, $('f-type').value);
            if (!dirty.modal || changedProduct === 'prod') { if (changedProduct === 'prod') { dirty.modal = false; dirty.price = false; dirty.expiry = false; dirty.gar = false; } }
            if (!dirty.modal) $('f-modal').value = prod.modal;
            if (!dirty.price) { const prev = $('f-price').value; $('f-price').value = price; if (!dirty.paid || $('f-paid').value === '' || Z.num($('f-paid').value) === Z.num(prev)) { $('f-paid').value = price; dirty.paid = false; } }
            if (!dirty.expiry && $('f-date').value) $('f-exp').value = Z.addDays($('f-date').value, prod.days);
            if (changedProduct === 'prod' && prod.vendor && $('f-supp')) $('f-supp').value = prod.vendor;
            if (!dirty.gar) $('f-gar').value = Z.garansiDefault(prod.name, prod.days);
            sh._days = prod.days;
          }
          calc();
        };
        $('f-prod').addEventListener('change', () => auto('prod'));
        $('f-type').addEventListener('change', () => { dirty.price = false; auto(); });
        $('f-date').addEventListener('change', () => { if (!dirty.expiry || !$('f-exp').value) dirty.expiry = false; auto(); });
        $('f-modal').addEventListener('input', () => { dirty.modal = true; calc(); });
        $('f-price').addEventListener('input', () => { dirty.price = true; const p = $('f-paid'); if (!dirty.paid) p.value = $('f-price').value; calc(); });
        $('f-paid').addEventListener('input', () => { dirty.paid = true; calc(); });
        $('f-exp').addEventListener('input', () => { dirty.expiry = true; calc(); });
        $('f-gar').addEventListener('input', () => { dirty.gar = true; calc(); });
        $('f-phone').addEventListener('input', calc); $('f-vs').addEventListener('change', calc); $('f-type').addEventListener('change', calc);
        $('f-name').addEventListener('input', calc);
        $('f-name').addEventListener('change', () => { const rs = Z.findReseller($('f-name').value); if (rs && !editing) { if (!$('f-phone').value) $('f-phone').value = rs.phone; $('f-type').value = rs.tier; dirty.price = false; auto(); } });
        calc();
        if (!editing && !preset) setTimeout(() => $('f-name').focus(), 80);
        Z.$('#jf', sh).addEventListener('submit', (e) => {
          e.preventDefault();
          const prod = Z.productByName($('f-prod').value);
          const vs = $('f-vs').checked, rec = { id: editing ? editing.id : Z.uid(), ts: editing ? editing.ts : Date.now(), method: $('f-method').value, viaSaldo: vs, date: $('f-date').value, name: Z.normName($('f-name').value), phone: $('f-phone').value.trim(), type: $('f-type').value, email: $('f-email').value.trim().toLowerCase(), product: $('f-prod').value, supplier: $('f-supp').value.trim(), days: prod ? prod.days : (editing ? editing.days : 0), orderId: j.orderId || '', modal: Z.num($('f-modal').value), price: Z.num($('f-price').value), paid: $('f-paid').value === '' ? 0 : Z.num($('f-paid').value), expiry: $('f-exp').value, garansi: $('f-gar').value === '' ? '' : Math.max(0, Math.round(Z.num($('f-gar').value))), note: $('f-note').value.trim() };
          if (!rec.name || !rec.product || !rec.date) { Z.toast('Nama, produk, dan tanggal wajib diisi', 'warn'); return; }
          if (!rec.expiry && rec.days) rec.expiry = Z.addDays(rec.date, rec.days);
          let rs = Z.findReseller(rec.name);
          if (rec.type !== 'User Biasa') { if (!rs) rs = Z.newReseller(rec.name, rec.type, rec.phone); else if (!rs.phone && rec.phone) rs.phone = rec.phone; rec.resellerId = rs.id; } else rec.resellerId = '';
          if (vs) { if (!rs || rs.tier !== 'Reseller VIP') { Z.toast('Saldo VIP hanya untuk Reseller VIP', 'warn'); return; } if (rec.price > (sh._saldo || 0)) { Z.toast('Saldo VIP kurang (' + rp(sh._saldo || 0) + ') — order ditolak. Top up dulu.', 'warn'); return; } rec.paid = rec.price; }
          else if (rec.paid > rec.price && $('f-over').value === 'kembali') { rec.note = (rec.note ? rec.note + ' · ' : '') + 'Kelebihan ' + rp(rec.paid - rec.price) + ' dikembalikan'; rec.paid = rec.price; }
          Z.snapshotNow();
          if (editing) { rec.remindedAt = editing.remindedAt; if (editing.arsip) { rec.arsip = true; rec.arsipAt = editing.arsipAt; rec.arsipAlasan = editing.arsipAlasan; } Z.state.journal[Z.state.journal.indexOf(editing)] = rec; } else { Z.state.journal.push(rec); const old = j.renewOf && Z.state.journal.find((x) => x.id === j.renewOf); if (old && !old.arsip && Z.jr(old).kurang <= 0) Z.arsipkan(old.id, 'perpanjang'); }
          Z.state.started = true; Z.save(); Z.closeSheet(true); Z.toast(editing ? 'Pembelian diperbarui' : 'Pembelian ditambahkan'); Z.app.render();
        });
      }
    });
  };
  F.renew = function (id) { /* perpanjang */
    const j = Z.state.journal.find((x) => x.id === id); if (!j) return;
    const base = Z.jr(j).expiry && Z.diffDays(Z.jr(j).expiry, Z.todayISO()) > 0 ? Z.jr(j).expiry : Z.todayISO();
    F.journal(null, { name: j.name, phone: j.phone, type: j.type, email: j.email, product: j.product, supplier: j.supplier, date: Z.todayISO(), expiry: '', paid: '', price: '', modal: '', note: 'Perpanjangan', renewOf: id });
  };

  /* ---------- PRICELIST (harga otomatis) ---------- */
  F.product = function (id) {
    const editing = id ? Z.state.pricelist.find((x) => x.id === id) : null;
    const p = Object.assign({ cat: Z.ui.pcat !== 'all' ? Z.ui.pcat : '', name: '', days: 30, modal: '', ovR: null, ovE: null }, editing || {});
    const cats = Z.categoriesOfPricelist();
    const html = Z.sheetHead(editing ? 'Ubah Produk' : 'Tambah Produk') + '<form class="form" id="pf" autocomplete="off">' +
      '<div class="field"><label for="p-cat">Kategori / merek *</label><input class="inp" id="p-cat" list="cat-list" required value="' + esc(p.cat) + '"><datalist id="cat-list">' + cats.map((c) => '<option value="' + esc(c) + '">').join('') + '</datalist></div>' +
      '<div class="field"><label for="p-name">Nama produk & durasi *</label><input class="inp" id="p-name" required value="' + esc(p.name) + '" placeholder="mis. Canva Member Pro (1 Bln)"></div>' +
      '<div class="grid2"><div class="field"><label for="p-days">Durasi (hari) *</label><input class="inp" id="p-days" type="number" inputmode="numeric" min="1" required value="' + esc(p.days) + '"></div>' +
      '<div class="field"><label for="p-modal">Modal vendor *</label><input class="inp" id="p-modal" type="number" inputmode="numeric" min="0" step="100" required value="' + esc(p.modal) + '"></div></div>' +
      '<div class="field"><label for="p-vendor">Vendor (beli di mana)</label><input class="inp" id="p-vendor" list="vend-list" value="' + esc(p.vendor || '') + '" placeholder="mis. Reborn Store"><datalist id="vend-list">' + Z.vendorsOf().map((v) => '<option value="' + esc(v) + '">').join('') + '</datalist></div>' +
      '<div class="chips">' + [[7, '1 Mgg'], [14, '2 Mgg'], [30, '1 Bln'], [60, '2 Bln'], [90, '3 Bln'], [180, '6 Bln'], [365, '1 Thn']].map(([d, l]) => '<button type="button" class="chip" data-act="p-days" data-d="' + d + '">' + l + '</button>').join('') + '</div>' +
      '<div class="grid2"><div class="field"><label for="p-ovr">Reseller Biasa <span class="hint" id="p-rr"></span></label><input class="inp" id="p-ovr" type="number" inputmode="numeric" min="0" step="100" value="' + (p.ovR != null ? p.ovR : '') + '" placeholder="otomatis"></div>' +
      '<div class="field"><label for="p-ove">End User <span class="hint" id="p-re"></span></label><input class="inp" id="p-ove" type="number" inputmode="numeric" min="0" step="100" value="' + (p.ovE != null ? p.ovE : '') + '" placeholder="otomatis"></div></div>' +
      '<div class="calc-chips" id="pcalc"></div><div id="p-issues"></div><div class="callout">' + icon('info') + '<div>Kosongkan kolom harga = pakai rumus SOP. Isi = harga manual (tanda <b>M</b>). Perubahan hanya berlaku untuk transaksi <b>baru</b>.</div></div>' +
      '<div class="s-foot"><button type="button" class="btn" data-act="close-sheet">Batal</button><button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>';
    Z.openSheet(html, {
      onMount(sh) {
        const $ = (i) => Z.$('#' + i, sh), ov = (i) => ($(i).value === '' ? null : Z.num($(i).value));
        const calc = () => { const c = Z.pricing.calc(Z.num($('p-modal').value), ov('p-ovr'), ov('p-ove'));
          $('p-rr').textContent = '(rumus ' + rp(c.recR) + ')'; $('p-re').textContent = '(rumus ' + rp(Z.pricing.calc(Z.num($('p-modal').value), ov('p-ovr'), null).recE) + ')';
          $('pcalc').innerHTML = [['Reseller', c.reseller], ['VIP', c.vip], ['End User', c.enduser], ['Profit VIP', c.pAbangVip], ['Profit reseller VIP', c.pResVip]].map(([l, v]) => '<div class="cc"><small>' + l + '</small>' + rp(v) + '</div>').join('');
          $('p-issues').innerHTML = c.issues.length ? '<div class="callout warn">' + icon('info') + '<div><b>Harga tidak valid:</b><br>' + c.issues.map(esc).join('<br>') + '</div></div>' : ''; return c; };
        ['p-modal', 'p-ovr', 'p-ove'].forEach((i) => $(i).addEventListener('input', calc)); calc();
        sh.addEventListener('click', (e) => { const b = e.target.closest('[data-act="p-days"]'); if (b) $('p-days').value = b.dataset.d; });
        Z.$('#pf', sh).addEventListener('submit', (e) => {
          e.preventDefault(); const c = calc();
          const rec = Object.assign({}, editing || {}, { id: editing ? editing.id : Z.uid(), cat: $('p-cat').value.trim(), name: $('p-name').value.trim(), days: Math.max(1, Math.round(Z.num($('p-days').value))), modal: Z.num($('p-modal').value), vendor: $('p-vendor').value.trim(), ovR: ov('p-ovr'), ovE: ov('p-ove') });
          if (!rec.cat || !rec.name) { Z.toast('Kategori dan nama produk wajib diisi', 'warn'); return; }
          if (!c.valid) { Z.toast('Harga tidak valid: ' + c.issues[0], 'warn'); return; }
          if (Z.state.pricelist.some((x) => x.name === rec.name && x.id !== rec.id)) { Z.toast('Nama produk sudah ada di pricelist', 'warn'); return; }
          Z.pricing.apply(rec);
          if (editing) { const old = editing.name; Z.state.pricelist[Z.state.pricelist.indexOf(editing)] = rec; if (old !== rec.name) Z.state.journal.forEach((jj) => { if (jj.product === old) jj.product = rec.name; }); } else Z.state.pricelist.push(rec);
          Z.save(); Z.closeSheet(true); Z.toast(editing ? 'Produk diperbarui' : 'Produk ditambahkan'); Z.app.render();
        });
      }
    });
  };

  /* ---------- PENGELUARAN ---------- */
  F.expense = function (id) {
    const editing = id ? Z.state.expenses.find((x) => x.id === id) : null;
    const e = Object.assign({ date: Z.todayISO(), item: '', cat: '', purpose: '', amount: '' }, editing || {});
    const html = Z.sheetHead(editing ? 'Ubah Pengeluaran' : 'Catat Pengeluaran') + '<form class="form" id="ef" autocomplete="off">' +
      '<div class="grid2"><div class="field"><label for="e-date">Tanggal</label><input class="inp" id="e-date" type="date" required value="' + esc(e.date) + '"></div><div class="field"><label for="e-amt">Jumlah (Rp)</label><input class="inp" id="e-amt" type="number" inputmode="numeric" min="0" step="100" required value="' + esc(e.amount) + '"></div></div>' +
      '<div class="field"><label for="e-item">Item / keterangan *</label><input class="inp" id="e-item" required value="' + esc(e.item) + '" placeholder="mis. Beli stok Canva"></div>' +
      '<div class="field"><label for="e-cat">Kategori</label><select class="inp" id="e-cat">' + Z.state.categories.map((c) => '<option value="' + esc(c.name) + '"' + (c.name === e.cat ? ' selected' : '') + '>' + esc(c.name) + ' · ' + c.type + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="e-pur">Peruntukan (untuk apa)</label><input class="inp" id="e-pur" value="' + esc(e.purpose) + '" placeholder="opsional"></div>' +
      '<div class="s-foot">' + (editing ? '<button type="button" class="btn danger" data-act="e-del" data-id="' + id + '">' + icon('trash') + 'Hapus</button>' : '<button type="button" class="btn" data-act="close-sheet">Batal</button>') + '<button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>';
    Z.openSheet(html, {
      onMount(sh) {
        Z.$('#ef', sh).addEventListener('submit', (ev) => {
          ev.preventDefault();
          const cat = Z.$('#e-cat', sh).value;
          const rec = { id: editing ? editing.id : Z.uid(), date: Z.$('#e-date', sh).value, item: Z.$('#e-item', sh).value.trim(), cat, type: Z.catType(cat), purpose: Z.$('#e-pur', sh).value.trim(), amount: Z.num(Z.$('#e-amt', sh).value) };
          if (!rec.item) return;
          if (editing) Z.state.expenses[Z.state.expenses.indexOf(editing)] = rec; else Z.state.expenses.push(rec);
          Z.state.started = true; Z.save(); Z.closeSheet(true); Z.toast('Pengeluaran disimpan'); Z.app.render();
        });
      }
    });
  };

  F.reminder = (id) => F.send({ tplId: Z.reminderTplId((Z.state.journal.find((x) => x.id === id) || {}).type), journalId: id });

  /* ---------- EXPORT ---------- */
  F.exportDialog = function () {
    const key = Z.ui.month;
    const html = Z.sheetHead('Export Laporan', 'Pilih format dan isi laporan') +
      '<div class="form"><div class="field"><label>Format</label><div class="seg" id="x-fmt"><button type="button" data-v="xlsx" class="on">' + icon('sheet') + ' Excel (.xlsx)</button><button type="button" data-v="pdf">' + icon('pdf') + ' PDF</button></div></div>' +
      '<div class="field"><label>Periode</label><div class="seg" id="x-per"><button type="button" data-v="all" class="on">Semua data</button><button type="button" data-v="month">' + Z.monthLabel(key) + '</button></div></div>' +
      '<div class="field"><label>Isi laporan</label><div class="chips" style="flex-wrap:wrap;overflow:visible" id="x-sec">' + [['ringkasan', 'Ringkasan & grafik', 1], ['keuangan', 'Keuangan', 1], ['jurnal', 'Jurnal', 1], ['garansi', 'Garansi', 1], ['pricelist', 'Pricelist', 1], ['pengeluaran', 'Pengeluaran', 1]].map(([v, l, on]) => '<button type="button" class="chip ' + (on ? 'on' : '') + '" data-v="' + v + '">' + l + '</button>').join('') + '</div></div>' +
      '<label class="row" style="gap:12px"><span class="switch"><input type="checkbox" id="x-hide"><span></span></span><span><b>Sembunyikan modal & margin</b><br><small>Gunakan jika pricelist akan dibagikan ke pembeli/reseller.</small></span></label>' +
      '<div class="s-foot"><button class="btn" data-act="close-sheet">Batal</button><button class="btn pri" id="x-go">' + icon('download') + 'Unduh</button></div></div>';
    Z.openSheet(html, {
      onMount(sh) {
        const seg = (id) => Z.$('#' + id, sh).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; Z.$$('button', Z.$('#' + id, sh)).forEach((x) => x.classList.toggle('on', x === b)); });
        seg('x-fmt'); seg('x-per');
        Z.$('#x-sec', sh).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) b.classList.toggle('on'); });
        Z.$('#x-go', sh).onclick = async () => {
          const fmt = Z.$('#x-fmt .on', sh).dataset.v, per = Z.$('#x-per .on', sh).dataset.v, sections = Z.$$('#x-sec .on', sh).map((b) => b.dataset.v), hide = Z.$('#x-hide', sh).checked;
          if (!sections.length) { Z.toast('Pilih minimal satu bagian laporan', 'warn'); return; }
          const btn = Z.$('#x-go', sh); btn.disabled = true; btn.textContent = 'Menyiapkan…';
          try { await Z.exporter.run(fmt, { period: per === 'month' ? key : 'all', sections, hideCost: hide }); Z.closeSheet(true); Z.toast(fmt === 'pdf' ? 'PDF berhasil dibuat' : 'Excel berhasil dibuat'); }
          catch (err) { console.error(err); btn.disabled = false; btn.innerHTML = icon('download') + 'Unduh'; Z.toast('Gagal export: ' + err.message, 'warn'); }
        };
      }
    });
  };
})();
