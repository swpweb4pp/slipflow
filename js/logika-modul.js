/* ===================================================================
 * SlipFlow — LOGIKA MODUL (murni) — SAMA PERSIS dengan backend/LogikaModul.gs
 * -------------------------------------------------------------------
 *  A. Notifikasi WA/Email (antrean)  — pola skill gas-notifikasi-wa-crm
 *  B. Tagihan & Pembayaran, Kwitansi QR — pola skill gas-tagihan-pembayaran
 *  C. Kontak (CRM) & Blast WA
 *  D. Laporan (data, ekspor, PDF + templat cetak)
 *  E. Sistem & Migrasi                — pola skill gas-migrasi-database
 * =================================================================== */
var CC = (typeof CC !== 'undefined' && CC) ? CC : {};

(function (CC) {
  'use strict';

  function pasang(H) {
    var T = H.T, aksi = H.aksi, galat = H.galat, wajib = H.wajib, teks = H.teks, angka = H.angka, fmtRp = H.fmtRp;
    function env() { return CC.env; }
    function db() { return CC.env.db; }

    /* =============================================================
     * A. NOTIFIKASI — kirim = tulis baris antrean (0 ms menunggu)
     * ============================================================= */
    CC.EVENT = {
      TRX_BESAR: { label: 'Transaksi besar dicatat', untuk: 'Owner & Admin', wa: true, email: true, subjek: 'Transaksi besar di {bu}',
        pesan: 'Halo {nama},\nAda {jenis} sebesar *{nominal}* di {bu} ({kategori}).\nNo. transaksi: {id}\nDicatat oleh: {oleh}\n— {app}' },
      ANGGARAN: { label: 'Anggaran kategori capai 80% / terlampaui', untuk: 'Owner & Admin', wa: true, email: true, subjek: 'Peringatan anggaran {kategori}',
        pesan: 'Halo {nama},\nPengeluaran kategori *{kategori}* bulan {periode} sudah *{persen}%* dari batas ({pakai} dari {batas}).\n— {app}' },
      BUKTI_MASUK: { label: 'Bukti bayar menunggu verifikasi', untuk: 'Owner & Admin', wa: true, email: false, subjek: 'Bukti bayar menunggu verifikasi',
        pesan: 'Halo {nama},\n{oleh} mengunggah bukti bayar *{jumlah}* untuk {jumlahTagihan} tagihan di {bu}. Mohon diverifikasi di menu Tagihan.\n— {app}' },
      BAYAR_STATUS: { label: 'Pembayaran diverifikasi / ditolak', untuk: 'Pencatat pembayaran', wa: true, email: true, subjek: 'Pembayaran {status}',
        pesan: 'Halo {nama},\nPembayaran *{jumlah}* ({grup}) telah *{status}*.{catatan}\n— {app}' },
      JATUH_TEMPO: { label: 'Pengingat jatuh tempo (H-3 & H-0)', untuk: 'Owner, Admin & Manajer', wa: true, email: true, subjek: 'Tagihan {kapan}',
        pesan: 'Halo {nama},\nAda {jumlahTagihan} tagihan yang {kapan}:\n{daftar}\n— {app}' },
      PIUTANG_KONTAK: { label: 'Pengingat piutang ke pelanggan', untuk: 'Kontak pelanggan', wa: false, email: false, subjek: 'Pengingat pembayaran — {bu}',
        pesan: 'Yth. {nama},\nKami mengingatkan tagihan sebesar *{nominal}* (No. {nota}) dari {bu} yang jatuh tempo {jatuhTempo}. Mohon abaikan bila sudah membayar. Terima kasih.' },
      KWITANSI_KONTAK: { label: 'Konfirmasi lunas ke pelanggan', untuk: 'Kontak pelanggan', wa: false, email: false, subjek: 'Pembayaran diterima — {bu}',
        pesan: 'Yth. {nama},\nPembayaran sebesar *{jumlah}* telah kami terima. No. kwitansi: {kwitansi}. Terima kasih.\n— {bu}' },
      PERIODE: { label: 'Periode dikunci / dibuka', untuk: 'Owner & Admin', wa: false, email: true, subjek: 'Periode {periode} {aksi}',
        pesan: 'Halo {nama},\nPeriode {periode} untuk {bu} telah {aksi} oleh {oleh}. {alasan}\n— {app}' }
    };
    function matriks() {
      var o = {}; try { o = JSON.parse(H.setelan('NOTIF_MATRIKS') || '{}') || {}; } catch (e) { o = {}; }
      var m = {};
      Object.keys(CC.EVENT).forEach(function (k) {
        var d = CC.EVENT[k], x = o[k] || {};
        m[k] = { label: d.label, untuk: d.untuk, wa: x.wa === undefined ? d.wa : !!x.wa, email: x.email === undefined ? d.email : !!x.email,
          subjek: x.subjek || d.subjek, pesan: x.pesan || d.pesan, asli: x.pesan ? false : true };
      });
      return m;
    }
    function barisAntre(kanal, tujuan, nama, subjek, pesan, ev, ref, blast) {
      return { ID: 'ANT-' + H.uid(10), Kanal: kanal, Tujuan: tujuan, Nama_Penerima: nama || '', Subjek: subjek || '', Pesan: pesan, Event: ev,
        ID_Ref: ref || '', ID_Blast: blast || '', Status: 'Antri', Percobaan: 0, Respon: '', Dibuat_Pada: H.sekarang(), Dikirim_Pada: '' };
    }
    /** Dipanggil DI DALAM kunci. daftar: [{nama, hp, email, vars, ref}] */
    CC.kirimNotif = function (event, daftar) {
      try {
        var m = matriks()[event]; if (!m || !daftar || !daftar.length) return 0;
        var waOn = H.setelan('NOTIF_WA_AKTIF') === 'ya' && m.wa, emOn = H.setelan('NOTIF_EMAIL_AKTIF') === 'ya' && m.email;
        if (!waOn && !emOn) return 0;
        var dasar = { app: H.setelan('NAMA_APP'), link: H.setelan('APP_URL') }, rows = [], sudah = {};
        daftar.forEach(function (d) {
          var v = {}, k; for (k in dasar) v[k] = dasar[k]; v.nama = d.nama || 'Bapak/Ibu'; for (k in (d.vars || {})) v[k] = d.vars[k];
          if (waOn && H.hpValid(d.hp) && !sudah['wa' + H.hp62(d.hp)]) { sudah['wa' + H.hp62(d.hp)] = 1; rows.push(barisAntre('WA', H.hp62(d.hp), d.nama, '', H.isi(m.pesan, v), event, d.ref)); }
          if (emOn && H.emailValid(d.email) && !sudah['em' + d.email]) { sudah['em' + d.email] = 1; rows.push(barisAntre('EMAIL', String(d.email).trim(), d.nama, H.isi(m.subjek, v), H.isi(m.pesan, v), event, d.ref)); }
        });
        if (!rows.length) return 0;
        db().append(T.ANTRI, rows); env().antreanBaru(rows.length);
        return rows.length;
      } catch (e) { if (typeof console !== 'undefined') console.error('kirimNotif', e); return 0; }
    };
    function sudahIngat(k) { return db().all(T.INGAT).some(function (r) { return r.Kunci === k; }); }
    function catatIngat(k, jenis, trx) { db().append(T.INGAT, [{ ID: 'ING-' + H.uid(8), Kunci: k, Jenis: jenis, ID_Transaksi: trx || '', Tanggal: H.sekarang() }]); }
    function kontakNama(nama) {
      var n = String(nama || '').trim().toLowerCase(); if (!n) return null;
      var hasil = null; db().all(T.KONTAK).some(function (k) { if (k.Status !== 'arsip' && String(k.Nama).trim().toLowerCase() === n) { hasil = k; return true; } return false; });
      return hasil;
    }
    function bolehKontak(k) { return k && String(k.Opt_Out).toUpperCase() !== 'YA'; }

    /** Cek batas anggaran setelah transaksi keluar. Dipanggil DI DALAM kunci. */
    CC.cekAnggaran = function (katId, ym) {
      var katM = H.peta(T.KAT), k = katM[katId]; if (!k) return;
      [k, katM[k.Induk_ID]].forEach(function (kk) {
        if (!kk || !(angka(kk.Batas_Anggaran) > 0)) return;
        var b = angka(kk.Batas_Anggaran), total = 0;
        H.dalam(H.semuaTrx(), ym + '-01', H.akhirBulan(ym)).forEach(function (r) {
          var rk = katM[r.ID_Kategori];
          if (r.Jenis === 'keluar' && (r.ID_Kategori === kk.ID || (rk && rk.Induk_ID === kk.ID))) total += angka(r.Nominal);
        });
        var persen = Math.round(total / b * 100), level = persen >= 100 ? 100 : (persen >= 80 ? 80 : 0);
        if (!level) return;
        var kunci = 'ANG' + level + '|' + kk.ID + '|' + ym;
        if (sudahIngat(kunci)) return;
        catatIngat(kunci, 'ANGGARAN', '');
        CC.kirimNotif('ANGGARAN', H.penerima(null, H.PENGELOLA).map(function (x) {
          return { nama: x.nama, hp: x.hp, email: x.email, ref: kk.ID, vars: { kategori: kk.Nama, periode: H.namaBulan(ym), persen: persen, pakai: fmtRp(total), batas: fmtRp(b) } };
        }));
      });
    };

    /** Pengingat jatuh tempo H-3 & H-0 (pemicu harian / tombol Owner). */
    CC.pengingatHarian = function () {
      if (H.setelan('PENGINGAT_AKTIF') !== 'ya') return { tagihan: 0, pesan: 0, info: 'Pengingat sedang dinonaktifkan.' };
      return env().lock(function () {
        var t0 = H.hariIni(), h3 = H.tambahHari(t0, 3), buM = H.peta(T.BU), grup = {}, nTagihan = 0, nPesan = 0;
        H.semuaTrx().forEach(function (r) {
          var jt = String(r.Jatuh_Tempo || '').slice(0, 10);
          if (H.sb(r) === 'lunas' || (jt !== t0 && jt !== h3)) return;
          var kunci = (jt === t0 ? 'H0|' : 'H3|') + r.ID;
          if (sudahIngat(kunci)) return;
          catatIngat(kunci, jt === t0 ? 'H0' : 'H3', r.ID); nTagihan++;
          var kapan = jt === t0 ? 'jatuh tempo HARI INI' : 'jatuh tempo 3 hari lagi (' + H.tglIndo(jt) + ')';
          H.penerima(r.ID_Badan_Usaha, H.PENCATAT).forEach(function (p) {
            var key = (p.email || p.hp) + '|' + kapan; (grup[key] = grup[key] || { p: p, kapan: kapan, rows: [] }).rows.push(r);
          });
          if (r.Jenis === 'masuk') {
            var k = kontakNama(r.Lawan_Transaksi);
            if (bolehKontak(k)) nPesan += CC.kirimNotif('PIUTANG_KONTAK', [{ nama: k.Nama, hp: k.No_WA, email: k.Email, ref: k.ID,
              vars: { nominal: fmtRp(r.Nominal), nota: r.No_Nota || r.ID, bu: (buM[r.ID_Badan_Usaha] || {}).Nama || '', jatuhTempo: H.tglIndo(jt, true) } }]);
          }
        });
        Object.keys(grup).forEach(function (key) {
          var g = grup[key];
          nPesan += CC.kirimNotif('JATUH_TEMPO', [{ nama: g.p.nama, hp: g.p.hp, email: g.p.email, vars: { jumlahTagihan: g.rows.length, kapan: g.kapan,
            daftar: g.rows.slice(0, 12).map(function (r) { return '• ' + (r.Jenis === 'keluar' ? 'Hutang ke ' : 'Piutang dari ') + (r.Lawan_Transaksi || r.ID) + ' ' + fmtRp(r.Nominal) + ' (' + ((buM[r.ID_Badan_Usaha] || {}).Nama || '') + ')'; }).join('\n') } }]);
        });
        return { tagihan: nTagihan, pesan: nPesan };
      });
    };

    aksi('notif.pengaturan', { roles: ['owner'] }, function () {
      var tok = env().prop('FONNTE_TOKEN') || '', ringkas = { Antri: 0, Terkirim: 0, Gagal: 0, Batal: 0 };
      db().all(T.ANTRI).forEach(function (r) { if (ringkas[r.Status] !== undefined) ringkas[r.Status]++; });
      return {
        waAktif: H.setelan('NOTIF_WA_AKTIF') === 'ya', emailAktif: H.setelan('NOTIF_EMAIL_AKTIF') === 'ya', pengingat: H.setelan('PENGINGAT_AKTIF') === 'ya',
        tokenAda: !!tok, tokenSamar: tok ? (tok.length <= 8 ? '••••••' : tok.slice(0, 4) + '••••••' + tok.slice(-3)) : '',
        batasBesar: angka(H.setelan('BATAS_TRANSAKSI_BESAR')), appUrl: H.setelan('APP_URL'), matriks: matriks(),
        kuotaEmail: env().kuotaEmail ? env().kuotaEmail() : null, antrean: ringkas
      };
    });
    aksi('notif.simpan', { roles: ['owner'], tulis: true }, function (ctx, p) {
      var m = {}, def = CC.EVENT;
      Object.keys(def).forEach(function (k) {
        var x = (p.matriks || {})[k]; if (!x) return;
        var o = {}; if (!!x.wa !== def[k].wa) o.wa = !!x.wa; if (!!x.email !== def[k].email) o.email = !!x.email;
        var ps = teks(x.pesan, 1500); if (ps && ps !== def[k].pesan) o.pesan = ps;
        if (Object.keys(o).length) m[k] = o;
      });
      var url = teks(p.appUrl, 200);
      wajib(!url || /^https:\/\//.test(url), 'Alamat aplikasi harus diawali https://', 'appUrl');
      return env().lock(function () {
        H.simpanSetelan('NOTIF_WA_AKTIF', p.waAktif ? 'ya' : 'tidak');
        H.simpanSetelan('NOTIF_EMAIL_AKTIF', p.emailAktif ? 'ya' : 'tidak');
        H.simpanSetelan('PENGINGAT_AKTIF', p.pengingat ? 'ya' : 'tidak');
        H.simpanSetelan('NOTIF_MATRIKS', JSON.stringify(m));
        H.simpanSetelan('BATAS_TRANSAKSI_BESAR', String(Math.max(0, Math.round(angka(p.batasBesar)))));
        H.simpanSetelan('APP_URL', url);
        H.audit(ctx.u, 'ubah', 'Pengaturan', 'Pengaturan notifikasi diperbarui (WA ' + (p.waAktif ? 'aktif' : 'mati') + ', email ' + (p.emailAktif ? 'aktif' : 'mati') + ')');
        return true;
      });
    });
    aksi('notif.token', { roles: ['owner'], tulis: true }, function (ctx, p) {
      var t = String(p.token || '').trim();
      if (!t) return { berubah: false };                       // kosong = tidak berubah (R5)
      wajib(t === '__HAPUS__' || /^[A-Za-z0-9!@#$%^&*_+\-=.]{8,80}$/.test(t), 'Format token tidak valid.', 'token');
      return env().lock(function () {
        if (t === '__HAPUS__') env().delProp('FONNTE_TOKEN'); else env().setProp('FONNTE_TOKEN', t);
        H.audit(ctx.u, 'ubah', 'FONNTE_TOKEN', t === '__HAPUS__' ? 'Token WhatsApp dihapus' : 'Token WhatsApp diperbarui');   // nilai token TIDAK dicatat (R6)
        return { berubah: true };
      });
    });
    aksi('notif.uji', { roles: ['owner'], tulis: true }, function (ctx, p) {
      var kanal = p.kanal === 'EMAIL' ? 'EMAIL' : 'WA', tujuan = teks(p.tujuan, 120);
      if (kanal === 'WA') { wajib(H.hpValid(tujuan), 'Nomor WhatsApp tidak valid.', 'tujuan'); wajib(env().prop('FONNTE_TOKEN'), 'Isi token Fonnte lebih dulu.', 'token'); }
      else wajib(H.emailValid(tujuan), 'Email tidak valid.', 'tujuan');
      return env().lock(function () {
        var pesan = 'Halo! Ini pesan uji dari ' + H.setelan('NAMA_APP') + '. Jika pesan ini sampai, notifikasi sudah siap dipakai. (' + H.sekarang() + ')';
        db().append(T.ANTRI, [barisAntre(kanal, kanal === 'WA' ? H.hp62(tujuan) : tujuan, ctx.u.nama, 'Uji notifikasi ' + H.setelan('NAMA_APP'), pesan, 'UJI', '')]);
        env().antreanBaru(1);
        return { antre: 1 };
      });
    });
    aksi('notif.antrean', { roles: ['owner'] }, function (ctx, p) {
      var st = teks(p.status, 20), rows = db().all(T.ANTRI).filter(function (r) { return r.ID && (!st || r.Status === st); });
      var hal = Math.max(1, +p.hal || 1), per = 20; rows = rows.slice().reverse();
      return { total: rows.length, hal: hal, per: per, rows: rows.slice((hal - 1) * per, hal * per).map(function (r) {
        return { id: r.ID, kanal: r.Kanal, tujuan: r.Kanal === 'WA' ? String(r.Tujuan).replace(/^(\d{4})\d+(\d{3})$/, '$1•••$2') : r.Tujuan, nama: r.Nama_Penerima,
          event: r.Event, status: r.Status, coba: angka(r.Percobaan), respon: teks(r.Respon, 160), dibuat: r.Dibuat_Pada, dikirim: r.Dikirim_Pada, pesan: teks(r.Pesan, 240) };
      }) };
    });
    aksi('notif.kuras', { roles: H.SEMUA }, function () { return env().prosesAntrean ? env().prosesAntrean(12) : null; });
    aksi('notif.pengingat', { roles: ['owner'], tulis: true }, function () { return CC.pengingatHarian(); });

    /* =============================================================
     * B. TAGIHAN & PEMBAYARAN
     *    Hutang  = transaksi KELUAR yang belum lunas
     *    Piutang = transaksi MASUK yang belum lunas
     *    1 bukti bisa melunasi banyak tagihan (Grup_Bayar), verifikasi semua-atau-tidak
     * ============================================================= */
    function nomorKwitansi(tgl) {
      var y = String(tgl || H.hariIni()).slice(0, 4);
      return H.nextId('KW-' + y + '-', 6, db().all(T.BAYAR).map(function (x) { return x.No_Kwitansi; }));
    }
    function vmGrup(rows, c) {
      var g = rows[0], jml = 0, items = [];
      rows.forEach(function (b) {
        jml += angka(b.Jumlah);
        var r = db().get(T.TRX, b.ID_Transaksi) || {};
        items.push({ id: r.ID || b.ID_Transaksi, lawan: r.Lawan_Transaksi || '', jenis: r.Jenis || '', nominal: angka(r.Nominal), nota: r.No_Nota || '', kat: H.katNama(c.kat, r.ID_Kategori) });
      });
      return { grup: g.Grup_Bayar, tgl: g.Tanggal, metode: g.Metode, noRef: g.No_Referensi || '', bukti: g.ID_Bukti || '', status: g.Status, kw: g.No_Kwitansi || '',
        bu: g.ID_Badan_Usaha, buNama: (c.bu[g.ID_Badan_Usaha] || {}).Nama || g.ID_Badan_Usaha, oleh: g.Dicatat_Oleh, pada: g.Dicatat_Pada, jumlah: jml,
        catatan: rows.map(function (x) { return x.Catatan; }).filter(String).join(' · '), items: items };
    }
    aksi('tagihan.list', { roles: H.SEMUA }, function (ctx, p) {
      var u = ctx.u, t0 = H.hariIni(), bu = teks(p.bu, 20), q = teks(p.q, 80).toLowerCase(), tab = ['hutang', 'piutang', 'verifikasi', 'riwayat'].indexOf(p.tab) >= 0 ? p.tab : 'hutang';
      var c = { bu: H.peta(T.BU), kat: H.peta(T.KAT), pk: H.petaKunci() };
      var belum = H.trxAkses(u, bu).filter(function (r) { return H.sb(r) !== 'lunas'; });
      var ring = { hutang: 0, nHutang: 0, piutang: 0, nPiutang: 0, tempo: 0, nTempo: 0, telat: 0, verif: 0 };
      belum.forEach(function (r) {
        var n = angka(r.Nominal), jt = String(r.Jatuh_Tempo || '').slice(0, 10);
        if (r.Jenis === 'keluar') { ring.hutang += n; ring.nHutang++; } else { ring.piutang += n; ring.nPiutang++; }
        if (jt && jt <= H.tambahHari(t0, 7)) { ring.tempo += n; ring.nTempo++; } if (jt && jt < t0) ring.telat++;
      });
      var grupMenunggu = {}, grupRiwayat = {};
      db().all(T.BAYAR).forEach(function (b) {
        if (!b.Grup_Bayar || !H.bolehBU(u, b.ID_Badan_Usaha) || (bu && b.ID_Badan_Usaha !== bu)) return;
        var tujuan = b.Status === 'Menunggu' ? grupMenunggu : grupRiwayat;
        (tujuan[b.Grup_Bayar] = tujuan[b.Grup_Bayar] || []).push(b);
      });
      ring.verif = Object.keys(grupMenunggu).length;
      var out = { tab: tab, ringkas: ring, hariIni: t0, rows: [], grup: [] };
      if (tab === 'verifikasi' || tab === 'riwayat') {
        var src = tab === 'verifikasi' ? grupMenunggu : grupRiwayat;
        out.grup = Object.keys(src).map(function (k) { return vmGrup(src[k], c); })
          .filter(function (g) { return !q || [g.grup, g.kw, g.noRef, g.metode, g.buNama].concat(g.items.map(function (i) { return i.lawan + ' ' + i.id; })).join(' ').toLowerCase().indexOf(q) >= 0; })
          .sort(function (a, b) { return String(b.pada) < String(a.pada) ? -1 : 1; }).slice(0, tab === 'riwayat' ? 60 : 200);
      } else {
        var rows = belum.filter(function (r) { return (tab === 'hutang' ? r.Jenis === 'keluar' : r.Jenis === 'masuk') && H.cariCocok(r, q, c); });
        rows.sort(function (a, b) { var x = String(a.Jatuh_Tempo || '9999-99-99'), y = String(b.Jatuh_Tempo || '9999-99-99'); return x < y ? -1 : x > y ? 1 : (String(a.Tanggal) < String(b.Tanggal) ? -1 : 1); });
        rows = rows.slice(0, 200);
        c.items = H.petaItem(rows.map(function (r) { return r.ID; }));
        out.rows = rows.map(function (r) { var v = H.vmTrx(r, c); v.hari = v.jt ? H.selisihHari(t0, v.jt) : null; return v; });
      }
      return out;
    });

    aksi('tagihan.bayar', { roles: H.PENCATAT, tulis: true }, function (ctx, p) {
      var u = ctx.u, ids = (p.ids || []).map(function (x) { return teks(x, 40); }).filter(String).slice(0, 50);
      var tgl = teks(p.tanggal, 10), metode = teks(p.metode, 40), jumlah = Math.round(angka(p.jumlah)), noRef = teks(p.noRef, 80), catatan = teks(p.catatan, 300);
      wajib(ids.length, 'Pilih minimal satu tagihan.');
      wajib(H.validTgl(tgl) && tgl <= H.tambahHari(H.hariIni(), 1), 'Tanggal bayar tidak valid.', 'tanggal');
      wajib(metode, 'Pilih metode bayar.', 'metode');
      var pra = ids.map(function (id) { return db().get(T.TRX, id); });
      wajib(pra.every(Boolean), 'Ada tagihan yang tidak ditemukan.');
      var bu = pra[0].ID_Badan_Usaha;
      wajib(pra.every(function (r) { return r.ID_Badan_Usaha === bu; }), 'Satu bukti bayar hanya untuk tagihan dari badan usaha yang sama.');
      if (!H.bolehBU(u, bu)) throw galat('FORBIDDEN', 'Anda tidak punya akses ke badan usaha ini.');
      var langsung = H.PENGELOLA.indexOf(u.peran) >= 0;
      wajib(langsung || (p.bukti && p.bukti.data), 'Unggah foto bukti bayar agar bisa diverifikasi Admin.', 'bukti');
      var unggah = null;
      if (p.bukti && p.bukti.data) { H.cekBerkas(p.bukti, 5); unggah = env().simpanBerkas({ nama: 'Bukti_' + ids[0] + '_' + teks(p.bukti.nama, 60), mime: p.bukti.mime, data: p.bukti.data, jenis: 'Bukti', bu: bu }); }
      try {
        return env().lock(function () {
          var pk = H.petaKunci(), rows = ids.map(function (id) { return db().get(T.TRX, id); }), total = 0;
          rows.forEach(function (r) {
            if (!r || r.Status === 'dihapus') throw galat('NOT_FOUND', 'Ada tagihan yang sudah dihapus.');
            if (H.sb(r) !== 'menunggu') throw galat('VALIDATION', 'Tagihan ' + r.ID + ' sudah ' + (H.sb(r) === 'lunas' ? 'lunas' : 'menunggu verifikasi') + '.');
            if (H.terkunci(pk, r.ID_Badan_Usaha, r.Tanggal)) throw galat('LOCKED', 'Tagihan ' + r.ID + ' berada di periode yang sudah dikunci.');
            total += angka(r.Nominal);
          });
          var dibayar = jumlah || total;
          wajib(dibayar >= total, 'Jumlah bayar (' + fmtRp(dibayar) + ') kurang dari total tagihan (' + fmtRp(total) + '). Untuk pembayaran sebagian, bayar per tagihan.', 'jumlah');
          var lebih = dibayar - total, now = H.sekarang(), hari = now.slice(0, 10).replace(/-/g, ''), semuaId = db().all(T.BAYAR).map(function (x) { return x.ID; });
          rows.sort(function (a, b) { return String(a.Jatuh_Tempo || '9999') < String(b.Jatuh_Tempo || '9999') ? -1 : 1; });   // kelebihan → tagihan jatuh tempo terakhir
          var grup = '', kw = langsung ? nomorKwitansi(tgl) : '';
          rows.forEach(function (r, i) {
            var pid = H.nextId('PBY-' + hari + '-', 3, semuaId); semuaId.push(pid); if (!grup) grup = pid;
            var akhir = i === rows.length - 1;
            db().insert(T.BAYAR, [{ ID: pid, ID_Transaksi: r.ID, Grup_Bayar: grup, ID_Badan_Usaha: bu, Jumlah: angka(r.Nominal) + (akhir ? lebih : 0), Metode: metode,
              No_Referensi: noRef, Tanggal: tgl, ID_Bukti: unggah ? unggah.id : '', Link_Bukti: unggah ? unggah.url : '', Status: langsung ? 'Terverifikasi' : 'Menunggu',
              Dicatat_Oleh: u.email, Dicatat_Pada: now, Diverifikasi_Oleh: langsung ? u.email : '', Diverifikasi_Pada: langsung ? now : '', No_Kwitansi: kw,
              Catatan: catatan + (akhir && lebih ? (catatan ? ' · ' : '') + 'Kelebihan bayar ' + fmtRp(lebih) : '') }]);
            db().update(T.TRX, r.ID, langsung ? { Status_Bayar: 'lunas', Tanggal_Lunas: tgl, Diubah_Oleh: u.email, Diubah_Pada: now } : { Status_Bayar: 'verifikasi', Diubah_Oleh: u.email, Diubah_Pada: now });
            H.audit(u, 'bayar', r.ID, (langsung ? 'Pembayaran dicatat & diverifikasi' : 'Bukti bayar diunggah, menunggu verifikasi') + ' · ' + fmtRp(r.Nominal) + ' · ' + metode + ' · grup ' + grup);
          });
          var b = db().get(T.BU, bu) || {};
          if (!langsung) CC.kirimNotif('BUKTI_MASUK', H.penerima(bu, H.PENGELOLA).map(function (x) {
            return { nama: x.nama, hp: x.hp, email: x.email, ref: grup, vars: { oleh: u.nama, jumlah: fmtRp(dibayar), jumlahTagihan: rows.length, bu: b.Nama } };
          }));
          else if (rows[0].Jenis === 'masuk') {
            var k = kontakNama(rows[0].Lawan_Transaksi);
            if (bolehKontak(k)) CC.kirimNotif('KWITANSI_KONTAK', [{ nama: k.Nama, hp: k.No_WA, email: k.Email, ref: k.ID, vars: { jumlah: fmtRp(dibayar), kwitansi: kw, bu: b.Nama } }]);
          }
          return { grup: grup, kwitansi: kw, status: langsung ? 'Terverifikasi' : 'Menunggu', total: total, dibayar: dibayar, lebih: lebih };
        });
      } catch (e) { if (unggah) { try { env().hapusBerkas(unggah.id); } catch (x) { } } throw e; }
    });

    aksi('tagihan.verifikasi', { roles: H.PENGELOLA, tulis: true }, function (ctx, p) {
      var u = ctx.u, grup = teks(p.grup, 40), setuju = !!p.setuju, catatan = teks(p.catatan, 300);
      wajib(setuju || catatan.length >= 3, 'Tulis alasan penolakan.', 'catatan');
      return env().lock(function () {
        var rows = db().all(T.BAYAR).filter(function (x) { return x.Grup_Bayar === grup; });
        wajib(rows.length, 'Pembayaran tidak ditemukan.');
        wajib(rows.every(function (x) { return x.Status === 'Menunggu'; }), 'Pembayaran ini sudah diproses sebelumnya.');
        if (!H.bolehBU(u, rows[0].ID_Badan_Usaha)) throw galat('FORBIDDEN', 'Anda tidak punya akses ke badan usaha ini.');
        var now = H.sekarang(), kw = setuju ? nomorKwitansi(rows[0].Tanggal) : '', total = 0;
        rows.forEach(function (x) {
          total += angka(x.Jumlah);
          db().update(T.BAYAR, x.ID, { Status: setuju ? 'Terverifikasi' : 'Ditolak', Diverifikasi_Oleh: u.email, Diverifikasi_Pada: now, No_Kwitansi: kw,
            Catatan: catatan ? ((x.Catatan ? x.Catatan + ' · ' : '') + (setuju ? '' : 'Ditolak: ') + catatan) : x.Catatan });
          var r = db().get(T.TRX, x.ID_Transaksi);
          if (r) db().update(T.TRX, r.ID, setuju ? { Status_Bayar: 'lunas', Tanggal_Lunas: x.Tanggal, Diubah_Oleh: u.email, Diubah_Pada: now } : { Status_Bayar: 'menunggu', Diubah_Oleh: u.email, Diubah_Pada: now });
          H.audit(u, 'verifikasi', x.ID_Transaksi, (setuju ? 'Pembayaran disetujui · kwitansi ' + kw : 'Pembayaran ditolak · ' + catatan) + ' · grup ' + grup);
        });
        var pencatat = db().get(T.USER, rows[0].Dicatat_Oleh), b = db().get(T.BU, rows[0].ID_Badan_Usaha) || {};
        if (pencatat && pencatat.Email !== u.email) CC.kirimNotif('BAYAR_STATUS', [{ nama: pencatat.Nama, hp: pencatat.No_WA, email: pencatat.Email, ref: grup,
          vars: { jumlah: fmtRp(total), grup: grup, status: setuju ? 'DISETUJUI' : 'DITOLAK', catatan: setuju ? ' No. kwitansi: ' + kw + '.' : ' Alasan: ' + catatan } }]);
        if (setuju) {
          var t1 = db().get(T.TRX, rows[0].ID_Transaksi) || {};
          if (t1.Jenis === 'masuk') { var k = kontakNama(t1.Lawan_Transaksi); if (bolehKontak(k)) CC.kirimNotif('KWITANSI_KONTAK', [{ nama: k.Nama, hp: k.No_WA, email: k.Email, ref: k.ID, vars: { jumlah: fmtRp(total), kwitansi: kw, bu: b.Nama } }]); }
        }
        return { grup: grup, kwitansi: kw, status: setuju ? 'Terverifikasi' : 'Ditolak' };
      });
    });

    aksi('tagihan.kwitansi', { roles: H.SEMUA }, function (ctx, p) {
      var u = ctx.u, grup = teks(p.grup, 40), rows = db().all(T.BAYAR).filter(function (x) { return x.Grup_Bayar === grup; });
      wajib(rows.length, 'Pembayaran tidak ditemukan.');
      if (!H.bolehBU(u, rows[0].ID_Badan_Usaha)) throw galat('FORBIDDEN', 'Anda tidak punya akses ke kwitansi ini.');
      wajib(rows[0].Status === 'Terverifikasi' && rows[0].No_Kwitansi, 'Kwitansi terbit setelah pembayaran diverifikasi.');
      var c = { bu: H.peta(T.BU), kat: H.peta(T.KAT) }, g = vmGrup(rows, c), b = c.bu[rows[0].ID_Badan_Usaha] || {}, no = rows[0].No_Kwitansi;
      g.no = no; g.kode = no + '.' + env().hmac(no, 'QR').slice(0, 16);
      g.buInfo = { nama: b.Nama || '', alamat: b.Alamat || '', telepon: b.Telepon || '', npwp: b.NPWP || '' };
      g.verifOleh = rows[0].Diverifikasi_Oleh; g.verifPada = rows[0].Diverifikasi_Pada; g.app = H.setelan('NAMA_APP');
      return g;
    });

    aksi('kwitansi.cek', { publik: true }, function (ctx, p) {
      var kode = teks(p.kode, 100), i = kode.lastIndexOf('.'), no = i > 0 ? kode.slice(0, i) : '', sig = kode.slice(i + 1);
      if (!no || !H.samaAman(env().hmac(no, 'QR').slice(0, 16), sig)) return { valid: false, pesan: 'Kode verifikasi tidak cocok. Kwitansi ini kemungkinan bukan dari SlipFlow.' };
      var rows = db().all(T.BAYAR).filter(function (x) { return x.No_Kwitansi === no && x.Status === 'Terverifikasi'; });
      if (!rows.length) return { valid: false, pesan: 'Kwitansi tidak ditemukan atau sudah dibatalkan.' };
      var b = db().get(T.BU, rows[0].ID_Badan_Usaha) || {}, t = db().get(T.TRX, rows[0].ID_Transaksi) || {};
      var samar = String(t.Lawan_Transaksi || '').split(/\s+/).filter(String).map(function (w) { return w.charAt(0) + '***'; }).join(' ');
      return { valid: true, no: no, tanggal: rows[0].Tanggal, jumlah: rows.reduce(function (s, x) { return s + angka(x.Jumlah); }, 0), bu: b.Nama || '', lawan: samar, n: rows.length };
    });

    /* =============================================================
     * C. KONTAK (CRM) & BLAST WA
     * ============================================================= */
    function vmKontak(k, st) {
      var s = st[String(k.Nama || '').trim().toLowerCase()] || { n: 0, total: 0, piutang: 0, hutang: 0, terakhir: '' };
      return { id: k.ID, nama: k.Nama, jenis: k.Jenis || 'Lainnya', wa: k.No_WA || '', email: k.Email || '', tag: String(k.Tag || '').split(',').map(function (x) { return x.trim(); }).filter(String),
        statusWA: k.Status_WA || '', cekPada: k.Cek_WA_Pada || '', optOut: String(k.Opt_Out).toUpperCase() === 'YA', catatan: k.Catatan || '',
        pesan: angka(k.Jumlah_Pesan), terakhirKontak: k.Terakhir_Dihubungi || '', sumber: k.Sumber || '', status: k.Status || 'aktif',
        n: s.n, total: s.total, piutang: s.piutang, hutang: s.hutang, terakhirTrx: s.terakhir };
    }
    function statKontak(u) {
      var st = {};
      H.trxAkses(u).forEach(function (r) {
        var k = String(r.Lawan_Transaksi || '').trim().toLowerCase(); if (!k) return;
        var s = st[k] = st[k] || { n: 0, total: 0, piutang: 0, hutang: 0, terakhir: '', masuk: 0, keluar: 0 };
        s.n++; s.total += angka(r.Nominal); s[r.Jenis === 'masuk' ? 'masuk' : 'keluar']++;
        if (H.sb(r) !== 'lunas') s[r.Jenis === 'masuk' ? 'piutang' : 'hutang'] += angka(r.Nominal);
        if (String(r.Tanggal) > s.terakhir) s.terakhir = String(r.Tanggal).slice(0, 10);
      });
      return st;
    }
    aksi('kontak.list', { roles: H.PENGELOLA }, function (ctx, p) {
      var q = teks(p.q, 80).toLowerCase(), jenis = teks(p.jenis, 20), tag = teks(p.tag, 40).toLowerCase(), st = statKontak(ctx.u), tags = {};
      var hitung = { semua: 0, Pelanggan: 0, Pemasok: 0, Lainnya: 0 };
      var rows = db().all(T.KONTAK).filter(function (k) { return k.ID && k.Status !== 'arsip'; }).map(function (k) { return vmKontak(k, st); }).filter(function (k) {
        k.tag.forEach(function (t) { tags[t] = 1; });
        hitung.semua++; hitung[k.jenis] = (hitung[k.jenis] || 0) + 1;
        if (jenis && k.jenis !== jenis) return false;
        if (tag && k.tag.map(function (t) { return t.toLowerCase(); }).indexOf(tag) < 0) return false;
        return !q || [k.nama, k.wa, k.email, k.tag.join(' '), k.catatan].join(' ').toLowerCase().indexOf(q) >= 0;
      }).sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama)); });
      var kenal = {}; db().all(T.KONTAK).forEach(function (k) { kenal[String(k.Nama || '').trim().toLowerCase()] = 1; });
      return { rows: rows, tags: Object.keys(tags).sort(), hitung: hitung, belumSinkron: Object.keys(st).filter(function (k) { return !kenal[k]; }).length };
    });
    aksi('kontak.simpan', { roles: H.PENGELOLA, tulis: true }, function (ctx, p) {
      var u = ctx.u, id = teks(p.id, 20);
      var d = { Nama: teks(p.nama, 120), Jenis: ['Pelanggan', 'Pemasok', 'Lainnya'].indexOf(p.jenis) >= 0 ? p.jenis : 'Lainnya', No_WA: H.hp08(p.wa), Email: teks(p.email, 120).toLowerCase(),
        Tag: (p.tag || []).map(function (t) { return teks(t, 30).replace(/,/g, ''); }).filter(String).slice(0, 10).join(','), Opt_Out: p.optOut ? 'YA' : '', Catatan: teks(p.catatan, 500) };
      wajib(d.Nama.length >= 2, 'Nama kontak wajib diisi.', 'nama');
      wajib(!p.wa || H.hpValid(p.wa), 'Nomor WhatsApp tidak valid (contoh 0812xxxxxxx).', 'wa');
      wajib(!d.Email || H.emailValid(d.Email), 'Email tidak valid.', 'email');
      return env().lock(function () {
        var dup = db().all(T.KONTAK).some(function (k) { return k.ID !== id && k.Status !== 'arsip' && String(k.Nama).trim().toLowerCase() === d.Nama.toLowerCase(); });
        wajib(!dup, 'Nama kontak sudah ada.', 'nama');
        d.Diperbarui_Pada = H.sekarang();
        if (id) {
          var lama = db().get(T.KONTAK, id); if (!lama) throw galat('NOT_FOUND', 'Kontak tidak ditemukan.');
          if (H.hp08(lama.No_WA) !== d.No_WA) { d.Status_WA = ''; d.Cek_WA_Pada = ''; }
          db().update(T.KONTAK, id, d); H.audit(u, 'ubah', id, 'Kontak diperbarui: ' + d.Nama);
        } else {
          id = H.nextId('KTK-', 4, db().all(T.KONTAK).map(function (k) { return k.ID; }));
          d.ID = id; d.Status_WA = ''; d.Cek_WA_Pada = ''; d.Jumlah_Pesan = 0; d.Terakhir_Dihubungi = ''; d.Sumber = 'Manual'; d.Status = 'aktif'; d.Dibuat_Pada = d.Diperbarui_Pada;
          db().insert(T.KONTAK, [d]); H.audit(u, 'buat', id, 'Kontak ditambahkan: ' + d.Nama + ' (' + d.Jenis + ')');
        }
        return { id: id };
      });
    });
    aksi('kontak.status', { roles: H.PENGELOLA, tulis: true }, function (ctx, p) {
      var id = teks(p.id, 20), st = p.status === 'arsip' ? 'arsip' : 'aktif';
      return env().lock(function () {
        var k = db().get(T.KONTAK, id); if (!k) throw galat('NOT_FOUND', 'Kontak tidak ditemukan.');
        db().update(T.KONTAK, id, { Status: st, Diperbarui_Pada: H.sekarang() }); H.audit(ctx.u, st === 'arsip' ? 'hapus' : 'ubah', id, 'Kontak ' + k.Nama + ' → ' + st);
        return { id: id, status: st };
      });
    });
    aksi('kontak.sinkron', { roles: H.PENGELOLA, tulis: true }, function (ctx) {
      return env().lock(function () {
        var st = statKontak(ctx.u), kenal = {}, nama = {}, semuaId = db().all(T.KONTAK).map(function (k) { return k.ID; }), baru = [];
        db().all(T.KONTAK).forEach(function (k) { kenal[String(k.Nama || '').trim().toLowerCase()] = 1; });
        H.trxAkses(ctx.u).forEach(function (r) { var n = String(r.Lawan_Transaksi || '').trim(); if (n && !nama[n.toLowerCase()]) nama[n.toLowerCase()] = n; });
        Object.keys(nama).forEach(function (k) {
          if (kenal[k]) return;
          var s = st[k], id = H.nextId('KTK-', 4, semuaId); semuaId.push(id);
          baru.push({ ID: id, Nama: nama[k], Jenis: s.masuk >= s.keluar ? 'Pelanggan' : 'Pemasok', No_WA: '', Email: '', Tag: '', Status_WA: '', Cek_WA_Pada: '', Opt_Out: '',
            Catatan: '', Jumlah_Pesan: 0, Terakhir_Dihubungi: '', Sumber: 'Transaksi', Status: 'aktif', Dibuat_Pada: H.sekarang(), Diperbarui_Pada: H.sekarang() });
        });
        if (baru.length) { db().insert(T.KONTAK, baru); H.audit(ctx.u, 'buat', 'Kontak', 'Sinkron kontak dari transaksi: ' + baru.length + ' kontak baru'); }
        return { baru: baru.length };
      });
    });
    aksi('kontak.detail', { roles: H.PENGELOLA }, function (ctx, p) {
      var k = db().get(T.KONTAK, teks(p.id, 20)); if (!k) throw galat('NOT_FOUND', 'Kontak tidak ditemukan.');
      var v = vmKontak(k, statKontak(ctx.u)), nama = String(k.Nama).trim().toLowerCase(), c = { bu: H.peta(T.BU), kat: H.peta(T.KAT), pk: H.petaKunci(), items: {} };
      v.interaksi = db().all(T.INTER).filter(function (x) { return x.ID_Kontak === k.ID; }).slice(-30).reverse().map(function (x) { return { kanal: x.Kanal, arah: x.Arah, ringkas: x.Ringkasan, oleh: x.Oleh, tgl: x.Tanggal }; });
      v.trx = H.trxAkses(ctx.u).filter(function (r) { return String(r.Lawan_Transaksi || '').trim().toLowerCase() === nama; }).sort(H.urutTrx).slice(0, 12).map(function (r) { return H.vmTrx(r, c); });
      return v;
    });
    aksi('kontak.catat', { roles: H.PENGELOLA, tulis: true }, function (ctx, p) {
      var id = teks(p.id, 20), ringkas = teks(p.ringkasan, 500), kanal = ['Telepon', 'WA', 'Email', 'Kunjungan', 'Lainnya'].indexOf(p.kanal) >= 0 ? p.kanal : 'Lainnya';
      wajib(ringkas.length >= 3, 'Tulis ringkasan interaksi.', 'ringkasan');
      return env().lock(function () {
        var k = db().get(T.KONTAK, id); if (!k) throw galat('NOT_FOUND', 'Kontak tidak ditemukan.');
        db().append(T.INTER, [{ ID: 'INT-' + H.uid(8), ID_Kontak: id, Kanal: kanal, Arah: 'Keluar', Ringkasan: ringkas, ID_Ref: '', Oleh: ctx.u.email, Tanggal: H.sekarang() }]);
        db().update(T.KONTAK, id, { Terakhir_Dihubungi: H.sekarang() });
        return true;
      });
    });
    aksi('kontak.cekWA', { roles: H.PENGELOLA, tulis: true }, function (ctx, p) {
      var pilih = {}; (p.ids || []).forEach(function (x) { pilih[x] = 1; });
      var rows = db().all(T.KONTAK).filter(function (k) { return k.ID && k.Status !== 'arsip' && H.hpValid(k.No_WA) && (!p.ids || pilih[k.ID]); }).slice(0, 50);
      wajib(rows.length, 'Tidak ada nomor WhatsApp yang bisa dicek.');
      var hasil = env().validasiWA(rows.map(function (k) { return H.hp62(k.No_WA); }));   // panggilan jaringan di LUAR kunci
      return env().lock(function () {
        var now = H.sekarang(), ya = 0;
        rows.forEach(function (k) {
          var h = hasil[H.hp62(k.No_WA)]; if (h === undefined) return; if (h) ya++;
          db().update(T.KONTAK, k.ID, { Status_WA: h ? 'Terdaftar' : 'Tidak Terdaftar', Cek_WA_Pada: now });
        });
        return { dicek: rows.length, terdaftar: ya };
      });
    });
    function sasaranBlast(p) {
      var tag = teks(p.tag, 40).toLowerCase();
      return db().all(T.KONTAK).filter(function (k) {
        if (!k.ID || k.Status === 'arsip' || !H.hpValid(k.No_WA) || String(k.Opt_Out).toUpperCase() === 'YA' || k.Status_WA === 'Tidak Terdaftar') return false;
        if (p.jenis && k.Jenis !== p.jenis) return false;
        return !tag || String(k.Tag || '').toLowerCase().split(',').map(function (x) { return x.trim(); }).indexOf(tag) >= 0;
      });
    }
    aksi('blast.list', { roles: H.PENGELOLA }, function (ctx, p) {
      return { rows: db().all(T.BLAST).filter(function (b) { return b.ID; }).slice(-30).reverse().map(function (b) {
        return { id: b.ID, judul: b.Judul, sasaran: b.Sasaran, total: angka(b.Total), terkirim: angka(b.Terkirim), gagal: angka(b.Gagal), batch: angka(b.Ukuran_Batch), jeda: angka(b.Jeda_Detik), status: b.Status, oleh: b.Dibuat_Oleh, pada: b.Dibuat_Pada, selesai: b.Selesai_Pada };
      }), perkiraan: p && (p.jenis !== undefined || p.tag !== undefined) ? sasaranBlast(p || {}).length : null };
    });
    aksi('blast.buat', { roles: H.PENGELOLA, tulis: true }, function (ctx, p) {
      var u = ctx.u, judul = teks(p.judul, 80), pesan = teks(p.pesan, 2000), batch = [10, 20, 50].indexOf(+p.batch) >= 0 ? +p.batch : 10, jeda = Math.min(8, Math.max(3, Math.round(+p.jeda || 5)));
      wajib(judul.length >= 3, 'Judul pesan wajib diisi.', 'judul');
      wajib(pesan.length >= 5, 'Isi pesan terlalu pendek.', 'pesan');
      wajib(H.setelan('NOTIF_WA_AKTIF') === 'ya', 'Aktifkan WhatsApp lebih dulu di Pengaturan › Notifikasi.');
      wajib(env().prop('FONNTE_TOKEN'), 'Token Fonnte belum diisi di Pengaturan › Notifikasi.');
      return env().lock(function () {
        var sasaran = sasaranBlast(p);
        wajib(sasaran.length, 'Tidak ada kontak yang cocok (perlu nomor WA valid, tidak opt-out).');
        var now = H.sekarang(), id = 'BLW-' + now.replace(/\D/g, '').slice(0, 12) + '-' + H.uid(3), app = H.setelan('NAMA_APP');
        var ket = (p.jenis || 'Semua kontak') + (p.tag ? ' · tag ' + p.tag : '');
        db().insert(T.BLAST, [{ ID: id, Judul: judul, Pesan: pesan, Sasaran: ket, Total: sasaran.length, Terkirim: 0, Gagal: 0, Ukuran_Batch: batch, Jeda_Detik: jeda,
          Status: 'Berjalan', Dibuat_Oleh: u.email, Dibuat_Pada: now, Selesai_Pada: '' }]);
        db().append(T.ANTRI, sasaran.map(function (k) { return barisAntre('WA', H.hp62(k.No_WA), k.Nama, judul, H.isi(pesan, { nama: k.Nama, app: app }), 'BLAST', k.ID, id); }));
        env().antreanBaru(sasaran.length);
        H.audit(u, 'buat', id, 'Blast WA "' + judul + '" ke ' + sasaran.length + ' kontak (batch ' + batch + ', jeda ' + jeda + ' dtk)');
        return { id: id, total: sasaran.length, menit: Math.ceil(sasaran.length / batch) };
      });
    });
    aksi('blast.stop', { roles: H.PENGELOLA, tulis: true }, function (ctx, p) {
      var id = teks(p.id, 40);
      return env().lock(function () {
        var b = db().get(T.BLAST, id); if (!b) throw galat('NOT_FOUND', 'Blast tidak ditemukan.');
        wajib(b.Status === 'Berjalan', 'Blast ini sudah tidak berjalan.');
        db().update(T.BLAST, id, { Status: 'Dihentikan', Selesai_Pada: H.sekarang() }); H.audit(ctx.u, 'ubah', id, 'Blast WA dihentikan');
        return true;
      });
    });

    /* =============================================================
     * D. LAPORAN
     * ============================================================= */
    function statusLap(r, pk) {
      if (H.terkunci(pk, r.ID_Badan_Usaha, r.Tanggal)) return { k: 'kunci', l: 'Terkunci' };
      var s = H.sb(r); return s === 'lunas' ? { k: 'selesai', l: 'Selesai' } : (s === 'verifikasi' ? { k: 'proses', l: 'Verifikasi' } : { k: 'proses', l: 'Diproses' });
    }
    function labelRentang(rg) {
      if ((rg.jenis === 'bulan' || rg.jenis === 'bulanKe') || (rg.dari.slice(8) === '01' && rg.sampai === H.akhirBulan(rg.dari.slice(0, 7)))) return H.namaBulan(rg.dari.slice(0, 7));
      if (rg.dari.slice(5) === '01-01' && rg.sampai.slice(5) === '12-31' && rg.dari.slice(0, 4) === rg.sampai.slice(0, 4)) return 'Tahun ' + rg.dari.slice(0, 4);
      if (rg.dari === rg.sampai) return H.tglIndo(rg.dari, true);
      return H.tglIndo(rg.dari) + ' – ' + H.tglIndo(rg.sampai);
    }
    function bulanAntara(dari, sampai) { var out = [], m = dari.slice(0, 7); while (m <= sampai.slice(0, 7) && out.length < 36) { out.push(m); m = H.tambahBulan(m, 1); } return out; }
    function filterLap(u, p) {
      var rg = H.rentang(p), c = { bu: H.peta(T.BU), kat: H.peta(T.KAT) }, pk = H.petaKunci(), q = teks(p.q, 80).toLowerCase(), bu = teks(p.bu, 20);
      if (bu && !H.bolehBU(u, bu)) throw galat('FORBIDDEN', 'Anda tidak punya akses ke badan usaha ini.');
      var semua = H.trxAkses(u, bu).filter(function (r) {
        if (p.kat && r.ID_Kategori !== p.kat && (c.kat[r.ID_Kategori] || {}).Induk_ID !== p.kat) return false;
        if (p.jenis && r.Jenis !== p.jenis) return false;
        if (p.status && statusLap(r, pk).k !== p.status) return false;
        return H.cariCocok(r, q, c);
      });
      return { rg: rg, c: c, pk: pk, bu: bu, rows: H.dalam(semua, rg.dari, rg.sampai), lalu: H.dalam(semua, rg.sDari, rg.sSampai) };
    }
    function vmLap(r, f) {
      var st = statusLap(r, f.pk);
      return { id: r.ID, tgl: String(r.Tanggal).slice(0, 10), ref: r.No_Nota || r.ID, bu: (f.c.bu[r.ID_Badan_Usaha] || {}).Nama || r.ID_Badan_Usaha,
        kat: H.katNama(f.c.kat, r.ID_Kategori), ket: r.Catatan || r.Lawan_Transaksi || '', lawan: r.Lawan_Transaksi || '', status: st.l, sk: st.k,
        jenis: r.Jenis, nominal: angka(r.Nominal), metode: r.Metode_Bayar || '' };
    }
    function ringkasLap(f) {
      var a = H.agregat(f.rows), b = H.agregat(f.lalu), bus = {};
      f.rows.forEach(function (r) { bus[r.ID_Badan_Usaha] = 1; });
      return { label: labelRentang(f.rg), masuk: a.masuk, keluar: a.keluar, laba: a.laba, n: a.n, nBU: Object.keys(bus).length,
        margin: a.masuk ? Math.round(a.laba / a.masuk * 1000) / 10 : null, tumbuhMasuk: H.pct(a.masuk, b.masuk), tumbuhKeluar: H.pct(a.keluar, b.keluar), tumbuhLaba: H.pct(a.laba, b.laba) };
    }
    var KUNCI_URUT = {
      tgl: function (r) { return String(r.Tanggal) + String(r.Dibuat_Pada); }, ref: function (r) { return String(r.No_Nota || r.ID); },
      nominal: function (r) { return (r.Jenis === 'masuk' ? 1 : -1) * angka(r.Nominal); }
    };
    aksi('lap.data', { roles: H.SEMUA }, function (ctx, p) {
      var f = filterLap(ctx.u, p), out = ringkasLap(f), dir = p.dir === 'asc' ? 1 : -1, kol = p.sort || 'tgl';
      var kf = KUNCI_URUT[kol] || (kol === 'bu' ? function (r) { return (f.c.bu[r.ID_Badan_Usaha] || {}).Nama || ''; } : kol === 'kat' ? function (r) { return H.katNama(f.c.kat, r.ID_Kategori); } : KUNCI_URUT.tgl);
      var rows = f.rows.slice().sort(function (a, b) { var x = kf(a), y = kf(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
      var per = Math.min(50, Math.max(5, +p.per || 10)), hal = Math.max(1, +p.hal || 1);
      out.rentang = f.rg; out.total = rows.length; out.hal = hal; out.per = per;
      out.rows = rows.slice((hal - 1) * per, hal * per).map(function (r) { return vmLap(r, f); });
      if (p.grafik) {
        out.tren = H.selisihHari(f.rg.dari, f.rg.sampai) <= 31 ? H.trenHari(f.rows, f.rg.dari, f.rg.sampai) : H.trenBulan(f.rows, bulanAntara(f.rg.dari, f.rg.sampai));
        out.kompKeluar = H.komposisi(f.rows, f.c.kat, 'keluar', 6); out.kompMasuk = H.komposisi(f.rows, f.c.kat, 'masuk', 6);
        var pb = {}; f.rows.forEach(function (r) { var x = pb[r.ID_Badan_Usaha] = pb[r.ID_Badan_Usaha] || { id: r.ID_Badan_Usaha, nama: (f.c.bu[r.ID_Badan_Usaha] || {}).Nama || r.ID_Badan_Usaha, masuk: 0, keluar: 0 }; x[r.Jenis === 'masuk' ? 'masuk' : 'keluar'] += angka(r.Nominal); });
        out.perBU = Object.keys(pb).map(function (k) { pb[k].laba = pb[k].masuk - pb[k].keluar; return pb[k]; }).sort(function (a, b) { return b.masuk + b.keluar - a.masuk - a.keluar; });
      }
      return out;
    });
    function semuaBarisLap(u, p) {
      var f = filterLap(u, p);
      wajib(f.rows.length <= 20000, 'Data terlalu banyak (' + f.rows.length + ' baris). Persempit rentang tanggal.');
      var rows = f.rows.slice().sort(function (a, b) { return KUNCI_URUT.tgl(a) < KUNCI_URUT.tgl(b) ? -1 : 1; });
      return { f: f, ringkas: ringkasLap(f), rows: rows.map(function (r) { return vmLap(r, f); }) };
    }
    aksi('lap.semua', { roles: H.PENCATAT }, function (ctx, p) {
      var d = semuaBarisLap(ctx.u, p);
      H.audit(ctx.u, 'unduh', 'Laporan', 'Unduh Excel laporan ' + d.ringkas.label + ' (' + d.rows.length + ' baris)');
      return { ringkas: d.ringkas, rows: d.rows, bu: d.f.bu ? (d.f.c.bu[d.f.bu] || {}).Nama : 'Semua Badan Usaha', komposisi: H.komposisi(d.f.rows, d.f.c.kat, 'keluar', 0) };
    });
    function infoKop(f) {
      var b = f.bu ? (f.c.bu[f.bu] || {}) : null;
      return { app: H.setelan('NAMA_APP'), buNama: b ? b.Nama : 'Semua Badan Usaha', alamat: b ? (b.Alamat || '') : 'Laporan gabungan seluruh badan usaha', telepon: b ? (b.Telepon || '') : '', npwp: b ? (b.NPWP || '') : '' };
    }
    CC.dataCetakLaporan = function (u, p) {
      var d = semuaBarisLap(u, p), kop = infoKop(d.f);
      var filter = []; if (p.kat) filter.push('Kategori: ' + H.katNama(d.f.c.kat, p.kat)); if (p.jenis) filter.push('Jenis: ' + p.jenis); if (p.q) filter.push('Cari: "' + teks(p.q, 40) + '"');
      return { kop: kop, ringkas: d.ringkas, rows: d.rows, filter: filter.join(' · '), kompKeluar: H.komposisi(d.f.rows, d.f.c.kat, 'keluar', 8), kompMasuk: H.komposisi(d.f.rows, d.f.c.kat, 'masuk', 8),
        oleh: u.nama + ' (' + u.email + ')', waktu: H.sekarang(), bu: d.f.bu };
    };
    aksi('lap.html', { roles: H.PENCATAT }, function (ctx, p) {
      var d = CC.dataCetakLaporan(ctx.u, p);
      wajib(d.rows.length <= 3000, 'Pratinjau dibatasi 3.000 transaksi. Persempit rentang atau gunakan Unduh Excel.');
      return { html: CC.htmlLaporan(d), n: d.rows.length, label: d.ringkas.label };
    });
    aksi('lap.pdf', { roles: H.PENCATAT, tulis: true }, function (ctx, p) {
      var u = ctx.u, d = CC.dataCetakLaporan(u, p);
      wajib(d.rows.length <= 3000, 'PDF dibatasi 3.000 transaksi. Persempit rentang atau gunakan Unduh Excel.');
      var nama = ('Laporan_Keuangan_' + d.ringkas.label + '_' + d.kop.buNama).replace(/[^\w\-]+/g, '_').replace(/_+/g, '_').slice(0, 120);
      var pdf = env().buatPdf(CC.htmlLaporan(d), nama, d.bu);          // kerja lambat di LUAR kunci
      return env().lock(function () {
        var id = H.nextId('LAP-' + H.hariIni().slice(0, 4) + '-', 4, db().all(T.LAP).map(function (x) { return x.ID; }));
        db().insert(T.LAP, [{ ID: id, Nama_File: nama + '.pdf', ID_Badan_Usaha: d.bu || '', Periode: d.ringkas.label, ID_File: pdf.id, Link: pdf.url, Ukuran: pdf.ukuran || 0, Dibuat_Oleh: u.email, Dibuat_Pada: H.sekarang() }]);
        H.audit(u, 'unduh', id, 'Unduh PDF ' + nama + '.pdf (' + d.rows.length + ' transaksi), tersimpan di Drive');
        return { id: id, nama: nama + '.pdf', url: pdf.url, data: pdf.data, file: pdf.id };
      });
    });

    /** Templat HTML laporan A4 — dipakai server (PDF Drive) & peramban (pratinjau/cetak). Tanpa JS, tanpa font luar. */
    CC.htmlLaporan = function (d) {
      var e = H.esc, rp = fmtRp, r = d.ringkas;
      var css = '@page{size:A4;margin:14mm 12mm 16mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#1E2A28;font-size:10.5px;margin:0;line-height:1.45}' +
        'table{border-collapse:collapse;width:100%}.kop td{vertical-align:top;padding:0}.app{font-size:11px;color:#0F5C4C;font-weight:bold;letter-spacing:.04em}' +
        '.bu{font-size:17px;font-weight:bold;margin:2px 0}.almt,.muted{color:#6B7775}.jdl{font-size:15px;font-weight:bold;color:#0F5C4C;text-align:right}.r{text-align:right}' +
        '.garis{height:3px;background:#0F5C4C;margin:10px 0 2px}.garis2{height:1px;background:#F7C948;margin:0 0 14px}' +
        '.kpi td{width:25%;padding:0 4px}.kpi .box{border:1px solid #ECEDEA;border-radius:6px;padding:8px 10px}.kpi .lbl{color:#6B7775;font-size:9.5px}.kpi .val{font-size:13px;font-weight:bold;margin-top:2px}' +
        '.hijau{color:#1D7F52}.merah{color:#B42318}.teal{color:#0F5C4C}h3{font-size:11.5px;margin:16px 0 6px;color:#0F5C4C}' +
        '.komp td{padding:3px 4px;border-bottom:1px solid #F1F1EE}.bar{height:7px;background:#ECEDEA;border-radius:4px}.bar div{height:7px;border-radius:4px}' +
        '.det th{background:#F5F4ED;color:#3f4945;font-size:9px;text-transform:uppercase;letter-spacing:.04em;text-align:left;padding:6px 5px;border-bottom:1px solid #DDD}' +
        '.det td{padding:5px;border-bottom:1px solid #ECEDEA;vertical-align:top}.det tr{page-break-inside:avoid}.det thead{display:table-header-group}' +
        '.det tfoot td{font-weight:bold;border-top:2px solid #0F5C4C;border-bottom:none;padding-top:7px}.num{text-align:right;white-space:nowrap}' +
        '.foot{margin-top:18px;color:#6B7775;font-size:9px}.ttd td{width:50%;padding-top:26px;text-align:center}.kosong{padding:26px;text-align:center;color:#6B7775}';
      var h = '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Laporan ' + e(r.label) + '</title><style>' + css + '</style></head><body>';
      h += '<table class="kop"><tr><td><div class="app">' + e(d.kop.app).toUpperCase() + '</div><div class="bu">' + e(d.kop.buNama) + '</div><div class="almt">' + e(d.kop.alamat) +
        (d.kop.telepon ? ' · Telp ' + e(d.kop.telepon) : '') + (d.kop.npwp ? ' · NPWP ' + e(d.kop.npwp) : '') + '</div></td>' +
        '<td class="r"><div class="jdl">LAPORAN KEUANGAN</div><div>Periode: <b>' + e(r.label) + '</b></div>' + (d.filter ? '<div class="muted">' + e(d.filter) + '</div>' : '') + '</td></tr></table>';
      h += '<div class="garis"></div><div class="garis2"></div>';
      h += '<table class="kpi"><tr>' +
        '<td><div class="box"><div class="lbl">Total Pemasukan</div><div class="val teal">' + rp(r.masuk) + '</div></div></td>' +
        '<td><div class="box"><div class="lbl">Total Pengeluaran</div><div class="val">' + rp(r.keluar) + '</div></div></td>' +
        '<td><div class="box"><div class="lbl">Laba / Rugi Bersih</div><div class="val ' + (r.laba < 0 ? 'merah' : 'teal') + '">' + rp(r.laba) + '</div></div></td>' +
        '<td><div class="box"><div class="lbl">Jumlah Transaksi</div><div class="val">' + r.n + '</div><div class="lbl">' + (r.margin === null ? '' : 'Margin bersih ' + String(r.margin).replace('.', ',') + '%') + '</div></div></td>' +
        '</tr></table>';
      function tabelKomp(judul, k, warna) {
        if (!k.rows.length) return '';
        var s = '<h3>' + judul + '</h3><table class="komp">';
        k.rows.forEach(function (x) { s += '<tr><td style="width:34%">' + e(x.nama) + '</td><td style="width:40%"><div class="bar"><div style="width:' + Math.max(2, Math.min(100, x.pct)) + '%;background:' + warna + '"></div></div></td><td class="num" style="width:10%">' + String(x.pct).replace('.', ',') + '%</td><td class="num">' + rp(x.nilai) + '</td></tr>'; });
        return s + '</table>';
      }
      h += '<table><tr><td style="width:50%;vertical-align:top;padding-right:10px">' + tabelKomp('Komposisi Pengeluaran', d.kompKeluar, '#F7C948') + '</td>' +
        '<td style="width:50%;vertical-align:top;padding-left:10px">' + tabelKomp('Komposisi Pemasukan', d.kompMasuk, '#0F5C4C') + '</td></tr></table>';
      h += '<h3>Rincian Transaksi</h3><table class="det"><thead><tr><th style="width:12%">Tanggal</th><th style="width:16%">No. Referensi</th>' + (d.bu ? '' : '<th style="width:14%">Badan Usaha</th>') +
        '<th style="width:14%">Kategori</th><th>Keterangan</th><th style="width:10%">Status</th><th class="num" style="width:13%">Masuk</th><th class="num" style="width:13%">Keluar</th></tr></thead><tbody>';
      if (!d.rows.length) h += '<tr><td colspan="8" class="kosong">Tidak ada transaksi pada periode ini.</td></tr>';
      d.rows.forEach(function (x) {
        h += '<tr><td>' + H.tglIndo(x.tgl) + '</td><td>' + e(x.ref) + '</td>' + (d.bu ? '' : '<td>' + e(x.bu) + '</td>') + '<td>' + e(x.kat) + '</td><td>' + e(x.ket) + '</td><td>' + e(x.status) + '</td>' +
          '<td class="num hijau">' + (x.jenis === 'masuk' ? rp(x.nominal) : '') + '</td><td class="num merah">' + (x.jenis === 'keluar' ? rp(x.nominal) : '') + '</td></tr>';
      });
      h += '</tbody><tfoot><tr><td colspan="' + (d.bu ? 5 : 6) + '">Total</td><td class="num hijau">' + rp(r.masuk) + '</td><td class="num merah">' + rp(r.keluar) + '</td></tr></tfoot></table>';
      h += '<table class="ttd"><tr><td></td><td>Mengetahui,<br><br><br><br>(_______________________)</td></tr></table>';
      h += '<div class="foot">Dicetak dari ' + e(d.kop.app) + ' oleh ' + e(d.oleh) + ' pada ' + e(d.waktu) + ' · Dokumen ini dibuat otomatis dan tercatat di Audit Log.</div>';
      return h + '</body></html>';
    };

    /* =============================================================
     * E. SISTEM & MIGRASI (implementasi berat ada di adaptor server)
     * ============================================================= */
    aksi('sistem.info', { roles: ['owner'] }, function () { return env().infoSistem(); });
    aksi('sistem.segarkan', { roles: ['owner'], tulis: true }, function (ctx) { env().bersihkanCache(); return true; });
    aksi('sistem.pemicu', { roles: ['owner'], tulis: true }, function () { return env().pasangPemicu(); });
    aksi('sistem.clientId', { roles: ['owner'], tulis: true }, function (ctx, p) {
      var id = teks(p.clientId, 200);
      wajib(!id || /^[\w\-]+\.apps\.googleusercontent\.com$/.test(id), 'Format Client ID tidak valid (harus berakhiran .apps.googleusercontent.com).', 'clientId');
      return env().lock(function () {
        if (id) env().setProp('GOOGLE_CLIENT_ID', id); else env().delProp('GOOGLE_CLIENT_ID');
        H.audit(ctx.u, 'ubah', 'GOOGLE_CLIENT_ID', id ? 'Google Client ID diperbarui' : 'Google Client ID dihapus');
        return { ada: !!id };
      });
    });
    aksi('migrasi.skema', { roles: ['owner'], tulis: true }, function (ctx) { var r = env().migrasiSkema(); env().lock(function () { H.audit(ctx.u, 'ubah', 'Skema', 'Pemeriksaan skema: ' + JSON.stringify(r).slice(0, 400)); }); return r; });
    aksi('migrasi.pindai', { roles: ['owner'] }, function (ctx, p) { return env().migrasi(teks(p.sumber, 200), true, p.tabel || null, ctx.u); });
    aksi('migrasi.jalankan', { roles: ['owner'], tulis: true }, function (ctx, p) { return env().migrasi(teks(p.sumber, 200), false, p.tabel || null, ctx.u); });
  }

  if (CC.H) pasang(CC.H); else (CC._tunda = CC._tunda || []).push(pasang);
})(CC);
