# Zero To One — Dashboard v2 (PWA)

Semua file ada di SATU folder (tanpa subfolder) agar aman di Vercel.

## Deploy ke Vercel
1. Ekstrak ZIP ini. Pastikan `index.html` ada langsung di folder hasil ekstrak.
2. Vercel → Add New → Project → upload/drag folder ini (Framework: Other, tanpa build command).
3. Buka alamat Vercel di Chrome Android → menu ⋮ → **Instal aplikasi**.
Gunakan alamat Vercel yang SAMA dengan versi lama agar data lama otomatis terbaca & dimigrasi.

## Fitur baru v2
- Harga otomatis dari modal (rumus SOP), tanda M = harga manual, Parameter & Cek rumus.
- Template pesan SOP (32 template) + template pengingat milikmu; kolom kosong jadi isian.
- Reseller & saldo VIP (top up, tarik, biaya akses, target 15 trx, evaluasi bulanan).
- Klaim garansi, panduan SOP.
- Chat langsung ke WhatsApp Business (Pengaturan → WhatsApp).
- Notifikasi HP + kalender alarm (.ics).
- Penyimpanan aman: salinan harian, salinan sebelum tindakan besar, cermin IndexedDB, pemulihan otomatis jika data rusak, penyimpanan permanen.
- Tutup Buku bulanan: arsip Excel + JSON lalu bersihkan data lama; saldo kas & VIP dijaga sama (dicek otomatis).

## Catatan
- Data hanya di perangkat; rutin Cadangkan.
- Notifikasi latar belakang tergantung Android; untuk alarm pasti, pakai file .ics di Google Calendar.
- APK: pwabuilder.com dengan alamat Vercel kamu.

## v3 — Ruang Keuangan Pribadi
- Tab di bilah atas: **Produk Digital** (bisnis, tidak berubah) dan **Pribadi** (+ tombol ＋ untuk ruang baru: kuliah, tugas, apa saja). Tiap ruang punya Ringkasan, Jurnal, Alokasi, Catatan, Atur.
- Alokasi (jenis + persen) bisa diedit; alokasi bertanda "bisnis" memberi batas dana yang boleh dialirkan ke bisnis (+ batas rupiah opsional). Hitung cepat ada di tab Alokasi.
- Jurnal pemasukan/pengeluaran + foto bukti (kamera/galeri). Foto disimpan di perangkat (IndexedDB `zto-photos`), bukan di data utama.
- Tombol **Laporan**: pilih periode, isi, format (Excel, PDF, PDF + foto, ZIP foto).
- **Atur > Arsip & hemat memori**: unduh ZIP lalu bersihkan foto/transaksi lama (saldo dijaga sama).
- **Cadangan lengkap + foto (.zip)** di Pengaturan data; pulihkan lewat Impor (.zip).
- Foto hanya ada di perangkat ini: rutin buat cadangan ZIP.

## v3.3.0 — Garansi terpisah & pembagian dana
- Jurnal: kolom **Garansi (hari)** terpisah dari durasi paket. Kosong = Full Garansi (sama dengan durasi). Terisi otomatis dari nama produk (FulGar, "Garansi 25 Hari", "Gar 45H", NoGar = 0). Pengingat perpanjangan tetap mengikuti durasi paket; tanggung jawabmu berakhir di tanggal garansi.
- Tutup Buku hanya membersihkan order yang durasi DAN garansinya sudah lewat. Order tahunan/garansi aktif tetap aman, saldo dicek sama sebelum dan sesudah. Jangan hapus order manual (saldo dihitung dari jurnal).
- Keuangan → Saldo & Laba: kartu **Pembagian Dana** (modal berputar, cadangan, bisa ditarik). Persen cadangan di Pengaturan (awal 20%). Catat penarikan pribadi sebagai Pengeluaran tipe Prive.

## v3.4.0 — Sambungan Toko
- Pengaturan → **Sambungan Toko**: isi alamat toko dan kunci sinkron (SYNC_KEY dari Vercel toko), lalu **Kirim produk ke toko** (ada pratinjau perubahan sebelum diterapkan), **Ambil pesanan toko**, dan catat pesanan selesai ke Jurnal dengan satu tombol.
- Yang dikirim ke toko hanya nama, jenis, vendor, durasi, dan harga jual. Modal, saldo, laba, dan data klien tidak dikirim. Alamat dan kunci tidak ikut file cadangan.
- Ringkasan produk, vendor, dan kategori terlaris 30 hari dari pesanan toko.

## v3.5.0 — Arsip (akun habis tidak menghapus laba/saldo)
- **Arsipkan, bukan hapus.** Akun yang sudah habis (paket dan garansi lewat) bisa dipindahkan ke **Arsip**: uang, laba, dan saldo TETAP dihitung, hanya hilang dari daftar aktif, pengingat, dan hitungan garansi. Filter **Arsip** di Jurnal menampilkannya; tombol Kembalikan tersedia.
- **Pengingat "akun sudah habis"** di Dashboard: Perpanjang (akun lama otomatis diarsipkan setelah pembelian baru disimpan) atau Berhenti langganan.
- **Tutup Buku non-destruktif:** memindahkan akun habis ke Arsip. Pengeluaran, mutasi saldo, laba, dan saldo tidak diubah (dicek otomatis, dibatalkan bila berbeda). Order tahunan, garansi aktif, dan yang masih kurang bayar tetap di daftar aktif.
- Hapus (ikon tempat sampah) tetap permanen: uang dan laba pembelian itu ikut hilang. Gunakan Arsipkan untuk akun yang sudah habis.
