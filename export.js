/* Zero To One — export Excel (.xlsx berformat) & PDF, sepenuhnya di browser (offline) */
(function () {
  'use strict';
  const Z = window.Z, { rp } = Z;
  const X = (Z.exporter = {});
  const ORANGE = 'F97316', INK = '111111', PEACH = 'FFF1E3', GREY = '6B6B75', LINE = 'E4E0DB';

  /* =========================================================
   *  DATA LAPORAN
   * ========================================================= */
  function buildData(opts) {
    const o = Z.overall(), per = opts.period, inP = (d) => per === 'all' || Z.monthKey(d) === per;
    const rows = o.rows.filter((r) => inP(r.date)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const exps = o.exps.filter((e) => inP(e.date)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const endKey = per === 'all' ? Z.monthKey(Z.todayISO()) : per;
    const months = Z.monthsBack(endKey, 12), aggs = months.map((k) => Z.monthAgg(k, o.rows, o.exps));
    const S = (a, f) => a.reduce((s, x) => s + f(x), 0);
    const sum = { count: rows.length, omzet: S(rows, (r) => r.price), donasi: S(rows, (r) => r.donasi), hpp: S(rows, (r) => r.modal), masuk: S(rows, (r) => r.paid), keluar: S(exps, (e) => e.amount) };
    sum.stok = S(exps.filter((e) => e.type === 'Stok'), (e) => e.amount); sum.opex = S(exps.filter((e) => e.type === 'Operasional'), (e) => e.amount); sum.prive = S(exps.filter((e) => e.type === 'Prive'), (e) => e.amount);
    sum.labaJual = sum.omzet - sum.hpp; sum.labaKotor = sum.labaJual + sum.donasi; sum.labaBersih = sum.labaKotor - sum.opex; sum.margin = sum.omzet + sum.donasi ? (sum.labaBersih / (sum.omzet + sum.donasi)) * 100 : 0;
    sum.saldo = per === 'all' ? o.saldo : Z.monthAgg(per, o.rows, o.exps).saldo; sum.modalAwal = o.modalAwal;
    const status = { Aktif: 0, 'Segera Habis': 0, Expired: 0 }; rows.forEach((r) => { if (status[r.status] != null) status[r.status]++; });
    const tipe = Z.BUYER_TYPES.map((t) => ({ label: t, n: rows.filter((r) => r.type === t).length, v: S(rows.filter((r) => r.type === t), (r) => r.price) }));
    const top = Z.byKey(rows, (r) => r.product, (r) => r.price).sort((a, b) => b.n - a.n || b.v - a.v).slice(0, 8);
    const byCat = Z.byKey(exps, (e) => e.cat, (e) => e.amount).sort((a, b) => b.v - a.v);
    const periodLabel = per === 'all' ? 'Semua data' : Z.monthLabel(per);
    return { o, rows, exps, months, aggs, sum, status, tipe, top, byCat, periodLabel, opts, pricelist: Z.state.pricelist.slice(), warn: Z.num(Z.state.settings.warnDays) || 3, printed: Z.dateLong(Z.todayISO()) };
  }
  const fetchBuf = async (url) => (await fetch(url)).arrayBuffer();
  const fname = (d, ext) => 'Laporan-Zero-To-One-' + (d.opts.period === 'all' ? 'Semua' : d.opts.period) + '-' + Z.todayISO() + '.' + ext;

  X.run = async function (fmt, opts) {
    const d = buildData(opts);
    if (fmt === 'pdf') { await Z.loadScript('pdf-lib.min.js'); const bytes = await makePdf(d); Z.download(new Blob([bytes], { type: 'application/pdf' }), fname(d, 'pdf')); }
    else { await Z.loadScript('jszip.min.js'); const blob = await makeXlsx(d); Z.download(blob, fname(d, 'xlsx')); }
  };

  /* =========================================================
   *  XLSX
   * ========================================================= */
  const colL = (n) => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  const xesc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const serial = (iso) => Z.dayNum(iso) + 25569;

  function StyleBook() {
    const fonts = ['<font><sz val="11"/><color rgb="FF' + INK + '"/><name val="Calibri"/><family val="2"/></font>'];
    const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
    const borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
    const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
    const nf = {}; let nfNext = 164; const cache = {};
    const FMT = { rp: '"Rp"#,##0;-"Rp"#,##0;"–"', rp0: '"Rp"#,##0;-"Rp"#,##0;"Rp"0', date: 'dd mmm yyyy', int: '#,##0', pct: '0.0%', text: '@' };
    const idx = (list, xml) => { let i = list.indexOf(xml); if (i < 0) { list.push(xml); i = list.length - 1; } return i; };
    const side = (n, st, c) => (st ? '<' + n + ' style="' + st + '"><color rgb="FF' + c + '"/></' + n + '>' : '<' + n + '/>');
    const bd = (k) => {
      if (!k) return 0;
      const map = { all: ['thin', LINE, 'thin', LINE, 'thin', LINE, 'thin', LINE], b: [0, 0, 0, 0, 0, 0, 'thin', LINE], tot: [0, 0, 0, 0, 'medium', INK, 0, 0], ob: [0, 0, 0, 0, 0, 0, 'medium', ORANGE], white: ['medium', 'FFFFFF', 'medium', 'FFFFFF', 'medium', 'FFFFFF', 'medium', 'FFFFFF'] }[k];
      return idx(borders, '<border>' + side('left', map[0], map[1]) + side('right', map[2], map[3]) + side('top', map[4], map[5]) + side('bottom', map[6], map[7]) + '<diagonal/></border>');
    };
    this.get = (sp) => {
      sp = sp || {}; const key = JSON.stringify(sp); if (cache[key] != null) return cache[key];
      const f = idx(fonts, '<font>' + (sp.b ? '<b/>' : '') + (sp.i ? '<i/>' : '') + '<sz val="' + (sp.sz || 11) + '"/><color rgb="FF' + (sp.color || INK) + '"/><name val="Calibri"/><family val="2"/></font>');
      const fl = sp.bg ? idx(fills, '<fill><patternFill patternType="solid"><fgColor rgb="FF' + sp.bg + '"/><bgColor indexed="64"/></patternFill></fill>') : 0;
      let nid = 0; if (sp.fmt) { const code = FMT[sp.fmt] || sp.fmt; if (!nf[code]) nf[code] = nfNext++; nid = nf[code]; }
      const al = '<alignment' + (sp.h ? ' horizontal="' + sp.h + '"' : '') + ' vertical="' + (sp.v || 'center') + '"' + (sp.wrap ? ' wrapText="1"' : '') + (sp.ind ? ' indent="' + sp.ind + '"' : '') + '/>';
      xfs.push('<xf numFmtId="' + nid + '" fontId="' + f + '" fillId="' + fl + '" borderId="' + bd(sp.bd) + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">' + al + '</xf>');
      return (cache[key] = xfs.length - 1);
    };
    this.xml = () =>
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      (Object.keys(nf).length ? '<numFmts count="' + Object.keys(nf).length + '">' + Object.entries(nf).map(([c, i]) => '<numFmt numFmtId="' + i + '" formatCode="' + xesc(c) + '"/>').join('') + '</numFmts>' : '') +
      '<fonts count="' + fonts.length + '">' + fonts.join('') + '</fonts><fills count="' + fills.length + '">' + fills.join('') + '</fills><borders count="' + borders.length + '">' + borders.join('') + '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + xfs.length + '">' + xfs.join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '<dxfs count="3"><dxf><font><b/><color rgb="FFC2410C"/></font><fill><patternFill><bgColor rgb="FFFFE3CC"/></patternFill></fill></dxf><dxf><font><b/><color rgb="FFFFFFFF"/></font><fill><patternFill><bgColor rgb="FF111111"/></patternFill></fill></dxf><dxf><font><color rgb="FF555555"/></font><fill><patternFill><bgColor rgb="FFE6E6E8"/></patternFill></fill></dxf></dxfs></styleSheet>';
  }

  function Sheet(name, tab) {
    this.name = name; this.tab = tab || ORANGE; this.cells = new Map(); this.rowH = {}; this.merges = []; this.cols = []; this.cf = []; this.freeze = null; this.filter = null; this.drawing = false; this.landscape = true;
    this.set = (r, c, v, s, f) => { this.cells.set(r * 1000 + c, { r, c, v, s, f }); };
    this.fill = (r1, c1, r2, c2, s) => { for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) if (!this.cells.has(r * 1000 + c)) this.set(r, c, null, s); };
    this.merge = (r1, c1, r2, c2, s) => { if (s != null) this.fill(r1, c1, r2, c2, s); this.merges.push(colL(c1) + r1 + ':' + colL(c2) + r2); };
    this.xml = () => {
      const byRow = new Map(); let maxR = 1, maxC = 1;
      this.cells.forEach((c) => { if (!byRow.has(c.r)) byRow.set(c.r, []); byRow.get(c.r).push(c); maxR = Math.max(maxR, c.r); maxC = Math.max(maxC, c.c); });
      Object.keys(this.rowH).forEach((r) => { if (!byRow.has(+r)) byRow.set(+r, []); maxR = Math.max(maxR, +r); });
      let sd = '';
      Array.from(byRow.keys()).sort((a, b) => a - b).forEach((r) => {
        const cs = byRow.get(r).sort((a, b) => a.c - b.c);
        sd += '<row r="' + r + '"' + (this.rowH[r] ? ' ht="' + this.rowH[r] + '" customHeight="1"' : '') + '>' + cs.map((c) => {
          const ref = colL(c.c) + r, s = c.s != null ? ' s="' + c.s + '"' : ''; let v = c.v;
          if (v && typeof v === 'object' && v.date) v = serial(v.date);
          if (c.f) return typeof v === 'string' ? '<c r="' + ref + '"' + s + ' t="str"><f>' + xesc(c.f) + '</f><v>' + xesc(v) + '</v></c>' : '<c r="' + ref + '"' + s + '><f>' + xesc(c.f) + '</f><v>' + (Number.isFinite(v) ? v : 0) + '</v></c>';
          if (v === null || v === undefined || v === '') return '<c r="' + ref + '"' + s + '/>';
          if (typeof v === 'number') return '<c r="' + ref + '"' + s + '><v>' + (Number.isFinite(v) ? v : 0) + '</v></c>';
          return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + xesc(v) + '</t></is></c>';
        }).join('') + '</row>';
      });
      const pane = this.freeze ? '<pane' + (this.freeze.c > 1 ? ' xSplit="' + (this.freeze.c - 1) + '"' : '') + (this.freeze.r > 1 ? ' ySplit="' + (this.freeze.r - 1) + '"' : '') + ' topLeftCell="' + colL(this.freeze.c) + this.freeze.r + '" activePane="' + (this.freeze.c > 1 && this.freeze.r > 1 ? 'bottomRight' : this.freeze.r > 1 ? 'bottomLeft' : 'topRight') + '" state="frozen"/>' : '';
      return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheetPr><tabColor rgb="FF' + this.tab + '"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:' + colL(maxC) + maxR + '"/><sheetViews><sheetView showGridLines="0" workbookViewId="0">' + pane + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>' +
        '<cols>' + this.cols.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols><sheetData>' + sd + '</sheetData>' +
        (this.filter ? '<autoFilter ref="' + this.filter + '"/>' : '') + (this.merges.length ? '<mergeCells count="' + this.merges.length + '">' + this.merges.map((m) => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>' : '') +
        this.cf.map((x, i) => x.replace(/\{P\}/g, String(i + 1))).join('') + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="' + (this.landscape ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/>' + (this.drawing ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
    };
  }
  const statusCF = (range, first) => '<conditionalFormatting sqref="' + range + '"><cfRule type="cellIs" dxfId="0" priority="{P}1" operator="equal"><formula>"Aktif"</formula></cfRule><cfRule type="cellIs" dxfId="1" priority="{P}2" operator="equal"><formula>"Segera Habis"</formula></cfRule><cfRule type="cellIs" dxfId="2" priority="{P}3" operator="equal"><formula>"Expired"</formula></cfRule></conditionalFormatting>';
  const dataBarCF = (range) => '<conditionalFormatting sqref="' + range + '"><cfRule type="dataBar" priority="{P}9"><dataBar><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FFFF9A3C"/></dataBar></cfRule></conditionalFormatting>';

  async function makeXlsx(d) {
    const sb = new StyleBook(), st = (s) => sb.get(s), sec = (n) => d.opts.sections.includes(n), hide = d.opts.hideCost;
    const sheets = [];
    const banner = (sh, title, sub, lastCol, withLogo) => {
      const k = st({ bg: INK }), c0 = withLogo ? 2 : 1;
      sh.fill(1, 1, 3, lastCol, k); sh.rowH[1] = 14; sh.rowH[2] = 30; sh.rowH[3] = 22;
      sh.set(2, c0, title, st({ bg: INK, color: 'FFFFFF', b: 1, sz: 20 })); sh.set(3, c0, sub, st({ bg: INK, color: 'FFA25B', sz: 11 }));
      sh.fill(4, 1, 4, lastCol, st({ bg: ORANGE })); sh.rowH[4] = 4; sh.rowH[5] = 10;
    };
    const head = (sh, r, c, labels, extra) => labels.forEach((l, i) => sh.set(r, c + i, l, st(Object.assign({ b: 1, color: 'FFFFFF', bg: INK, h: i === 0 && !(extra && extra.centerFirst) ? 'left' : 'center', wrap: 1, sz: 10.5 }, extra && extra.s))));
    const secTitle = (sh, r, c, c2, text) => { sh.merge(r, c, r, c2, st({ b: 1, sz: 13, bd: 'ob' })); sh.set(r, c, text, st({ b: 1, sz: 13, bd: 'ob' })); sh.rowH[r] = 24; };

    /* ---------- Ringkasan ---------- */
    if (sec('ringkasan')) {
      const sh = new Sheet('Ringkasan'); sh.drawing = true; sh.cols = [11, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14, 14];
      banner(sh, 'ZERO TO ONE  ·  Laporan Bisnis', 'Periode: ' + d.periodLabel + '   |   Dicetak ' + d.printed, 13, true);
      const tiles = [['Saldo Kas', d.sum.saldo, 'Modal awal + masuk − keluar', true], ['Omzet', d.sum.omzet, d.sum.count + ' transaksi'], ['Laba Bersih', d.sum.labaBersih, 'Margin ' + Z.pct(d.sum.margin)], ['Garansi Aktif', d.status.Aktif + d.status['Segera Habis'], d.status['Segera Habis'] + ' segera habis · ' + d.status.Expired + ' expired']];
      tiles.forEach((t, i) => {
        const c = 2 + i * 3, hero = !!t[3], bg = hero ? ORANGE : PEACH, col = hero ? 'FFFFFF' : INK;
        sh.merge(6, c, 6, c + 2, st({ bg, bd: 'white' })); sh.merge(7, c, 7, c + 2, st({ bg, bd: 'white' })); sh.merge(8, c, 8, c + 2, st({ bg, bd: 'white' }));
        sh.set(6, c, t[0], st({ bg, bd: 'white', color: hero ? 'FFFFFF' : GREY, b: 1, sz: 10.5, h: 'left', ind: 1 }));
        sh.set(7, c, t[1], st({ bg, bd: 'white', color: col, b: 1, sz: 22, h: 'left', ind: 1, fmt: i < 3 ? 'rp0' : 'int' }));
        sh.set(8, c, t[2], st({ bg, bd: 'white', color: hero ? 'FFF3E8' : GREY, sz: 9.5, h: 'left', ind: 1 }));
      });
      sh.rowH[6] = 22; sh.rowH[7] = 38; sh.rowH[8] = 20;
      let r = 10; secTitle(sh, r, 2, 11, 'Rekap per Bulan (12 bulan terakhir)'); r++;
      head(sh, r, 2, ['Bulan', 'Trx', 'Omzet', 'Donasi', 'Modal (HPP)', 'Biaya Ops', 'Laba Bersih', 'Uang Masuk', 'Pengeluaran', 'Saldo Akhir']); sh.rowH[r] = 26;
      const r0 = r + 1;
      d.aggs.forEach((a, i) => {
        r++; const z = i % 2 ? 'FAF7F4' : 'FFFFFF', base = { bg: z, bd: 'b' };
        sh.set(r, 2, Z.monthLabel(a.key), st(Object.assign({ b: 1 }, base))); sh.set(r, 3, a.count, st(Object.assign({ fmt: 'int', h: 'center' }, base)));
        [[4, a.omzet], [5, a.donasi], [6, a.hpp], [7, a.opex]].forEach(([c, v]) => sh.set(r, c, v, st(Object.assign({ fmt: 'rp' }, base))));
        sh.set(r, 8, a.laba, st(Object.assign({ fmt: 'rp', b: 1, color: 'C2410C' }, base)), 'D' + r + '+E' + r + '-F' + r + '-G' + r);
        sh.set(r, 9, a.masuk, st(Object.assign({ fmt: 'rp' }, base))); sh.set(r, 10, a.keluar, st(Object.assign({ fmt: 'rp' }, base))); sh.set(r, 11, a.saldo, st(Object.assign({ fmt: 'rp', b: 1 }, base)));
      });
      const r1 = r; r++;
      const tot = { b: 1, bd: 'tot', bg: PEACH }; sh.set(r, 2, 'Total', st(tot));
      [3, 4, 5, 6, 7, 8, 9, 10].forEach((c) => { const v = c === 3 ? d.aggs.reduce((s, a) => s + a.count, 0) : [0, 0, 0, d.aggs, d.aggs, d.aggs, d.aggs, d.aggs, d.aggs][c] ? 0 : 0; });
      const totals = { 3: d.aggs.reduce((s, a) => s + a.count, 0), 4: d.aggs.reduce((s, a) => s + a.omzet, 0), 5: d.aggs.reduce((s, a) => s + a.donasi, 0), 6: d.aggs.reduce((s, a) => s + a.hpp, 0), 7: d.aggs.reduce((s, a) => s + a.opex, 0), 8: d.aggs.reduce((s, a) => s + a.laba, 0), 9: d.aggs.reduce((s, a) => s + a.masuk, 0), 10: d.aggs.reduce((s, a) => s + a.keluar, 0) };
      Object.keys(totals).forEach((c) => sh.set(r, +c, totals[c], st(Object.assign({ fmt: +c === 3 ? 'int' : 'rp', h: +c === 3 ? 'center' : undefined }, tot)), 'SUM(' + colL(+c) + r0 + ':' + colL(+c) + r1 + ')'));
      sh.set(r, 11, null, st(tot)); sh.cf.push(dataBarCF('D' + r0 + ':D' + r1));
      r += 2; secTitle(sh, r, 2, 5, 'Status Garansi'); secTitle(sh, r, 7, 11, 'Omzet per Tipe Pembeli'); r++;
      head(sh, r, 2, ['Status', 'Jumlah', '%']); head(sh, r, 7, ['Tipe', 'Trx', 'Omzet', '% omzet']); const rs = r;
      ['Aktif', 'Segera Habis', 'Expired'].forEach((s, i) => { r++; sh.set(r, 2, s, st({ b: 1, bd: 'b' })); sh.set(r, 3, d.status[s], st({ fmt: 'int', h: 'center', bd: 'b' })); sh.set(r, 4, d.sum.count ? d.status[s] / d.sum.count : 0, st({ fmt: 'pct', h: 'center', bd: 'b' })); });
      sh.cf.push(statusCF('B' + (rs + 1) + ':B' + (rs + 3)));
      r = rs; d.tipe.forEach((t) => { r++; sh.set(r, 7, t.label, st({ b: 1, bd: 'b' })); sh.set(r, 8, t.n, st({ fmt: 'int', h: 'center', bd: 'b' })); sh.set(r, 9, t.v, st({ fmt: 'rp', bd: 'b' })); sh.set(r, 10, d.sum.omzet ? t.v / d.sum.omzet : 0, st({ fmt: 'pct', h: 'center', bd: 'b' })); sh.set(r, 11, null, st({ bd: 'b' })); });
      r = rs + 5; secTitle(sh, r, 2, 11, 'Produk Terlaris'); r++;
      head(sh, r, 2, ['#', 'Produk', '', '', '', 'Terjual', 'Omzet']); sh.merge(r, 3, r, 6, st({ b: 1, color: 'FFFFFF', bg: INK }));
      d.top.forEach((t, i) => { r++; sh.merge(r, 3, r, 6, st({ bd: 'b' })); sh.set(r, 2, i + 1, st({ h: 'center', bd: 'b', b: 1 })); sh.set(r, 3, t.key, st({ bd: 'b' })); sh.set(r, 7, t.n, st({ fmt: 'int', h: 'center', bd: 'b' })); sh.set(r, 8, t.v, st({ fmt: 'rp', bd: 'b' })); });
      if (!d.top.length) { r++; sh.set(r, 2, 'Belum ada transaksi pada periode ini.', st({ color: GREY, i: 1 })); }
      sheets.push(sh);
    }

    /* ---------- Keuangan ---------- */
    if (sec('keuangan')) {
      const sh = new Sheet('Keuangan'); sh.cols = [2, 40, 20, 46]; sh.landscape = false;
      banner(sh, 'Keuangan & Saldo Kas', 'Periode: ' + d.periodLabel, 4, false);
      const kvr = (r, label, v, note, o) => { o = o || {}; sh.set(r, 2, label, st({ bd: 'b', b: o.b, ind: o.ind, bg: o.bg, sz: o.sz })); sh.set(r, 3, v, st({ fmt: 'rp0', bd: 'b', b: o.b, bg: o.bg, sz: o.sz, color: o.color }), o.f); sh.set(r, 4, note || '', st({ bd: 'b', color: GREY, sz: 10, bg: o.bg })); };
      let r = 6; secTitle(sh, r, 2, 4, 'Saldo Kas'); r++; const R = {};
      kvr(r, 'Modal awal', d.sum.modalAwal, 'Dari Pengaturan'); R.mod = r++;
      kvr(r, 'Uang masuk (dibayar)', d.sum.masuk, 'Omzet + donasi yang diterima'); R.in = r++;
      kvr(r, 'Omzet penjualan', d.sum.omzet, '', { ind: 2 }); R.om = r++; kvr(r, 'Donasi (kelebihan bayar)', d.sum.donasi, '', { ind: 2 }); R.dn = r++;
      kvr(r, 'Total pengeluaran', d.sum.keluar, 'Semua yang dicatat di Pengeluaran'); R.out = r++;
      kvr(r, 'Beli stok / modal vendor', d.sum.stok, '', { ind: 2 }); kvr(r + 1, 'Operasional', d.sum.opex, '', { ind: 2 }); kvr(r + 2, 'Prive (tarik pribadi)', d.sum.prive, '', { ind: 2 }); r += 3;
      kvr(r, d.opts.period === 'all' ? 'SALDO KAS SEKARANG' : 'SALDO KAS AKHIR BULAN', d.sum.saldo, d.opts.period === 'all' ? 'Modal awal + masuk − keluar' : 'Dihitung sampai akhir bulan terpilih', { b: 1, bg: PEACH, sz: 12, color: 'C2410C' });
      if (d.opts.period === 'all') sh.set(r, 3, d.sum.saldo, st({ fmt: 'rp0', bd: 'b', b: 1, bg: PEACH, sz: 12, color: 'C2410C' }), 'C' + R.mod + '+C' + R.in + '-C' + R.out);
      r += 2; secTitle(sh, r, 2, 4, 'Laba'); r++; const L = {};
      kvr(r, 'Omzet penjualan', d.sum.omzet); L.o = r++; kvr(r, 'Modal produk terjual (HPP)', d.sum.hpp, 'Harga modal vendor'); L.h = r++;
      kvr(r, 'Laba penjualan', d.sum.labaJual, 'Omzet − HPP', { b: 1, f: 'C' + L.o + '-C' + L.h }); L.j = r++; kvr(r, 'Profit donasi', d.sum.donasi); L.d = r++;
      kvr(r, 'Laba kotor', d.sum.labaKotor, '', { b: 1, f: 'C' + L.j + '+C' + L.d }); L.k = r++; kvr(r, 'Pengeluaran operasional', d.sum.opex, 'Stok & prive tidak mengurangi laba'); L.p = r++;
      kvr(r, 'LABA BERSIH', d.sum.labaBersih, 'Margin ' + Z.pct(d.sum.margin) + ' dari omzet + donasi', { b: 1, bg: PEACH, sz: 12, color: 'C2410C', f: 'C' + L.k + '-C' + L.p });
      r += 2; secTitle(sh, r, 2, 4, 'Pengeluaran per Kategori'); r++; head(sh, r, 2, ['Kategori', 'Jumlah', 'Jenis']); const c0 = r + 1;
      d.byCat.forEach((c) => { r++; sh.set(r, 2, c.key, st({ bd: 'b' })); sh.set(r, 3, c.v, st({ fmt: 'rp', bd: 'b' })); sh.set(r, 4, Z.catType(c.key), st({ bd: 'b', color: GREY })); });
      if (d.byCat.length) { r++; sh.set(r, 2, 'Total', st({ b: 1, bd: 'tot', bg: PEACH })); sh.set(r, 3, d.sum.keluar, st({ b: 1, bd: 'tot', bg: PEACH, fmt: 'rp' }), 'SUM(C' + c0 + ':C' + (r - 1) + ')'); sh.set(r, 4, null, st({ bd: 'tot', bg: PEACH })); }
      sheets.push(sh);
    }

    /* ---------- Jurnal ---------- */
    if (sec('jurnal')) {
      const sh = new Sheet('Jurnal', INK); const labels = ['No', 'Tanggal', 'Nama Pembeli', 'No. HP', 'Tipe', 'Email', 'Produk', 'Supplier'].concat(hide ? [] : ['Harga Modal']).concat(['Harga Jual', 'Dibayar', 'Donasi']).concat(hide ? [] : ['Laba']).concat(['Tgl Expired', 'Sisa Hari', 'Status']);
      const widths = { No: 5, Tanggal: 13, 'Nama Pembeli': 20, 'No. HP': 16, Tipe: 14, Email: 28, Produk: 34, Supplier: 15, 'Harga Modal': 14, 'Harga Jual': 14, Dibayar: 14, Donasi: 13, Laba: 14, 'Tgl Expired': 13, 'Sisa Hari': 10, Status: 14 };
      sh.cols = labels.map((l) => widths[l]); const n = labels.length; banner(sh, 'Jurnal Pembelian', 'Periode: ' + d.periodLabel + '   |   ' + d.rows.length + ' transaksi', n, false);
      const HR = 6; head(sh, HR, 1, labels, { centerFirst: true }); sh.rowH[HR] = 28; const colOf = (l) => labels.indexOf(l) + 1, L = (l) => colL(colOf(l));
      d.rows.forEach((x, i) => {
        const r = HR + 1 + i, z = i % 2 ? 'FAF7F4' : 'FFFFFF', b = { bg: z, bd: 'b' }, num = Z.state.journal.findIndex((q) => q.id === x.id) + 1;
        const put = (l, v, s, f) => sh.set(r, colOf(l), v, st(Object.assign({}, b, s)), f);
        put('No', num, { h: 'center', color: GREY }); put('Tanggal', { date: x.date }, { fmt: 'date', h: 'center' }); put('Nama Pembeli', x.name, { b: 1 }); put('No. HP', Z.phoneShow(x.phone), { h: 'center' }); put('Tipe', x.type, { sz: 10 }); put('Email', x.email, { sz: 10, color: GREY }); put('Produk', x.product); put('Supplier', x.supplier, { sz: 10 });
        if (!hide) put('Harga Modal', x.modal, { fmt: 'rp' });
        put('Harga Jual', x.price, { fmt: 'rp' }); put('Dibayar', x.paid, { fmt: 'rp' }); put('Donasi', x.donasi, { fmt: 'rp' }, 'MAX(0,' + L('Dibayar') + r + '-' + L('Harga Jual') + r + ')');
        if (!hide) put('Laba', x.laba, { fmt: 'rp', b: 1, color: 'C2410C' }, L('Harga Jual') + r + '-' + L('Harga Modal') + r);
        put('Tgl Expired', x.expiry ? { date: x.expiry } : '', { fmt: 'date', h: 'center' }); put('Sisa Hari', x.sisa == null ? '' : x.sisa, { fmt: 'int', h: 'center' }, x.expiry ? L('Tgl Expired') + r + '-TODAY()' : null);
        put('Status', x.status, { h: 'center', b: 1 }, x.expiry ? 'IF(' + L('Sisa Hari') + r + '<=0,"Expired",IF(' + L('Sisa Hari') + r + '<=' + d.warn + ',"Segera Habis","Aktif"))' : null);
      });
      const last = HR + d.rows.length; sh.freeze = { r: HR + 1, c: 4 };
      if (d.rows.length) {
        sh.filter = 'A' + HR + ':' + colL(n) + last; const tr = last + 1, tt = { b: 1, bd: 'tot', bg: PEACH }; sh.fill(tr, 1, tr, n, st(tt)); sh.set(tr, 3, 'Total', st(tt));
        (hide ? ['Harga Jual', 'Dibayar', 'Donasi'] : ['Harga Modal', 'Harga Jual', 'Dibayar', 'Donasi', 'Laba']).forEach((l) => { const key = { 'Harga Modal': 'modal', 'Harga Jual': 'price', Dibayar: 'paid', Donasi: 'donasi', Laba: 'laba' }[l]; sh.set(tr, colOf(l), d.rows.reduce((s, x) => s + x[key], 0), st(Object.assign({ fmt: 'rp' }, tt)), 'SUM(' + L(l) + (HR + 1) + ':' + L(l) + last + ')'); });
        sh.cf.push(statusCF(L('Status') + (HR + 1) + ':' + L('Status') + last));
      } else sh.set(HR + 1, 1, 'Tidak ada transaksi pada periode ini.', st({ color: GREY, i: 1 }));
      sheets.push(sh);
    }

    /* ---------- Garansi ---------- */
    if (sec('garansi')) {
      const sh = new Sheet('Garansi', '111111'); sh.cols = [5, 22, 16, 36, 14, 11, 15, 15]; banner(sh, 'Status Garansi & Pengingat', 'Urut dari yang paling dekat expired   |   Dicetak ' + d.printed, 8, false);
      head(sh, 6, 1, ['No', 'Nama Pembeli', 'No. HP', 'Produk', 'Tgl Expired', 'Sisa Hari', 'Status', 'Terakhir diingatkan'], { centerFirst: true }); sh.rowH[6] = 28;
      const list = d.rows.filter((x) => x.expiry).sort((a, b) => a.sisa - b.sisa);
      list.forEach((x, i) => { const r = 7 + i, b = { bd: 'b', bg: i % 2 ? 'FAF7F4' : 'FFFFFF' }; sh.set(r, 1, i + 1, st(Object.assign({ h: 'center', color: GREY }, b))); sh.set(r, 2, x.name, st(Object.assign({ b: 1 }, b))); sh.set(r, 3, Z.phoneShow(x.phone), st(Object.assign({ h: 'center' }, b))); sh.set(r, 4, x.product, st(b)); sh.set(r, 5, { date: x.expiry }, st(Object.assign({ fmt: 'date', h: 'center' }, b))); sh.set(r, 6, x.sisa, st(Object.assign({ fmt: 'int', h: 'center' }, b)), 'E' + r + '-TODAY()'); sh.set(r, 7, x.status, st(Object.assign({ h: 'center', b: 1 }, b)), 'IF(F' + r + '<=0,"Expired",IF(F' + r + '<=' + d.warn + ',"Segera Habis","Aktif"))'); sh.set(r, 8, x.remindedAt ? { date: x.remindedAt } : '', st(Object.assign({ fmt: 'date', h: 'center', color: GREY }, b))); });
      if (list.length) { sh.cf.push(statusCF('G7:G' + (6 + list.length))); sh.filter = 'A6:H' + (6 + list.length); sh.freeze = { r: 7, c: 3 }; } else sh.set(7, 1, 'Tidak ada data garansi pada periode ini.', st({ color: GREY, i: 1 }));
      sheets.push(sh);
    }

    /* ---------- Pricelist ---------- */
    if (sec('pricelist')) {
      const sh = new Sheet('Pricelist', ORANGE); const labels = ['No', 'Produk & Durasi', 'Hari'].concat(hide ? [] : ['Vendor', 'Modal']).concat(['Reseller', 'End-User', 'Reseller VIP']).concat(hide ? [] : ['Margin Reseller', 'Margin End-User', 'Margin %']);
      sh.cols = labels.map((l) => ({ No: 5, 'Produk & Durasi': 44, Hari: 8, Vendor: 16, Modal: 14, Reseller: 15, 'End-User': 15, 'Reseller VIP': 15, 'Margin Reseller': 16, 'Margin End-User': 16, 'Margin %': 11 }[l])); const n = labels.length;
      banner(sh, 'Master Pricelist', 'Zero To One   |   Diperbarui ' + d.printed, n, false); head(sh, 6, 1, labels, { centerFirst: true }); sh.rowH[6] = 28; let r = 6, no = 0, last = null; const oc = (l) => labels.indexOf(l) + 1;
      d.pricelist.forEach((p) => {
        if (p.cat !== last) { last = p.cat; r++; sh.fill(r, 1, r, n, st({ bg: PEACH, b: 1, color: 'C2410C' })); sh.set(r, 1, null, st({ bg: PEACH })); sh.set(r, 2, p.cat, st({ bg: PEACH, b: 1, color: 'C2410C', sz: 11.5 })); sh.rowH[r] = 22; }
        r++; no++; const vip = p.vip != null && p.vip !== '' ? Z.num(p.vip) : Z.num(p.reseller), b = { bd: 'b' };
        sh.set(r, 1, no, st(Object.assign({ h: 'center', color: GREY }, b))); sh.set(r, 2, p.name, st(Object.assign({ b: 1 }, b))); sh.set(r, 3, p.days, st(Object.assign({ fmt: 'int', h: 'center' }, b)));
        if (!hide) sh.set(r, oc('Vendor'), p.vendor || '-', st(Object.assign({ h: 'center' }, b)));
        if (!hide) sh.set(r, oc('Modal'), Z.num(p.modal), st(Object.assign({ fmt: 'rp' }, b)));
        sh.set(r, oc('Reseller'), Z.num(p.reseller), st(Object.assign({ fmt: 'rp' }, b))); sh.set(r, oc('End-User'), Z.num(p.enduser), st(Object.assign({ fmt: 'rp', b: 1, color: 'C2410C' }, b))); sh.set(r, oc('Reseller VIP'), vip, st(Object.assign({ fmt: 'rp' }, b)));
        if (!hide) { const M = colL(oc('Modal')), Rs = colL(oc('Reseller')), E = colL(oc('End-User')); sh.set(r, oc('Margin Reseller'), Z.num(p.reseller) - Z.num(p.modal), st(Object.assign({ fmt: 'rp' }, b)), Rs + r + '-' + M + r); sh.set(r, oc('Margin End-User'), Z.num(p.enduser) - Z.num(p.modal), st(Object.assign({ fmt: 'rp' }, b)), E + r + '-' + M + r); sh.set(r, oc('Margin %'), Z.num(p.reseller) ? (Z.num(p.reseller) - Z.num(p.modal)) / Z.num(p.reseller) : 0, st(Object.assign({ fmt: 'pct', h: 'center' }, b)), 'IF(' + Rs + r + '=0,0,(' + Rs + r + '-' + M + r + ')/' + Rs + r + ')'); }
      });
      if (!d.pricelist.length) sh.set(7, 1, 'Pricelist masih kosong.', st({ color: GREY, i: 1 })); sh.freeze = { r: 7, c: 3 }; sheets.push(sh);
    }

    /* ---------- Pengeluaran ---------- */
    if (sec('pengeluaran')) {
      const sh = new Sheet('Pengeluaran', INK); sh.cols = [5, 13, 34, 28, 14, 30, 16]; banner(sh, 'Buku Pengeluaran', 'Periode: ' + d.periodLabel, 7, false);
      head(sh, 6, 1, ['No', 'Tanggal', 'Item / Keterangan', 'Kategori', 'Jenis', 'Peruntukan', 'Jumlah'], { centerFirst: true }); sh.rowH[6] = 28;
      d.exps.forEach((e, i) => { const r = 7 + i, b = { bd: 'b', bg: i % 2 ? 'FAF7F4' : 'FFFFFF' }; sh.set(r, 1, i + 1, st(Object.assign({ h: 'center', color: GREY }, b))); sh.set(r, 2, { date: e.date }, st(Object.assign({ fmt: 'date', h: 'center' }, b))); sh.set(r, 3, e.item, st(Object.assign({ b: 1 }, b))); sh.set(r, 4, e.cat, st(b)); sh.set(r, 5, e.type, st(Object.assign({ h: 'center', color: GREY }, b))); sh.set(r, 6, e.purpose, st(Object.assign({ color: GREY }, b))); sh.set(r, 7, e.amount, st(Object.assign({ fmt: 'rp', b: 1 }, b))); });
      if (d.exps.length) { const tr = 7 + d.exps.length, t = { b: 1, bd: 'tot', bg: PEACH }; sh.fill(tr, 1, tr, 7, st(t)); sh.set(tr, 3, 'Total', st(t)); sh.set(tr, 7, d.sum.keluar, st(Object.assign({ fmt: 'rp' }, t)), 'SUM(G7:G' + (tr - 1) + ')'); sh.filter = 'A6:G' + (tr - 1); } else sh.set(7, 1, 'Belum ada pengeluaran pada periode ini.', st({ color: GREY, i: 1 }));
      sh.freeze = { r: 7, c: 1 }; sheets.push(sh);
    }

    /* ---------- rakit ZIP ---------- */
    const zip = new JSZip(), logo = sheets.some((s) => s.drawing) ? await fetchBuf('logo-mark-dark.png') : null;
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' + sheets.map((s, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    zip.file('docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Laporan Zero To One</dc:title><dc:creator>Zero To One</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString() + '</dcterms:created></cp:coreProperties>');
    zip.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' + sheets.map((s, i) => '<sheet name="' + s.name + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
    zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((s, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    sheets.forEach((s, i) => {
      zip.file('xl/worksheets/sheet' + (i + 1) + '.xml', s.xml());
      if (s.drawing) {
        zip.file('xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>');
        const h = 64 * 9525, w = Math.round((h * 459) / 640);
        zip.file('xl/drawings/drawing1.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>190500</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>95250</xdr:rowOff></xdr:from><xdr:ext cx="' + w + '" cy="' + h + '"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="Logo Zero To One"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>');
        zip.file('xl/drawings/_rels/drawing1.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/></Relationships>');
        zip.file('xl/media/image1.png', logo);
      }
    });
    zip.file('xl/styles.xml', sb.xml());
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
  }

  /* =========================================================
   *  PDF
   * ========================================================= */
  const san = (s) => String(s == null ? '' : s).replace(/[^ -~ -ÿ–—‘’“”•…€™]/g, '').replace(/\s+/g, ' ').trim();

  async function makePdf(d) {
    const { PDFDocument, StandardFonts, rgb } = PDFLib, sec = (n) => d.opts.sections.includes(n), hide = d.opts.hideCost;
    const pdf = await PDFDocument.create(); pdf.setTitle('Laporan Zero To One - ' + d.periodLabel); pdf.setAuthor('Zero To One'); pdf.setCreator('Zero To One Dashboard');
    const F = await pdf.embedFont(StandardFonts.Helvetica), B = await pdf.embedFont(StandardFonts.HelveticaBold);
    const logoDark = await pdf.embedPng(await fetchBuf('logo-mark-dark.png'));
    const W = 842, H = 595, M = 32, CW = W - M * 2;
    const C = { ink: rgb(0.06, 0.06, 0.07), org: rgb(0.976, 0.451, 0.086), org2: rgb(1, 0.604, 0.235), peach: rgb(1, 0.945, 0.89), grey: rgb(0.42, 0.42, 0.46), line: rgb(0.89, 0.878, 0.86), zebra: rgb(0.98, 0.968, 0.957), white: rgb(1, 1, 1) };
    let page, y; // y = jarak dari atas halaman
    const rr = (w, h, r) => 'M' + r + ',0 H' + (w - r) + ' A' + r + ',' + r + ' 0 0 1 ' + w + ',' + r + ' V' + (h - r) + ' A' + r + ',' + r + ' 0 0 1 ' + (w - r) + ',' + h + ' H' + r + ' A' + r + ',' + r + ' 0 0 1 0,' + (h - r) + ' V' + r + ' A' + r + ',' + r + ' 0 0 1 ' + r + ',0 Z';
    const box = (x, top, w, h, color, r, border) => page.drawSvgPath(rr(w, h, r || 10), { x, y: H - top, color, borderColor: border, borderWidth: border ? 0.8 : 0 });
    const tw = (t, size, f) => (f || F).widthOfTextAtSize(t, size);
    const fit = (t, size, f, maxW) => { t = san(t); if (tw(t, size, f) <= maxW) return t; while (t.length > 1 && tw(t + '…', size, f) > maxW) t = t.slice(0, -1); return t.trim() + '…'; };
    const txt = (t, x, top, o) => { o = o || {}; const size = o.size || 9, f = o.bold ? B : F; t = o.maxW ? fit(t, size, f, o.maxW) : san(t); let px = x; if (o.align === 'right') px = x - tw(t, size, f); else if (o.align === 'center') px = x - tw(t, size, f) / 2; page.drawText(t, { x: px, y: H - top - size * 0.78, size, font: f, color: o.color || C.ink }); };
    const newPage = (first) => {
      page = pdf.addPage([W, H]);
      if (first) {
        page.drawRectangle({ x: 0, y: H - 86, width: W, height: 86, color: C.ink }); page.drawRectangle({ x: 0, y: H - 90, width: W, height: 4, color: C.org });
        const lh = 62, lw = (lh * 459) / 640; page.drawImage(logoDark, { x: M, y: H - 12 - lh - 4, width: lw, height: lh });
        txt('Laporan Bisnis Zero To One', M + lw + 16, 22, { size: 22, bold: 1, color: C.white }); txt('Periode: ' + d.periodLabel + '   |   Dicetak ' + d.printed, M + lw + 16, 52, { size: 10.5, color: C.org2 });
        y = 108;
      } else {
        page.drawRectangle({ x: 0, y: H - 34, width: W, height: 34, color: C.ink }); page.drawRectangle({ x: 0, y: H - 36, width: W, height: 2, color: C.org });
        page.drawImage(logoDark, { x: M, y: H - 29, width: 17, height: 24 }); txt('ZERO TO ONE', M + 26, 11, { size: 11, bold: 1, color: C.white }); txt(d.periodLabel, W - M, 12, { size: 9.5, align: 'right', color: C.org2 });
        y = 52;
      }
    };
    const need = (h) => { if (y + h > H - 36) { newPage(false); return true; } return false; };
    const title = (t) => { need(40); txt(t, M, y, { size: 13, bold: 1 }); page.drawRectangle({ x: M, y: H - y - 22, width: CW, height: 1.6, color: C.org }); y += 30; };

    const table = (cols, rows, o) => {
      o = o || {}; const rh = o.rh || 19, total = cols.reduce((s, c) => s + c.w, 0), k = CW / total; const xs = []; let ax = M; cols.forEach((c) => { xs.push(ax); ax += c.w * k; });
      const header = () => { page.drawRectangle({ x: M, y: H - y - 23, width: CW, height: 23, color: C.ink }); cols.forEach((c, i) => { const w = c.w * k; txt(c.label, c.align === 'right' ? xs[i] + w - 6 : c.align === 'center' ? xs[i] + w / 2 : xs[i] + 6, y + 6.5, { size: 8.3, bold: 1, color: C.white, align: c.align, maxW: w - 10 }); }); y += 23; };
      need(23 + rh * 2); header();
      rows.forEach((r, ri) => {
        if (y + rh > H - 36) { newPage(false); header(); }
        if (r._tot) { page.drawRectangle({ x: M, y: H - y - rh, width: CW, height: rh, color: C.peach }); page.drawRectangle({ x: M, y: H - y - 1, width: CW, height: 1.2, color: C.ink }); } else if (ri % 2) page.drawRectangle({ x: M, y: H - y - rh, width: CW, height: rh, color: C.zebra });
        cols.forEach((c, i) => { const w = c.w * k; let v = c.fn ? c.fn(r) : r[c.key]; const bold = c.bold || r._tot; const color = c.color ? c.color(r) : C.ink; txt(v == null ? '' : String(v), c.align === 'right' ? xs[i] + w - 6 : c.align === 'center' ? xs[i] + w / 2 : xs[i] + 6, y + (rh - 8.6) / 2, { size: 8.6, bold, color, align: c.align, maxW: w - 10 }); });
        y += rh;
      });
      if (!rows.length) { txt(o.empty || 'Tidak ada data.', M + 6, y + 6, { size: 9, color: C.grey }); y += rh; }
      y += 14;
    };
    const rpP = (n) => rp(n), rpD = (n) => (Z.num(n) === 0 ? '-' : rp(n));

    newPage(true);

    /* ---- Ringkasan ---- */
    if (sec('ringkasan')) {
      const tiles = [['Saldo Kas', rpP(d.sum.saldo), 'Modal awal + masuk - keluar', 1], ['Omzet', rpP(d.sum.omzet), d.sum.count + ' transaksi'], ['Laba Bersih', rpP(d.sum.labaBersih), 'Margin ' + Z.pct(d.sum.margin)], ['Garansi Aktif', String(d.status.Aktif + d.status['Segera Habis']), d.status['Segera Habis'] + ' segera habis | ' + d.status.Expired + ' expired']];
      const gap = 12, tw4 = (CW - gap * 3) / 4;
      tiles.forEach((t, i) => { const x = M + i * (tw4 + gap), hero = !!t[3]; box(x, y, tw4, 76, hero ? C.org : C.peach, 14); txt(t[0], x + 14, y + 12, { size: 9.5, bold: 1, color: hero ? C.white : C.grey }); txt(t[1], x + 14, y + 30, { size: 19, bold: 1, color: hero ? C.white : C.ink, maxW: tw4 - 24 }); txt(t[2], x + 14, y + 58, { size: 8.3, color: hero ? rgb(1, 0.95, 0.9) : C.grey, maxW: tw4 - 24 }); });
      y += 90;
      // grafik batang
      const cw = CW * 0.66, ch = 178; box(M, y, cw, ch, C.white, 14, C.line);
      txt('Omzet & Laba Bersih per Bulan', M + 16, y + 12, { size: 10.5, bold: 1 }); page.drawRectangle({ x: M + cw - 150, y: H - y - 22, width: 9, height: 9, color: C.org }); txt('Omzet', M + cw - 137, y + 13, { size: 8.5 }); page.drawRectangle({ x: M + cw - 90, y: H - y - 22, width: 9, height: 9, color: C.ink }); txt('Laba bersih', M + cw - 77, y + 13, { size: 8.5 });
      const ms = d.aggs.slice(-6), mx = Math.max(1, ...ms.map((a) => Math.max(a.omzet, a.laba))), ni = (() => { const p = Math.pow(10, Math.floor(Math.log10(mx))); const f = mx / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; })();
      const gx = M + 52, gw = cw - 70, gt = y + 36, gh = ch - 66;
      for (let i = 0; i <= 4; i++) { const v = (ni / 4) * i, yy = gt + gh - (gh * v) / ni; page.drawLine({ start: { x: gx, y: H - yy }, end: { x: gx + gw, y: H - yy }, thickness: 0.5, color: C.line }); txt(Z.rpShort(v), gx - 6, yy - 4.5, { size: 7.5, align: 'right', color: C.grey }); }
      const bw = gw / ms.length;
      ms.forEach((a, i) => { const x0 = gx + i * bw + bw * 0.2, w1 = bw * 0.28; [[a.omzet, C.org], [Math.max(0, a.laba), C.ink]].forEach(([v, col], j) => { const bh = (gh * v) / ni; if (bh > 0.4) page.drawRectangle({ x: x0 + j * (w1 + 3), y: H - gt - gh, width: w1, height: bh, color: col }); }); txt(Z.monthShort(a.key), gx + i * bw + bw / 2, gt + gh + 7, { size: 8, align: 'center', color: C.grey }); });
      // panel status
      const px = M + cw + 12, pw = CW - cw - 12; box(px, y, pw, ch, C.white, 14, C.line); txt('Status Garansi', px + 16, y + 12, { size: 10.5, bold: 1 });
      [['Aktif', d.status.Aktif, C.org], ['Segera Habis', d.status['Segera Habis'], C.ink], ['Expired', d.status.Expired, rgb(0.6, 0.6, 0.65)]].forEach(([l, v, col], i) => { const yy = y + 40 + i * 42; page.drawRectangle({ x: px + 16, y: H - yy - 30, width: 6, height: 30, color: col }); txt(String(v), px + 32, yy + 1, { size: 20, bold: 1 }); txt(l, px + 32, yy + 24, { size: 8.8, color: C.grey }); txt(d.sum.count ? Math.round((v / d.sum.count) * 100) + '%' : '0%', px + pw - 16, yy + 8, { size: 11, bold: 1, align: 'right', color: C.grey }); });
      y += ch + 18;
      title('Rekap per Bulan');
      let ag = d.aggs.slice(); while (ag.length > 4 && !ag[0].count && !ag[0].keluar) ag.shift(); const mrows = ag.concat([{ _tot: 1, key: 'Total', count: d.aggs.reduce((s, a) => s + a.count, 0), omzet: d.aggs.reduce((s, a) => s + a.omzet, 0), donasi: d.aggs.reduce((s, a) => s + a.donasi, 0), hpp: d.aggs.reduce((s, a) => s + a.hpp, 0), opex: d.aggs.reduce((s, a) => s + a.opex, 0), laba: d.aggs.reduce((s, a) => s + a.laba, 0), masuk: d.aggs.reduce((s, a) => s + a.masuk, 0), keluar: d.aggs.reduce((s, a) => s + a.keluar, 0), saldo: null }]);
      table([{ label: 'Bulan', w: 90, fn: (r) => (r._tot ? 'Total' : Z.monthLabel(r.key)), bold: 1 }, { label: 'Trx', w: 36, align: 'center', key: 'count' }, { label: 'Omzet', w: 82, align: 'right', fn: (r) => rpD(r.omzet) }, { label: 'Donasi', w: 70, align: 'right', fn: (r) => rpD(r.donasi) }, { label: 'Modal (HPP)', w: 82, align: 'right', fn: (r) => rpD(r.hpp) }, { label: 'Biaya Ops', w: 72, align: 'right', fn: (r) => rpD(r.opex) }, { label: 'Laba Bersih', w: 84, align: 'right', fn: (r) => rpD(r.laba), bold: 1, color: () => rgb(0.76, 0.25, 0.05) }, { label: 'Uang Masuk', w: 82, align: 'right', fn: (r) => rpD(r.masuk) }, { label: 'Pengeluaran', w: 82, align: 'right', fn: (r) => rpD(r.keluar) }, { label: 'Saldo Akhir', w: 84, align: 'right', fn: (r) => (r.saldo == null ? '' : rpP(r.saldo)) }], mrows, { rh: 17.5 });
      need(120); title('Omzet per Tipe Pembeli & Produk Terlaris');
      const y0 = y; const half = (CW - 16) / 2;
      const saveY = y; // tabel kiri
      const colsL = [{ label: 'Tipe Pembeli', w: 120, fn: (r) => r.label, bold: 1 }, { label: 'Trx', w: 40, align: 'center', key: 'n' }, { label: 'Omzet', w: 100, align: 'right', fn: (r) => rpP(r.v) }];
      const mini = (cols, rows, x, w) => { let yy = y; page.drawRectangle({ x, y: H - yy - 21, width: w, height: 21, color: C.ink }); const t = cols.reduce((s, c) => s + c.w, 0), k = w / t; let ax = x; const xs = cols.map((c) => { const v = ax; ax += c.w * k; return v; }); cols.forEach((c, i) => txt(c.label, c.align === 'right' ? xs[i] + c.w * k - 6 : c.align === 'center' ? xs[i] + (c.w * k) / 2 : xs[i] + 6, yy + 6, { size: 8.3, bold: 1, color: C.white, align: c.align })); yy += 21; rows.forEach((r, ri) => { if (ri % 2) page.drawRectangle({ x, y: H - yy - 18, width: w, height: 18, color: C.zebra }); cols.forEach((c, i) => txt(String(c.fn ? c.fn(r) : r[c.key]), c.align === 'right' ? xs[i] + c.w * k - 6 : c.align === 'center' ? xs[i] + (c.w * k) / 2 : xs[i] + 6, yy + 5, { size: 8.6, bold: c.bold, align: c.align, maxW: c.w * k - 10 })); yy += 18; }); if (!rows.length) { txt('Belum ada data.', x + 6, yy + 5, { size: 9, color: C.grey }); yy += 18; } return yy; };
      const yl = mini(colsL, d.tipe, M, half);
      const yr = mini([{ label: 'Produk', w: 150, fn: (r) => r.key, bold: 1 }, { label: 'Terjual', w: 44, align: 'center', key: 'n' }, { label: 'Omzet', w: 80, align: 'right', fn: (r) => rpP(r.v) }], d.top.slice(0, 6), M + half + 16, half);
      y = Math.max(yl, yr) + 16;
    }

    /* ---- Keuangan ---- */
    if (sec('keuangan')) {
      newPage(false); title('Keuangan & Saldo Kas');
      const half = (CW - 16) / 2; const kvBox = (x, top, ttl, rows) => { const h = 30 + rows.length * 21; box(x, top, half, h, C.white, 14, C.line); txt(ttl, x + 16, top + 12, { size: 10.5, bold: 1 }); rows.forEach((r, i) => { const yy = top + 34 + i * 21; if (r[2] === 'big') { box(x + 10, yy - 4, half - 20, 22, C.peach, 8); } txt(r[0], x + 16 + (r[2] === 'sub' ? 12 : 0), yy + 1, { size: r[2] === 'big' ? 10 : 9.2, bold: r[2] === 'big', color: r[2] === 'sub' ? C.grey : C.ink }); txt(r[1], x + half - 16, yy + 1, { size: r[2] === 'big' ? 10.5 : 9.2, bold: r[2] === 'big' || r[2] == null, align: 'right', color: r[2] === 'big' ? rgb(0.76, 0.25, 0.05) : C.ink }); }); return h; };
      const h1 = kvBox(M, y, d.opts.period === 'all' ? 'Saldo Kas (keseluruhan)' : 'Saldo Kas (s/d akhir bulan)', [['Modal awal', rpP(d.sum.modalAwal)], ['Uang masuk (dibayar)', rpP(d.sum.masuk)], ['Omzet penjualan', rpP(d.sum.omzet), 'sub'], ['Donasi (kelebihan bayar)', rpP(d.sum.donasi), 'sub'], ['Total pengeluaran', '- ' + rpP(d.sum.keluar)], ['Beli stok / modal vendor', rpP(d.sum.stok), 'sub'], ['Operasional', rpP(d.sum.opex), 'sub'], ['Prive (tarik pribadi)', rpP(d.sum.prive), 'sub'], ['SALDO KAS', rpP(d.sum.saldo), 'big']]);
      kvBox(M + half + 16, y, 'Laba', [['Omzet penjualan', rpP(d.sum.omzet)], ['Modal produk terjual (HPP)', '- ' + rpP(d.sum.hpp)], ['Laba penjualan', rpP(d.sum.labaJual)], ['Profit donasi', '+ ' + rpP(d.sum.donasi)], ['Laba kotor', rpP(d.sum.labaKotor)], ['Pengeluaran operasional', '- ' + rpP(d.sum.opex)], ['LABA BERSIH', rpP(d.sum.labaBersih), 'big']]);
      y += h1 + 18; title('Pengeluaran per Kategori');
      table([{ label: 'Kategori', w: 260, key: 'key', bold: 1 }, { label: 'Jenis', w: 90, fn: (r) => (r._tot ? '' : Z.catType(r.key)) }, { label: 'Jumlah', w: 110, align: 'right', fn: (r) => rpP(r.v) }, { label: '% dari total', w: 80, align: 'center', fn: (r) => (d.sum.keluar ? Z.pct((r.v / d.sum.keluar) * 100) : '-') }], d.byCat.concat(d.byCat.length ? [{ _tot: 1, key: 'Total', v: d.sum.keluar }] : []), { empty: 'Belum ada pengeluaran.' });
    }

    /* ---- Jurnal ---- */
    if (sec('jurnal')) {
      newPage(false); title('Jurnal Pembelian (' + d.rows.length + ' transaksi)');
      const cols = [{ label: 'Tgl', w: 46, align: 'center', fn: (r) => (r._tot ? '' : Z.dateShort(r.date)) }, { label: 'Pembeli', w: 90, key: 'name', bold: 1 }, { label: 'No. HP', w: 78, fn: (r) => Z.phoneShow(r.phone) }, { label: 'Produk', w: 168, key: 'product' }, { label: 'Tipe', w: 60, fn: (r) => (r.type || '').replace('Reseller ', 'Res. ') }].concat(hide ? [] : [{ label: 'Modal', w: 58, align: 'right', fn: (r) => rpP(r.modal) }]).concat([{ label: 'Harga Jual', w: 60, align: 'right', fn: (r) => rpP(r.price) }, { label: 'Dibayar', w: 60, align: 'right', fn: (r) => rpP(r.paid) }, { label: 'Expired', w: 52, align: 'center', fn: (r) => (r._tot ? '' : Z.dateShort(r.expiry)) }, { label: 'Status', w: 56, align: 'center', fn: (r) => r.status, bold: 1, color: (r) => (r.status === 'Expired' ? C.grey : r.status === 'Aktif' ? rgb(0.76, 0.25, 0.05) : C.ink) }]);
      const rows = d.rows.map((r) => r).concat(d.rows.length ? [{ _tot: 1, name: 'Total', modal: d.sum.hpp, price: d.sum.omzet, paid: d.sum.masuk }] : []);
      table(cols, rows, { empty: 'Tidak ada transaksi pada periode ini.', rh: 18 });
    }

    /* ---- Garansi ---- */
    if (sec('garansi')) {
      newPage(false); title('Status Garansi & Pengingat');
      const list = d.rows.filter((x) => x.expiry).sort((a, b) => a.sisa - b.sisa);
      table([{ label: 'Pembeli', w: 110, key: 'name', bold: 1 }, { label: 'No. HP', w: 90, fn: (r) => Z.phoneShow(r.phone) }, { label: 'Produk', w: 230, key: 'product' }, { label: 'Expired', w: 80, align: 'center', fn: (r) => Z.dateMed(r.expiry) }, { label: 'Sisa Hari', w: 62, align: 'center', fn: (r) => r.sisa }, { label: 'Status', w: 80, align: 'center', key: 'status', bold: 1, color: (r) => (r.status === 'Expired' ? C.grey : r.status === 'Aktif' ? rgb(0.76, 0.25, 0.05) : C.ink) }], list, { empty: 'Tidak ada data garansi.' });
    }

    /* ---- Pricelist ---- */
    if (sec('pricelist')) {
      newPage(false); title('Master Pricelist' + (hide ? ' (harga jual)' : ''));
      const cols = [{ label: 'Kategori', w: hide ? 130 : 110, key: 'cat' }, { label: 'Produk & Durasi', w: hide ? 220 : 170, key: 'name', bold: 1 }, { label: 'Hari', w: hide ? 34 : 30, align: 'center', key: 'days' }].concat(hide ? [] : [{ label: 'Vendor', w: 76, key: 'vendor', fn: (r) => r.vendor || '-' }, { label: 'Modal', w: 66, align: 'right', fn: (r) => rpP(r.modal) }]).concat([{ label: 'Reseller', w: 68, align: 'right', fn: (r) => rpP(r.reseller) }, { label: 'End-User', w: 68, align: 'right', fn: (r) => rpP(r.enduser), bold: 1, color: () => rgb(0.76, 0.25, 0.05) }, { label: 'VIP', w: 68, align: 'right', fn: (r) => rpP(r.vip != null && r.vip !== '' ? r.vip : r.reseller) }]).concat(hide ? [] : [{ label: 'Margin Reseller', w: 78, align: 'right', fn: (r) => rpP(Z.num(r.reseller) - Z.num(r.modal)) }]);
      table(cols, d.pricelist, { empty: 'Pricelist masih kosong.', rh: 17.5 });
    }

    /* ---- Pengeluaran ---- */
    if (sec('pengeluaran')) {
      newPage(false); title('Buku Pengeluaran (' + d.exps.length + ')');
      table([{ label: 'Tanggal', w: 60, align: 'center', fn: (r) => (r._tot ? '' : Z.dateMed(r.date)) }, { label: 'Item', w: 180, key: 'item', bold: 1 }, { label: 'Kategori', w: 140, key: 'cat' }, { label: 'Jenis', w: 66, align: 'center', key: 'type' }, { label: 'Peruntukan', w: 150, key: 'purpose' }, { label: 'Jumlah', w: 82, align: 'right', fn: (r) => rpP(r.amount), bold: 1 }], d.exps.concat(d.exps.length ? [{ _tot: 1, item: 'Total', amount: d.sum.keluar }] : []), { empty: 'Belum ada pengeluaran pada periode ini.' });
    }

    // nomor halaman
    const pages = pdf.getPages();
    pages.forEach((p, i) => { p.drawText(san('Zero To One  |  Laporan ' + d.periodLabel + '  |  Hal. ' + (i + 1) + ' / ' + pages.length), { x: M, y: 16, size: 7.8, font: F, color: C.grey }); });
    return pdf.save();
  }
})();
