/* ===================================================================
 * SlipFlow — demo.js : MODE DEMO (aktif bila GAS_API_URL kosong)
 * Adaptor CC.env di peramban: tabel di memori + localStorage, latensi buatan,
 * logika bisnis SAMA dengan server (logika.js & logika-modul.js).
 * Data contoh dibangkitkan relatif terhadap tanggal hari ini.
 * =================================================================== */
'use strict';
(function () {
  /* ---------- SHA-256 & HMAC sinkron (untuk token sesi demo) ---------- */
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function sha256(m) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = m.length, nb = ((l + 9 + 63) >> 6) << 6, buf = new Uint8Array(nb); buf.set(m); buf[l] = 0x80;
    var dv = new DataView(buf.buffer), bits = l * 8; dv.setUint32(nb - 4, bits >>> 0); dv.setUint32(nb - 8, Math.floor(bits / 4294967296));
    var w = new Uint32Array(64);
    for (var i = 0; i < nb; i += 64) {
      var t; for (t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4);
      for (t = 16; t < 64; t++) { var x = w[t - 15], y = w[t - 2]; w[t] = (w[t - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + w[t - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0; }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[t] + w[t]) | 0;
        var t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32), ov = new DataView(out.buffer); H.forEach(function (v, i) { ov.setUint32(i * 4, v >>> 0); }); return out;
  }
  var enc = new TextEncoder();
  function hmacSha256(kunci, pesan) {
    var k = enc.encode(kunci); if (k.length > 64) k = sha256(k);
    var kp = new Uint8Array(64); kp.set(k); var ip = new Uint8Array(64), op = new Uint8Array(64);
    for (var i = 0; i < 64; i++) { ip[i] = kp[i] ^ 0x36; op[i] = kp[i] ^ 0x5c; }
    var m = enc.encode(pesan), a = new Uint8Array(64 + m.length); a.set(ip); a.set(m, 64);
    var hi = sha256(a), b = new Uint8Array(96); b.set(op); b.set(hi, 64); return sha256(b);
  }
  function b64url(bytes) { var s = ''; bytes.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  window.__sha256hex = function (s) { return Array.prototype.map.call(sha256(enc.encode(s)), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); };
  window.__hmac = function (k, m) { return b64url(hmacSha256(k, m)); };

  /* ---------- Penyimpanan demo ---------- */
  var KDB = 'sfdemo_db_v3', KPROP = 'sfdemo_props_v1', db = {}, idx = {}, jurnal = null, berkas = {}, props = {};
  function muatProp() { try { props = JSON.parse(localStorage.getItem(KPROP) || '{}'); } catch (e) { props = {}; } }
  function simpanProp() { try { localStorage.setItem(KPROP, JSON.stringify(props)); } catch (e) { } }
  var simpanDb = debounce(function () { try { localStorage.setItem(KDB, JSON.stringify(db)); } catch (e) { console.warn('Demo: localStorage penuh', e); } }, 400);
  function tab(t) { return db[t] || (db[t] = []); }
  function kunciTab(t) { var k = CC.KUNCI[t]; return k === undefined ? 'ID' : k; }
  function norm(t, v) { v = String(v === undefined || v === null ? '' : v).trim(); return t === 'Pengguna' ? v.toLowerCase() : v; }
  function indeks(t) { if (!idx[t]) { idx[t] = {}; var k = kunciTab(t); if (k) tab(t).forEach(function (r) { idx[t][norm(t, r[k])] = r; }); } return idx[t]; }
  var DB = {
    all: function (t) { return tab(t).slice(); },
    get: function (t, id) { return indeks(t)[norm(t, id)] || null; },
    insert: function (t, rows) { rows.forEach(function (r) { tab(t).push(r); if (jurnal) jurnal.push({ op: 'tambah', t: t, r: r }); }); idx[t] = null; },
    update: function (t, id, patch) {
      var r = DB.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t);
      var lama = {}; Object.keys(patch).forEach(function (k) { lama[k] = r[k]; r[k] = patch[k]; });
      if (jurnal) jurnal.push({ op: 'ubah', t: t, r: r, lama: lama });
    },
    append: function (t, rows) { DB.insert(t, rows); }
  };
  function tgl(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function waktu(d) { return tgl(d) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); }
  function galat(code, msg) { var e = new Error(msg); e.code = code; return e; }

  /* ---------- Nota contoh: gambar SVG struk dibuat dari data transaksi ---------- */
  function notaSvg(trxId) {
    var r = DB.get('Transaksi', trxId) || {}, items = tab('Transaksi_Item').filter(function (i) { return i.ID_Transaksi === trxId && i.Batal !== 'hapus'; });
    var lunas = (r.Status_Bayar || 'lunas') === 'lunas', y = 210, baris = '';
    items.slice(0, 7).forEach(function (i, n) { baris += '<text x="70" y="' + (y + n * 34) + '" font-size="17">' + (n + 1) + '. ' + esc(String(i.Deskripsi).slice(0, 30)) + '</text><text x="560" y="' + (y + n * 34) + '" font-size="17" text-anchor="end">' + esc(ribuan(i.Qty * i.Harga)) + '</text>'; });
    var yt = y + Math.max(1, Math.min(7, items.length)) * 34 + 20;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600"><defs><linearGradient id="m" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#e8dcc8"/><stop offset="1" stop-color="#cbb99c"/></linearGradient></defs>' +
      '<rect width="900" height="600" fill="url(#m)"/><rect x="760" y="40" width="20" height="260" rx="10" fill="#2a2a2a" transform="rotate(35 770 170)"/><circle cx="830" cy="520" r="60" fill="#f4f1ea" opacity=".85"/>' +
      '<g transform="rotate(-4 450 300)"><rect x="40" y="40" width="560" height="' + (yt + 130) + '" fill="#fff" stroke="#e5e0d6"/><text x="320" y="95" font-family="Arial" font-size="24" font-weight="bold" text-anchor="middle" fill="#0F5C4C">' + esc(String(r.Lawan_Transaksi || 'TOKO').toUpperCase().slice(0, 28)) + '</text>' +
      '<text x="320" y="122" font-family="Arial" font-size="15" text-anchor="middle" fill="#666">Jl. Raya No. ' + (trxId.length % 90 + 10) + ' · Telp 021-55' + (trxId.length * 7 % 100) + '</text><line x1="70" x2="570" y1="145" y2="145" stroke="#999" stroke-dasharray="6 4"/>' +
      '<text x="70" y="175" font-family="Arial" font-size="15" fill="#444">No: ' + esc(r.No_Nota || trxId) + '   Tgl: ' + esc(String(r.Tanggal)) + '</text><g font-family="Arial" fill="#222">' + baris + '</g>' +
      '<line x1="70" x2="570" y1="' + (yt - 10) + '" y2="' + (yt - 10) + '" stroke="#999" stroke-dasharray="6 4"/><text x="70" y="' + (yt + 24) + '" font-family="Arial" font-size="20" font-weight="bold">TOTAL</text><text x="560" y="' + (yt + 24) + '" font-family="Arial" font-size="20" font-weight="bold" text-anchor="end">Rp ' + esc(ribuan(r.Nominal)) + '</text>' +
      (lunas ? '<text x="320" y="' + (yt + 85) + '" font-family="Arial" font-size="40" font-weight="bold" text-anchor="middle" fill="#1e5aa8" opacity=".8" transform="rotate(-8 320 ' + (yt + 80) + ')">LUNAS / PAID</text>' : '') + '</g></svg>';
    return btoa(unescape(encodeURIComponent(svg)));
  }

  /* ---------- Adaptor CC.env (demo) ---------- */
  function rahasia(jenis) { var k = jenis === 'QR' ? 'QR_SECRET' : 'SESSION_SECRET'; if (!props[k]) { props[k] = String(Math.random()).slice(2) + Date.now() + String(Math.random()).slice(2); simpanProp(); } return props[k]; }
  CC.env = {
    _server: false, demo: true, db: DB,
    now: function () { return new Date(); }, tgl: tgl, waktu: waktu,
    uuid: function () { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); },
    hmac: function (s, jenis) { return b64url(hmacSha256(rahasia(jenis), String(s))); },
    b64: function (s) { return b64url(enc.encode(String(s))); },
    unb64: function (s) { var b = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; var bin = atob(b), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); },
    lock: function (fn) {
      if (jurnal) return fn();
      jurnal = [];
      try { var r = fn(); jurnal = null; simpanDb(); return r; }
      catch (e) { for (var i = jurnal.length - 1; i >= 0; i--) { var j = jurnal[i]; if (j.op === 'tambah') { var a = tab(j.t), p = a.indexOf(j.r); if (p >= 0) a.splice(p, 1); idx[j.t] = null; } else Object.keys(j.lama).forEach(function (k) { j.r[k] = j.lama[k]; }); } jurnal = null; throw e; }
    },
    prop: function (k) { return props[k] || ''; }, setProp: function (k, v) { props[k] = String(v); simpanProp(); }, delProp: function (k) { delete props[k]; simpanProp(); },
    simpanBerkas: function (o) { var id = 'DEMO-UP-' + CC.H.uid(10); berkas[id] = { nama: o.nama, mime: o.mime, data: String(o.data).replace(/^data:[^,]+,/, '') }; return { id: id, url: '' }; },
    ambilBerkas: function (id) {
      if (berkas[id]) return { nama: berkas[id].nama, mime: berkas[id].mime, data: berkas[id].data, url: '' };
      if (/^DEMO-NOTA-/.test(id)) return { nama: id.slice(10) + '.svg', mime: 'image/svg+xml', data: notaSvg(id.slice(10)), url: '' };
      throw galat('NOT_FOUND', 'Berkas contoh tidak tersedia di Mode Demo (berkas unggahan hanya tersimpan selama tab terbuka).');
    },
    hapusBerkas: function (id) { delete berkas[id]; },
    buatPdf: function () { return { id: 'DEMO-PDF-' + CC.H.uid(8), url: '', ukuran: 0, data: null }; },
    verifikasiGoogle: function (cred) {
      if (!/^demo:/.test(cred)) throw galat('AUTH_REQUIRED', 'Mode Demo: pilih peran di layar masuk.');
      var email = cred.slice(5).toLowerCase(), u = DB.get('Pengguna', email); return { email: email, nama: u ? u.Nama : email, foto: '' };
    },
    cekDarurat: function () { throw galat('VALIDATION', 'Mode Demo tidak memakai akses darurat.'); },
    cariAudit: function (id) { return tab('Audit_Log').filter(function (r) { return r.ID_Data === id; }).map(function (r) { return { waktu: r.Waktu, email: r.Email, aksi: r.Aksi, detail: r.Detail }; }); },
    antreanBaru: function (n) { DemoServer.nq += n || 1; },
    prosesAntrean: function (maks) {
      var n = 0, blast = {};
      tab('Antrian_Notif').forEach(function (r) {
        if (r.Status !== 'Antri' || n >= (maks || 12)) return;
        if (r.ID_Blast) { var b = DB.get('Blast_WA', r.ID_Blast); if (!b || b.Status === 'Dihentikan') { r.Status = 'Batal'; return; } blast[r.ID_Blast] = (blast[r.ID_Blast] || 0) + 1; }
        r.Status = 'Terkirim'; r.Percobaan = 1; r.Respon = 'Simulasi demo (tidak benar-benar dikirim)'; r.Dikirim_Pada = waktu(new Date()); n++;
        if (/^KTK-/.test(r.ID_Ref)) { var k = DB.get('Kontak', r.ID_Ref); if (k) { k.Jumlah_Pesan = (+k.Jumlah_Pesan || 0) + 1; k.Terakhir_Dihubungi = r.Dikirim_Pada; } }
      });
      Object.keys(blast).forEach(function (id) { var b = DB.get('Blast_WA', id); b.Terkirim = (+b.Terkirim || 0) + blast[id]; if (b.Terkirim + (+b.Gagal || 0) >= +b.Total) { b.Status = 'Selesai'; b.Selesai_Pada = waktu(new Date()); } });
      if (n) simpanDb();
      return { terkirim: n, gagal: 0 };
    },
    validasiWA: function (nomor) { var o = {}; nomor.forEach(function (x) { o[x] = +String(x).slice(-1) % 4 !== 3; }); return o; },
    kuotaEmail: function () { return 100; },
    infoSistem: function () {
      var t = {}; Object.keys(CC.SKEMA).forEach(function (k) { t[k] = tab(k).length; });
      return { versi: CC.VERSI, zona: Intl.DateTimeFormat().resolvedOptions().timeZone, akun: 'demo@slipflow.id', spreadsheet: '', folder: '', tabel: t, pemicu: ['pemicuMenit (simulasi tiap 60 dtk)', 'pemicuHarian'], clientId: props.GOOGLE_CLIENT_ID || '',
        rahasia: { SESSION_SECRET: true, QR_SECRET: true, GOOGLE_CLIENT_ID: !!props.GOOGLE_CLIENT_ID, FONNTE_TOKEN: !!props.FONNTE_TOKEN, AKSES_DARURAT: false }, kuotaEmail: 100,
        antrean: tab('Antrian_Notif').some(function (r) { return r.Status === 'Antri'; }) ? 'ada' : 'kosong' };
    },
    bersihkanCache: function () { return true; },
    pasangPemicu: function () { return ['pemicuMenit', 'pemicuHarian']; },
    migrasi: function () { throw galat('VALIDATION', 'Migrasi dari spreadsheet lama hanya tersedia di server Google Apps Script (bukan Mode Demo).'); },
    migrasiSkema: function () { return { dibuat: [], kolomBaru: {} }; }
  };

  /* ---------- "Server" demo: meniru doPost (batch, _sesudah, ms, v, nq) ---------- */
  window.DemoServer = {
    nq: 0,
    post: function (req) {
      return new Promise(function (ok) {
        setTimeout(function () {
          var t0 = performance.now(), res; DemoServer.nq = 0;
          var salin = function (o) { return JSON.parse(JSON.stringify(o || {})); };
          if (req.action === 'batch') {
            res = { ok: true, data: ((req.payload || {}).calls || []).slice(0, 10).map(function (c) {
              var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } };
              return CC.handle({ action: c.action, token: req.token, payload: salin(c.payload) });
            }) };
          } else {
            var p = salin(req.payload), s = p._sesudah; delete p._sesudah;
            res = CC.handle({ action: req.action, token: req.token, payload: p });
            if (res.ok && s) { var tok = res.tokenBaru || (res.data && res.data.token) || req.token; res.sesudah = s.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; return CC.handle({ action: c[0], token: tok, payload: salin(c[1]) }); }); }
          }
          res.ms = Math.round(performance.now() - t0); res.v = CC.VERSI; if (DemoServer.nq) res.nq = DemoServer.nq;
          ok(JSON.parse(JSON.stringify(res)));
        }, 80 + Math.random() * 70);
      });
    },
    reset: function () { try { localStorage.removeItem(KDB); localStorage.removeItem(KPROP); } catch (e) { } props = {}; berkas = {}; db = {}; idx = {}; seed(); simpanDb(); }
  };

  /* ---------- Data contoh ---------- */
  function seed() {
    var acak = (function () { var s = 20261229; return function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; })();
    var ri = function (a, b) { return Math.floor(a + acak() * (b - a + 1)); }, pilih = function (arr) { return arr[Math.floor(acak() * arr.length)]; };
    var bulat = function (n, k) { k = k || 1000; return Math.round(n / k) * k; };
    var now = new Date(), T0 = tgl(now), Y = T0.slice(0, 4), wk = function (t, j, m) { return t + ' ' + pad2(j) + ':' + pad2(m) + ':' + pad2(ri(0, 59)); };
    Object.keys(CC.DEFAULT_SET).forEach(function (k) { tab('Pengaturan').push({ Kunci: k, Nilai: CC.DEFAULT_SET[k][0], Keterangan: CC.DEFAULT_SET[k][1] }); });
    DB.get('Pengaturan', 'NAMA_APP').Nilai = 'SlipFlow';
    var BU = [['BU-001', 'PT Sumber Makmur', 'Jl. Jend. Sudirman No. 12, Jakarta Pusat', 50000000, 'aktif', 'teal'], ['BU-002', 'CV Maju Jaya', 'Jl. Asia Afrika No. 120, Bandung', 25500000, 'aktif', 'kuning'],
      ['BU-003', 'Toko Sinar Abadi', 'Jl. Tunjungan No. 45, Surabaya', 12000000, 'nonaktif', 'teal'], ['BU-004', 'PT Karya Mandiri', 'Jl. Malioboro No. 88, Yogyakarta', 85000000, 'aktif', 'kuning'],
      ['BU-005', 'UD Berkah Sejahtera', 'Jl. Pemuda No. 14, Semarang', 18750000, 'aktif', 'teal'], ['BU-006', 'PT Nusantara Jaya', 'Jl. Pelabuhan No. 7, Makassar', 120000000, 'aktif', 'kuning']];
    BU.forEach(function (b, i) { tab('Badan_Usaha').push({ ID: b[0], Nama: b[1], Alamat: b[2], Saldo_Awal: b[3], Status: b[4], Telepon: '021-55' + (1200 + i * 37), NPWP: '01.234.56' + i + '.7-0' + (11 + i) + '.000', Warna: b[5], Dibuat_Pada: Y + '-01-02 09:00:00' }); });
    var KAT = [['KT-001', 'Operasional', 'keluar', 40000000, '', 'obeng'], ['KT-002', 'Gaji', 'keluar', 60000000, '', 'users'], ['KT-003', 'Bahan Baku', 'keluar', 26000000, '', 'kotak'], ['KT-004', 'Pajak', 'keluar', 9000000, '', 'bank'],
      ['KT-005', 'Pemasaran', 'keluar', 16000000, '', 'megafon'], ['KT-006', 'Penjualan Produk', 'masuk', 260000000, '', 'toko'], ['KT-007', 'Pendapatan Jasa', 'masuk', 0, '', 'kartu'], ['KT-008', 'Pendapatan Lain', 'masuk', 0, '', 'koin'],
      ['KT-009', 'Listrik & Air', 'keluar', 12000000, 'KT-001', 'petir'], ['KT-010', 'Sewa Gudang', 'keluar', 0, '', 'rumah'], ['KT-011', 'Logistik & Pengiriman', 'keluar', 45000000, '', 'truk']];
    KAT.forEach(function (k) { tab('Kategori').push({ ID: k[0], Nama: k[1], Jenis: k[2], Batas_Anggaran: k[3], Induk_ID: k[4], Ikon: k[5], Status: 'aktif' }); });
    var USER = [['budi.santoso@slipflow.id', 'Budi Santoso', 'owner', 'SEMUA', '081211110001'], ['rina.kusuma@slipflow.id', 'Rina Kusuma', 'admin', 'BU-001,BU-002,BU-006', '081211110002'],
      ['siti.rahma@slipflow.id', 'Siti Rahmawati', 'admin', 'BU-004,BU-005', '081211110003'], ['dimas.wijaya@slipflow.id', 'Dimas Wijaya', 'manajer', 'BU-006', '081211110004'], ['nadia.putri@slipflow.id', 'Nadia Putri', 'viewer', 'BU-005', '']];
    USER.forEach(function (u) { tab('Pengguna').push({ Email: u[0], Nama: u[1], Peran: u[2], ID_Badan_Usaha: u[3], Status: 'aktif', No_WA: u[4], Dibuat_Pada: Y + '-01-02 09:00:00' }); });
    var KATALOG = {
      'KT-003': [['Tepung Terigu Protein Tinggi (25 kg)', 'Sak', 280, 340, 3, 8], ['Gula Pasir Kristal Putih (50 kg)', 'Karung', 700, 780, 1, 4], ['Mentega Kemasan Industri (15 kg)', 'Karton', 540, 600, 1, 3], ['Telur Ayam Negeri', 'Peti', 380, 420, 1, 4], ['Minyak Goreng 18 L', 'Jeriken', 320, 360, 1, 5]],
      'KT-001': [['Servis AC Ruang Rapat', 'Unit', 300, 400, 1, 3], ['Isi Freon R32', 'Tabung', 250, 300, 1, 2], ['Filter Udara Baru', 'Pcs', 200, 250, 1, 2], ['Kertas A4 80gr (Rim)', 'Rim', 55, 65, 5, 12], ['Tinta Printer Laser', 'Pcs', 600, 700, 1, 2], ['Konsumsi Rapat', 'Kotak', 40, 50, 10, 20], ['Air Mineral Galon', 'Galon', 20, 25, 4, 10]],
      'KT-009': [['Tagihan Listrik', 'Bulan', 1200, 2500, 1, 1], ['Tagihan Air PDAM', 'Bulan', 250, 500, 1, 1]],
      'KT-002': [['Gaji Karyawan', 'Orang', 4000, 5500, 1, 3]], 'KT-004': [['PPN Masa', 'Masa', 1000, 2800, 1, 1], ['PPh 21 Karyawan', 'Masa', 500, 1300, 1, 1]],
      'KT-005': [['Iklan Media Sosial', 'Paket', 750, 1500, 1, 2], ['Cetak Brosur', 'Lembar', 1.5, 2.5, 500, 1000], ['Banner Promosi', 'Pcs', 150, 300, 1, 4]],
      'KT-010': [['Sewa Gudang', 'Bulan', 3500, 6000, 1, 1]],
      'KT-011': [['Sewa Armada Truk', 'Hari', 3000, 4000, 1, 2], ['Asuransi Muatan', 'Polis', 1500, 2000, 1, 1], ['Biaya Bongkar Muat', 'Kali', 800, 1200, 1, 3], ['Paket Kemasan Kardus', 'Pak', 50, 70, 20, 50], ['Bubble Wrap Roll', 'Roll', 400, 500, 1, 4], ['Lakban Bening 48 mm', 'Pcs', 50, 65, 12, 30]],
      'KT-006': [['Roti Tawar Premium', 'Karton', 350, 500, 8, 20], ['Kue Kering Hampers', 'Paket', 150, 250, 15, 40], ['Paket Snack Box', 'Kotak', 25, 35, 100, 250]],
      'KT-007': [['Jasa Konsultasi Keuangan', 'Jam', 500, 1000, 4, 12], ['Jasa Instalasi Sistem', 'Unit', 1000, 2500, 1, 4]], 'KT-008': [['Bunga Bank', 'Bulan', 100, 300, 1, 1]]
    };
    var PEMASOK = { 'KT-003': ['PT Aneka Boga Supplies', 'CV Sumber Pangan', 'Toko Bahan Kue Sentosa'], 'KT-001': ['PT Sinar Teknik AC', 'CV Kertas Nusantara', 'Toko ATK Makmur'], 'KT-009': ['PLN', 'PDAM'], 'KT-002': ['Karyawan (Payroll)'], 'KT-004': ['Kantor Pajak Pratama'], 'KT-005': ['CV Media Kreatif', 'Percetakan Cahaya'], 'KT-010': ['PT Gudang Sentral'], 'KT-011': ['PT Logistik Cepat', 'PT Kemasan Prima'] };
    var PELANGGAN = ['Klinik Sehat Sentosa', 'PT Mitra Retail', 'CV Berkah Abadi', 'Restoran Rasa Nusantara', 'Hotel Grand Kencana', 'Koperasi Sejahtera', 'Kafe Kopi Senja', 'PT Global Distribusi', 'Toko Roti Bahagia', 'PT Sumber Rezeki'];
    var PENCATAT = { 'BU-001': ['rina.kusuma@slipflow.id', 'budi.santoso@slipflow.id'], 'BU-002': ['rina.kusuma@slipflow.id'], 'BU-003': ['budi.santoso@slipflow.id'], 'BU-004': ['siti.rahma@slipflow.id'], 'BU-005': ['siti.rahma@slipflow.id'], 'BU-006': ['dimas.wijaya@slipflow.id', 'rina.kusuma@slipflow.id'] };
    var skala = { 'BU-001': 1.2, 'BU-002': 0.6, 'BU-003': 0.4, 'BU-004': 1.0, 'BU-005': 0.5, 'BU-006': 1.6 };
    var seqHari = {}, trxList = [];
    var ymNow = T0.slice(0, 7), bulanList = []; for (var i = 6; i >= 0; i--) bulanList.push(tambahBulanS(ymNow, -i));
    function buatTrx(bu, ym, jenis, kat, opsi) {
      opsi = opsi || {};
      var maksHari = ym === ymNow ? +T0.slice(8, 10) : +akhirBulanS(ym).slice(8, 10), hari = opsi.hari || ri(1, maksHari), t = ym + '-' + pad2(hari);
      var id = 'TRX-' + t.replace(/-/g, '') + '-' + pad2((seqHari[t] = (seqHari[t] || 0) + 1)).padStart(3, '0');
      var kt = KATALOG[kat], n = Math.min(kt.length, ri(1, kt.length > 3 ? 5 : kt.length)), dipakai = {}, items = [], s = skala[bu] || 1;
      for (var k = 0; k < n; k++) { var it = pilih(kt); if (dipakai[it[0]]) continue; dipakai[it[0]] = 1; var q = ri(it[4], it[5]), h = bulat((it[2] + acak() * (it[3] - it[2])) * 1000 * (it[2] >= 1000 ? 1 : s), it[2] < 5 ? 100 : 1000); items.push({ d: it[0], q: q, s: it[1], h: h, b: false }); }
      if (items.length > 2 && acak() < 0.12) items[items.length - 1].b = true;
      var nominal = items.reduce(function (x, i) { return i.b ? x : x + i.q * i.h; }, 0), oleh = pilih(PENCATAT[bu]), jam = ri(8, 17), mnt = ri(0, 59);
      var lawan = jenis === 'masuk' ? pilih(PELANGGAN) : pilih(PEMASOK[kat] || ['Pemasok Umum']);
      var row = { ID: id, Tanggal: t, ID_Badan_Usaha: bu, ID_Kategori: kat, Jenis: jenis, Nominal: nominal, Metode_Bayar: pilih(['Transfer Bank', 'Transfer Bank', 'Tunai', 'QRIS']), Catatan: opsi.catatan || '',
        Link_Nota: '', Status: 'aktif', Dibuat_Oleh: oleh, Dibuat_Pada: wk(t, jam, mnt), Diubah_Oleh: oleh, Diubah_Pada: wk(t, jam, mnt), Lawan_Transaksi: lawan,
        No_Nota: (jenis === 'masuk' ? 'INV-' : 'NB-') + t.slice(0, 4) + '-' + ri(1000, 9999), Status_Bayar: opsi.sb || 'lunas', Jatuh_Tempo: opsi.jt || '', Tanggal_Lunas: (opsi.sb || 'lunas') === 'lunas' ? t : '', ID_Nota: '', Alasan_Hapus: '' };
      if (jenis === 'keluar' && acak() < 0.55) row.ID_Nota = 'DEMO-NOTA-' + id;
      tab('Transaksi').push(row);
      items.forEach(function (it, k) { tab('Transaksi_Item').push({ ID: id + '-' + (k + 1), ID_Transaksi: id, Urut: k + 1, Deskripsi: it.d, Qty: it.q, Satuan: it.s, Harga: it.h, Batal: it.b ? 'ya' : '' }); });
      tab('Audit_Log').push({ Waktu: row.Dibuat_Pada, Email: oleh, Aksi: 'buat', ID_Data: id, Detail: 'Transaksi dibuat: ' + jenis + ' ' + CC.fmtRp(nominal) + ' · ' + BU.filter(function (b) { return b[0] === bu; })[0][1] + ' · ' + lawan });
      if (row.ID_Nota) tab('Audit_Log').push({ Waktu: wk(t, jam, Math.min(59, mnt + 3)), Email: oleh, Aksi: 'ubah', ID_Data: id, Detail: 'Mengunggah lampiran foto nota' });
      trxList.push(row); return row;
    }
    BU.forEach(function (b) {
      if (b[4] !== 'aktif' && b[0] !== 'BU-003') return;
      bulanList.forEach(function (ym, bi) {
        if (b[0] === 'BU-003' && bi > 3) return;
        var kini = bi === bulanList.length - 1, lalu = bi === bulanList.length - 2, pMenunggu = kini ? 0.3 : (lalu ? 0.06 : 0);
        buatTrx(b[0], ym, 'masuk', 'KT-008', { hari: ym === ymNow ? Math.min(+T0.slice(8, 10), 28) : 28 });
        for (var x = 0; x < ri(4, 6); x++) { var km = pilih(['KT-006', 'KT-006', 'KT-006', 'KT-006', 'KT-007']), sbm = acak() < pMenunggu ? 'menunggu' : 'lunas'; var r = buatTrx(b[0], ym, 'masuk', km, { sb: sbm }); if (sbm === 'menunggu') r.Jatuh_Tempo = tambahHariS(r.Tanggal, kini ? ri(12, 35) : ri(20, 30)); }
        ['KT-003', 'KT-001', 'KT-009', 'KT-002', 'KT-011'].concat(acak() < 0.6 ? ['KT-005'] : []).concat(acak() < 0.4 ? ['KT-004'] : []).concat(acak() < 0.3 ? ['KT-010'] : []).forEach(function (k) {
          var sbk = k !== 'KT-002' && acak() < pMenunggu * 0.8 ? 'menunggu' : 'lunas', r = buatTrx(b[0], ym, 'keluar', k, { sb: sbk, hari: k === 'KT-002' ? Math.min(25, ym === ymNow ? +T0.slice(8, 10) : 25) : undefined });
          if (sbk === 'menunggu') r.Jatuh_Tempo = tambahHariS(r.Tanggal, kini ? ri(10, 30) : ri(18, 30));
        });
      });
    });
    // Tagihan menunggu verifikasi (bukti dari manajer) + riwayat pembayaran terverifikasi
    var bayarSeq = 0, kwSeq = 0;
    function bayar(rows, status, oleh, tglBayar) {
      var grup = '';
      rows.forEach(function (r, i) {
        var id = 'PBY-' + tglBayar.replace(/-/g, '') + '-' + pad2(++bayarSeq).padStart(3, '0'); if (!grup) grup = id;
        tab('Pembayaran').push({ ID: id, ID_Transaksi: r.ID, Grup_Bayar: grup, ID_Badan_Usaha: r.ID_Badan_Usaha, Jumlah: r.Nominal, Metode: 'Transfer Bank', No_Referensi: 'TRF' + ri(100000, 999999), Tanggal: tglBayar, ID_Bukti: status === 'Menunggu' ? 'DEMO-NOTA-' + r.ID : '', Link_Bukti: '',
          Status: status, Dicatat_Oleh: oleh, Dicatat_Pada: wk(tglBayar, 10, 15), Diverifikasi_Oleh: status === 'Terverifikasi' ? 'rina.kusuma@slipflow.id' : '', Diverifikasi_Pada: status === 'Terverifikasi' ? wk(tglBayar, 14, 30) : '', No_Kwitansi: status === 'Terverifikasi' ? 'KW-' + tglBayar.slice(0, 4) + '-' + pad2(++kwSeq).padStart(6, '0') : '', Catatan: '' });
        r.Status_Bayar = status === 'Terverifikasi' ? 'lunas' : 'verifikasi'; if (status === 'Terverifikasi') r.Tanggal_Lunas = tglBayar;
        tab('Audit_Log').push({ Waktu: wk(tglBayar, 10, 15), Email: oleh, Aksi: 'bayar', ID_Data: r.ID, Detail: (status === 'Menunggu' ? 'Bukti bayar diunggah, menunggu verifikasi' : 'Pembayaran dicatat & diverifikasi') + ' · ' + CC.fmtRp(r.Nominal) + ' · grup ' + grup });
      });
    }
    var tunggu = trxList.filter(function (r) { return r.ID_Badan_Usaha === 'BU-006' && r.Status_Bayar === 'menunggu' && r.Jenis === 'keluar'; });
    if (tunggu.length >= 2) bayar(tunggu.slice(0, 2), 'Menunggu', 'dimas.wijaya@slipflow.id', T0);
    var tunggu2 = trxList.filter(function (r) { return r.ID_Badan_Usaha === 'BU-001' && r.Status_Bayar === 'menunggu' && r.Jenis === 'masuk'; });
    if (tunggu2.length) bayar([tunggu2[0]], 'Menunggu', 'rina.kusuma@slipflow.id', T0);
    trxList.filter(function (r) { return r.Tanggal.slice(0, 7) === tambahBulanS(ymNow, -2) && r.Jenis === 'masuk'; }).slice(0, 6).forEach(function (r) { bayar([r], 'Terverifikasi', 'rina.kusuma@slipflow.id', tambahHariS(r.Tanggal, 3) > T0 ? T0 : tambahHariS(r.Tanggal, 3)); });
    // Periode terkunci: bulan-bulan lama untuk beberapa badan usaha
    ['BU-001', 'BU-004', 'BU-006'].forEach(function (bu) {
      bulanList.slice(0, 4).forEach(function (ym) {
        var pid = 'PER-' + ym + '-' + bu.replace(/-/g, ''), w = wk(tambahHariS(akhirBulanS(ym), 2), 9, 0);
        tab('Periode_Arsip').push({ ID: pid, ID_Badan_Usaha: bu, Bulan: +ym.slice(5, 7), Tahun: +ym.slice(0, 4), Status: 'terkunci', Dikunci_Oleh: 'budi.santoso@slipflow.id', Dikunci_Pada: w, Alasan_Buka: '' });
        tab('Audit_Log').push({ Waktu: w, Email: 'budi.santoso@slipflow.id', Aksi: 'kunci', ID_Data: pid, Detail: 'Periode ' + namaBulan(ym) + ' dikunci' });
      });
    });
    bulanList.slice(1, 5).reverse().forEach(function (ym, i) { tab('Arsip_Laporan').push({ ID: 'LAP-' + ym.slice(0, 4) + '-' + pad2(i + 1).padStart(4, '0'), Nama_File: 'Laporan_Keuangan_' + BULAN[+ym.slice(5, 7) - 1] + '_' + ym.slice(0, 4) + '_PT_Sumber_Makmur.pdf', ID_Badan_Usaha: 'BU-001', Periode: namaBulan(ym), ID_File: 'DEMO-PDF-' + ym, Link: '', Ukuran: 48000 + i * 3100, Dibuat_Oleh: 'rina.kusuma@slipflow.id', Dibuat_Pada: wk(tambahHariS(akhirBulanS(ym), 1), 8, 30) }); });
    // Kontak CRM
    var nk = 0;
    PELANGGAN.forEach(function (n, i) { tab('Kontak').push({ ID: 'KTK-' + pad2(++nk).padStart(4, '0'), Nama: n, Jenis: 'Pelanggan', No_WA: '0813' + (22000000 + i * 104729), Email: i % 3 ? '' : 'admin@' + n.toLowerCase().replace(/[^a-z]/g, '').slice(0, 12) + '.co.id', Tag: i % 2 ? 'grosir' : 'langganan', Status_WA: i % 4 === 3 ? 'Tidak Terdaftar' : (i % 3 ? 'Terdaftar' : ''), Cek_WA_Pada: '', Opt_Out: i === 5 ? 'YA' : '', Catatan: '', Jumlah_Pesan: i % 3, Terakhir_Dihubungi: '', Sumber: 'Transaksi', Status: 'aktif', Dibuat_Pada: Y + '-06-01 10:00:00', Diperbarui_Pada: Y + '-06-01 10:00:00' }); });
    ['PT Aneka Boga Supplies', 'PT Sinar Teknik AC', 'PT Logistik Cepat', 'CV Media Kreatif'].forEach(function (n, i) { tab('Kontak').push({ ID: 'KTK-' + pad2(++nk).padStart(4, '0'), Nama: n, Jenis: 'Pemasok', No_WA: '0812' + (33000000 + i * 7919), Email: '', Tag: 'pemasok-utama', Status_WA: 'Terdaftar', Cek_WA_Pada: '', Opt_Out: '', Catatan: '', Jumlah_Pesan: 0, Terakhir_Dihubungi: '', Sumber: 'Manual', Status: 'aktif', Dibuat_Pada: Y + '-06-01 10:00:00', Diperbarui_Pada: Y + '-06-01 10:00:00' }); });
    tab('Blast_WA').push({ ID: 'BLW-' + T0.replace(/-/g, '') + '0900-A1B', Judul: 'Promo Akhir Tahun', Pesan: 'Halo {nama}, ada diskon 10% untuk pesanan akhir tahun!', Sasaran: 'Pelanggan · tag grosir', Total: 4, Terkirim: 4, Gagal: 0, Ukuran_Batch: 10, Jeda_Detik: 8, Status: 'Selesai', Dibuat_Oleh: 'rina.kusuma@slipflow.id', Dibuat_Pada: wk(tambahHariS(T0, -6), 9, 0), Selesai_Pada: wk(tambahHariS(T0, -6), 9, 4) });
    idx = {};
  }

  /* ---------- Mulai ---------- */
  muatProp();
  try { db = JSON.parse(localStorage.getItem(KDB) || 'null') || {}; } catch (e) { db = {}; }
  if (!db.Transaksi || !db.Transaksi.length) { db = {}; seed(); simpanDb(); }
  setInterval(function () { if (tab('Antrian_Notif').some(function (r) { return r.Status === 'Antri'; })) CC.env.prosesAntrean(10); }, 60000);   // tiruan pemicu 1 menit
})();
