/* ===================================================================
 * SlipFlow — inti.js
 * Utilitas · Klien API (turbo2) · Lapisan data SWR · Sesi · Router · UI · Shell
 * =================================================================== */
'use strict';
var CFG = window.CONFIG || {};
var DEMO = !CFG.GAS_API_URL || /[?&]demo=1/.test(location.search);
var BOOT = null, HST = {}, Halaman = {};
var VERSI_APP = '1.0.0';

/* ---------------- 1. Utilitas ---------------- */
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function ribuan(n) { return String(Math.abs(Math.round(+n || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function rp(n, tanda) { n = Math.round(+n || 0); return (n < 0 ? '-' : (tanda && n > 0 ? '+' : '')) + 'Rp ' + ribuan(n); }
function rpPendek(n) {
  var a = Math.abs(+n || 0), s = n < 0 ? '-' : '';
  if (a >= 1e9) return s + 'Rp ' + (a / 1e9).toFixed(1).replace('.', ',').replace(',0', '') + ' M';
  if (a >= 1e6) return s + 'Rp ' + (a / 1e6).toFixed(a >= 1e8 ? 0 : 1).replace('.', ',').replace(',0', '') + ' jt';
  if (a >= 1e3) return s + 'Rp ' + Math.round(a / 1e3) + ' rb';
  return s + 'Rp ' + Math.round(a);
}
function persen(n, tanda) { if (n === null || n === undefined) return '—'; return (tanda !== false && n > 0 ? '+' : '') + String(n).replace('.', ',') + '%'; }
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function tglLokal(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function hariIni() { return (BOOT && BOOT.hariIni) || tglLokal(); }
function tglIndo(s, panjang) { s = String(s || '').slice(0, 10); var p = s.split('-'); if (p.length !== 3) return s; return (+p[2]) + ' ' + (panjang ? BULAN : BLN)[+p[1] - 1] + ' ' + p[0]; }
function hariDari(s) { var p = String(s).slice(0, 10).split('-'); return HARI[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }
function hariIndo(s, panjang) { return hariDari(s) + ', ' + tglIndo(s, panjang !== false); }
function namaBulan(ym) { return BULAN[+ym.slice(5, 7) - 1] + ' ' + ym.slice(0, 4); }
function tambahHariS(s, n) { var p = s.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2] + n); return tglLokal(d); }
function tambahBulanS(ym, n) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + pad2(m + 1); }
function akhirBulanS(ym) { return tambahHariS(tambahBulanS(ym, 1) + '-01', -1); }
function waktuIndo(s) { s = String(s || ''); return s ? tglIndo(s) + (s.length > 10 ? ', ' + s.slice(11, 16) : '') : ''; }
var AWALAN = /^(pt|cv|ud|pd|toko|koperasi|yayasan|kantor|tb|bpk|bapak|ibu|sdr)\.?$/i;
function inisial(n) {
  var w = String(n || '?').replace(/[^\w\s]/g, ' ').trim().split(/\s+/).filter(function (x) { return x && !AWALAN.test(x); });
  if (!w.length) w = String(n || '?').trim().split(/\s+/);
  return (w.length === 1 ? w[0].slice(0, 2) : w[0].charAt(0) + w[1].charAt(0)).toUpperCase();
}
function warnaDari(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h) % 2 ? 'kuning' : 'teal'; }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function qs(o) { return Object.keys(o).filter(function (k) { return o[k] !== '' && o[k] !== undefined && o[k] !== null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); }
function parseQS(s) { var o = {}; String(s || '').split('&').forEach(function (x) { if (!x) return; var p = x.split('='); o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); }); return o; }
function cariBU(id) { return ((BOOT && BOOT.bu) || []).filter(function (b) { return b.id === id; })[0] || null; }
function cariKat(id) { return ((BOOT && BOOT.kat) || []).filter(function (k) { return k.id === id; })[0] || null; }
function peran() { return BOOT ? BOOT.me.peran : ''; }
function bolehPeran(daftar) { return daftar.indexOf(peran()) >= 0; }
function angkaDari(s) { return +String(s || '').replace(/[^\d-]/g, '') || 0; }

/* Berkas: kompres foto di peramban sampai ≤ 1 MB (PRD §6), PDF ≤ 2 MB */
function bacaBerkas(file) {
  return new Promise(function (ok, gagal) {
    if (!file) return gagal(new Error('Tidak ada berkas.'));
    if (file.size > 5 * 1048576) return gagal(new Error('Ukuran berkas maksimal 5 MB.'));
    var keDataUrl = function (blob) { return new Promise(function (a, b) { var r = new FileReader(); r.onload = function () { a(r.result); }; r.onerror = b; r.readAsDataURL(blob); }); };
    if (file.type === 'application/pdf') {
      if (file.size > 2 * 1048576) return gagal(new Error('PDF maksimal 2 MB. Untuk nota, sebaiknya foto saja.'));
      return keDataUrl(file).then(function (u) { ok({ nama: file.name, mime: file.type, data: u.split(',')[1], url: u, ukuran: file.size }); }, gagal);
    }
    if (!/^image\//.test(file.type)) return gagal(new Error('Pilih foto (JPG/PNG) atau PDF.'));
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      URL.revokeObjectURL(url);
      var maks = 1600, s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      var q = 0.85, data = c.toDataURL('image/jpeg', q);
      while (data.length * 0.75 > 1048576 && q > 0.35) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
      if (data.length * 0.75 > 1048576) { c.width = Math.round(c.width * 0.7); c.height = Math.round(c.height * 0.7); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); data = c.toDataURL('image/jpeg', 0.7); }
      ok({ nama: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', data: data.split(',')[1], url: data, ukuran: Math.round(data.length * 0.75) });
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      if (file.size <= 1048576) keDataUrl(file).then(function (u) { ok({ nama: file.name, mime: file.type || 'image/jpeg', data: u.split(',')[1], url: u, ukuran: file.size }); }, gagal);
      else gagal(new Error('Foto tidak bisa dibaca peramban ini. Ubah ke JPG atau kecilkan di bawah 1 MB.'));
    };
    img.src = url;
  });
}
function unduhData(base64, nama, mime) {
  var bin = atob(base64), arr = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  unduhBlob(new Blob([arr], { type: mime || 'application/octet-stream' }), nama);
}
function unduhBlob(blob, nama) {
  var a = document.createElement('a'), u = URL.createObjectURL(blob);
  a.href = u; a.download = nama; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
}

/* ---------------- 2. Bilah muat ---------------- */
var Muat = { n: 0, mulai: function () { if (++this.n === 1) document.body.classList.add('sibuk'); }, selesai: function () { if (--this.n <= 0) { this.n = 0; document.body.classList.remove('sibuk'); } } };

/* ---------------- 3. Klien API (POST text/plain → tanpa preflight CORS) ---------------- */
var BACA = {};
function aksiBaca(d) { d.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.config auth.boot dash.data trx.list trx.detail bu.list bu.akses bu.analisa kat.list arsip.list arsip.cari berkas.lihat ' +
  'pengguna.list audit.list audit.catat tagihan.list tagihan.kwitansi kwitansi.cek notif.pengaturan notif.antrean notif.kuras ' +
  'kontak.list kontak.detail blast.list lap.data lap.semua lap.html sistem.info migrasi.pindai');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: Sesi.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    var jalan = DEMO ? DemoServer.post(req) : (function () {
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); }, function (e) { clearTimeout(batas); throw e; })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Anyone".'); } });
    })();
    return jalan.then(function (res) {
      self.putus = false; Shell.status(true);
      if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      return res;
    }, function (err) {
      if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
      self.putus = true; Shell.status(false);                          // TULIS tidak pernah diulang otomatis
      throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa internet Anda.');
    });
  },
  hangatkan: function (lingkup) {
    if (DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ---------------- 4. Lapisan data: SWR + dedupe + epoch + batcher + prefetch ---------------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false);
  },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru);
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    var b = (hasil || []).filter(function (r, i) { return minta && minta[i] && minta[i][0] === 'auth.boot' && r && r.ok; })[0];
    if (b) Sesi.terapkanBoot(b.data);
    else segarkanBoot();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }
var segarkanBoot = debounce(function () { if (!Sesi.token) return; API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(BOOT)) { Sesi.terapkanBoot(b); } }).catch(function () { }); }, 300);

/* ---------------- 5. Sesi ---------------- */
var Sesi = {
  token: '', me: null, foto: '', uid: '', awalan: DEMO ? 'sfdemo_' : 'sf_',
  muat: function () { try { this.token = localStorage.getItem(this.awalan + 'token') || ''; var m = JSON.parse(localStorage.getItem(this.awalan + 'me') || 'null'); if (m) { this.me = m; this.uid = m.email; } this.foto = localStorage.getItem(this.awalan + 'foto') || ''; } catch (e) { } },
  simpan: function (token, me, foto) {
    this.token = token; this.me = me; this.uid = me.email; this.foto = foto || '';
    try { localStorage.setItem(this.awalan + 'token', token); localStorage.setItem(this.awalan + 'me', JSON.stringify(me)); localStorage.setItem(this.awalan + 'foto', this.foto); } catch (e) { }
  },
  simpanToken: function (t) { this.token = t; try { localStorage.setItem(this.awalan + 'token', t); } catch (e) { } },
  hapus: function () {
    try { ['token', 'me', 'foto'].forEach(function (k) { localStorage.removeItem(Sesi.awalan + k); }); sessionStorage.removeItem('boot_' + this.uid); } catch (e) { }
    Data.hapusSemua(); HST = {}; BOOT = null; this.token = ''; this.me = null; this.uid = '';
  },
  berakhir: function (pesan) { if (!this.token && !BOOT) return; this.hapus(); Layar.login(pesan || 'Sesi Anda berakhir. Silakan masuk lagi.'); },
  terapkanBoot: function (b) {
    var awal = !BOOT; BOOT = b; this.me = b.me;
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); localStorage.setItem(this.awalan + 'me', JSON.stringify(b.me)); } catch (e) { }
    Shell.gambar(); if (!awal) Shell.aktifkan(Router.parse().id);
  },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  masuk: function (aksiLogin, payload) {
    Data.hapusSemua(); HST = {};
    var r = Router.parse(), tujuan = Halaman[r.id] ? r : { id: 'dashboard', q: {} }, def = Halaman[tujuan.id] || Halaman.dashboard;
    var muat = def.muat ? def.muat(tujuan.q || {}, tujuan.sub) : [];
    return T(aksiLogin, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me, res.data.foto);
      var boot = res.sesudah && res.sesudah[0];
      (res.sesudah || []).slice(1).forEach(function (x, i) { if (x && x.ok && muat[i]) Data.c[Data.kunci(muat[i][0], muat[i][1])] = { d: x.data, t: Date.now(), h: hashData(x.data) }; });
      if (!boot || !boot.ok) return API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; });
      Sesi.terapkanBoot(boot.data); return boot.data;
    });
  },
  keluar: function () { this.hapus(); Layar.login(); }
};

