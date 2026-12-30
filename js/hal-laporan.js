/* SlipFlow — Laporan (grafik + tabel, PDF & Excel) dan Arsip & Tutup Periode (PRD §5.5, §5.6) */
'use strict';
function opsiPeriode() { var t = hariIni().slice(0, 4); return [{ grup: 'Bulanan', opsi: opsiBulan(24) }, { grup: 'Tahunan', opsi: [['tahun-' + t, 'Tahun ' + t], ['tahun-' + (+t - 1), 'Tahun ' + (+t - 1)]] }, { grup: 'Lainnya', opsi: [['kustom', 'Rentang kustom…']] }]; }
function paramLap(st, semua) {
  var p = { bu: st.bu || '', kat: st.kat || '', jenis: st.jenis || '', status: st.status || '', q: st.q || '' }, per = st.periode || hariIni().slice(0, 7);
  if (per === 'kustom') { p.rentang = 'kustom'; p.dari = st.dari || hariIni().slice(0, 8) + '01'; p.sampai = st.sampai || hariIni(); }
  else if (per.indexOf('tahun-') === 0) { p.rentang = 'tahun'; p.tahun = per.slice(6); }
  else { p.rentang = 'bulanKe'; p.bulan = per; }
  if (!semua) { p.sort = st.sort || 'tgl'; p.dir = st.dir || 'desc'; p.hal = st.hal || 1; p.per = 10; p.grafik = st.tampil === 'grafik'; }
  return p;
}
Router.daftar('laporan', {
  judul: 'Laporan', kerangka: function () { return UI.kerangka('tabel'); },
  muat: function () { return [['lap.data', paramLap(HST.laporan || { tampil: 'tabel' })]]; },
  render: function (ctx) {
    var st = ctx.st; st.tampil = st.tampil || 'tabel'; st.periode = st.periode || hariIni().slice(0, 7);
    var bolehUnduh = peran() !== 'viewer';
    return Q('lap.data', paramLap(st)).then(function (d) {
      if (ctx.basi()) return;
      var kol = [['tgl', 'Tanggal'], ['ref', 'No. Referensi'], ['bu', 'Badan Usaha'], ['kat', 'Kategori'], ['', 'Keterangan'], ['', 'Status'], ['nominal', 'Nominal']];
      ctx.el.innerHTML = UI.kepala('Laporan', { tombol: bolehUnduh ? '<button class="btn kuning" data-aksi="pdf">' + ikon('fileTeks', 18) + 'Unduh PDF</button><button class="btn mint" data-aksi="excel">' + ikon('fileSheet', 18) + 'Unduh Excel</button>' : '' }) +
        '<div class="kontrol"><div class="kontrol-kiri"><div class="segmen">' + [['grafik', 'Grafik', 'laporan'], ['tabel', 'Tabel', 'tabel']].map(function (x) { return '<button class="tab' + (st.tampil === x[0] ? ' aktif' : '') + '" data-aksi="tampil" data-v="' + x[0] + '">' + ikon(x[2], 16) + x[1] + '</button>'; }).join('') + '</div>' +
        UI.pilih('l-bu', opsiBU('Semua Badan Usaha'), st.bu || '') + UI.pilih('l-kat', opsiKategori('', 'Semua Kategori', st.kat), st.kat || '') + UI.pilih('l-periode', opsiPeriode(), st.periode) +
        (st.periode === 'kustom' ? '<input type="date" class="tgl-input" id="l-dari" data-ubah="l-tgl" value="' + esc(paramLap(st).dari) + '"><input type="date" class="tgl-input" id="l-sampai" data-ubah="l-tgl" value="' + esc(paramLap(st).sampai) + '">' : '') + '</div></div>' +
        '<div class="grid-kpi" style="margin-bottom:24px">' +
        '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Total Pemasukan</span><span class="kpi-ikon mint">' + ikon('naik', 20) + '</span></div><div class="kpi-nilai teal">' + rp(d.masuk) + '</div><div class="kpi-ket ' + (d.tumbuhMasuk >= 0 ? 'naik' : 'turun') + '" style="text-align:right">' + persen(d.tumbuhMasuk) + ' dari periode lalu</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Total Pengeluaran</span><span class="kpi-ikon pink">' + ikon('turun', 20) + '</span></div><div class="kpi-nilai">' + rp(d.keluar) + '</div><div class="kpi-ket" style="text-align:right">' + persen(d.tumbuhKeluar) + ' dari periode lalu</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Laba Bersih</span><span class="kpi-ikon kuning">' + ikon('bank', 20) + '</span></div><div class="kpi-nilai ' + (d.laba < 0 ? 'merah' : 'teal') + '">' + rp(d.laba) + '</div><div class="kpi-ket naik" style="text-align:right">Margin bersih ' + persen(d.margin, false) + '</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Total Transaksi</span><span class="kpi-ikon abu">' + ikon('trx', 20) + '</span></div><div class="kpi-nilai">' + d.n + '</div><div class="kpi-ket" style="text-align:right">' + d.nBU + ' Badan Usaha aktif · ' + esc(d.label) + '</div></div></div>' +
        (st.tampil === 'grafik' ? grafikLap(d) :
          '<section class="kartu tabel-kartu"><div class="kartu-judul"><div><h3>Rincian Transaksi</h3><p>' + esc(d.label) + ' · klik judul kolom untuk mengurutkan</p></div><div class="kontrol-kanan">' +
          UI.pilih('l-jenis', [['', 'Semua jenis'], ['masuk', 'Pemasukan'], ['keluar', 'Pengeluaran']], st.jenis || '') + UI.pilih('l-status', [['', 'Semua status'], ['selesai', 'Selesai'], ['proses', 'Diproses'], ['kunci', 'Terkunci']], st.status || '') + UI.cari('cari-lap', st.q, 'Cari keterangan, nomor, nominal') + '</div></div>' +
          '<div class="tabel-wrap jadi-daftar"><table class="tabel"><thead><tr>' + kol.map(function (k) { var akt = k[0] && st.sort === k[0]; return '<th class="' + (k[0] ? 'urut' : '') + (akt ? ' aktif' : '') + (k[0] === 'nominal' ? ' r' : '') + '"' + (k[0] ? ' data-aksi="urut" data-v="' + k[0] + '"' : '') + '>' + k[1] + (k[0] ? ikon(akt ? (st.dir === 'asc' ? 'panahAtas' : 'panahBawah') : 'urut', 14) : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
          (d.rows.length ? d.rows.map(function (r) {
            var chip = r.sk === 'selesai' ? UI.chip('sukses', r.status, 'cekBulat') : r.sk === 'kunci' ? UI.chip('selesai-biru', r.status, 'gembok') : UI.chip('proses', r.status, 'jam');
            return '<tr class="klik" data-aksi="buka" data-id="' + esc(r.id) + '"><td style="white-space:nowrap">' + esc(tglIndo(r.tgl)) + '</td><td class="ref">' + esc(r.ref) + '</td><td>' + esc(r.bu) + '</td><td>' + esc(r.kat) + '</td><td style="max-width:240px">' + esc(r.ket) + '</td><td>' + chip + '</td><td class="r ' + r.jenis + '" style="white-space:nowrap;font-weight:600">' + (r.jenis === 'masuk' ? '+ ' : '- ') + rp(r.nominal) + '</td></tr>';
          }).join('') : '<tr><td colspan="7">' + UI.kosong('Tidak ada transaksi', 'Coba ubah periode atau filter.', 'laporan') + '</td></tr>') + '</tbody></table></div>' +
          '<div class="daftar-hp">' + d.rows.map(function (r) { return '<a class="baris-hp" href="#/transaksi/' + esc(r.id) + '"><b>' + esc(r.lawan || r.kat) + '</b><span class="r ' + (r.jenis === 'masuk' ? 'naik' : 'turun') + '">' + (r.jenis === 'masuk' ? '+' : '-') + rp(r.nominal) + '</span><span class="kecil-abu">' + esc(tglIndo(r.tgl) + ' · ' + r.ref + ' · ' + r.bu) + '</span><span class="kecil-abu" style="text-align:right">' + esc(r.status) + '</span></a>'; }).join('') + '</div>' +
          UI.halaman(d.hal, d.per, d.total, 'hal') + '</section>');
      if (st.tampil === 'grafik') ctx.nanti(function () {
        Grafik.batang($('#g-lap-tren', ctx.el), d.tren.map(function (t) { t.judul = t.k.length > 7 ? hariIndo(t.k) : namaBulan(t.k); return t; }), { seri: [{ k: 'masuk', warna: WARNA.masuk, label: 'Pemasukan' }, { k: 'keluar', warna: WARNA.keluar, label: 'Pengeluaran' }], garis: { k: 'laba', warna: WARNA.laba, label: 'Laba' }, tinggi: 300, lebar: d.tren.length > 20 ? 8 : 20 });
        Grafik.donat($('#g-lap-k', ctx.el), d.kompKeluar, {}); Grafik.donat($('#g-lap-m', ctx.el), d.kompMasuk, {});
      });
      var segar = function () { st.hal = 1; Router.tampilkan({ diam: true }); };
      ctx.aksi('tampil', function (b) { st.tampil = b.getAttribute('data-v'); Router.tampilkan({ diam: true }); });
      ['bu', 'kat', 'jenis', 'status'].forEach(function (k) { ctx.ubah('l-' + k, function (s) { st[k] = s.value; segar(); }); });
      ctx.ubah('l-periode', function (s) { st.periode = s.value; segar(); });
      ctx.ubah('l-tgl', function () { st.dari = $('#l-dari', ctx.el).value; st.sampai = $('#l-sampai', ctx.el).value; if (st.dari && st.sampai) segar(); });
      ctx.ubah('cari-lap', debounce(function (i) { st.q = i.value.trim(); segar(); }, 350));
      ctx.aksi('urut', function (b) { var k = b.getAttribute('data-v'); if (st.sort === k) st.dir = st.dir === 'asc' ? 'desc' : 'asc'; else { st.sort = k; st.dir = k === 'tgl' || k === 'nominal' ? 'desc' : 'asc'; } st.hal = 1; Router.tampilkan({ diam: true }); });
      ctx.aksi('hal', function (b) { st.hal = +b.getAttribute('data-v'); Router.tampilkan({ diam: true }); });
      ctx.aksi('buka', function (b) { location.hash = '#/transaksi/' + encodeURIComponent(b.getAttribute('data-id')); });
      ctx.aksi('pdf', function (b) { pratinjauLaporan(paramLap(st, true), b); });
      ctx.aksi('excel', function (b) { unduhExcel(paramLap(st, true), b); });
    });
  }
});
function grafikLap(d) {
  var maksBU = d.perBU.reduce(function (m, x) { return Math.max(m, x.masuk, x.keluar); }, 0);
  return '<div class="grid-dua" style="margin-top:0"><section class="kartu"><div class="kartu-judul"><div><h3>Tren Pemasukan, Pengeluaran &amp; Laba</h3><p>' + esc(d.label) + (d.tren.length && d.tren[0].k.length > 7 ? ' · harian' : ' · bulanan') + '</p></div></div><div class="legenda"><span><i style="background:' + WARNA.masuk + '"></i>Pemasukan</span><span><i style="background:' + WARNA.keluar + '"></i>Pengeluaran</span><span><i style="background:' + WARNA.laba + '"></i>Laba</span></div><div id="g-lap-tren"></div></section>' +
    '<section class="kartu"><div class="kartu-judul"><h3>Komposisi Pengeluaran</h3></div><div class="donat-wrap"><div id="g-lap-k"></div>' + Grafik.legendaDonat(d.kompKeluar) + '</div></section></div>' +
    '<div class="grid-dua sama"><section class="kartu"><div class="kartu-judul"><h3>Komposisi Pemasukan</h3></div><div class="donat-wrap"><div id="g-lap-m"></div>' + Grafik.legendaDonat(d.kompMasuk) + '</div></section>' +
    '<section class="kartu"><div class="kartu-judul"><h3>Per Badan Usaha</h3><span class="kecil-abu">teal = masuk · kuning = keluar</span></div>' + (d.perBU.length ? d.perBU.map(function (x) { return '<div style="margin-bottom:10px"><b style="font-size:13px">' + esc(x.nama) + '</b><span class="kecil-abu"> · laba ' + rp(x.laba) + '</span>' + Grafik.barH([{ nama: 'Masuk', nilai: x.masuk }], maksBU, '') + Grafik.barH([{ nama: 'Keluar', nilai: x.keluar }], maksBU, 'kuning') + '</div>'; }).join('') : '<p class="kecil-abu">Belum ada data.</p>') + '</section></div>';
}
function pratinjauLaporan(p, tombol) {
  UI.sibukTombol(tombol, true, 'Menyusun…');
  API.panggil('lap.html', p).then(function (r) {
    UI.sibukTombol(tombol, false);
    var m = Cetak.pratinjau(r.html, 'Pratinjau Laporan — ' + r.label, { sub: r.n + ' transaksi · A4 · tabel tidak terpotong di tengah halaman', tombol: '<button class="btn teal" data-p="drive">' + ikon('unduh', 18) + 'Unduh PDF &amp; Arsipkan ke Drive</button>', saatCetak: function () { catatCetak('Laporan', 'Cetak laporan ' + r.label); } });
    m.el.querySelector('[data-p="drive"]').onclick = function (e) {
      var b = e.currentTarget; UI.sibukTombol(b, true, 'Membuat PDF…');
      T('lap.pdf', p).then(function (h) {
        UI.sibukTombol(b, false);
        if (h.data) { unduhData(h.data, h.nama, 'application/pdf'); UI.toast('PDF tersimpan di Drive & terunduh.', 'sukses', h.url ? { label: 'Buka Drive', fn: function () { window.open(h.url, '_blank'); } } : null); }
        else UI.toast('Mode Demo: laporan tercatat di arsip. Untuk PDF, klik Cetak lalu pilih "Simpan sebagai PDF".', 'info');
      }, function (er) { UI.sibukTombol(b, false); UI.galat(er); });
    };
  }, function (er) { UI.sibukTombol(tombol, false); UI.galat(er); });
}
function unduhExcel(p, b) {
  UI.sibukTombol(b, true, 'Menyiapkan…');
  API.panggil('lap.semua', p).then(function (d) {
    UI.sibukTombol(b, false);
    var r = d.ringkas, nama = ('Laporan_' + r.label + '_' + d.bu).replace(/[^\w\-]+/g, '_').replace(/_+/g, '_') + '.xlsx';
    var atas = [[(BOOT.app.nama || 'SlipFlow') + ' — Laporan Keuangan', 'judul'], [d.bu + ' · Periode ' + r.label + ' · diunduh ' + hariIndo(hariIni()) + ' oleh ' + BOOT.me.nama, 'sub']];
    var blob = Xlsx.buat([
      { nama: 'Ringkasan', atas: atas, kolom: [{ judul: 'Metrik', lebar: 34 }, { judul: 'Nilai', lebar: 22, jenis: 'rp' }],
        baris: [['Total Pemasukan', r.masuk], ['Total Pengeluaran', r.keluar], ['Laba / Rugi Bersih', r.laba]], total: ['Jumlah transaksi: ' + r.n + (r.margin !== null ? ' · margin ' + String(r.margin).replace('.', ',') + '%' : ''), ''] },
      { nama: 'Transaksi', atas: atas, kolom: [{ judul: 'Tanggal', lebar: 13, jenis: 'tgl' }, { judul: 'No. Referensi', lebar: 20 }, { judul: 'ID Transaksi', lebar: 20 }, { judul: 'Badan Usaha', lebar: 24 }, { judul: 'Kategori', lebar: 20 }, { judul: 'Lawan Transaksi', lebar: 24 }, { judul: 'Keterangan', lebar: 34 }, { judul: 'Metode', lebar: 14 }, { judul: 'Status', lebar: 12 }, { judul: 'Masuk', lebar: 16, jenis: 'rp' }, { judul: 'Keluar', lebar: 16, jenis: 'rp' }],
        baris: d.rows.map(function (x) { return [x.tgl, x.ref, x.id, x.bu, x.kat, x.lawan, x.ket, x.metode, x.status, x.jenis === 'masuk' ? x.nominal : '', x.jenis === 'keluar' ? x.nominal : '']; }),
        total: ['Total', '', '', '', '', '', '', '', '', r.masuk, r.keluar] },
      { nama: 'Per Kategori', atas: atas, kolom: [{ judul: 'Kategori Pengeluaran', lebar: 30 }, { judul: 'Total', lebar: 18, jenis: 'rp' }, { judul: 'Porsi (%)', lebar: 12, jenis: 'angka' }],
        baris: d.komposisi.rows.map(function (x) { return [x.nama, x.nilai, x.pct]; }), total: ['Total', d.komposisi.total, 100] }
    ]);
    unduhBlob(blob, nama); UI.toast('Excel terunduh: ' + nama);
  }, function (er) { UI.sibukTombol(b, false); UI.galat(er); });
}

/* ======================= ARSIP & TUTUP PERIODE ======================= */
Router.daftar('arsip', {
  judul: 'Arsip',
  muat: function () { var st = HST.arsip || {}; return [['arsip.list', { bu: st.bu || '', tahun: st.tahun || '' }]]; },
  render: function (ctx) {
    var st = ctx.st, owner = peran() === 'owner'; st.cari = st.cari || 'nota';
    return Q('arsip.list', { bu: st.bu || '', tahun: st.tahun || '' }).then(function (d) {
      if (ctx.basi()) return;
      st.bu = d.bu;
      ctx.el.innerHTML = UI.kepala('Arsip & Tutup Periode', { sub: 'Kelola status periode akuntansi dan unduh arsip laporan resmi.', kotakTgl: true }) +
        '<div class="kontrol"><div class="kontrol-kiri">' + UI.pilih('a-bu', ((BOOT && BOOT.bu) || []).map(function (b) { return [b.id, b.nama]; }), d.bu) + UI.pilih('a-tahun', d.tahunList.map(function (y) { return [y, 'Tahun ' + y]; }), d.tahun) + '</div>' +
        (owner ? '<div class="kontrol-kanan"><button class="btn garis" data-aksi="kunci-tahun">' + ikon('gembok', 18) + 'Kunci s.d. bulan lalu</button></div>' : '') + '</div>' +
        '<div class="grid-kartu">' + (d.bulan.length ? d.bulan.map(function (b) {
          var kunci = b.status === 'terkunci', berjalan = b.ym === hariIni().slice(0, 7);
          return '<article class="kartu kartu-entitas"><div class="ke-kepala"><div class="kt-nama"><h3>' + esc(b.label) + '</h3><p>' + esc(d.buNama) + '</p></div>' + (kunci ? UI.chip('selesai-biru', 'Terkunci', 'gembok') : UI.chip('sukses', 'Terbuka', 'gembokBuka')) + '</div>' +
            '<div class="ke-baris"><span style="display:flex;gap:8px;align-items:center;white-space:nowrap">' + ikon('trx', 16) + b.n + ' transaksi</span>' +
            '<span style="display:flex;gap:8px;flex-shrink:0"><a class="btn mint kecil" href="#/transaksi?' + qs({ bu: d.bu, dari: b.ym + '-01', sampai: akhirBulanS(b.ym) }) + '">Lihat</a>' +
            (owner ? (kunci ? '<button class="btn garis kecil" data-aksi="buka" data-ym="' + b.ym + '">' + ikon('gembokBuka', 14) + 'Buka</button>' : '<button class="btn kuning kecil" data-aksi="kunci" data-ym="' + b.ym + '"' + (berjalan ? ' title="Bulan berjalan — sebaiknya dikunci setelah bulan selesai"' : '') + '>' + ikon('gembok', 14) + 'Kunci</button>') : '') + '</span></div>' +
            (b.pending ? '<p class="kecil-abu turun" style="margin:10px 0 0">' + b.pending + ' pembayaran menunggu verifikasi — selesaikan sebelum dikunci.</p>' : '') +
            (kunci && b.oleh ? '<p class="kecil-abu" style="margin:10px 0 0">Dikunci ' + esc(b.oleh) + ' · ' + esc(waktuIndo(b.pada)) + '</p>' : (b.alasan ? '<p class="kecil-abu" style="margin:10px 0 0">Dibuka: ' + esc(b.alasan) + '</p>' : '')) + '</article>';
        }).join('') : UI.kosong('Belum ada periode', 'Tahun ini belum dimulai.', 'kalender')) + '</div>' +
        '<div class="grid-dua sama"><section class="kartu"><div class="kartu-judul"><h3>Riwayat Laporan PDF</h3><span class="kecil-abu">' + d.laporan.length + ' berkas terarsip</span></div>' +
        (d.laporan.length ? d.laporan.map(function (l) { return '<div class="berkas-baris"><span class="ikon-ubin">' + ikon('fileTeks', 22) + '</span><div><b>' + esc(l.nama) + '</b><small>Diarsipkan ' + esc(waktuIndo(l.pada)) + ' · ' + esc(l.buNama) + (l.ukuran ? ' · ' + Math.round(l.ukuran / 1024) + ' KB' : '') + '</small></div>' + (peran() !== 'viewer' ? '<button class="btn-ikon" data-aksi="unduh" data-id="' + esc(l.file) + '" data-nama="' + esc(l.nama) + '" aria-label="Unduh">' + ikon('unduh', 18) + '</button>' : '') + '</div>'; }).join('') : '<p class="kecil-abu">Belum ada laporan PDF. Buat dari menu Laporan › Unduh PDF.</p>') + '</section>' +
        '<section class="kartu"><div class="kartu-judul"><div><h3>Pencarian Arsip</h3><p>Nota lama dan bukti bayar</p></div></div><div class="kontrol" style="margin-bottom:14px">' + UI.tabs([['nota', 'Nota', 'gambar'], ['bukti', 'Bukti Bayar', 'tagihan']], st.cari, 'cari-jenis') + '</div>' + UI.cari('cari-arsip', st.q, 'Cari nama, nomor, nominal…') + '<div id="hasil-arsip" style="margin-top:12px"></div></section></div>';
      function cari() {
        var w = $('#hasil-arsip', ctx.el); w.innerHTML = '<i class="putar"></i>';
        Q('arsip.cari', { jenis: st.cari, q: st.q || '', bu: d.bu }).then(function (h) {
          if (ctx.basi()) return;
          w.innerHTML = h.rows.length ? h.rows.map(function (x) { return '<div class="berkas-baris"><span class="ikon-ubin">' + ikon(st.cari === 'nota' ? 'gambar' : 'tagihan', 20) + '</span><div><b>' + esc(x.judul) + '</b><small>' + esc(x.sub) + '</small></div><button class="btn-ikon" data-aksi="lihat" data-id="' + esc(x.id) + '" aria-label="Lihat">' + ikon('mata', 18) + '</button>' + (st.cari === 'nota' ? '<a class="btn-ikon" href="#/transaksi/' + esc(x.ref) + '" aria-label="Buka transaksi">' + ikon('kanan', 18) + '</a>' : '') + '</div>'; }).join('') : '<p class="kecil-abu">Tidak ada hasil.</p>';
        }, function (er) { w.innerHTML = '<p class="kecil-abu">' + esc(er.message) + '</p>'; });
      }
      ctx.nanti(cari);
      ctx.ubah('a-bu', function (s) { st.bu = s.value; Router.tampilkan({ diam: true }); });
      ctx.ubah('a-tahun', function (s) { st.tahun = s.value; Router.tampilkan({ diam: true }); });
      ctx.aksi('cari-jenis', function (b) { st.cari = b.getAttribute('data-v'); $$('[data-aksi="cari-jenis"]', ctx.el).forEach(function (t) { t.classList.toggle('aktif', t === b); }); cari(); });
      ctx.ubah('cari-arsip', debounce(function (i) { st.q = i.value.trim(); cari(); }, 300));
      ctx.aksi('lihat', function (b) { lihatBerkas(b.getAttribute('data-id'), st.cari === 'nota' ? 'Foto Nota' : 'Bukti Bayar'); });
      ctx.aksi('unduh', function (b) {
        UI.sibukTombol(b, true, '');
        Q('berkas.lihat', { id: b.getAttribute('data-id') }).then(function (f) { UI.sibukTombol(b, false); if (f.data) { unduhData(f.data, b.getAttribute('data-nama'), f.mime); T('audit.catat', { aksi: 'unduh', id: b.getAttribute('data-nama'), detail: 'Unduh arsip laporan PDF' }, { diam: true }).catch(function () { }); } else window.open(f.url, '_blank'); }, function (er) { UI.sibukTombol(b, false); UI.galat(er); });
      });
      ctx.aksi('kunci', function (b) {
        var ym = b.getAttribute('data-ym');
        UI.konfirmasi('Kunci ' + namaBulan(ym) + '?', 'Transaksi ' + d.buNama + ' pada bulan ini tidak bisa ditambah, diubah, atau dihapus sampai Owner membukanya kembali (dengan alasan).', { label: 'Kunci Periode' }).then(function (y) {
          if (!y) return; T('arsip.kunci', { bu: d.bu, tahun: ym.slice(0, 4), bulan: +ym.slice(5, 7) }, { sesudah: sesudahHal() }).then(function () { UI.toast('Periode ' + namaBulan(ym) + ' dikunci.'); Router.muatUlang(); }, UI.galat);
        });
      });
      ctx.aksi('buka', function (b) {
        var ym = b.getAttribute('data-ym');
        UI.konfirmasi('Buka kembali ' + namaBulan(ym) + '?', 'Data periode ini akan bisa diubah lagi. Alasan wajib diisi dan dicatat di Audit Log.', { label: 'Buka Periode', bahaya: true, input: 'Alasan membuka periode', placeholder: 'Contoh: koreksi faktur pajak' }).then(function (al) {
          if (!al) return; T('arsip.buka', { bu: d.bu, tahun: ym.slice(0, 4), bulan: +ym.slice(5, 7), alasan: al }, { sesudah: sesudahHal() }).then(function () { UI.toast('Periode dibuka kembali.'); Router.muatUlang(); }, UI.galat);
        });
      });
      ctx.aksi('kunci-tahun', function () {
        var akhir = tambahBulanS(hariIni().slice(0, 7), -1), sama = akhir.slice(0, 4) === d.tahun;
        if (d.tahun > akhir.slice(0, 4)) return UI.toast('Belum ada bulan yang selesai di tahun ini.', 'info');
        UI.konfirmasi('Kunci semua bulan ' + (sama ? 's.d. ' + namaBulan(akhir) : 'tahun ' + d.tahun) + '?', 'Berlaku untuk ' + d.buNama + '. Bulan yang sudah terkunci dilewati.', { label: 'Kunci' }).then(function (y) {
          if (!y) return;
          T('arsip.kunci', { bu: d.bu, tahun: d.tahun, sampai: sama ? +akhir.slice(5, 7) : 12 }, { sesudah: sesudahHal() })
            .then(function (r) { UI.toast(r.dikunci ? r.dikunci + ' periode dikunci.' : 'Semua periode sudah terkunci.'); Router.muatUlang(); }, UI.galat);
        });
      });
    });
  }
});
