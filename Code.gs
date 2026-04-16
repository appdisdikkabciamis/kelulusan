// =========================================================
// PUSTAKA - Pusat Data Perpustakaan
// Google Apps Script — REST API Backend
// =========================================================

const SPREADSHEET_ID = '1zAbLr36TEfNfaJcEOC-QltFKnMpN7larxiGkjLbUXGQ';
const SHEET_DATA     = 'Data Perpustakaan';
const SHEET_SEKOLAH  = 'Data';

function normalizeHeader(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function toFieldKey(value) {
  const normalized = normalizeHeader(value).replace(/\s+/g, '_');
  return normalized || 'kolom_tanpa_nama';
}

function isTruthyOne(value) {
  return String(value === null || value === undefined ? '' : value).trim() === '1';
}

function findHeaderIndex(headers, aliases) {
  const normalizedAliases = aliases.map(normalizeHeader);
  return headers.findIndex(header => normalizedAliases.includes(header));
}

function getSekolahSheetRecords() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_SEKOLAH);

  if (!sheet || sheet.getLastRow() < 2 || sheet.getLastColumn() < 1) {
    return { success: false, message: 'Data sekolah belum tersedia.', records: [] };
  }

  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  const values = sheet.getRange(1, 1, lastRow, lastColumn).getValues();
  const headers = values[0].map(normalizeHeader);
  const rawHeaders = values[0].map(value => String(value || '').trim());

  const npsnIndex = findHeaderIndex(headers, ['npsn']);
  const namaIndex = findHeaderIndex(headers, [
    'nama sekolah',
    'nama satuan pendidikan',
    'nama',
    'sekolah'
  ]);
  const kecamatanIndex = findHeaderIndex(headers, [
    'kecamatan',
    'kec',
    'nama kecamatan'
  ]);
  const alamatIndex = findHeaderIndex(headers, [
    'alamat',
    'alamat sekolah',
    'alamat satuan pendidikan',
    'jalan',
    'alamat lengkap'
  ]);

  if (npsnIndex === -1 || namaIndex === -1) {
    return {
      success: false,
      message: 'Kolom NPSN atau nama sekolah tidak ditemukan pada sheet Data.',
      records: []
    };
  }

  const records = values.slice(1)
    .map(row => {
      const perpustakaanFields = [];
      const startColIndex = 4;
      const endColIndex = rawHeaders.length - 1;
      const kondisiRuangHeaders = [
        'Ruang Perpus Baik',
        'Ruang Perpus Rusak Ringan',
        'Ruang Perpus Rusak Sedang',
        'Ruang Perpus Rusak Berat',
        'Ruang Perpus Rusak Total'
      ];

      const normalizedHeaderMap = {};
      rawHeaders.forEach((header, index) => {
        normalizedHeaderMap[normalizeHeader(header)] = index;
      });

      const kondisiRuangPerpustakaan = kondisiRuangHeaders.find(header => {
        const headerIndex = normalizedHeaderMap[normalizeHeader(header)];
        return headerIndex !== undefined && isTruthyOne(row[headerIndex]);
      }) || '';

      for (let i = startColIndex; i <= endColIndex; i++) {
        const label = rawHeaders[i] || `Kolom ${i + 1}`;
        let value = row[i];

        if (value instanceof Date) {
          value = Utilities.formatDate(value, 'Asia/Jakarta', 'dd/MM/yyyy');
        } else if (value === null || value === undefined) {
          value = '';
        }

        perpustakaanFields.push({
          column: i + 1,
          key: toFieldKey(label),
          label,
          value: String(value).trim()
        });
      }

      perpustakaanFields.push({
        column: 0,
        key: 'kondisi_ruang_perpustakaan',
        label: 'Kondisi Ruang Perpustakaan',
        value: kondisiRuangPerpustakaan
      });

      return {
        npsn: String(row[npsnIndex] || '').trim(),
        nama: String(row[namaIndex] || '').trim(),
        kecamatan: kecamatanIndex === -1 ? '' : String(row[kecamatanIndex] || '').trim(),
        alamat: alamatIndex === -1 ? '' : String(row[alamatIndex] || '').trim(),
        perpustakaanFields
      };
    })
    .filter(row => row.npsn && row.nama);

  return { success: true, records };
}