/* ---------------- 6. Router instan ---------------- */
var Router = {
  seq: 0, ctx: null,
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?'), path = i >= 0 ? h.slice(0, i) : h, parts = path.split('/');
    return { id: parts[0] || 'dashboard', sub: decodeURIComponent(parts[1] || ''), q: parseQS(i >= 0 ? h.slice(i + 1) : '') };
  },
  ke: function (hash) { if (location.hash === hash) this.tampilkan(); else location.hash = hash; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    if (!BOOT) return;
    var r = this.parse(), def = Halaman[r.id];
    if (!def || !Shell.boleh(r.id)) { location.replace('#/dashboard'); return; }
    var seq = ++this.seq, isi = $('#isi'), self = this, akt = document.activeElement, fokus = akt && akt.id && isi.contains(akt) ? { id: akt.id, s: akt.selectionStart, e: akt.selectionEnd } : null;
    var ctx = {
      id: r.id, sub: r.sub, q: r.q, seq: seq, el: document.createElement('div'), _nanti: [], _aksi: {}, _ubah: {},
      st: HST[r.id] = HST[r.id] || {},
      basi: function () { return seq !== self.seq; },
      nanti: function (fn) { this._nanti.push(fn); },
      aksi: function (nama, fn) { this._aksi[nama] = fn; },
      ubah: function (nama, fn) { this._ubah[nama] = fn; }
    };
    ctx.el.className = 'isi-hal' + (opsi.diam ? '' : ' masuk');
    ctx.el.addEventListener('click', function (e) {
      var a = e.target.closest('[data-aksi]'); if (!a || !ctx.el.contains(a) || a.disabled) return;
      var fn = ctx._aksi[a.getAttribute('data-aksi')]; if (fn) { e.preventDefault(); e.stopPropagation(); fn(a, e); }
    });
    ['change', 'input'].forEach(function (ev) {
      ctx.el.addEventListener(ev, function (e) { var a = e.target.closest('[data-ubah]'); if (!a) return; var fn = ctx._ubah[a.getAttribute('data-ubah')]; if (fn && (ev === 'change' || a.getAttribute('data-langsung') !== null)) fn(a, e); });
    });
    this.ctx = ctx; Shell.aktifkan(r.id); document.title = def.judul + ' · SlipFlow';
    var skel = opsi.diam ? null : setTimeout(function () { if (!ctx.basi()) { isi.innerHTML = '<div class="isi-hal">' + (def.kerangka ? def.kerangka() : UI.kerangka('kartu')) + '</div>'; } }, 90);
    var p; try { p = Promise.resolve(def.render(ctx)); } catch (e) { p = Promise.reject(e); }
    p.then(function () {
      clearTimeout(skel); if (ctx.basi()) return;
      var gul = Shell.gulir();
      isi.innerHTML = ''; isi.appendChild(ctx.el); isi.classList.remove('memuat-ulang');
      ctx._nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      if (opsi.diam) { Shell.gulir(gul); if (fokus) { var f = document.getElementById(fokus.id); if (f) { f.focus(); try { f.setSelectionRange(fokus.s, fokus.e); } catch (x) { } } } }
      else Shell.gulir(0);
    }, function (er) {
      clearTimeout(skel); if (ctx.basi()) return;
      isi.classList.remove('memuat-ulang');
      isi.innerHTML = '<div class="isi-hal">' + UI.galatHal(er) + '</div>';
    });
  },
  segarkanDiam: debounce(function () { if (!UI.adaModal()) Router.tampilkan({ diam: true }); }, 120),
  muatUlang: function () { $('#isi').classList.add('memuat-ulang'); this.tampilkan({ diam: true }); }
};

