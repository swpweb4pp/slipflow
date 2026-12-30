/* SlipFlow — Halaman Tagihan: hutang, piutang, verifikasi bukti, riwayat & kwitansi (modul gas-tagihan-pembayaran) */
'use strict';
function paramTagihan(st) { return { tab: st.tab || 'hutang', bu: st.bu || '', q: st.q || '' }; }
Router.daftar('tagihan', {
  judul: 'Tagihan',
  muat: function (q) { return [['tagihan.list', paramTagihan(Object.assign({}, HST.tagihan || {}, q || {}))]]; },
  render: function (ctx) {
    var st = ctx.st; if (ctx.q.tab) st.tab = ctx.q.tab; st.tab = st.tab || 'hutang'; st.pilih = st.pilih || {};
    var pengelola = bolehPeran(['owner', 'admin']), bisaBayar = bolehPeran(['owner', 'admin', 'manajer']);
    return Q('tagihan.list', paramTagihan(st)).then(function (d) {
      if (ctx.basi()) return;
      var r = d.ringkas;
      ctx.el.innerHTML = UI.kepala('Tagihan', { sub: 'Hutang & piutang yang belum lunas, pembayaran, dan verifikasi bukti bayar.' }) +
        '<div class="grid-kpi" style="margin-bottom:26px">' +
        '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Total Hutang</span><span class="kpi-ikon kuning">' + ikon('panahAtas', 20) + '</span></div><div class="kpi-nilai">' + rp(r.hutang) + '</div><div class="kpi-ket" style="text-align:right">' + r.nHutang + ' tagihan belum dibayar</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Total Piutang</span><span class="kpi-ikon mint">' + ikon('panahBawah', 20) + '</span></div><div class="kpi-nilai teal">' + rp(r.piutang) + '</div><div class="kpi-ket" style="text-align:right">' + r.nPiutang + ' tagihan belum diterima</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Jatuh Tempo ≤ 7 Hari</span><span class="kpi-ikon ' + (r.telat ? 'pink' : 'abu') + '">' + ikon('kalender', 20) + '</span></div><div class="kpi-nilai' + (r.telat ? ' merah' : '') + '">' + rp(r.tempo) + '</div><div class="kpi-ket ' + (r.telat ? 'turun' : '') + '" style="text-align:right">' + r.nTempo + ' tagihan' + (r.telat ? ' · ' + r.telat + ' terlambat' : '') + '</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas"><span class="kpi-label">Menunggu Verifikasi</span><span class="kpi-ikon teal">' + ikon('perisai', 20) + '</span></div><div class="kpi-nilai">' + r.verif + '</div><div class="kpi-ket" style="text-align:right">bukti bayar (per transfer)</div></div></div>' +
        '<div class="kontrol">' + UI.tabs([['hutang', 'Hutang'], ['piutang', 'Piutang'], ['verifikasi', 'Verifikasi' + (r.verif ? ' (' + r.verif + ')' : '')], ['riwayat', 'Riwayat']], st.tab) +
        '<div class="kontrol-kanan">' + UI.pilih('tg-bu', opsiBU('Semua Badan Usaha'), st.bu || '', { label: 'Badan usaha' }) + UI.cari('cari-tg', st.q, 'Cari nama, nomor, atau nominal') + '</div></div>' +
        '<div class="grid-kartu" id="grid-tg">' + isiTab(d) + '</div><div id="bilah-tg"></div>';
      function isiTab(d) {
        if (st.tab === 'verifikasi' || st.tab === 'riwayat') {
          if (!d.grup.length) return UI.kosong(st.tab === 'verifikasi' ? 'Tidak ada bukti menunggu' : 'Belum ada riwayat pembayaran', st.tab === 'verifikasi' ? 'Semua bukti bayar sudah diproses.' : 'Pembayaran yang diverifikasi akan tampil di sini.', 'perisai');
          return d.grup.map(function (g) { return kartuGrup(g, st.tab === 'verifikasi' && pengelola); }).join('');
        }
        if (!d.rows.length) return UI.kosong(st.tab === 'hutang' ? 'Tidak ada hutang' : 'Tidak ada piutang', 'Semua tagihan ' + (st.tab === 'hutang' ? 'pengeluaran' : 'pemasukan') + ' sudah lunas. 🎉', 'cekBulat');
        var buPilih = pilihanBU();
        return d.rows.map(function (v) {
          var bisa = bisaBayar && v.sb === 'menunggu' && !v.kunci, dipilih = !!st.pilih[v.id];
          return kartuTrx(v, { jt: true, pilih: bisa, dipilih: dipilih, pilihMati: bisa && buPilih && buPilih !== v.bu });
        }).join('');
      }
      function pilihanBU() { var ids = Object.keys(st.pilih); return ids.length ? st.pilih[ids[0]].bu : null; }
      function gambarBilah() {
        var ids = Object.keys(st.pilih), w = $('#bilah-tg', ctx.el);
        if (!ids.length || st.tab === 'verifikasi' || st.tab === 'riwayat') { w.innerHTML = ''; return; }
        var tot = ids.reduce(function (s, k) { return s + st.pilih[k].nominal; }, 0);
        w.innerHTML = '<div class="bilah-pilih"><b>' + ids.length + ' dipilih</b><span>' + rp(tot) + ' · ' + esc(st.pilih[ids[0]].buNama) + ' · satu bukti untuk semua</span><button class="btn garis kecil" data-aksi="batal-pilih">Batal</button><button class="btn kuning kecil" data-aksi="bayar-pilih">Bayar Sekaligus</button></div>';
      }
      gambarBilah();
      var segar = debounce(function () { st.pilih = {}; Router.tampilkan({ diam: true }); }, 250);
      ctx.aksi('tab', function (b) { st.tab = b.getAttribute('data-v'); st.pilih = {}; Router.tampilkan({ diam: true }); });
      ctx.ubah('tg-bu', function (s) { st.bu = s.value; segar(); });
      ctx.ubah('cari-tg', debounce(function (i) { st.q = i.value.trim(); segar(); }, 300));
      ctx.aksi('pilih', function (b) {
        var id = b.getAttribute('data-id'), v = d.rows.filter(function (x) { return x.id === id; })[0]; if (!v) return;
        var bu = pilihanBU();
        if (st.pilih[id]) delete st.pilih[id];
        else if (bu && bu !== v.bu) return UI.toast('Satu bukti bayar hanya untuk tagihan dari badan usaha yang sama.', 'info');
        else st.pilih[id] = v;
        $('#grid-tg', ctx.el).innerHTML = isiTab(d); gambarBilah();
      });
      ctx.aksi('batal-pilih', function () { st.pilih = {}; $('#grid-tg', ctx.el).innerHTML = isiTab(d); gambarBilah(); });
      ctx.aksi('bayar-pilih', function () { var rows = Object.keys(st.pilih).map(function (k) { return st.pilih[k]; }); bukaBayar(rows, function () { st.pilih = {}; }); });
      ctx.aksi('bayar', function (b) { var v = d.rows.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]; if (v) bukaBayar([v]); });
      ctx.aksi('buka', function (b) { location.hash = '#/transaksi/' + encodeURIComponent(b.getAttribute('data-id')); });
      ctx.aksi('cetak', function (b) { cetakNota(b.getAttribute('data-id')); });
      ctx.aksi('verif', function () { st.tab = 'verifikasi'; Router.tampilkan({ diam: true }); });
      ctx.aksi('kwitansi', function (b) { cetakKwitansi(b.getAttribute('data-grup')); });
      ctx.aksi('bukti', function (b) { lihatBerkas(b.getAttribute('data-id'), 'Bukti Bayar'); });
      ctx.aksi('setuju', function (b) { verifikasi(b.getAttribute('data-grup'), true); });
      ctx.aksi('tolak', function (b) { verifikasi(b.getAttribute('data-grup'), false); });
    });
  }
});
function kartuGrup(g, bisaVerif) {
  var masuk = g.items[0] && g.items[0].jenis === 'masuk', s = g.status === 'Terverifikasi' ? { k: 'sukses', l: 'Terverifikasi', ik: 'cekBulat' } : g.status === 'Ditolak' ? { k: 'bahaya', l: 'Ditolak', ik: 'silang' } : { k: 'proses', l: 'Menunggu', ik: 'jam' };
  return '<article class="kartu kartu-trx"><div class="kt-kepala">' + UI.avatar(g.buNama, warnaDari(g.buNama)) + '<div class="kt-nama"><h3>' + (masuk ? 'Terima ' : 'Bayar ') + esc(rp(g.jumlah)) + '</h3><p>' + esc((g.kw || g.grup) + ' • ' + g.metode) + '</p></div>' + UI.chip(s.k, s.l, s.ik) + '</div>' +
    '<div class="kt-waktu"><span>' + esc(hariIndo(g.tgl, false)) + '</span><span>' + esc(g.buNama) + '</span></div>' +
    '<div class="kt-items"><div class="kt-baris kt-judul"><span>Tagihan</span><span></span><span>Nominal</span></div>' +
    g.items.slice(0, 4).map(function (i) { return '<div class="kt-baris"><span title="' + esc(i.lawan) + '">' + esc((i.lawan || i.kat) + ' · ' + i.id) + '</span><span></span><span>' + rp(i.nominal) + '</span></div>'; }).join('') +
    (g.items.length > 4 ? '<div class="kt-lagi">+' + (g.items.length - 4) + ' lagi</div>' : '') + '</div>' +
    '<div class="kt-jt">' + ikon('users', 14) + 'Dicatat ' + esc(g.oleh) + (g.noRef ? ' · Ref ' + esc(g.noRef) : '') + (g.catatan ? ' · ' + esc(g.catatan) : '') + '</div>' +
    '<div class="kt-total"><span>Total</span><b>' + rp(g.jumlah) + '</b></div>' +
    '<div class="kt-tombol">' + (g.bukti ? '<button class="btn mint" data-aksi="bukti" data-id="' + esc(g.bukti) + '">' + ikon('gambar', 16) + 'Lihat Bukti</button>' : '<button class="btn mint" disabled>Tanpa Bukti</button>') +
    (bisaVerif ? '<button class="btn kuning" data-aksi="setuju" data-grup="' + esc(g.grup) + '">Setujui</button></div><div style="text-align:center;margin-top:10px"><button class="tautan kecil bahaya" data-aksi="tolak" data-grup="' + esc(g.grup) + '">' + ikon('silang', 14) + 'Tolak bukti ini</button>' :
      (g.status === 'Terverifikasi' && peran() !== 'viewer' ? '<button class="btn kuning" data-aksi="kwitansi" data-grup="' + esc(g.grup) + '">Cetak Kwitansi</button>' : '<button class="btn kuning" disabled>' + esc(g.status) + '</button>')) + '</div></article>';
}
function verifikasi(grup, setuju) {
  var jalan = setuju ? UI.konfirmasi('Setujui pembayaran?', 'Semua tagihan dalam bukti ini akan ditandai LUNAS dan nomor kwitansi diterbitkan.', { label: 'Setujui' })
    : UI.konfirmasi('Tolak bukti bayar?', 'Semua tagihan dalam bukti ini kembali ke status Belum Lunas. Pencatat akan diberi tahu.', { label: 'Tolak', bahaya: true, input: 'Alasan penolakan', min: 3, placeholder: 'Contoh: nominal transfer tidak sesuai' });
  jalan.then(function (ok) {
    if (!ok) return;
    T('tagihan.verifikasi', { grup: grup, setuju: setuju, catatan: setuju ? '' : ok }, { sesudah: sesudahHal() }).then(function (r) {
      if (setuju) UI.toast('Disetujui · kwitansi ' + r.kwitansi, 'sukses', { label: 'Cetak', fn: function () { cetakKwitansi(grup); } }); else UI.toast('Bukti ditolak.', 'info');
      Router.muatUlang();
    }, UI.galat);
  });
}
