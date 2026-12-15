import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

const execFileAsync = promisify(execFile);

export const QALOON_FIRST_PAGE = 1;
export const QALOON_LAST_PAGE = 604;

/**
 * Serves real page images from a local "مصحف قالون (الطبعة التونسية)" PDF via
 * poppler's `pdftoppm`, so the app doesn't depend on archive.org for this
 * feature. Verified by direct visual inspection: PDF page N (1-indexed, as
 * pdftoppm's -f/-l expect) == this PDF's own printed page number (N - 1),
 * checked at the cover, page 2 (Al-Fatiha + start of Al-Baqara), page 50
 * (Aal-e-Imran), and page 604/605 (the final page, ending in An-Nas).
 *
 * Never re-typeset or re-derive the Quran text here — this only rasterizes
 * the exact, unmodified pages of a real printed Mushaf as images.
 */

const CACHE_DIR = path.join(__dirname, '..', '..', 'cache', 'qaloon-pages');

function pdfPageFor(mushafPage: number): number {
  // Printed page "1" doesn't exist separately in this edition — Al-Fatiha
  // shares printed page "2" with the start of Al-Baqara (verified visually).
  const printedPage = mushafPage <= 1 ? 2 : mushafPage;
  return printedPage + 1;
}

function isConfigured(): boolean {
  return Boolean(env.qaloonPdfPath) && fs.existsSync(env.qaloonPdfPath);
}

async function ensureCacheDir(): Promise<void> {
  await fs.promises.mkdir(CACHE_DIR, { recursive: true });
}

/** Returns the absolute path of a cached (or freshly rendered) JPEG for the given Mushaf page. */
export async function getQaloonPageImagePath(mushafPage: number): Promise<string> {
  if (!Number.isInteger(mushafPage) || mushafPage < QALOON_FIRST_PAGE || mushafPage > QALOON_LAST_PAGE) {
    throw new AppError('رقم الصفحة غير صحيح', 400);
  }
  if (!isConfigured()) {
    throw new AppError('لم يتم إعداد ملف مصحف قالون على الخادم', 503);
  }

  await ensureCacheDir();
  const cachedPath = path.join(CACHE_DIR, `page-${mushafPage}.jpg`);
  if (fs.existsSync(cachedPath)) {
    return cachedPath;
  }

  const pdfPage = pdfPageFor(mushafPage);
  const outPrefix = path.join(CACHE_DIR, `render-${mushafPage}`);

  try {
    await execFileAsync(env.pdftoppmPath, [
      '-f', String(pdfPage),
      '-l', String(pdfPage),
      '-r', '150',
      '-jpeg',
      env.qaloonPdfPath,
      outPrefix,
    ]);
  } catch (err: any) {
    // eslint-disable-next-line no-console
    console.error('[qaloonPdfService] pdftoppm failed:', err?.message || err);
    throw new AppError('تعذر تحميل صفحة المصحف حاليًا', 502);
  }

  // pdftoppm zero-pads the page suffix to a width based on the document's total
  // page count, which we don't want to hardcode — find whatever it produced.
  const files = await fs.promises.readdir(CACHE_DIR);
  const rendered = files.find((f) => f.startsWith(`render-${mushafPage}-`) && f.endsWith('.jpg'));
  if (!rendered) {
    throw new AppError('تعذر تحميل صفحة المصحف حاليًا', 502);
  }

  const renderedPath = path.join(CACHE_DIR, rendered);
  await fs.promises.rename(renderedPath, cachedPath);
  return cachedPath;
}

export const qaloonPdfService = { getQaloonPageImagePath, QALOON_FIRST_PAGE, QALOON_LAST_PAGE };
export default qaloonPdfService;
