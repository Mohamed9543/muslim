import dotenv from 'dotenv';

dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    // Do not throw at import time in test env; individual services should validate as needed.
    return '';
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  mongodbUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/noor'),
  jwtSecret: required('JWT_SECRET', 'dev_access_secret'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET', 'dev_refresh_secret'),
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  quranApiUrl: process.env.QURAN_API_URL || 'https://api.alquran.cloud/v1',
  hadithApiUrl: process.env.HADITH_API_URL || '',
  prayerApiUrl: process.env.PRAYER_API_URL || 'https://api.aladhan.com/v1',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  /**
   * Absolute path to a local "مصحف قالون (الطبعة التونسية)" PDF, used to
   * serve real Qaloon Mushaf page images without depending on archive.org.
   * Optional — /quran/qaloon-page/:page returns 503 if unset or missing.
   */
  qaloonPdfPath: process.env.QALOON_PDF_PATH || '',
  /** Path to poppler's pdftoppm binary, used to rasterize pages from the PDF above. */
  pdftoppmPath: process.env.PDFTOPPM_PATH || 'pdftoppm',
};