/* ---------------- 7. Komponen UI ---------------- */
var UI = {
  toast: function (pesan, jenis, aksi) {
    var w = $('#toast'), el = document.createElement('div');
    el.className = 'toast ' + (jenis || 'sukses');
    el.innerHTML = ikon(jenis === 'galat' ? 'silang' : jenis === 'info' ? 'infoBulat' : 'cekBulat', 18) + '<span>' + esc(pesan) + '</span>' + (aksi ? '<button class="toast-aksi">' + esc(aksi.label) + '</button>' : '');
    if (aksi) el.querySelector('.toast-aksi').onclick = function () { aksi.fn(); el.remove(); };
    w.appendChild(el);
    setTimeout(function () { el.classList.add('hilang'); setTimeout(function () { el.remove(); }, 300); }, aksi ? 6000 : (jenis === 'galat' ? 5000 : 3000));
  },
  galat: function (e) { UI.toast((e && e.message) || String(e), 'galat'); },
  chip: function (jenis, label, ik) { return '<span class="chip ' + jenis + '">' + (ik ? ikon(ik, 14) : '<i class="titik"></i>') + esc(label) + '</span>'; },
  kosong: function (judul, pesan, ik, tombol) {
    return '<div class="kosong">' + ikon(ik || 'kotak', 34) + '<h3>' + esc(judul) + '</h3><p>' + esc(pesan || '') + '</p>' + (tombol || '') + '</div>';
  },
  galatHal: function (e) {
    var putus = e && e.code === 'JARINGAN';
    return '<div class="kosong galat-hal">' + ikon(putus ? 'globe' : 'awas', 34) + '<h3>' + (putus ? 'Tidak terhubung' : (e && e.code === 'FORBIDDEN' ? 'Tidak punya akses' : 'Gagal memuat')) + '</h3><p>' + esc((e && e.message) || 'Terjadi kesalahan.') + '</p><button class="btn kuning" onclick="Router.tampilkan()">' + ikon('segarkan', 16) + 'Coba Lagi</button></div>';
  },
  kerangka: function (jenis, n) {
    n = n || 6; var s = '<div class="kerangka-kepala"><i class="skl" style="width:220px;height:34px"></i><i class="skl" style="width:180px;height:16px"></i></div>';
    if (jenis === 'tabel') return s + '<div class="kartu"><i class="skl" style="height:40px;margin-bottom:14px"></i>' + new Array(8).join('<i class="skl" style="height:22px;margin:12px 0"></i>') + '</div>';
    if (jenis === 'dash') return s + '<div class="grid-kpi">' + new Array(5).join('<div class="kartu"><i class="skl" style="height:18px;width:60%"></i><i class="skl" style="height:30px;margin-top:22px"></i></div>') + '</div><div class="grid-dua"><div class="kartu"><i class="skl" style="height:300px"></i></div><div class="kartu"><i class="skl" style="height:300px"></i></div></div>';
    return s + '<i class="skl" style="height:44px;max-width:420px;margin:0 0 22px"></i><div class="grid-kartu">' + new Array(n + 1).join('<div class="kartu"><div style="display:flex;gap:12px"><i class="skl" style="width:48px;height:48px"></i><div style="flex:1"><i class="skl" style="height:16px;width:70%"></i><i class="skl" style="height:12px;width:45%;margin-top:8px"></i></div></div><i class="skl" style="height:12px;margin:22px 0 14px"></i><i class="skl" style="height:12px;width:80%"></i><i class="skl" style="height:12px;width:65%;margin-top:10px"></i><i class="skl" style="height:44px;margin-top:26px"></i></div>') + '</div>';
  },
  _tumpuk: [],
  adaModal: function () { return this._tumpuk.length > 0; },
  /** modal({judul, isi, lebar, laci, kaki, saatBuka(el), cekKotor()}) */
  modal: function (o) {
    var lapis = document.createElement('div'), self = this;
    lapis.className = 'modal-lapis' + (o.laci ? ' laci' : '');
    lapis.innerHTML = '<div class="modal' + (o.lebar ? ' ' + o.lebar : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '">' +
      '<div class="modal-kepala"><h2>' + esc(o.judul) + '</h2>' + (o.sub ? '<p>' + esc(o.sub) + '</p>' : '') + '<button class="btn-ikon tutup" aria-label="Tutup">' + ikon('tutup', 20) + '</button></div>' +
      '<div class="modal-isi">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="modal-kaki">' + o.kaki + '</div>' : '') + '</div>';
    document.body.appendChild(lapis); document.body.classList.add('ada-modal');
    var m = { el: lapis, kotor: false, tutup: function (paksa) {
      if (!paksa && o.cekKotor && m.kotor) { return UI.konfirmasi('Buang perubahan?', 'Isian yang belum disimpan akan hilang.', { label: 'Buang', bahaya: true }).then(function (y) { if (y) m.tutup(true); }); }
      lapis.classList.add('keluar'); setTimeout(function () { lapis.remove(); }, 180);
      self._tumpuk = self._tumpuk.filter(function (x) { return x !== m; });
      if (!self._tumpuk.length) document.body.classList.remove('ada-modal');
      if (o.saatTutup) o.saatTutup();
      return Promise.resolve(true);
    } };
    this._tumpuk.push(m);
    lapis.querySelector('.tutup').onclick = function () { m.tutup(); };
    lapis.addEventListener('mousedown', function (e) { if (e.target === lapis && !o.laci) m.tutup(); });
    if (o.cekKotor) lapis.addEventListener('input', function () { m.kotor = true; });
    requestAnimationFrame(function () { lapis.classList.add('tampil'); var f = lapis.querySelector('[autofocus]'); if (f && window.innerWidth > 760) f.focus(); });
    if (o.saatBuka) o.saatBuka(lapis, m);
    return m;
  },
  konfirmasi: function (judul, pesan, o) {
    o = o || {};
    return new Promise(function (ok) {
      var selesai = false;
      var m = UI.modal({ judul: judul, lebar: 'kecil', isi: '<p class="konfirmasi-teks">' + esc(pesan) + '</p>' + (o.input ? '<label class="medan"><span>' + esc(o.input) + '</span><textarea id="konf-input" rows="3" autofocus placeholder="' + esc(o.placeholder || '') + '"></textarea><em class="medan-galat"></em></label>' : ''),
        kaki: '<button class="btn mint" data-k="0">Batal</button><button class="btn ' + (o.bahaya ? 'bahaya' : 'kuning') + '" data-k="1">' + esc(o.label || 'Ya, Lanjutkan') + '</button>',
        saatTutup: function () { if (!selesai) ok(false); } });
      m.el.querySelector('[data-k="0"]').onclick = function () { m.tutup(true); };
      m.el.querySelector('[data-k="1"]').onclick = function () {
        if (o.input) { var v = m.el.querySelector('#konf-input').value.trim(); if (v.length < (o.min || 5)) { m.el.querySelector('.medan-galat').textContent = 'Minimal ' + (o.min || 5) + ' huruf.'; return; } selesai = true; ok(v); }
        else { selesai = true; ok(true); }
        m.tutup(true);
      };
    });
  },
  tandaiGalat: function (akar, fields) {
    $$('.medan.ada-galat', akar).forEach(function (m) { m.classList.remove('ada-galat'); var g = m.querySelector('.medan-galat'); if (g) g.textContent = ''; });
    if (!fields) return;
    var pertama = null;
    Object.keys(fields).forEach(function (k) {
      var m = akar.querySelector('[data-medan="' + k + '"]'); if (!m) return;
      m.classList.add('ada-galat'); var g = m.querySelector('.medan-galat'); if (g) g.textContent = fields[k];
      if (!pertama) pertama = m;
    });
    if (pertama) pertama.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
  sibukTombol: function (b, on, teks) {
    if (!b) return;
    if (on) { b.dataset.asli = b.innerHTML; b.disabled = true; b.classList.add('memuat'); b.innerHTML = '<i class="putar"></i>' + esc(teks || 'Menyimpan…'); }
    else { b.disabled = false; b.classList.remove('memuat'); if (b.dataset.asli) b.innerHTML = b.dataset.asli; }
  },
  avatar: function (nama, warna, besar) { return '<div class="avatar ' + (warna || warnaDari(nama)) + (besar ? ' ' + besar : '') + '">' + esc(inisial(nama)) + '</div>'; },
  kepala: function (judul, o) {
    o = o || {};
    return '<header class="kepala"><div class="kepala-kiri">' + (o.kembali ? '<a class="kembali" href="' + o.kembali[0] + '">' + ikon('kembali', 16) + esc(o.kembali[1]) + '</a>' : '') +
      '<div class="judul-baris"><h1 class="judul">' + esc(judul) + '</h1>' + (o.chip || '') + '</div>' + (o.sub ? '<p class="sub">' + esc(o.sub) + '</p>' : '') +
      '<p class="tgl-hp">' + esc(hariIndo(hariIni())) + '</p></div><div class="kepala-kanan"><div class="tgl' + (o.kotakTgl ? ' kotak' : '') + '">' + ikon('kalender', 16) + esc(hariIndo(hariIni())) + '</div>' +
      (o.tombol ? '<div class="kepala-tombol">' + o.tombol + '</div>' : '') + '</div></header>';
  },
  tabs: function (daftar, aktif, aksi) {
    return '<div class="tabs" role="tablist">' + daftar.map(function (t) { return '<button class="tab' + (t[0] === aktif ? ' aktif' : '') + '" role="tab" aria-selected="' + (t[0] === aktif) + '" data-aksi="' + (aksi || 'tab') + '" data-v="' + esc(t[0]) + '">' + (t[2] ? ikon(t[2], 16) : '') + esc(t[1]) + '</button>'; }).join('') + '</div>';
  },
  pilih: function (id, opsi, nilai, o) {
    o = o || {};
    return '<label class="pilih' + (o.kelas ? ' ' + o.kelas : '') + '"><select id="' + id + '" data-ubah="' + (o.ubah || id) + '"' + (o.label ? ' aria-label="' + esc(o.label) + '"' : '') + '>' + opsi.map(function (x) {
      if (x.grup) return '<optgroup label="' + esc(x.grup) + '">' + x.opsi.map(function (y) { return '<option value="' + esc(y[0]) + '"' + (String(y[0]) === String(nilai) ? ' selected' : '') + '>' + esc(y[1]) + '</option>'; }).join('') + '</optgroup>';
      return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(nilai) ? ' selected' : '') + '>' + esc(x[1]) + '</option>';
    }).join('') + '</select>' + ikon('bawah', 16) + '</label>';
  },
  cari: function (id, nilai, ph) { return '<label class="cari">' + '<input id="' + id + '" type="search" value="' + esc(nilai || '') + '" placeholder="' + esc(ph) + '" data-ubah="' + id + '" data-langsung autocomplete="off">' + ikon('cari', 18) + '</label>'; },
  halaman: function (hal, per, total, aksi) {
    var n = Math.max(1, Math.ceil(total / per)), a = (hal - 1) * per + 1, b = Math.min(total, hal * per);
    if (!total) return '';
    var tombol = [], tambah = function (x) { tombol.push(x === '…' ? '<span class="hal-titik">…</span>' : '<button class="hal-n' + (x === hal ? ' aktif' : '') + '" data-aksi="' + aksi + '" data-v="' + x + '">' + x + '</button>'); };
    var set = {}; [1, 2, hal - 1, hal, hal + 1, n - 1, n].forEach(function (x) { if (x >= 1 && x <= n) set[x] = 1; });
    var urut = Object.keys(set).map(Number).sort(function (x, y) { return x - y; });
    urut.forEach(function (x, i) { if (i && x - urut[i - 1] > 1) tambah('…'); tambah(x); });
    return '<div class="paginasi"><p>Menampilkan <b>' + a + '–' + b + '</b> dari <b>' + total + '</b></p><div class="hal-tombol"><button class="hal-n" data-aksi="' + aksi + '" data-v="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">' + ikon('kiri', 16) + '</button>' + tombol.join('') +
      '<button class="hal-n" data-aksi="' + aksi + '" data-v="' + (hal + 1) + '"' + (hal >= n ? ' disabled' : '') + ' aria-label="Berikutnya">' + ikon('kanan', 16) + '</button></div></div>';
  },
  medan: function (id, label, isi, o) {
    o = o || {};
    var tag = /<label|segmen-form|pilihan|<datalist/.test(isi) ? 'div' : 'label';     // cegah label bersarang (klik salah pilih)
    return '<' + tag + ' class="medan' + (o.kelas ? ' ' + o.kelas : '') + '" data-medan="' + (o.medan || id) + '"><span>' + esc(label) + (o.wajib ? ' <b class="wajib">*</b>' : '') + '</span>' + isi + (o.bantu ? '<small>' + esc(o.bantu) + '</small>' : '') + '<em class="medan-galat"></em></' + tag + '>';
  },
  saklar: function (id, on, label) { return '<label class="saklar"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><i></i>' + (label ? '<span>' + esc(label) + '</span>' : '') + '</label>'; }
};

