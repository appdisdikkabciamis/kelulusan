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

function toDisplayHeader(fieldKey) {
  return String(fieldKey || '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeSubmittedValue(value) {
  return String(value === null || value === undefined ? '' : value).trim();
}

const FIELD_ALIASES = {
  jumlah_guru_dan_tenaga_kependidikan: [
    'jumlah guru dan tenaga kependidikan',
    'jumlah guru tenaga kependidikan',
    'jumlah gtk',
    'jumlah guru dan tendik'
  ],
  jumlah_siswa: [
    'jumlah siswa',
    'jumlah peserta didik'
  ],
  ketersediaan_perpustakaan: [
    'ketersediaan perpustakaan',
    'apakah memiliki perpustakaan',
    'memiliki perpustakaan'
  ],
  jenis_perpustakaan: ['jenis perpustakaan'],
  sub_jenis_perpustakaan: ['sub jenis perpustakaan'],
  jumlah_karyawan: ['jumlah karyawan'],
  nomor_pokok_perpustakaan_npp: [
    'nomor pokok perpustakaan npp',
    'nomor pokok perpustakaan',
    'npp'
  ],
  nama_perpustakaan: ['nama perpustakaan'],
  jumlah_judul_koleksi_tercetak: ['jumlah judul koleksi tercetak'],
  jumlah_eksemplar_koleksi_tercetak: ['jumlah eksemplar koleksi tercetak'],
  jumlah_judul_koleksi_digital: ['jumlah judul koleksi digital'],
  jumlah_eksemplar_koleksi_digital: ['jumlah eksemplar koleksi digital'],
  penambahan_jumlah_judul_koleksi_tercetak_dalam_1_tahun_terakhir: ['penambahan jumlah judul koleksi tercetak dalam 1 tahun terakhir'],
  penambahan_jumlah_eksemplar_koleksi_tercetak_dalam_1_tahun_terakhir: ['penambahan jumlah eksemplar koleksi tercetak dalam 1 tahun terakhir'],
  penambahan_jumlah_judul_koleksi_digital_dalam_1_tahun_terakhir: ['penambahan jumlah judul koleksi digital dalam 1 tahun terakhir'],
  penambahan_jumlah_eksemplar_koleksi_digital_dalam_1_tahun_terakhir: ['penambahan jumlah eksemplar koleksi digital dalam 1 tahun terakhir'],
  jumlah_anggaran_pengembangan_koleksi_tercetak_dan_digital_dalam_1_tahun_terakhir_yang_berasal_dari_dana_bos: ['jumlah anggaran pengembangan koleksi tercetak dan digital dalam 1 tahun terakhir yang berasal dari dana bos'],
  jumlah_anggaran_pengembangan_koleksi_tercetak_dan_digital_dalam_1_tahun_terakhir_yang_berasal_dari_dana_non_bos: ['jumlah anggaran pengembangan koleksi tercetak dan digital dalam 1 tahun terakhir yang berasal dari dana non bos'],
  jumlah_anggaran_pengembangan_koleksi_tercetak_dan_digital_dalam_1_tahun_terakhir: ['jumlah anggaran pengembangan koleksi tercetak dan digital dalam 1 tahun terakhir'],
  jumlah_tenaga_perpustakaan_memiliki_kualifikasi_pendidikan_ilmu_perpustakaan_orang: [
    'jumlah tenaga perpustakaan memiliki kualifikasi pendidikan ilmu perpustakaan orang',
    'jumlah tenaga perpustakaan memiliki kualifikasi pendidikan ilmu perpustakaan'
  ],
  jumlah_tenaga_perpustakaan_tidak_memiliki_kualifikasi_pendidikan_ilmu_perpustakaan_orang: [
    'jumlah tenaga perpustakaan tidak memiliki kualifikasi pendidikan ilmu perpustakaan orang',
    'jumlah tenaga perpustakaan tidak memiliki kualifikasi pendidikan ilmu perpustakaan'
  ],
  jumlah_tenaga_perpustakaan_yang_mengikuti_kegiatan_pengembangan_keprofesian_berkelanjutan_pkb_di_bidang_perpustakaan_dalam_1_tahun_terakhir_orang: [
    'jumlah tenaga perpustakaan yang mengikuti kegiatan pengembangan keprofesian berkelanjutan pkb di bidang perpustakaan dalam 1 tahun terakhir orang',
    'jumlah tenaga perpustakaan yang mengikuti kegiatan pengembangan keprofesian berkelanjutan pkb di bidang perpustakaan dalam 1 tahun terakhir'
  ],
  jumlah_anggaran_pengembangan_keprofesian_diklat_tenaga_perpustakaan_dalam_1_tahun_terakhir: ['jumlah anggaran pengembangan keprofesian diklat tenaga perpustakaan dalam 1 tahun terakhir'],
  jumlah_peserta_kegiatan_penguatan_budaya_baca_dan_peningkatan_kecakapan_literasi_dalam_1_tahun_terakhir_orang: [
    'jumlah peserta kegiatan penguatan budaya baca dan peningkatan kecakapan literasi dalam 1 tahun terakhir orang',
    'jumlah peserta kegiatan penguatan budaya baca dan peningkatan kecakapan literasi dalam 1 tahun terakhir'
  ],
  jumlah_pemustaka_dari_satuan_pendidikan_atau_masyarakat_yang_memanfaatkan_perpustakaan_secara_luring_dan_atau_daring_dalam_1_tahun_terakhir_orang: [
    'jumlah pemustaka dari satuan pendidikan atau masyarakat yang memanfaatkan perpustakaan secara luring dan atau daring dalam 1 tahun terakhir orang',
    'jumlah pemustaka dari satuan pendidikan atau masyarakat yang memanfaatkan perpustakaan secara luring dan atau daring dalam 1 tahun terakhir'
  ],
  jumlah_pemustaka_yang_menggunakan_fasilitas_sarana_tik_di_perpustakaan_dalam_1_tahun_terakhir_orang: [
    'jumlah pemustaka yang menggunakan fasilitas sarana tik di perpustakaan dalam 1 tahun terakhir orang',
    'jumlah pemustaka yang menggunakan fasilitas sarana tik di perpustakaan dalam 1 tahun terakhir'
  ],
  jumlah_judul_koleksi_tercetak_yang_dimanfaatkan_dalam_1_tahun_terakhir: ['jumlah judul koleksi tercetak yang dimanfaatkan dalam 1 tahun terakhir'],
  jumlah_eksemplar_koleksi_tercetak_yang_dimanfaatkan_dalam_1_tahun_terakhir: ['jumlah eksemplar koleksi tercetak yang dimanfaatkan dalam 1 tahun terakhir'],
  jumlah_judul_koleksi_digital_yang_dimanfaatkan_dalam_1_tahun_terakhir: ['jumlah judul koleksi digital yang dimanfaatkan dalam 1 tahun terakhir'],
  jumlah_eksemplar_koleksi_digital_yang_dimanfaatkan_dalam_1_tahun_terakhir: ['jumlah eksemplar koleksi digital yang dimanfaatkan dalam 1 tahun terakhir'],
  jumlah_kegiatan_penguatan_budaya_baca_dan_peningkatan_kecakapan_literasi_dalam_1_tahun_terakhir: ['jumlah kegiatan penguatan budaya baca dan peningkatan kecakapan literasi dalam 1 tahun terakhir'],
  jumlah_kolaborasi_kerja_sama_perpustakaan_dengan_pihak_eksternal_dalam_rangka_peningkatan_pelayanan_dan_pengembangan_perpustakaan_dalam_1_tahun_terakhir_kegiatan_kerja_sama: [
    'jumlah kolaborasi kerja sama perpustakaan dengan pihak eksternal dalam rangka peningkatan pelayanan dan pengembangan perpustakaan dalam 1 tahun terakhir kegiatan kerja sama',
    'jumlah kolaborasi kerja sama perpustakaan dengan pihak eksternal dalam rangka peningkatan pelayanan dan pengembangan perpustakaan dalam 1 tahun terakhir'
  ],
  jumlah_variasi_layanan_yang_tersedia_fisik_dan_digital: ['jumlah variasi layanan yang tersedia fisik dan digital'],
  jumlah_kebijakan_dan_prosedur_pelayanan_perpustakaan_dokumen: [
    'jumlah kebijakan dan prosedur pelayanan perpustakaan dokumen',
    'jumlah kebijakan dan prosedur pelayanan perpustakaan'
  ],
  jumlah_peraturan_daerah_kebijakan_tentang_perpustakaan: ['jumlah peraturan daerah kebijakan tentang perpustakaan'],
  jumlah_anggaran_untuk_peningkatan_pelayanan_dan_pengelolaan_perpustakaan_selama_1_tahun_terakhir: ['jumlah anggaran untuk peningkatan pelayanan dan pengelolaan perpustakaan selama 1 tahun terakhir'],
  nama_lengkap_pengisi_kuesioner: ['nama lengkap pengisi kuesioner'],
  kontak_pengisi_kuesioner_whatsapp_aktif: [
    'kontak pengisi kuesioner whatsapp aktif',
    'kontak pengisi kuesioner wa aktif'
  ],
  kondisi_ruang_perpustakaan: ['kondisi ruang perpustakaan'],
  jenis_bangunan: ['jenis bangunan', 'jenis bangunan yang digunakan saat ini'],
  jenis_bangunan_lainnya: ['jenis bangunan lainnya', 'lainnya'],
  status_penggunaan_ruang_perpustakaan: ['status penggunaan ruang perpustakaan', 'bagaimana status penggunaan ruang perpustakaan saat ini']
};

function normalizeFieldIdentity(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' dan ')
    .replace(/[()\/.-]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\b(orang|dokumen|kegiatan kerja sama)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeFieldIdentity(value) {
  return normalizeFieldIdentity(value)
    .split(' ')
    .filter(Boolean);
}

function getFieldCandidateLabels(fieldKey) {
  return [fieldKey, toDisplayHeader(fieldKey)].concat(FIELD_ALIASES[fieldKey] || []);
}

function scoreFieldIdentityMatch(sourceValue, candidateValue) {
  const source = normalizeFieldIdentity(sourceValue);
  const candidate = normalizeFieldIdentity(candidateValue);
  if (!source || !candidate) return 0;
  if (source === candidate) return 1;

  const sourceTokens = tokenizeFieldIdentity(source);
  const candidateTokens = tokenizeFieldIdentity(candidate);
  if (!sourceTokens.length || !candidateTokens.length) return 0;

  const shared = sourceTokens.filter(token => candidateTokens.includes(token)).length;
  if (!shared) return 0;

  const coverage = shared / Math.max(sourceTokens.length, candidateTokens.length);
  const inclusionBonus = source.includes(candidate) || candidate.includes(source) ? 0.2 : 0;
  return Math.min(1, coverage + inclusionBonus);
}

function findBestFieldKeyMatch(value) {
  let bestFieldKey = '';
  let bestScore = 0;
  let secondBestScore = 0;

  Object.keys(FIELD_ALIASES).forEach(fieldKey => {
    const score = getFieldCandidateLabels(fieldKey)
      .reduce((maxScore, candidate) => Math.max(maxScore, scoreFieldIdentityMatch(value, candidate)), 0);

    if (score > bestScore) {
      secondBestScore = bestScore;
      bestScore = score;
      bestFieldKey = fieldKey;
    } else if (score > secondBestScore) {
      secondBestScore = score;
    }
  });

  if (bestScore >= 0.6 && bestScore - secondBestScore >= 0.15) {
    return bestFieldKey;
  }

  return '';
}

function buildFieldAliasLookup() {
  const lookup = {};

  Object.keys(FIELD_ALIASES).forEach(fieldKey => {
    const aliases = [fieldKey, toDisplayHeader(fieldKey)].concat(FIELD_ALIASES[fieldKey] || []);
    aliases.forEach(alias => {
      const normalizedAlias = normalizeFieldIdentity(alias);
      if (normalizedAlias) {
        lookup[normalizedAlias] = fieldKey;
      }
    });
  });

  return lookup;
}

const FIELD_ALIAS_LOOKUP = buildFieldAliasLookup();

function resolveFieldKey(value) {
  const normalized = normalizeFieldIdentity(value);
  return FIELD_ALIAS_LOOKUP[normalized] || findBestFieldKeyMatch(value) || toFieldKey(value);
}

function findColumnIndexByFieldKey(headers, fieldKey) {
  const aliases = [fieldKey, toDisplayHeader(fieldKey)].concat(FIELD_ALIASES[fieldKey] || []);
  const normalizedAliases = aliases
    .map(normalizeFieldIdentity)
    .filter(Boolean);

  const exactIndex = headers.findIndex(header => normalizedAliases.includes(normalizeFieldIdentity(header)));
  if (exactIndex !== -1) {
    return exactIndex;
  }

  let bestIndex = -1;
  let bestScore = 0;

  headers.forEach((header, index) => {
    const score = aliases.reduce((maxScore, alias) => {
      return Math.max(maxScore, scoreFieldIdentityMatch(header, alias));
    }, 0);

    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });

  return bestScore >= 0.6 ? bestIndex : -1;
}

function setKondisiRuangPerpustakaanColumns(updatedRow, headerValues, selectedValue) {
  const kondisiHeaderMap = {
    'Ruang Perpus Baik': ['ruang perpus baik'],
    'Ruang Perpus Rusak Ringan': ['ruang perpus rusak ringan'],
    'Ruang Perpus Rusak Sedang': ['ruang perpus rusak sedang'],
    'Ruang Perpus Rusak Berat': ['ruang perpus rusak berat'],
    'Ruang Perpus Rusak Total': ['ruang perpus rusak total']
  };

  const selected = String(selectedValue || '').trim();
  Object.keys(kondisiHeaderMap).forEach(headerLabel => {
    const columnIndex = findHeaderIndex(
      headerValues.map(normalizeHeader),
      kondisiHeaderMap[headerLabel]
    );

    if (columnIndex !== -1) {
      updatedRow[columnIndex] = selected === headerLabel ? '1' : '0';
    }
  });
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
  const bentukPendidikanIndex = findHeaderIndex(headers, [
    'bentuk pendidikan'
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
      const endColIndex = rawHeaders.length - 1;
      const knownIndices = [npsnIndex, namaIndex, kecamatanIndex, alamatIndex];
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

      for (let i = 0; i <= endColIndex; i++) {
        if (knownIndices.includes(i)) continue;
        const label = rawHeaders[i] || `Kolom ${i + 1}`;
        let value = row[i];

        if (value instanceof Date) {
          value = Utilities.formatDate(value, 'Asia/Jakarta', 'dd/MM/yyyy');
        } else if (value === null || value === undefined) {
          value = '';
        }

          perpustakaanFields.push({
            column: i + 1,
            key: resolveFieldKey(label),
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
        bentukPendidikan: bentukPendidikanIndex === -1 ? '' : String(row[bentukPendidikanIndex] || '').trim(),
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
    if (!action) {
      return HtmlService
        .createHtmlOutputFromFile('index')
        .setTitle('PUSTAKA - Pusat Data Perpustakaan')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }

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
      bentukPendidikan: row.bentukPendidikan,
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
      kecamatan: r.kecamatan
    }));

  return { success: true, sekolahs };
}

// =========================================================
// SIMPAN DATA PERPUSTAKAAN
// =========================================================

function simpanDataApar(d) {
  if (!d || !d.npsn || !d.namaSekolah || !d.formFields) {
    return { success: false, message: 'Data tidak lengkap.' };
  }

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheetByName(SHEET_SEKOLAH);

  if (!sheet) {
    return { success: false, message: 'Sheet Data tidak ditemukan.' };
  }

  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  if (lastRow < 2 || lastColumn < 1) {
    return { success: false, message: 'Sheet Data belum memiliki data sekolah.' };
  }

  const headerValues = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  const normalizedHeaders = headerValues.map(normalizeHeader);
  const npsnIndex = findHeaderIndex(normalizedHeaders, ['npsn']);

  if (npsnIndex === -1) {
    return { success: false, message: 'Kolom NPSN tidak ditemukan pada sheet Data.' };
  }

  const npsnColumnValues = sheet.getRange(2, npsnIndex + 1, lastRow - 1, 1).getValues();
  const targetRowOffset = npsnColumnValues.findIndex(row => String(row[0] || '').trim() === String(d.npsn).trim());
  if (targetRowOffset === -1) {
    return { success: false, message: 'Baris sekolah dengan NPSN tersebut tidak ditemukan pada sheet Data.' };
  }

  const targetRow = targetRowOffset + 2;
  const rowValues = sheet.getRange(targetRow, 1, 1, lastColumn).getValues()[0];
  const formFields = d.formFields || {};
  const updatedRow = rowValues.slice();
  const now = new Date();

  Object.keys(formFields).forEach(fieldKey => {
    if (['npsn', 'npsnterpilih', 'namasekolah', 'kecamatan', 'alamat'].includes(String(fieldKey || '').replace(/[^a-z0-9]/gi, '').toLowerCase())) {
      return;
    }

    if (fieldKey === 'kondisi_ruang_perpustakaan') {
      setKondisiRuangPerpustakaanColumns(updatedRow, headerValues, formFields[fieldKey]);
      return;
    }

    const columnIndex = findColumnIndexByFieldKey(headerValues, fieldKey);
    if (columnIndex !== -1) {
      updatedRow[columnIndex] = normalizeSubmittedValue(formFields[fieldKey]);
    }
  });

  const alamatIndex = findHeaderIndex(normalizedHeaders, [
    'alamat',
    'alamat sekolah',
    'alamat satuan pendidikan',
    'jalan',
    'alamat lengkap'
  ]);
  if (alamatIndex !== -1) {
    updatedRow[alamatIndex] = normalizeSubmittedValue(d.alamat);
  }

  const waktuUpdateIndex = findHeaderIndex(normalizedHeaders, [
    'waktu update',
    'last update',
    'updated at',
    'tanggal update'
  ]);
  if (waktuUpdateIndex !== -1) {
    updatedRow[waktuUpdateIndex] = now;
  }

  sheet.getRange(targetRow, 1, 1, lastColumn).setValues([updatedRow]);

  return {
    success: true,
    message: 'Data perpustakaan berhasil disimpan.',
    timestamp: Utilities.formatDate(now, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss')
  };
}

// =========================================================
// REKAP DATA UNTUK DASHBOARD
// =========================================================

function getRekapData() {
  const sekolahData = getSekolahSheetRecords();
  if (!sekolahData.success) {
    return { success: false, message: sekolahData.message, data: null };
  }

  let sudahMengisi = 0;
  const totalApar = 0;
  const aparBaik = 0;
  const aparRusak = 0;
  const aparKedaluwarsa = 0;
  const kecamatanData = {};
  const rows = [];

  sekolahData.records.forEach(record => {
    const kec = record.kecamatan || 'Tidak diketahui';
    const bentukPendidikan = record.bentukPendidikan || '';
    const ketersediaanField = (record.perpustakaanFields || []).find(field => field.key === 'ketersediaan_perpustakaan');
    const status = String(ketersediaanField && ketersediaanField.value || '').trim() ? 'Sudah Mengisi' : 'Belum Mengisi';

    if (!kecamatanData[kec]) {
      kecamatanData[kec] = { total: 0, sudah: 0 };
    }
    kecamatanData[kec].total++;

    if (status === 'Sudah Mengisi') {
      sudahMengisi++;
      kecamatanData[kec].sudah++;
    }

    rows.push({
      npsn: record.npsn,
      nama: record.nama,
      bentukPendidikan: bentukPendidikan,
      kecamatan: kec,
      status: status
    });
  });

  return {
    success: true,
    data: {
      totalSchools: sekolahData.records.length,
      sudahMengisi: sudahMengisi,
      belumMengisi: sekolahData.records.length - sudahMengisi,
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
