// =========================================================
// PUSTAKA - Pusat Data Perpustakaan
// Google Apps Script — REST API Backend
// =========================================================

const SPREADSHEET_ID = '1e_B_B5OavaHXFkWomEQH-s8bJUjcwP7DA_50XMhc0xk';
const SHEET_DATA_ALIASES = ['Data Sekolah', 'Data_SPPG'];

function getDataSheet(ss) {
  for (const sheetName of SHEET_DATA_ALIASES) {
    const sheet = ss.getSheetByName(sheetName);
    if (sheet) return sheet;
  }

  return null;
}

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

function parseSubmittedNumber(value) {
  if (typeof value === 'number') return value;

  const normalized = normalizeSubmittedValue(value).replace(',', '.');
  if (!normalized) return NaN;

  return Number(normalized);
}

function parseSheetNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;

  const raw = String(value === null || value === undefined ? '' : value).trim();
  const normalized = raw.includes(',')
    ? raw.replace(/\./g, '').replace(',', '.')
    : raw;
  const number = Number(normalized);
  return Number.isFinite(number) ? number : 0;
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
  status_penggunaan_ruang_perpustakaan: ['status penggunaan ruang perpustakaan', 'bagaimana status penggunaan ruang perpustakaan saat ini'],
  penggunaan_lpg_5_5_kg: [
    'penggunaan lpg 5 5 kg',
    'penggunaan gas lpg tabung 5 5 kg',
    'jumlah tabung lpg 5 5 kg',
    'tabung 5 5 kg'
  ],
  penggunaan_lpg_12_kg: [
    'penggunaan lpg 12 kg',
    'penggunaan gas lpg tabung 12 kg',
    'jumlah tabung lpg 12 kg',
    'tabung 12 kg'
  ],
  penggunaan_lpg_50_kg: [
    'penggunaan lpg 50 kg',
    'penggunaan gas lpg tabung 50 kg',
    'jumlah tabung lpg 50 kg',
    'tabung 50 kg'
  ],
  total_penggunaan_lpg_kg: [
    'total penggunaan lpg kg',
    'total penggunaan gas lpg kg',
    'total penggunaan dalam kg',
    'total kg lpg'
  ],
  terjadi_kelangkaan_lpg: [
    'kondisi ketersediaan',
    'kondisi ketersediaan lpg',
    'terjadi kelangkaan lpg',
    'terjadi kelangkaan gas lpg',
    'apakah terjadi kelangkaan gas lpg',
    'kondisi ketersediaan gas lpg',
    'kelangkaan gas lpg',
    'ketersediaan lpg'
  ]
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

function ensureColumns(sheet, headerValues, requiredHeaders) {
  const existingHeaders = headerValues.slice();
  const normalizedHeaders = existingHeaders.map(normalizeFieldIdentity);
  const headersToAdd = requiredHeaders.filter(header => {
    return !normalizedHeaders.includes(normalizeFieldIdentity(header));
  });

  if (!headersToAdd.length) {
    return existingHeaders;
  }

  const startColumn = existingHeaders.length + 1;
  sheet.getRange(1, startColumn, 1, headersToAdd.length).setValues([headersToAdd])
    .setBackground('#159646')
    .setFontColor('#fff')
    .setFontWeight('bold');

  return existingHeaders.concat(headersToAdd);
}

function deleteColumnsByHeaders(sheet, headerValues, headersToDelete) {
  const normalizedDeleteHeaders = headersToDelete.map(normalizeFieldIdentity);
  const deleteIndexes = [];

  headerValues.forEach((header, index) => {
    if (normalizedDeleteHeaders.includes(normalizeFieldIdentity(header))) {
      deleteIndexes.push(index + 1);
    }
  });

  deleteIndexes.sort((a, b) => b - a).forEach(columnIndex => {
    sheet.deleteColumn(columnIndex);
  });

  if (!deleteIndexes.length) {
    return headerValues;
  }

  return sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
}