/* Status transaksi → chip (PRD §7.3/7.5) */
function statusTrx(v) {
  if (v.kunci) return { k: 'selesai-biru', l: 'Terkunci', ik: 'gembok' };
  if (v.sb === 'verifikasi') return { k: 'selesai-biru', l: 'Verifikasi', ik: 'perisai' };
  if (v.sb === 'menunggu') { if (v.jt && v.jt < hariIni()) return { k: 'bahaya', l: 'Jatuh Tempo', ik: 'awas' }; return { k: 'proses', l: 'Menunggu', ik: 'jam' }; }
  return { k: 'sukses', l: 'Tercatat', ik: 'cekBulat' };
}

/* ---------------- 8. Shell (sidebar, topbar, menu per peran) ---------------- */
var MENU = [
  { id: 'dashboard', label: 'Dashboard', ikon: 'dashboard' },
  { id: 'transaksi', label: 'Transaksi', ikon: 'trx' },
  { id: 'tagihan', label: 'Tagihan', ikon: 'tagihan', badge: function () { return BOOT.badge.verifikasi + BOOT.badge.tagihan; } },
  { id: 'badan-usaha', label: 'Badan Usaha', ikon: 'bu' },
  { id: 'kategori', label: 'Kategori', ikon: 'kategori', peran: ['owner', 'admin'] },
  { id: 'kontak', label: 'Kontak', ikon: 'kontak', peran: ['owner', 'admin'] },
  { id: 'laporan', label: 'Laporan', ikon: 'laporan' },
  { id: 'arsip', label: 'Arsip', ikon: 'arsip' },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'pengaturan' }
];
var LOGO = '<svg class="logo-ikon" viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="12" fill="#F4F1E6"/><path d="M14 11h17l5 5v21l-2.5-1.5L31 37l-2.5-1.5L26 37l-2.5-1.5L21 37l-2.5-1.5L16 37l-2-1.2z" fill="#fff" stroke="#0F5C4C" stroke-width="2" stroke-linejoin="round"/><path d="M31 11v5h5" fill="none" stroke="#0F5C4C" stroke-width="2" stroke-linejoin="round"/><rect x="17.5" y="16" width="6" height="5" rx="1" fill="#0F5C4C"/><path d="M26 17h6M26 20h5M17.5 25h14M17.5 28.5h10" stroke="#0F5C4C" stroke-width="1.8" stroke-linecap="round"/><circle cx="34.5" cy="33.5" r="6.5" fill="#0F5C4C" stroke="#fff" stroke-width="2"/><path d="m31.6 33.6 2 2 3.7-4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M8.5 9.5l2.5 2M12 6.5l1 3" stroke="#F7C948" stroke-width="2.2" stroke-linecap="round"/></svg>';
var Shell = {
  boleh: function (id) { var m = MENU.filter(function (x) { return x.id === id; })[0]; return !m || !m.peran || m.peran.indexOf(peran()) >= 0; },
  gambar: function () {
    if (!BOOT) return;
    document.body.classList.remove('mode-layar'); document.body.classList.add('mode-app');
    var me = BOOT.me, foto = Sesi.foto;
    $('#nav').innerHTML = MENU.filter(function (m) { return !m.peran || m.peran.indexOf(me.peran) >= 0; }).map(function (m) {
      var b = m.badge ? m.badge() : 0;
      return '<a href="#/' + m.id + '" class="nav-item" data-menu="' + m.id + '">' + ikon(m.ikon, 20) + '<span>' + m.label + '</span>' + (b ? '<b class="nav-badge">' + b + '</b>' : '') + '</a>';
    }).join('');
    var av = foto ? '<img class="avatar-foto" src="' + esc(foto) + '" alt="" referrerpolicy="no-referrer">' : '<div class="avatar bulat ' + warnaDari(me.email) + '">' + esc(inisial(me.nama)) + '</div>';
    $('#profil').innerHTML = av + '<div><b>' + esc(me.nama) + '</b><small>' + esc(me.label) + '</small></div>';
    $('#avatar-hp').innerHTML = av;
    $('#app-nama').textContent = (BOOT.app && BOOT.app.nama) || 'SlipFlow';
    $('#demo-pita').hidden = !DEMO;
  },
  aktifkan: function (id) { $$('.nav-item').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-menu') === id); }); Shell.tutupLaci(); },
  bukaLaci: function () { document.body.classList.add('laci-buka'); },
  tutupLaci: function () { document.body.classList.remove('laci-buka'); },
  gulir: function (y) {
    var k = $('#konten'), hp = window.innerWidth < 768;
    if (y === undefined) return hp ? window.scrollY : k.scrollTop;
    if (hp) window.scrollTo(0, y); else k.scrollTop = y;
  },
  status: function (on) { var s = $('#luring'); if (s) s.hidden = on; }
};

/* ---------------- 9. Layar di luar shell: login, akses ditolak, kwitansi ---------------- */
var GIS = { muat: null, klien: null };
function muatGIS() {
  if (GIS.muat) return GIS.muat;
  GIS.muat = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = function () { GIS.muat = null; gagal(new Error('Gagal memuat layanan Google. Periksa internet.')); }; document.head.appendChild(s); });
  return GIS.muat;
}
var Layar = {
  tampil: function (html) {
    document.body.classList.remove('mode-app'); document.body.classList.add('mode-layar');
    var l = $('#layar'); l.innerHTML = '<div class="layar-kartu">' + html + '</div>'; return l;
  },
  logo: function () { return '<div class="layar-logo">' + LOGO + '<span>SlipFlow</span></div>'; },
  splash: function () { this.tampil(this.logo() + '<div class="layar-muat"><i class="putar besar"></i><p>Menyiapkan data Anda…</p></div>'); },
  login: function (pesan) {
    var l = this.tampil(this.logo() + '<h1>Masuk ke SlipFlow</h1><p class="layar-sub">Catat keuangan banyak badan usaha dengan rapi, aman, dan siap cetak.</p>' +
      (pesan ? '<div class="layar-pesan">' + ikon('infoBulat', 16) + esc(pesan) + '</div>' : '') +
      '<button class="btn kuning besar penuh" id="btn-google"><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.2 5.6c4.2-3.9 7.1-9.6 7.1-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-2.9-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2 1.4-4.7 2.3-8.7 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>Masuk dengan Google</button>' +
      (DEMO ? '<div class="demo-pilih"><p>' + ikon('bintang', 16) + '<b>Mode Demo</b> — coba sebagai peran:</p><div class="demo-peran">' +
        [['budi.santoso@slipflow.id', 'Owner', 'perisai'], ['rina.kusuma@slipflow.id', 'Admin / Finance', 'aksesUser'], ['dimas.wijaya@slipflow.id', 'Manajer Unit', 'toko'], ['nadia.putri@slipflow.id', 'Viewer', 'mata']].map(function (x) {
          return '<button class="btn garis" data-demo="' + x[0] + '">' + ikon(x[2], 16) + x[1] + '</button>'; }).join('') + '</div><button class="tautan kecil" id="reset-demo">' + ikon('segarkan', 14) + 'Reset data demo</button></div>' :
        '<details class="darurat"><summary>Masuk dengan akses darurat</summary><form id="form-darurat" autocomplete="off"><label class="medan"><span>Nama pengguna</span><input id="d-user" value="darurat" autocomplete="username"></label><label class="medan"><span>Kata sandi darurat</span><input id="d-pass" type="password" autocomplete="current-password"></label><button class="btn mint penuh" type="submit">Masuk</button></form></details>') +
      '<div class="layar-garis"></div><p class="layar-aman">' + ikon('perisai', 16) + 'Akses aman untuk tim keuangan &amp; akuntan</p>');
    var gb = $('#btn-google', l);
    gb.onclick = function () { if (DEMO) return Layar.masukDemo('budi.santoso@slipflow.id', gb); Layar.masukGoogle(gb); };
    $$('[data-demo]', l).forEach(function (b) { b.onclick = function () { Layar.masukDemo(b.getAttribute('data-demo'), b); }; });
    var rd = $('#reset-demo', l); if (rd) rd.onclick = function () { DemoServer.reset(); UI.toast('Data demo dikembalikan ke awal.'); };
    var fd = $('#form-darurat', l);
    if (fd) fd.onsubmit = function (e) {
      e.preventDefault(); var b = fd.querySelector('button'); UI.sibukTombol(b, true, 'Memeriksa…');
      Sesi.masuk('auth.darurat', { user: $('#d-user').value, pass: $('#d-pass').value }).then(Layar.selesaiMasuk, function (er) { UI.sibukTombol(b, false); UI.galat(er); });
    };
    if (!DEMO) { muatKonfig(); muatGIS().catch(function () { }); API.hangatkan('login'); }
  },
  masukDemo: function (email, b) { UI.sibukTombol(b, true, 'Masuk…'); Sesi.masuk('auth.google', { credential: 'demo:' + email }).then(Layar.selesaiMasuk, function (er) { UI.sibukTombol(b, false); Layar.tolak(er); }); },
  masukGoogle: function (b) {
    muatKonfig().then(function (cfg) {
      if (!cfg.clientId) throw new ApiError('CONFIG', 'Login Google belum diaktifkan oleh Owner. Gunakan akses darurat lalu isi Google Client ID di Pengaturan › Sistem.');
      return muatGIS().then(function () {
        UI.sibukTombol(b, true, 'Menunggu Google…');
        var klien = google.accounts.oauth2.initTokenClient({ client_id: cfg.clientId, scope: 'openid email profile', prompt: 'select_account',
          callback: function (resp) {
            if (!resp || !resp.access_token) { UI.sibukTombol(b, false); return UI.toast('Login Google dibatalkan.', 'info'); }
            UI.sibukTombol(b, true, 'Memeriksa akun…');
            Sesi.masuk('auth.google', { credential: resp.access_token }).then(Layar.selesaiMasuk, function (er) { UI.sibukTombol(b, false); Layar.tolak(er); });
          },
          error_callback: function () { UI.sibukTombol(b, false); } });
        klien.requestAccessToken();
      });
    }).catch(function (er) { UI.sibukTombol(b, false); UI.galat(er); });
  },
  tolak: function (er) { if (er && er.code === 'AKSES_DITOLAK') Layar.ditolak(er.message); else UI.galat(er); },
  selesaiMasuk: function () { if (!location.hash || location.hash === '#') location.hash = '#/dashboard'; Router.tampilkan(); mulaiLatar(); },
  ditolak: function (pesan) {
    var l = this.tampil(this.logo() + '<div class="tolak-ikon">' + ikon('gembok', 34) + '</div><h1>Akses Ditolak</h1><p class="layar-sub">' + esc(pesan || 'Akses ditolak. Email Anda belum terdaftar.') + '</p><p class="layar-kecil">Minta Owner menambahkan email Anda di Pengaturan › Pengguna.</p><button class="btn mint besar penuh" id="btn-kembali">' + ikon('kembali', 18) + 'Kembali</button>');
    $('#btn-kembali', l).onclick = function () { Layar.login(); };
  },
  kwitansi: function (kode) {
    this.tampil(this.logo() + '<div class="layar-muat"><i class="putar besar"></i><p>Memeriksa keaslian kwitansi…</p></div>');
    var jalan = DEMO ? muatDemo() : Promise.resolve();
    jalan.then(function () { return API.panggil('kwitansi.cek', { kode: kode }); }).then(function (d) {
      Layar.tampil(Layar.logo() + (d.valid ?
        '<div class="cek-ok">' + ikon('cekBulat', 40) + '</div><h1>Kwitansi Asli</h1><p class="layar-sub">Kwitansi ini tercatat resmi di SlipFlow.</p><dl class="cek-dl"><dt>No. Kwitansi</dt><dd>' + esc(d.no) + '</dd><dt>Tanggal</dt><dd>' + esc(tglIndo(d.tanggal, true)) + '</dd><dt>Jumlah</dt><dd><b>' + rp(d.jumlah) + '</b></dd><dt>Badan Usaha</dt><dd>' + esc(d.bu) + '</dd><dt>Pihak</dt><dd>' + esc(d.lawan || '-') + '</dd><dt>Tagihan</dt><dd>' + d.n + ' tagihan</dd></dl>' :
        '<div class="tolak-ikon">' + ikon('silang', 34) + '</div><h1>Tidak Valid</h1><p class="layar-sub">' + esc(d.pesan) + '</p>') +
        '<a class="btn mint besar penuh" href="./">' + ikon('kembali', 18) + 'Buka SlipFlow</a>');
    }).catch(function (er) { Layar.tampil(Layar.logo() + UI.galatHal(er)); });
  }
};
function muatKonfig() {
  var k = 'sf_cfg';
  try { var c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && c.clientId && Date.now() - c.t < 864e5) return Promise.resolve(c); } catch (e) { }
  return API.panggil('auth.config', {}, { diam: true }).then(function (c) { c.t = Date.now(); try { localStorage.setItem(k, JSON.stringify(c)); } catch (e) { } return c; });
}

