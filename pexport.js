/* Zero To One — laporan ruang pribadi (Excel/PDF/foto), arsip hemat memori, cadangan lengkap + foto */
(function () {
  'use strict';
  const Z = window.Z, { esc, icon, rp } = Z, PB = Z.pribadi, PH = Z.photos, num = Z.num, A = Z.pribadiActs, $ = (id, r) => Z.$('#' + id, r);
  const clean = (s) => String(s == null ? '' : s).replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '');
  const fname = (s) => String(s).replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'x';

  /* ---------- data laporan ---------- */
  function data(b, o) {
    const inR = (d) => d >= o.from && d <= o.to, txs = b.tx.filter((t) => inR(t.date)).sort((x, y) => x.date.localeCompare(y.date) || x.ts - y.ts);
    const tmp = Object.assign({}, b, { tx: txs }), agg = Z.bookAgg(tmp, null);
    const before = num(b.saldoAwal) + b.tx.reduce((s, t) => (t.date < o.from ? s + (t.type === 'in' ? t.amount : -t.amount) : s), 0);
    const nm = (t) => (t.type === 'in' ? (PB.srcOf(b, t.cat) || {}).name : (PB.catOf(b, t.cat) || {}).name) || '-';
    const alN = (t) => { const id = t.allocId === '-' ? '' : t.allocId || (PB.catOf(b, t.cat) || {}).allocId; return (b.allocs.find((a) => a.id === id) || {}).name || '-'; };
    return { b, o, txs, ins: txs.filter((t) => t.type === 'in'), outs: txs.filter((t) => t.type === 'out'), agg, before, after: before + agg.net, nm, alN, notes: b.notes.filter((n) => inR(n.date)).sort((x, y) => x.date.localeCompare(y.date)), label: o.label };
  }
  const catRows = (d) => Object.entries(d.agg.byCat).sort((x, y) => y[1] - x[1]).map(([id, v]) => { const c = PB.catOf(d.b, id) || { name: 'Lainnya', budget: 0 }; return [c.name, v, num(c.budget)]; });

  /* ---------- XLSX ---------- */
  const col = (i) => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
  const ex = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  const ST = { n: 0, h: 1, t: 2, m: 3, b: 4, tm: 5, p: 6, w: 7 };
  function sheetXml(sh) {
    const rows = sh.rows.map((r, i) => '<row r="' + (i + 1) + '">' + r.map((c, j) => { if (c == null || c === '') return ''; if (typeof c !== 'object') c = { v: c }; const ref = col(j) + (i + 1), s = ' s="' + (ST[c.s] || 0) + '"';
      if (c.f) return '<c r="' + ref + '"' + s + '><f>' + ex(c.f) + '</f><v>' + num(c.v) + '</v></c>'; return typeof c.v === 'number' ? '<c r="' + ref + '"' + s + '><v>' + c.v + '</v></c>' : '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + ex(c.v) + '</t></is></c>'; }).join('') + '</row>').join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><cols>' + sh.w.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>' + rows + '</sheetData></worksheet>';
  }
  async function xlsx(sheets) {
    await Z.loadScript('jszip.min.js'); const zip = new JSZip(), n = sheets.length;
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '</Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    zip.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => '<sheet name="' + ex(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>');
    zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (n + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    zip.file('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;#,##0;[Red]\\-&quot;Rp&quot;#,##0"/><numFmt numFmtId="165" formatCode="0.0&quot;%&quot;"/></numFmts><fonts count="4"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="15"/><color rgb="FFF97316"/><name val="Arial"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF111111"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF1E3"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFE4E0DB"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/><xf numFmtId="164" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyAlignment="1" applyBorder="1"><alignment wrapText="1" vertical="top"/></xf></cellXfs></styleSheet>');
    sheets.forEach((s, i) => zip.file('xl/worksheets/sheet' + (i + 1) + '.xml', sheetXml(s)));
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const H = (a) => a.map((x) => ({ v: x, s: 'h' }));
  function sheetsOf(d) {
    const o = d.o, out = [], a = d.agg;
    if (o.sec.ringkas) { const r = [[{ v: d.b.name + ' — Laporan Keuangan', s: 't' }], ['Periode', d.label], [], H(['Ringkasan', 'Jumlah']), ['Saldo awal periode', { v: d.before, s: 'm' }], ['Total pemasukan', { v: a.masuk, s: 'm' }], ['Total pengeluaran', { v: a.keluar, s: 'm' }], [{ v: 'Sisa periode', s: 'b' }, { v: a.net, s: 'tm', f: 'B6-B7' }], [{ v: 'Saldo akhir', s: 'b' }, { v: d.after, s: 'tm', f: 'B5+B8' }], [], H(['Alokasi', 'Persen', 'Target', 'Terpakai', 'Sisa'])];
      a.allocs.forEach((x, i) => { const n = r.length + 1; r.push([x.a.name + (x.a.toBiz ? ' (bisnis)' : ''), { v: num(x.a.pct), s: 'p' }, { v: x.target, s: 'm' }, { v: x.used, s: 'm' }, { v: x.left, s: 'm', f: 'C' + n + '-D' + n }]); });
      r.push([], H(['Pengeluaran per kategori', 'Jumlah', 'Anggaran'])); catRows(d).forEach((c) => r.push([c[0], { v: c[1], s: 'm' }, c[2] ? { v: c[2], s: 'm' } : ''])); out.push({ name: 'Ringkasan', w: [34, 18, 18, 18, 18], rows: r }); }
    if (o.sec.masuk) { const r = [[{ v: 'Pemasukan — ' + d.label, s: 't' }], [], H(['Tanggal', 'Sumber', 'Catatan', 'Jumlah'])]; d.ins.forEach((t) => r.push([Z.dateMed(t.date), d.nm(t), { v: t.note || '', s: 'w' }, { v: t.amount, s: 'm' }])); const n = r.length; r.push(['', '', { v: 'TOTAL', s: 'b' }, { v: d.agg.masuk, s: 'tm', f: d.ins.length ? 'SUM(D4:D' + n + ')' : '0' }]); out.push({ name: 'Pemasukan', w: [14, 30, 40, 18], rows: r }); }
    if (o.sec.keluar) { const r = [[{ v: 'Pengeluaran — ' + d.label, s: 't' }], [], H(['Tanggal', 'Kategori', 'Alokasi', 'Catatan', 'Foto bukti', 'Jumlah'])]; d.outs.forEach((t) => r.push([Z.dateMed(t.date), d.nm(t), d.alN(t), { v: t.note || '', s: 'w' }, t.photos.length ? t.photos.length + ' foto' : t.arch ? 'diarsipkan' : '-', { v: t.amount, s: 'm' }])); const n = r.length; r.push(['', '', '', '', { v: 'TOTAL', s: 'b' }, { v: d.agg.keluar, s: 'tm', f: d.outs.length ? 'SUM(F4:F' + n + ')' : '0' }]); out.push({ name: 'Pengeluaran', w: [14, 28, 26, 36, 14, 18], rows: r }); }
    if (o.sec.catatan && d.notes.length) out.push({ name: 'Catatan', w: [14, 28, 70], rows: [[{ v: 'Catatan — ' + d.label, s: 't' }], [], H(['Tanggal', 'Judul', 'Isi'])].concat(d.notes.map((n) => [Z.dateMed(n.date), n.title || '', { v: n.text || '', s: 'w' }])) });
    if (!out.length) out.push({ name: 'Kosong', w: [30], rows: [['Tidak ada bagian yang dipilih']] }); return out;
  }

  /* ---------- PDF ---------- */
  async function pdf(d, withPhotos) {
    await Z.loadScript('pdf-lib.min.js'); const { PDFDocument, StandardFonts, rgb } = PDFLib, doc = await PDFDocument.create(), F = await doc.embedFont(StandardFonts.Helvetica), FB = await doc.embedFont(StandardFonts.HelveticaBold);
    const W = 595, Hh = 842, M = 40, OR = rgb(0.976, 0.451, 0.086), INK = rgb(0.07, 0.07, 0.07), GR = rgb(0.45, 0.45, 0.48), LN = rgb(0.89, 0.88, 0.86);
    let pg, y; const np = () => { pg = doc.addPage([W, Hh]); y = Hh - M; pg.drawRectangle({ x: 0, y: Hh - 6, width: W, height: 6, color: OR }); };
    const tx = (s, x, yy, sz, f, c, al, w) => { s = clean(s); let xx = x; if (al === 'r') xx = x + w - (f || F).widthOfTextAtSize(s, sz); pg.drawText(s, { x: xx, y: yy, size: sz, font: f || F, color: c || INK }); };
    const wrap = (s, w, sz, f) => { const out = []; String(clean(s)).split('\n').forEach((ln) => { let cur = ''; ln.split(' ').forEach((wd) => { const t = cur ? cur + ' ' + wd : wd; if ((f || F).widthOfTextAtSize(t, sz) > w && cur) { out.push(cur); cur = wd; } else cur = t; }); out.push(cur); }); return out; };
    const need = (h) => { if (y - h < M + 20) np(); };
    const title = (s) => { need(40); y -= 10; tx(s, M, y, 13, FB, OR); y -= 8; pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: LN }); y -= 14; };
    function table(cols, rows, total) { const head = () => { need(28); pg.drawRectangle({ x: M, y: y - 5, width: W - 2 * M, height: 17, color: rgb(0.07, 0.07, 0.07) }); let x = M; cols.forEach((c) => { tx(c.h, x + 4, y, 8.5, FB, rgb(1, 1, 1), c.r ? 'r' : 'l', c.w - 8); x += c.w; }); y -= 18; };
      head(); const all = rows.concat(total ? [total] : []); all.forEach((r, ri) => { const isT = total && ri === all.length - 1, lines = cols.map((c, i) => (c.r ? [String(r[i])] : wrap(r[i], c.w - 8, 8.5, isT ? FB : F).slice(0, 4))), hh = Math.max(...lines.map((l) => l.length)) * 11 + 6; if (y - hh < M + 20) { np(); head(); }
        if (isT) pg.drawRectangle({ x: M, y: y - hh + 9, width: W - 2 * M, height: hh, color: rgb(1, 0.945, 0.89) }); let x = M; cols.forEach((c, i) => { lines[i].forEach((l, k) => tx(l, x + 4, y - k * 11, 8.5, isT ? FB : F, INK, c.r ? 'r' : 'l', c.w - 8)); x += c.w; }); y -= hh; pg.drawLine({ start: { x: M, y: y + 7 }, end: { x: W - M, y: y + 7 }, thickness: 0.4, color: LN }); }); y -= 6; }
    np(); tx('ZERO TO ONE', M, y, 9, FB, OR); y -= 24; tx(d.b.name + ' - Laporan Keuangan', M, y, 20, FB); y -= 18; tx('Periode: ' + d.label + '   |   Dibuat: ' + Z.dateMed(Z.todayISO()), M, y, 9.5, F, GR); y -= 10;
    const a = d.agg, o = d.o;
    if (o.sec.ringkas) { title('Ringkasan'); [['Saldo awal periode', d.before], ['Total pemasukan', a.masuk], ['Total pengeluaran', a.keluar], ['Sisa periode', a.net], ['Saldo akhir', d.after]].forEach(([l, v], i) => { need(18); tx(l, M, y, 10, i > 2 ? FB : F); tx(rp(v), M, y, 10, i > 2 ? FB : F, INK, 'r', W - 2 * M); y -= 16; });
      if (a.allocs.length) { title('Alokasi'); table([{ h: 'Alokasi', w: 190 }, { h: 'Persen', w: 55, r: 1 }, { h: 'Target', w: 90, r: 1 }, { h: 'Terpakai', w: 90, r: 1 }, { h: 'Sisa', w: 90, r: 1 }], a.allocs.map((x) => [x.a.name + (x.a.toBiz ? ' (bisnis)' : ''), num(x.a.pct) + '%', rp(x.target), rp(x.used), rp(x.left)])); }
      const cr = catRows(d); if (cr.length) { title('Pengeluaran per kategori'); table([{ h: 'Kategori', w: 255 }, { h: 'Jumlah', w: 130, r: 1 }, { h: 'Anggaran', w: 130, r: 1 }], cr.map((c) => [c[0], rp(c[1]), c[2] ? rp(c[2]) : '-'])); } }
    if (o.sec.masuk) { title('Pemasukan'); table([{ h: 'Tanggal', w: 70 }, { h: 'Sumber', w: 140 }, { h: 'Catatan', w: 205 }, { h: 'Jumlah', w: 100, r: 1 }], d.ins.map((t) => [Z.dateMed(t.date), d.nm(t), t.note || '', rp(t.amount)]), ['', '', 'TOTAL', rp(a.masuk)]); }
    if (o.sec.keluar) { title('Pengeluaran'); table([{ h: 'Tanggal', w: 62 }, { h: 'Kategori', w: 110 }, { h: 'Alokasi', w: 95 }, { h: 'Catatan', w: 148 }, { h: 'Jumlah', w: 100, r: 1 }], d.outs.map((t) => [Z.dateMed(t.date), d.nm(t), d.alN(t), (t.note || '') + (t.photos.length ? ' [foto]' : ''), rp(t.amount)]), ['', '', '', 'TOTAL', rp(a.keluar)]); }
    if (o.sec.catatan && d.notes.length) { title('Catatan'); d.notes.forEach((n) => { const ls = wrap(n.text || '', W - 2 * M, 9.5); need(30); tx(Z.dateMed(n.date) + '  ' + (n.title || ''), M, y, 10, FB); y -= 13; ls.forEach((l) => { need(13); tx(l, M, y, 9.5); y -= 12; }); y -= 8; }); }
    if (withPhotos) { const items = []; d.txs.concat(d.notes.map((n) => Object.assign({ isNote: true }, n))).forEach((t) => (t.photos || []).forEach((id) => items.push([t, id])));
      if (items.length) { np(); tx('Lampiran foto bukti', M, y, 15, FB, OR); y -= 24; let slot = 0; for (const [t, id] of items) { const blob = await PH.get(id); if (!blob) continue; let img; try { img = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer())); } catch (e) { continue; }
        const bh = 330; if (y - bh - 20 < M) { np(); } const sc = Math.min((W - 2 * M) / img.width, bh / img.height), w = img.width * sc, h = img.height * sc;
        tx(Z.dateMed(t.date) + ' - ' + (t.isNote ? 'Catatan: ' + (t.title || '') : d.nm(t) + ' ' + (t.type === 'in' ? '+' : '-') + rp(t.amount) + (t.note ? ' (' + t.note + ')' : '')), M, y, 9.5, FB); y -= 8; pg.drawImage(img, { x: M, y: y - h, width: w, height: h }); y -= h + 22; slot++; } } }
    doc.getPages().forEach((p, i, all) => p.drawText('Halaman ' + (i + 1) + ' / ' + all.length, { x: W - M - 60, y: 20, size: 8, font: F, color: GR }));
    return doc.save();
  }
  async function photoZip(d) { await Z.loadScript('jszip.min.js'); const zip = new JSZip(); let n = 0; for (const t of d.txs) for (const id of t.photos) { const b = await PH.get(id); if (b) { zip.file(t.date + '_' + fname(d.nm(t)) + '_' + t.amount + '_' + (++n) + '.jpg', b); } } if (!n) throw new Error('Tidak ada foto pada periode ini.'); return zip.generateAsync({ type: 'blob' }); }

  /* ---------- sheet ekspor ---------- */
  A['b-export'] = function () {
    const b = Z.book(), key = Z.ui.bmonth, months = [...new Set(b.tx.map((t) => Z.monthKey(t.date)).concat([key]))].sort().reverse();
    Z.openSheet(Z.sheetHead('Ekspor laporan', esc(b.emoji + ' ' + b.name)) + '<form class="form" id="xf"><div class="field"><label>Periode</label><select class="inp" id="x-p"><option value="m">Bulan: ' + Z.monthLabel(key) + '</option>' + months.filter((m) => m !== key).map((m) => '<option value="' + m + '">' + Z.monthLabel(m) + '</option>').join('') + '<option value="all">Semua waktu</option><option value="r">Rentang tanggal…</option></select></div><div class="grid2" id="x-r" style="display:none"><div class="field"><label>Dari</label><input class="inp" id="x-f" type="date" value="' + key + '-01"></div><div class="field"><label>Sampai</label><input class="inp" id="x-t" type="date" value="' + Z.todayISO() + '"></div></div>' +
      '<div class="field"><label>Isi laporan</label><div class="chips">' + [['ringkas', 'Ringkasan & alokasi'], ['masuk', 'Pemasukan'], ['keluar', 'Pengeluaran'], ['catatan', 'Catatan']].map(([k, l]) => '<label class="chip on" style="cursor:pointer"><input type="checkbox" data-sec="' + k + '" checked style="display:none">' + l + '</label>').join('') + '</div></div>' +
      '<div class="field"><label>Format</label><select class="inp" id="x-fm"><option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF</option><option value="pdff">PDF + lampiran foto bukti</option><option value="zip">ZIP foto bukti saja</option></select></div><div class="s-foot"><button type="button" class="btn" data-act="close-sheet">Batal</button><button class="btn pri" type="submit" id="x-go">' + icon('download') + 'Buat laporan</button></div></form>', { onMount(sh) {
      $('x-p', sh).onchange = () => { $('x-r', sh).style.display = $('x-p', sh).value === 'r' ? '' : 'none'; };
      sh.addEventListener('change', (e) => { const c = e.target.closest('[data-sec]'); if (c) c.parentElement.classList.toggle('on', c.checked); });
      $('xf', sh).addEventListener('submit', async (e) => { e.preventDefault(); const p = $('x-p', sh).value, o = { sec: {} }; Z.$$('[data-sec]', sh).forEach((c) => { o.sec[c.dataset.sec] = c.checked; });
        if (p === 'all') { o.from = '0000-01-01'; o.to = '9999-12-31'; o.label = 'Semua waktu'; } else if (p === 'r') { o.from = $('x-f', sh).value; o.to = $('x-t', sh).value; o.label = Z.dateMed(o.from) + ' s.d. ' + Z.dateMed(o.to); if (!o.from || !o.to || o.from > o.to) return Z.toast('Rentang tanggal tidak valid', 'warn'); } else { const k = p === 'm' ? key : p; o.from = k + '-01'; o.to = k + '-31'; o.label = Z.monthLabel(k); }
        const btn = $('x-go', sh); btn.disabled = true; btn.textContent = 'Membuat…'; const fm = $('x-fm', sh).value;
        try { const d = data(b, o), base = 'Laporan-' + fname(b.name) + '-' + fname(o.label);
          if (fm === 'xlsx') Z.download(await xlsx(sheetsOf(d)), base + '.xlsx'); else if (fm === 'zip') Z.download(await photoZip(d), 'Foto-bukti-' + fname(b.name) + '-' + fname(o.label) + '.zip'); else Z.download(new Blob([await pdf(d, fm === 'pdff')], { type: 'application/pdf' }), base + '.pdf');
          Z.closeSheet(true); Z.toast('Laporan berhasil dibuat'); } catch (er) { btn.disabled = false; btn.textContent = 'Buat laporan'; Z.toast(er.message || 'Gagal membuat laporan', 'warn'); } }); } });
  };
  Z.bookReport = { data, xlsx, sheetsOf, pdf };

  /* ---------- arsip & hemat memori ---------- */
  A['b-archive'] = function () {
    const b = Z.book(), last = Z.addMonths(Z.monthKey(Z.todayISO()), -1), ms = [0, 1, 2, 3, 4, 5].map((i) => Z.addMonths(last, -i)), nPh = b.tx.reduce((s, t) => s + t.photos.length, 0);
    Z.openSheet(Z.sheetHead('Arsip & hemat memori', 'Unduh arsip dulu, baru ruang di HP dibersihkan') + '<div class="form"><div class="field"><label>Arsipkan sampai bulan</label><select class="inp" id="ar-m">' + ms.map((m) => '<option value="' + m + '">' + Z.monthLabel(m) + '</option>').join('') + '</select></div><div class="field"><label>Setelah arsip diunduh</label><select class="inp" id="ar-k"><option value="foto">Hapus foto saja (transaksi tetap ada)</option><option value="semua">Hapus foto + transaksi lama (saldo tetap sama)</option></select></div><div class="callout">' + icon('info') + '<div>ZIP arsip berisi laporan Excel + PDF + semua foto yang akan dihapus. <b>Simpan ZIP-nya baik-baik</b>, foto yang sudah dihapus tidak bisa dikembalikan ke aplikasi. Foto di ruang ini sekarang: ' + nPh + '.</div></div><div class="s-foot"><button class="btn" data-act="close-sheet">Batal</button><button class="btn pri" id="ar-go">' + icon('download') + 'Unduh arsip & bersihkan</button></div></div>', { onMount(sh) {
      $('ar-go', sh).onclick = async () => { const btn = $('ar-go', sh); btn.disabled = true; btn.textContent = 'Menyiapkan arsip…'; const mk = $('ar-m', sh).value, mode = $('ar-k', sh).value;
        try { await Z.loadScript('jszip.min.js'); const o = { from: '0000-01-01', to: mk + '-31', label: 'Sampai ' + Z.monthLabel(mk), sec: { ringkas: true, masuk: true, keluar: true, catatan: true } }, d = data(b, o), zip = new JSZip();
          zip.file('Laporan-' + fname(b.name) + '.xlsx', await xlsx(sheetsOf(d))); zip.file('Laporan-' + fname(b.name) + '-foto.pdf', await pdf(d, true));
          zip.file('data-ruang.json', JSON.stringify({ app: 'zero-to-one-ruang', exportedAt: new Date().toISOString(), upto: mk, book: Object.assign({}, b, { tx: d.txs, notes: d.notes }) }, null, 1));
          let n = 0; for (const t of d.txs.concat(d.notes)) for (const id of t.photos || []) { const bl = await PH.get(id); if (bl) { n++; zip.file('foto/' + id + '.jpg', bl); } }
          const blob = await zip.generateAsync({ type: 'blob' }); Z.download(blob, 'Arsip-' + fname(b.name) + '-' + mk + '.zip');
          Z.snapshotNow(); const before = Z.bookSaldo(b);
          const delIds = []; for (const t of d.txs.concat(d.notes)) { (t.photos || []).forEach((id) => delIds.push(id)); if (t.photos && t.photos.length) { t.photos = []; t.arch = true; } }
          if (mode === 'semua') { const ids = new Set(d.txs.map((t) => t.id)), nIds = new Set(d.notes.map((t) => t.id)); b.saldoAwal = num(b.saldoAwal) + d.agg.net; b.tx = b.tx.filter((t) => !ids.has(t.id)); b.notes = b.notes.filter((t) => !nIds.has(t.id)); if (Math.round(Z.bookSaldo(b)) !== Math.round(before)) throw new Error('Saldo tidak cocok'); }
          Z.save(); for (const id of delIds) await PH.del(id); Z.closeSheet(true); Z.toast('Arsip diunduh (' + n + ' foto) dan ruang dibersihkan'); Z.app.render(); } catch (er) { btn.disabled = false; btn.textContent = 'Coba lagi'; Z.toast(er.message || 'Arsip gagal — tidak ada yang dihapus', 'warn'); Z.reloadFromStorage(); } }; } });
  };

  /* ---------- cadangan lengkap (data + foto) ---------- */
  Z.exportFull = async function () {
    await Z.loadScript('jszip.min.js'); const zip = new JSZip(); zip.file('data.json', JSON.stringify(Z.backupPayload(), null, 1)); let n = 0;
    for (const b of Z.state.books) for (const t of b.tx.concat(b.notes)) for (const id of t.photos || []) { const bl = await PH.get(id); if (bl) { zip.file('foto/' + id + '.jpg', bl); n++; } }
    Z.download(await zip.generateAsync({ type: 'blob' }), 'Cadangan-Lengkap-Zero-To-One-' + Z.todayISO() + '.zip'); Z.state.settings.lastBackupAt = Z.todayISO(); Z.save(); return n;
  };
  Z.importZip = async function (file) {
    await Z.loadScript('jszip.min.js'); const zip = await JSZip.loadAsync(file), j = zip.file('data.json'); if (!j) throw new Error('Bukan cadangan lengkap Zero To One.');
    const text = await j.async('string'); Z.importBackup(text);
    const fs = zip.file(/^foto\/.+\.jpg$/); for (const f of fs) { const id = f.name.replace(/^foto\//, '').replace(/\.jpg$/, ''); await PH.put(new Blob([await f.async('arraybuffer')], { type: 'image/jpeg' }), id); }
  };
  A['backup-full'] = async () => { try { const n = await Z.exportFull(); Z.toast('Cadangan lengkap diunduh (' + n + ' foto)'); } catch (e) { Z.toast(e.message || 'Gagal', 'warn'); } };
})();
