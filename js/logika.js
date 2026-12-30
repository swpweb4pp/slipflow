/* ===================================================================
 * SlipFlow — LOGIKA BISNIS INTI (murni, tanpa layanan Google langsung)
 * -------------------------------------------------------------------
 * Berkas ini SAMA PERSIS dengan backend/Logika.gs.
 *   - Di server GAS  : CC.env diisi adaptor Sheets/Drive (Kode.gs)
 *   - Di Mode Demo   : CC.env diisi adaptor memori peramban (demo.js)
 * Aturan: semua akses data, waktu, berkas, dan kunci lewat CC.env.
 * =================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};

(function (CC) {
  'use strict';

  CC.VERSI = '1.0.0';
  CC.A = CC.A || {};

  /* ---------------------------------------------------------------
   * 1. SKEMA DATA (nama tab & kolom). Kolom baru selalu di belakang.
   * --------------------------------------------------------------- */
  var T = CC.T = {
    BU: 'Badan_Usaha', KAT: 'Kategori', TRX: 'Transaksi', ITEM: 'Transaksi_Item', PER: 'Periode_Arsip',
    USER: 'Pengguna', AUDIT: 'Audit_Log', BAYAR: 'Pembayaran', LAP: 'Arsip_Laporan', KONTAK: 'Kontak',
    INTER: 'Kontak_Interaksi', ANTRI: 'Antrian_Notif', BLAST: 'Blast_WA', INGAT: 'Pengingat_Log', SET: 'Pengaturan'
  };
  CC.SKEMA = {
    Badan_Usaha: ['ID', 'Nama', 'Alamat', 'Saldo_Awal', 'Status', 'Telepon', 'NPWP', 'Warna', 'Dibuat_Pada'],
    Kategori: ['ID', 'Nama', 'Jenis', 'Batas_Anggaran', 'Induk_ID', 'Ikon', 'Status'],
    Transaksi: ['ID', 'Tanggal', 'ID_Badan_Usaha', 'ID_Kategori', 'Jenis', 'Nominal', 'Metode_Bayar', 'Catatan', 'Link_Nota',
      'Status', 'Dibuat_Oleh', 'Dibuat_Pada', 'Diubah_Oleh', 'Diubah_Pada',
      'Lawan_Transaksi', 'No_Nota', 'Status_Bayar', 'Jatuh_Tempo', 'Tanggal_Lunas', 'ID_Nota', 'Alasan_Hapus'],
    Transaksi_Item: ['ID', 'ID_Transaksi', 'Urut', 'Deskripsi', 'Qty', 'Satuan', 'Harga', 'Batal'],
    Periode_Arsip: ['ID', 'ID_Badan_Usaha', 'Bulan', 'Tahun', 'Status', 'Dikunci_Oleh', 'Dikunci_Pada', 'Alasan_Buka'],
    Pengguna: ['Email', 'Nama', 'Peran', 'ID_Badan_Usaha', 'Status', 'No_WA', 'Dibuat_Pada'],
    Audit_Log: ['Waktu', 'Email', 'Aksi', 'ID_Data', 'Detail'],
    Pembayaran: ['ID', 'ID_Transaksi', 'Grup_Bayar', 'ID_Badan_Usaha', 'Jumlah', 'Metode', 'No_Referensi', 'Tanggal', 'ID_Bukti',
      'Link_Bukti', 'Status', 'Dicatat_Oleh', 'Dicatat_Pada', 'Diverifikasi_Oleh', 'Diverifikasi_Pada', 'No_Kwitansi', 'Catatan'],
    Arsip_Laporan: ['ID', 'Nama_File', 'ID_Badan_Usaha', 'Periode', 'ID_File', 'Link', 'Ukuran', 'Dibuat_Oleh', 'Dibuat_Pada'],
    Kontak: ['ID', 'Nama', 'Jenis', 'No_WA', 'Email', 'Tag', 'Status_WA', 'Cek_WA_Pada', 'Opt_Out', 'Catatan', 'Jumlah_Pesan',
      'Terakhir_Dihubungi', 'Sumber', 'Status', 'Dibuat_Pada', 'Diperbarui_Pada'],
    Kontak_Interaksi: ['ID', 'ID_Kontak', 'Kanal', 'Arah', 'Ringkasan', 'ID_Ref', 'Oleh', 'Tanggal'],
    Antrian_Notif: ['ID', 'Kanal', 'Tujuan', 'Nama_Penerima', 'Subjek', 'Pesan', 'Event', 'ID_Ref', 'ID_Blast', 'Status',
      'Percobaan', 'Respon', 'Dibuat_Pada', 'Dikirim_Pada'],
    Blast_WA: ['ID', 'Judul', 'Pesan', 'Sasaran', 'Total', 'Terkirim', 'Gagal', 'Ukuran_Batch', 'Jeda_Detik', 'Status',
      'Dibuat_Oleh', 'Dibuat_Pada', 'Selesai_Pada'],
    Pengingat_Log: ['ID', 'Kunci', 'Jenis', 'ID_Transaksi', 'Tanggal'],
    Pengaturan: ['Kunci', 'Nilai', 'Keterangan']
  };
  CC.KUNCI = { Pengguna: 'Email', Pengaturan: 'Kunci', Audit_Log: '', Antrian_Notif: '', Kontak_Interaksi: '', Pengingat_Log: '' };
  // Tab "samping": hanya ditambah di ujung (append). Menambah baris tidak membuat cache data lain basi.
  CC.SAMPING = { Audit_Log: 1, Antrian_Notif: 1, Kontak_Interaksi: 1, Pengingat_Log: 1 };

  CC.DEFAULT_SET = {
    NAMA_APP: ['SlipFlow', 'Nama aplikasi di kop laporan'],
    METODE_BAYAR: ['Tunai,Transfer Bank,QRIS,Kartu Debit,Lainnya', 'Pilihan metode bayar, dipisah koma'],
    NOTIF_WA_AKTIF: ['tidak', 'Saklar utama WhatsApp: ya / tidak'],
    NOTIF_EMAIL_AKTIF: ['tidak', 'Saklar utama email: ya / tidak'],
    NOTIF_MATRIKS: ['{}', 'Pengaturan notifikasi per kejadian (diatur dari aplikasi)'],
    BATAS_TRANSAKSI_BESAR: ['10000000', 'Transaksi di atas nilai ini memicu notifikasi'],
    PENGINGAT_AKTIF: ['ya', 'Pengingat jatuh tempo H-3 dan H-0: ya / tidak'],
    APP_URL: ['', 'Alamat aplikasi (GitHub Pages), dipakai di pesan notifikasi']
  };

  var SEMUA = ['owner', 'admin', 'manajer', 'viewer'], PENGELOLA = ['owner', 'admin'], PENCATAT = ['owner', 'admin', 'manajer'];
  CC.LABEL_PERAN = { owner: 'Owner / Direktur', admin: 'Admin / Finance', manajer: 'Manajer Unit', viewer: 'Viewer' };
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  /* ---------------------------------------------------------------
   * 2. PEMBANTU UMUM
   * --------------------------------------------------------------- */
  function env() { return CC.env; }
  function db() { return CC.env.db; }
  function aksi(nama, opsi, fn) { opsi.fn = fn; CC.A[nama] = opsi; }
  function galat(code, message, fields) { var e = new Error(message); e.code = code; e.fields = fields || null; return e; }
  function wajib(ok, pesan, field) { if (!ok) { var f = null; if (field) { f = {}; f[field] = pesan; } throw galat('VALIDATION', pesan, f); } }
  function gagal_(code, message, fields) { return { ok: false, error: { code: code, message: message, fields: fields || null } }; }
  function teks(v, maks) { v = v === null || v === undefined ? '' : String(v).trim(); return maks ? v.slice(0, maks) : v; }
  function angka(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var s = String(v === null || v === undefined ? '' : v).replace(/\s|Rp/gi, '');
    if (!s) return 0;
    if (/^-?\d+(\.\d+)?$/.test(s)) return parseFloat(s);
    s = s.replace(/\./g, '').replace(',', '.');
    var n = parseFloat(s); return isFinite(n) ? n : 0;
  }
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; }
  function samaAman(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
  function sekarang() { return env().waktu(env().now()); }
  function hariIni() { return env().tgl(env().now()); }
  function keUTC(s) { var p = String(s).slice(0, 10).split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function dariUTC(ms) { var d = new Date(ms); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function tambahHari(s, n) { return dariUTC(keUTC(s) + n * 864e5); }
  function selisihHari(a, b) { return Math.round((keUTC(b) - keUTC(a)) / 864e5); }
  function tambahBulan(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + pad(m + 1); }
  function akhirBulan(ym) { return tambahHari(tambahBulan(ym, 1) + '-01', -1); }
  function validTgl(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && dariUTC(keUTC(s)) === s; }
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtRp(n, tanda) {
    n = Math.round(angka(n)); var neg = n < 0, s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : (tanda && n > 0 ? '+' : '')) + 'Rp ' + s;
  }
  function tglIndo(s, panjang) {
    if (!validTgl(String(s).slice(0, 10))) return s || '';
    var p = String(s).slice(0, 10).split('-');
    return (+p[2]) + ' ' + (panjang ? BULAN : BLN)[+p[1] - 1] + ' ' + p[0];
  }
  function hariIndo(s) { var d = new Date(keUTC(s)); return HARI[d.getUTCDay()] + ', ' + tglIndo(s, true); }
  function namaBulan(ym) { return BULAN[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); }
  function uid(n) { return String(env().uuid()).replace(/-/g, '').slice(0, n || 10).toUpperCase(); }
  function nextId(prefix, digit, daftar) {
    var maks = 0, re = new RegExp('^' + prefix.replace(/[-]/g, '\\-') + '(\\d+)$');
    daftar.forEach(function (id) { var m = re.exec(String(id)); if (m) maks = Math.max(maks, +m[1]); });
    return prefix + pad(maks + 1, digit);
  }
  function hp08(v) { var d = String(v || '').replace(/\D/g, ''); if (!d) return ''; if (d.indexOf('62') === 0) d = '0' + d.slice(2); else if (d.charAt(0) === '8') d = '0' + d; return d; }
  function hp62(v) { var d = hp08(v); return d ? '62' + d.slice(1) : ''; }
  function hpValid(v) { return /^08\d{7,12}$/.test(hp08(v)); }
  function emailValid(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); }
  function isi(tpl, v) { return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined && v[k] !== null ? String(v[k]) : ''; }); }
  function normPeran(p) {
    p = String(p || '').toLowerCase();
    if (p.indexOf('owner') >= 0 || p.indexOf('direktur') >= 0) return 'owner';
    if (p.indexOf('admin') >= 0 || p.indexOf('finance') >= 0) return 'admin';
    if (p.indexOf('manajer') >= 0 || p.indexOf('manager') >= 0) return 'manajer';
    return 'viewer';
  }
  function parseBU(v) {
    v = String(v || '').trim();
    if (!v || v.toUpperCase() === 'SEMUA') return v ? 'SEMUA' : [];
    return v.split(/[,;\s]+/).map(function (x) { return x.trim(); }).filter(String);
  }
  function aktif(v) { return String(v || '').toLowerCase() === 'aktif'; }

  /* ---------------------------------------------------------------
   * 3. HAK AKSES & DATA DASAR
   * --------------------------------------------------------------- */
  function akses(u) { return (u.peran === 'owner' || u.bu === 'SEMUA') ? null : (u.bu || []); }
  function bolehBU(u, id) { var a = akses(u); return !a || a.indexOf(id) >= 0; }
  function peta(t) { var m = {}, k = CC.KUNCI[t] || 'ID'; db().all(t).forEach(function (r) { m[r[k]] = r; }); return m; }
  function semuaTrx() { return db().all(T.TRX).filter(function (r) { return r.ID && r.Status !== 'dihapus'; }); }
  function trxAkses(u, bu) { return semuaTrx().filter(function (r) { return bolehBU(u, r.ID_Badan_Usaha) && (!bu || r.ID_Badan_Usaha === bu); }); }
  function dalam(rows, dari, sampai) { return rows.filter(function (r) { var t = String(r.Tanggal).slice(0, 10); return t >= dari && t <= sampai; }); }
  function sb(r) { return r.Status_Bayar || 'lunas'; }
  function petaKunci() {
    var m = {};
    db().all(T.PER).forEach(function (p) { if (String(p.Status).toLowerCase() === 'terkunci') m[p.ID_Badan_Usaha + '|' + p.Tahun + '-' + pad(p.Bulan)] = 1; });
    return m;
  }
  function terkunci(pk, bu, tgl) { return !!pk[bu + '|' + String(tgl).slice(0, 7)]; }
  function petaItem(ids) {
    var set = null, m = {};
    if (ids) { set = {}; ids.forEach(function (i) { set[i] = 1; }); }
    db().all(T.ITEM).forEach(function (i) {
      if (set && !set[i.ID_Transaksi]) return;
      if (i.Batal === 'hapus') return;
      (m[i.ID_Transaksi] = m[i.ID_Transaksi] || []).push(i);
    });
    Object.keys(m).forEach(function (k) { m[k].sort(function (a, b) { return angka(a.Urut) - angka(b.Urut); }); });
    return m;
  }
  function vmItem(i) { return { id: i.ID, d: i.Deskripsi, q: angka(i.Qty), s: i.Satuan || '', h: angka(i.Harga), b: i.Batal === 'ya' }; }
  function katNama(katM, id) { var k = katM[id]; return k ? k.Nama : (id || '-'); }
  function vmTrx(r, c) {
    var it = (c.items && c.items[r.ID]) || [];
    return {
      id: r.ID, tgl: String(r.Tanggal).slice(0, 10), jam: String(r.Dibuat_Pada || '').slice(11, 16),
      bu: r.ID_Badan_Usaha, buNama: (c.bu[r.ID_Badan_Usaha] || {}).Nama || r.ID_Badan_Usaha,
      lawan: r.Lawan_Transaksi || '', noNota: r.No_Nota || '', jenis: r.Jenis, kat: r.ID_Kategori,
      katNama: katNama(c.kat, r.ID_Kategori), nominal: angka(r.Nominal), metode: r.Metode_Bayar || '',
      sb: sb(r), jt: String(r.Jatuh_Tempo || '').slice(0, 10), kunci: terkunci(c.pk, r.ID_Badan_Usaha, r.Tanggal),
      nota: !!(r.ID_Nota || r.Link_Nota), items: it.slice(0, 3).map(vmItem), nItem: it.length, catatan: r.Catatan || ''
    };
  }
  function urutTrx(a, b) { var x = String(b.Tanggal) + String(b.Dibuat_Pada), y = String(a.Tanggal) + String(a.Dibuat_Pada); return x < y ? -1 : x > y ? 1 : 0; }
  function agregat(rows) {
    var a = { masuk: 0, keluar: 0, n: rows.length };
    rows.forEach(function (r) { a[r.Jenis === 'masuk' ? 'masuk' : 'keluar'] += angka(r.Nominal); });
    a.laba = a.masuk - a.keluar; return a;
  }
  function pct(kini, lalu) { if (!lalu) return kini ? null : 0; return Math.round((kini - lalu) / Math.abs(lalu) * 1000) / 10; }
  function trenBulan(rows, bulan) {
    var m = {}; bulan.forEach(function (b) { m[b] = { k: b, label: BLN[+b.slice(5, 7) - 1], masuk: 0, keluar: 0 }; });
    rows.forEach(function (r) { var x = m[String(r.Tanggal).slice(0, 7)]; if (x) x[r.Jenis === 'masuk' ? 'masuk' : 'keluar'] += angka(r.Nominal); });
    return bulan.map(function (b) { var x = m[b]; x.laba = x.masuk - x.keluar; return x; });
  }
  function trenHari(rows, dari, sampai) {
    var m = {}, urut = [], t = dari;
    while (t <= sampai && urut.length < 62) { m[t] = { k: t, label: String(+t.slice(8, 10)), masuk: 0, keluar: 0 }; urut.push(t); t = tambahHari(t, 1); }
    rows.forEach(function (r) { var x = m[String(r.Tanggal).slice(0, 10)]; if (x) x[r.Jenis === 'masuk' ? 'masuk' : 'keluar'] += angka(r.Nominal); });
    return urut.map(function (k) { var x = m[k]; x.laba = x.masuk - x.keluar; return x; });
  }
  function komposisi(rows, katM, jenis, maks) {
    var g = {}, total = 0;
    rows.forEach(function (r) {
      if (r.Jenis !== jenis) return;
      var k = katM[r.ID_Kategori], id = k && k.Induk_ID && katM[k.Induk_ID] ? k.Induk_ID : r.ID_Kategori;
      var n = angka(r.Nominal); total += n;
      (g[id] = g[id] || { id: id, nama: katNama(katM, id), nilai: 0 }).nilai += n;
    });
    var arr = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.nilai - a.nilai; });
    if (maks && arr.length > maks) {
      var sisa = arr.slice(maks - 1).reduce(function (s, x) { return s + x.nilai; }, 0);
      arr = arr.slice(0, maks - 1).concat([{ id: '_lain', nama: 'Lainnya', nilai: sisa }]);
    }
    arr.forEach(function (x) { x.pct = total ? Math.round(x.nilai / total * 1000) / 10 : 0; });
    return { total: total, rows: arr };
  }
  function rentang(p) {
    p = p || {};
    var t = hariIni(), r = p.rentang || 'bulan', dari, sampai, sd, ss;
    if (r === 'hari') { dari = sampai = t; }
    else if (r === 'minggu') { var dow = (new Date(keUTC(t)).getUTCDay() + 6) % 7; dari = tambahHari(t, -dow); sampai = tambahHari(dari, 6); }
    else if (r === 'bulan') { dari = t.slice(0, 7) + '-01'; sampai = akhirBulan(t.slice(0, 7)); }
    else if (r === 'kuartal') { var q0 = Math.floor((+t.slice(5, 7) - 1) / 3) * 3 + 1; dari = t.slice(0, 4) + '-' + pad(q0) + '-01'; sampai = akhirBulan(tambahBulan(dari.slice(0, 7), 2)); }
    else if (r === 'tahun') { var y = /^\d{4}$/.test(String(p.tahun || '')) ? String(p.tahun) : t.slice(0, 4); dari = y + '-01-01'; sampai = y + '-12-31'; }
    else if (r === 'bulanKe') { var ym = /^\d{4}-\d{2}$/.test(p.bulan || '') ? p.bulan : t.slice(0, 7); dari = ym + '-01'; sampai = akhirBulan(ym); }
    else { r = 'kustom'; dari = validTgl(p.dari) ? p.dari : t.slice(0, 7) + '-01'; sampai = validTgl(p.sampai) ? p.sampai : t; if (dari > sampai) { var x = dari; dari = sampai; sampai = x; } }
    if (r === 'bulan' || r === 'bulanKe') { var pm = tambahBulan(dari.slice(0, 7), -1); sd = pm + '-01'; ss = akhirBulan(pm); }
    else if (r === 'kuartal') { var pq = tambahBulan(dari.slice(0, 7), -3); sd = pq + '-01'; ss = akhirBulan(tambahBulan(pq, 2)); }
    else if (r === 'tahun') { var py = +dari.slice(0, 4) - 1; sd = py + '-01-01'; ss = py + '-12-31'; }
    else { var n = selisihHari(dari, sampai) + 1; ss = tambahHari(dari, -1); sd = tambahHari(ss, -(n - 1)); }
    return { dari: dari, sampai: sampai, sDari: sd, sSampai: ss, jenis: r };
  }
  function cariCocok(r, q, c) {
    if (!q) return true;
    var hay = [r.ID, r.Lawan_Transaksi, r.No_Nota, r.Catatan, (c.bu[r.ID_Badan_Usaha] || {}).Nama, katNama(c.kat, r.ID_Kategori)].join(' ').toLowerCase();
    if (hay.indexOf(q) >= 0) return true;
    var dig = q.replace(/[^\d]/g, '');
    return /^[\d.,\srp]+$/i.test(q) && dig.length >= 3 && String(Math.round(angka(r.Nominal))).indexOf(dig) >= 0;
  }
  function audit(u, aksiNama, id, detail) {
    db().append(T.AUDIT, [{ Waktu: sekarang(), Email: (u && u.email) || String(u || ''), Aksi: aksiNama, ID_Data: id || '', Detail: teks(detail, 1000) }]);
  }
  function setelan(k) { var r = db().get(T.SET, k); var v = r ? r.Nilai : ''; return v === '' || v === null || v === undefined ? ((CC.DEFAULT_SET[k] || [''])[0]) : String(v); }
  function simpanSetelan(k, v) {
    if (db().get(T.SET, k)) db().update(T.SET, k, { Nilai: v });
    else db().insert(T.SET, [{ Kunci: k, Nilai: v, Keterangan: (CC.DEFAULT_SET[k] || ['', ''])[1] }]);
  }
  function cekBerkas(b, maksMB) {
    wajib(b && b.data && b.mime, 'Berkas tidak terbaca.');
    wajib(/^(image\/(jpeg|png|webp|heic|heif)|application\/pdf)$/.test(b.mime), 'Jenis berkas harus foto (JPG/PNG/WEBP) atau PDF.');
    var ukuran = Math.floor(String(b.data).length * 3 / 4);
    wajib(ukuran <= (maksMB || 5) * 1048576, 'Ukuran berkas maksimal ' + (maksMB || 5) + ' MB.');
    return ukuran;
  }
  function penerima(bu, peran) {
    return db().all(T.USER).filter(function (r) {
      if (!aktif(r.Status) || (peran && peran.indexOf(normPeran(r.Peran)) < 0)) return false;
      var u = { peran: normPeran(r.Peran), bu: parseBU(r.ID_Badan_Usaha) };
      return !bu || bolehBU(u, bu);
    }).map(function (r) { return { nama: r.Nama, hp: r.No_WA, email: r.Email }; });
  }
  function diffTeks(lama, baru, label) {
    var out = [];
    Object.keys(label).forEach(function (k) {
      var a = lama[k] === undefined || lama[k] === null ? '' : String(lama[k]), b = baru[k] === undefined || baru[k] === null ? '' : String(baru[k]);
      if (k === 'Nominal' || k === 'Saldo_Awal' || k === 'Batas_Anggaran') { if (angka(a) !== angka(b)) out.push(label[k] + ': ' + fmtRp(a) + ' → ' + fmtRp(b)); }
      else if (a !== b) out.push(label[k] + ': ' + (a || '-') + ' → ' + (b || '-'));
    });
    return out.join('; ');
  }

  /* ---------------------------------------------------------------
   * 4. PINTU MASUK AKSI + TOKEN SESI
   * --------------------------------------------------------------- */
  CC.handle = function (req) {
    var a = CC.A[req.action];
    if (!a) return gagal_('NOT_FOUND', 'Aksi tidak dikenal: ' + req.action);
    var ctx = { u: null, sesi: {} };
    try {
      if (!a.publik) {
        var u = CC.verifikasiToken(req.token, ctx.sesi);
        if (!u) return gagal_('AUTH_REQUIRED', 'Sesi Anda berakhir. Silakan masuk lagi.');
        if (a.roles && a.roles.indexOf(u.peran) < 0) return gagal_('FORBIDDEN', 'Peran Anda (' + CC.LABEL_PERAN[u.peran] + ') tidak boleh melakukan tindakan ini.');
        ctx.u = u;
      }
      var res = { ok: true, data: a.fn(ctx, req.payload || {}) };
      if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
      return res;
    } catch (e) {
      if (e && e.code) return gagal_(e.code, e.message, e.fields);
      if (typeof console !== 'undefined') console.error('[' + req.action + ']', (e && e.stack) || e);
      return gagal_('SERVER', 'Terjadi kesalahan di server: ' + ((e && e.message) || e));
    }
  };

  var SESI_JAM = 12;
  CC.buatToken = function (email, nama, darurat) {
    var now = env().now().getTime();
    var body = env().b64(JSON.stringify({ e: email, n: nama || '', i: now, x: now + SESI_JAM * 36e5, d: darurat ? 1 : 0 }));
    return body + '.' + env().hmac(body);
  };
  CC.verifikasiToken = function (t, sesi) {
    try {
      var parts = String(t || '').split('.');
      if (parts.length !== 2 || !samaAman(env().hmac(parts[0]), parts[1])) return null;
      var p = JSON.parse(env().unb64(parts[0])), now = env().now().getTime();
      if (!p.x || p.x < now) return null;
      if (p.i < Number(env().prop('REV_' + p.e) || 0)) return null;
      var u;
      if (p.d) u = { email: 'darurat', nama: 'Akses Darurat', peran: 'owner', bu: 'SEMUA', darurat: true, wa: '' };
      else {
        var r = db().get(T.USER, p.e);
        if (!r || !aktif(r.Status)) return null;
        u = { email: String(r.Email).toLowerCase(), nama: r.Nama || p.n, peran: normPeran(r.Peran), bu: parseBU(r.ID_Badan_Usaha), wa: r.No_WA || '' };
      }
      if (sesi && now - p.i > SESI_JAM * 36e5 / 2) sesi.tokenBaru = CC.buatToken(p.e, u.nama, p.d);
      return u;
    } catch (e) { return null; }
  };
  function meVm(u) { return { email: u.email, nama: u.nama, peran: u.peran, label: CC.LABEL_PERAN[u.peran], bu: u.bu, wa: u.wa || '', darurat: !!u.darurat }; }

  /* ---------------------------------------------------------------
   * 5. AUTENTIKASI & BOOT
   * --------------------------------------------------------------- */
  aksi('auth.config', { publik: true }, function () {
    return { clientId: env().prop('GOOGLE_CLIENT_ID') || '', nama: setelan('NAMA_APP'), versi: CC.VERSI, demo: !!env().demo };
  });

  aksi('auth.google', { publik: true, tulis: true }, function (ctx, p) {
    var info = env().verifikasiGoogle(teks(p.credential, 4000));    // {email, nama, foto} — gagal = lempar galat
    var email = String(info.email || '').toLowerCase();
    var r = db().get(T.USER, email);
    if (!r || !aktif(r.Status)) {
      env().lock(function () { audit(email, 'masuk-ditolak', email, 'Email belum terdaftar atau nonaktif'); });
      throw galat('AKSES_DITOLAK', 'Akses ditolak. Email Anda belum terdaftar.');
    }
    env().lock(function () { audit(email, 'masuk', email, 'Masuk dengan Google'); });
    var u = { email: email, nama: r.Nama || info.nama, peran: normPeran(r.Peran), bu: parseBU(r.ID_Badan_Usaha), wa: r.No_WA || '' };
    return { token: CC.buatToken(email, u.nama), me: meVm(u), foto: info.foto || '' };
  });

  aksi('auth.darurat', { publik: true, tulis: true }, function (ctx, p) {
    env().cekDarurat(teks(p.user, 60), String(p.pass || ''));      // gagal = lempar galat (termasuk penguncian 15 menit)
    env().lock(function () { audit('darurat', 'masuk', 'darurat', 'Masuk dengan akses darurat'); });
    var u = { email: 'darurat', nama: 'Akses Darurat', peran: 'owner', bu: 'SEMUA', darurat: true };
    return { token: CC.buatToken('darurat', u.nama, true), me: meVm(u), foto: '' };
  });

  aksi('auth.boot', { roles: SEMUA }, function (ctx) {
    var u = ctx.u, t0 = hariIni();
    var bus = db().all(T.BU).filter(function (b) { return b.ID && bolehBU(u, b.ID) && b.Status !== 'dihapus'; })
      .map(function (b) { return { id: b.ID, nama: b.Nama, alamat: b.Alamat || '', telepon: b.Telepon || '', status: String(b.Status || 'aktif').toLowerCase(), warna: b.Warna || '' }; });
    var kat = db().all(T.KAT).filter(function (k) { return k.ID && k.Status !== 'dihapus'; })
      .map(function (k) { return { id: k.ID, nama: k.Nama, jenis: k.Jenis, induk: k.Induk_ID || '', batas: angka(k.Batas_Anggaran), ikon: k.Ikon || '', status: String(k.Status || 'aktif').toLowerCase() }; });
    var pk = petaKunci(), kunci = Object.keys(pk).filter(function (k) { return bolehBU(u, k.split('|')[0]); });
    var trx = trxAkses(u), lawan = {}, tempo = 0;
    trx.forEach(function (r) {
      if (r.Lawan_Transaksi) lawan[r.Lawan_Transaksi] = (lawan[r.Lawan_Transaksi] || 0) + 1;
      if (sb(r) !== 'lunas' && r.Jatuh_Tempo && String(r.Jatuh_Tempo).slice(0, 10) <= tambahHari(t0, 3)) tempo++;
    });
    db().all(T.KONTAK).forEach(function (k) { if (k.Nama && k.Status !== 'arsip') lawan[k.Nama] = (lawan[k.Nama] || 0) + 1; });
    var verif = {};
    if (PENGELOLA.indexOf(u.peran) >= 0) db().all(T.BAYAR).forEach(function (b) { if (b.Status === 'Menunggu' && bolehBU(u, b.ID_Badan_Usaha)) verif[b.Grup_Bayar] = 1; });
    return {
      me: meVm(u), bu: bus, kat: kat, kunci: kunci, hariIni: t0,
      metode: setelan('METODE_BAYAR').split(',').map(function (x) { return x.trim(); }).filter(String),
      lawan: Object.keys(lawan).sort(function (a, b) { return lawan[b] - lawan[a]; }).slice(0, 400),
      badge: { tagihan: tempo, verifikasi: Object.keys(verif).length },
      app: { nama: setelan('NAMA_APP'), versi: CC.VERSI }
    };
  });

  /* ---------------------------------------------------------------
   * 6. DASHBOARD
   * --------------------------------------------------------------- */
  function anggaranBulan(rows, katM, ym) {
    var pakai = {};
    dalam(rows, ym + '-01', akhirBulan(ym)).forEach(function (r) {
      if (r.Jenis !== 'keluar') return;
      var n = angka(r.Nominal), k = katM[r.ID_Kategori];
      pakai[r.ID_Kategori] = (pakai[r.ID_Kategori] || 0) + n;
      if (k && k.Induk_ID) pakai[k.Induk_ID] = (pakai[k.Induk_ID] || 0) + n;
    });
    return Object.keys(katM).map(function (id) { return katM[id]; })
      .filter(function (k) { return k.Jenis === 'keluar' && angka(k.Batas_Anggaran) > 0 && k.Status !== 'dihapus'; })
      .map(function (k) { var b = angka(k.Batas_Anggaran), x = pakai[k.ID] || 0; return { id: k.ID, nama: k.Nama, batas: b, pakai: x, pct: Math.round(x / b * 100) }; })
      .filter(function (x) { return x.pct >= 80; }).sort(function (a, b) { return b.pct - a.pct; });
  }
  function ringkasTagihan(rows, t0) {
    var o = { hutang: 0, nHutang: 0, piutang: 0, nPiutang: 0, tempo: 0, telat: 0 };
    rows.forEach(function (r) {
      if (sb(r) === 'lunas') return;
      var n = angka(r.Nominal);
      if (r.Jenis === 'keluar') { o.hutang += n; o.nHutang++; } else { o.piutang += n; o.nPiutang++; }
      var jt = String(r.Jatuh_Tempo || '').slice(0, 10);
      if (jt && jt < t0) o.telat++; else if (jt && jt <= tambahHari(t0, 7)) o.tempo++;
    });
    return o;
  }
  aksi('dash.data', { roles: SEMUA }, function (ctx, p) {
    var u = ctx.u, bu = teks(p.bu, 20), rg = rentang(p), t0 = hariIni();
    wajib(!bu || bolehBU(u, bu), 'Anda tidak punya akses ke badan usaha ini.');
    var semua = trxAkses(u, bu), katM = peta(T.KAT);
    var kini = dalam(semua, rg.dari, rg.sampai), lalu = dalam(semua, rg.sDari, rg.sSampai);
    var a = agregat(kini), b = agregat(lalu), akhir = rg.sampai.slice(0, 7), bulan = [], i;
    if (rg.jenis === 'tahun') { for (i = 1; i <= 12; i++) bulan.push(rg.dari.slice(0, 4) + '-' + pad(i)); }
    else if (rg.jenis === 'kustom') { var m = rg.dari.slice(0, 7); if (selisihHari(m + '-01', akhir + '-01') > 730) m = tambahBulan(akhir, -23); while (m <= akhir) { bulan.push(m); m = tambahBulan(m, 1); } }
    else { for (i = 5; i >= 0; i--) bulan.push(tambahBulan(akhir, -i)); }
    return {
      rentang: rg, masuk: a.masuk, keluar: a.keluar, laba: a.laba, n: a.n,
      tumbuh: pct(a.laba, b.laba), tumbuhMasuk: pct(a.masuk, b.masuk), tumbuhKeluar: pct(a.keluar, b.keluar),
      tren: trenBulan(semua, bulan), komposisi: komposisi(kini, katM, 'keluar', 5),
      anggaran: anggaranBulan(semua, katM, t0.slice(0, 7)), tagihan: ringkasTagihan(semua, t0)
    };
  });

  /* ---------------------------------------------------------------
   * 7. TRANSAKSI
   * --------------------------------------------------------------- */
  aksi('trx.list', { roles: SEMUA }, function (ctx, p) {
    var u = ctx.u, c = { bu: peta(T.BU), kat: peta(T.KAT), pk: petaKunci() }, q = teks(p.q, 80).toLowerCase();
    var dari = validTgl(p.dari) ? p.dari : '0000-01-01', sampai = validTgl(p.sampai) ? p.sampai : '9999-12-31';
    var rows = trxAkses(u, teks(p.bu, 20)).filter(function (r) {
      var t = String(r.Tanggal).slice(0, 10);
      if (t < dari || t > sampai) return false;
      if (p.kat && r.ID_Kategori !== p.kat && (c.kat[r.ID_Kategori] || {}).Induk_ID !== p.kat) return false;
      if (p.jenis && r.Jenis !== p.jenis) return false;
      return cariCocok(r, q, c);
    });
    var hitung = { semua: rows.length, proses: 0, selesai: 0 };
    rows.forEach(function (r) { if (sb(r) === 'lunas') hitung.selesai++; else hitung.proses++; });
    if (p.tab === 'proses') rows = rows.filter(function (r) { return sb(r) !== 'lunas'; });
    else if (p.tab === 'selesai') rows = rows.filter(function (r) { return sb(r) === 'lunas'; });
    rows.sort(urutTrx);
    var per = Math.min(60, Math.max(6, +p.per || 24)), hal = Math.max(1, +p.hal || 1), potong = rows.slice((hal - 1) * per, hal * per);
    c.items = petaItem(potong.map(function (r) { return r.ID; }));
    return { rows: potong.map(function (r) { return vmTrx(r, c); }), total: rows.length, hal: hal, per: per, hitung: hitung };
  });

  function bolehUbahTrx(u, r, pk) {
    return PENCATAT.indexOf(u.peran) >= 0 && bolehBU(u, r.ID_Badan_Usaha) && r.Status !== 'dihapus' && !terkunci(pk, r.ID_Badan_Usaha, r.Tanggal);
  }
  aksi('trx.detail', { roles: SEMUA }, function (ctx, p) {
    var u = ctx.u, r = db().get(T.TRX, teks(p.id, 40));
    if (!r || r.Status === 'dihapus') throw galat('NOT_FOUND', 'Transaksi tidak ditemukan atau sudah dihapus.');
    if (!bolehBU(u, r.ID_Badan_Usaha)) throw galat('FORBIDDEN', 'Anda tidak punya akses ke transaksi ini.');
    var c = { bu: peta(T.BU), kat: peta(T.KAT), pk: petaKunci(), items: petaItem([r.ID]) };
    var v = vmTrx(r, c), b = c.bu[r.ID_Badan_Usaha] || {};
    v.items = (c.items[r.ID] || []).map(vmItem);
    v.buInfo = { nama: b.Nama || r.ID_Badan_Usaha, alamat: b.Alamat || '', telepon: b.Telepon || '', npwp: b.NPWP || '' };
    v.katInduk = ((c.kat[(c.kat[r.ID_Kategori] || {}).Induk_ID]) || {}).Nama || '';
    v.dibuat = { oleh: r.Dibuat_Oleh, pada: r.Dibuat_Pada }; v.diubah = { oleh: r.Diubah_Oleh, pada: r.Diubah_Pada };
    v.idNota = r.ID_Nota || ''; v.linkNota = r.Link_Nota || ''; v.tglLunas = r.Tanggal_Lunas || '';
    v.riwayat = (env().cariAudit(r.ID) || []).slice(-25).reverse();
    v.bayar = db().all(T.BAYAR).filter(function (x) { return x.ID_Transaksi === r.ID; }).map(function (x) {
      return { id: x.ID, grup: x.Grup_Bayar, jumlah: angka(x.Jumlah), metode: x.Metode, tgl: x.Tanggal, status: x.Status, kw: x.No_Kwitansi || '', bukti: x.ID_Bukti || '', oleh: x.Dicatat_Oleh, catatan: x.Catatan || '' };
    });
    v.boleh = {
      ubah: bolehUbahTrx(u, r, c.pk) && sb(r) !== 'verifikasi',
      hapus: PENGELOLA.indexOf(u.peran) >= 0 && bolehBU(u, r.ID_Badan_Usaha) && !v.kunci && sb(r) !== 'verifikasi',
      bayar: bolehUbahTrx(u, r, c.pk) && sb(r) === 'menunggu',
      cetak: u.peran !== 'viewer'
    };
    return v;
  });

  aksi('trx.simpan', { roles: PENCATAT, tulis: true }, function (ctx, p) {
    var u = ctx.u, id = teks(p.id, 40), baru = !id;
    var d = {
      tanggal: teks(p.tanggal, 10), bu: teks(p.bu, 20), jenis: p.jenis === 'masuk' || p.jenis === 'keluar' ? p.jenis : '',
      kat: teks(p.kat, 20), metode: teks(p.metode, 40), lawan: teks(p.lawan, 120), noNota: teks(p.noNota, 60),
      catatan: teks(p.catatan, 1000), sb: p.statusBayar === 'menunggu' ? 'menunggu' : 'lunas', jt: teks(p.jatuhTempo, 10)
    };
    var items = (p.items || []).slice(0, 100).map(function (it) {
      return { d: teks(it.d, 200), q: angka(it.q), s: teks(it.s, 20), h: Math.round(angka(it.h)), b: !!it.b };
    }).filter(function (it) { return it.d || it.h; });
    var f = {};
    if (!validTgl(d.tanggal)) f.tanggal = 'Tanggal wajib diisi.';
    else if (d.tanggal > tambahHari(hariIni(), 1)) f.tanggal = 'Tanggal tidak boleh lebih dari 1 hari ke depan.';
    if (!d.bu) f.bu = 'Pilih badan usaha.';
    if (!d.jenis) f.jenis = 'Pilih jenis transaksi.';
    if (!d.kat) f.kat = 'Pilih kategori.';
    if (!d.metode) f.metode = 'Pilih metode bayar.';
    items.forEach(function (it, i) {
      if (!it.d) f['item' + i] = 'Deskripsi item wajib diisi.';
      else if (!(it.q > 0)) f['item' + i] = 'Qty harus lebih dari 0.';
      else if (it.h < 0) f['item' + i] = 'Harga tidak boleh negatif.';
    });
    var nominal = Math.round(items.length ? items.reduce(function (s, it) { return it.b ? s : s + it.q * it.h; }, 0) : angka(p.nominal));
    if (!(nominal > 0)) f.nominal = 'Nominal harus lebih dari 0.';
    if (d.sb === 'menunggu' && d.jt && !validTgl(d.jt)) f.jt = 'Tanggal jatuh tempo tidak valid.';
    if (Object.keys(f).length) throw galat('VALIDATION', 'Periksa kembali isian yang ditandai.', f);
    if (!bolehBU(u, d.bu)) throw galat('FORBIDDEN', 'Anda tidak punya akses ke badan usaha ini.');

    // Unggah nota DI LUAR kunci (kerja lambat tidak boleh menahan pengguna lain)
    var unggah = null;
    if (p.nota && p.nota.data) {
      cekBerkas(p.nota, 5);
      unggah = env().simpanBerkas({ nama: (id || 'TRX-baru') + '_' + teks(p.nota.nama, 80), mime: p.nota.mime, data: p.nota.data, jenis: 'Nota', bu: d.bu });
    }
    try {
      return env().lock(function () {
        var b = db().get(T.BU, d.bu), k = db().get(T.KAT, d.kat), pk = petaKunci(), now = sekarang(), lama = null;
        if (!b) throw galat('VALIDATION', 'Badan usaha tidak ditemukan.', { bu: 'Badan usaha tidak ditemukan.' });
        if (!k || k.Status === 'dihapus') throw galat('VALIDATION', 'Kategori tidak ditemukan.', { kat: 'Kategori tidak ditemukan.' });
        if (k.Jenis !== d.jenis) throw galat('VALIDATION', 'Kategori tidak cocok dengan jenis transaksi.', { kat: 'Pilih kategori ' + d.jenis + '.' });
        if (terkunci(pk, d.bu, d.tanggal)) throw galat('LOCKED', 'Periode ' + namaBulan(d.tanggal.slice(0, 7)) + ' untuk ' + b.Nama + ' sudah dikunci. Data hanya bisa dibaca.');
        if (baru) {
          if (!aktif(b.Status)) throw galat('VALIDATION', 'Badan usaha ' + b.Nama + ' sedang nonaktif.', { bu: 'Badan usaha nonaktif.' });
          if (String(k.Status || 'aktif') !== 'aktif') throw galat('VALIDATION', 'Kategori ' + k.Nama + ' sedang nonaktif.', { kat: 'Kategori nonaktif.' });
          var hari = now.slice(0, 10).replace(/-/g, '');
          id = nextId('TRX-' + hari + '-', 3, db().all(T.TRX).map(function (r) { return r.ID; }));
        } else {
          lama = db().get(T.TRX, id);
          if (!lama || lama.Status === 'dihapus') throw galat('NOT_FOUND', 'Transaksi tidak ditemukan.');
          if (!bolehBU(u, lama.ID_Badan_Usaha)) throw galat('FORBIDDEN', 'Anda tidak punya akses ke transaksi ini.');
          if (terkunci(pk, lama.ID_Badan_Usaha, lama.Tanggal)) throw galat('LOCKED', 'Periode transaksi ini sudah dikunci. Data hanya bisa dibaca.');
          if (sb(lama) === 'verifikasi') throw galat('VALIDATION', 'Transaksi sedang menunggu verifikasi pembayaran. Selesaikan verifikasi dulu.');
        }
        var adaBayar = !baru && db().all(T.BAYAR).some(function (x) { return x.ID_Transaksi === id && x.Status === 'Terverifikasi'; });
        var statusBayar = adaBayar ? 'lunas' : d.sb;
        var row = {
          Tanggal: d.tanggal, ID_Badan_Usaha: d.bu, ID_Kategori: d.kat, Jenis: d.jenis, Nominal: nominal, Metode_Bayar: d.metode,
          Catatan: d.catatan, Lawan_Transaksi: d.lawan, No_Nota: d.noNota, Status_Bayar: statusBayar,
          Jatuh_Tempo: statusBayar === 'menunggu' ? d.jt : '',
          Tanggal_Lunas: statusBayar === 'lunas' ? ((lama && lama.Tanggal_Lunas) || d.tanggal) : '',
          Diubah_Oleh: u.email, Diubah_Pada: now
        };
        if (unggah) { row.ID_Nota = unggah.id; row.Link_Nota = unggah.url; }
        else if (p.hapusNota) { row.ID_Nota = ''; row.Link_Nota = ''; }
        if (baru) {
          row.ID = id; row.Status = 'aktif'; row.Dibuat_Oleh = u.email; row.Dibuat_Pada = now;
          if (!unggah) { row.ID_Nota = ''; row.Link_Nota = ''; }
          db().insert(T.TRX, [row]);
          audit(u, 'buat', id, 'Transaksi dibuat: ' + d.jenis + ' ' + fmtRp(nominal) + ' · ' + b.Nama + ' · ' + k.Nama + (d.lawan ? ' · ' + d.lawan : ''));
        } else {
          var beda = diffTeks(lama, row, { Tanggal: 'Tanggal', ID_Badan_Usaha: 'Badan usaha', ID_Kategori: 'Kategori', Jenis: 'Jenis', Nominal: 'Nominal', Metode_Bayar: 'Metode', Lawan_Transaksi: 'Lawan transaksi', No_Nota: 'No. nota', Status_Bayar: 'Status bayar', Jatuh_Tempo: 'Jatuh tempo', Catatan: 'Catatan' });
          db().update(T.TRX, id, row);
          if (beda) audit(u, 'ubah', id, beda);
        }
        if (unggah) audit(u, 'ubah', id, 'Mengunggah lampiran foto nota');
        else if (p.hapusNota && lama && lama.ID_Nota) audit(u, 'ubah', id, 'Melepas lampiran nota');
        // Rincian item: baris lama dipakai ulang, kelebihan ditandai 'hapus'
        var lamaItem = baru ? [] : (petaItem([id])[id] || []);
        var maks = 0; lamaItem.forEach(function (x) { var m = /-(\d+)$/.exec(x.ID); if (m) maks = Math.max(maks, +m[1]); });
        db().all(T.ITEM).forEach(function (x) { if (x.ID_Transaksi === id) { var m = /-(\d+)$/.exec(x.ID); if (m) maks = Math.max(maks, +m[1]); } });
        items.forEach(function (it, i) {
          var patch = { Urut: i + 1, Deskripsi: it.d, Qty: it.q, Satuan: it.s, Harga: it.h, Batal: it.b ? 'ya' : '' };
          if (lamaItem[i]) db().update(T.ITEM, lamaItem[i].ID, patch);
          else { maks++; patch.ID = id + '-' + maks; patch.ID_Transaksi = id; db().insert(T.ITEM, [patch]); }
        });
        for (var j = items.length; j < lamaItem.length; j++) db().update(T.ITEM, lamaItem[j].ID, { Batal: 'hapus' });
        // Notifikasi (masuk antrean, dikirim di luar jalur respons)
        if (CC.kirimNotif) {
          var batas = angka(setelan('BATAS_TRANSAKSI_BESAR'));
          if (baru && batas > 0 && nominal >= batas) {
            CC.kirimNotif('TRX_BESAR', penerima(d.bu, PENGELOLA).filter(function (x) { return x.email !== u.email; }).map(function (x) {
              return { nama: x.nama, hp: x.hp, email: x.email, ref: id, vars: { jenis: d.jenis === 'masuk' ? 'Pemasukan' : 'Pengeluaran', nominal: fmtRp(nominal), bu: b.Nama, kategori: k.Nama, id: id, oleh: u.nama } };
            }));
          }
          if (d.jenis === 'keluar') CC.cekAnggaran(d.kat, d.tanggal.slice(0, 7));
        }
        var c = { bu: peta(T.BU), kat: peta(T.KAT), pk: pk, items: petaItem([id]) };
        return vmTrx(db().get(T.TRX, id), c);
      });
    } catch (e) {
      if (unggah) { try { env().hapusBerkas(unggah.id); } catch (x) { } }
      throw e;
    }
  });

  aksi('trx.hapus', { roles: PENGELOLA, tulis: true }, function (ctx, p) {
    var u = ctx.u, id = teks(p.id, 40), alasan = teks(p.alasan, 300);
    wajib(alasan.length >= 5, 'Alasan penghapusan wajib diisi (minimal 5 huruf).', 'alasan');
    return env().lock(function () {
      var r = db().get(T.TRX, id), pk = petaKunci();
      if (!r || r.Status === 'dihapus') throw galat('NOT_FOUND', 'Transaksi tidak ditemukan.');
      if (!bolehBU(u, r.ID_Badan_Usaha)) throw galat('FORBIDDEN', 'Anda tidak punya akses ke transaksi ini.');
      if (terkunci(pk, r.ID_Badan_Usaha, r.Tanggal)) throw galat('LOCKED', 'Periode transaksi ini sudah dikunci. Data tidak bisa dihapus.');
      if (sb(r) === 'verifikasi') throw galat('VALIDATION', 'Transaksi sedang menunggu verifikasi pembayaran.');
      db().update(T.TRX, id, { Status: 'dihapus', Alasan_Hapus: alasan, Diubah_Oleh: u.email, Diubah_Pada: sekarang() });
      audit(u, 'hapus', id, 'Dihapus (soft delete). Alasan: ' + alasan + ' · ' + fmtRp(r.Nominal));
      return { id: id };
    });
  });

  /* ---------------------------------------------------------------
   * 8. BADAN USAHA & ANALISA
   * --------------------------------------------------------------- */
  aksi('bu.list', { roles: SEMUA }, function (ctx) {
    var u = ctx.u, ym = hariIni().slice(0, 7), st = {};
    semuaTrx().forEach(function (r) {
      var s = st[r.ID_Badan_Usaha] = st[r.ID_Badan_Usaha] || { masuk: 0, keluar: 0, nBulan: 0, n: 0 };
      s[r.Jenis === 'masuk' ? 'masuk' : 'keluar'] += angka(r.Nominal); s.n++;
      if (String(r.Tanggal).slice(0, 7) === ym) s.nBulan++;
    });
    var users = db().all(T.USER).filter(function (r) { return aktif(r.Status); });
    return db().all(T.BU).filter(function (b) { return b.ID && bolehBU(u, b.ID) && b.Status !== 'dihapus'; }).map(function (b) {
      var s = st[b.ID] || { masuk: 0, keluar: 0, nBulan: 0, n: 0 };
      var nUser = users.filter(function (x) { return bolehBU({ peran: normPeran(x.Peran), bu: parseBU(x.ID_Badan_Usaha) }, b.ID); }).length;
      return { id: b.ID, nama: b.Nama, alamat: b.Alamat || '', telepon: b.Telepon || '', npwp: b.NPWP || '', warna: b.Warna || '',
        status: String(b.Status || 'aktif').toLowerCase(), saldoAwal: angka(b.Saldo_Awal), saldo: angka(b.Saldo_Awal) + s.masuk - s.keluar,
        nBulan: s.nBulan, n: s.n, nUser: nUser };
    });
  });

  aksi('bu.simpan', { roles: ['owner'], tulis: true }, function (ctx, p) {
    var u = ctx.u, id = teks(p.id, 20);
    var d = { Nama: teks(p.nama, 120), Alamat: teks(p.alamat, 300), Saldo_Awal: Math.round(angka(p.saldoAwal)), Telepon: teks(p.telepon, 30), NPWP: teks(p.npwp, 40), Warna: p.warna === 'kuning' ? 'kuning' : (p.warna === 'teal' ? 'teal' : '') };
    wajib(d.Nama.length >= 2, 'Nama badan usaha wajib diisi.', 'nama');
    return env().lock(function () {
      var semua = db().all(T.BU);
      wajib(!semua.some(function (b) { return b.ID !== id && String(b.Nama).toLowerCase() === d.Nama.toLowerCase(); }), 'Nama badan usaha sudah dipakai.', 'nama');
      if (id) {
        var lama = db().get(T.BU, id); if (!lama) throw galat('NOT_FOUND', 'Badan usaha tidak ditemukan.');
        var beda = diffTeks(lama, d, { Nama: 'Nama', Alamat: 'Alamat', Saldo_Awal: 'Saldo awal', Telepon: 'Telepon', NPWP: 'NPWP' });
        db().update(T.BU, id, d); if (beda) audit(u, 'ubah', id, beda);
      } else {
        id = nextId('BU-', 3, semua.map(function (b) { return b.ID; }));
        d.ID = id; d.Status = 'aktif'; d.Dibuat_Pada = sekarang(); if (!d.Warna) d.Warna = semua.length % 2 ? 'kuning' : 'teal';
        db().insert(T.BU, [d]); audit(u, 'buat', id, 'Badan usaha dibuat: ' + d.Nama + ' · saldo awal ' + fmtRp(d.Saldo_Awal));
      }
      return { id: id };
    });
  });

  aksi('bu.status', { roles: ['owner'], tulis: true }, function (ctx, p) {
    var st = p.status === 'nonaktif' ? 'nonaktif' : 'aktif', id = teks(p.id, 20);
    return env().lock(function () {
      var b = db().get(T.BU, id); if (!b) throw galat('NOT_FOUND', 'Badan usaha tidak ditemukan.');
      db().update(T.BU, id, { Status: st }); audit(ctx.u, 'ubah', id, 'Status badan usaha: ' + (b.Status || '-') + ' → ' + st);
      return { id: id, status: st };
    });
  });

  aksi('bu.akses', { roles: ['owner'] }, function (ctx, p) {
    var id = teks(p.id, 20);
    return db().all(T.USER).filter(function (r) { return r.Email; }).map(function (r) {
      var peran = normPeran(r.Peran), bu = parseBU(r.ID_Badan_Usaha), semua = peran === 'owner' || bu === 'SEMUA';
      return { email: r.Email, nama: r.Nama, peran: peran, label: CC.LABEL_PERAN[peran], semua: semua, punya: semua || bu.indexOf(id) >= 0, status: String(r.Status || '').toLowerCase() };
    });
  });

  aksi('bu.aksesSimpan', { roles: ['owner'], tulis: true }, function (ctx, p) {
    var id = teks(p.id, 20), mau = {}; (p.emails || []).forEach(function (e) { mau[String(e).toLowerCase()] = 1; });
    return env().lock(function () {
      if (!db().get(T.BU, id)) throw galat('NOT_FOUND', 'Badan usaha tidak ditemukan.');
      var ubah = [];
      db().all(T.USER).forEach(function (r) {
        var peran = normPeran(r.Peran), bu = parseBU(r.ID_Badan_Usaha);
        if (peran === 'owner' || bu === 'SEMUA' || !r.Email) return;
        var punya = bu.indexOf(id) >= 0, harus = !!mau[String(r.Email).toLowerCase()];
        if (punya === harus) return;
        var baru = harus ? bu.concat([id]) : bu.filter(function (x) { return x !== id; });
        db().update(T.USER, r.Email, { ID_Badan_Usaha: baru.join(',') });
        ubah.push((harus ? '+ ' : '- ') + r.Email);
      });
      if (ubah.length) audit(ctx.u, 'ubah', id, 'Hak akses badan usaha: ' + ubah.join(', '));
      return { berubah: ubah.length };
    });
  });

  aksi('bu.analisa', { roles: SEMUA }, function (ctx, p) {
    var u = ctx.u, t0 = hariIni(), mode = p.mode === 'tahun' ? 'tahun' : 'bulan', katM = peta(T.KAT), buM = peta(T.BU);
    var ids = (p.ids || []).filter(function (x) { return buM[x] && bolehBU(u, x); }).slice(0, 6);
    if (!ids.length) ids = Object.keys(buM).filter(function (x) { return bolehBU(u, x) && aktif(buM[x].Status); }).slice(0, 3);
    var per = mode === 'tahun' ? (/^\d{4}$/.test(String(p.periode)) ? String(p.periode) : t0.slice(0, 4)) : (/^\d{4}-\d{2}$/.test(p.periode || '') ? p.periode : t0.slice(0, 7));
    var kini, lalu, bulan = [], i;
    if (mode === 'tahun') { kini = [per + '-01-01', per + '-12-31']; lalu = [(+per - 1) + '-01-01', (+per - 1) + '-12-31']; for (i = 1; i <= 12; i++) bulan.push(per + '-' + pad(i)); }
    else { kini = [per + '-01', akhirBulan(per)]; var pm = tambahBulan(per, -1); lalu = [pm + '-01', akhirBulan(pm)]; for (i = 11; i >= 0; i--) bulan.push(tambahBulan(per, -i)); }
    return {
      mode: mode, periode: per, label: mode === 'tahun' ? 'Tahun ' + per : namaBulan(per), labelLalu: mode === 'tahun' ? 'Tahun ' + (+per - 1) : namaBulan(tambahBulan(per, -1)),
      rows: ids.map(function (id) {
        var semua = trxAkses(u, id), a = agregat(dalam(semua, kini[0], kini[1])), b = agregat(dalam(semua, lalu[0], lalu[1]));
        return {
          id: id, nama: buM[id].Nama, warna: buM[id].Warna || '', masuk: a.masuk, keluar: a.keluar, laba: a.laba, n: a.n,
          lalu: { masuk: b.masuk, keluar: b.keluar, laba: b.laba },
          tumbuhMasuk: pct(a.masuk, b.masuk), tumbuhKeluar: pct(a.keluar, b.keluar), tumbuhLaba: pct(a.laba, b.laba),
          rasio: a.masuk ? Math.round(a.keluar / a.masuk * 1000) / 10 : null,
          margin: a.masuk ? Math.round(a.laba / a.masuk * 1000) / 10 : null,
          topKeluar: komposisi(dalam(semua, kini[0], kini[1]), katM, 'keluar', 0).rows.slice(0, 3),
          seri: trenBulan(semua, bulan)
        };
      })
    };
  });

  /* ---------------------------------------------------------------
   * 9. KATEGORI
   * --------------------------------------------------------------- */
  aksi('kat.list', { roles: SEMUA }, function (ctx, p) {
    var u = ctx.u, ym = /^\d{4}-\d{2}$/.test(p.bulan || '') ? p.bulan : hariIni().slice(0, 7), bu = teks(p.bu, 20);
    var katM = peta(T.KAT), st = {}, pakai = {};
    semuaTrx().forEach(function (r) { pakai[r.ID_Kategori] = (pakai[r.ID_Kategori] || 0) + 1; });
    dalam(trxAkses(u, bu), ym + '-01', akhirBulan(ym)).forEach(function (r) {
      var n = angka(r.Nominal), k = katM[r.ID_Kategori];
      [r.ID_Kategori, k && k.Induk_ID].forEach(function (id) { if (!id) return; var s = st[id] = st[id] || { n: 0, total: 0 }; s.n++; s.total += n; });
    });
    var rows = db().all(T.KAT).filter(function (k) { return k.ID && k.Status !== 'dihapus'; }).map(function (k) {
      var s = st[k.ID] || { n: 0, total: 0 }, b = angka(k.Batas_Anggaran);
      return { id: k.ID, nama: k.Nama, jenis: k.Jenis, batas: b, induk: k.Induk_ID || '', indukNama: k.Induk_ID ? katNama(katM, k.Induk_ID) : '',
        ikon: k.Ikon || '', status: String(k.Status || 'aktif').toLowerCase(), n: s.n, total: s.total, pct: b ? Math.round(s.total / b * 100) : null,
        pakai: pakai[k.ID] || 0, anak: db().all(T.KAT).filter(function (x) { return x.Induk_ID === k.ID && x.Status !== 'dihapus'; }).length };
    });
    rows.sort(function (a, b) { if (a.jenis !== b.jenis) return a.jenis === 'keluar' ? -1 : 1; return String(a.nama).localeCompare(String(b.nama)); });
    return { bulan: ym, label: namaBulan(ym), rows: rows };
  });

  aksi('kat.simpan', { roles: PENGELOLA, tulis: true }, function (ctx, p) {
    var u = ctx.u, id = teks(p.id, 20);
    var d = { Nama: teks(p.nama, 60), Jenis: p.jenis === 'masuk' ? 'masuk' : (p.jenis === 'keluar' ? 'keluar' : ''), Batas_Anggaran: Math.max(0, Math.round(angka(p.batas))), Induk_ID: teks(p.induk, 20), Ikon: teks(p.ikon, 20) };
    wajib(d.Nama.length >= 2, 'Nama kategori wajib diisi.', 'nama');
    wajib(d.Jenis, 'Pilih jenis kategori (masuk / keluar).', 'jenis');
    return env().lock(function () {
      var semua = db().all(T.KAT).filter(function (k) { return k.Status !== 'dihapus'; });
      wajib(!semua.some(function (k) { return k.ID !== id && k.Jenis === d.Jenis && String(k.Nama).toLowerCase() === d.Nama.toLowerCase(); }), 'Nama kategori sudah ada untuk jenis ini.', 'nama');
      if (d.Induk_ID) {
        var ind = db().get(T.KAT, d.Induk_ID);
        wajib(ind && ind.Status !== 'dihapus' && ind.ID !== id, 'Kategori induk tidak valid.', 'induk');
        wajib(ind.Jenis === d.Jenis, 'Kategori induk harus berjenis sama.', 'induk');
        wajib(!ind.Induk_ID, 'Sub-kategori hanya boleh satu tingkat.', 'induk');
      }
      if (id) {
        var lama = db().get(T.KAT, id); if (!lama) throw galat('NOT_FOUND', 'Kategori tidak ditemukan.');
        var dipakai = semuaTrx().some(function (r) { return r.ID_Kategori === id; });
        wajib(lama.Jenis === d.Jenis || !dipakai, 'Jenis kategori yang sudah dipakai transaksi tidak bisa diubah.', 'jenis');
        if (d.Induk_ID) wajib(!semua.some(function (k) { return k.Induk_ID === id; }), 'Kategori ini punya sub-kategori, jadi tidak bisa dijadikan sub-kategori.', 'induk');
        var beda = diffTeks(lama, d, { Nama: 'Nama', Jenis: 'Jenis', Batas_Anggaran: 'Batas anggaran', Induk_ID: 'Induk', Ikon: 'Ikon' });
        db().update(T.KAT, id, d); if (beda) audit(u, 'ubah', id, beda);
      } else {
        id = nextId('KT-', 3, db().all(T.KAT).map(function (k) { return k.ID; }));
        d.ID = id; d.Status = 'aktif'; db().insert(T.KAT, [d]);
        audit(u, 'buat', id, 'Kategori dibuat: ' + d.Nama + ' (' + d.Jenis + ')' + (d.Batas_Anggaran ? ' · batas ' + fmtRp(d.Batas_Anggaran) : ''));
      }
      return { id: id };
    });
  });

  aksi('kat.status', { roles: PENGELOLA, tulis: true }, function (ctx, p) {
    var id = teks(p.id, 20), st = ['aktif', 'nonaktif', 'dihapus'].indexOf(p.status) >= 0 ? p.status : 'aktif';
    return env().lock(function () {
      var k = db().get(T.KAT, id); if (!k) throw galat('NOT_FOUND', 'Kategori tidak ditemukan.');
      if (st === 'dihapus') {
        wajib(!db().all(T.TRX).some(function (r) { return r.ID_Kategori === id; }), 'Kategori sudah dipakai transaksi, jadi hanya bisa dinonaktifkan.');
        wajib(!db().all(T.KAT).some(function (x) { return x.Induk_ID === id && x.Status !== 'dihapus'; }), 'Hapus atau pindahkan sub-kategori lebih dulu.');
      }
      db().update(T.KAT, id, { Status: st }); audit(ctx.u, st === 'dihapus' ? 'hapus' : 'ubah', id, 'Status kategori ' + k.Nama + ': ' + (k.Status || 'aktif') + ' → ' + st);
      return { id: id, status: st };
    });
  });

  /* ---------------------------------------------------------------
   * 10. ARSIP & TUTUP PERIODE
   * --------------------------------------------------------------- */
  function idPeriode(bu, y, m) { return 'PER-' + y + '-' + pad(m) + '-' + String(bu).replace(/-/g, ''); }
  aksi('arsip.list', { roles: SEMUA }, function (ctx, p) {
    var u = ctx.u, t0 = hariIni(), buM = peta(T.BU);
    var bus = Object.keys(buM).filter(function (x) { return bolehBU(u, x) && buM[x].Status !== 'dihapus'; });
    var bu = bus.indexOf(p.bu) >= 0 ? p.bu : (bus[0] || '');
    var trx = trxAkses(u, bu), tahunAda = {};
    trx.forEach(function (r) { tahunAda[String(r.Tanggal).slice(0, 4)] = 1; }); tahunAda[t0.slice(0, 4)] = 1;
    var tahun = /^\d{4}$/.test(String(p.tahun)) ? String(p.tahun) : t0.slice(0, 4);
    var perM = {}; db().all(T.PER).forEach(function (x) { perM[x.ID_Badan_Usaha + '|' + x.Tahun + '-' + pad(x.Bulan)] = x; });
    var bulan = [], maks = tahun === t0.slice(0, 4) ? +t0.slice(5, 7) : (tahun > t0.slice(0, 4) ? 0 : 12);
    for (var m = maks; m >= 1; m--) {
      var ym = tahun + '-' + pad(m), rows = dalam(trx, ym + '-01', akhirBulan(ym)), a = agregat(rows), per = perM[bu + '|' + ym] || {};
      bulan.push({ ym: ym, label: namaBulan(ym), n: a.n, masuk: a.masuk, keluar: a.keluar, status: String(per.Status || 'terbuka').toLowerCase(),
        oleh: per.Dikunci_Oleh || '', pada: per.Dikunci_Pada || '', alasan: per.Alasan_Buka || '',
        pending: rows.filter(function (r) { return sb(r) === 'verifikasi'; }).length });
    }
    var lap = db().all(T.LAP).filter(function (x) { return x.ID && (x.ID_Badan_Usaha ? bolehBU(u, x.ID_Badan_Usaha) : PENGELOLA.indexOf(u.peran) >= 0 || u.bu === 'SEMUA'); })
      .sort(function (a, b) { return String(b.Dibuat_Pada) < String(a.Dibuat_Pada) ? -1 : 1; }).slice(0, 60)
      .map(function (x) { return { id: x.ID, nama: x.Nama_File, bu: x.ID_Badan_Usaha, buNama: x.ID_Badan_Usaha ? ((buM[x.ID_Badan_Usaha] || {}).Nama || x.ID_Badan_Usaha) : 'Semua Badan Usaha', periode: x.Periode, file: x.ID_File, link: x.Link, ukuran: angka(x.Ukuran), oleh: x.Dibuat_Oleh, pada: x.Dibuat_Pada }; });
    return { bu: bu, buNama: (buM[bu] || {}).Nama || '', tahun: tahun, tahunList: Object.keys(tahunAda).sort().reverse(), bulan: bulan, laporan: lap };
  });

  aksi('arsip.kunci', { roles: ['owner'], tulis: true }, function (ctx, p) {
    var u = ctx.u, y = String(p.tahun || ''), bln = +p.bulan || 0, sampaiB = +p.sampai || 12, t0 = hariIni();
    wajib(/^\d{4}$/.test(y), 'Tahun tidak valid.');
    return env().lock(function () {
      var buM = peta(T.BU), bus = p.bu === '*' ? Object.keys(buM).filter(function (x) { return buM[x].Status !== 'dihapus'; }) : [teks(p.bu, 20)];
      wajib(bus.length && buM[bus[0]], 'Badan usaha tidak ditemukan.');
      var bulan = []; for (var m = 1; m <= 12; m++) if ((!bln || m === bln) && m <= sampaiB && y + '-' + pad(m) <= t0.slice(0, 7)) bulan.push(m);
      wajib(bulan.length, 'Periode di masa depan belum bisa dikunci.');
      var trx = semuaTrx(), dikunci = 0;
      bus.forEach(function (bu) {
        bulan.forEach(function (m) {
          var ym = y + '-' + pad(m), pid = idPeriode(bu, y, m), ada = db().get(T.PER, pid);
          if (ada && String(ada.Status).toLowerCase() === 'terkunci') return;
          var pend = trx.filter(function (r) { return r.ID_Badan_Usaha === bu && String(r.Tanggal).slice(0, 7) === ym && sb(r) === 'verifikasi'; }).length;
          if (pend) throw galat('VALIDATION', 'Ada ' + pend + ' pembayaran menunggu verifikasi di ' + namaBulan(ym) + ' (' + buM[bu].Nama + '). Selesaikan dulu sebelum mengunci.');
          var row = { ID_Badan_Usaha: bu, Bulan: m, Tahun: +y, Status: 'terkunci', Dikunci_Oleh: u.email, Dikunci_Pada: sekarang() };
          if (ada) db().update(T.PER, pid, row); else { row.ID = pid; row.Alasan_Buka = ''; db().insert(T.PER, [row]); }
          audit(u, 'kunci', pid, 'Periode ' + namaBulan(ym) + ' · ' + buM[bu].Nama + ' dikunci');
          dikunci++;
        });
      });
      if (dikunci && CC.kirimNotif) CC.kirimNotif('PERIODE', penerima(null, PENGELOLA).filter(function (x) { return x.email !== u.email; }).map(function (x) {
        return { nama: x.nama, hp: x.hp, email: x.email, vars: { aksi: 'dikunci', periode: bln ? namaBulan(y + '-' + pad(bln)) : 'Tahun ' + y, bu: p.bu === '*' ? 'semua badan usaha' : buM[bus[0]].Nama, oleh: u.nama, alasan: '' } };
      }));
      return { dikunci: dikunci };
    });
  });

  aksi('arsip.buka', { roles: ['owner'], tulis: true }, function (ctx, p) {
    var u = ctx.u, y = String(p.tahun || ''), m = +p.bulan || 0, bu = teks(p.bu, 20), alasan = teks(p.alasan, 300);
    wajib(alasan.length >= 5, 'Alasan membuka periode wajib diisi (minimal 5 huruf).', 'alasan');
    wajib(/^\d{4}$/.test(y) && m >= 1 && m <= 12, 'Periode tidak valid.');
    return env().lock(function () {
      var pid = idPeriode(bu, y, m), r = db().get(T.PER, pid), b = db().get(T.BU, bu) || {};
      wajib(r && String(r.Status).toLowerCase() === 'terkunci', 'Periode ini belum dikunci.');
      db().update(T.PER, pid, { Status: 'terbuka', Alasan_Buka: alasan, Dikunci_Oleh: u.email, Dikunci_Pada: sekarang() });
      audit(u, 'buka', pid, 'Periode ' + namaBulan(y + '-' + pad(m)) + ' · ' + (b.Nama || bu) + ' dibuka. Alasan: ' + alasan);
      if (CC.kirimNotif) CC.kirimNotif('PERIODE', penerima(null, PENGELOLA).filter(function (x) { return x.email !== u.email; }).map(function (x) {
        return { nama: x.nama, hp: x.hp, email: x.email, vars: { aksi: 'dibuka', periode: namaBulan(y + '-' + pad(m)), bu: b.Nama || bu, oleh: u.nama, alasan: 'Alasan: ' + alasan } };
      }));
      return { id: pid };
    });
  });

  aksi('arsip.cari', { roles: SEMUA }, function (ctx, p) {
    var u = ctx.u, q = teks(p.q, 80).toLowerCase(), jenis = p.jenis || 'nota', buM = peta(T.BU), katM = peta(T.KAT), out = [];
    if (jenis === 'nota') {
      trxAkses(u, teks(p.bu, 20)).filter(function (r) { return r.ID_Nota || r.Link_Nota; }).sort(urutTrx).forEach(function (r) {
        if (out.length >= 60 || !cariCocok(r, q, { bu: buM, kat: katM })) return;
        out.push({ id: r.ID_Nota, link: r.Link_Nota, judul: (r.Lawan_Transaksi || katNama(katM, r.ID_Kategori)) + ' · ' + fmtRp(r.Nominal), sub: r.ID + ' · ' + tglIndo(r.Tanggal) + ' · ' + ((buM[r.ID_Badan_Usaha] || {}).Nama || ''), ref: r.ID });
      });
    } else if (jenis === 'bukti') {
      var dilihat = {};
      db().all(T.BAYAR).filter(function (b) { return b.ID_Bukti && bolehBU(u, b.ID_Badan_Usaha) && (!p.bu || b.ID_Badan_Usaha === p.bu); })
        .sort(function (a, b) { return String(b.Dicatat_Pada) < String(a.Dicatat_Pada) ? -1 : 1; }).forEach(function (b) {
          if (out.length >= 60 || dilihat[b.Grup_Bayar]) return;
          var hay = [b.Grup_Bayar, b.No_Kwitansi, b.No_Referensi, b.Metode, b.Catatan, (buM[b.ID_Badan_Usaha] || {}).Nama].join(' ').toLowerCase();
          if (q && hay.indexOf(q) < 0) return;
          dilihat[b.Grup_Bayar] = 1;
          var jml = db().all(T.BAYAR).filter(function (x) { return x.Grup_Bayar === b.Grup_Bayar; }).reduce(function (s, x) { return s + angka(x.Jumlah); }, 0);
          out.push({ id: b.ID_Bukti, link: b.Link_Bukti, judul: 'Bukti bayar ' + fmtRp(jml) + ' · ' + b.Metode, sub: (b.No_Kwitansi || b.Grup_Bayar) + ' · ' + tglIndo(b.Tanggal) + ' · ' + b.Status, ref: b.Grup_Bayar });
        });
    }
    return { jenis: jenis, rows: out };
  });

  aksi('berkas.lihat', { roles: SEMUA }, function (ctx, p) {
    var u = ctx.u, id = teks(p.id, 120);
    wajib(id, 'Berkas tidak ditemukan.');
    var bu = null, ketemu = false;
    db().all(T.TRX).some(function (r) { if (r.ID_Nota === id) { bu = r.ID_Badan_Usaha; ketemu = true; } return ketemu; });
    if (!ketemu) db().all(T.BAYAR).some(function (r) { if (r.ID_Bukti === id) { bu = r.ID_Badan_Usaha; ketemu = true; } return ketemu; });
    if (!ketemu) db().all(T.LAP).some(function (r) { if (r.ID_File === id) { bu = r.ID_Badan_Usaha || ''; ketemu = true; } return ketemu; });
    if (!ketemu) throw galat('NOT_FOUND', 'Berkas tidak terdaftar di SlipFlow.');
    if (bu ? !bolehBU(u, bu) : (u.peran !== 'owner' && u.bu !== 'SEMUA' && u.peran !== 'admin')) throw galat('FORBIDDEN', 'Anda tidak punya akses ke berkas ini.');
    return env().ambilBerkas(id);
  });

  /* ---------------------------------------------------------------
   * 11. PENGGUNA, PROFIL & AUDIT LOG
   * --------------------------------------------------------------- */
  aksi('pengguna.list', { roles: ['owner'] }, function () {
    var buM = peta(T.BU), nBU = Object.keys(buM).filter(function (x) { return buM[x].Status !== 'dihapus'; }).length;
    return db().all(T.USER).filter(function (r) { return r.Email; }).map(function (r) {
      var peran = normPeran(r.Peran), bu = parseBU(r.ID_Badan_Usaha);
      return { email: String(r.Email).toLowerCase(), nama: r.Nama, peran: peran, label: CC.LABEL_PERAN[peran], wa: r.No_WA || '',
        bu: bu, buNama: peran === 'owner' || bu === 'SEMUA' ? 'Semua Badan Usaha (' + nBU + ')' : bu.map(function (x) { return (buM[x] || {}).Nama || x; }).join(', '),
        status: String(r.Status || '').toLowerCase(), dibuat: r.Dibuat_Pada || '' };
    });
  });

  aksi('pengguna.simpan', { roles: ['owner'], tulis: true }, function (ctx, p) {
    var u = ctx.u, email = teks(p.email, 120).toLowerCase(), peran = SEMUA.indexOf(p.peran) >= 0 ? p.peran : '';
    var d = { Nama: teks(p.nama, 80), Peran: peran, Status: p.status === 'nonaktif' ? 'nonaktif' : 'aktif', No_WA: hp08(p.wa) };
    wajib(emailValid(email), 'Email tidak valid.', 'email');
    wajib(d.Nama.length >= 2, 'Nama wajib diisi.', 'nama');
    wajib(peran, 'Pilih peran.', 'peran');
    wajib(!p.wa || hpValid(p.wa), 'Nomor WhatsApp tidak valid (contoh 0812xxxxxxx).', 'wa');
    return env().lock(function () {
      var buM = peta(T.BU), bu = p.bu === 'SEMUA' || peran === 'owner' ? 'SEMUA' : (p.bu || []).filter(function (x) { return buM[x]; });
      wajib(bu === 'SEMUA' || bu.length, 'Pilih minimal satu badan usaha untuk peran ini.', 'bu');
      d.ID_Badan_Usaha = bu === 'SEMUA' ? 'SEMUA' : bu.join(',');
      var lama = db().get(T.USER, email);
      if (p.baru) wajib(!lama, 'Email ini sudah terdaftar.', 'email');
      if (lama) {
        var ownerAktif = db().all(T.USER).filter(function (r) { return normPeran(r.Peran) === 'owner' && aktif(r.Status); });
        var jadiBukanOwner = normPeran(lama.Peran) === 'owner' && aktif(lama.Status) && (peran !== 'owner' || d.Status !== 'aktif');
        wajib(!(jadiBukanOwner && ownerAktif.length <= 1), 'Minimal harus ada satu Owner aktif.', 'peran');
        var beda = diffTeks(lama, d, { Nama: 'Nama', Peran: 'Peran', ID_Badan_Usaha: 'Badan usaha', Status: 'Status', No_WA: 'No. WA' });
        db().update(T.USER, email, d); if (beda) audit(u, 'ubah', email, beda);
      } else {
        d.Email = email; d.Dibuat_Pada = sekarang(); db().insert(T.USER, [d]);
        audit(u, 'buat', email, 'Pengguna ditambahkan: ' + d.Nama + ' · ' + CC.LABEL_PERAN[peran] + ' · ' + d.ID_Badan_Usaha);
      }
      return { email: email };
    });
  });

  aksi('profil.simpan', { roles: SEMUA, tulis: true }, function (ctx, p) {
    var u = ctx.u; wajib(!u.darurat, 'Akun darurat tidak punya profil.');
    var nama = teks(p.nama, 80), wa = hp08(p.wa);
    wajib(nama.length >= 2, 'Nama wajib diisi.', 'nama');
    wajib(!p.wa || hpValid(p.wa), 'Nomor WhatsApp tidak valid.', 'wa');
    return env().lock(function () { db().update(T.USER, u.email, { Nama: nama, No_WA: wa }); audit(u, 'ubah', u.email, 'Profil diperbarui'); return { nama: nama, wa: wa }; });
  });

  aksi('audit.list', { roles: PENGELOLA }, function (ctx, p) {
    var q = teks(p.q, 80).toLowerCase(), em = teks(p.email, 120).toLowerCase(), ak = teks(p.aksi, 30);
    var dari = validTgl(p.dari) ? p.dari : '', sampai = validTgl(p.sampai) ? p.sampai : '', emails = {};
    var rows = db().all(T.AUDIT).filter(function (r) {
      if (!r.Waktu) return false; emails[String(r.Email).toLowerCase()] = 1;
      var t = String(r.Waktu).slice(0, 10);
      if (dari && t < dari) return false; if (sampai && t > sampai) return false;
      if (em && String(r.Email).toLowerCase() !== em) return false;
      if (ak && r.Aksi !== ak) return false;
      if (q && [r.ID_Data, r.Detail, r.Email].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).reverse();
    var per = 25, hal = Math.max(1, +p.hal || 1);
    return { rows: rows.slice((hal - 1) * per, hal * per).map(function (r) { return { waktu: r.Waktu, email: r.Email, aksi: r.Aksi, id: r.ID_Data, detail: r.Detail }; }),
      total: rows.length, hal: hal, per: per, emails: Object.keys(emails).sort() };
  });

  aksi('audit.catat', { roles: PENCATAT }, function (ctx, p) {
    var a = p.aksi === 'unduh' ? 'unduh' : 'cetak';
    audit(ctx.u, a, teks(p.id, 80), teks(p.detail, 300) || (a === 'cetak' ? 'Mencetak dokumen' : 'Mengunduh berkas'));
    return true;
  });

  /* ---------------------------------------------------------------
   * 12. EKSPOR PEMBANTU UNTUK MODUL LAIN (logika-modul.js)
   * --------------------------------------------------------------- */
  CC.H = {
    T: T, SEMUA: SEMUA, PENGELOLA: PENGELOLA, PENCATAT: PENCATAT, BULAN: BULAN, BLN: BLN,
    aksi: aksi, galat: galat, wajib: wajib, teks: teks, angka: angka, pad: pad, esc: esc, fmtRp: fmtRp, tglIndo: tglIndo, hariIndo: hariIndo,
    namaBulan: namaBulan, uid: uid, nextId: nextId, sekarang: sekarang, hariIni: hariIni, keUTC: keUTC, tambahHari: tambahHari,
    selisihHari: selisihHari, tambahBulan: tambahBulan, akhirBulan: akhirBulan, validTgl: validTgl, rentang: rentang,
    hp08: hp08, hp62: hp62, hpValid: hpValid, emailValid: emailValid, isi: isi, normPeran: normPeran, parseBU: parseBU, aktif: aktif,
    akses: akses, bolehBU: bolehBU, peta: peta, semuaTrx: semuaTrx, trxAkses: trxAkses, dalam: dalam, sb: sb, petaKunci: petaKunci,
    terkunci: terkunci, petaItem: petaItem, vmItem: vmItem, vmTrx: vmTrx, katNama: katNama, urutTrx: urutTrx, agregat: agregat, pct: pct,
    trenBulan: trenBulan, trenHari: trenHari, komposisi: komposisi, cariCocok: cariCocok, audit: audit, setelan: setelan,
    simpanSetelan: simpanSetelan, cekBerkas: cekBerkas, penerima: penerima, samaAman: samaAman, diffTeks: diffTeks
  };
  CC.fmtRp = fmtRp; CC.tglIndo = tglIndo; CC.hariIndo = hariIndo; CC.namaBulan = namaBulan;
  (CC._tunda || []).forEach(function (f) { f(CC.H); }); CC._tunda = [];
})(CC);
