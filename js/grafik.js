/* ===================================================================
 * SlipFlow — grafik.js : grafik SVG ringan tanpa pustaka luar
 * Palet: teal = pemasukan, kuning = pengeluaran, abu = pembanding (PRD §7.5)
 * =================================================================== */
'use strict';
var WARNA = { masuk: '#0F5C4C', keluar: '#F7C948', laba: '#3B5B8C', abu: '#BCCAC5' };
var PALET = ['#0F5C4C', '#F7C948', '#8FD4BF', '#3F4945', '#BCCAC5', '#E8A33D', '#5E8C7F', '#D9C27A'];
var Grafik = {
  _daftar: [], _tip: null,
  pasang: function (el, fn) { if (!el) return; el._gambar = fn; fn(); if (this._daftar.indexOf(el) < 0) this._daftar.push(el); },
  skala: function (maks, n) {
    if (!(maks > 0)) return { maks: 1, langkah: 1 };
    var kasar = maks / n, p = Math.pow(10, Math.floor(Math.log(kasar) / Math.LN10)), f = kasar / p;
    var l = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10, langkah = l * p;
    return { maks: Math.ceil(maks / langkah) * langkah, langkah: langkah };
  },
  label: function (v) {
    var a = Math.abs(v), s = v < 0 ? '-' : '', f = function (x) { return String(Math.round(x * 10) / 10).replace('.', ','); };
    if (a >= 1e9) return s + f(a / 1e9) + 'M'; if (a >= 1e6) return s + f(a / 1e6) + 'jt'; if (a >= 1e3) return s + f(a / 1e3) + 'rb'; return s + Math.round(a);
  },
  tip: function (e, html) {
    if (!this._tip) { this._tip = document.createElement('div'); this._tip.className = 'gr-tip'; document.body.appendChild(this._tip); }
    if (!html) { this._tip.hidden = true; return; }
    var t = this._tip; t.hidden = false; t.innerHTML = html;
    var x = e.clientX + 14, y = e.clientY - 12, w = t.offsetWidth;
    if (x + w > window.innerWidth - 8) x = e.clientX - w - 14;
    t.style.left = x + 'px'; t.style.top = Math.max(8, y - t.offsetHeight) + 'px';
  },
  /** Batang berkelompok (+ garis opsional). data: [{label, masuk, keluar, laba}], o.seri: [{k, warna, label}] */
  batang: function (el, data, o) {
    o = o || {}; var self = this;
    this.pasang(el, function () {
      var W = Math.max(260, el.clientWidth || 600), H = o.tinggi || 300, kiri = 46, bawah = 30, atas = 12, kanan = 8, seri = o.seri;
      var maks = 0, min = 0;
      data.forEach(function (d) { seri.forEach(function (s) { maks = Math.max(maks, d[s.k] || 0); }); if (o.garis) { maks = Math.max(maks, d[o.garis.k] || 0); min = Math.min(min, d[o.garis.k] || 0); } });
      var sk = self.skala(Math.max(maks, -min), 4), bawahNilai = min < 0 ? -Math.ceil(-min / sk.langkah) * sk.langkah : 0, rentang = sk.maks - bawahNilai;
      var lw = W - kiri - kanan, lh = H - atas - bawah, n = Math.max(1, data.length), gw = lw / n;
      var bw = Math.max(3, Math.min(o.lebar || 22, (gw * 0.64) / seri.length)), jr = Math.min(8, bw * 0.4);
      var yv = function (v) { return atas + lh - (v - bawahNilai) / rentang * lh; };
      var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(o.aria || 'Grafik') + '">';
      for (var v = bawahNilai; v <= sk.maks + 1e-6; v += sk.langkah) { var y = yv(v); s += '<line class="gr-garis" x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + y + '" y2="' + y + '"' + (v === 0 ? ' style="stroke:#DCDDD8"' : '') + '/><text x="' + (kiri - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + self.label(v) + '</text>'; }
      var lompat = Math.max(1, Math.ceil(n / Math.max(1, lw / 38)));
      data.forEach(function (d, i) {
        var cx = kiri + gw * i + gw / 2, tot = seri.length * bw + (seri.length - 1) * jr, x0 = cx - tot / 2;
        seri.forEach(function (sr, j) {
          var nilai = Math.max(0, d[sr.k] || 0), y1 = yv(nilai), y0 = yv(0), h = y0 - y1, x = x0 + j * (bw + jr), r = Math.min(bw / 2, 6, h);
          if (h < 0.5) return;
          s += '<path fill="' + sr.warna + '" d="M' + x + ',' + y0 + 'V' + (y1 + r) + 'Q' + x + ',' + y1 + ' ' + (x + r) + ',' + y1 + 'H' + (x + bw - r) + 'Q' + (x + bw) + ',' + y1 + ' ' + (x + bw) + ',' + (y1 + r) + 'V' + y0 + 'Z"/>';
        });
        if (i % lompat === 0 || i === n - 1) s += '<text x="' + cx + '" y="' + (H - 9) + '" text-anchor="middle"' + (o.tebalAkhir && i === n - 1 ? ' style="font-weight:700;fill:#1E2A28"' : '') + '>' + esc(d.label) + '</text>';
      });
      if (o.garis) {
        var titik = data.map(function (d, i) { return (kiri + gw * i + gw / 2) + ',' + yv(d[o.garis.k] || 0); });
        s += '<polyline points="' + titik.join(' ') + '" fill="none" stroke="' + o.garis.warna + '" stroke-width="2" stroke-linejoin="round"/>';
        titik.forEach(function (p) { var q = p.split(','); s += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="3.2" fill="#fff" stroke="' + o.garis.warna + '" stroke-width="2"/>'; });
      }
      data.forEach(function (d, i) { s += '<rect class="gr-zona" data-i="' + i + '" x="' + (kiri + gw * i) + '" y="' + atas + '" width="' + gw + '" height="' + lh + '" fill="transparent"/>'; });
      el.innerHTML = s + '</svg>';
      var semua = seri.concat(o.garis ? [o.garis] : []);
      el.onmousemove = function (e) {
        var z = e.target.closest && e.target.closest('.gr-zona'); if (!z) return self.tip(e, null);
        var d = data[+z.getAttribute('data-i')];
        self.tip(e, '<div style="margin-bottom:4px;opacity:.8">' + esc(d.judul || d.label) + '</div>' + semua.map(function (x) { return '<div><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' + x.warna + ';margin-right:6px"></i>' + esc(x.label) + ': <b>' + rp(d[x.k] || 0) + '</b></div>'; }).join(''));
      };
      el.onmouseleave = function (e) { self.tip(e, null); };
    });
  },
  /** Donat. komp: {total, rows:[{nama, nilai, pct}]} */
  donat: function (el, komp, o) {
    o = o || {}; var self = this;
    this.pasang(el, function () {
      var S = o.ukuran || 180, t = o.tebal || 26, R = S / 2 - t / 2 - 2, C = 2 * Math.PI * R, off = 0;
      var s = '<svg class="grafik" viewBox="0 0 ' + S + ' ' + S + '" width="' + S + '" height="' + S + '" role="img" aria-label="' + esc(o.aria || 'Komposisi') + '"><g transform="rotate(-90 ' + S / 2 + ' ' + S / 2 + ')">';
      if (!komp.total) s += '<circle cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + R + '" fill="none" stroke="#EEEDE7" stroke-width="' + t + '"/>';
      komp.rows.forEach(function (x, i) {
        var p = x.nilai / komp.total, len = Math.max(0, p * C - (komp.rows.length > 1 ? 2 : 0));
        s += '<circle class="gr-seg" data-i="' + i + '" cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + R + '" fill="none" stroke="' + PALET[i % PALET.length] + '" stroke-width="' + t + '" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-off) + '"/>';
        off += p * C;
      });
      s += '</g><text x="50%" y="' + (S / 2 - 6) + '" text-anchor="middle" style="font-size:12px;fill:#3F4945">' + esc(o.judulTengah || 'Total') + '</text>' +
        '<text x="50%" y="' + (S / 2 + 16) + '" text-anchor="middle" style="font:800 15px var(--font-judul);fill:#1E2A28">' + esc(rpPendek(komp.total)) + '</text></svg>';
      el.innerHTML = s;
      el.onmousemove = function (e) { var g = e.target.closest && e.target.closest('.gr-seg'); if (!g) return self.tip(e, null); var x = komp.rows[+g.getAttribute('data-i')]; self.tip(e, esc(x.nama) + ': <b>' + rp(x.nilai) + '</b> (' + persen(x.pct, false) + ')'); };
      el.onmouseleave = function (e) { self.tip(e, null); };
    });
  },
  legendaDonat: function (komp) {
    if (!komp.rows.length) return '<p class="kecil-abu">Belum ada data.</p>';
    return '<div class="donat-legenda">' + komp.rows.map(function (x, i) { return '<div><i style="background:' + PALET[i % PALET.length] + '"></i><span title="' + esc(x.nama) + '">' + esc(x.nama) + '</span><b>' + rp(x.nilai) + '</b></div>'; }).join('') + '</div>';
  },
  barH: function (rows, maks, warna) {
    return rows.map(function (x) { return '<div class="bar-h"><span title="' + esc(x.nama) + '">' + esc(x.nama) + '</span><div class="bar' + (warna ? ' ' + warna : '') + '"><i style="width:' + Math.max(2, Math.min(100, maks ? x.nilai / maks * 100 : 0)) + '%"></i></div><b>' + rp(x.nilai) + '</b></div>'; }).join('');
  }
};
window.addEventListener('resize', debounce(function () {
  Grafik._daftar = Grafik._daftar.filter(function (el) { return document.body.contains(el); });
  Grafik._daftar.forEach(function (el) { if (el._gambar) el._gambar(); });
}, 160));
