/* Zero To One — pesan SOP, reseller, klaim, tutup buku, salinan, parameter harga, panduan */
(function () {
  'use strict';
  const Z = window.Z, { esc, icon, rp } = Z, F = Z.forms, $q = (sh, i) => Z.$('#' + i, sh);
  const th = (n) => Z.thousands(n);

  /* ---------- kirim pesan (mesin template) ---------- */
  F.send = function (c) {
    const ctx = { extra: Object.assign({}, c.extra) };
    if (c.journalId) ctx.journal = Z.state.journal.find((x) => x.id === c.journalId);
    ctx.reseller = (c.resellerId && Z.resellerById(c.resellerId)) || (ctx.journal && ctx.journal.resellerId && Z.resellerById(ctx.journal.resellerId)) || null;
    if (c.claimId) ctx.claim = Z.state.claims.find((x) => x.id === c.claimId);
    let tplId = c.tplId, edit = false, sig = '';
    const all = Z.tplList(), who = (ctx.journal && ctx.journal.name) || (ctx.reseller && ctx.reseller.name) || (ctx.claim && ctx.claim.name) || '';
    const phone0 = (ctx.journal && ctx.journal.phone) || (ctx.reseller && ctx.reseller.phone) || (ctx.claim && ctx.claim.phone) || '';
    const html = Z.sheetHead('Kirim Pesan', who ? 'Ke ' + esc(who) : 'Isi data, lalu kirim') +
      '<div class="form"><div class="field"><label>Template</label><select class="inp" id="sd-tpl">' + Z.SOP_GROUPS.concat([]).map(([g, l]) => '<optgroup label="' + l + '">' + all.filter((t) => t.grp === g).map((t) => '<option value="' + t.id + '">' + esc(t.title) + ' · ' + esc(t.dir) + '</option>').join('') + '</optgroup>').join('') + '</select></div>' +
      '<div id="sd-fields" class="grid2"></div><div class="field"><label>Pesan <span class="hint">(boleh diedit sebelum dikirim)</span></label><textarea class="inp" id="sd-msg" rows="10"></textarea></div>' +
      '<div class="field" id="sd-ph-w"><label>No. WhatsApp tujuan</label><input class="inp" id="sd-ph" type="tel" inputmode="tel" value="' + esc(phone0) + '" placeholder="08123456789"></div>' +
      '<div class="field" id="sd-raw-w" style="display:none"><label>Isi template (variabel pakai {…})</label><textarea class="inp" id="sd-raw" rows="9"></textarea><div class="row"><button type="button" class="btn sm pri" id="sd-save">Simpan template</button><button type="button" class="btn sm" id="sd-reset">Kembalikan bawaan</button></div></div>' +
      '<div class="s-foot" style="flex-wrap:wrap"><button type="button" class="btn sm" id="sd-edit">' + icon('edit') + 'Ubah template</button><button type="button" class="btn dark" id="sd-copy">' + icon('copy') + 'Salin</button><button type="button" class="btn pri" id="sd-wa">' + icon('chat') + 'Buka <span id="sd-wl"></span></button></div></div>';
    Z.openSheet(html, { onMount(sh) {
      const sel = $q(sh, 'sd-tpl'), msg = $q(sh, 'sd-msg'), fields = $q(sh, 'sd-fields'); sel.value = tplId;
      const tpl = () => Z.tplById(tplId);
      const vars = () => Z.tplVars(ctx);
      const render = () => { const t = tpl(), v = vars(), inbound = /→ Admin/.test(t.dir); msg.value = String(t.body).replace(/\{([^{}\n]+)\}/g, (m, k) => { const x = v[k.trim().toLowerCase()]; return x != null && x !== '' ? x : inbound ? '[' + k.trim() + ']' : m.replace(/^\{|\}$/g, '…'); }); };
      const drawFields = () => { const t = tpl(), v = vars(); if (/→ Admin/.test(t.dir)) { fields.innerHTML = ''; render(); return; } const miss = Z.tplTokens(t.body).filter((x) => !(x.key in v)); const s2 = miss.map((x) => x.key).join('|');
        if (s2 !== sig) { sig = s2; fields.innerHTML = miss.map((x, i) => '<div class="field"><label>' + esc(x.label.slice(0, 40)) + '</label><input class="inp" data-k="' + esc(x.key) + '" value="' + esc(ctx.extra[x.key] || '') + '" placeholder="isi"></div>').join(''); } render(); };
      fields.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { ctx.extra[k] = e.target.value; render(); } });
      sel.addEventListener('change', () => { tplId = sel.value; sig = null; drawFields(); $q(sh, 'sd-raw').value = tpl().body; });
      const waLabel = () => { $q(sh, 'sd-wl').textContent = Z.WA_LABEL[Z.state.settings.waApp || 'business'].replace('WhatsApp ', 'WA '); }; waLabel();
      $q(sh, 'sd-edit').onclick = () => { edit = !edit; $q(sh, 'sd-raw-w').style.display = edit ? '' : 'none'; $q(sh, 'sd-raw').value = tpl().body; };
      $q(sh, 'sd-save').onclick = () => { Z.tplSet(tplId, $q(sh, 'sd-raw').value); sig = null; drawFields(); Z.toast('Template disimpan'); };
      $q(sh, 'sd-reset').onclick = () => { Z.tplReset(tplId); $q(sh, 'sd-raw').value = tpl().body; sig = null; drawFields(); Z.toast('Template dikembalikan'); };
      $q(sh, 'sd-copy').onclick = async () => { Z.toast((await Z.copy(msg.value)) ? 'Pesan disalin' : 'Gagal menyalin', 'ok'); };
      $q(sh, 'sd-wa').onclick = () => { const ph = $q(sh, 'sd-ph').value; if (!Z.waNumber(ph)) { Z.toast('Isi nomor WhatsApp tujuan', 'warn'); return; } const isRem = tplId === 'remind-user' || tplId === 'rb8';
        if (Z.waOpen(ph, msg.value, { journalId: isRem ? c.journalId : null })) { if (ctx.reseller && !ctx.reseller.phone) { ctx.reseller.phone = ph; Z.save(); } if (isRem) Z.app.render(); } };
      drawFields();
    } });
  };
  /* pustaka template */
  F.library = function (o) {
    o = o || {}; const all = Z.tplList().filter((t) => (!o.grp || t.grp === o.grp) && (!o.filter || o.filter.test(t.title)));
    const html = Z.sheetHead('Template Pesan SOP', 'Ketuk untuk mengisi & mengirim') + '<div class="chips" id="lib-g">' + Z.SOP_GROUPS.map(([g, l]) => '<button class="chip ' + (o.grp === g ? 'on' : '') + '" data-g="' + g + '">' + l + '</button>').join('') + '</div><div class="list" id="lib-l"></div>';
    Z.openSheet(html, { wide: true, onMount(sh) {
      const draw = () => { $q(sh, 'lib-l').innerHTML = Z.tplList().filter((t) => (!o.grp || t.grp === o.grp) && (!o.filter || o.filter.test(t.title))).map((t) => '<button class="attn-row" data-id="' + t.id + '"><span class="t"><b>' + esc(t.title) + '</b><small class="hint" style="display:block">' + esc(t.dir) + (t.edited ? ' · diubah' : '') + '</small></span>' + icon('chevR') + '</button>').join(''); };
      draw();
      $q(sh, 'lib-g').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (b) { o.grp = b.dataset.g; o.filter = null; Z.$$('.chip', $q(sh, 'lib-g')).forEach((x) => x.classList.toggle('on', x === b)); draw(); } });
      $q(sh, 'lib-l').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) F.send(Object.assign({ tplId: b.dataset.id }, o.ctx || {})); });
    } });
  };

  /* ---------- reseller ---------- */
  F.reseller = function (id) {
    const ed = id ? Z.resellerById(id) : null, r = Object.assign({ name: '', phone: '', tier: 'Reseller Biasa', note: '', saldoBase: 0 }, ed || {});
    Z.openSheet(Z.sheetHead(ed ? 'Ubah Reseller' : 'Tambah Reseller') + '<form class="form" id="rf" autocomplete="off"><div class="field"><label>Nama *</label><input class="inp" id="r-n" required value="' + esc(r.name) + '"></div><div class="field"><label>No. WhatsApp</label><input class="inp" id="r-p" type="tel" value="' + esc(r.phone) + '"></div>' +
      (ed ? '' : '<div class="field"><label>Tipe</label><select class="inp" id="r-t"><option>Reseller Biasa</option><option>Reseller VIP</option></select></div><div class="field"><label>Saldo VIP awal (jika sudah ada)</label><input class="inp" id="r-s" type="number" inputmode="numeric" min="0" value="0"></div>') +
      '<div class="field"><label>Catatan</label><input class="inp" id="r-c" value="' + esc(r.note) + '"></div><div class="s-foot">' + (ed ? '<button type="button" class="btn danger" data-act="r-del" data-id="' + id + '">' + icon('trash') + 'Hapus</button>' : '<button type="button" class="btn" data-act="close-sheet">Batal</button>') + '<button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>', { onMount(sh) {
      Z.$('#rf', sh).addEventListener('submit', (e) => { e.preventDefault(); const name = Z.normName($q(sh, 'r-n').value), dup = Z.findReseller(name);
        if (!name) return; if (dup && (!ed || dup.id !== ed.id)) { Z.toast('Nama reseller sudah ada', 'warn'); return; }
        if (ed) { ed.name = name; ed.phone = $q(sh, 'r-p').value.trim(); ed.note = $q(sh, 'r-c').value.trim(); }
        else { const n = Z.newReseller(name, $q(sh, 'r-t').value, $q(sh, 'r-p').value.trim()); n.note = $q(sh, 'r-c').value.trim(); n.saldoBase = Z.num($q(sh, 'r-s').value); }
        Z.snapshotNow(); Z.save(); Z.closeSheet(true); Z.toast('Reseller disimpan'); Z.app.render(); }); } });
  };
  F.ledger = function (id, type) {
    const rs = Z.resellerById(id); if (!rs) return; const T = { topup: 'Top up saldo', tarik: 'Tarik saldo', akses: 'Biaya akses sistem' }[type], saldo = Z.saldoOf(rs);
    Z.openSheet(Z.sheetHead(T + ' · ' + rs.name, 'Saldo sekarang ' + rp(saldo)) + '<form class="form" id="lf"><div class="grid2"><div class="field"><label>Jumlah (Rp)</label><input class="inp" id="l-a" type="number" inputmode="numeric" min="1" required' + (type === 'akses' ? ' value="99000"' : '') + '></div><div class="field"><label>Tanggal</label><input class="inp" id="l-d" type="date" value="' + Z.todayISO() + '"></div></div>' +
      '<div class="grid2"><div class="field"><label>Metode</label><select class="inp" id="l-m">' + ['Transfer', 'QRIS', 'E-Wallet', 'Tunai'].map((m) => '<option>' + m + '</option>').join('') + '</select></div><div class="field"><label>Catatan</label><input class="inp" id="l-n"></div></div>' +
      (type === 'akses' ? '<div class="hint">Biaya akses = pemasukan & laba (bukan saldo VIP).</div>' : '') + '<div class="s-foot"><button type="button" class="btn" data-act="close-sheet">Batal</button><button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>', { onMount(sh) {
      Z.$('#lf', sh).addEventListener('submit', (e) => { e.preventDefault(); const a = Z.num($q(sh, 'l-a').value); if (a <= 0) return;
        if (type === 'tarik' && a > saldo) { Z.toast('Penarikan melebihi saldo (' + rp(saldo) + ')', 'warn'); return; }
        Z.addLedger(rs, type, a, { date: $q(sh, 'l-d').value, method: $q(sh, 'l-m').value, note: $q(sh, 'l-n').value.trim() }); Z.closeSheet(true); Z.toast(T + ' dicatat'); Z.app.render();
        if (type === 'topup') Z.confirmBox('Kirim konfirmasi top up?', 'Buka pesan SOP konfirmasi ke ' + esc(rs.name) + '.', 'Kirim', () => F.send({ tplId: 'v3', resellerId: rs.id, extra: { nominal: th(a), 'saldo baru': th(Z.saldoOf(rs)), 'saldo lama': th(saldo), 'jumlah saldo': th(a) } })); }); } });
  };
  F.history = function (id) {
    const rs = Z.resellerById(id); if (!rs) return; const h = Z.saldoHistory(rs), sgn = { topup: '+', tarik: '−', potong: '−', akses: '' };
    Z.openSheet(Z.sheetHead('Riwayat Saldo · ' + rs.name, 'Saldo sekarang ' + rp(Z.saldoOf(rs))) + '<div class="list">' + (h.base ? '<div class="li-row"><div class="rank">' + icon('save') + '</div><div class="t">Saldo awal / hasil tutup buku</div><div class="r">' + rp(h.base) + '</div></div>' : '') +
      (h.items.length ? h.items.slice().reverse().map((it) => '<div class="li-row"><div class="rank">' + icon(it.kind === 'topup' ? 'plus' : 'down') + '</div><div class="t">' + esc(it.label) + '<small>' + Z.dateMed(it.date) + (it.note ? ' · ' + esc(it.note) : '') + (it.kind !== 'akses' ? ' · saldo ' + rp(it.after) : '') + '</small></div><div class="r">' + sgn[it.kind] + rp(it.amount) + (it.kind !== 'potong' ? '<br><button class="btn sm ghost" data-act="led-del" data-id="' + it.id + '" data-r="' + rs.id + '">hapus</button>' : '') + '</div></div>').join('') : '<div class="empty">Belum ada mutasi</div>') + '</div>', { wide: true });
  };
  F.claim = function (journalId, claimId) {
    const ed = claimId ? Z.state.claims.find((x) => x.id === claimId) : null, j = journalId ? Z.state.journal.find((x) => x.id === journalId) : null, c = Object.assign({ issue: '', status: 'Diterima', replacement: '', note: '', date: Z.todayISO() }, ed || {});
    Z.openSheet(Z.sheetHead(ed ? 'Ubah Klaim ' + ed.no : 'Klaim Garansi Baru', ed ? esc(ed.name) + ' · ' + esc(ed.product) : j ? esc(j.name) + ' · ' + esc(j.product) : '') + '<form class="form" id="cf"><div class="field"><label>Kendala</label><input class="inp" id="c-i" required value="' + esc(c.issue) + '" placeholder="mis. Incorrect password / limit login"></div>' +
      '<div class="grid2"><div class="field"><label>Status</label><select class="inp" id="c-s">' + Z.CLAIM_STATUS.map((s) => '<option' + (c.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div><div class="field"><label>Tanggal klaim</label><input class="inp" id="c-d" type="date" value="' + c.date + '"></div></div>' +
      '<div class="field"><label>Akun pengganti</label><input class="inp" id="c-r" value="' + esc(c.replacement) + '" placeholder="opsional"></div><div class="field"><label>Catatan</label><input class="inp" id="c-n" value="' + esc(c.note) + '"></div><div class="s-foot"><button type="button" class="btn" data-act="close-sheet">Batal</button><button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>', { onMount(sh) {
      Z.$('#cf', sh).addEventListener('submit', (e) => { e.preventDefault(); const f = { issue: $q(sh, 'c-i').value.trim(), status: $q(sh, 'c-s').value, date: $q(sh, 'c-d').value, replacement: $q(sh, 'c-r').value.trim(), note: $q(sh, 'c-n').value.trim() };
        if (ed) { Object.assign(ed, f); if (f.status === 'Selesai' || f.status === 'Ditolak') ed.doneAt = ed.doneAt || Z.todayISO(); }
        else { const jr = Z.jr(j); Z.state.claims.push(Object.assign({ id: Z.uid(), no: Z.nextClaimNo(), journalId: j.id, name: j.name, phone: j.phone, email: j.email, product: j.product, type: j.type, dateBuy: j.date, expiry: jr.expiry }, f)); }
        Z.save(); Z.closeSheet(true); Z.ui.jtab = 'klaim'; Z.toast('Klaim disimpan'); Z.app.render(); }); } });
  };
  F.claimMsg = function (id) {
    const c = Z.state.claims.find((x) => x.id === id); if (!c) return;
    F.library({ grp: c.type === 'Reseller VIP' ? 'vip' : c.type === 'Reseller Biasa' ? 'biasa' : 'enduser', filter: /klaim/i, ctx: { claimId: id } });
  };

  /* ---------- tutup buku ---------- */
  F.closeBooks = function () {
    const cur = Z.monthKey(Z.todayISO()), last = Z.addMonths(cur, -1);
    Z.openSheet(Z.sheetHead('Tutup Buku Bulanan', 'Pindahkan akun yang sudah habis ke Arsip') + '<div class="form"><div class="field"><label>Tutup sampai bulan</label><select class="inp" id="cb-m">' + [0, 1, 2, 3].map((i) => Z.addMonths(last, -i)).map((k) => '<option value="' + k + '">' + Z.monthLabel(k) + '</option>').join('') + '</select></div><div id="cb-plan"></div>' +
      '<div class="callout">' + icon('info') + '<div>Langkah: (1) unduh arsip Excel + cadangan .json, (2) akun yang paket dan garansinya sudah lewat dipindahkan ke <b>Arsip</b>. <b>Tidak ada yang dihapus</b>: uang, laba, pengeluaran, dan saldo tetap sama persis (dicek otomatis; kalau beda, dibatalkan). Akun aktif dan yang masih kurang bayar tetap di daftar. Modal awal bulan baru terisi otomatis dari saldo akhir bulan lalu.</div></div><div class="s-foot"><button class="btn" data-act="close-sheet">Batal</button><button class="btn pri" id="cb-go">' + icon('download') + 'Unduh arsip & Tutup Buku</button></div></div>', { onMount(sh) {
      const sel = $q(sh, 'cb-m'), draw = () => { const p = Z.closeBooksPlan(sel.value); $q(sh, 'cb-plan').innerHTML = '<div class="kv"><div class="r"><span>Akun dipindahkan ke Arsip</span><b>' + p.rmJ.length + '</b></div><div class="r"><span>Tetap di daftar aktif</span><b>' + p.keepActive + '</b></div><div class="r"><span>Saldo kas (tidak berubah)</span><b>' + rp(p.saldo) + '</b></div><div class="r"><span>Laba bersih keseluruhan (tidak berubah)</span><b>' + rp(p.laba) + '</b></div></div>'; };
      sel.onchange = draw; draw();
      $q(sh, 'cb-go').onclick = async () => { const b = $q(sh, 'cb-go'); b.disabled = true; b.textContent = 'Menyiapkan arsip…';
        try { await Z.exporter.run('xlsx', { period: 'all', sections: ['ringkasan', 'keuangan', 'jurnal', 'pengeluaran'], hideCost: false }); Z.exportBackup(); }
        catch (e) { b.disabled = false; b.textContent = 'Coba lagi'; Z.toast('Arsip gagal dibuat — data TIDAK dihapus: ' + e.message, 'warn'); return; }
        try { const p = Z.closeBooks(sel.value); Z.closeSheet(true); Z.toast('Tutup buku selesai: ' + p.rmJ.length + ' akun masuk Arsip. Laba dan saldo tetap.'); Z.app.render(); } catch (e) { Z.closeSheet(true); Z.toast(e.message, 'warn'); Z.app.render(); } }; } });
  };
  F.habis = function () {
    const rows = Z.habisRows();
    if (!rows.length) { Z.closeSheet(true); Z.toast('Tidak ada akun yang menunggu keputusan', 'ok'); return; }
    Z.openSheet(Z.sheetHead('Akun sudah habis', 'Perpanjang atau berhenti langganan?') +
      '<div class="callout">' + icon('info') + '<div><b>Berhenti langganan</b> memindahkan akun ke <b>Arsip</b>: uang, laba, dan saldo tetap tercatat, hanya hilang dari daftar aktif. <b>Perpanjang</b> membuka pembelian baru, dan akun lama otomatis diarsipkan setelah disimpan.</div></div>' +
      '<div class="list">' + rows.map((r) => '<div class="li-row"><div class="t"><b>' + esc(r.name) + '</b> · ' + esc(r.product) + '<small>Habis ' + Z.dateShort(r.expiry) + (r.sisa < 0 ? ' (' + Math.abs(r.sisa) + ' hari lalu)' : ' (hari ini)') + (r.kurang > 0 ? ' · <b>kurang bayar ' + rp(r.kurang) + '</b>' : '') + '</small></div><div class="r" style="gap:6px"><button class="btn sm pri" data-act="habis-renew" data-id="' + r.id + '">Perpanjang</button><button class="btn sm" data-act="habis-stop" data-id="' + r.id + '"' + (r.kurang > 0 ? ' disabled' : '') + '>Berhenti</button></div></div>').join('') + '</div>' +
      '<div class="s-foot"><button class="btn" data-act="close-sheet">Nanti</button><button class="btn dark" data-act="arsip-all">Berhenti semua yang lunas</button></div>', { wide: true });
  };
  F.snaps = function () {
    const l = Z.listSnapshots();
    Z.openSheet(Z.sheetHead('Salinan Otomatis', 'Dibuat otomatis tiap hari & sebelum tindakan besar') + (l.length ? '<div class="list">' + l.map((s) => '<div class="li-row"><div class="rank">' + icon('clock') + '</div><div class="t">' + esc(s.label) + '<small>' + s.n + ' pembelian · ' + s.p + ' produk · ' + s.e + ' pengeluaran</small></div><div class="r"><button class="btn sm" data-act="snap-restore" data-k="' + esc(s.key) + '">Pulihkan</button></div></div>').join('') + '</div>' : '<div class="empty"><b>Belum ada salinan</b>Muncul setelah ada data.</div>'), { wide: true });
  };

  /* ---------- parameter harga & cek rumus ---------- */
  F.params = function () {
    const P = Z.state.settings.pricing, n = (id, v, st) => '<input class="inp" id="' + id + '" type="number" inputmode="numeric" min="0" step="' + (st || 100) + '" value="' + v + '">';
    Z.openSheet(Z.sheetHead('Parameter Harga', 'Rumus SOP — ubah hanya jika kebijakan berubah') + '<form class="form" id="pm"><div class="scroll-x"><table class="fin-table"><thead><tr><th>Modal ≥</th><th>Markup</th><th>Diskon VIP maks</th><th>Selisih End User</th></tr></thead><tbody>' + P.tiers.map((t, i) => '<tr><td>' + (i ? n('t' + i + 'f', t.from, 1000) : '0') + '</td><td>' + n('t' + i + 'm', t.markup) + '</td><td>' + n('t' + i + 'd', t.discMax) + '</td><td>' + n('t' + i + 's', t.spread) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<div class="grid2"><div class="field"><label>Profit minimal VIP (Abang)</label>' + n('pm-v', P.minVip) + '</div><div class="field"><label>Profit minimal reseller</label>' + n('pm-r', P.minReseller) + '</div><div class="field"><label>Pembulatan ...000 mulai dari</label>' + n('pm-b', P.roundFrom, 1000) + '</div><div class="field"><label>End User minimal (x modal)</label><input class="inp" id="pm-x" type="number" inputmode="decimal" min="1" step="0.1" value="' + (P.minRatio == null ? 1.5 : P.minRatio) + '"></div><div class="field"><label>End User maksimal (x modal)</label><input class="inp" id="pm-y" type="number" inputmode="decimal" min="1" step="0.1" value="' + (P.maxRatio == null ? 2 : P.maxRatio) + '"></div><div class="field"><label>Laba minimal End User</label>' + n('pm-m', P.minLaba == null ? 5000 : P.minLaba, 500) + '</div><div class="field"><label>Target transaksi VIP / bulan</label>' + n('pm-t', P.vipTarget, 1) + '</div><div class="field"><label>Batas saldo VIP rendah</label>' + n('pm-l', P.lowSaldo, 1000) + '</div></div>' +
      '<div class="callout">' + icon('info') + '<div>Menyimpan akan menghitung ulang harga semua produk (harga manual <b>M</b> tetap).</div></div><div class="s-foot"><button type="button" class="btn" id="pm-def">Kembalikan bawaan</button><button class="btn pri" type="submit">' + icon('check') + 'Simpan</button></div></form>', { wide: true, onMount(sh) {
      Z.$('#pm', sh).addEventListener('submit', (e) => { e.preventDefault(); const v = (i) => Z.num($q(sh, i).value); Z.snapshotNow();
        P.tiers.forEach((t, i) => { if (i) t.from = v('t' + i + 'f'); t.markup = v('t' + i + 'm'); t.discMax = v('t' + i + 'd'); t.spread = v('t' + i + 's'); });
        for (let i = 1; i < P.tiers.length; i++) if (P.tiers[i].from <= P.tiers[i - 1].from) { Z.toast('Batas modal harus naik berurutan', 'warn'); return; }
        P.minVip = v('pm-v'); P.minReseller = v('pm-r'); P.roundFrom = v('pm-b'); P.minRatio = Math.max(1, parseFloat($q(sh, 'pm-x').value) || 1.5); P.maxRatio = Math.max(P.minRatio, parseFloat($q(sh, 'pm-y').value) || 2); P.minLaba = v('pm-m'); P.vipTarget = Math.max(1, v('pm-t')); P.lowSaldo = v('pm-l'); Z.recalcPrices(); Z.save(); Z.closeSheet(true); Z.toast('Parameter disimpan, harga dihitung ulang'); Z.app.render(); });
      $q(sh, 'pm-def').onclick = () => { Z.state.settings.pricing = Z.DEFAULT_PRICING(); Z.recalcPrices(); Z.save(); Z.closeSheet(true); Z.toast('Parameter dikembalikan'); Z.app.render(); }; } });
  };
  F.diff = function () {
    const rows = Z.state.pricelist.filter((p) => p.ovR != null || p.ovE != null).map((p) => { const f = Z.pricing.calc(Z.num(p.modal), null, null); return { p, f }; });
    Z.openSheet(Z.sheetHead('Cek Rumus vs Harga Manual', rows.length + ' produk memakai harga manual (M)') + (rows.length ? '<div class="row" style="margin-bottom:8px"><button class="btn sm pri" data-act="diff-all">Pakai rumus untuk semua</button></div><div class="list">' + rows.map(({ p, f }) => '<div class="li-row"><div class="rank">M</div><div class="t">' + esc(p.name) + '<small>Reseller ' + rp(p.reseller) + ' → rumus ' + rp(f.reseller) + ' · End User ' + rp(p.enduser) + ' → rumus ' + rp(f.enduser) + '</small></div><div class="r"><button class="btn sm" data-act="diff-one" data-id="' + p.id + '">Pakai rumus</button></div></div>').join('') + '</div>' : '<div class="empty">' + icon('check') + '<b>Semua harga mengikuti rumus</b></div>'), { wide: true });
  };

  /* ---------- panduan SOP ---------- */
  F.guide = function (g) {
    const G = Z.SOP_GUIDE[g]; if (!G) return;
    Z.openSheet(Z.sheetHead(G.title, esc(G.sub || '')) + G.sections.map((s) => '<section class="guide-s"><h4>' + esc(s.h) + '</h4>' + (s.ul ? '<ul>' + s.ul.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : s.ol ? '<ol>' + s.ol.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol>' : '<div class="kv">' + s.rows.map((r) => '<div class="r"><span>' + esc(r[0]) + '</span><b style="font-weight:600;text-align:left;max-width:68%">' + esc(r[1]) + '</b></div>').join('') + '</div>') + '</section>').join(''), { wide: true });
  };
})();
