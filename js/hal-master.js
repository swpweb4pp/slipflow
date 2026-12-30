/* SlipFlow — Badan Usaha (+ analisa & perbandingan), Kategori, Kontak CRM & Blast WA (PRD §5.3, §5.4) */
'use strict';
function opsiBulan(n) { var out = [], ym = hariIni().slice(0, 7); for (var i = 0; i < (n || 24); i++) { var x = tambahBulanS(ym, -i); out.push([x, namaBulan(x)]); } return out; }
function opsiTahun(n) { var y = +hariIni().slice(0, 4), out = []; for (var i = 0; i < (n || 6); i++) out.push([String(y - i), String(y - i)]); return out; }
function tumbuhHtml(n, kebalik) { if (n === null || n === undefined) return '<span class="kecil-abu">—</span>'; var baik = kebalik ? n <= 0 : n >= 0; return '<span class="' + (baik ? 'naik' : 'turun') + '">' + ikon(n >= 0 ? 'panahAtas' : 'panahBawah', 14) + persen(n) + '</span>'; }

/* ======================= BADAN USAHA ======================= */
Router.daftar('badan-usaha', {
  judul: 'Badan Usaha',
  muat: function (q, sub) {
    var st = HST['badan-usaha'] || {};
    if (sub === 'bandingkan') return [['bu.analisa', { ids: st.banding || [], mode: st.mode || 'bulan', periode: st.periode || '' }]];
    if (sub) return [['bu.list', {}], ['bu.analisa', { ids: [sub], mode: st.mode || 'bulan', periode: st.periode || '' }]];
    return [['bu.list', {}]];
  },
  render: function (ctx) { return ctx.sub === 'bandingkan' ? renderBanding(ctx) : ctx.sub ? renderAnalisa(ctx) : renderBU(ctx); }
});
function renderBU(ctx) {
  var st = ctx.st, owner = peran() === 'owner'; st.tab = st.tab || 'semua';
  return Q('bu.list', {}).then(function (rows) {
    if (ctx.basi()) return;
    var n = { semua: rows.length, aktif: rows.filter(function (b) { return b.status === 'aktif'; }).length };
    n.nonaktif = n.semua - n.aktif;
    ctx.el.innerHTML = UI.kepala('Badan Usaha', { sub: 'Kelola entitas bisnis, saldo awal, dan hak akses tim keuangan.',
      tombol: (rows.length > 1 ? '<a class="btn mint" href="#/badan-usaha/bandingkan">' + ikon('bandingkan', 18) + 'Bandingkan</a>' : '') + (owner ? '<button class="btn kuning" data-aksi="baru">' + ikon('tambah', 18) + 'Tambah Badan Usaha</button>' : '') }) +
      '<div class="kontrol">' + UI.tabs([['semua', 'Semua (' + n.semua + ')'], ['aktif', 'Aktif (' + n.aktif + ')'], ['nonaktif', 'Nonaktif (' + n.nonaktif + ')']], st.tab) +
      '<div class="kontrol-kanan">' + UI.cari('cari-bu', st.q, 'Cari nama badan usaha...') + '</div></div><div class="grid-kartu" id="grid-bu"></div>';
    function isi() {
      var q = (st.q || '').toLowerCase(), daftar = rows.filter(function (b) { return (st.tab === 'semua' || b.status === st.tab) && (!q || (b.nama + ' ' + b.alamat).toLowerCase().indexOf(q) >= 0); });
      $('#grid-bu', ctx.el).innerHTML = daftar.length ? daftar.map(function (b) {
        return '<article class="kartu kartu-entitas kartu-trx" data-aksi="analisa" data-id="' + esc(b.id) + '"><div class="ke-kepala">' + UI.avatar(b.nama, b.warna || warnaDari(b.nama)) +
          '<div class="kt-nama"><h3 title="' + esc(b.nama) + '">' + esc(b.nama) + '</h3><p title="' + esc(b.alamat) + '">' + esc(b.alamat || b.id) + '</p></div>' +
          (b.status === 'aktif' ? UI.chip('sukses', 'Aktif', 'cekBulat') : UI.chip('abu', 'Nonaktif', 'jeda')) + '</div>' +
          '<div class="ke-baris"><span>Saldo Awal</span><b>' + rp(b.saldoAwal) + '</b></div>' +
          '<div class="ke-baris"><span>Saldo berjalan · ' + b.nBulan + ' trx bulan ini</span><span class="' + (b.saldo < 0 ? 'turun' : '') + '" style="font-weight:600">' + rp(b.saldo) + '</span></div>' +
          '<div class="ke-tombol">' + (owner ? '<button class="btn mint" data-aksi="akses" data-id="' + esc(b.id) + '">' + ikon('aksesUser', 18) + 'Kelola Akses</button>' : '<button class="btn mint" data-aksi="analisa" data-id="' + esc(b.id) + '">' + ikon('grafik', 18) + 'Lihat Analisa</button>') + '</div></article>';
      }).join('') : UI.kosong('Tidak ada badan usaha', owner ? 'Tambahkan PT, CV, atau toko yang Anda kelola.' : 'Belum ada badan usaha yang bisa Anda akses.', 'bu');
    }
    isi();
    ctx.aksi('tab', function (b) { st.tab = b.getAttribute('data-v'); $$('.tab', ctx.el).forEach(function (t) { t.classList.toggle('aktif', t === b); }); isi(); });
    ctx.ubah('cari-bu', debounce(function (i) { st.q = i.value.trim(); isi(); }, 200));
    ctx.aksi('analisa', function (b) { location.hash = '#/badan-usaha/' + b.getAttribute('data-id'); });
    ctx.aksi('akses', function (b) { kelolaAkses(rows.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]); });
    ctx.aksi('baru', function () { formBU(null); });
  });
}
function formBU(b) {
  var m = UI.modal({ judul: b ? 'Ubah Badan Usaha' : 'Tambah Badan Usaha', sub: b ? b.id : 'Badan usaha tidak dihapus; jika tidak dipakai lagi, ubah statusnya menjadi nonaktif.', cekKotor: true,
    isi: '<div class="form-grid">' + UI.medan('nama', 'Nama Badan Usaha', '<input id="bu-nama" maxlength="120" value="' + esc(b ? b.nama : '') + '" placeholder="PT / CV / Toko …" autofocus>', { kelas: 'penuh', wajib: true }) +
      UI.medan('alamat', 'Alamat', '<textarea id="bu-alamat" rows="2" maxlength="300" placeholder="Tampil di kop laporan">' + esc(b ? b.alamat : '') + '</textarea>', { kelas: 'penuh' }) +
      UI.medan('telepon', 'Telepon', '<input id="bu-telp" maxlength="30" value="' + esc(b ? b.telepon : '') + '">') + UI.medan('npwp', 'NPWP', '<input id="bu-npwp" maxlength="40" value="' + esc(b ? b.npwp : '') + '">') +
      UI.medan('saldoAwal', 'Saldo Awal (Rp)', inputRp('bu-saldo', b ? b.saldoAwal : 0), { bantu: 'Angka awal sebelum transaksi pertama.' }) +
      UI.medan('warna', 'Warna Avatar', '<div class="segmen-form"><label><input type="radio" name="bu-warna" value="teal"' + (!b || b.warna !== 'kuning' ? ' checked' : '') + '><span>Teal</span></label><label><input type="radio" name="bu-warna" value="kuning"' + (b && b.warna === 'kuning' ? ' checked' : '') + '><span>Kuning</span></label></div>') + '</div>',
    kaki: (b ? '<div class="kiri"><button class="btn ' + (b.status === 'aktif' ? 'bahaya-muda' : 'mint') + ' kecil" data-f="status">' + ikon(b.status === 'aktif' ? 'jeda' : 'cekBulat', 16) + (b.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button></div>' : '') + '<button class="btn mint" data-f="batal">Batal</button><button class="btn kuning" data-f="ok">Simpan</button>' });
  var el = m.el; pasangRp(el);
  el.querySelector('[data-f="batal"]').onclick = function () { m.tutup(); };
  var sb = el.querySelector('[data-f="status"]');
  if (sb) sb.onclick = function () {
    var ke = b.status === 'aktif' ? 'nonaktif' : 'aktif';
    UI.konfirmasi((ke === 'nonaktif' ? 'Nonaktifkan ' : 'Aktifkan ') + b.nama + '?', ke === 'nonaktif' ? 'Badan usaha nonaktif tidak bisa dipakai untuk transaksi baru. Data lama tetap ada.' : 'Badan usaha bisa dipakai lagi untuk transaksi baru.', { label: ke === 'nonaktif' ? 'Nonaktifkan' : 'Aktifkan', bahaya: ke === 'nonaktif' })
      .then(function (y) { if (!y) return; T('bu.status', { id: b.id, status: ke }, { sesudah: sesudahHal() }).then(function () { m.tutup(true); UI.toast('Status diperbarui.'); Router.muatUlang(); }, UI.galat); });
  };
  el.querySelector('[data-f="ok"]').onclick = function (e) {
    var t = e.currentTarget; UI.sibukTombol(t, true);
    T('bu.simpan', { id: b ? b.id : '', nama: $('#bu-nama', el).value, alamat: $('#bu-alamat', el).value, telepon: $('#bu-telp', el).value, npwp: $('#bu-npwp', el).value, saldoAwal: angkaDari($('#bu-saldo', el).value), warna: (el.querySelector('input[name="bu-warna"]:checked') || {}).value }, { sesudah: sesudahHal() })
      .then(function (r) { m.tutup(true); UI.toast(b ? 'Badan usaha diperbarui.' : 'Badan usaha ' + r.id + ' ditambahkan.'); Router.muatUlang(); }, function (er) { UI.sibukTombol(t, false); UI.tandaiGalat(el, er.fields); UI.galat(er); });
  };
}
function kelolaAkses(b) {
  var m = UI.modal({ judul: 'Kelola Akses', sub: b.nama + ' · pilih pengguna yang boleh melihat & mencatat untuk badan usaha ini', isi: '<div class="layar-muat"><i class="putar besar"></i></div>', kaki: '<a class="btn garis" href="#/pengaturan?tab=pengguna">' + ikon('users', 16) + 'Atur Pengguna</a><button class="btn mint" data-f="batal">Batal</button><button class="btn kuning" data-f="ok" disabled>Simpan</button>' });
  m.el.querySelector('[data-f="batal"]').onclick = function () { m.tutup(true); };
  m.el.querySelector('a').onclick = function () { m.tutup(true); };
  Q('bu.akses', { id: b.id }, { paksa: true }).then(function (rows) {
    m.el.querySelector('.modal-isi').innerHTML = rows.length ? '<div class="pilihan-grid">' + rows.map(function (u) {
      return '<label class="pilihan"><input type="checkbox" value="' + esc(u.email) + '"' + (u.punya ? ' checked' : '') + (u.semua ? ' disabled' : '') + '><span><b>' + esc(u.nama) + '</b><br><small class="kecil-abu">' + esc(u.label + (u.semua ? ' · semua badan usaha' : '') + (u.status !== 'aktif' ? ' · nonaktif' : '')) + '</small></span></label>';
    }).join('') + '</div>' : UI.kosong('Belum ada pengguna', 'Tambahkan pengguna di Pengaturan.', 'users');
    var ok = m.el.querySelector('[data-f="ok"]'); ok.disabled = false;
    ok.onclick = function () {
      UI.sibukTombol(ok, true);
      var emails = $$('input[type="checkbox"]:checked:not(:disabled)', m.el).map(function (i) { return i.value; });
      T('bu.aksesSimpan', { id: b.id, emails: emails }, { sesudah: sesudahHal() }).then(function (r) { m.tutup(true); UI.toast(r.berubah ? r.berubah + ' hak akses diperbarui.' : 'Tidak ada perubahan.'); }, function (er) { UI.sibukTombol(ok, false); UI.galat(er); });
    };
  }, function (er) { m.el.querySelector('.modal-isi').innerHTML = UI.galatHal(er); });
}
function renderAnalisa(ctx) {
  var st = ctx.st; st.mode = st.mode || 'bulan';
  return Promise.all([Q('bu.list', {}), Q('bu.analisa', { ids: [ctx.sub], mode: st.mode, periode: st.periode || '' })]).then(function (h) {
    if (ctx.basi()) return;
    var b = h[0].filter(function (x) { return x.id === ctx.sub; })[0], a = h[1], r = a.rows[0];
    if (!b || !r) { ctx.el.innerHTML = UI.kosong('Badan usaha tidak ditemukan', 'Mungkin Anda tidak punya akses.', 'bu', '<a class="btn mint" href="#/badan-usaha">Kembali</a>'); return; }
    var owner = peran() === 'owner';
    ctx.el.innerHTML = UI.kepala(b.nama, { kembali: ['#/badan-usaha', 'Kembali ke Badan Usaha'], chip: b.status === 'aktif' ? UI.chip('sukses besar', 'Aktif', 'cekBulat') : UI.chip('abu besar', 'Nonaktif', 'jeda'), sub: 'Analisa perkembangan · ' + a.label + ' dibanding ' + a.labelLalu,
      tombol: '<a class="btn mint" href="#/transaksi?bu=' + esc(b.id) + '">' + ikon('trx', 18) + 'Transaksi</a>' + (owner ? '<button class="btn garis" data-aksi="akses">' + ikon('aksesUser', 18) + 'Akses</button><button class="btn kuning" data-aksi="ubah">' + ikon('pensil', 18) + 'Ubah</button>' : '') }) +
      '<div class="kontrol"><div class="kontrol-kiri"><div class="segmen">' + [['bulan', 'Bulanan'], ['tahun', 'Tahunan']].map(function (x) { return '<button class="tab' + (st.mode === x[0] ? ' aktif' : '') + '" data-aksi="mode" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      UI.pilih('an-periode', st.mode === 'tahun' ? opsiTahun() : opsiBulan(), a.periode, { label: 'Periode' }) + '</div></div>' +
      '<div class="grid-kpi">' +
      '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Pemasukan</span><span class="kpi-ikon mint">' + ikon('naik', 20) + '</span></div><div class="kpi-nilai teal">' + rp(r.masuk) + '</div><div class="kpi-ket" style="text-align:right">' + tumbuhHtml(r.tumbuhMasuk) + ' vs ' + esc(a.labelLalu) + '</div></div>' +
      '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Pengeluaran</span><span class="kpi-ikon kuning">' + ikon('turun', 20) + '</span></div><div class="kpi-nilai">' + rp(r.keluar) + '</div><div class="kpi-ket" style="text-align:right">' + tumbuhHtml(r.tumbuhKeluar, true) + ' vs ' + esc(a.labelLalu) + '</div></div>' +
      '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Laba / Rugi</span><span class="kpi-ikon abu">' + ikon('bank', 20) + '</span></div><div class="kpi-nilai ' + (r.laba < 0 ? 'merah' : '') + '">' + rp(r.laba) + '</div><div class="kpi-ket" style="text-align:right">' + tumbuhHtml(r.tumbuhLaba) + ' · margin ' + persen(r.margin, false) + '</div></div>' +
      '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Rasio Pengeluaran / Pemasukan</span><span class="kpi-ikon ' + (r.rasio > 100 ? 'pink' : 'teal') + '">' + ikon('persen', 20) + '</span></div><div class="kpi-nilai' + (r.rasio > 100 ? ' merah' : '') + '">' + persen(r.rasio, false) + '</div><div class="kpi-ket" style="text-align:right">' + r.n + ' transaksi</div></div></div>' +
      '<div class="grid-dua"><section class="kartu"><div class="kartu-judul"><div><h3>Perkembangan 12 Bulan</h3><p>Batang: pemasukan & pengeluaran · garis: laba</p></div></div><div class="legenda"><span><i style="background:' + WARNA.masuk + '"></i>Pemasukan</span><span><i style="background:' + WARNA.keluar + '"></i>Pengeluaran</span><span><i style="background:' + WARNA.laba + '"></i>Laba</span></div><div id="g-an"></div></section>' +
      '<div class="tumpuk"><section class="kartu"><div class="kartu-judul"><h3>Pengeluaran Terbesar</h3><span class="kecil-abu">' + esc(a.label) + '</span></div>' + (r.topKeluar.length ? Grafik.barH(r.topKeluar.map(function (x) { return { nama: x.nama, nilai: x.nilai }; }), r.topKeluar[0].nilai, 'kuning') : '<p class="kecil-abu">Belum ada pengeluaran.</p>') + '</section>' +
      '<section class="kartu"><div class="kartu-judul"><h3>Profil</h3></div>' + [['Kode', b.id], ['Alamat', b.alamat || '-'], ['Telepon', b.telepon || '-'], ['NPWP', b.npwp || '-'], ['Saldo awal', rp(b.saldoAwal)], ['Saldo berjalan', rp(b.saldo)], ['Pengguna berakses', b.nUser + ' orang']].map(function (x) { return '<div class="baris-info"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</section></div></div>';
    ctx.nanti(function () { Grafik.batang($('#g-an', ctx.el), r.seri.map(function (t) { t.judul = namaBulan(t.k); return t; }), { seri: [{ k: 'masuk', warna: WARNA.masuk, label: 'Pemasukan' }, { k: 'keluar', warna: WARNA.keluar, label: 'Pengeluaran' }], garis: { k: 'laba', warna: WARNA.laba, label: 'Laba' }, tinggi: 300, lebar: 16, tebalAkhir: true }); });
    ctx.aksi('mode', function (x) { st.mode = x.getAttribute('data-v'); st.periode = ''; Router.tampilkan({ diam: true }); });
    ctx.ubah('an-periode', function (s) { st.periode = s.value; Router.tampilkan({ diam: true }); });
    ctx.aksi('ubah', function () { formBU(b); });
    ctx.aksi('akses', function () { kelolaAkses(b); });
  });
}
function renderBanding(ctx) {
  var st = ctx.st; st.mode = st.mode || 'bulan';
  return Promise.all([Q('bu.list', {}), Q('bu.analisa', { ids: st.banding || [], mode: st.mode, periode: st.periode || '' })]).then(function (h) {
    if (ctx.basi()) return;
    var semua = h[0], a = h[1], dipilih = a.rows.map(function (r) { return r.id; });
    var metrik = [['Pemasukan', 'masuk', rp], ['Pengeluaran', 'keluar', rp], ['Laba / Rugi', 'laba', rp], ['Pertumbuhan pemasukan', 'tumbuhMasuk', function (v) { return tumbuhHtml(v); }], ['Pertumbuhan pengeluaran', 'tumbuhKeluar', function (v) { return tumbuhHtml(v, true); }],
      ['Rasio pengeluaran / pemasukan', 'rasio', function (v) { return persen(v, false); }], ['Margin bersih', 'margin', function (v) { return persen(v, false); }], ['Jumlah transaksi', 'n', String], ['Kategori pengeluaran terbesar', 'topKeluar', function (v) { return v && v[0] ? esc(v[0].nama) : '-'; }]];
    ctx.el.innerHTML = UI.kepala('Bandingkan Badan Usaha', { kembali: ['#/badan-usaha', 'Kembali ke Badan Usaha'], sub: 'Tampilan berdampingan pada periode yang sama · ' + a.label + ' vs ' + a.labelLalu }) +
      '<div class="pemilih-bu">' + semua.map(function (b) { return '<button class="tab' + (dipilih.indexOf(b.id) >= 0 ? ' aktif' : '') + '" data-aksi="pilih-bu" data-id="' + esc(b.id) + '">' + esc(b.nama) + '</button>'; }).join('') + '</div>' +
      '<div class="kontrol"><div class="kontrol-kiri"><div class="segmen">' + [['bulan', 'Bulanan'], ['tahun', 'Tahunan']].map(function (x) { return '<button class="tab' + (st.mode === x[0] ? ' aktif' : '') + '" data-aksi="mode" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      UI.pilih('bd-periode', st.mode === 'tahun' ? opsiTahun() : opsiBulan(), a.periode) + '</div><span class="kecil-abu">Pilih 2–6 badan usaha</span></div>' +
      '<section class="kartu tabel-kartu"><div class="tabel-wrap"><table class="tabel bandingkan"><thead><tr><th>Metrik</th>' + a.rows.map(function (r) { return '<th>' + esc(r.nama) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      metrik.map(function (m) { return '<tr><td>' + m[0] + '</td>' + a.rows.map(function (r) { return '<td>' + m[2](r[m[1]]) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="kartu" style="margin-top:24px"><div class="kartu-judul"><h3>Pemasukan vs Pengeluaran</h3><span class="kecil-abu">' + esc(a.label) + '</span></div><div class="legenda"><span><i style="background:' + WARNA.masuk + '"></i>Pemasukan</span><span><i style="background:' + WARNA.keluar + '"></i>Pengeluaran</span></div><div id="g-bd"></div></section>';
    ctx.nanti(function () { Grafik.batang($('#g-bd', ctx.el), a.rows.map(function (r) { return { label: inisial(r.nama), judul: r.nama, masuk: r.masuk, keluar: r.keluar }; }), { seri: [{ k: 'masuk', warna: WARNA.masuk, label: 'Pemasukan' }, { k: 'keluar', warna: WARNA.keluar, label: 'Pengeluaran' }], tinggi: 280, lebar: 36 }); });
    ctx.aksi('pilih-bu', function (b) {
      var id = b.getAttribute('data-id'), x = dipilih.slice(), i = x.indexOf(id);
      if (i >= 0) { if (x.length <= 1) return; x.splice(i, 1); } else { if (x.length >= 6) return UI.toast('Maksimal 6 badan usaha.', 'info'); x.push(id); }
      st.banding = x; Router.tampilkan({ diam: true });
    });
    ctx.aksi('mode', function (x) { st.mode = x.getAttribute('data-v'); st.periode = ''; Router.tampilkan({ diam: true }); });
    ctx.ubah('bd-periode', function (s) { st.periode = s.value; Router.tampilkan({ diam: true }); });
  });
}

/* ======================= KATEGORI ======================= */
var IKON_KAT = ['obeng', 'users', 'kotak', 'bank', 'megafon', 'toko', 'kartu', 'koin', 'truk', 'rumah', 'kopi', 'petir', 'persen', 'tas', 'globe', 'layar'];
Router.daftar('kategori', {
  judul: 'Kategori',
  muat: function () { var st = HST.kategori || {}; return [['kat.list', { bulan: st.bulan || '', bu: st.bu || '' }]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'semua';
    return Q('kat.list', { bulan: st.bulan || '', bu: st.bu || '' }).then(function (d) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = UI.kepala('Kategori', { sub: 'Kategori pemasukan & pengeluaran, sub-kategori, dan batas anggaran per bulan.', tombol: '<button class="btn kuning" data-aksi="baru">' + ikon('tambah', 18) + 'Tambah Kategori</button>' }) +
        '<div class="kontrol">' + UI.tabs([['semua', 'Semua'], ['masuk', 'Masuk'], ['keluar', 'Keluar']], st.tab) +
        '<div class="kontrol-kanan">' + UI.pilih('kat-bu', opsiBU('Semua Badan Usaha'), st.bu || '') + UI.pilih('kat-bulan', opsiBulan(12), d.bulan) + '</div></div><div class="grid-kartu" id="grid-kat"></div>';
      function isi() {
        var rows = d.rows.filter(function (k) { return st.tab === 'semua' || k.jenis === st.tab; });
        $('#grid-kat', ctx.el).innerHTML = rows.length ? rows.map(function (k, i) {
          var lewat = k.jenis === 'keluar' && k.pct !== null && k.pct > 100, warn = k.pct !== null && k.pct >= 80;
          var ubin = k.jenis === 'masuk' ? 'mint' : lewat ? 'pink' : ['abu', 'kuning'][i % 2];
          var barKelas = k.jenis === 'masuk' ? '' : lewat ? 'merah' : warn ? 'kuning' : '';
          return '<article class="kartu kartu-entitas kartu-trx' + (lewat ? ' lewat' : '') + (k.status !== 'aktif' ? '" style="opacity:.62' : '') + '" data-aksi="ubah" data-id="' + esc(k.id) + '"><div class="ke-kepala"><span class="ikon-ubin ' + ubin + '">' + ikon(k.ikon || (k.jenis === 'masuk' ? 'toko' : 'kotak'), 22) + '</span>' +
            '<div class="kt-nama"><h3>' + esc(k.nama) + '</h3><p>' + (k.indukNama ? 'Sub dari ' + esc(k.indukNama) + ' · ' : (k.anak ? k.anak + ' sub-kategori · ' : '')) + k.n + ' transaksi ' + esc(d.bulan === hariIni().slice(0, 7) ? 'bulan ini' : namaBulan(d.bulan)) + '</p></div>' +
            (k.status !== 'aktif' ? UI.chip('abu', 'Nonaktif', 'jeda') : k.jenis === 'masuk' ? UI.chip('sukses', 'Masuk', '') : UI.chip('selesai-biru', 'Keluar', '')) + '</div>' +
            (k.batas ? '<div class="anggaran-label">' + (lewat ? UI.chip('bahaya', 'Melebihi Anggaran', 'awas') : '<span>' + (k.jenis === 'masuk' ? 'Target Pemasukan' : 'Realisasi Anggaran') + '</span>') + '<b class="' + (lewat ? 'turun' : warn && k.jenis === 'keluar' ? '' : 'naik') + '" style="' + (warn && !lewat && k.jenis === 'keluar' ? 'color:#8A6A00' : '') + '">' + k.pct + '%</b></div>' +
              '<div class="bar ' + barKelas + '"><i style="width:' + Math.min(100, k.pct) + '%"></i></div><div class="kecil-abu">' + rp(k.total) + ' dari ' + rp(k.batas) + '</div>'
              : '<div class="anggaran-label"><span>Total bulan ini</span><b>' + rp(k.total) + '</b></div><div class="kecil-abu" style="margin-top:8px">Belum ada batas anggaran.</div>') + '</article>';
        }).join('') : UI.kosong('Belum ada kategori', 'Tambahkan kategori pemasukan & pengeluaran.', 'kategori');
      }
      isi();
      ctx.aksi('tab', function (b) { st.tab = b.getAttribute('data-v'); $$('.tab', ctx.el).forEach(function (t) { t.classList.toggle('aktif', t === b); }); isi(); });
      ctx.ubah('kat-bu', function (s) { st.bu = s.value; Router.tampilkan({ diam: true }); });
      ctx.ubah('kat-bulan', function (s) { st.bulan = s.value; Router.tampilkan({ diam: true }); });
      ctx.aksi('baru', function () { formKat(null, d.rows); });
      ctx.aksi('ubah', function (b) { formKat(d.rows.filter(function (k) { return k.id === b.getAttribute('data-id'); })[0], d.rows); });
    });
  }
});
function formKat(k, semua) {
  var jenis = k ? k.jenis : 'keluar';
  var induk = function (j) { return [['', '— Tidak ada (kategori utama) —']].concat(semua.filter(function (x) { return x.jenis === j && !x.induk && (!k || x.id !== k.id) && x.status === 'aktif'; }).map(function (x) { return [x.id, x.nama]; })); };
  var m = UI.modal({ judul: k ? 'Ubah Kategori' : 'Tambah Kategori', sub: k ? k.id + (k.pakai ? ' · dipakai ' + k.pakai + ' transaksi' : '') : 'Kategori yang sudah dipakai tidak bisa dihapus, hanya dinonaktifkan.', cekKotor: true,
    isi: '<div class="form-grid">' + UI.medan('nama', 'Nama Kategori', '<input id="k-nama" maxlength="60" value="' + esc(k ? k.nama : '') + '" autofocus>', { kelas: 'penuh', wajib: true }) +
      UI.medan('jenis', 'Jenis', '<div class="segmen-form"><label><input type="radio" name="k-jenis" value="masuk"' + (jenis === 'masuk' ? ' checked' : '') + '><span>' + ikon('panahBawah', 16) + 'Masuk</span></label><label><input type="radio" name="k-jenis" value="keluar"' + (jenis === 'keluar' ? ' checked' : '') + '><span class="keluar">' + ikon('panahAtas', 16) + 'Keluar</span></label></div>', { kelas: 'penuh' }) +
      UI.medan('induk', 'Induk (sub-kategori)', '<select id="k-induk">' + opsiHtml(induk(jenis), k ? k.induk : '') + '</select>') +
      UI.medan('batas', 'Batas Anggaran / Target per Bulan', inputRp('k-batas', k ? k.batas : 0, 'Opsional'), { bantu: 'Peringatan kuning di 80%, merah bila terlampaui.' }) +
      '<div class="medan penuh"><span>Ikon</span><div class="ikon-pilih">' + IKON_KAT.map(function (n) { return '<label title="' + n + '"><input type="radio" name="k-ikon" value="' + n + '"' + ((k ? k.ikon : 'kotak') === n ? ' checked' : '') + '>' + ikon(n, 20) + '</label>'; }).join('') + '</div></div></div>',
    kaki: (k ? '<div class="kiri">' + (k.pakai || k.anak ? '' : '<button class="btn bahaya-muda kecil" data-f="hapus">' + ikon('sampah', 16) + 'Hapus</button>') + '<button class="btn garis kecil" data-f="status">' + (k.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button></div>' : '') +
      '<button class="btn mint" data-f="batal">Batal</button><button class="btn kuning" data-f="ok">Simpan</button>' });
  var el = m.el; pasangRp(el);
  el.addEventListener('change', function (e) { if (e.target.name === 'k-jenis') $('#k-induk', el).innerHTML = opsiHtml(induk(e.target.value), ''); });
  el.querySelector('[data-f="batal"]').onclick = function () { m.tutup(); };
  function status(st) { T('kat.status', { id: k.id, status: st }, { sesudah: sesudahHal() }).then(function () { m.tutup(true); UI.toast(st === 'dihapus' ? 'Kategori dihapus.' : 'Status kategori: ' + st + '.'); Router.muatUlang(); }, UI.galat); }
  var hb = el.querySelector('[data-f="hapus"]'); if (hb) hb.onclick = function () { UI.konfirmasi('Hapus kategori ' + k.nama + '?', 'Kategori ini belum pernah dipakai, jadi aman dihapus.', { label: 'Hapus', bahaya: true }).then(function (y) { if (y) status('dihapus'); }); };
  var sb = el.querySelector('[data-f="status"]'); if (sb) sb.onclick = function () { status(k.status === 'aktif' ? 'nonaktif' : 'aktif'); };
  el.querySelector('[data-f="ok"]').onclick = function (e) {
    var t = e.currentTarget; UI.sibukTombol(t, true);
    T('kat.simpan', { id: k ? k.id : '', nama: $('#k-nama', el).value, jenis: (el.querySelector('input[name="k-jenis"]:checked') || {}).value, induk: $('#k-induk', el).value, batas: angkaDari($('#k-batas', el).value), ikon: (el.querySelector('input[name="k-ikon"]:checked') || {}).value }, { sesudah: sesudahHal() })
      .then(function () { m.tutup(true); UI.toast('Kategori tersimpan.'); Router.muatUlang(); }, function (er) { UI.sibukTombol(t, false); UI.tandaiGalat(el, er.fields); UI.galat(er); });
  };
}

/* ======================= KONTAK (CRM) & BLAST ======================= */
function paramKontak(st) { return { jenis: st.tab && st.tab !== 'semua' ? st.tab : '', tag: st.tag || '', q: st.q || '' }; }
function chipWA(k) { return k.statusWA === 'Terdaftar' ? UI.chip('sukses', 'WA Terdaftar', 'cekBulat') : k.statusWA === 'Tidak Terdaftar' ? UI.chip('bahaya', 'Bukan WA', 'silang') : k.wa ? UI.chip('abu', 'Belum dicek', 'jam') : UI.chip('abu', 'Tanpa WA', ''); }
Router.daftar('kontak', {
  judul: 'Kontak',
  muat: function () { return [['kontak.list', paramKontak(HST.kontak || {})]]; },
  render: function (ctx) {
    var st = ctx.st; st.tab = st.tab || 'semua';
    return Q('kontak.list', paramKontak(st)).then(function (d) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = UI.kepala('Kontak', { sub: 'Pelanggan & pemasok: nomor WhatsApp, riwayat pesan, dan pesan massal.',
        tombol: '<button class="btn mint" data-aksi="sinkron">' + ikon('segarkan', 18) + 'Sinkron' + (d.belumSinkron ? ' (' + d.belumSinkron + ')' : '') + '</button><button class="btn mint" data-aksi="blast">' + ikon('kirim', 18) + 'Pesan Massal</button><button class="btn kuning" data-aksi="baru">' + ikon('tambah', 18) + 'Tambah Kontak</button>' }) +
        '<div class="kontrol">' + UI.tabs([['semua', 'Semua (' + d.hitung.semua + ')'], ['Pelanggan', 'Pelanggan (' + (d.hitung.Pelanggan || 0) + ')'], ['Pemasok', 'Pemasok (' + (d.hitung.Pemasok || 0) + ')'], ['Lainnya', 'Lainnya']], st.tab) +
        '<div class="kontrol-kanan">' + (d.tags.length ? UI.pilih('k-tag', [['', 'Semua tag']].concat(d.tags.map(function (t) { return [t, '#' + t]; })), st.tag || '') : '') + UI.cari('cari-kontak', st.q, 'Cari nama, nomor, email, tag') + '</div></div>' +
        (d.belumSinkron ? '<div class="peringatan">' + ikon('infoBulat', 18) + '<span>Ada <b>' + d.belumSinkron + '</b> nama lawan transaksi yang belum menjadi kontak.</span><button class="tautan" data-aksi="sinkron">Sinkronkan</button></div>' : '') +
        '<div class="grid-kartu">' + (d.rows.length ? d.rows.map(function (k) {
          return '<article class="kartu kartu-entitas kartu-trx" data-aksi="detail" data-id="' + esc(k.id) + '"><div class="ke-kepala">' + UI.avatar(k.nama, k.jenis === 'Pemasok' ? 'kuning' : 'teal') + '<div class="kt-nama"><h3>' + esc(k.nama) + '</h3><p>' + esc(k.jenis + (k.wa ? ' · ' + k.wa : '') + (k.email ? ' · ' + k.email : '')) + '</p></div>' + chipWA(k) + '</div>' +
            '<div style="margin-top:12px;min-height:22px">' + k.tag.map(function (t) { return '<span class="tag">#' + esc(t) + '</span>'; }).join('') + (k.optOut ? '<span class="tag" style="color:var(--bahaya)">opt-out</span>' : '') + '</div>' +
            '<div class="ke-baris"><span>' + k.n + ' transaksi</span><b>' + rp(k.total) + '</b></div>' +
            ((k.piutang || k.hutang) ? '<div class="ke-baris"><span>' + (k.piutang ? 'Piutang berjalan' : 'Hutang berjalan') + '</span><span class="turun" style="font-weight:600">' + rp(k.piutang || k.hutang) + '</span></div>' : '<div class="ke-baris"><span>Terakhir transaksi</span><span>' + esc(k.terakhirTrx ? tglIndo(k.terakhirTrx) : '-') + '</span></div>') +
            '<div class="kt-tombol"><button class="btn mint" data-aksi="detail" data-id="' + esc(k.id) + '">Riwayat</button>' + (k.wa ? '<a class="btn kuning" target="_blank" rel="noopener" href="https://wa.me/' + esc(k.wa.replace(/^0/, '62')) + '">' + ikon('pesan', 16) + 'Chat WA</a>' : '<button class="btn kuning" data-aksi="ubah" data-id="' + esc(k.id) + '">Lengkapi</button>') + '</div></article>';
        }).join('') : UI.kosong('Belum ada kontak', 'Tambahkan kontak atau sinkronkan dari nama lawan transaksi.', 'kontak')) + '</div>';
      var cari = function (id) { return d.rows.filter(function (k) { return k.id === id; })[0]; };
      ctx.aksi('tab', function (b) { st.tab = b.getAttribute('data-v'); Router.tampilkan({ diam: true }); });
      ctx.ubah('k-tag', function (s) { st.tag = s.value; Router.tampilkan({ diam: true }); });
      ctx.ubah('cari-kontak', debounce(function (i) { st.q = i.value.trim(); Router.tampilkan({ diam: true }); }, 300));
      ctx.aksi('baru', function () { formKontak(null, d.tags); });
      ctx.aksi('ubah', function (b) { formKontak(cari(b.getAttribute('data-id')), d.tags); });
      ctx.aksi('detail', function (b) { detailKontak(b.getAttribute('data-id'), d.tags); });
      ctx.aksi('blast', function () { formBlast(d.tags); });
      ctx.aksi('sinkron', function (b) { UI.sibukTombol(b, true, 'Sinkron…'); T('kontak.sinkron', {}, { sesudah: sesudahHal() }).then(function (r) { UI.toast(r.baru ? r.baru + ' kontak baru ditambahkan.' : 'Semua sudah tersinkron.'); Router.muatUlang(); }, function (er) { UI.sibukTombol(b, false); UI.galat(er); }); });
    });
  }
});
function formKontak(k, tags) {
  var m = UI.modal({ judul: k ? 'Ubah Kontak' : 'Tambah Kontak', cekKotor: true,
    isi: '<div class="form-grid">' + UI.medan('nama', 'Nama', '<input id="kt-nama" maxlength="120" value="' + esc(k ? k.nama : '') + '" autofocus>', { kelas: 'penuh', wajib: true, bantu: 'Samakan dengan nama "Lawan Transaksi" agar riwayat tersambung.' }) +
      UI.medan('jenis', 'Jenis', '<select id="kt-jenis">' + opsiHtml([['Pelanggan', 'Pelanggan'], ['Pemasok', 'Pemasok'], ['Lainnya', 'Lainnya']], k ? k.jenis : 'Pelanggan') + '</select>') +
      UI.medan('wa', 'No. WhatsApp', '<input id="kt-wa" inputmode="tel" maxlength="20" value="' + esc(k ? k.wa : '') + '" placeholder="0812xxxxxxx">') +
      UI.medan('email', 'Email', '<input id="kt-email" type="email" maxlength="120" value="' + esc(k ? k.email : '') + '">') +
      UI.medan('tag', 'Tag', '<input id="kt-tag" list="dl-tag" value="' + esc(k ? k.tag.join(', ') : '') + '" placeholder="grosir, langganan"><datalist id="dl-tag">' + (tags || []).map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>', { bantu: 'Pisahkan dengan koma.' }) +
      UI.medan('catatan', 'Catatan', '<textarea id="kt-catatan" rows="2" maxlength="500">' + esc(k ? k.catatan : '') + '</textarea>', { kelas: 'penuh' }) +
      '<div class="penuh">' + UI.saklar('kt-optout', k && k.optOut, 'Opt-out: jangan kirimi pesan massal / pengingat') + '</div></div>',
    kaki: (k ? '<div class="kiri"><button class="btn bahaya-muda kecil" data-f="arsip">' + ikon('arsip', 16) + 'Arsipkan</button></div>' : '') + '<button class="btn mint" data-f="batal">Batal</button><button class="btn kuning" data-f="ok">Simpan</button>' });
  var el = m.el;
  el.querySelector('[data-f="batal"]').onclick = function () { m.tutup(); };
  var ab = el.querySelector('[data-f="arsip"]'); if (ab) ab.onclick = function () { T('kontak.status', { id: k.id, status: 'arsip' }, { sesudah: sesudahHal() }).then(function () { m.tutup(true); UI.toast('Kontak diarsipkan.'); Router.muatUlang(); }, UI.galat); };
  el.querySelector('[data-f="ok"]').onclick = function (e) {
    var t = e.currentTarget; UI.sibukTombol(t, true);
    T('kontak.simpan', { id: k ? k.id : '', nama: $('#kt-nama', el).value, jenis: $('#kt-jenis', el).value, wa: $('#kt-wa', el).value, email: $('#kt-email', el).value, tag: $('#kt-tag', el).value.split(',').map(function (x) { return x.trim(); }).filter(String), catatan: $('#kt-catatan', el).value, optOut: $('#kt-optout', el).checked }, { sesudah: sesudahHal() })
      .then(function () { m.tutup(true); UI.toast('Kontak tersimpan.'); Router.muatUlang(); }, function (er) { UI.sibukTombol(t, false); UI.tandaiGalat(el, er.fields); UI.galat(er); });
  };
}
function detailKontak(id, tags) {
  var m = UI.modal({ judul: 'Riwayat Kontak', lebar: 'lebar', isi: '<div class="layar-muat"><i class="putar besar"></i></div>' });
  Q('kontak.detail', { id: id }, { paksa: true }).then(function (k) {
    m.el.querySelector('.modal-kepala h2').textContent = k.nama;
    m.el.querySelector('.modal-isi').innerHTML = '<div class="dua-kolom"><div>' + [['Jenis', k.jenis], ['WhatsApp', k.wa || '-'], ['Status WA', k.statusWA || 'Belum dicek'], ['Email', k.email || '-'], ['Tag', k.tag.join(', ') || '-'], ['Pesan terkirim', k.pesan + ' pesan'], ['Terakhir dihubungi', k.terakhirKontak ? waktuIndo(k.terakhirKontak) : '-'], ['Total transaksi', k.n + ' · ' + rp(k.total)]].map(function (x) { return '<div class="baris-info"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') +
      (k.catatan ? '<div class="catatan-kotak" style="margin-top:12px">' + esc(k.catatan) + '</div>' : '') +
      '<h4 class="sub-judul">Catat Interaksi</h4><div class="form-grid"><label class="medan"><span>Kanal</span><select id="ki-kanal">' + opsiHtml([['Telepon', 'Telepon'], ['WA', 'WhatsApp'], ['Email', 'Email'], ['Kunjungan', 'Kunjungan'], ['Lainnya', 'Lainnya']], 'Telepon') + '</select></label><label class="medan" data-medan="ringkasan"><span>Ringkasan</span><input id="ki-isi" maxlength="500" placeholder="Hasil pembicaraan"><em class="medan-galat"></em></label></div><button class="btn mint kecil" style="margin-top:10px" id="ki-simpan">Simpan Interaksi</button></div>' +
      '<div><h4 style="font-size:15px;margin-bottom:12px">Interaksi Terakhir</h4><ul class="timeline">' + (k.interaksi.length ? k.interaksi.map(function (x) { return '<li><i class="tl-titik ' + (x.kanal === 'WA' ? 'teal' : 'kuning') + '"></i><div class="tl-atas"><span>' + esc(x.kanal) + '</span><time>' + esc(waktuIndo(x.tgl)) + '</time></div><div class="tl-bawah">' + esc(x.ringkas) + ' · ' + esc(x.oleh) + '</div></li>'; }).join('') : '<li><div class="tl-bawah">Belum ada interaksi.</div></li>') + '</ul>' +
      '<h4 style="font-size:15px;margin:22px 0 8px">Transaksi Terkait</h4>' + (k.trx.length ? k.trx.map(function (t) { return '<a class="baris-info" href="#/transaksi/' + esc(t.id) + '"><span>' + esc(tglIndo(t.tgl) + ' · ' + t.katNama) + '</span><b class="' + (t.jenis === 'masuk' ? 'naik' : 'turun') + '">' + rp(t.nominal) + '</b></a>'; }).join('') : '<p class="kecil-abu">Belum ada transaksi dengan nama ini.</p>') + '</div></div>';
    $$('a.baris-info', m.el).forEach(function (a) { a.onclick = function () { m.tutup(true); }; });
    m.el.querySelector('.modal-isi').insertAdjacentHTML('afterend', '<div class="modal-kaki"><div class="kiri">' + (k.wa ? '<button class="btn garis kecil" id="ki-cek">' + ikon('perisai', 16) + 'Cek Nomor WA</button>' : '') + '</div><button class="btn mint" id="ki-ubah">' + ikon('pensil', 16) + 'Ubah</button>' + (k.wa ? '<a class="btn kuning" target="_blank" rel="noopener" href="https://wa.me/' + esc(k.wa.replace(/^0/, '62')) + '">' + ikon('pesan', 16) + 'Chat WA</a>' : '') + '</div>');
    $('#ki-ubah', m.el).onclick = function () { m.tutup(true); formKontak(k, tags); };
    var cek = $('#ki-cek', m.el); if (cek) cek.onclick = function () { UI.sibukTombol(cek, true, 'Mengecek…'); T('kontak.cekWA', { ids: [k.id] }, { sesudah: sesudahHal() }).then(function (r) { UI.toast(r.terdaftar ? 'Nomor terdaftar di WhatsApp.' : 'Nomor TIDAK terdaftar di WhatsApp.', r.terdaftar ? 'sukses' : 'info'); m.tutup(true); Router.muatUlang(); }, function (er) { UI.sibukTombol(cek, false); UI.galat(er); }); };
    $('#ki-simpan', m.el).onclick = function (e) {
      var t = e.currentTarget; UI.sibukTombol(t, true);
      T('kontak.catat', { id: k.id, kanal: $('#ki-kanal', m.el).value, ringkasan: $('#ki-isi', m.el).value }).then(function () { UI.toast('Interaksi dicatat.'); m.tutup(true); detailKontak(id, tags); }, function (er) { UI.sibukTombol(t, false); UI.tandaiGalat(m.el, er.fields); UI.galat(er); });
    };
  }, function (er) { m.el.querySelector('.modal-isi').innerHTML = UI.galatHal(er); });
}
function formBlast(tags) {
  var m = UI.modal({ judul: 'Pesan Massal WhatsApp', sub: 'Dikirim bertahap per batch dengan jeda acak agar nomor aman dari blokir. Kontak opt-out otomatis dilewati.', lebar: 'lebar', cekKotor: true,
    isi: '<div class="form-grid">' + UI.medan('judul', 'Judul (untuk catatan)', '<input id="bl-judul" maxlength="80" placeholder="Promo Januari">', { kelas: 'penuh', wajib: true }) +
      UI.medan('pesan', 'Isi Pesan', '<textarea id="bl-pesan" rows="5" maxlength="2000" placeholder="Halo {nama}, …"></textarea>', { kelas: 'penuh', wajib: true, bantu: 'Gunakan {nama} untuk menyapa nama kontak. *teks* untuk huruf tebal.' }) +
      UI.medan('jenis', 'Sasaran', '<select id="bl-jenis">' + opsiHtml([['', 'Semua kontak'], ['Pelanggan', 'Pelanggan'], ['Pemasok', 'Pemasok'], ['Lainnya', 'Lainnya']], '') + '</select>') +
      UI.medan('tag', 'Tag', '<select id="bl-tag">' + opsiHtml([['', 'Semua tag']].concat((tags || []).map(function (t) { return [t, '#' + t]; })), '') + '</select>') +
      UI.medan('batch', 'Ukuran Batch / menit', '<select id="bl-batch">' + opsiHtml([['10', '10 pesan'], ['20', '20 pesan'], ['50', '50 pesan']], '10') + '</select>') +
      UI.medan('jeda', 'Jeda antar pesan', '<select id="bl-jeda">' + opsiHtml([['3', '3 detik'], ['5', '3–5 detik'], ['8', '3–8 detik (paling aman)']], '8') + '</select>') + '</div>' +
      '<div class="ringkas-form" style="margin-top:16px"><span id="bl-perkiraan">Menghitung penerima…</span><b id="bl-n">–</b></div><h4 class="sub-judul">Riwayat Blast</h4><div id="bl-riwayat"><i class="putar"></i></div>',
    kaki: '<button class="btn mint" data-f="batal">Batal</button><button class="btn kuning" data-f="ok">' + ikon('kirim', 18) + 'Kirim</button>' });
  var el = m.el;
  function hitung() {
    Q('blast.list', { jenis: $('#bl-jenis', el).value, tag: $('#bl-tag', el).value }, { paksa: true }).then(function (d) {
      $('#bl-n', el).textContent = d.perkiraan + ' kontak';
      $('#bl-perkiraan', el).textContent = 'Perkiraan penerima (WA valid, bukan opt-out)';
      $('#bl-riwayat', el).innerHTML = d.rows.length ? d.rows.map(function (b) {
        var pct = b.total ? Math.round((b.terkirim + b.gagal) / b.total * 100) : 0;
        return '<div class="baris-info"><span><b>' + esc(b.judul) + '</b><br><small>' + esc(b.sasaran + ' · ' + waktuIndo(b.pada) + ' · ' + b.status) + '</small><div class="bar hijau" style="margin:6px 0 0;height:6px"><i style="width:' + pct + '%"></i></div></span><b>' + b.terkirim + '/' + b.total + (b.gagal ? '<br><small class="turun">' + b.gagal + ' gagal</small>' : '') + (b.status === 'Berjalan' ? '<br><button class="tautan kecil bahaya" data-stop="' + esc(b.id) + '">Hentikan</button>' : '') + '</b></div>';
      }).join('') : '<p class="kecil-abu">Belum ada pesan massal.</p>';
      $$('[data-stop]', el).forEach(function (s) { s.onclick = function () { T('blast.stop', { id: s.getAttribute('data-stop') }).then(function () { UI.toast('Blast dihentikan.'); hitung(); }, UI.galat); }; });
    }, function (er) { $('#bl-riwayat', el).innerHTML = UI.galatHal(er); });
  }
  hitung();
  el.addEventListener('change', function (e) { if (e.target.id === 'bl-jenis' || e.target.id === 'bl-tag') hitung(); });
  el.querySelector('[data-f="batal"]').onclick = function () { m.tutup(); };
  el.querySelector('[data-f="ok"]').onclick = function (e) {
    var t = e.currentTarget, n = $('#bl-n', el).textContent;
    UI.konfirmasi('Kirim ke ' + n + '?', 'Pesan masuk antrean dan dikirim bertahap tiap menit oleh pemicu server.', { label: 'Kirim' }).then(function (y) {
      if (!y) return; UI.sibukTombol(t, true, 'Mengantre…');
      T('blast.buat', { judul: $('#bl-judul', el).value, pesan: $('#bl-pesan', el).value, jenis: $('#bl-jenis', el).value, tag: $('#bl-tag', el).value, batch: $('#bl-batch', el).value, jeda: $('#bl-jeda', el).value })
        .then(function (r) { m.tutup(true); UI.toast(r.total + ' pesan masuk antrean · selesai ±' + r.menit + ' menit.'); }, function (er) { UI.sibukTombol(t, false); UI.tandaiGalat(el, er.fields); UI.galat(er); });
    });
  };
}