// =========================================================
// HELPER: JSON Response dengan CORS
// =========================================================

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// =========================================================
// doGet — Handle GET Request
// Action: ?action=cariSekolah&npsn=XXXXXXXX
//         ?action=rekap
// =========================================================

function doGet(e) {
  const action = (e.parameter.action || '').toLowerCase();

  try {
    if (action === 'carisekolah') {
      const npsn = (e.parameter.npsn || '').trim();
      return jsonResponse(cariSekolahByNPSN(npsn));
    }

    if (action === 'carisekolahlist') {
      const query = (e.parameter.q || '').trim();
      return jsonResponse(cariSekolahList(query));
    }

    if (action === 'rekap') {
      return jsonResponse(getRekapData());
    }

    // Default: info API
    return jsonResponse({
      success: true,
      app    : 'PUSTAKA API',
      version: '2.0',
      endpoints: {
        'GET ?action=cariSekolah&npsn=XXXXXXXX': 'Cari sekolah berdasarkan NPSN',
        'GET ?action=cariSekolahList&q=kata_kunci': 'Cari daftar sekolah berdasarkan NPSN atau nama sekolah',
        'GET ?action=rekap'                     : 'Rekap data perpustakaan',
        'POST body:{action,data}'               : 'Simpan data perpustakaan'
      }
    });
  } catch (err) {
    return jsonResponse({ success: false, message: err.message });
  }
}

// =========================================================
// doPost — Handle POST Request
// Body JSON: { action: "simpan", data: { ...formData } }
// =========================================================

function doPost(e) {
  try {
    const body   = JSON.parse(e.postData.contents);
    const action = (body.action || '').toLowerCase();

    if (action === 'simpan') {
      return jsonResponse(simpanDataApar(body.data));
    }

    return jsonResponse({ success: false, message: 'Action tidak dikenali.' });
  } catch (err) {
    return jsonResponse({ success: false, message: 'Bad request: ' + err.message });
  }
}

// =========================================================
// INISIALISASI SPREADSHEET
// =========================================================

function initSpreadsheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  // ── Sheet Daftar Sekolah ──
  let sheetSekolah = ss.getSheetByName(SHEET_SEKOLAH);
  if (!sheetSekolah) {
    sheetSekolah = ss.insertSheet(SHEET_SEKOLAH);
    sheetSekolah.getRange(1, 1, 1, 3)
      .setValues([['NPSN', 'Nama Sekolah', 'Kecamatan']])
      .setBackground('#34a853').setFontColor('#fff').setFontWeight('bold');
    sheetSekolah.setFrozenRows(1);
  }

  // ── Sheet Data Perpustakaan ──
  let sheetData = ss.getSheetByName(SHEET_DATA);
  if (!sheetData) {
    sheetData = ss.insertSheet(SHEET_DATA);
    const h = [
      'Timestamp', 'NPSN', 'Nama Sekolah', 'Kecamatan',
      'Jml Total', 'Jml Baik', 'Jml Rusak', 'Jml Kedaluwarsa',
      'Kapasitas (kg)', 'Jenis Media', 'Tempat Penyimpanan',
      'Tgl Kedaluwarsa', 'Catatan'
    ];
    sheetData.getRange(1, 1, 1, h.length).setValues([h])
      .setBackground('#1a73e8').setFontColor('#fff').setFontWeight('bold');
    sheetData.setFrozenRows(1);
  }

  return { success: true, message: 'Spreadsheet berhasil diinisialisasi.' };
}

// =========================================================
// CARI SEKOLAH BY NPSN
// =========================================================