function getSekolahSheetRecords() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = getDataSheet(ss);

  if (!sheet || sheet.getLastRow() < 2 || sheet.getLastColumn() < 1) {
    return { success: false, message: 'Sheet Data Sekolah tidak ditemukan atau belum tersedia.', records: [] };
  }

  const lastRow = sheet.getLastRow();
  const lastColumn = sheet.getLastColumn();
  const values = sheet.getRange(1, 1, lastRow, lastColumn).getValues();
  const headers = values[0].map(normalizeHeader);
  const rawHeaders = values[0].map(value => String(value || '').trim());

  const npsnIndex = findHeaderIndex(headers, [
    'npsn'
  ]);
  const namaIndex = findHeaderIndex(headers, [
    'nama',
    'nama sekolah'
  ]);
  const statusSekolahIndex = findHeaderIndex(headers, [
    'status_sekolah',
    'Status Sekolah',
    'status'
  ]);
  const jumlahPesertaDidikIndex = findHeaderIndex(headers, [
    'jumlah_peserta_didik',
    'jumlah peserta didik',
    'jumlah siswa',
    'jumlah_siswa'
  ]);
  const jumlahPesertaLulusIndex = findHeaderIndex(headers, [
    'jumlah_peserta_lulus',
    'jumlah peserta lulus',
    'jumlah lulus'
  ]);

  const kecamatanIndex = findHeaderIndex(headers, [
    'kecamatan Sekolah',
    'kecamatan',
    'kec',
    'nama kecamatan'
  ]);
  const kelurahanDesaIndex = findHeaderIndex(headers, [
    'kelurahan desa Sekolah',
    'kelurahan/desa Sekolah',
    'kelurahan Sekolah',
    'desa Sekolah',
    'kelurahan desa',
    'kelurahan/desa',
    'kelurahan',
    'desa'
  ]);
  const bentukPendidikanIndex = findHeaderIndex(headers, [
    'bentuk pendidikan'
  ]);
  const alamatIndex = findHeaderIndex(headers, [
    'alamat Sekolah',
    'alamat',
    'jalan',
    'alamat lengkap'
  ]);

  if (npsnIndex === -1) {
    return {
      success: false,
      message: 'Kolom NPSN tidak ditemukan pada sheet Data Sekolah.',
      records: []
    };
  }

  const records = values.slice(1)
    .map(row => {
      const perpustakaanFields = [];
      const endColIndex = rawHeaders.length - 1;
      const knownIndices = [npsnIndex, namaIndex, statusSekolahIndex, kecamatanIndex, kelurahanDesaIndex, jumlahPesertaDidikIndex, jumlahPesertaLulusIndex];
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
          value = Utilities.formatDate(value, 'Asia/Jakarta', 'dd/MM/yyyy HH:mm:ss');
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

      const npsn = String(row[npsnIndex] || '').trim();
      const nama = namaIndex === -1 ? '' : String(row[namaIndex] || '').trim();

      return {
        npsn: npsn,
        nama: nama,
        statusSekolah: statusSekolahIndex === -1 ? '' : String(row[statusSekolahIndex] || '').trim(),
        kecamatan: kecamatanIndex === -1 ? '' : String(row[kecamatanIndex] || '').trim(),
        kelurahanDesa: kelurahanDesaIndex === -1 ? '' : String(row[kelurahanDesaIndex] || '').trim(),
        alamat: alamatIndex === -1 ? '' : String(row[alamatIndex] || '').trim(),
        jumlahPesertaDidik: jumlahPesertaDidikIndex === -1 ? '' : String(row[jumlahPesertaDidikIndex] || '').trim(),
        jumlahPesertaLulus: jumlahPesertaLulusIndex === -1 ? '' : String(row[jumlahPesertaLulusIndex] || '').trim(),
        perpustakaanFields
      };
    })
    .filter(row => row.nama);

  return { success: true, records };
}

