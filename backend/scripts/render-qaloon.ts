/**
 * Pre-renders every page of the Qaloun Mushaf PDF (QALOON_PDF_PATH) to
 * cache/qaloon-pages/page-N.jpg, so the pages can be uploaded to a CDN and the
 * app pointed at it with EXPO_PUBLIC_MUSHAF_PAGE_URL_TEMPLATE.
 *
 *   npm run render:qaloon            # all pages 2..604 (skips ones already rendered)
 *   npm run render:qaloon -- 2 50    # a range
 *
 * Only redistribute the output if you hold the right to publish that edition.
 */
import 'dotenv/config';
import { getQaloonPageImagePath, QALOON_LAST_PAGE } from '../src/services/qaloonPdfService';

async function main(): Promise<void> {
  const from = Number(process.argv[2] ?? 2);
  const to = Number(process.argv[3] ?? QALOON_LAST_PAGE);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > QALOON_LAST_PAGE || from > to) {
    throw new Error(`Usage: render-qaloon [from=2] [to=${QALOON_LAST_PAGE}]`);
  }
  const started = Date.now();
  for (let page = from; page <= to; page++) {
    const file = await getQaloonPageImagePath(page);
    if (page === from || page === to || page % 50 === 0) console.log(`page ${page} -> ${file}`);
  }
  console.log(`Rendered ${to - from + 1} pages in ${Math.round((Date.now() - started) / 1000)} s`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
