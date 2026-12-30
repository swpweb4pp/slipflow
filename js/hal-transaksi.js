/* SlipFlow — Halaman Transaksi: daftar kartu (pola layar Orders), detail, formulir, bayar, cetak (PRD §5.2) */
'use strict';
function sesudahHal() { var r = Router.parse(), d = Halaman[r.id]; return [['auth.boot', {}]].concat(d && d.muat ? d.muat(r.q, r.sub) : []); }
function paramTrx(st, hal) { return { tab: st.tab || 'semua', q: st.q || '', bu: st.bu || '', kat: st.kat || '', jenis: st.jenis || '', dari: st.dari || '', sampai: st.sampai || '', hal: hal || 1, per: 24 }; }
function bolehCatat() { return bolehPeran(['owner', 'admin', 'manajer']); }

/* ---------- kartu transaksi (dipakai juga di Tagihan) ---------- */
function kartuTrx(v, o) {
  o = o || {};
  var s = statusTrx(v), nama = v.lawan || v.buNama, items = v.items.length ? v.items : [{ d: v.catatan || v.katNama, q: 1, h: v.nominal }];
  var tombol2 = '', pengelola = bolehPeran(['owner', 'admin']), viewer = peran() === 'viewer';
  if (o.tombol) tombol2 = o.tombol;
  else if (!viewer) {
    if (v.kunci || v.sb === 'lunas') tombol2 = '<button class="btn kuning" data-aksi="cetak" data-id="' + esc(v.id) + '">Cetak Nota</button>';
    else if (v.sb === 'verifikasi') tombol2 = pengelola ? '<button class="btn kuning" data-aksi="verif" data-id="' + esc(v.id) + '">Verifikasi</button>' : '<button class="btn kuning" disabled>Menunggu Cek</button>';
    else tombol2 = '<button class="btn kuning" data-aksi="bayar" data-id="' + esc(v.id) + '">' + (v.jenis === 'keluar' ? 'Bayar' : 'Tandai Lunas') + '</button>';
  }
  var jt = '';
  if (o.jt && v.jt) {
    var h = v.hari !== undefined && v.hari !== null ? v.hari : null;
    jt = '<div class="kt-jt ' + (h !== null && h < 0 ? 'telat' : (h !== null && h <= 3 ? 'dekat' : '')) + '">' + ikon('kalender', 14) + 'Jatuh tempo ' + esc(tglIndo(v.jt)) +
      (h === null ? '' : h < 0 ? ' · terlambat ' + (-h) + ' hari' : h === 0 ? ' · hari ini' : ' · ' + h + ' hari lagi') + ' · ' + esc(v.buNama) + '</div>';
  } else if (o.jt) jt = '<div class="kt-jt">' + ikon('kalender', 14) + 'Tanpa jatuh tempo · ' + esc(v.buNama) + '</div>';
  return '<article class="kartu kartu-trx' + (o.dipilih ? ' dipilih' : '') + '" data-aksi="buka" data-id="' + esc(v.id) + '" tabindex="0">' +
    '<div class="kt-kepala">' + UI.avatar(nama, warnaDari(nama)) + '<div class="kt-nama"><h3 title="' + esc(nama) + '">' + esc(nama) + '</h3><p>' + esc((v.noNota ? 'Nota #' + v.noNota : '#' + v.id) + ' • ' + v.katNama) + '</p></div>' + UI.chip(s.k, s.l, s.ik) + '</div>' +
    '<div class="kt-waktu"><span class="kt-tgl">' + (o.pilih ? '<button type="button" class="kt-cek' + (o.dipilih ? ' aktif' : '') + '" data-aksi="pilih" data-id="' + esc(v.id) + '" role="checkbox" aria-checked="' + !!o.dipilih + '" aria-label="Pilih untuk bayar sekaligus"' + (o.pilihMati ? ' disabled' : '') + '>' + ikon('cek', 14) + '</button>' : '') + esc(hariDari(v.tgl) + ', ' + tglIndo(v.tgl)) + '</span><span>' + esc(v.jam ? v.jam + ' WIB' : (v.jenis === 'masuk' ? '↓ Masuk' : '↑ Keluar')) + '</span></div>' +
    '<div class="kt-items"><div class="kt-baris kt-judul"><span>Items</span><span>Qty</span><span>Price</span></div>' +
    items.map(function (i) { return '<div class="kt-baris' + (i.b ? ' batal' : '') + '"><span title="' + esc(i.d) + '">' + esc(i.d) + '</span><span>' + esc(ribuan(i.q)) + '</span><span>' + rp((i.q || 0) * (i.h || 0)) + '</span></div>'; }).join('') +
    (v.nItem > 3 ? '<div class="kt-lagi">+' + (v.nItem - 3) + ' lagi</div>' : '') + '</div>' + jt +
    '<div class="kt-total"><span>Total</span><b>' + rp(v.nominal) + '</b></div>' +
    '<div class="kt-tombol' + (tombol2 ? '' : ' satu') + '"><button class="btn mint" data-aksi="buka" data-id="' + esc(v.id) + '">Lihat Detail</button>' + tombol2 + '</div></article>';
}

/* ---------- halaman transaksi ---------- */
Router.daftar('transaksi', {
  judul: 'Transaksi',
  kerangka: function () { return Router.parse().sub ? UI.kerangka('tabel') : UI.kerangka('kartu'); },
  muat: function (q, sub) {
    if (sub) return [['trx.detail', { id: sub }]];
    var st = Object.assign({}, HST.transaksi || {}, q || {}), n = Math.max(1, st.hal || 1), out = [];
    for (var i = 1; i <= n; i++) out.push(['trx.list', paramTrx(st, i)]);
    return out;
  },
  render: function (ctx) { return ctx.sub ? renderDetail(ctx) : renderDaftar(ctx); }
});

