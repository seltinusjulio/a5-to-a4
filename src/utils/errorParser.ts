/**
 * Parser kesalahan PDF untuk menghasilkan pesan ramah dalam Bahasa Indonesia.
 */

export interface ParsedPdfError {
  title: string;
  message: string;
  isRecoverable: boolean;
  type: 'password' | 'corrupt' | 'unsupported' | 'empty' | 'size' | 'filesystem' | 'general';
}

function extractErrorDetails(error: unknown): { errName: string; errStr: string } {
  const isObj = error !== null && typeof error === 'object';
  const errName =
    isObj && 'name' in error
      ? String((error as { name: unknown }).name)
      : error instanceof Error
        ? error.name
        : '';
  const errStr =
    isObj && 'message' in error
      ? String((error as { message: unknown }).message)
      : error instanceof Error
        ? error.message
        : String(error);
  return { errName, errStr };
}

/**
 * Mengklasifikasikan kegagalan penulisan disk / sistem berkas (terutama pada aplikasi desktop portabel Windows).
 */
export function parseFileSaveError(error: unknown, filename: string): ParsedPdfError | null {
  const { errStr } = extractErrorDetails(error);

  // 1. File locked / currently open in another app (Windows sharing violation / os error 32)
  if (
    /ebusy/i.test(errStr) ||
    /os error 32/i.test(errStr) ||
    /being used by another process/i.test(errStr) ||
    /sharing violation/i.test(errStr) ||
    /file is locked/i.test(errStr)
  ) {
    return {
      title: 'Berkas Sedang Digunakan',
      message: `Berkas "${filename}" sedang dibuka di aplikasi lain (misalnya pembaca PDF). Tutup berkas tersebut terlebih dahulu atau simpan dengan nama berbeda.`,
      isRecoverable: true,
      type: 'filesystem',
    };
  }

  // 2. Disk full / no space left (ENOSPC / Windows os error 112)
  if (
    /enospc/i.test(errStr) ||
    /os error 112/i.test(errStr) ||
    /no space left/i.test(errStr) ||
    /disk full/i.test(errStr) ||
    /not enough space/i.test(errStr)
  ) {
    return {
      title: 'Ruang Penyimpanan Penuh',
      message: `Ruang penyimpanan tidak mencukupi untuk menyimpan "${filename}". Kosongkan ruang disk atau pilih drive tujuan lain.`,
      isRecoverable: true,
      type: 'filesystem',
    };
  }

  // 3. Permission denied / read-only folder (EACCES / EPERM / EROFS / Windows os error 5)
  if (
    /eacces/i.test(errStr) ||
    /eperm/i.test(errStr) ||
    /erofs/i.test(errStr) ||
    /os error 5\b/i.test(errStr) ||
    /permission denied/i.test(errStr) ||
    /access is denied/i.test(errStr) ||
    /read-only/i.test(errStr) ||
    /forbidden path/i.test(errStr)
  ) {
    return {
      title: 'Izin Penyimpanan Ditolak',
      message: `Tidak dapat menyimpan "${filename}" ke folder tujuan karena akses ditolak atau folder bersifat baca-saja. Pilih folder lain seperti Dokumen atau Desktop.`,
      isRecoverable: true,
      type: 'filesystem',
    };
  }

  // 4. Target directory missing / removable drive disconnected (ENOENT / Windows os error 2 & 3)
  if (
    /enoent/i.test(errStr) ||
    /os error [23]\b/i.test(errStr) ||
    /no such file or directory/i.test(errStr) ||
    /path not found/i.test(errStr) ||
    /cannot find the path/i.test(errStr)
  ) {
    return {
      title: 'Folder Tujuan Tidak Ditemukan',
      message: `Lokasi penyimpanan untuk "${filename}" tidak lagi tersedia (misalnya flashdisk terlepas). Silakan pilih ulang folder tujuan.`,
      isRecoverable: true,
      type: 'filesystem',
    };
  }

  return null;
}

export function parsePdfError(error: unknown, filename: string): ParsedPdfError {
  const fileSaveError = parseFileSaveError(error, filename);
  if (fileSaveError) {
    return fileSaveError;
  }

  const { errName, errStr } = extractErrorDetails(error);

  // 1. Password protected PDF
  if (
    errName === 'PasswordException' ||
    /password/i.test(errStr) ||
    /encrypted/i.test(errStr) ||
    /need password/i.test(errStr)
  ) {
    return {
      title: 'PDF Dilindungi Kata Sandi',
      message: `Berkas "${filename}" memiliki proteksi kata sandi. Silakan buka kunci keamanan PDF sebelum mengonversinya menjadi booklet.`,
      isRecoverable: false,
      type: 'password',
    };
  }

  // 2. Corrupt or invalid PDF binary structure
  if (
    errName === 'InvalidPDFException' ||
    /invalid pdf/i.test(errStr) ||
    /corrupted/i.test(errStr) ||
    /bad xref/i.test(errStr) ||
    /stream end not found/i.test(errStr) ||
    /format error/i.test(errStr)
  ) {
    return {
      title: 'Struktur PDF Rusak atau Tidak Lengkap',
      message: `Berkas "${filename}" mengalami kerusakan data atau proses unduhan belum selesai. Coba unduh ulang dokumen asli Anda.`,
      isRecoverable: true,
      type: 'corrupt',
    };
  }

  // 3. Empty or zero-page PDF
  if (/no pages/i.test(errStr) || /0 pages/i.test(errStr) || /empty/i.test(errStr)) {
    return {
      title: 'Dokumen PDF Kosong',
      message: `Berkas "${filename}" tidak memiliki halaman untuk diatur menjadi booklet.`,
      isRecoverable: false,
      type: 'empty',
    };
  }

  // 4. Missing or network error
  if (errName === 'MissingPDFException' || /missing pdf/i.test(errStr)) {
    return {
      title: 'Berkas Tidak Ditemukan',
      message: `Tidak dapat mengakses berkas "${filename}". Pastikan berkas masih tersedia di penyimpanan perangkat Anda.`,
      isRecoverable: true,
      type: 'corrupt',
    };
  }

  // 5. Unsupported features or memory limits
  if (/memory/i.test(errStr) || /out of memory/i.test(errStr) || /maximum call stack/i.test(errStr)) {
    return {
      title: 'Memori Peramban Tidak Mencukupi',
      message: `Berkas "${filename}" membutuhkan alokasi memori yang melebihi kapasitas peramban. Coba tutup tab lain atau kompres berkas terlebih dahulu.`,
      isRecoverable: true,
      type: 'unsupported',
    };
  }

  // Default general error
  return {
    title: 'Gagal Memproses Dokumen',
    message: errStr && errStr.length < 150
      ? `Terjadi kendala pada berkas "${filename}": ${errStr}`
      : `Terjadi kendala saat membaca berkas "${filename}". Pastikan format berkas adalah PDF standar.`,
    isRecoverable: true,
    type: 'general',
  };
}
