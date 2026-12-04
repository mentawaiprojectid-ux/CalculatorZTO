/* Zero To One — isi Buku SOP & Sistem Harga v2.0 (template chat + panduan ringkas) */
(function () {
  'use strict';
  const Z = window.Z = window.Z || {};

  Z.SOP_GROUPS = [['enduser', 'End User'], ['biasa', 'Reseller Biasa'], ['vip', 'Reseller VIP']];

  const T = (id, grp, title, dir, body) => ({ id, grp, title, dir, body });
  Z.SOP_TEMPLATES = () => [
    /* ---------------- END USER ---------------- */
    T('eu1', 'enduser', 'Penawaran produk', 'Admin → Pembeli',
      'Halo kak {Nama} 👋 Selamat {pagi/siang/sore/malam}, terima kasih sudah menghubungi Zero To One.\n\nProduk yang kakak cari: {Produk & Varian}\nHarga      : Rp {Harga End User}\nDurasi     : {Durasi} (aktif {Hari Aktif} hari sejak aktivasi)\nGaransi    : {Keterangan garansi varian ini}\nStok       : Tersedia ✅\n\nKalau cocok, lanjut order dengan format di bawah ya kak 🙏'),
    T('eu2', 'enduser', 'Format order', 'Pembeli → Admin',
      '[ORDER - ZERO TO ONE]\n- Nama                : {Nama}\n- Produk & Varian     : {Contoh: Claude Pro Share 1 Bln}\n- Jumlah              : {Contoh: 1 akun}\n- Email Pembeli       : {Wajib diisi untuk varian "Pembeli"/butuh email, selain itu kosongkan}\n- Metode Pembayaran   : {BCA / Mandiri / QRIS / GoPay}'),
    T('eu3', 'enduser', 'Tagihan', 'Admin → Pembeli',
      'TAGIHAN PESANAN\n\nProduk     : {Produk & Varian}\nTotal      : Rp {Harga End User}\nBayar ke   : {Bank/E-wallet} - {No. Rekening} a.n. {Nama Rekening}\n\nMohon transfer sesuai nominal dan kirim bukti transfer di chat ini. Pesanan diproses setelah pembayaran terverifikasi (maks. 15-30 menit di jam operasional 08.00-22.00 WIB).'),
    T('eu4', 'enduser', 'Penyerahan akun & aturan', 'Admin → Pembeli',
      'PESANAN BERHASIL DIPROSES ✅\n\nTerima kasih kak {Nama}! Pembayaran sudah kami terima.\n\nDETAIL AKUN\n- Produk      : {Nama Produk & Varian}\n- Masa Aktif  : {Tanggal Order} s.d. {Tanggal Expired}\n- Log In Data : {Email Akun}\n- Password    : {Password Akun}\n- No. Profil  : {Contoh: Profil 3 - Nama}\n\nATURAN PENGGUNAAN\n1. Dilarang mengubah password & email pemulihan.\n2. Dilarang login lebih dari 1 perangkat (tipe Sharing).\n3. Dilarang membagikan akun ke orang lain.\n4. Garansi berlaku sampai {Tanggal Expired} selama aturan dipatuhi.\n\nSimpan pesan ini sebagai bukti garansi ya kak. Kendala? Langsung chat di sini.'),
    T('eu5', 'enduser', 'Kelebihan bayar', 'Admin → Pembeli',
      'Halo kak {Nama}, transfer yang kami terima Rp {Nominal Diterima}, sedangkan tagihan Rp {Harga}. Ada kelebihan Rp {Selisih}.\nMau kami (1) kembalikan ke rekening kakak, atau (2) dicatat sebagai donasi untuk Zero To One? Mohon balas dengan angka 1 atau 2 🙏'),
    T('eu6', 'enduser', 'Stok kosong & alternatif', 'Admin → Pembeli',
      'Mohon maaf kak {Nama}, varian {Produk & Varian} sedang kosong. Estimasi stok kembali: {Estimasi}. Alternatif yang mirip: {Produk Alternatif} - Rp {Harga Alternatif}. Mau dibantu order yang itu, atau kabari kakak saat stok masuk?'),
    T('eu7', 'enduser', 'Pengingat H-3 & tawaran perpanjang', 'Admin → Pembeli',
      'Halo kak {Nama} 👋 Pengingat dari Zero To One: akun {Produk & Varian} kakak akan berakhir pada {Tanggal Expired} (H-3).\n\nMau diperpanjang? Harga perpanjangan Rp {Harga End User}. Balas "PERPANJANG" dan kami proses segera ya kak 🙏'),
    T('eu8', 'enduser', 'Pengajuan klaim garansi', 'Pembeli → Admin',
      '[KLAIM GARANSI - ZERO TO ONE]\n- Nama                : {Nama}\n- Email Akun          : {Email Akun}\n- Produk & Varian     : {Produk & Varian}\n- Tanggal Pembelian   : {Tanggal Pembelian}\n- Kendala / Error     : {Contoh: Incorrect Password / Limit Login / Akun terlogout}\n(Lampirkan screenshot error)'),
    T('eu9', 'enduser', 'Klaim diterima', 'Admin → Pembeli',
      'Terima kasih kak, klaim garansi {No. Klaim} sudah kami terima dan sedang diperiksa. Estimasi selesai maksimal 1x24 jam (jam operasional). Mohon jangan mengubah apa pun di akun selama pengecekan ya kak 🙏'),
    T('eu10', 'enduser', 'Klaim selesai', 'Admin → Pembeli',
      'Klaim {No. Klaim} SELESAI ✅\nAkun pengganti / perbaikan:\n- Log In Data : {Email Akun}\n- Password    : {Password Akun}\n- No. Profil  : {Profil}\n- Masa Aktif  : tetap sampai {Tanggal Expired}\nTerima kasih kak atas kesabarannya.'),
    T('eu11', 'enduser', 'Klaim ditolak', 'Admin → Pembeli',
      'Mohon maaf kak {Nama}, klaim belum dapat kami proses garansi karena {Alasan} (mis. password/email diubah, login melebihi batas perangkat, masa garansi berakhir, atau varian tanpa garansi).\nSesuai aturan yang kami kirim saat pembelian, kondisi ini di luar cakupan garansi. Kami tetap bisa bantu opsi berbayar: {Opsi}. Terima kasih atas pengertiannya 🙏'),

    /* ---------------- RESELLER BIASA ---------------- */
    T('rb1', 'biasa', 'Format checkout pesanan', 'Reseller → Admin',
      '[ORDER RESELLER BIASA - ZERO TO ONE]\n- ID / Nama Reseller : {Nama Reseller}\n- Produk & Varian    : {Contoh: ChatGPT Plus Share 1 Bln}\n- Jumlah Order       : {Contoh: 1 akun}\n- Email Pembeli      : {Isi jika varian butuh email pembeli, atau kosongkan}\n- Nominal Transfer   : Rp {Harga Reseller Biasa x Jumlah}\n- Metode Pembayaran  : {BCA / Mandiri / QRIS / GoPay}\n(Lampirkan bukti transfer)'),
    T('rb2', 'biasa', 'Cek stok Private Account', 'Reseller → Admin',
      '[CEK STOK - RESELLER BIASA]\n- ID / Nama Reseller : {Nama Reseller}\n- Produk & Varian    : {Varian Private Account}\nMohon konfirmasi stok sebelum saya menerima pembayaran dari pembeli.'),
    T('rb3', 'biasa', 'Balasan stok', 'Admin → Reseller',
      'Stok {Produk & Varian}: {Status Stok}.\nHarga Reseller Biasa: Rp {Harga Reseller Biasa}. Stok ditahan 30 menit sejak pesan ini. Setelah transfer, kirim format order ya kak 🙏'),
    T('rb4', 'biasa', 'Konfirmasi pembayaran', 'Admin → Reseller',
      'Pembayaran Rp {Nominal} diterima dan terverifikasi ✅ Pesanan {Produk & Varian} masuk antrean (urutan {No. Antrean}). Estimasi proses 15-30 menit.'),
    T('rb5', 'biasa', 'Penyerahan akun', 'Admin → Reseller',
      'PESANAN BERHASIL DIPROSES ✅\n\nTerima kasih! Pesanan kamu telah dikonfirmasi dan dicatat di sistem Zero To One.\n\nDETAIL AKUN PESANAN\n- Produk      : {Nama Produk & Varian}\n- Masa Aktif  : {Tanggal Order} s.d. {Tanggal Expired}\n- Log In Data : {Email Akun}\n- Password    : {Password Akun}\n- No. Profil  : {Contoh: Profil 3 - User Alex}\n\nATURAN PENGGUNAAN (SOP)\n1. Dilarang mengubah password & email pemulihan.\n2. Dilarang login lebih dari 1 perangkat (untuk tipe Sharing).\n3. Garansi berlaku sesuai durasi paket jika mematuhi SOP.\n\nSimpan pesan ini sebagai bukti garansi transaksi.'),
    T('rb6', 'biasa', 'Pengajuan garansi / kendala', 'Reseller → Admin',
      '[KLAIM GARANSI - RESELLER BIASA]\n- ID / Nama Reseller      : {Nama Reseller}\n- Email Akun Bermasalah   : {Email Akun}\n- Produk & Varian         : {Produk & Varian}\n- Tanggal Pembelian       : {Tanggal Pembelian}\n- Kendala / Error         : {Contoh: Incorrect Password / Limit Login}\n(Lampirkan screenshot error dari end user)'),
    T('rb7', 'biasa', 'Klaim ditolak', 'Admin → Reseller',
      'Mohon maaf {Nama Reseller}, klaim {No. Klaim} tidak dapat diproses garansi karena {Alasan}. Detail: {Penjelasan singkat}. Jika ada bukti tambahan, silakan kirim ulang dan kami tinjau kembali.'),
    T('rb8', 'biasa', 'Pengingat expired H-3', 'Admin → Reseller',
      'Halo {Nama Reseller}, pengingat dari Zero To One: akun pembeli {Email Akun} ({Produk & Varian}) akan berakhir {Tanggal Expired} (H-3). Kalau pembeli mau perpanjang, kirim format order seperti biasa ya 🙏'),
    T('rb9', 'biasa', 'Tawaran naik ke VIP', 'Admin → Reseller',
      'Halo {Nama Reseller} 👋 Bulan ini kamu sudah {Jumlah Transaksi} transaksi. Dengan skema VIP, harga modal turun hingga Rp 10.000/item, plus Aplikasi Keuangan ZTO, 3 E-Book Masterclass, dan antrean prioritas. Estimasi hemat di volume kamu: Rp {Estimasi Hemat}/bulan. Mau dijelaskan detailnya?'),

    /* ---------------- RESELLER VIP ---------------- */
    T('v1', 'vip', 'Selamat datang & onboarding', 'Admin → VIP',
      'Selamat bergabung di Reseller VIP Zero To One, {Nama VIP}! 🎉\n\nStatus        : VIP aktif sejak {Tanggal Bergabung}\nSaldo awal    : Rp {Saldo Deposit}\nAkses         : Katalog Harga VIP, Aplikasi Keuangan ZTO, E-Book Vol 1-3, Fast-Track\nTarget bulanan: minimal 15 transaksi (evaluasi tiap tanggal 1)\n\nLink akses aplikasi & E-Book: {Link}. Grup VIP: {Link Grup}. Harga VIP bersifat rahasia, mohon tidak dibagikan ke non-VIP ya.'),
    T('v2', 'vip', 'Format top up saldo', 'VIP → Admin',
      '[TOP UP SALDO VIP - ZERO TO ONE]\n- ID / Nama Reseller VIP : {Nama VIP}\n- Nominal Top Up         : Rp {Nominal}\n- Metode Pembayaran      : {BCA / Mandiri / QRIS / GoPay}\n(Lampirkan bukti transfer)'),
    T('v3', 'vip', 'Konfirmasi top up', 'Admin → VIP',
      'TOP UP BERHASIL ✅\n- Nominal       : Rp {Nominal}\n- Saldo Sebelum : Rp {Saldo Lama}\n- Saldo Sekarang: Rp {Saldo Baru}'),
    T('v4', 'vip', 'Format order saldo VIP', 'VIP → Admin',
      '[ORDER VIP SALDO - ZERO TO ONE]\n- ID / Nama Reseller VIP : {Nama VIP}\n- Produk & Varian        : {Contoh: ChatGPT Plus Share 1 Bln}\n- Jumlah Order           : {Contoh: 1 akun}\n- Email Pembeli          : {Isi jika varian butuh email pembeli, atau kosongkan}\n- Sisa Saldo Sebelum     : Rp {Jumlah Saldo}'),
    T('v5', 'vip', 'Konfirmasi & pemotongan saldo', 'Admin → VIP',
      'PESANAN VIP BERHASIL DIPROSES ✅\n\nTerima kasih! Pesanan kamu telah dikonfirmasi dan dipotong dari saldo VIP.\n\nDETAIL AKUN PESANAN\n- Produk      : {Nama Produk & Varian}\n- Masa Aktif  : {Tanggal Order} s.d. {Tanggal Expired}\n- Log In Data : {Email Akun}\n- Password    : {Password Akun}\n- No. Profil  : {Contoh: Profil 3 - User Alex}\n\nINFORMASI SALDO VIP\n- Harga Modal VIP : Rp {Harga VIP}\n- Sisa Saldo VIP  : Rp {Sisa Saldo Terbaru}\n\nSimpan pesan ini sebagai bukti transaksi & garansi prioritas.'),
    T('v6', 'vip', 'Order ditolak: saldo kurang', 'Admin → VIP',
      'Order {Produk & Varian} belum bisa diproses: saldo Rp {Saldo} < harga VIP Rp {Harga VIP}. Silakan top up minimal Rp {Selisih}, pesanan otomatis diprioritaskan setelah saldo masuk.'),
    T('v7', 'vip', 'Pengingat saldo rendah', 'Admin → VIP',
      '⚠️ Pengingat saldo VIP {Nama VIP}: sisa saldo Rp {Saldo} (di bawah batas Rp {Batas Saldo}). Order dengan harga di atas saldo tidak bisa diproses otomatis. Top up dengan format [TOP UP SALDO VIP] ya 🙏'),
    T('v8', 'vip', 'Klaim garansi Fast-Track', 'VIP → Admin',
      '[KLAIM GARANSI - VIP FAST-TRACK]\n- ID / Nama Reseller VIP : {Nama VIP}\n- Email Akun Bermasalah  : {Email Akun}\n- Produk & Varian        : {Produk & Varian}\n- Tanggal Pembelian      : {Tanggal Pembelian}\n- Kendala / Error        : {Contoh: Incorrect Password / Limit Login}\n(Lampirkan screenshot error dari end user)'),
    T('v9', 'vip', 'Klaim VIP selesai', 'Admin → VIP',
      'KLAIM VIP {No. Klaim} SELESAI ✅ (waktu proses: {Menit Proses} menit)\n- Log In Data : {Email Akun}\n- Password    : {Password Akun}\n- No. Profil  : {Profil}\n- Masa Aktif  : tetap sampai {Tanggal Expired}'),
    T('v10', 'vip', 'Info stok limited (Grup VIP)', 'Admin → Grup VIP',
      '[INFO STOK VIP - H-1 JAM]\nProduk limited: {Produk & Varian} - sisa {Slot} slot\nHarga VIP: Rp {Harga VIP}. Info ke umum/Reseller Biasa dibuka pukul {Jam}. Order dengan format [ORDER VIP SALDO] ya.'),
    T('v11', 'vip', 'Peringatan dini target 15 transaksi', 'Admin → VIP',
      'Halo {Nama VIP}, progres transaksi bulan ini: {Progres}/{Target}. Sisa waktu {Sisa Hari} hari. Evaluasi dilakukan tanggal 1. Jika target tidak tercapai 2 bulan berturut-turut, status akan turun menjadi Reseller Biasa (saldo tetap aman & bisa ditarik/dipakai). Ada yang bisa kami bantu agar target tercapai?'),
    T('v12', 'vip', 'Hasil evaluasi / downgrade', 'Admin → VIP',
      'Halo {Nama VIP}, hasil evaluasi {Bulan}: transaksi {Jumlah Transaksi} dari target {Target} (bulan ke-{Bulan Ke} berturut-turut tidak tercapai). Bila bulan ke-2: per hari ini status kamu menjadi Reseller Biasa; sisa saldo Rp {Saldo} tetap milikmu dan bisa dipakai/ditarik. Kamu bisa kembali ke VIP kapan saja dengan memenuhi syarat aktivasi ulang.')
  ];

  /* ---------------- panduan ringkas (dari Bagian I–III) ---------------- */
  Z.SOP_GUIDE = {
    enduser: { title: 'SOP End User', sub: 'Pembeli langsung · tanpa pendaftaran & deposit · harga kolom End User', sections: [
      { h: 'Tujuan & Prinsip', ul: ['Pembeli mendapat proses cepat, jelas, aman: harga transparan, akun dikirim dengan aturan tertulis, garansi tercatat.', 'Bayar dulu, proses kemudian (CBD): pesanan diproses setelah 100% pembayaran terverifikasi.', 'FIFO: urutan kerja berdasarkan waktu konfirmasi pembayaran.', 'Semua transaksi dicatat di Jurnal dengan tipe User Biasa; tanggal expired dihitung otomatis dari durasi produk.'] },
      { h: 'Syarat & Ketentuan', rows: [['Pendaftaran', 'Tidak ada. Cukup nama panggilan, produk yang dipilih, dan (jika perlu) email pembeli.'], ['Harga', 'Harga End User sesuai Pricelist, yaitu harga saat pembayaran diterima.'], ['Pembayaran', '100% di muka via BCA / Mandiri / QRIS / GoPay ke rekening resmi Zero To One. Bukti transfer wajib dikirim.'], ['Jam operasional', '08.00–22.00 WIB. Pesan di luar jam diproses pada jam buka berikutnya.'], ['Email pembeli', 'Wajib untuk varian yang diaktifkan ke email pembeli (varian "Pembeli"). Salah email = tanggung jawab pembeli.'], ['Kelebihan bayar', 'Dikonfirmasi ke pembeli: dikembalikan, atau dicatat sebagai Donasi bila pembeli setuju.'], ['Kekurangan bayar', 'Pesanan ditahan sampai nominal dilunasi.']] },
      { h: 'Alur Pembelian (7 tahap)', ol: ['Tanya & tawarkan: kirim harga, durasi, dan garansi varian.', 'Cek stok: khusus Private Account, stok dikonfirmasi sebelum tagihan dikirim.', 'Order & tagihan: pembeli isi format order; admin kirim nominal dan rekening.', 'Bayar: pembeli transfer dan kirim bukti.', 'Verifikasi mutasi: cocokkan nominal & bukti di mutasi.', 'Proses & kirim akun: pembelian ke supplier (Reborn Store), kirim data login + aturan. Target 15–30 menit di jam operasional.', 'Catat Jurnal: tanggal, nama, tipe, email, produk, supplier, dibayar; pengingat H-3 sebelum expired.'] },
      { h: 'Aturan Akun & Garansi', rows: [['Wajib dipatuhi', 'Dilarang mengubah password & email pemulihan · dilarang login di lebih dari 1 perangkat (tipe Sharing) · dilarang membagikan atau menjual ulang akun · dilarang menghapus/mengubah profil lain pada akun share.'], ['Masa garansi', 'Sesuai durasi paket selama aturan dipatuhi. Pengecualian: Private Plus (No Garansi 1 Bln) tanpa garansi; Canva Edu Lifetime garansi 6 Bln / 1 Thn; Alight Motion Garansi 6 Bln garansi 6 bulan.'], ['Cakupan', 'Akun tidak bisa login, password salah, limit login, akun terlogout/terkunci akibat sistem vendor, fitur premium hilang bukan karena pelanggaran.'], ['Di luar cakupan', 'Password/email diubah pembeli · login melebihi batas perangkat · masa garansi habis · kesalahan email pembeli · pelanggaran aturan vendor.'], ['Penanganan klaim', 'Pembeli kirim format klaim + screenshot. Selesai maksimal 1×24 jam (jam operasional) dengan masa aktif tetap. Bila stok pengganti tidak ada: refund proporsional sisa masa aktif [USULAN].'], ['Perpanjangan', 'Pengingat otomatis H-3 sebelum expired. Perpanjangan memakai harga End User yang berlaku saat itu.']] },
      { h: 'SLA End User', rows: [['Balasan pertama', '≤ 15 menit di jam operasional'], ['Waktu proses pesanan', '15–30 menit setelah pembayaran terverifikasi'], ['Penanganan garansi', 'Maksimal 1×24 jam setelah klaim diterima'], ['Pencatatan Jurnal', 'Setiap pesanan, hari yang sama']] }
    ] },
    biasa: { title: 'SOP Reseller Biasa (Reguler)', sub: 'Pay-As-You-Go · tanpa deposit · harga kolom Reseller Biasa', sections: [
      { h: 'Model Bisnis', ul: ['Tanpa minimal deposit (bayar per order) untuk pemula yang ingin berjualan produk digital tanpa modal besar.', 'CBD: pesanan diteruskan ke supplier setelah reseller melunasi 100% harga Reseller Biasa.', 'FIFO: urutan berdasarkan waktu konfirmasi pembayaran.', 'Harga jual ke end user adalah hak reseller. Disarankan tidak menjual di bawah harga rekomendasi End User; Zero To One tidak menanggung selisih bila reseller menjual rugi [USULAN].'] },
      { h: 'Syarat Menjadi Reseller Biasa', ul: ['Memiliki nomor WhatsApp aktif dan menyetujui SOP ini (dengan melakukan order pertama).', 'Tidak ada biaya pendaftaran dan tidak ada minimal deposit/volume.', 'Wajib mencantumkan ID/Nama Reseller yang konsisten di setiap order agar riwayat tercatat di Jurnal.'] },
      { h: 'Alur Pembayaran & Eksekusi (5 tahap)', ol: ['Terima pesanan & validasi stok: khusus Private Account, reseller wajib konfirmasi stok ke Admin sebelum menerima bayaran dari pembeli.', 'Pembayaran 100% (CBD): reseller membayar Harga Reseller ke rekening/e-wallet resmi.', 'Verifikasi mutasi Admin.', 'Order supplier & pencatatan Jurnal: Admin membeli stok dari Reborn Store dan mencatat di Jurnal (Tipe Pembeli = Reseller Biasa).', 'Pengiriman akun & rules: Admin menyerahkan data login dan aturan penggunaan ke reseller.'] },
      { h: 'Aturan Akun, Garansi & Sanksi', ul: ['Aturan penggunaan sama dengan End User. Reseller wajib meneruskan aturan itu ke pembelinya.', 'Klaim garansi diajukan oleh reseller (bukan end user) dengan format klaim + screenshot error; selesai maksimal 1×24 jam.', 'Garansi gugur jika password/email diubah, login melebihi batas, atau masa garansi habis.', 'Pelanggaran berulang (membocorkan akun, menjual ulang akun yang sama ke banyak pembeli) → peringatan, lalu pemblokiran order [USULAN].', 'Kelebihan bayar dikonfirmasi: dikembalikan atau dicatat sebagai Donasi.'] },
      { h: 'Ketentuan Operasional & SLA', rows: [['Sistem pembayaran', '100% pay-as-you-go per transaksi (tanpa deposit)'], ['SLA processing', '15–30 menit (jam operasional 08.00–22.00 WIB)'], ['SLA penanganan garansi', 'Maksimal 1×24 jam setelah klaim diterima'], ['Pengingat perpanjangan', 'H-3 sebelum expired, dikirim ke reseller [USULAN]'], ['Jalur naik tingkat', 'Konsisten ≥ 15 transaksi/bulan → ditawari Reseller VIP [USULAN]']] }
    ] },
    vip: { title: 'SOP Reseller VIP', sub: 'Priority & Masterclass Tier · deposit saldo · harga kolom VIP (rahasia)', sections: [
      { h: 'Pilar Program', ul: ['Bottom-tier pricing: diskon dari harga Reseller Biasa Rp 1.000 – Rp 10.000 per item (otomatis oleh rumus, selalu menyisakan profit Abang ≥ Rp 1.900).', 'Aplikasi Keuangan ZTO: jurnal harian, pencatatan otomatis, pengingat expired.', 'E-Book Masterclass Vol 1–3.', 'Priority SLA (Fast-Track): antrean order dan garansi paling depan.'] },
      { h: 'Syarat, Kualifikasi & Deposit', rows: [['Biaya akses sistem', 'Normal Rp 299.000 · Promo Launching Rp 99.000 (opsi Rp 49.900 + deposit: syarat perlu dikonfirmasi).'], ['Deposit awal', 'Minimal Rp 200.000. Saldo utuh 100% dapat dipakai untuk transaksi (tanpa potongan biaya pendaftaran).'], ['Pembayaran order', 'Dipotong otomatis dari saldo. Order ditolak bila saldo < harga VIP; pengingat saldo saat < Rp 50.000 [USULAN].'], ['Target bulanan', 'Minimal 15 transaksi/bulan.'], ['Evaluasi', 'Tiap tanggal 1. Target tidak tercapai 2 bulan berturut-turut → status turun menjadi Reseller Biasa. Peringatan dini tanggal 20 [USULAN].'], ['Saldo saat downgrade', 'Sisa saldo tetap milik reseller: boleh dipakai untuk order Reseller Biasa atau ditarik [USULAN].'], ['Kerahasiaan', 'Daftar harga VIP tidak boleh dibagikan ke non-VIP.'], ['Aktivasi ulang', 'Reseller yang diturunkan dapat kembali VIP dengan deposit ulang ≥ Rp 200.000 tanpa biaya akses kedua [USULAN].']] },
      { h: 'Value Stacking (nilai Rp 1.450.000)', rows: [['Akses Katalog Price List VIP', 'Rp 300.000 / thn'], ['App Keuangan ZTO (Web/Mobile)', 'Rp 500.000'], ['E-Book Vol 1: Traffic & Closing', 'Rp 150.000'], ['E-Book Vol 2: Customer Retention', 'Rp 150.000'], ['E-Book Vol 3: Scaling & Financials', 'Rp 150.000'], ['Fast-Track Priority SLA', 'Rp 200.000']] },
      { h: 'Alur Order VIP (5 tahap)', ol: ['Top up saldo (jika perlu) dengan format top up + bukti transfer.', 'Order: reseller kirim format [ORDER VIP SALDO] (varian Private: cek stok dulu).', 'Validasi otomatis: sistem cek stok & saldo ≥ harga VIP.', 'Proses Fast-Track: potong saldo, beli ke supplier, catat Jurnal (Tipe Pembeli = Reseller VIP).', 'Kirim akun + info sisa saldo. Pengingat H-3 untuk perpanjangan.'] },
      { h: 'Aturan Akun, Garansi & Stok Limited', ul: ['Aturan penggunaan & cakupan garansi sama dengan End User; klaim VIP diproses jalur prioritas (1–4 jam).', 'Akun pengganti mempertahankan masa aktif; pengecualian varian tanpa garansi tetap berlaku.', 'Info stok limited dibuka 1 jam lebih awal di Grup VIP.'] },
      { h: 'Matriks SLA Reseller VIP', rows: [['Waktu pengerjaan pesanan', '5–15 menit (Fast-Track), jam operasional 08.00–22.00 WIB'], ['Waktu penanganan garansi', 'Maksimal 1–4 jam'], ['Metode pemotongan modal', 'Otomatis dari deposit saldo'], ['Akses update stok limited', '1 jam lebih awal di Grup VIP']] }
    ] }
  };
})();
