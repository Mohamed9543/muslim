/**
 * ============================================================================
 * STUB - NOT YET IMPLEMENTED
 * ============================================================================
 * This is a placeholder for a future importer that pulls VERIFIED hadith
 * content from a licensed/vetted source (e.g. the sunnah.com API, which
 * requires an API key and attribution, or another vetted dataset with clear
 * chain-of-custody for wording accuracy).
 *
 * TODO before this can be implemented:
 *   1. Obtain access/API key for a licensed source (e.g. sunnah.com API:
 *      https://sunnah.com/developers - requires registration).
 *   2. Confirm licensing terms allow storing/caching the text in our DB.
 *   3. Map the source's response shape to our Hadith model fields:
 *        { arabicText, category, source, hadithNumber, grade, narrator }
 *      Expected shape per hadith fetched from the source API (example only -
 *      adjust to the real provider's actual response format):
 *        {
 *          collection: string,        // e.g. "bukhari"
 *          bookNumber: string,
 *          hadithNumber: string,
 *          arabicText: string,        // exact wording from the source, verbatim
 *          narratorChain: string,     // e.g. "عن أبي هريرة رضي الله عنه"
 *          grade: string,             // e.g. "صحيح" - only if source provides authoritative grading
 *        }
 *   4. Write the fetch + upsert logic here (mirroring the pattern used in
 *      scripts/import-quran.ts: paginate through the source, upsert into
 *      the Hadith collection keyed by (source, hadithNumber), and validate
 *      counts against the source's own totals where available).
 *   5. NEVER fall back to generating hadith text from model memory if the
 *      source API is unavailable - fail loudly instead.
 *
 * Until this is implemented, only scripts/seed-hadith.ts's tiny placeholder
 * set exists in the database.
 * ============================================================================
 */

async function main(): Promise<void> {
  throw new Error(
    '[import-hadith] Not implemented. This is a stub - see the TODO comments in this file ' +
      'for what a real, licensed-source-backed importer needs to do. Do not implement this by ' +
      'generating hadith text from an LLM.'
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