function cariSekolahByNPSN(npsn) {
  if (!npsn) return { success: false, message: 'NPSN tidak boleh kosong.' };

  const sekolahData = getSekolahSheetRecords();
  if (!sekolahData.success) {
    return { success: false, message: sekolahData.message };
  }

  const row = sekolahData.records.find(r => String(r.npsn).trim() === String(npsn).trim());

  if (!row) {
    return { success: false, message: 'NPSN tidak ditemukan. Pastikan NPSN sudah terdaftar.' };
  }

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  // --- Ambil Data Perpustakaan ---
  const sheetApar = ss.getSheetByName(SHEET_DATA);
  let aparList = [];
  let tidakMemilikiApar = false;
  let catatanTambahan = '';

  if (sheetApar && sheetApar.getLastRow() >= 2) {
    const rawApar = sheetApar.getRange(2, 1, sheetApar.getLastRow() - 1, 13).getValues();
    const myApars = rawApar.filter(r => String(r[1]).trim() === String(npsn).trim());
    
    if (myApars.length > 0) {
       // Ambil batch terbaru berdasarkan Timestamp
       let latestTs = new Date(Math.max(...myApars.filter(e => e[0] instanceof Date).map(e => new Date(e[0]).getTime())));
       // Jika timestamp aneh / bukan date, fallback manual
       if (isNaN(latestTs.getTime())) {
           latestTs = new Date(myApars[myApars.length - 1][0]);
       }
       
       const latestBatch = myApars.filter(e => new Date(e[0]).getTime() === latestTs.getTime() || String(e[0]) === String(myApars[myApars.length - 1][0]));
       
       if (latestBatch.length > 0) {
         if (latestBatch[0][10] === 'Tidak Memiliki Perpustakaan') {
           tidakMemilikiApar = true;
           catatanTambahan = latestBatch[0][12] || '';
         } else {
           catatanTambahan = latestBatch[0][12] || '';
           aparList = latestBatch.map(a => {
             let kondisi = '';
             if (a[5] === 1) kondisi = 'Baik';
             else if (a[6] === 1) kondisi = 'Rusak';
             else if (a[7] === 1) kondisi = 'Kedaluwarsa';
             
             let tglExpObj = a[11];
             let tglExpStr = '';
             if (tglExpObj && tglExpObj instanceof Date) {
                 const y = tglExpObj.getFullYear();
                 const m = String(tglExpObj.getMonth() + 1).padStart(2, '0');
                 const d = String(tglExpObj.getDate()).padStart(2, '0');
                 tglExpStr = `${y}-${m}-${d}`;
             } else {
                 tglExpStr = tglExpObj || '';
             }

             return {
               kondisi: kondisi,
               kapasitas: a[8],
               media: a[9],
               tempatPenyimpanan: a[10],
               tglExp: tglExpStr
             };
           });
         }
       }
    }
  }

  return {
    success: true,
    sekolah: {
      npsn     : row.npsn,
      nama     : row.nama,
      kecamatan: row.kecamatan,
      alamat   : row.alamat
    },
    perpustakaanData: row.perpustakaanFields,
    aparData: {
      sudahMengisi: (aparList.length > 0 || tidakMemilikiApar),
      tidakMemilikiApar: tidakMemilikiApar,
      catatanTambahan: catatanTambahan,
      apars: aparList
    }
  };
}

function cariSekolahList(query) {
  const sekolahData = getSekolahSheetRecords();
  if (!sekolahData.success) {
    return { success: false, message: sekolahData.message, sekolahs: [] };
  }

  const q = String(query || '').trim().toLowerCase();
  const sekolahs = sekolahData.records
    .filter(r => {
      if (!q) return true;
      const npsn = String(r.npsn || '').trim().toLowerCase();
      const nama = String(r.nama || '').trim().toLowerCase();
      return npsn.includes(q) || nama.includes(q);
    })
    .slice(0, q ? 20 : 1000)
    .map(r => ({
      npsn: r.npsn,
      nama: r.nama,
      kecamatan: r.kecamatan,
      alamat: r.alamat
    }));

  return { success: true, sekolahs };
}