function getSppgListRecords() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = getDataSheet(ss);

  if (!sheet || sheet.getLastRow() < 2 || sheet.getLastColumn() < 1) {
    return { success: false, message: 'Sheet Data Sekolah tidak ditemukan atau belum tersedia.', records: [] };
  }

  const lastRow = sheet.getLastRow();
  let lastColumn = sheet.getLastColumn();
  const values = sheet.getRange(1, 1, lastRow, lastColumn).getValues();
  const headers = values[0].map(normalizeHeader);

  const npsnIndex = findHeaderIndex(headers, ['npsn', 'npsn sekolah']);
  const namaIndex = findHeaderIndex(headers, ['nama', 'nama sekolah']);
  const statusSekolahIndex = findHeaderIndex(headers, [
    'status_sekolah',
    'Status Sekolah',
    'status'
  ]);
  const kecamatanIndex = findHeaderIndex(headers, ['kecamatan Sekolah', 'kecamatan']);
  const kelurahanDesaIndex = findHeaderIndex(headers, [
    'kelurahan desa Sekolah',
    'kelurahan/desa Sekolah',
    'kelurahan Sekolah',
    'desa Sekolah',
    'kelurahan desa',
    'kelurahan/desa'
  ]);
  const alamatIndex = findHeaderIndex(headers, ['alamat Sekolah', 'alamat']);

  const jumlahPesertaDidikIndex = findHeaderIndex(headers, [
    'jumlah_peserta_didik',
    'jumlah peserta didik',
    'jumlah siswa',
    'jumlah_siswa'
  ]);
  const jumlahPesertaLulusIndex = findHeaderIndex(headers, [
    'jumlah_peserta_lulus',
    'jumlah peserta lulus',
    'jumlah lulus'
  ]);

  if (npsnIndex === -1) {
    return { success: false, message: 'Kolom NPSN tidak ditemukan pada sheet Data Sekolah.', records: [] };
  }

  const records = values.slice(1)
    .map(row => {
      const npsn = String(row[npsnIndex] || '').trim();
      const nama = namaIndex === -1 ? '' : String(row[namaIndex] || '').trim();
      return {
        npsn: npsn,
        nama: nama,
        statusSekolah: statusSekolahIndex === -1 ? '' : String(row[statusSekolahIndex] || '').trim(),
        kecamatan: kecamatanIndex === -1 ? '' : String(row[kecamatanIndex] || '').trim(),
        kelurahanDesa: kelurahanDesaIndex === -1 ? '' : String(row[kelurahanDesaIndex] || '').trim(),
        alamat: alamatIndex === -1 ? '' : String(row[alamatIndex] || '').trim(),
        jumlahPesertaDidik: jumlahPesertaDidikIndex === -1 ? '' : String(row[jumlahPesertaDidikIndex] || '').trim(),
        jumlahPesertaLulus: jumlahPesertaLulusIndex === -1 ? '' : String(row[jumlahPesertaLulusIndex] || '').trim()
      };
    })
    .filter(row => row.npsn);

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