function renderDaftar(ctx) {
  var st = ctx.st;
  if (Object.keys(ctx.q).length) { ['bu', 'kat', 'jenis', 'dari', 'sampai', 'tab', 'q'].forEach(function (k) { if (ctx.q[k] !== undefined) st[k] = ctx.q[k]; }); st.hal = 1; history.replaceState(null, '', '#/transaksi'); }
  st.tab = st.tab || 'semua'; st.hal = st.hal || 1;
  ctx.el.innerHTML = UI.kepala('Transaksi', { tombol: bolehCatat() ? '<button class="btn kuning sembunyi-hp" data-aksi="baru">' + ikon('tambah', 18) + 'Catat Transaksi</button>' : '' }) +
    '<div class="kontrol">' + UI.tabs([['semua', 'Semua'], ['proses', 'Sedang Diproses'], ['selesai', 'Selesai']], st.tab) +
    '<div class="kontrol-kanan"><button class="btn-ikon' + (adaFilter(st) ? ' bertitik' : '') + '" data-aksi="filter" aria-label="Filter">' + ikon('filter', 20) + '</button>' + UI.cari('cari-trx', st.q, 'Cari nama, nomor nota, atau nominal') + '</div></div>' +
    '<div class="filter-aktif" id="chip-filter">' + chipFilter(st) + '</div><div class="grid-kartu" id="grid-trx"></div><div class="muat-lagi" id="muat-lagi"></div>' +
    (bolehCatat() ? '<button class="fab" data-aksi="baru" aria-label="Catat transaksi">' + ikon('tambah', 28) + '</button>' : '');
  var grid = $('#grid-trx', ctx.el);
  function isi() {
    var halaman = []; for (var i = 1; i <= st.hal; i++) halaman.push(Q('trx.list', paramTrx(st, i)));
    return Promise.all(halaman).then(function (hs) {
      if (ctx.basi()) return;
      var rows = []; hs.forEach(function (h) { rows = rows.concat(h.rows); });
      var total = hs[0].total;
      grid.innerHTML = rows.length ? rows.map(function (v) { return kartuTrx(v); }).join('') :
        UI.kosong(st.q || adaFilter(st) ? 'Tidak ada transaksi yang cocok' : 'Belum ada transaksi', st.q || adaFilter(st) ? 'Coba ubah kata kunci atau filter.' : 'Catat pemasukan atau pengeluaran pertama Anda.', 'trx',
          bolehCatat() && !st.q ? '<button class="btn kuning" data-aksi="baru">' + ikon('tambah', 18) + 'Catat Transaksi</button>' : '');
      $('#muat-lagi', ctx.el).innerHTML = rows.length < total ? '<button class="btn garis" data-aksi="lagi">Muat lebih banyak (' + (total - rows.length) + ' lagi)</button>' : (rows.length > 6 ? '<p class="kecil-abu">Menampilkan semua ' + total + ' transaksi</p>' : '');
    });
  }
  function segar() { st.hal = 1; $('#chip-filter', ctx.el).innerHTML = chipFilter(st); $('[data-aksi="filter"]', ctx.el).classList.toggle('bertitik', adaFilter(st)); grid.style.opacity = '.55'; isi().then(function () { grid.style.opacity = ''; }); }
  ctx.aksi('tab', function (b) { st.tab = b.getAttribute('data-v'); $$('.tab', ctx.el).forEach(function (t) { t.classList.toggle('aktif', t === b); }); segar(); });
  ctx.ubah('cari-trx', debounce(function (el) { st.q = el.value.trim(); segar(); }, 300));
  ctx.aksi('filter', function () { bukaFilterTrx(st, segar); });
  ctx.aksi('hapus-filter', function (b) { st[b.getAttribute('data-k')] = ''; if (b.getAttribute('data-k') === 'dari') st.sampai = ''; segar(); });
  ctx.aksi('lagi', function (b) { UI.sibukTombol(b, true, 'Memuat…'); st.hal++; isi(); });
  ctx.aksi('baru', function () { formTrx(null); });
  aksiKartu(ctx);
  return isi();
}
function aksiKartu(ctx) {
  ctx.aksi('buka', function (b) { location.hash = '#/transaksi/' + encodeURIComponent(b.getAttribute('data-id')); });
  ctx.aksi('cetak', function (b) { cetakNota(b.getAttribute('data-id')); });
  ctx.aksi('verif', function () { HST.tagihan = Object.assign(HST.tagihan || {}, { tab: 'verifikasi' }); location.hash = '#/tagihan'; });
  ctx.aksi('bayar', function (b) {
    Q('trx.detail', { id: b.getAttribute('data-id') }).then(function (d) { bukaBayar([d]); }, UI.galat);
  });
}
function adaFilter(st) { return !!(st.bu || st.kat || st.jenis || st.dari || st.sampai); }
function chipFilter(st) {
  var c = [], chip = function (k, label) { c.push('<button class="chip-filter" data-aksi="hapus-filter" data-k="' + k + '">' + esc(label) + ikon('tutup', 14) + '</button>'); };
  if (st.bu) chip('bu', (cariBU(st.bu) || {}).nama || st.bu);
  if (st.kat) chip('kat', (cariKat(st.kat) || {}).nama || st.kat);
  if (st.jenis) chip('jenis', st.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran');
  if (st.dari || st.sampai) chip('dari', (st.dari ? tglIndo(st.dari) : '…') + ' – ' + (st.sampai ? tglIndo(st.sampai) : '…'));
  return c.join('');
}
function opsiKategori(jenis, semua, sertakan) {
  var kat = BOOT.kat.filter(function (k) { return (!jenis || k.jenis === jenis) && (k.status === 'aktif' || k.id === sertakan); });
  var induk = kat.filter(function (k) { return !k.induk; }), out = semua ? [['', semua]] : [];
  induk.forEach(function (k) { out.push([k.id, k.nama]); kat.filter(function (a) { return a.induk === k.id; }).forEach(function (a) { out.push([a.id, '   › ' + a.nama]); }); });
  kat.filter(function (a) { return a.induk && !induk.some(function (k) { return k.id === a.induk; }); }).forEach(function (a) { out.push([a.id, a.nama]); });
  return out;
}
function bukaFilterTrx(st, terap) {
  var m = UI.modal({ judul: 'Filter Transaksi', lebar: 'kecil', isi: '<div class="form-grid">' +
    UI.medan('f-bu', 'Badan Usaha', '<select id="f-bu">' + opsiBU('Semua Badan Usaha').map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === (st.bu || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>', { kelas: 'penuh' }) +
    UI.medan('f-jenis', 'Jenis', '<select id="f-jenis"><option value="">Semua jenis</option><option value="masuk"' + (st.jenis === 'masuk' ? ' selected' : '') + '>Pemasukan</option><option value="keluar"' + (st.jenis === 'keluar' ? ' selected' : '') + '>Pengeluaran</option></select>') +
    UI.medan('f-kat', 'Kategori', '<select id="f-kat">' + opsiKategori('', 'Semua kategori', st.kat).map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === (st.kat || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>') +
    UI.medan('f-dari', 'Dari tanggal', '<input type="date" id="f-dari" value="' + esc(st.dari || '') + '">') + UI.medan('f-sampai', 'Sampai tanggal', '<input type="date" id="f-sampai" value="' + esc(st.sampai || '') + '">') + '</div>',
    kaki: '<button class="btn mint" data-f="reset">Reset</button><button class="btn kuning" data-f="ok">Terapkan</button>' });
  m.el.querySelector('[data-f="reset"]').onclick = function () { st.bu = st.kat = st.jenis = st.dari = st.sampai = ''; m.tutup(true); terap(); };
  m.el.querySelector('[data-f="ok"]').onclick = function () { ['bu', 'kat', 'jenis', 'dari', 'sampai'].forEach(function (k) { st[k] = m.el.querySelector('#f-' + k).value; }); m.tutup(true); terap(); };
}

/* ---------- detail transaksi ---------- */
function warnaAudit(a) { return { buat: '', ubah: 'kuning', hapus: 'merah', bayar: 'teal', verifikasi: 'teal', kunci: 'biru', buka: 'biru', cetak: '', unduh: '' }[a] || ''; }
function labelAudit(a) { return { buat: 'Transaksi dibuat', ubah: 'Diubah', hapus: 'Dihapus', bayar: 'Pembayaran', verifikasi: 'Verifikasi pembayaran', cetak: 'Dicetak', unduh: 'Diunduh', kunci: 'Periode dikunci', buka: 'Periode dibuka', masuk: 'Masuk', impor: 'Impor' }[a] || a; }
function renderDetail(ctx) {
  return Q('trx.detail', { id: ctx.sub }).then(function (d) {
    if (ctx.basi()) return;
    var s = statusTrx(d), nama = d.lawan || d.buNama, total = d.items.length ? d.items.reduce(function (t, i) { return i.b ? t : t + i.q * i.h; }, 0) : d.nominal;
    var tombol = (d.boleh.cetak ? '<button class="btn mint" data-aksi="cetak" data-id="' + esc(d.id) + '">' + ikon('printer', 18) + 'Cetak Nota</button>' : '') +
      (d.boleh.bayar ? '<button class="btn garis" data-aksi="bayar-ini">' + ikon('tagihan', 18) + (d.jenis === 'keluar' ? 'Bayar' : 'Tandai Lunas') + '</button>' : '') +
      (d.boleh.ubah ? '<button class="btn kuning" data-aksi="ubah">' + ikon('pensil', 18) + 'Ubah</button>' : '');
    var info = [['Tanggal', tglIndo(d.tgl)], ['Badan Usaha', d.buNama], ['Kategori', (d.katInduk ? d.katInduk + ' › ' : '') + d.katNama], ['Jenis', d.jenis === 'masuk' ? 'Masuk' : 'Keluar'],
      ['Nominal', rp(d.nominal), 'nominal'], ['Metode Bayar', d.metode], ['Lawan Transaksi', d.lawan || '-'], ['No. Nota', d.noNota || '-'],
      ['Status Bayar', d.sb === 'lunas' ? 'Lunas' + (d.tglLunas ? ' · ' + tglIndo(d.tglLunas) : '') : (d.sb === 'verifikasi' ? 'Menunggu verifikasi' : 'Belum lunas' + (d.jt ? ' · jatuh tempo ' + tglIndo(d.jt) : ''))],
      ['Dicatat oleh', (d.dibuat.oleh || '-') + (d.dibuat.pada ? ' · ' + waktuIndo(d.dibuat.pada) : '')]];
    ctx.el.innerHTML = UI.kepala('Detail Transaksi #' + d.id, { kembali: ['#/transaksi', 'Kembali ke Transaksi'], chip: UI.chip(s.k + ' besar', s.l, s.ik), tombol: tombol }) +
      (d.kunci ? '<div class="peringatan">' + ikon('gembok', 18) + '<span>Periode <b>' + esc(namaBulan(d.tgl.slice(0, 7))) + '</b> sudah dikunci. Data hanya bisa dibaca.</span></div>' : '') +
      '<div class="detail-grid"><section class="kartu"><div class="kt-kepala">' + UI.avatar(nama, warnaDari(nama)) + '<div class="kt-nama"><h3>' + esc(nama) + '</h3><p>Informasi Utama Transaksi</p></div>' +
      (d.jenis === 'keluar' ? UI.chip('bahaya', 'Keluar', 'panahAtas') : UI.chip('sukses', 'Masuk', 'panahBawah')) + '</div>' +
      '<dl class="info-grid">' + info.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd class="' + (x[2] || '') + '">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (d.catatan ? '<dt class="kecil-abu" style="margin-top:18px">Catatan</dt><div class="catatan-kotak">' + esc(d.catatan) + '</div>' : '') +
      '<h4 class="sub-judul">Rincian Item</h4>' +
      (d.items.length ? '<div class="tabel-wrap"><table class="tabel-item"><thead><tr><th>Deskripsi Item</th><th class="c">Qty</th><th class="r">Harga Satuan</th><th class="r">Subtotal</th></tr></thead><tbody>' +
        d.items.map(function (i) { return '<tr class="' + (i.b ? 'batal' : '') + '"><td>' + esc(i.d) + (i.b ? ' <span class="chip abu">dibatalkan</span>' : '') + '</td><td class="c">' + esc(ribuan(i.q) + (i.s ? ' ' + i.s : '')) + '</td><td class="r">' + rp(i.h) + '</td><td class="r">' + rp(i.q * i.h) + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td colspan="3" class="r">Total</td><td class="r total">' + rp(total) + '</td></tr></tfoot></table></div>' : '<p class="kecil-abu">Tanpa rincian item. Nominal dicatat langsung: <b>' + rp(d.nominal) + '</b></p>') +
      (d.bayar.length ? '<h4 class="sub-judul">Riwayat Pembayaran</h4>' + d.bayar.map(function (b) {
        return '<div class="baris-info"><span>' + esc(tglIndo(b.tgl) + ' · ' + b.metode + ' · ' + b.status) + (b.catatan ? '<br><small>' + esc(b.catatan) + '</small>' : '') + '</span><b>' + rp(b.jumlah) +
          (b.kw && d.boleh.cetak ? '<br><button class="tautan kecil" data-aksi="kwitansi" data-grup="' + esc(b.grup) + '">' + ikon('fileTeks', 14) + esc(b.kw) + '</button>' : '') + (b.bukti ? '<br><button class="tautan kecil" data-aksi="lihat-berkas" data-id="' + esc(b.bukti) + '">' + ikon('gambar', 14) + 'Bukti bayar</button>' : '') + '</b></div>';
      }).join('') : '') +
      (d.boleh.hapus ? '<div class="zona-bahaya"><span>Hapus transaksi ini (dapat dilacak di Audit Log).</span><button class="tautan bahaya" data-aksi="hapus">' + ikon('sampah', 16) + 'Hapus Transaksi</button></div>' : '') +
      '</section><div class="detail-kanan"><section class="kartu"><div class="kartu-judul"><h3>Foto Nota</h3><div style="display:flex;gap:8px">' +
      (d.idNota ? '<button class="btn garis kecil" data-aksi="perbesar">' + ikon('perbesar', 16) + 'Perbesar</button>' + (d.boleh.cetak ? '<button class="btn mint kecil" data-aksi="unduh-nota">' + ikon('unduh', 16) + 'Unduh</button>' : '') : '') + '</div></div>' +
      '<div class="foto-nota' + (d.idNota ? '' : ' kosong-nota') + '" id="foto-nota" data-aksi="' + (d.idNota ? 'perbesar' : '') + '">' + (d.idNota ? '<i class="putar besar"></i>' : ikon('kamera', 32) + '<div style="margin-top:8px">Belum ada foto nota' + (d.boleh.ubah ? '<br><button class="tautan kecil" data-aksi="ubah">Unggah dari formulir Ubah</button>' : '') + '</div>') + '</div></section>' +
      '<section class="kartu"><div class="kartu-judul"><h3>Riwayat Perubahan (Audit Log)</h3><span class="kecil-abu">' + d.riwayat.length + ' aktivitas</span></div><ul class="timeline">' +
      (d.riwayat.length ? d.riwayat.map(function (r) { return '<li><i class="tl-titik ' + warnaAudit(r.aksi) + '"></i><div class="tl-atas"><span>' + esc(labelAudit(r.aksi)) + '</span><time>' + esc(waktuIndo(r.waktu)) + '</time></div><div class="tl-bawah">' + esc(r.detail) + '<br>' + esc(r.email) + '</div></li>'; }).join('') : '<li><div class="tl-bawah">Belum ada riwayat.</div></li>') +
      '</ul></section></div></div>';
    var berkas = null;
    if (d.idNota) ctx.nanti(function () {
      Q('berkas.lihat', { id: d.idNota }, { ttl: 6e5 }).then(function (b) {
        berkas = b; var el = $('#foto-nota'); if (!el) return;
        if (!b.data) { el.innerHTML = '<a class="btn mint" target="_blank" rel="noopener" href="' + esc(b.url) + '">Buka di Google Drive</a>'; return; }
        el.innerHTML = /pdf/.test(b.mime) ? ikon('fileTeks', 40) + '<div style="margin-top:8px">' + esc(b.nama) + '</div>' : '<img alt="Foto nota ' + esc(d.id) + '" src="data:' + esc(b.mime) + ';base64,' + b.data + '">';
        el.classList.toggle('pdf', /pdf/.test(b.mime));
      }, function (er) { var el = $('#foto-nota'); if (el) { el.className = 'foto-nota kosong-nota'; el.innerHTML = ikon('awas', 28) + '<div>' + esc(er.message) + '</div>'; } });
    });
    ctx.aksi('ubah', function () { formTrx(d); });
    ctx.aksi('cetak', function () { cetakNota(d.id, d); });
    ctx.aksi('bayar-ini', function () { bukaBayar([d]); });
    ctx.aksi('kwitansi', function (b) { cetakKwitansi(b.getAttribute('data-grup')); });
    ctx.aksi('lihat-berkas', function (b) { lihatBerkas(b.getAttribute('data-id'), 'Bukti Bayar'); });
    ctx.aksi('perbesar', function () { if (berkas) tampilBerkas(berkas, 'Foto Nota ' + d.id); });
    ctx.aksi('unduh-nota', function () { if (!berkas || !berkas.data) return; unduhData(berkas.data, berkas.nama, berkas.mime); T('audit.catat', { aksi: 'unduh', id: d.id, detail: 'Unduh foto nota' }, { diam: true }).catch(function () { }); });
    ctx.aksi('hapus', function () {
      UI.konfirmasi('Hapus transaksi ' + d.id + '?', 'Transaksi akan ditandai terhapus (soft delete) dan tidak dihitung di laporan. Tindakan ini tercatat di Audit Log.', { label: 'Hapus', bahaya: true, input: 'Alasan penghapusan', placeholder: 'Contoh: transaksi ganda' }).then(function (alasan) {
        if (!alasan) return;
        T('trx.hapus', { id: d.id, alasan: alasan }, { sesudah: [['auth.boot', {}]].concat(Halaman.transaksi.muat({}, '')) }).then(function () { UI.toast('Transaksi dihapus.'); location.hash = '#/transaksi'; }, UI.galat);
      });
    });
  });
}
function tampilBerkas(b, judul) {
  if (!b.data) return window.open(b.url, '_blank');
  if (/pdf/.test(b.mime)) { var u = URL.createObjectURL(new Blob([Uint8Array.from(atob(b.data), function (c) { return c.charCodeAt(0); })], { type: 'application/pdf' })); window.open(u, '_blank'); return; }
  UI.modal({ judul: judul, lebar: 'lebar', isi: '<img class="gambar-besar" alt="" src="data:' + esc(b.mime) + ';base64,' + b.data + '">' });
}
function lihatBerkas(id, judul) { Q('berkas.lihat', { id: id }, { ttl: 6e5 }).then(function (b) { tampilBerkas(b, judul); }, UI.galat); }
function catatCetak(id, detail) { T('audit.catat', { aksi: 'cetak', id: id, detail: detail }, { diam: true }).catch(function () { }); }
function cetakNota(id, d) {
  var jalan = d ? Promise.resolve(d) : Q('trx.detail', { id: id });
  jalan.then(function (d) { Cetak.pratinjau(Cetak.nota(d, BOOT.me.nama), 'Cetak Nota ' + d.id, { sub: 'Pratinjau sebelum cetak · simpan sebagai PDF lewat dialog cetak', saatCetak: function () { catatCetak(d.id, 'Cetak nota satuan'); } }); }, UI.galat);
}
function cetakKwitansi(grup) {
  Q('tagihan.kwitansi', { grup: grup }).then(function (g) { return Cetak.kwitansi(g).then(function (html) { Cetak.pratinjau(html, 'Kwitansi ' + g.no, { sub: 'Dilengkapi QR untuk cek keaslian', saatCetak: function () { catatCetak(g.no, 'Cetak kwitansi ' + g.no); } }); }); }).catch(UI.galat);
}

/* ---------- formulir catat / ubah transaksi ---------- */
function opsiHtml(opsi, nilai) { return opsi.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(nilai) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
function inputRp(id, nilai, ph) { return '<input id="' + id + '" class="rp-input" inputmode="numeric" autocomplete="off" placeholder="' + (ph || '0') + '" value="' + (nilai ? ribuan(nilai) : '') + '">'; }
function pasangRp(akar) {
  akar.addEventListener('input', function (e) { if (!e.target.classList.contains('rp-input')) return; var n = angkaDari(e.target.value); e.target.value = n ? ribuan(n) : ''; });
}
function formTrx(lama, awal) {
  awal = awal || {};
  var buAktif = BOOT.bu.filter(function (b) { return b.status === 'aktif' || (lama && b.id === lama.bu); });
  if (!buAktif.length) return UI.toast('Belum ada badan usaha aktif. Owner perlu menambahkannya dulu.', 'galat');
  var d = lama || { jenis: awal.jenis || 'keluar', tgl: hariIni(), bu: awal.bu || (HST.transaksi && HST.transaksi.bu) || buAktif[0].id, kat: '', metode: BOOT.metode[0] || 'Tunai', sb: 'lunas', jt: '', lawan: '', noNota: '', catatan: '', nominal: 0, items: [] };
  var items = (d.items || []).map(function (i) { return { d: i.d, q: i.q, s: i.s, h: i.h, b: i.b }; }), nota = null, lepasNota = false;
  var pakaiItem = items.length > 0;
  var isi = '<form id="form-trx" novalidate><div class="form-grid">' +
    UI.medan('jenis', 'Jenis Transaksi', '<div class="segmen-form"><label><input type="radio" name="jenis" value="masuk"' + (d.jenis === 'masuk' ? ' checked' : '') + '><span>' + ikon('panahBawah', 18) + 'Pemasukan</span></label><label><input type="radio" name="jenis" value="keluar"' + (d.jenis === 'keluar' ? ' checked' : '') + '><span class="keluar">' + ikon('panahAtas', 18) + 'Pengeluaran</span></label></div>', { kelas: 'penuh', wajib: true }) +
    UI.medan('tanggal', 'Tanggal', '<input type="date" id="t-tgl" value="' + esc(d.tgl) + '" max="' + tambahHariS(hariIni(), 1) + '">', { wajib: true }) +
    UI.medan('bu', 'Badan Usaha', '<select id="t-bu">' + opsiHtml(buAktif.map(function (b) { return [b.id, b.nama]; }), d.bu) + '</select>', { wajib: true }) +
    UI.medan('kat', 'Kategori', '<select id="t-kat"></select>', { wajib: true }) +
    UI.medan('metode', 'Metode Bayar', '<select id="t-metode">' + opsiHtml(BOOT.metode.map(function (m) { return [m, m]; }).concat(BOOT.metode.indexOf(d.metode) < 0 && d.metode ? [[d.metode, d.metode]] : []), d.metode) + '</select>', { wajib: true }) +
    UI.medan('lawan', 'Lawan Transaksi', '<input id="t-lawan" list="dl-lawan" maxlength="120" value="' + esc(d.lawan) + '" placeholder="Nama pemasok / pelanggan" autocomplete="off"><datalist id="dl-lawan">' + (BOOT.lawan || []).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>') +
    UI.medan('noNota', 'No. Nota / Invoice', '<input id="t-nota" maxlength="60" value="' + esc(d.noNota) + '" placeholder="Opsional, misal INV-2026-0842">') +
    UI.medan('sb', 'Status Bayar', '<div class="segmen-form"><label><input type="radio" name="sb" value="lunas"' + (d.sb !== 'menunggu' ? ' checked' : '') + '><span>' + ikon('cekBulat', 18) + 'Lunas</span></label><label><input type="radio" name="sb" value="menunggu"' + (d.sb === 'menunggu' ? ' checked' : '') + '><span>' + ikon('jam', 18) + 'Belum Lunas</span></label></div>', { bantu: 'Belum lunas masuk ke menu Tagihan (hutang/piutang).' }) +
    UI.medan('jt', 'Jatuh Tempo', '<input type="date" id="t-jt" value="' + esc(d.jt || '') + '">', { bantu: 'Pengingat otomatis H-3 dan H-0.' }) +
    '<div class="medan penuh" data-medan="items"><span>Rincian Item</span><div id="t-items"></div><em class="medan-galat"></em></div>' +
    UI.medan('nominal', 'Nominal (Rp)', inputRp('t-nominal', d.nominal), { kelas: 'penuh', wajib: true, medan: 'nominal' }) +
    UI.medan('catatan', 'Catatan', '<textarea id="t-catatan" rows="3" maxlength="1000" placeholder="Keterangan tambahan">' + esc(d.catatan) + '</textarea>', { kelas: 'penuh' }) +
    '<div class="medan penuh"><span>Foto / PDF Nota</span><div class="unggah"><div class="unggah-pratinjau" id="t-pra">' + ikon('gambar', 28) + '</div><div class="unggah-isi"><p id="t-nota-teks">' + (d.idNota ? 'Nota sudah terlampir. Unggah baru untuk mengganti.' : 'Foto dari kamera atau pilih berkas. Foto otomatis dikompres ≤ 1 MB.') + '</p><div class="unggah-tombol">' +
    '<label class="btn garis kecil">' + ikon('kamera', 16) + 'Kamera<input type="file" accept="image/*" capture="environment" hidden data-unggah></label>' +
    '<label class="btn garis kecil">' + ikon('unggah', 16) + 'Pilih Berkas<input type="file" accept="image/*,application/pdf" hidden data-unggah></label>' +
    (d.idNota ? '<button type="button" class="btn bahaya-muda kecil" id="t-lepas">' + ikon('sampah', 16) + 'Lepas</button>' : '') + '</div></div></div></div>' +
    '</div></form>';
  var m = UI.modal({ judul: lama ? 'Ubah Transaksi' : 'Catat Transaksi', sub: lama ? lama.id + ' · perubahan tercatat di Audit Log' : 'Isi data transaksi dan lampirkan foto nota.', laci: true, cekKotor: true, isi: isi,
    kaki: '<div class="kiri"><span class="kecil-abu">Total</span><b id="t-total" style="font:800 18px var(--font-judul);color:var(--teal)"></b></div><button class="btn mint" data-f="batal">Batal</button><button class="btn kuning" data-f="simpan">' + ikon('cek', 18) + 'Simpan</button>' });
  var el = m.el;
  pasangRp(el);
  function jenis() { return (el.querySelector('input[name="jenis"]:checked') || {}).value || 'keluar'; }
  function isiKat() { var s = $('#t-kat', el), v = s.value || d.kat; s.innerHTML = opsiHtml([['', 'Pilih kategori']].concat(opsiKategori(jenis(), null, d.kat)), v); if (!s.value) s.value = ''; }
  function jt() { var on = (el.querySelector('input[name="sb"]:checked') || {}).value === 'menunggu'; $('[data-medan="jt"]', el).hidden = !on; }
  function total() { return pakaiItem ? items.reduce(function (s, i) { return i.b ? s : s + (+i.q || 0) * (+i.h || 0); }, 0) : angkaDari($('#t-nominal', el).value); }
  function gambarTotal() { $('#t-total', el).textContent = rp(total()); }
  function gambarItem() {
    var w = $('#t-items', el);
    $('[data-medan="nominal"]', el).hidden = pakaiItem;
    if (!pakaiItem) { w.innerHTML = '<button type="button" class="btn garis kecil" data-i="mulai">' + ikon('tambah', 16) + 'Tambah rincian item (opsional)</button>'; gambarTotal(); return; }
    w.innerHTML = '<div class="item-tabel"><div class="item-baris judul"><span>Deskripsi</span><span>Qty</span><span class="i-sat">Satuan</span><span>Harga satuan</span><span></span><span></span></div>' +
      items.map(function (i, n) {
        return '<div class="item-baris' + (i.b ? ' batal' : '') + '" data-n="' + n + '"><input data-k="d" value="' + esc(i.d || '') + '" placeholder="Nama barang / jasa" aria-label="Deskripsi item ' + (n + 1) + '">' +
          '<input data-k="q" class="r" inputmode="decimal" value="' + esc(i.q === undefined ? 1 : i.q) + '" aria-label="Qty"><input data-k="s" class="i-sat" value="' + esc(i.s || '') + '" placeholder="pcs" aria-label="Satuan">' +
          '<input data-k="h" class="r rp-input i-harga" inputmode="numeric" value="' + (i.h ? ribuan(i.h) : '') + '" placeholder="0" aria-label="Harga">' +
          '<button type="button" class="btn-ikon' + (i.b ? ' aktif' : '') + '" data-i="batal" title="' + (i.b ? 'Aktifkan lagi' : 'Tandai dibatalkan (dicoret)') + '">' + ikon('silang', 16) + '</button>' +
          '<button type="button" class="btn-ikon" data-i="hapus" title="Hapus baris">' + ikon('sampah', 16) + '</button></div>';
      }).join('') + '<div class="item-bawah"><button type="button" class="tautan" data-i="tambah">' + ikon('tambah', 16) + 'Tambah item</button><span>Subtotal <b id="t-sub">' + rp(total()) + '</b></span></div></div>';
    gambarTotal();
  }
  $('#t-items', el).addEventListener('click', function (e) {
    var b = e.target.closest('[data-i]'); if (!b) return; var a = b.getAttribute('data-i'), row = b.closest('[data-n]'), n = row ? +row.getAttribute('data-n') : -1;
    if (a === 'mulai') { pakaiItem = true; var nom = angkaDari($('#t-nominal', el).value); items = [{ d: '', q: 1, s: '', h: nom || 0 }]; }
    else if (a === 'tambah') items.push({ d: '', q: 1, s: '', h: 0 });
    else if (a === 'batal') items[n].b = !items[n].b;
    else if (a === 'hapus') { items.splice(n, 1); if (!items.length) pakaiItem = false; }
    m.kotor = true; gambarItem();
    if (a === 'tambah' || a === 'mulai') { var inp = $$('.item-baris[data-n] input[data-k="d"]', el).pop(); if (inp) inp.focus(); }
  });
  $('#t-items', el).addEventListener('input', function (e) {
    var row = e.target.closest('[data-n]'); if (!row) return; var i = items[+row.getAttribute('data-n')], k = e.target.getAttribute('data-k');
    i[k] = k === 'h' ? angkaDari(e.target.value) : k === 'q' ? (parseFloat(String(e.target.value).replace(',', '.')) || 0) : e.target.value;
    var sub = $('#t-sub', el); if (sub) sub.textContent = rp(total()); gambarTotal();
  });
  el.addEventListener('change', function (e) { if (e.target.name === 'jenis') isiKat(); if (e.target.name === 'sb') jt(); });
  $('#t-nominal', el).addEventListener('input', gambarTotal);
  $$('[data-unggah]', el).forEach(function (inp) {
    inp.addEventListener('change', function () {
      var f = inp.files[0]; inp.value = ''; if (!f) return;
      $('#t-nota-teks', el).textContent = 'Memproses berkas…';
      bacaBerkas(f).then(function (b) {
        nota = b; lepasNota = false; m.kotor = true;
        $('#t-pra', el).innerHTML = /pdf/.test(b.mime) ? ikon('fileTeks', 30) : '<img alt="" src="' + b.url + '">';
        $('#t-nota-teks', el).textContent = b.nama + ' · ' + Math.round(b.ukuran / 1024) + ' KB' + (/image/.test(f.type) && f.size > b.ukuran ? ' (dikompres dari ' + Math.round(f.size / 1024) + ' KB)' : '');
      }, function (er) { $('#t-nota-teks', el).textContent = er.message; UI.galat(er); });
    });
  });
  var lepas = $('#t-lepas', el); if (lepas) lepas.onclick = function () { lepasNota = true; nota = null; m.kotor = true; $('#t-pra', el).innerHTML = ikon('gambar', 28); $('#t-nota-teks', el).textContent = 'Nota akan dilepas saat disimpan.'; };
  isiKat(); jt(); gambarItem();
  el.querySelector('[data-f="batal"]').onclick = function () { m.tutup(); };
  el.querySelector('[data-f="simpan"]').onclick = function (e) {
    var b = e.currentTarget, sb = (el.querySelector('input[name="sb"]:checked') || {}).value;
    var p = { id: lama ? lama.id : '', jenis: jenis(), tanggal: $('#t-tgl', el).value, bu: $('#t-bu', el).value, kat: $('#t-kat', el).value, metode: $('#t-metode', el).value,
      lawan: $('#t-lawan', el).value.trim(), noNota: $('#t-nota', el).value.trim(), catatan: $('#t-catatan', el).value.trim(), statusBayar: sb, jatuhTempo: sb === 'menunggu' ? $('#t-jt', el).value : '',
      items: pakaiItem ? items.filter(function (i) { return (i.d || '').trim() || i.h; }).map(function (i) { return { d: (i.d || '').trim(), q: i.q, s: i.s, h: i.h, b: !!i.b }; }) : [], nominal: pakaiItem ? 0 : angkaDari($('#t-nominal', el).value) };
    if (nota) p.nota = { nama: nota.nama, mime: nota.mime, data: nota.data };
    if (lepasNota) p.hapusNota = true;
    var f = {};
    if (!p.tanggal) f.tanggal = 'Tanggal wajib diisi.'; if (!p.kat) f.kat = 'Pilih kategori.'; if (!(total() > 0)) f[pakaiItem ? 'items' : 'nominal'] = 'Nominal harus lebih dari 0.';
    if (Object.keys(f).length) return UI.tandaiGalat(el, f);
    UI.tandaiGalat(el, null); UI.sibukTombol(b, true, nota ? 'Mengunggah…' : 'Menyimpan…');
    T('trx.simpan', p, { sesudah: sesudahHal(), lengkap: true }).then(function (res) {
      m.tutup(true); UI.toast(lama ? 'Perubahan tersimpan.' : 'Transaksi ' + res.data.id + ' tersimpan.', 'sukses', lama ? null : { label: 'Lihat', fn: function () { location.hash = '#/transaksi/' + res.data.id; } });
      Router.muatUlang();
    }, function (er) {
      UI.sibukTombol(b, false);
      if (er.fields) { var ff = {}; Object.keys(er.fields).forEach(function (k) { ff[/^item\d+$/.test(k) ? 'items' : k] = er.fields[k]; }); UI.tandaiGalat(el, ff); }
      UI.galat(er);
    });
  };
}

/* ---------- bayar / tandai lunas (1 bukti bisa untuk banyak tagihan) ---------- */
function bukaBayar(rows, saatSelesai) {
  var total = rows.reduce(function (s, r) { return s + r.nominal; }, 0), langsung = bolehPeran(['owner', 'admin']), r0 = rows[0], bukti = null;
  var judul = rows.length > 1 ? 'Bayar ' + rows.length + ' Tagihan Sekaligus' : (r0.jenis === 'keluar' ? 'Catat Pembayaran Hutang' : 'Tandai Lunas (Piutang)');
  var isi = '<div class="daftar-mini">' + rows.map(function (r) { return '<div><span><b>' + esc(r.lawan || r.buNama) + '</b><br><small class="kecil-abu">' + esc(r.id + (r.jt ? ' · jatuh tempo ' + tglIndo(r.jt) : '')) + '</small></span><b>' + rp(r.nominal) + '</b></div>'; }).join('') + '</div>' +
    '<div class="ringkas-form" style="margin:14px 0 18px"><span>Total tagihan · ' + esc(r0.buNama) + '</span><b>' + rp(total) + '</b></div>' +
    '<div class="form-grid">' + UI.medan('tanggal', 'Tanggal Bayar', '<input type="date" id="b-tgl" value="' + hariIni() + '" max="' + tambahHariS(hariIni(), 1) + '">', { wajib: true }) +
    UI.medan('metode', 'Metode', '<select id="b-metode">' + opsiHtml(BOOT.metode.map(function (x) { return [x, x]; }), BOOT.metode.indexOf('Transfer Bank') >= 0 ? 'Transfer Bank' : BOOT.metode[0]) + '</select>', { wajib: true }) +
    UI.medan('jumlah', 'Jumlah Dibayar (Rp)', inputRp('b-jumlah', total), { bantu: 'Kelebihan bayar dicatat otomatis.' }) +
    UI.medan('noRef', 'No. Referensi', '<input id="b-ref" maxlength="80" placeholder="No. transfer / struk">') +
    '<div class="medan penuh" data-medan="bukti"><span>Bukti Bayar' + (langsung ? ' (opsional)' : ' <b class="wajib">*</b>') + '</span><div class="unggah"><div class="unggah-pratinjau" id="b-pra">' + ikon('gambar', 28) + '</div><div class="unggah-isi"><p id="b-teks">' + (langsung ? 'Pembayaran langsung terverifikasi dan kwitansi terbit.' : 'Bukti akan diverifikasi Admin / Owner.') + '</p><div class="unggah-tombol">' +
    '<label class="btn garis kecil">' + ikon('kamera', 16) + 'Kamera<input type="file" accept="image/*" capture="environment" hidden data-unggah></label><label class="btn garis kecil">' + ikon('unggah', 16) + 'Pilih Berkas<input type="file" accept="image/*,application/pdf" hidden data-unggah></label></div></div></div><em class="medan-galat"></em></div>' +
    UI.medan('catatan', 'Catatan', '<input id="b-catatan" maxlength="300" placeholder="Opsional">', { kelas: 'penuh' }) + '</div>';
  var m = UI.modal({ judul: judul, isi: isi, cekKotor: true, kaki: '<button class="btn mint" data-f="batal">Batal</button><button class="btn kuning" data-f="ok">' + ikon('cek', 18) + (langsung ? 'Simpan & Terbitkan Kwitansi' : 'Kirim untuk Verifikasi') + '</button>' });
  var el = m.el; pasangRp(el);
  $$('[data-unggah]', el).forEach(function (inp) {
    inp.onchange = function () { var f = inp.files[0]; inp.value = ''; if (!f) return; bacaBerkas(f).then(function (b) { bukti = b; m.kotor = true; $('#b-pra', el).innerHTML = /pdf/.test(b.mime) ? ikon('fileTeks', 30) : '<img alt="" src="' + b.url + '">'; $('#b-teks', el).textContent = b.nama + ' · ' + Math.round(b.ukuran / 1024) + ' KB'; }, UI.galat); };
  });
  el.querySelector('[data-f="batal"]').onclick = function () { m.tutup(); };
  el.querySelector('[data-f="ok"]').onclick = function (e) {
    var b = e.currentTarget, p = { ids: rows.map(function (r) { return r.id; }), tanggal: $('#b-tgl', el).value, metode: $('#b-metode', el).value, jumlah: angkaDari($('#b-jumlah', el).value), noRef: $('#b-ref', el).value.trim(), catatan: $('#b-catatan', el).value.trim() };
    if (bukti) p.bukti = { nama: bukti.nama, mime: bukti.mime, data: bukti.data };
    if (!langsung && !bukti) return UI.tandaiGalat(el, { bukti: 'Unggah foto bukti bayar.' });
    UI.sibukTombol(b, true, 'Menyimpan…');
    T('tagihan.bayar', p, { sesudah: sesudahHal() }).then(function (r) {
      m.tutup(true);
      if (r.status === 'Terverifikasi') UI.toast('Lunas · kwitansi ' + r.kwitansi + (r.lebih ? ' · kelebihan ' + rp(r.lebih) : ''), 'sukses', { label: 'Cetak Kwitansi', fn: function () { cetakKwitansi(r.grup); } });
      else UI.toast('Bukti terkirim. Menunggu verifikasi Admin.', 'sukses');
      if (saatSelesai) saatSelesai(r);
      Router.muatUlang();
    }, function (er) { UI.sibukTombol(b, false); if (er.fields) UI.tandaiGalat(el, er.fields); UI.galat(er); });
  };
}