// =========================================================
// SIMPAN DATA PERPUSTAKAAN
// =========================================================

function simpanDataApar(d) {
  if (!d || !d.npsn || !d.namaSekolah) {
    return { success: false, message: 'Data tidak lengkap.' };
  }

  const ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_DATA);

  if (!sheet) return { success: false, message: 'Sheet Data Perpustakaan tidak ditemukan.' };

  // --- MENGHAPUS DATA LAMA UNTUK NPSN INI ---
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    const dataRange = sheet.getRange(2, 1, lastRow - 1, 2); // Ambil kolom Timestamp & NPSN
    const vals = dataRange.getValues();
    // Looping mundur (dari bawah ke atas) agar penghapusan baris tidak menggeser index yang sedang diperiksa
    for (let i = vals.length - 1; i >= 0; i--) {
       if (String(vals[i][1]).trim() === String(d.npsn).trim()) {
          sheet.deleteRow(i + 2); // +2 karena baris spreadsheet dimulai dari index 1, dan ada baris header.
       }
    }
  }

  const ts = new Date();

  if (d.tidakMemilikiApar) {
    // Sekolah tidak memiliki perpustakaan — simpan 1 baris dengan keterangan khusus
    sheet.appendRow([
      ts,
      d.npsn, d.namaSekolah, d.kecamatan,
      0, 0, 0, 0,
      '-', '-', 'Tidak Memiliki Perpustakaan',
      '-',
      d.catatanTambahan || ''
    ]);
    const lr = sheet.getLastRow();
    if (lr % 2 === 0) sheet.getRange(lr, 1, 1, 13).setBackground('#f8f9fa');
  } else {
    if (!d.apars || !Array.isArray(d.apars) || d.apars.length === 0) {
      return { success: false, message: 'Data perpustakaan tidak lengkap.' };
    }
    d.apars.forEach(apar => {
        sheet.appendRow([
          ts,
          d.npsn, d.namaSekolah, d.kecamatan,
          1, // Jml Total per baris ini selalu 1
          apar.kondisi === 'Baik' ? 1 : 0,
          apar.kondisi === 'Rusak' ? 1 : 0,
          apar.kondisi === 'Kedaluwarsa' ? 1 : 0,
          apar.kapasitas, apar.media, apar.tempatPenyimpanan,
          apar.tglExp,
          d.catatanTambahan
        ]);
        
        // Zebra stripe
        const lr = sheet.getLastRow();
        if (lr % 2 === 0) sheet.getRange(lr, 1, 1, 13).setBackground('#f8f9fa');
    });
  }

  return {
    success  : true,
    message  : 'Data perpustakaan berhasil disimpan dan diperbarui!',
    timestamp: Utilities.formatDate(ts, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss')
  };
}

// =========================================================
// REKAP DATA UNTUK DASHBOARD
// =========================================================