function jsonpResponse(data, callback) {
  const safeCallback = String(callback || '').trim();
  if (!/^[A-Za-z_$][0-9A-Za-z_$\.]*$/.test(safeCallback)) {
    return jsonResponse(data);
  }

  return ContentService
    .createTextOutput(`${safeCallback}(${JSON.stringify(data)});`)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

// =========================================================
// doGet — Handle GET Request
// Action: ?action=cariSekolah&npsn=XXXXXXXX
//         ?action=rekap
// =========================================================

function doGet(e) {
  const action = (e.parameter.action || '').toLowerCase();
  const callback = (e.parameter.callback || '').trim();

  try {
    if (!action) {
      return HtmlService
        .createHtmlOutputFromFile('index')
        .setTitle('PUSTAKA - Pusat Data Perpustakaan')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }

    if (action === 'carisekolah') {
      const npsn = (e.parameter.npsn || '').trim();
       return jsonpResponse(cariSekolahByNPSN(npsn), callback);
    }

    if (action === 'carisekolahlist') {
      const query = (e.parameter.q || '').trim();
      return jsonpResponse(cariSekolahList(query), callback);
    }

    if (action === 'rekap') {
      return jsonpResponse(getRekapData(), callback);
    }

    // Default: info API
    return jsonpResponse({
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
    return jsonpResponse({ success: false, message: err.message }, callback);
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
      return jsonResponse(simpanDataPerpustakaan(body.data));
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

  let sheetData = getDataSheet(ss);
  if (!sheetData) {
    sheetData = ss.insertSheet(SHEET_DATA_ALIASES[0]);
    const h = [
      'Nama Sekolah', 'Kecamatan Sekolah', 'NPSN', 'Status Sekolah'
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

  const row = sekolahData.records.find(r => String(r.npsn).trim().toLowerCase() === String(npsn).trim().toLowerCase());

  if (!row) {
    return { success: false, message: 'NPSN tidak ditemukan. Pastikan data sudah terdaftar.' };
  }

  return {
    success: true,
    sekolah: {
      npsn     : row.npsn,
      nama     : row.nama,
      statusSekolah: row.statusSekolah,
      kecamatan: row.kecamatan,
      kelurahanDesa: row.kelurahanDesa,
      alamat   : row.alamat,
      jumlahPesertaDidik: row.jumlahPesertaDidik,
      jumlahPesertaLulus: row.jumlahPesertaLulus
    },
    perpustakaanData: row.perpustakaanFields
  };
}

function cariSekolahList(query) {
  const sekolahData = getSppgListRecords();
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
      kelurahanDesa: r.kelurahanDesa,
      alamat: r.alamat
    }));

  return { success: true, sekolahs };
}

// =========================================================
// SIMPAN DATA PERPUSTAKAAN
// =========================================================

function simpanDataPerpustakaan(d) {
  if (!d || !d.npsn || !d.namaSekolah || !d.formFields) {
    return { success: false, message: 'Data tidak lengkap.' };
  }

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = getDataSheet(ss);

  if (!sheet) {
    return { success: false, message: 'Sheet Data Sekolah tidak ditemukan.' };
  }

  const lastRow = sheet.getLastRow();
  let lastColumn = sheet.getLastColumn();
  if (lastRow < 2 || lastColumn < 1) {
    return { success: false, message: 'Sheet Data Sekolah belum memiliki data.' };
  }

  let headerValues = sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
  headerValues = deleteColumnsByHeaders(sheet, headerValues, [
    'Nama Lengkap Pengisi Kuesioner',
    'Kontak Pengisi Kuesioner Whatsapp Aktif'
  ]);

  const writableLastColumn = headerValues.length;
  const normalizedHeaders = headerValues.map(normalizeHeader);
  const npsnIndex = findHeaderIndex(normalizedHeaders, ['npsn']);

  if (npsnIndex === -1) {
    return { success: false, message: 'Kolom NPSN tidak ditemukan pada sheet Data Sekolah.' };
  }

  const npsnColumnValues = sheet.getRange(2, npsnIndex + 1, lastRow - 1, 1).getValues();
  const targetRowOffset = npsnColumnValues.findIndex(row => String(row[0] || '').trim().toLowerCase() === String(d.npsn).trim().toLowerCase());
  if (targetRowOffset === -1) {
    return { success: false, message: 'Baris data dengan NPSN tersebut tidak ditemukan pada sheet Data Sekolah.' };
  }

  const targetRow = targetRowOffset + 2;
  const rowValues = sheet.getRange(targetRow, 1, 1, writableLastColumn).getValues()[0];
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

  // Removed LPG validation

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

  sheet.getRange(targetRow, 1, 1, writableLastColumn).setValues([updatedRow]);

  return {
    success: true,
    message: 'Data kelulusan berhasil disimpan.',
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
  let totalPesertaDidik = 0;
  let totalPesertaLulus = 0;
  let totalPesertaTidakLulus = 0;
  const kecamatanData = {};
  const rows = [];

  sekolahData.records.forEach(record => {
    const kec = record.kecamatan || 'Tidak diketahui';
    const bentukPendidikan = record.bentukPendidikan || '';
    const hasKelulusanData = record.jumlahPesertaLulus !== undefined && record.jumlahPesertaLulus !== null && record.jumlahPesertaLulus !== '';
    const status = hasKelulusanData ? 'Sudah Mengisi' : 'Belum Mengisi';

    const fields = record.perpustakaanFields || [];
    const findFieldValue = fieldKey => {
      const field = fields.find(item => item.key === fieldKey);
      return field ? field.value : '';
    };
    const timestampStr = findFieldValue('timestamp') || findFieldValue('waktu_update') || findFieldValue('waktuupdate') || '';

    const pesertaDidik = parseInt(record.jumlahPesertaDidik) || 0;
    const pesertaLulus = parseInt(record.jumlahPesertaLulus) || 0;
    // Peserta tidak lulus dihitung dari selisih jika ada, atau dibaca dari field (tapi amannya dihitung)
    // Namun kita bisa baca dari perpustakaanFields jika disave
    const pesertaTidakLulusStr = findFieldValue('jumlah_peserta_tidak_lulus');
    let pesertaTidakLulus = 0;
    if (pesertaTidakLulusStr) {
       pesertaTidakLulus = parseInt(pesertaTidakLulusStr) || 0;
    } else {
       pesertaTidakLulus = Math.max(0, pesertaDidik - pesertaLulus);
    }

    if (!kecamatanData[kec]) {
      kecamatanData[kec] = {
        total: 0,
        sudah: 0,
        totalPesertaDidik: 0,
        totalPesertaLulus: 0,
        totalPesertaTidakLulus: 0
      };
    }
    kecamatanData[kec].total++;

    if (status === 'Sudah Mengisi') {
      sudahMengisi++;
      kecamatanData[kec].sudah++;
      totalPesertaDidik += pesertaDidik;
      totalPesertaLulus += pesertaLulus;
      totalPesertaTidakLulus += pesertaTidakLulus;
      kecamatanData[kec].totalPesertaDidik += pesertaDidik;
      kecamatanData[kec].totalPesertaLulus += pesertaLulus;
      kecamatanData[kec].totalPesertaTidakLulus += pesertaTidakLulus;
    }

    rows.push({
      npsn: record.npsn,
      nama: record.nama,
      bentukPendidikan: bentukPendidikan,
      kecamatan: kec,
      status: status,
      jumlahPesertaDidik: pesertaDidik,
      jumlahPesertaLulus: pesertaLulus,
      jumlahPesertaTidakLulus: pesertaTidakLulus,
      timestamp: timestampStr
    });
  });

  rows.sort((a, b) => {
    if (a.status === 'Sudah Mengisi' && b.status !== 'Sudah Mengisi') return -1;
    if (a.status !== 'Sudah Mengisi' && b.status === 'Sudah Mengisi') return 1;
    if (a.status === 'Sudah Mengisi' && b.status === 'Sudah Mengisi') {
       const parseTime = (ts) => {
         if (!ts) return 0;
         let d = Date.parse(ts);
         if (!isNaN(d)) return d;
         const match = ts.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})[\s\,]+(\d{2})[\:\.](\d{2})[\:\.](\d{2})/);
         if (match) {
           return new Date(match[3], match[2] - 1, match[1], match[4], match[5], match[6]).getTime();
         }
         return 0;
       };
       return parseTime(b.timestamp) - parseTime(a.timestamp);
    }
    return 0;
  });

  return {
    success: true,
    data: {
      totalSchools: sekolahData.records.length,
      sudahMengisi: sudahMengisi,
      belumMengisi: sekolahData.records.length - sudahMengisi,
      totalPesertaDidik: totalPesertaDidik,
      totalPesertaLulus: totalPesertaLulus,
      totalPesertaTidakLulus: totalPesertaTidakLulus,
      kecamatanData: kecamatanData,
      rows: rows
    }
  };
}

// =========================================================
// INISIALISASI SPREADSHEET (Pembuat Tabel Otomatis)
// =========================================================

function initSpreadsheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

  let sheetData = getDataSheet(ss);
  if (!sheetData) {
    sheetData = ss.insertSheet(SHEET_DATA_ALIASES[0]);
    const h = [
      'Nama Sekolah', 'Kecamatan Sekolah', 'NPSN', 'Status Sekolah'
    ];
    sheetData.getRange(1, 1, 1, h.length).setValues([h])
      .setBackground('#1a73e8').setFontColor('#fff').setFontWeight('bold');
    sheetData.setFrozenRows(1);
  }

  return { success: true, message: 'Spreadsheet berhasil diinisialisasi.' };
}

