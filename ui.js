/* Zero To One — komponen UI: toast, sheet, grafik SVG */
(function () {
  'use strict';
  const Z = window.Z, { esc, icon } = Z;

  /* ---------- toast ---------- */
  Z.toast = function (msg, kind) {
    const root = Z.$('#toast-root'); const t = document.createElement('div');
    t.className = 'toast' + (kind === 'warn' ? ' warn' : '');
    t.innerHTML = (kind === 'warn' ? icon('info') : icon('check')) + '<span>' + esc(msg) + '</span>';
    root.appendChild(t); setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, kind === 'warn' ? 4200 : 2400);
  };

  /* ---------- sheet (modal) ---------- */
  let current = null;
  Z.openSheet = function (html, opts) {
    opts = opts || {}; Z.closeSheet(true);
    const root = Z.$('#sheet-root');
    root.innerHTML = '<div class="scrim" data-act="scrim"><div class="sheet' + (opts.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' + html + '</div></div>';
    const scrim = root.firstElementChild, sheet = scrim.firstElementChild;
    scrim.addEventListener('mousedown', (e) => { if (e.target === scrim) Z.closeSheet(); });
    document.body.style.overflow = 'hidden';
    current = { scrim, sheet, onClose: opts.onClose };
    if (opts.onMount) opts.onMount(sheet);
    return sheet;
  };
  Z.closeSheet = function (silent) {
    if (!current) return; const c = current; current = null;
    c.scrim.remove(); document.body.style.overflow = '';
    if (!silent && c.onClose) c.onClose();
  };
  Z.sheetHead = (title, sub) => '<div class="s-head"><div><h2>' + esc(title) + '</h2>' + (sub ? '<div class="hint">' + sub + '</div>' : '') + '</div><button class="icon-btn" data-act="close-sheet" aria-label="Tutup">' + icon('x') + '</button></div>';
  Z.confirmBox = function (title, text, okLabel, onOk, danger) {
    Z.openSheet(Z.sheetHead(title) + '<p style="margin:0 0 6px;color:var(--ink-2)">' + text + '</p><div class="s-foot"><button class="btn" data-act="close-sheet">Batal</button><button class="btn ' + (danger ? 'dark' : 'pri') + '" id="cf-ok">' + esc(okLabel || 'Ya') + '</button></div>');
    Z.$('#cf-ok').onclick = () => { Z.closeSheet(true); onOk(); };
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') Z.closeSheet(); });

  /* ---------- grafik area/garis (lebar mengikuti kontainer) ---------- */
  const niceMax = (v) => { if (v <= 0) return 100000; const p = Math.pow(10, Math.floor(Math.log10(v))); const f = v / p; const n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10; return n * p; };
  Z.areaChart = function (el, labels, series) {
    const W = Math.max(260, el.clientWidth || 600), mobile = W < 480, H = mobile ? 210 : 250;
    const m = { l: mobile ? 42 : 52, r: 12, t: 14, b: 30 }; const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const all = series.flatMap((s) => s.data); const max = niceMax(Math.max(0, ...all)); const n = labels.length;
    const X = (i) => m.l + (n === 1 ? iw / 2 : (iw * i) / (n - 1)), Y = (v) => m.t + ih - (v / max) * ih;
    const uid = 'g' + Math.random().toString(36).slice(2, 7);
    let s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Grafik omzet dan laba per bulan"><defs>' +
      '<linearGradient id="' + uid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F97316" stop-opacity=".42"/><stop offset="1" stop-color="#F97316" stop-opacity="0"/></linearGradient></defs>';
    for (let i = 0; i <= 4; i++) { const v = (max / 4) * i, y = Y(v); s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y + '" y2="' + y + '" stroke="currentColor" stroke-opacity="' + (i ? '.10' : '.25') + '" ' + (i ? 'stroke-dasharray="4 5"' : '') + '/><text x="' + (m.l - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11.5" fill="currentColor" fill-opacity=".62" font-weight="600">' + Z.rpShort(v) + '</text>'; }
    const skip = n > 8 && mobile ? 2 : 1;
    labels.forEach((l, i) => { if (i % skip === 0 || i === n - 1) s += '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11.5" fill="currentColor" fill-opacity=".62" font-weight="600">' + esc(l) + '</text>'; });
    const smooth = (pts) => { if (pts.length < 2) return 'M' + pts[0][0] + ' ' + pts[0][1]; let d = 'M' + pts[0][0] + ' ' + pts[0][1]; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; const t = 0.16, cl = (v) => Math.min(Y(0), Math.max(m.t, v)); d += ' C' + (p1[0] + (p2[0] - p0[0]) * t) + ' ' + cl(p1[1] + (p2[1] - p0[1]) * t) + ',' + (p2[0] - (p3[0] - p1[0]) * t) + ' ' + cl(p2[1] - (p3[1] - p1[1]) * t) + ',' + p2[0] + ' ' + p2[1]; } return d; };
    const clampY = (d) => d;
    series.forEach((sr, si) => {
      const pts = sr.data.map((v, i) => [X(i), Y(v)]); const d = smooth(pts);
      if (sr.area) s += '<path d="' + d + ' L' + X(n - 1) + ' ' + Y(0) + ' L' + X(0) + ' ' + Y(0) + ' Z" fill="url(#' + uid + ')"/>';
      s += '<path d="' + clampY(d) + '" fill="none" stroke="' + sr.color + '" stroke-width="' + (sr.area ? 3 : 2.5) + '" stroke-linecap="round" stroke-linejoin="round" ' + (sr.dash ? 'stroke-dasharray="6 6"' : '') + '/>';
      if (n <= 12) pts.forEach((pt) => { s += '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="3.2" fill="' + sr.color + '"/>'; });
    });
    s += '<g id="' + uid + 'm"></g><line id="' + uid + 'l" y1="' + m.t + '" y2="' + (m.t + ih) + '" stroke="currentColor" stroke-opacity=".3" stroke-dasharray="3 4" style="display:none"/>';
    s += '<rect x="' + m.l + '" y="0" width="' + iw + '" height="' + H + '" fill="transparent" id="' + uid + 'r"/></svg><div class="tip" id="' + uid + 't"></div>';
    el.innerHTML = s;
    const svg = el.querySelector('svg'), tip = el.querySelector('#' + uid + 't'), line = el.querySelector('#' + uid + 'l'), g = el.querySelector('#' + uid + 'm'), rect = el.querySelector('#' + uid + 'r');
    const show = (ev) => {
      const r = svg.getBoundingClientRect(); const px = ((ev.clientX - r.left) / r.width) * W;
      let i = n === 1 ? 0 : Math.round(((px - m.l) / iw) * (n - 1)); i = Math.max(0, Math.min(n - 1, i));
      line.setAttribute('x1', X(i)); line.setAttribute('x2', X(i)); line.style.display = '';
      g.innerHTML = series.map((sr) => '<circle cx="' + X(i) + '" cy="' + Y(sr.data[i]) + '" r="5.5" fill="' + sr.color + '" stroke="#fff" stroke-width="2.5"/>').join('');
      tip.innerHTML = '<b>' + esc(labels[i]) + '</b>' + series.map((sr) => '<span><i style="background:' + sr.color + '"></i>' + esc(sr.name) + ': <strong>' + Z.rp(sr.data[i]) + '</strong></span>').join('');
      tip.style.display = 'block'; const tw = tip.offsetWidth; let left = (X(i) / W) * r.width; left = Math.max(tw / 2 + 4, Math.min(r.width - tw / 2 - 4, left));
      tip.style.left = left + 'px'; tip.style.top = (Math.min(...series.map((sr) => Y(sr.data[i]))) / H) * r.height + 'px';
    };
    const hide = () => { tip.style.display = 'none'; line.style.display = 'none'; g.innerHTML = ''; };
    rect.addEventListener('pointermove', show); rect.addEventListener('pointerdown', show); rect.addEventListener('pointerleave', hide);
    document.addEventListener('pointerdown', function h(e) { if (!el.contains(e.target)) { hide(); document.removeEventListener('pointerdown', h); } });
  };

  /* ---------- donut ---------- */
  Z.donut = function (parts, centerTop, centerBottom) {
    const total = parts.reduce((s, p) => s + p.v, 0), R = 56, C = 2 * Math.PI * R; let off = 0; let s = '<svg viewBox="0 0 150 150" role="img" aria-label="Status garansi"><circle cx="75" cy="75" r="' + R + '" fill="none" stroke="currentColor" stroke-opacity=".09" stroke-width="20"/>';
    if (total > 0) parts.forEach((p) => { if (!p.v) return; const len = (p.v / total) * C; s += '<circle cx="75" cy="75" r="' + R + '" fill="none" stroke="' + p.color + '" stroke-width="20" stroke-dasharray="' + Math.max(0, len - 2) + ' ' + (C - Math.max(0, len - 2)) + '" stroke-dashoffset="' + -off + '" transform="rotate(-90 75 75)"/>'; off += len; });
    s += '<text x="75" y="76" text-anchor="middle" font-size="27" font-weight="800" fill="currentColor">' + esc(centerTop) + '</text><text x="75" y="95" text-anchor="middle" font-size="11.5" fill="currentColor" fill-opacity=".62" font-weight="600">' + esc(centerBottom) + '</text></svg>';
    return s;
  };
})();
