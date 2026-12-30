/* SlipFlow — Halaman Dashboard (PRD §5.1) */
'use strict';
var RENTANG = [['hari', 'Hari Ini'], ['minggu', 'Minggu Ini'], ['bulan', 'Bulan Ini'], ['kuartal', 'Kuartal Ini'], ['tahun', 'Tahun Ini'], ['kustom', 'Rentang Kustom…']];
function opsiBU(semua) { return (semua ? [['', semua]] : []).concat(((BOOT && BOOT.bu) || []).map(function (b) { return [b.id, b.nama + (b.status === 'nonaktif' ? ' (nonaktif)' : '')]; })); }
function paramDash(st) { var p = { bu: st.bu || '', rentang: st.rentang || 'bulan' }; if (p.rentang === 'kustom') { p.dari = st.dari || hariIni().slice(0, 8) + '01'; p.sampai = st.sampai || hariIni(); } return p; }
function kartuKPI(label, ik, warnaIkon, nilai, kelasNilai, ket) {
  return '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">' + esc(label) + '</span><span class="kpi-ikon ' + warnaIkon + '">' + ikon(ik, 20) + '</span></div>' +
    '<div class="kpi-nilai ' + (kelasNilai || '') + '">' + nilai + '</div>' + (ket ? '<div class="kpi-ket ' + (ket[1] || '') + '" style="text-align:right">' + ket[0] + '</div>' : '') + '</div>';
}
function kartuTumbuh(label, n, ket) {
  var naik = n === null || n >= 0;
  return '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">' + esc(label) + '</span><span class="kpi-ikon mint">' + ikon('grafik', 20) + '</span></div>' +
    '<div class="kpi-tumbuh"><b class="' + (naik ? '' : 'turun') + '">' + (n === null ? '—' : ikon(naik ? 'panahAtas' : 'panahBawah', 20) + persen(n)) + '</b><small>' + esc(n === null ? 'belum ada pembanding' : (ket || 'vs periode sebelumnya')) + '</small></div></div>';
}

Router.daftar('dashboard', {
  judul: 'Dashboard', kerangka: function () { return UI.kerangka('dash'); },
  muat: function () { return [['dash.data', paramDash(HST.dashboard || {})]]; },
  render: function (ctx) {
    var st = ctx.st; if (!st.rentang) st.rentang = 'bulan';
    return Q('dash.data', paramDash(st)).then(function (d) {
      if (ctx.basi()) return;
      var ang = d.anggaran || [], tg = d.tagihan || {}, judulTren = d.rentang.jenis === 'tahun' ? 'Bulanan tahun ' + d.rentang.dari.slice(0, 4) : (d.tren.length + ' bulan terakhir');
      ctx.el.innerHTML = UI.kepala('Dashboard') +
        '<div class="kontrol"><div class="kontrol-kiri">' + UI.pilih('d-bu', opsiBU('Semua Badan Usaha'), st.bu || '', { label: 'Badan usaha' }) + UI.pilih('d-rentang', RENTANG, st.rentang, { label: 'Rentang waktu' }) +
        (st.rentang === 'kustom' ? '<label class="pilih"><input type="date" id="d-dari" class="tgl-input" value="' + esc(paramDash(st).dari) + '" data-ubah="d-tgl"></label><label class="pilih"><input type="date" id="d-sampai" class="tgl-input" value="' + esc(paramDash(st).sampai) + '" data-ubah="d-tgl"></label>' : '') + '</div></div>' +
        (ang.length ? '<div class="peringatan' + (ang[0].pct >= 100 ? ' merah' : '') + '">' + ikon('awas', 20) + '<span><b>Peringatan anggaran:</b> ' + ang.slice(0, 3).map(function (a) { return esc(a.nama) + ' ' + a.pct + '%'; }).join(', ') + (ang.length > 3 ? ' dan ' + (ang.length - 3) + ' lainnya' : '') + ' dari batas bulan ini.</span>' + (bolehPeran(['owner', 'admin']) ? '<a class="tautan" href="#/kategori">Lihat kategori</a>' : '') + '</div>' : '') +
        (tg.telat ? '<div class="peringatan merah">' + ikon('jam', 20) + '<span><b>' + tg.telat + ' tagihan lewat jatuh tempo.</b> Hutang ' + rp(tg.hutang) + ' · Piutang ' + rp(tg.piutang) + '</span><a class="tautan" href="#/tagihan">Buka Tagihan</a></div>' : '') +
        '<div class="grid-kpi">' +
        kartuKPI('Total Pemasukan', 'naik', 'mint', rp(d.masuk), 'teal') +
        kartuKPI('Total Pengeluaran', 'turun', 'kuning', rp(d.keluar)) +
        kartuKPI('Laba / Rugi Bersih', 'bank', 'abu', rp(d.laba), d.laba < 0 ? 'merah' : '') +
        kartuTumbuh('Pertumbuhan', d.tumbuh) + '</div>' +
        '<div class="grid-dua"><section class="kartu"><div class="kartu-judul"><div><h3>Tren Pemasukan &amp; Pengeluaran</h3><p>' + esc(judulTren) + ' (dalam rupiah)</p></div></div>' +
        '<div class="legenda"><span><i style="background:' + WARNA.masuk + '"></i>Pemasukan</span><span><i style="background:' + WARNA.keluar + '"></i>Pengeluaran</span></div><div id="g-tren"></div></section>' +
        '<section class="kartu"><div class="kartu-judul"><div><h3>Komposisi Pengeluaran</h3><p>Distribusi biaya per kategori pada periode terpilih</p></div></div>' +
        '<div class="donat-wrap"><div id="g-donat"></div>' + Grafik.legendaDonat(d.komposisi) + '</div></section></div>';
      ctx.nanti(function () {
        Grafik.batang($('#g-tren', ctx.el), d.tren.map(function (t) { t.judul = namaBulan(t.k); return t; }), { seri: [{ k: 'masuk', warna: WARNA.masuk, label: 'Pemasukan' }, { k: 'keluar', warna: WARNA.keluar, label: 'Pengeluaran' }], tinggi: 300, tebalAkhir: true, aria: 'Tren pemasukan dan pengeluaran' });
        Grafik.donat($('#g-donat', ctx.el), d.komposisi, { ukuran: 180, aria: 'Komposisi pengeluaran' });
      });
    });
  }
});
(function () {
  var segar = function () { Router.tampilkan({ diam: true }); };
  document.addEventListener('change', function (e) {
    if (!Router.ctx || Router.ctx.id !== 'dashboard') return;
    var st = HST.dashboard = HST.dashboard || {};
    if (e.target.id === 'd-bu') { st.bu = e.target.value; segar(); }
    else if (e.target.id === 'd-rentang') { st.rentang = e.target.value; if (st.rentang === 'kustom' && !st.dari) { st.dari = hariIni().slice(0, 8) + '01'; st.sampai = hariIni(); } segar(); }
    else if (e.target.id === 'd-dari' || e.target.id === 'd-sampai') { st[e.target.id === 'd-dari' ? 'dari' : 'sampai'] = e.target.value; if (st.dari && st.sampai) segar(); }
  });
})();