/* ---------------- 10. Prefetch, polling, PWA ---------------- */
var _latar = false;
function mulaiLatar() {
  if (_latar) return; _latar = true;
  // prefetch per peran saat idle: menu teratas
  setTimeout(function () {
    if (!BOOT) return;
    var daftar = [];
    MENU.filter(function (m) { return Shell.boleh(m.id); }).slice(0, 5).forEach(function (m) { var d = Halaman[m.id]; if (d && d.muat) daftar = daftar.concat(d.muat({})); });
    Data.prefetch(daftar);
  }, 800);
  // prefetch per niat (kursor/jari mendekati tautan menu)
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !BOOT) return;
      var h = a.getAttribute('href').slice(2), i = h.indexOf('?'), path = i >= 0 ? h.slice(0, i) : h, id = path.split('/')[0], d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niat[h] || 0) < 30000) return;
      niat[h] = Date.now(); Data.prefetch(d.muat(parseQS(i >= 0 ? h.slice(i + 1) : ''), decodeURIComponent(path.split('/')[1] || '')), true);
    }, { passive: true });
  });
  // polling adaptif: 2 menit saat aktif, 6 menit saat diam; hanya bila tab terlihat
  var aktifTerakhir = Date.now();
  ['pointerdown', 'keydown'].forEach(function (ev) { document.addEventListener(ev, function () { aktifTerakhir = Date.now(); }, { passive: true }); });
  (function cek() {
    var jedaMs = Date.now() - aktifTerakhir > 120000 ? 360000 : 120000;
    setTimeout(function () { if (document.visibilityState === 'visible' && BOOT) segarkanBoot(); cek(); }, jedaMs);
  })();
}
var Pasang = { evt: null };
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); Pasang.evt = e; var b = $('#btn-pasang'); if (b) b.hidden = false; });
function pasangApp() { if (!Pasang.evt) return UI.toast('Buka menu peramban › "Tambahkan ke Layar Utama" untuk memasang SlipFlow.', 'info'); Pasang.evt.prompt(); Pasang.evt.userChoice.then(function () { Pasang.evt = null; $('#btn-pasang').hidden = true; }); }

