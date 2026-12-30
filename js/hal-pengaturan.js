/* SlipFlow — Pengaturan: Pengguna (RBAC), Audit Log, Notifikasi WA/Email, Sistem & Migrasi, Profil (PRD §5.7) */
'use strict';
function tabPengaturan() {
  var p = peran(), t = [];
  if (p === 'owner') t.push(['pengguna', 'Pengguna']);
  if (p === 'owner' || p === 'admin') t.push(['audit', 'Audit Log']);
  if (p === 'owner') t.push(['notifikasi', 'Notifikasi'], ['sistem', 'Sistem']);
  t.push(['profil', 'Profil']);
  return t;
}
var CHIP_PERAN = { owner: ['teal', 'Owner', 'perisai'], admin: ['kuning', 'Admin/Finance', 'aksesUser'], manajer: ['selesai-biru', 'Manajer Unit', 'toko'], viewer: ['abu', 'Viewer', 'mata'] };
var DESK_PERAN = { owner: 'Semua akses: badan usaha, pengguna, kunci periode.', admin: 'Input nota, kategori, laporan, verifikasi bayar, audit.', manajer: 'Input nota & laporan untuk unitnya saja.', viewer: 'Hanya melihat dashboard & laporan.' };
function paramTabSet(st) { return st.tab === 'pengguna' ? [['pengguna.list', {}]] : st.tab === 'audit' ? [['audit.list', { hal: st.hal || 1, email: st.email || '', aksi: st.aksi || '', dari: st.dari || '', sampai: st.sampai || '', q: st.q || '' }]] : st.tab === 'notifikasi' ? [['notif.pengaturan', {}]] : st.tab === 'sistem' ? [['sistem.info', {}]] : []; }
Router.daftar('pengaturan', {
  judul: 'Pengaturan', kerangka: function () { return UI.kerangka('tabel'); },
  muat: function (q) { var st = Object.assign({}, HST.pengaturan || {}, q || {}); if (!st.tab) st.tab = tabPengaturan()[0][0]; return paramTabSet(st); },
  render: function (ctx) {
    var st = ctx.st, tabs = tabPengaturan();
    if (ctx.q.tab) { st.tab = ctx.q.tab; history.replaceState(null, '', '#/pengaturan'); }
    if (!st.tab || !tabs.some(function (t) { return t[0] === st.tab; })) st.tab = tabs[0][0];
    var kepala = function (tombol) { return UI.kepala('Pengaturan', { tombol: tombol }) + '<div class="kontrol"><div class="segmen">' + tabs.map(function (t) { return '<button class="tab' + (t[0] === st.tab ? ' aktif' : '') + '" data-aksi="tab" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div></div>'; };
    ctx.aksi('tab', function (b) { st.tab = b.getAttribute('data-v'); st.hal = 1; Router.tampilkan({ diam: true }); });
    var f = { pengguna: tabPengguna, audit: tabAudit, notifikasi: tabNotif, sistem: tabSistem, profil: tabProfil }[st.tab];
    return f(ctx, st, kepala);
  }
});

/* ---------- Pengguna ---------- */
function tabPengguna(ctx, st, kepala) {
  return Q('pengguna.list', {}).then(function (rows) {
    if (ctx.basi()) return;
    var q = (st.q || '').toLowerCase(), daftar = rows.filter(function (u) { return !q || (u.nama + ' ' + u.email).toLowerCase().indexOf(q) >= 0; });
    ctx.el.innerHTML = kepala('<button class="btn kuning" data-aksi="baru">' + ikon('tambah', 18) + 'Tambah Pengguna</button>') +
      '<section class="kartu tabel-kartu"><div class="kartu-judul"><div><h3>Daftar Pengguna &amp; Hak Akses</h3><p>Kelola peran, akses badan usaha, dan status aktif anggota tim keuangan.</p></div>' + UI.cari('cari-user', st.q, 'Cari nama atau email...') + '</div>' +
      '<div class="tabel-wrap jadi-daftar"><table class="tabel tipis"><thead><tr><th>Nama</th><th>Email</th><th>Peran</th><th>Badan Usaha</th><th>Status</th><th></th></tr></thead><tbody>' +
      daftar.map(function (u) {
        var c = CHIP_PERAN[u.peran];
        return '<tr><td><div class="nama-sel"><div class="avatar bulat kecil ' + warnaDari(u.email) + '">' + esc(inisial(u.nama)) + '</div>' + esc(u.nama) + '</div></td><td>' + esc(u.email) + '</td><td>' + UI.chip(c[0], c[1], c[2]) + '</td><td>' + esc(u.buNama) + '</td><td>' + (u.status === 'aktif' ? UI.chip('sukses', 'Aktif') : UI.chip('bahaya', 'Nonaktif')) + '</td><td class="r"><button class="btn-ikon" data-aksi="ubah" data-email="' + esc(u.email) + '" aria-label="Ubah ' + esc(u.nama) + '">' + ikon('pensil', 16) + '</button></td></tr>';
      }).join('') + '</tbody></table></div><div class="daftar-hp">' + daftar.map(function (u) { var c = CHIP_PERAN[u.peran]; return '<a class="baris-hp" href="javascript:void 0" data-aksi="ubah" data-email="' + esc(u.email) + '"><b>' + esc(u.nama) + '</b>' + UI.chip(c[0], c[1], c[2]) + '<span class="kecil-abu">' + esc(u.email) + '</span><span class="kecil-abu" style="text-align:right">' + esc(u.status) + '</span></a>'; }).join('') + '</div>' +
      '<div class="paginasi"><p>Menampilkan ' + daftar.length + ' dari ' + rows.length + ' pengguna</p></div></section>';
    ctx.ubah('cari-user', debounce(function (i) { st.q = i.value.trim(); Router.tampilkan({ diam: true }); }, 250));
    ctx.aksi('baru', function () { formPengguna(null); });
    ctx.aksi('ubah', function (b) { formPengguna(rows.filter(function (u) { return u.email === b.getAttribute('data-email'); })[0]); });
  });
}
function formPengguna(u) {
  var buSemua = BOOT.bu, semua = !u || u.bu === 'SEMUA' || u.peran === 'owner';
  var m = UI.modal({ judul: u ? 'Ubah Pengguna' : 'Tambah Pengguna', sub: 'Pengguna masuk dengan akun Google sesuai email di bawah.', cekKotor: true, lebar: 'lebar',
    isi: '<div class="form-grid">' + UI.medan('email', 'Email Google', '<input id="u-email" type="email" maxlength="120" value="' + esc(u ? u.email : '') + '"' + (u ? ' disabled' : ' autofocus') + ' placeholder="nama@gmail.com">', { wajib: true }) +
      UI.medan('nama', 'Nama Tampilan', '<input id="u-nama" maxlength="80" value="' + esc(u ? u.nama : '') + '">', { wajib: true }) +
      '<div class="medan penuh" data-medan="peran"><span>Peran</span><div class="pilihan-grid">' + ['owner', 'admin', 'manajer', 'viewer'].map(function (p) { return '<label class="pilihan"><input type="radio" name="u-peran" value="' + p + '"' + ((u ? u.peran : 'admin') === p ? ' checked' : '') + '><span><b>' + CHIP_PERAN[p][1] + '</b><br><small class="kecil-abu">' + DESK_PERAN[p] + '</small></span></label>'; }).join('') + '</div><em class="medan-galat"></em></div>' +
      '<div class="medan penuh" data-medan="bu" id="u-bu-wrap"><span>Akses Badan Usaha</span><label class="pilihan" style="margin-bottom:8px"><input type="checkbox" id="u-semua"' + (semua ? ' checked' : '') + '><span><b>Semua badan usaha</b> (termasuk yang ditambah nanti)</span></label><div class="pilihan-grid" id="u-bu-daftar">' +
      buSemua.map(function (b) { return '<label class="pilihan"><input type="checkbox" value="' + esc(b.id) + '"' + (u && u.bu !== 'SEMUA' && (u.bu || []).indexOf(b.id) >= 0 ? ' checked' : '') + '><span>' + esc(b.nama) + '</span></label>'; }).join('') + '</div><em class="medan-galat"></em></div>' +
      UI.medan('wa', 'No. WhatsApp (untuk notifikasi)', '<input id="u-wa" inputmode="tel" maxlength="20" value="' + esc(u ? u.wa : '') + '" placeholder="0812xxxxxxx">') +
      '<div class="medan"><span>Status</span>' + UI.saklar('u-aktif', !u || u.status === 'aktif', 'Aktif (boleh masuk)') + '</div></div>',
    kaki: '<button class="btn mint" data-f="batal">Batal</button><button class="btn kuning" data-f="ok">Simpan</button>' });
  var el = m.el;
  function atur() { var p = (el.querySelector('input[name="u-peran"]:checked') || {}).value, s = $('#u-semua', el).checked; $('#u-bu-wrap', el).hidden = p === 'owner'; $('#u-bu-daftar', el).hidden = s; }
  el.addEventListener('change', atur); atur();
  el.querySelector('[data-f="batal"]').onclick = function () { m.tutup(); };
  el.querySelector('[data-f="ok"]').onclick = function (e) {
    var t = e.currentTarget, peranV = (el.querySelector('input[name="u-peran"]:checked') || {}).value;
    UI.sibukTombol(t, true);
    T('pengguna.simpan', { baru: !u, email: u ? u.email : $('#u-email', el).value, nama: $('#u-nama', el).value, peran: peranV, wa: $('#u-wa', el).value, status: $('#u-aktif', el).checked ? 'aktif' : 'nonaktif',
      bu: $('#u-semua', el).checked ? 'SEMUA' : $$('#u-bu-daftar input:checked', el).map(function (i) { return i.value; }) }, { sesudah: sesudahHal() })
      .then(function () { m.tutup(true); UI.toast('Pengguna tersimpan.'); Router.muatUlang(); }, function (er) { UI.sibukTombol(t, false); UI.tandaiGalat(el, er.fields); UI.galat(er); });
  };
}

/* ---------- Audit Log ---------- */
var AKSI_AUDIT = ['buat', 'ubah', 'hapus', 'kunci', 'buka', 'cetak', 'unduh', 'bayar', 'verifikasi', 'masuk', 'masuk-ditolak', 'impor'];
function tabAudit(ctx, st, kepala) {
  var p = paramTabSet(st)[0][1];
  return Q('audit.list', p).then(function (d) {
    if (ctx.basi()) return;
    var warna = { buat: 'sukses', ubah: 'proses', hapus: 'bahaya', kunci: 'selesai-biru', buka: 'biru', cetak: 'abu', unduh: 'abu', bayar: 'sukses', verifikasi: 'sukses', masuk: 'abu', 'masuk-ditolak': 'bahaya', impor: 'biru' };
    ctx.el.innerHTML = kepala('') + '<section class="kartu tabel-kartu"><div class="kartu-judul"><div><h3>Audit Log</h3><p>Semua perubahan data tercatat dan tidak bisa diubah dari aplikasi.</p></div></div>' +
      '<div class="kontrol" style="padding:16px 22px 0;margin:0"><div class="kontrol-kiri">' + UI.pilih('au-email', [['', 'Semua pengguna']].concat(d.emails.map(function (e) { return [e, e]; })), st.email || '') +
      UI.pilih('au-aksi', [['', 'Semua aksi']].concat(AKSI_AUDIT.map(function (a) { return [a, a]; })), st.aksi || '') +
      '<input type="date" class="tgl-input" id="au-dari" data-ubah="au-tgl" value="' + esc(st.dari || '') + '" aria-label="Dari"><input type="date" class="tgl-input" id="au-sampai" data-ubah="au-tgl" value="' + esc(st.sampai || '') + '" aria-label="Sampai"></div>' + UI.cari('cari-audit', st.q, 'Cari ID atau detail') + '</div>' +
      '<div class="tabel-wrap"><table class="tabel tipis"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>ID Data</th><th>Detail</th></tr></thead><tbody>' +
      (d.rows.length ? d.rows.map(function (r) { return '<tr><td style="white-space:nowrap">' + esc(waktuIndo(r.waktu)) + '</td><td>' + esc(r.email) + '</td><td>' + UI.chip(warna[r.aksi] || 'abu', r.aksi) + '</td><td class="ref">' + (/^TRX-/.test(r.id) ? '<a href="#/transaksi/' + esc(r.id) + '">' + esc(r.id) + '</a>' : esc(r.id)) + '</td><td style="max-width:420px;font-size:13px">' + esc(r.detail) + '</td></tr>'; }).join('') : '<tr><td colspan="5">' + UI.kosong('Tidak ada catatan', 'Ubah filter pencarian.', 'riwayat') + '</td></tr>') +
      '</tbody></table></div>' + UI.halaman(d.hal, d.per, d.total, 'hal') + '</section>';
    var segar = function () { st.hal = 1; Router.tampilkan({ diam: true }); };
    ctx.ubah('au-email', function (s) { st.email = s.value; segar(); });
    ctx.ubah('au-aksi', function (s) { st.aksi = s.value; segar(); });
    ctx.ubah('au-tgl', function () { st.dari = $('#au-dari', ctx.el).value; st.sampai = $('#au-sampai', ctx.el).value; segar(); });
    ctx.ubah('cari-audit', debounce(function (i) { st.q = i.value.trim(); segar(); }, 350));
    ctx.aksi('hal', function (b) { st.hal = +b.getAttribute('data-v'); Router.tampilkan({ diam: true }); });
  });
}

/* ---------- Notifikasi WA & Email ---------- */
function tabNotif(ctx, st, kepala) {
  return Promise.all([Q('notif.pengaturan', {}, { paksa: true }), Q('notif.antrean', { status: st.status || '', hal: st.hal || 1 }, { paksa: true })]).then(function (h) {
    if (ctx.basi()) return;
    var n = h[0], a = h[1], mt = n.matriks, keys = Object.keys(mt);
    ctx.el.innerHTML = kepala('<button class="btn kuning" data-aksi="simpan">' + ikon('cek', 18) + 'Simpan Pengaturan</button>') +
      '<div class="dua-kolom"><section class="kartu"><div class="kartu-judul"><div><h3>Saluran</h3><p>Saklar utama per kanal. Pesan dikirim lewat antrean tiap menit.</p></div></div>' +
      '<div class="baris-info"><span>' + UI.saklar('n-wa', n.waAktif, 'WhatsApp (Fonnte)') + '</span><b>' + (n.tokenAda ? UI.chip('sukses', 'Token ' + n.tokenSamar, 'kunci') : UI.chip('bahaya', 'Token belum diisi', 'awas')) + '</b></div>' +
      '<div class="medan" data-medan="token" style="margin:12px 0"><span>Ganti token Fonnte</span><div style="display:flex;gap:8px"><input id="n-token" type="password" autocomplete="off" placeholder="' + (n.tokenAda ? 'Kosongkan bila tidak diganti' : 'Tempel token dari fonnte.com') + '" style="flex:1"><button class="btn mint" data-aksi="token">Simpan Token</button>' + (n.tokenAda ? '<button class="btn bahaya-muda" data-aksi="hapus-token" title="Hapus token">' + ikon('sampah', 16) + '</button>' : '') + '</div><small>Disimpan di Script Properties server, tidak pernah ditampilkan utuh.</small><em class="medan-galat"></em></div>' +
      '<div class="baris-info"><span>' + UI.saklar('n-email', n.emailAktif, 'Email (Gmail akun pemilik skrip)') + '</span><b>' + (n.kuotaEmail === null ? '' : 'Sisa kuota hari ini: ' + n.kuotaEmail) + '</b></div>' +
      '<div class="baris-info"><span>' + UI.saklar('n-ingat', n.pengingat, 'Pengingat jatuh tempo H-3 & H-0 (07.00)') + '</span><b><button class="tautan kecil" data-aksi="ingat-sekarang">Jalankan sekarang</button></b></div>' +
      '<div class="form-grid" style="margin-top:14px">' + UI.medan('batasBesar', 'Batas transaksi besar', inputRp('n-batas', n.batasBesar), { bantu: 'Owner & Admin diberi tahu bila transaksi ≥ nilai ini.' }) +
      UI.medan('appUrl', 'Alamat aplikasi', '<input id="n-url" value="' + esc(n.appUrl || (location.origin + location.pathname)) + '" placeholder="https://…github.io/slipflow/">', { bantu: 'Dipakai sebagai {link} di pesan.' }) + '</div></section>' +
      '<section class="kartu"><div class="kartu-judul"><div><h3>Uji Kirim</h3><p>Pastikan token & email berfungsi.</p></div></div><div class="form-grid">' +
      UI.medan('kanal', 'Kanal', '<select id="n-kanal"><option value="WA">WhatsApp</option><option value="EMAIL">Email</option></select>') + UI.medan('tujuan', 'Tujuan', '<input id="n-tujuan" placeholder="0812… atau email" value="' + esc(BOOT.me.wa || '') + '">') + '</div>' +
      '<button class="btn mint" style="margin-top:12px" data-aksi="uji">' + ikon('kirim', 16) + 'Kirim Pesan Uji</button>' +
      '<h4 class="sub-judul">Antrean</h4><div class="pecahan">' + ['Antri', 'Terkirim', 'Gagal', 'Batal'].map(function (k) { return '<span>' + k + ': <b>' + (n.antrean[k] || 0) + '</b></span>'; }).join('') + '</div>' +
      '<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn garis kecil" data-aksi="kuras">' + ikon('petir', 16) + 'Proses Antrean Sekarang</button>' + UI.pilih('n-status', [['', 'Semua status'], ['Antri', 'Antri'], ['Terkirim', 'Terkirim'], ['Gagal', 'Gagal']], st.status || '') + '</div></section></div>' +
      '<section class="kartu tabel-kartu" style="margin-top:24px"><div class="kartu-judul"><div><h3>Matriks Kejadian</h3><p>Pilih kanal per kejadian, dan sesuaikan isi pesan. Variabel: {nama} {app} {link} dan lainnya sesuai kejadian.</p></div></div><div class="tabel-wrap"><table class="tabel tipis matriks"><thead><tr><th>Kejadian</th><th>Penerima</th><th>WA</th><th>Email</th><th>Pesan</th></tr></thead><tbody>' +
      keys.map(function (k) { var x = mt[k]; return '<tr><td><b>' + esc(x.label) + '</b><div class="pesan-ubah" id="ps-' + k + '" hidden><textarea data-pesan="' + k + '">' + esc(x.pesan) + '</textarea></div></td><td class="kecil-abu">' + esc(x.untuk) + '</td><td>' + UI.saklar('m-wa-' + k, x.wa) + '</td><td>' + UI.saklar('m-em-' + k, x.email) + '</td><td><button class="tautan kecil" data-aksi="pesan" data-k="' + k + '">' + ikon('pensil', 14) + (x.asli ? 'Ubah' : 'Diubah') + '</button></td></tr>'; }).join('') + '</tbody></table></div></section>' +
      '<section class="kartu tabel-kartu" style="margin-top:24px"><div class="kartu-judul"><h3>Log Antrean Terbaru</h3></div><div class="tabel-wrap"><table class="tabel tipis"><thead><tr><th>Dibuat</th><th>Kanal</th><th>Tujuan</th><th>Kejadian</th><th>Status</th><th>Respon</th></tr></thead><tbody>' +
      (a.rows.length ? a.rows.map(function (r) { return '<tr><td style="white-space:nowrap">' + esc(waktuIndo(r.dibuat)) + '</td><td>' + esc(r.kanal) + '</td><td>' + esc(r.nama ? r.nama + ' · ' : '') + esc(r.tujuan) + '</td><td>' + esc(r.event) + '</td><td>' + UI.chip(r.status === 'Terkirim' ? 'sukses' : r.status === 'Gagal' ? 'bahaya' : r.status === 'Batal' ? 'abu' : 'proses', r.status) + '</td><td class="kecil-abu" style="max-width:260px">' + esc(r.respon) + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="kecil-abu" style="text-align:center;padding:26px">Belum ada pesan.</td></tr>') +
      '</tbody></table></div>' + UI.halaman(a.hal, a.per, a.total, 'hal') + '</section>';
    pasangRp(ctx.el);
    ctx.aksi('pesan', function (b) { var w = $('#ps-' + b.getAttribute('data-k'), ctx.el); w.hidden = !w.hidden; });
    ctx.ubah('n-status', function (s) { st.status = s.value; st.hal = 1; Router.tampilkan({ diam: true }); });
    ctx.aksi('hal', function (b) { st.hal = +b.getAttribute('data-v'); Router.tampilkan({ diam: true }); });
    ctx.aksi('simpan', function (b) {
      var m = {}; keys.forEach(function (k) { m[k] = { wa: $('#m-wa-' + k, ctx.el).checked, email: $('#m-em-' + k, ctx.el).checked, pesan: ctx.el.querySelector('[data-pesan="' + k + '"]').value }; });
      UI.sibukTombol(b, true);
      T('notif.simpan', { waAktif: $('#n-wa', ctx.el).checked, emailAktif: $('#n-email', ctx.el).checked, pengingat: $('#n-ingat', ctx.el).checked, batasBesar: angkaDari($('#n-batas', ctx.el).value), appUrl: $('#n-url', ctx.el).value.trim(), matriks: m })
        .then(function () { UI.toast('Pengaturan notifikasi tersimpan.'); Router.muatUlang(); }, function (er) { UI.sibukTombol(b, false); UI.tandaiGalat(ctx.el, er.fields); UI.galat(er); });
    });
    ctx.aksi('token', function (b) { var v = $('#n-token', ctx.el).value.trim(); if (!v) return UI.toast('Tempel token dulu.', 'info'); UI.sibukTombol(b, true); T('notif.token', { token: v }).then(function () { UI.toast('Token tersimpan dengan aman.'); Router.muatUlang(); }, function (er) { UI.sibukTombol(b, false); UI.tandaiGalat(ctx.el, er.fields); UI.galat(er); }); });
    ctx.aksi('hapus-token', function () { UI.konfirmasi('Hapus token Fonnte?', 'Pengiriman WhatsApp akan berhenti sampai token baru diisi.', { label: 'Hapus', bahaya: true }).then(function (y) { if (y) T('notif.token', { token: '__HAPUS__' }).then(function () { UI.toast('Token dihapus.'); Router.muatUlang(); }, UI.galat); }); });
    ctx.aksi('uji', function (b) { UI.sibukTombol(b, true, 'Mengantre…'); T('notif.uji', { kanal: $('#n-kanal', ctx.el).value, tujuan: $('#n-tujuan', ctx.el).value.trim() }).then(function () { UI.sibukTombol(b, false); UI.toast('Pesan uji masuk antrean & sedang dikirim.'); setTimeout(function () { Router.tampilkan({ diam: true }); }, 2500); }, function (er) { UI.sibukTombol(b, false); UI.galat(er); }); });
    ctx.aksi('kuras', function (b) { UI.sibukTombol(b, true, 'Memproses…'); API.panggil('notif.kuras', {}).then(function (r) { UI.toast(r && r.terkirim !== undefined ? 'Terkirim ' + r.terkirim + ', gagal ' + (r.gagal || 0) + '.' : 'Antrean kosong.'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibukTombol(b, false); UI.galat(er); }); });
    ctx.aksi('ingat-sekarang', function () { T('notif.pengingat', {}).then(function (r) { UI.toast(r.info || (r.tagihan + ' tagihan diingatkan, ' + r.pesan + ' pesan diantre.')); }, UI.galat); });
  });
}

/* ---------- Sistem & Migrasi ---------- */
function tabSistem(ctx, st, kepala) {
  return Q('sistem.info', {}, { paksa: true }).then(function (s) {
    if (ctx.basi()) return;
    var rah = Object.keys(s.rahasia).map(function (k) { return UI.chip(s.rahasia[k] ? 'sukses' : 'bahaya', k.replace(/_/g, ' '), s.rahasia[k] ? 'cekBulat' : 'awas'); }).join('');
    ctx.el.innerHTML = kepala('') + '<div class="dua-kolom"><section class="kartu"><div class="kartu-judul"><h3>Info Server</h3>' + UI.chip('sukses', 'v' + s.versi) + '</div>' +
      [['Mode', DEMO ? 'Demo (data contoh di peramban)' : 'Produksi (Google Apps Script)'], ['Akun eksekusi', s.akun], ['Zona waktu', s.zona], ['Antrean notifikasi', s.antrean], ['Pemicu aktif', (s.pemicu || []).join(', ') || 'belum ada'], ['Kecepatan respons terakhir', API.lastMs + ' ms']].map(function (x) { return '<div class="baris-info"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' + (s.spreadsheet ? '<a class="btn garis kecil" target="_blank" rel="noopener" href="' + esc(s.spreadsheet) + '">' + ikon('fileSheet', 16) + 'Buka Spreadsheet</a>' : '') + (s.folder ? '<a class="btn garis kecil" target="_blank" rel="noopener" href="' + esc(s.folder) + '">' + ikon('arsip', 16) + 'Folder Drive</a>' : '') + '</div>' +
      '<h4 class="sub-judul">Rahasia (Script Properties)</h4><div class="status-rahasia">' + rah + '</div><p class="kecil-abu">Nilai rahasia tidak pernah dikirim ke peramban. Hanya statusnya.</p>' +
      '<h4 class="sub-judul">Perawatan</h4><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn mint kecil" data-aksi="segarkan">' + ikon('segarkan', 16) + 'Segarkan Cache</button><button class="btn mint kecil" data-aksi="pemicu">' + ikon('jam', 16) + 'Pasang Ulang Pemicu</button><button class="btn mint kecil" data-aksi="skema">' + ikon('database', 16) + 'Periksa &amp; Perbarui Skema</button>' + (DEMO ? '<button class="btn bahaya-muda kecil" data-aksi="reset-demo">' + ikon('sampah', 16) + 'Reset Data Demo</button>' : '') + '</div>' +
      '<p class="kecil-abu">Segarkan Cache setelah mengedit data langsung di Google Sheets (tanpa ini perubahan muncul ≤ 1 jam).</p></section>' +
      '<section class="kartu"><div class="kartu-judul"><div><h3>Login Google</h3><p>OAuth Client ID dari Google Cloud Console (jenis Web application).</p></div></div>' + UI.medan('clientId', 'Google Client ID', '<input id="s-cid" value="' + esc(s.clientId || '') + '" placeholder="xxxx.apps.googleusercontent.com">', { bantu: 'Authorized JavaScript origin: ' + location.origin }) + '<button class="btn kuning kecil" style="margin-top:10px" data-aksi="cid">Simpan Client ID</button>' +
      '<h4 class="sub-judul">Jumlah Baris per Tab</h4>' + Object.keys(s.tabel).map(function (k) { return '<div class="baris-info"><span>' + esc(k) + '</span><b>' + ribuan(s.tabel[k]) + '</b></div>'; }).join('') + '</section></div>' +
      '<section class="kartu" style="margin-top:24px"><div class="kartu-judul"><div><h3>Migrasi Data dari Spreadsheet Lama</h3><p>Spreadsheet lama hanya dibaca. Kolom dicocokkan berdasarkan nama. Aman diulang (tidak membuat data ganda). Jalankan Pindai dulu, lalu Impor. Ulangi sesaat sebelum pindah penuh (delta-sync).</p></div></div>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap"><input id="s-sumber" class="tgl-input" style="flex:1;min-width:260px" placeholder="Tempel URL atau ID spreadsheet lama" value="' + esc(st.sumber || '') + '"><button class="btn mint" data-aksi="pindai">' + ikon('pindai', 18) + 'Pindai</button><button class="btn kuning" data-aksi="impor"' + (st.hasilPindai ? '' : ' disabled') + '>' + ikon('unggah', 18) + 'Impor Sekarang</button></div><div id="hasil-migrasi" style="margin-top:16px">' + (st.hasilPindai ? tabelMigrasi(st.hasilPindai) : '') + '</div></section>';
    function jalan(aksi, b, teks, sukses) { UI.sibukTombol(b, true, teks); T(aksi, {}).then(function (r) { UI.sibukTombol(b, false); UI.toast(sukses(r)); Router.tampilkan({ diam: true }); }, function (er) { UI.sibukTombol(b, false); UI.galat(er); }); }
    ctx.aksi('segarkan', function (b) { jalan('sistem.segarkan', b, 'Membersihkan…', function () { Data.hapusSemua(); return 'Cache server & peramban dibersihkan.'; }); });
    ctx.aksi('pemicu', function (b) { jalan('sistem.pemicu', b, 'Memasang…', function (r) { return 'Pemicu terpasang: ' + (r || []).join(', '); }); });
    ctx.aksi('skema', function (b) { jalan('migrasi.skema', b, 'Memeriksa…', function (r) { return 'Skema OK. Tab baru: ' + (r.dibuat.join(', ') || '-') + '. Kolom baru: ' + (Object.keys(r.kolomBaru).length ? JSON.stringify(r.kolomBaru) : '-'); }); });
    ctx.aksi('reset-demo', function () { UI.konfirmasi('Reset data demo?', 'Semua perubahan di mode demo dikembalikan ke data contoh awal.', { label: 'Reset', bahaya: true }).then(function (y) { if (y) { DemoServer.reset(); Data.hapusSemua(); location.reload(); } }); });
    ctx.aksi('cid', function (b) { UI.sibukTombol(b, true); T('sistem.clientId', { clientId: $('#s-cid', ctx.el).value.trim() }).then(function () { try { localStorage.removeItem('sf_cfg'); } catch (e) { } UI.toast('Client ID tersimpan. Login Google aktif.'); Router.tampilkan({ diam: true }); }, function (er) { UI.sibukTombol(b, false); UI.tandaiGalat(ctx.el, er.fields); UI.galat(er); }); });
    ctx.aksi('pindai', function (b) {
      st.sumber = $('#s-sumber', ctx.el).value.trim(); if (!st.sumber) return UI.toast('Tempel URL spreadsheet lama.', 'info');
      UI.sibukTombol(b, true, 'Memindai…');
      API.panggil('migrasi.pindai', { sumber: st.sumber }).then(function (r) { st.hasilPindai = r; Router.tampilkan({ diam: true }); }, function (er) { UI.sibukTombol(b, false); UI.galat(er); });
    });
    ctx.aksi('impor', function (b) {
      UI.konfirmasi('Impor data sekarang?', 'Baris baru ditambahkan dan baris yang lebih baru diperbarui sesuai kebijakan aman. Spreadsheet lama tidak diubah.', { label: 'Impor' }).then(function (y) {
        if (!y) return; UI.sibukTombol(b, true, 'Mengimpor…');
        T('migrasi.jalankan', { sumber: st.sumber }, { sesudah: [['auth.boot', {}]] }).then(function (r) { st.hasilPindai = null; UI.toast('Impor selesai dari "' + r.sumber + '".'); $('#hasil-migrasi', ctx.el).innerHTML = tabelMigrasi(r); UI.sibukTombol(b, false); b.disabled = true; }, function (er) { UI.sibukTombol(b, false); UI.galat(er); });
      });
    });
  });
}
function tabelMigrasi(r) {
  return '<p><b>' + (r.dryRun ? 'Hasil pindai (belum ada yang ditulis)' : 'Hasil impor') + '</b> · sumber: ' + esc(r.sumber) + '</p><div class="tabel-wrap"><table class="tabel tipis"><thead><tr><th>Tab</th><th class="r">Baris sumber</th><th class="r">Tambah</th><th class="r">Perbarui</th><th class="r">Lewati</th></tr></thead><tbody>' +
    Object.keys(r.hasil).map(function (t) { var h = r.hasil[t]; return '<tr><td>' + esc(t) + '</td>' + (h.ada === false ? '<td colspan="4" class="kecil-abu">tab tidak ada di sumber</td>' : h.tunda ? '<td colspan="4" class="turun">' + esc(h.info) + '</td>' : '<td class="r">' + (h.total || 0) + '</td><td class="r naik">' + h.tambah + '</td><td class="r">' + h.ubah + '</td><td class="r kecil-abu">' + h.lewati + '</td>') + '</tr>'; }).join('') + '</tbody></table></div>';
}

/* ---------- Profil ---------- */
function tabProfil(ctx, st, kepala) {
  var me = BOOT.me, c = CHIP_PERAN[me.peran];
  ctx.el.innerHTML = kepala('') + '<div class="dua-kolom"><section class="kartu"><div class="ke-kepala" style="margin-bottom:18px">' + (Sesi.foto ? '<img class="avatar-foto" style="width:64px;height:64px" src="' + esc(Sesi.foto) + '" alt="" referrerpolicy="no-referrer">' : '<div class="avatar bulat ' + warnaDari(me.email) + '" style="width:64px;height:64px;font-size:22px">' + esc(inisial(me.nama)) + '</div>') +
    '<div class="kt-nama"><h3 style="font-size:20px">' + esc(me.nama) + '</h3><p>' + esc(me.email) + '</p></div>' + UI.chip(c[0], c[1], c[2]) + '</div>' +
    (me.darurat ? '<div class="peringatan">' + ikon('awas', 18) + '<span>Anda masuk dengan <b>akses darurat</b>. Segera aktifkan login Google di Pengaturan › Sistem dan tambahkan Owner.</span></div>' :
      '<div class="form-grid">' + UI.medan('nama', 'Nama Tampilan', '<input id="p-nama" maxlength="80" value="' + esc(me.nama) + '">') + UI.medan('wa', 'No. WhatsApp', '<input id="p-wa" inputmode="tel" maxlength="20" value="' + esc(me.wa) + '" placeholder="0812xxxxxxx">', { bantu: 'Untuk menerima notifikasi.' }) + '</div><button class="btn kuning" style="margin-top:14px" data-aksi="simpan">Simpan Profil</button>') +
    '</section><section class="kartu"><div class="kartu-judul"><h3>Akses Anda</h3></div>' +
    '<div class="baris-info"><span>Peran</span><b>' + esc(me.label) + '</b></div><div class="baris-info"><span>Badan usaha</span><b>' + esc(me.bu === 'SEMUA' || me.peran === 'owner' ? 'Semua badan usaha' : BOOT.bu.map(function (b) { return b.nama; }).join(', ')) + '</b></div>' +
    '<div class="baris-info"><span>Versi aplikasi</span><b>' + VERSI_APP + (API.versiServer ? ' · server ' + API.versiServer : '') + (DEMO ? ' · Mode Demo' : '') + '</b></div>' +
    '<h4 class="sub-judul">Pasang di HP / Laptop</h4><p class="kecil-abu">SlipFlow bisa dipasang seperti aplikasi (PWA): buka lebih cepat dan tampil layar penuh.</p><button class="btn mint" data-aksi="pasang">' + ikon('pasang', 18) + 'Pasang Aplikasi</button></section></div>';
  ctx.aksi('pasang', pasangApp);
  ctx.aksi('simpan', function (b) {
    UI.sibukTombol(b, true);
    T('profil.simpan', { nama: $('#p-nama', ctx.el).value, wa: $('#p-wa', ctx.el).value }, { sesudah: [['auth.boot', {}]] }).then(function () { UI.sibukTombol(b, false); UI.toast('Profil tersimpan.'); }, function (er) { UI.sibukTombol(b, false); UI.tandaiGalat(ctx.el, er.fields); UI.galat(er); });
  });
  return Promise.resolve();
}
