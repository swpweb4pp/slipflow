/* ===================================================================
 * SlipFlow — ekspor.js
 *  - Xlsx  : penulis .xlsx murni (zip tanpa kompresi + CRC32), tanpa pustaka luar
 *  - Cetak : cetak/pratinjau lewat iframe (A4/A5), templat nota & kwitansi ber-QR
 * =================================================================== */
'use strict';
var Xlsx = (function () {
  var tabelCrc = null;
  function crc32(b) {
    if (!tabelCrc) { tabelCrc = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tabelCrc[n] = c >>> 0; } }
    var crc = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) crc = tabelCrc[(crc ^ b[i]) & 0xFF] ^ (crc >>> 8); return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function utf8(s) { return new TextEncoder().encode(s); }
  function zip(files) {
    var bagian = [], pusat = [], offset = 0;
    files.forEach(function (f) {
      var nama = utf8(f.nama), d = utf8(f.isi), crc = crc32(d), lh = new DataView(new ArrayBuffer(30)), ch = new DataView(new ArrayBuffer(46));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, 0, 2], [12, 0x5A21, 2], [14, crc, 4], [18, d.length, 4], [22, d.length, 4], [26, nama.length, 2], [28, 0, 2]]
        .forEach(function (x) { x[2] === 4 ? lh.setUint32(x[0], x[1], true) : lh.setUint16(x[0], x[1], true); });
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, 0, 2], [14, 0x5A21, 2], [16, crc, 4], [20, d.length, 4], [24, d.length, 4], [28, nama.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, offset, 4]]
        .forEach(function (x) { x[2] === 4 ? ch.setUint32(x[0], x[1], true) : ch.setUint16(x[0], x[1], true); });
      bagian.push(new Uint8Array(lh.buffer), nama, d); pusat.push(new Uint8Array(ch.buffer), nama);
      offset += 30 + nama.length + d.length;
    });
    var uk = pusat.reduce(function (s, b) { return s + b.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, uk, true); e.setUint32(16, offset, true);
    return new Blob(bagian.concat(pusat, [new Uint8Array(e.buffer)]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function x(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function kol(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function serial(t) { var p = String(t).slice(0, 10).split('-'); return (Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(1899, 11, 30)) / 864e5; }
  var GAYA = { teks: 0, judulKolom: 1, rp: 2, judul: 3, tgl: 4, tebal: 5, total: 6, angka: 7, sub: 8 };
  function sel(ref, v, gaya) {
    if (v === null || v === undefined || v === '') return '';
    if (gaya === GAYA.tgl && /^\d{4}-\d{2}-\d{2}/.test(v)) return '<c r="' + ref + '" s="4"><v>' + serial(v) + '</v></c>';
    if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '" s="' + (gaya || 0) + '"><v>' + v + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr" s="' + (gaya || 0) + '"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
  }
  function lembar(s) {
    var baris = [], r = 0, gab = [], nKol = s.kolom.length;
    (s.atas || []).forEach(function (a) { r++; baris.push('<row r="' + r + '">' + sel('A' + r, a[0], GAYA[a[1] || 'teks']) + '</row>'); gab.push('A' + r + ':' + kol(nKol - 1) + r); });
    if (s.atas && s.atas.length) { r++; baris.push('<row r="' + r + '"/>'); }
    var rJudul = ++r;
    baris.push('<row r="' + r + '">' + s.kolom.map(function (k, i) { return sel(kol(i) + r, k.judul, GAYA.judulKolom); }).join('') + '</row>');
    s.baris.forEach(function (b) { r++; baris.push('<row r="' + r + '">' + b.map(function (v, i) { return sel(kol(i) + r, v, GAYA[s.kolom[i].jenis || 'teks']); }).join('') + '</row>'); });
    var akhirData = r;
    if (s.total) { r++; baris.push('<row r="' + r + '">' + s.total.map(function (v, i) { return sel(kol(i) + r, v, s.kolom[i].jenis === 'rp' ? GAYA.total : GAYA.tebal); }).join('') + '</row>'); }
    var cols = '<cols>' + s.kolom.map(function (k, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (k.lebar || 14) + '" customWidth="1"/>'; }).join('') + '</cols>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + rJudul + '" topLeftCell="A' + (rJudul + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      cols + '<sheetData>' + baris.join('') + '</sheetData>' +
      (s.baris.length ? '<autoFilter ref="A' + rJudul + ':' + kol(nKol - 1) + akhirData + '"/>' : '') +
      (gab.length ? '<mergeCells count="' + gab.length + '">' + gab.map(function (g) { return '<mergeCell ref="' + g + '"/>'; }).join('') + '</mergeCells>' : '') + '</worksheet>';
  }
  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;\\ #,##0;[Red]\\-&quot;Rp&quot;\\ #,##0"/><numFmt numFmtId="165" formatCode="dd\\ mmm\\ yyyy"/></numFmts>' +
    '<fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FF0F5C4C"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF6B7775"/><name val="Calibri"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F5C4C"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF3C4"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF0F5C4C"/></top><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +
    '<xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +
    '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  return {
    /** lembar: [{nama, atas:[[teks, 'judul'|'sub']], kolom:[{judul, lebar, jenis:'teks'|'rp'|'tgl'|'angka'}], baris:[[...]], total:[...]}] */
    buat: function (daftar) {
      var NS = 'http://schemas.openxmlformats.org/', files = [];
      files.push({ nama: '[Content_Types].xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        daftar.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>' });
      files.push({ nama: '_rels/.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
      files.push({ nama: 'xl/workbook.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><sheets>' +
        daftar.map(function (s, i) { return '<sheet name="' + x(String(s.nama).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets>' +
        (function () { var dn = daftar.map(function (s, i) { if (!s.baris.length) return ''; var r = (s.atas && s.atas.length ? s.atas.length + 2 : 1); return '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + x(String(s.nama).slice(0, 31)) + '\'!$A$' + r + ':$' + kol(s.kolom.length - 1) + '$' + (r + s.baris.length) + '</definedName>'; }).join(''); return dn ? '<definedNames>' + dn + '</definedNames>' : ''; })() + '</workbook>' });
      files.push({ nama: 'xl/_rels/workbook.xml.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="' + NS + 'package/2006/relationships">' +
        daftar.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
        '<Relationship Id="rId' + (daftar.length + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
      files.push({ nama: 'xl/styles.xml', isi: STYLES });
      daftar.forEach(function (s, i) { files.push({ nama: 'xl/worksheets/sheet' + (i + 1) + '.xml', isi: lembar(s) }); });
      return zip(files);
    }
  };
})();

/* ---------- Terbilang (untuk nota & kwitansi) ---------- */
function terbilang(n) {
  var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function t(n) {
    if (n < 12) return s[n]; if (n < 20) return t(n - 10) + ' belas'; if (n < 100) return t(Math.floor(n / 10)) + ' puluh ' + t(n % 10);
    if (n < 200) return 'seratus ' + t(n - 100); if (n < 1000) return t(Math.floor(n / 100)) + ' ratus ' + t(n % 100);
    if (n < 2000) return 'seribu ' + t(n - 1000); if (n < 1e6) return t(Math.floor(n / 1000)) + ' ribu ' + t(n % 1000);
    if (n < 1e9) return t(Math.floor(n / 1e6)) + ' juta ' + t(n % 1e6); if (n < 1e12) return t(Math.floor(n / 1e9)) + ' miliar ' + t(n % 1e9);
    return t(Math.floor(n / 1e12)) + ' triliun ' + t(n % 1e12);
  }
  n = Math.floor(Math.abs(+n || 0)); if (!n) return 'Nol rupiah';
  var h = t(n).replace(/\s+/g, ' ').trim() + ' rupiah';
  return h.charAt(0).toUpperCase() + h.slice(1);
}

/* ---------- Cetak & pratinjau ---------- */
var Cetak = {
  cetak: function (html) {
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
    document.body.appendChild(f);
    f.onload = function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { UI.galat(e); } setTimeout(function () { f.remove(); }, 60000); }, 300); };
    f.srcdoc = html;
  },
  pratinjau: function (html, judul, o) {
    o = o || {};
    var m = UI.modal({ judul: judul, sub: o.sub, lebar: 'sangat-lebar', isi: '<iframe class="pratinjau-bingkai" title="Pratinjau cetak"></iframe>',
      kaki: (o.kiri ? '<div class="kiri">' + o.kiri + '</div>' : '') + '<button class="btn mint" data-p="tutup">Tutup</button>' + (o.tombol || '') + '<button class="btn kuning" data-p="cetak">' + ikon('printer', 18) + 'Cetak</button>' });
    m.el.querySelector('.modal-isi').classList.add('tanpa-pad');
    var f = m.el.querySelector('iframe'); f.srcdoc = html;
    m.el.querySelector('[data-p="tutup"]').onclick = function () { m.tutup(true); };
    m.el.querySelector('[data-p="cetak"]').onclick = function () { try { f.contentWindow.focus(); f.contentWindow.print(); if (o.saatCetak) o.saatCetak(); } catch (e) { Cetak.cetak(html); } };
    return m;
  },
  css: function (ukuran) {
    return '@page{size:' + (ukuran || 'A5') + ';margin:12mm}*{box-sizing:border-box}body{font-family:Arial,Helvetica,sans-serif;color:#1E2A28;font-size:11px;margin:0;line-height:1.45}' +
      'table{border-collapse:collapse;width:100%}.kop td{vertical-align:top}.bu{font-size:16px;font-weight:bold;color:#0F5C4C}.muted{color:#6B7775}.r{text-align:right}.c{text-align:center}' +
      '.jdl{font-size:15px;font-weight:bold;letter-spacing:.06em;text-align:right}.garis{height:3px;background:#0F5C4C;margin:8px 0 2px}.garis2{height:1px;background:#F7C948;margin:0 0 12px}' +
      '.info td{padding:3px 0;vertical-align:top}.info td:first-child{color:#6B7775;width:32%}.item th{background:#F5F4ED;text-align:left;padding:6px;font-size:10px;text-transform:uppercase;letter-spacing:.04em}' +
      '.item td{padding:6px;border-bottom:1px solid #ECEDEA}.item tr.batal td{color:#9AA3A0;text-decoration:line-through}.item tfoot td{font-weight:bold;border-top:2px solid #0F5C4C;border-bottom:0;font-size:13px}' +
      '.kotak{border:1px solid #ECEDEA;border-radius:6px;padding:8px 10px;margin-top:10px;background:#FAF8F1}.chip{display:inline-block;padding:2px 8px;border-radius:99px;font-size:10px;font-weight:bold}' +
      '.lunas{background:#DDF5E8;color:#1D7F52}.belum{background:#FFF3C4;color:#8A6A00}.ttd td{width:50%;text-align:center;padding-top:14px}.ttd .ruang{height:52px}.foot{margin-top:14px;color:#6B7775;font-size:9px;text-align:center}';
  },
  nota: function (d, oleh) {
    var e = esc, total = d.items.length ? d.items.reduce(function (s, i) { return i.b ? s : s + i.q * i.h; }, 0) : d.nominal;
    var baris = d.items.length ? d.items.map(function (i, n) { return '<tr class="' + (i.b ? 'batal' : '') + '"><td>' + (n + 1) + '</td><td>' + e(i.d) + '</td><td class="c">' + ribuan(i.q) + ' ' + e(i.s) + '</td><td class="r">' + rp(i.h) + '</td><td class="r">' + rp(i.q * i.h) + '</td></tr>'; }).join('')
      : '<tr><td>1</td><td>' + e(d.catatan || d.katNama) + '</td><td class="c">1</td><td class="r">' + rp(d.nominal) + '</td><td class="r">' + rp(d.nominal) + '</td></tr>';
    return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Nota ' + e(d.id) + '</title><style>' + this.css('A5') + '</style></head><body>' +
      '<table class="kop"><tr><td><div class="bu">' + e(d.buInfo.nama) + '</div><div class="muted">' + e(d.buInfo.alamat) + (d.buInfo.telepon ? '<br>Telp ' + e(d.buInfo.telepon) : '') + (d.buInfo.npwp ? ' · NPWP ' + e(d.buInfo.npwp) : '') + '</div></td>' +
      '<td><div class="jdl">NOTA TRANSAKSI</div><div class="r muted">' + (d.jenis === 'masuk' ? 'Bukti Pemasukan' : 'Bukti Pengeluaran') + '</div></td></tr></table><div class="garis"></div><div class="garis2"></div>' +
      '<table class="info"><tr><td>No. Transaksi</td><td><b>' + e(d.id) + '</b></td></tr><tr><td>Tanggal</td><td>' + e(hariIndo(d.tgl)) + '</td></tr>' +
      (d.noNota ? '<tr><td>No. Nota / Invoice</td><td>' + e(d.noNota) + '</td></tr>' : '') + (d.lawan ? '<tr><td>' + (d.jenis === 'masuk' ? 'Diterima dari' : 'Dibayarkan kepada') + '</td><td>' + e(d.lawan) + '</td></tr>' : '') +
      '<tr><td>Kategori</td><td>' + e((d.katInduk ? d.katInduk + ' › ' : '') + d.katNama) + '</td></tr><tr><td>Metode Bayar</td><td>' + e(d.metode) + '</td></tr>' +
      '<tr><td>Status</td><td><span class="chip ' + (d.sb === 'lunas' ? 'lunas">LUNAS' : 'belum">BELUM LUNAS') + '</span>' + (d.jt && d.sb !== 'lunas' ? ' · jatuh tempo ' + e(tglIndo(d.jt, true)) : '') + '</td></tr></table>' +
      '<table class="item" style="margin-top:12px"><thead><tr><th style="width:6%">No</th><th>Deskripsi</th><th class="c" style="width:16%">Qty</th><th class="r" style="width:20%">Harga</th><th class="r" style="width:22%">Subtotal</th></tr></thead><tbody>' + baris + '</tbody>' +
      '<tfoot><tr><td colspan="4">Total</td><td class="r">' + rp(total) + '</td></tr></tfoot></table>' +
      '<div class="muted" style="margin-top:6px"><i>Terbilang: ' + e(terbilang(total)) + '</i></div>' +
      (d.catatan ? '<div class="kotak"><b>Catatan:</b> ' + e(d.catatan) + '</div>' : '') +
      '<table class="ttd"><tr><td>Dibuat oleh,</td><td>' + (d.jenis === 'masuk' ? 'Penyetor,' : 'Penerima,') + '</td></tr><tr><td class="ruang"></td><td class="ruang"></td></tr><tr><td>(____________________)</td><td>(____________________)</td></tr></table>' +
      '<div class="foot">Dicetak dari SlipFlow oleh ' + e(oleh || '') + ' pada ' + e(tglIndo(tglLokal(), true)) + ' · Dokumen ini tercatat di Audit Log.</div></body></html>';
  },
  muatQR: function () {
    if (window.qrcode) return Promise.resolve();
    if (this._qr) return this._qr;
    this._qr = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = './js/qrcode.js?v=' + VERSI_APP; s.onload = ok; s.onerror = function () { Cetak._qr = null; gagal(new Error('QR tidak termuat')); }; document.head.appendChild(s); });   // pustaka lokal (MIT), dimuat hanya saat cetak kwitansi
    return this._qr;
  },
  kwitansi: function (g) {
    var url = location.origin + location.pathname + '#kwitansi=' + encodeURIComponent(g.kode), self = this;
    return this.muatQR().then(function () { var q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 3, margin: 0 }); }, function () { return ''; }).then(function (qr) {
      var e = esc, i0 = g.items[0] || {}, masuk = i0.jenis === 'masuk';
      return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Kwitansi ' + e(g.no) + '</title><style>' + self.css('A5 landscape') +
        '.kw{border:2px solid #0F5C4C;border-radius:10px;padding:14px 18px;position:relative}.kw h1{font-size:22px;letter-spacing:.2em;color:#0F5C4C;margin:0}.baris td{padding:6px 0;vertical-align:top}.baris td:first-child{width:28%;color:#6B7775}' +
        '.jumlah{display:inline-block;border:2px solid #0F5C4C;background:#E3F1EC;font-size:17px;font-weight:bold;padding:6px 14px;border-radius:6px}.qr{text-align:center;font-size:8px;color:#6B7775}.qr svg{width:92px;height:92px}.stempel{color:#1D7F52;border:2px solid #1D7F52;border-radius:6px;padding:3px 10px;font-weight:bold;letter-spacing:.15em;display:inline-block;transform:rotate(-6deg)}</style></head><body><div class="kw">' +
        '<table class="kop"><tr><td><div class="bu">' + e(g.buInfo.nama) + '</div><div class="muted">' + e(g.buInfo.alamat) + (g.buInfo.telepon ? ' · Telp ' + e(g.buInfo.telepon) : '') + '</div></td><td class="r"><h1>KWITANSI</h1><div>No. <b>' + e(g.no) + '</b></div></td></tr></table><div class="garis"></div><div class="garis2"></div>' +
        '<table><tr><td style="vertical-align:top"><table class="baris">' +
        '<tr><td>' + (masuk ? 'Telah terima dari' : 'Dibayarkan kepada') + '</td><td><b>' + e(i0.lawan || '-') + '</b></td></tr>' +
        '<tr><td>Uang sejumlah</td><td><i>' + e(terbilang(g.jumlah)) + '</i></td></tr>' +
        '<tr><td>Untuk pembayaran</td><td>' + g.items.map(function (i) { return e((i.nota ? i.nota + ' · ' : '') + i.kat + ' (' + i.id + ')') + ' — ' + rp(i.nominal); }).join('<br>') + '</td></tr>' +
        '<tr><td>Metode</td><td>' + e(g.metode) + (g.noRef ? ' · Ref ' + e(g.noRef) : '') + '</td></tr>' + (g.catatan ? '<tr><td>Catatan</td><td>' + e(g.catatan) + '</td></tr>' : '') +
        '</table></td><td style="width:120px" class="qr">' + (qr || '') + '<div>Pindai untuk cek keaslian</div><div style="word-break:break-all">' + e(g.kode) + '</div></td></tr></table>' +
        '<table style="margin-top:12px"><tr><td><span class="jumlah">' + rp(g.jumlah) + '</span> &nbsp; <span class="stempel">LUNAS</span></td><td class="r" style="width:42%">' + e(tglIndo(g.tgl, true)) + '<br><br><br><br>(____________________)<br><span class="muted">Diverifikasi: ' + e(g.verifOleh || '') + '</span></td></tr></table>' +
        '</div><div class="foot">Kwitansi elektronik ' + e(g.app || 'SlipFlow') + ' · keaslian dapat dicek di ' + e(location.host + location.pathname) + '</div></body></html>';
    });
  }
};