/* ---------------- 11. Mulai ---------------- */
var _demoMuat = null;
function muatDemo() {
  if (_demoMuat) return _demoMuat;
  _demoMuat = ['js/logika.js', 'js/logika-modul.js', 'js/demo.js'].reduce(function (p, src) {
    return p.then(function () { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src + '?v=' + VERSI_APP; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); });
  }, Promise.resolve());
  return _demoMuat;
}
function mulai() {
  Sesi.muat();
  $$('.logo-slot').forEach(function (el) { el.outerHTML = LOGO; });
  $('#btn-menu').innerHTML = ikon('menu', 24);
  $('#btn-keluar').innerHTML = ikon('keluar', 20) + '<span>Logout</span>';
  $('#btn-pasang').innerHTML = ikon('pasang', 20) + '<span>Pasang Aplikasi</span>';
  $('#luring').innerHTML = ikon('globe', 16) + 'Tidak terhubung ke server';
  $('#btn-menu').onclick = Shell.bukaLaci;
  $('#lapis-laci').onclick = Shell.tutupLaci;
  $('#btn-keluar').onclick = function () { UI.konfirmasi('Keluar dari SlipFlow?', 'Anda perlu masuk lagi untuk membuka data.', { label: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); };
  $('#btn-pasang').onclick = pasangApp;
  $('#avatar-hp').onclick = function () { location.hash = '#/pengaturan?tab=profil'; };
  window.addEventListener('hashchange', function () {
    var m = /#kwitansi=([^&]+)/.exec(location.hash); if (m) return Layar.kwitansi(decodeURIComponent(m[1]));
    Router.tampilkan();
  });
  window.addEventListener('beforeunload', function (e) { if (UI._tumpuk.some(function (m) { return m.kotor; })) { e.preventDefault(); e.returnValue = ''; } });
  var kw = /#kwitansi=([^&]+)/.exec(location.hash);
  if (kw) return Layar.kwitansi(decodeURIComponent(kw[1]));
  var siap = DEMO ? muatDemo() : Promise.resolve();
  siap.then(function () {
    if (!Sesi.token) return Layar.login();
    var lama = Sesi.bootTersimpan();
    if (lama) {                                                  // F5: 0 menunggu
      Sesi.terapkanBoot(lama); Data.pulihkanSesi(); Router.tampilkan(); mulaiLatar();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(lama)) Sesi.terapkanBoot(b); }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
    } else {
      Layar.splash();
      API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); Router.tampilkan(); mulaiLatar(); })
        .catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); else Layar.tampil(Layar.logo() + UI.galatHal(er)); });
    }
  }).catch(function (er) { Layar.tampil(Layar.logo() + UI.galatHal(er)); });
  API.hangatkan('app');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(function () { });
}
document.addEventListener('DOMContentLoaded', mulai);