function getRekapData() {
  const ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  
  const sheetSekolah = ss.getSheetByName(SHEET_SEKOLAH);
  let allSekolah = [];
  if (sheetSekolah && sheetSekolah.getLastRow() >= 2) {
    allSekolah = sheetSekolah.getRange(2, 1, sheetSekolah.getLastRow() - 1, 3).getValues();
  }
  
  const sheetData = ss.getSheetByName(SHEET_DATA);
  let raw = [];
  if (sheetData && sheetData.getLastRow() >= 2) {
    raw = sheetData.getRange(2, 1, sheetData.getLastRow() - 1, 19).getValues().filter(r => r[1] !== '');
  }

  // Kelompokkan data perpustakaan per NPSN (karena 1 NPSN bisa > 1 baris sekarang)
  const mapPerpustakaan = {};
  raw.forEach(r => {
    const npsn = String(r[1]).trim();
    if (!mapPerpustakaan[npsn]) {
      mapPerpustakaan[npsn] = { total: 0, baik: 0, rusak: 0, kedaluwarsa: 0, timestamp: r[0] };
    }
    // Update timestamp ke yang paling baru jika ada
    if (new Date(r[0]) > new Date(mapPerpustakaan[npsn].timestamp)) {
       mapPerpustakaan[npsn].timestamp = r[0];
    }
    
    mapPerpustakaan[npsn].total += parseInt(r[7]) || 0;
    mapPerpustakaan[npsn].baik += parseInt(r[8]) || 0;
    mapPerpustakaan[npsn].rusak += parseInt(r[9]) || 0;
    mapPerpustakaan[npsn].kedaluwarsa += parseInt(r[10]) || 0;
  });

  let sudahMengisi = 0;
  let totalApar = 0, aparBaik = 0, aparRusak = 0, aparKedaluwarsa = 0;
  const kecamatanData = {};
  const rows = [];

  // Proses semua sekolah untuk status dan statistik
  allSekolah.forEach(s => {
    const npsn = String(s[0]).trim();
    const nama = s[1];
    const kec = s[2] || 'Tidak diketahui';
    
    if (!kecamatanData[kec]) {
      kecamatanData[kec] = { total: 0, sudah: 0 };
    }
    kecamatanData[kec].total++;
    
    let status = 'Belum Mengisi';
    let r = mapPerpustakaan[npsn];
    
    if (r) {
      status = 'Sudah Mengisi';
      sudahMengisi++;
      kecamatanData[kec].sudah++;
      
      totalApar += r.total;
      aparBaik += r.baik;
      aparRusak += r.rusak;
      aparKedaluwarsa += r.kedaluwarsa;
    }
    
    rows.push([npsn, nama, kec, status]);
  });

  return {
    success: true,
    data: {
      totalSchools: allSekolah.length,
      sudahMengisi: sudahMengisi,
      belumMengisi: allSekolah.length - sudahMengisi,
      totalApar, aparBaik, aparRusak, aparKedaluwarsa,
      persentaseBaik: totalApar > 0 ? Math.round((aparBaik/totalApar)*100) : 0,
      kecamatanData: kecamatanData,
      rows: rows
    }
  };
}

// =========================================================
// INISIALISASI SPREADSHEET (Pembuat Tabel Otomatis)
// =========================================================

function initSpreadsheet() {
  const SPREADSHEET_ID = '1zAbLr36TEfNfaJcEOC-QltFKnMpN7larxiGkjLbUXGQ'; // Ganti jika ID Spreadsheet berbeda
  const SHEET_SEKOLAH  = 'Data';
  const SHEET_DATA     = 'Data Perpustakaan';

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  // ── Membuat Sheet Daftar Sekolah ──
  let sheetSekolah = ss.getSheetByName(SHEET_SEKOLAH);
  if (!sheetSekolah) {
    sheetSekolah = ss.insertSheet(SHEET_SEKOLAH);
    sheetSekolah.getRange(1, 1, 1, 3)
      .setValues([['NPSN', 'Nama Sekolah', 'Kecamatan']])
      .setBackground('#34a853').setFontColor('#fff').setFontWeight('bold');
    sheetSekolah.setFrozenRows(1);
  }

  // ── Membuat Sheet Data Perpustakaan ──
  let sheetData = ss.getSheetByName(SHEET_DATA);
  if (!sheetData) {
    sheetData = ss.insertSheet(SHEET_DATA);
    const h = [
      'Timestamp', 'NPSN', 'Nama Sekolah', 'Kecamatan',
      'Jml Total', 'Jml Baik', 'Jml Rusak', 'Jml Kedaluwarsa',
      'Kapasitas (kg)', 'Jenis Media', 'Tempat Penyimpanan',
      'Tgl Kedaluwarsa', 'Catatan'
    ];
    sheetData.getRange(1, 1, 1, h.length).setValues([h])
      .setBackground('#1a73e8').setFontColor('#fff').setFontWeight('bold');
    sheetData.setFrozenRows(1);
  }

  return { success: true, message: 'Spreadsheet berhasil diinisialisasi.' };
}
