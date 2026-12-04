/* Zero To One — sistem harga otomatis (SOP v2.0, Bagian 2) */
(function () {
  'use strict';
  const Z = window.Z = window.Z || {};

  Z.DEFAULT_PRICING = () => ({
    tiers: [
      { from: 0, markup: 3900, discMax: 2000, spread: 6000 },
      { from: 5000, markup: 4900, discMax: 2000, spread: 8000 },
      { from: 10000, markup: 4900, discMax: 5000, spread: 10000 },
      { from: 20000, markup: 9900, discMax: 5000, spread: 9000 },
      { from: 30000, markup: 9900, discMax: 5000, spread: 14000 },
      { from: 50000, markup: 19900, discMax: 10000, spread: 24000 },
      { from: 100000, markup: 29900, discMax: 10000, spread: 24000 }
    ],
    minVip: 1900,        // profit minimal Abang pada harga VIP
    minReseller: 3000,   // profit minimal reseller (End User - VIP)
    roundFrom: 999999,   // >= nilai ini dibulatkan ke ...000, di bawahnya ...900 (999999 = selalu ...900)
    minRatio: 1.5,       // End User minimal = modal x angka ini
    maxRatio: 2,         // End User maksimal = modal x angka ini (modal kecil: lihat minLaba)
    minLaba: 5000,       // laba minimal End User (Rp)
    vipTarget: 15,       // target transaksi/bulan Reseller VIP
    lowSaldo: 50000      // pengingat saldo VIP rendah
  });

  const ceil1000 = (x) => Math.ceil(x / 1000) * 1000;
  const floor1000 = (x) => Math.floor(x / 1000) * 1000;
  const has = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v) > 0;

  Z.pricing = {
    P() { return (Z.state && Z.state.settings && Z.state.settings.pricing) || Z.DEFAULT_PRICING(); },
    tierIndex(modal, P) { P = P || Z.pricing.P(); let idx = 0; P.tiers.forEach((t, i) => { if (modal >= t.from) idx = i; }); return idx; },
    /** Hitung semua harga dari modal (+ override opsional). Mengikuti rumus SOP. */
    calc(modal, ovR, ovE, P) {
      P = P || Z.pricing.P(); modal = Number(modal) || 0;
      const ti = Z.pricing.tierIndex(modal, P), t = P.tiers[ti];
      const recR = ceil1000(modal + t.markup + 100) - 100;
      const reseller = has(ovR) ? Number(ovR) : recR;
      const disc = Math.max(0, Math.min(t.discMax, floor1000(reseller - modal - P.minVip)));
      const vip = reseller - disc;
      const x = reseller + t.spread;
      const mr = P.minRatio == null ? 1.5 : Number(P.minRatio), xr = P.maxRatio == null ? 2 : Number(P.maxRatio), ml = P.minLaba == null ? 5000 : Number(P.minLaba);
      const base = x >= P.roundFrom ? ceil1000(x) : ceil1000(x) - 100;
      const lowE = ceil1000(Math.max(modal * mr, modal + ml) + 100) - 100, upE = Math.max(floor1000(Math.max(modal * xr, modal + ml + 2000) + 100) - 100, lowE);
      const recE = Math.min(Math.max(base, lowE), upE);
      const enduser = has(ovE) ? Number(ovE) : recE;
      const issues = [];
      if (!(vip > modal)) issues.push('Harga VIP harus di atas modal');
      if (!(reseller > vip)) issues.push('Reseller Biasa harus di atas VIP');
      if (!(enduser > reseller)) issues.push('End User harus di atas Reseller Biasa');
      if (!(vip - modal >= P.minVip)) issues.push('Profit Abang (VIP) di bawah ' + Z.rp(P.minVip));
      if (!(enduser - vip >= P.minReseller)) issues.push('Profit reseller VIP di bawah ' + Z.rp(P.minReseller));
      return { tier: ti, recR, reseller, disc, vip, recE, enduser, srcR: has(ovR) ? 'Manual' : 'Rumus', srcE: has(ovE) ? 'Manual' : 'Rumus', issues, valid: issues.length === 0,
        pAbangBiasa: reseller - modal, pAbangVip: vip - modal, pResBiasa: enduser - reseller, pResVip: enduser - vip };
    },
    /** Tulis harga turunan ke objek produk (dipakai Jurnal, Pricelist, export). */
    apply(p, P) {
      const c = Z.pricing.calc(Number(p.modal) || 0, p.ovR, p.ovE, P);
      p.reseller = c.reseller; p.vip = c.vip; p.enduser = c.enduser; return c;
    },
    applyAll() { Z.state.pricelist.forEach((p) => Z.pricing.apply(p)); },
    /** Migrasi dari data lama: harga yang berbeda dari rumus dijadikan override (tanda M). */
    migrate(p, P) {
      const modal = Number(p.modal) || 0, base = Z.pricing.calc(modal, null, null, P);
      const curR = Number(p.reseller) || 0; p.ovR = curR && curR !== base.recR ? curR : null;
      const withR = Z.pricing.calc(modal, p.ovR, null, P); const curE = Number(p.enduser) || 0;
      p.ovE = curE && curE !== withR.recE ? curE : null;
      Z.pricing.apply(p, P);
    }
  };
})();
