/**
 * ============================================================================
 * IMPORTANT - READ BEFORE MODIFYING
 * ============================================================================
 * This script seeds ONLY a very small (3-5 entry) PLACEHOLDER set of Hadith
 * documents. It intentionally does NOT contain real hadith wording.
 *
 * Why: exact hadith wording (Arabic text, grading, chain of narration) must
 * come from a verified, licensed source (e.g. the sunnah.com API, or a
 * vetted/licensed dataset) - never from an LLM's memory/training data, which
 * is unreliable for word-for-word religious text and risks misattributing
 * fabricated wording to the Prophet Muhammad (peace be upon him).
 *
 * Every placeholder below:
 *   - has source explicitly set to "PLACEHOLDER - requires verified import"
 *   - has grade explicitly set to null (not verified)
 *   - has arabicText that is clearly a placeholder description, NOT a real
 *     hadith quotation
 *
 * To load real, verified hadith content, implement and run
 * scripts/import-hadith.ts against a licensed/verified source. Do NOT
 * replace this file with LLM-generated "real-sounding" hadith text.
 *
 * Usage: npm run seed:hadith
 * ============================================================================
 */
import { connectDB, disconnectDB } from '../src/config/db';
import { Hadith } from '../src/models/Hadith';

const PLACEHOLDER_SOURCE = 'PLACEHOLDER - requires verified import';

const placeholders = [
  {
    arabicText: '[نص هذا الحديث غير متوفر بعد - يتطلب استيرادًا موثقًا من مصدر معتمد مثل sunnah.com]',
    category: 'faith',
    source: PLACEHOLDER_SOURCE,
    hadithNumber: 'PLACEHOLDER-1',
    grade: null,
    narrator: undefined,
  },
  {
    arabicText: '[نص هذا الحديث غير متوفر بعد - يتطلب استيرادًا موثقًا من مصدر معتمد مثل sunnah.com]',
    category: 'worship',
    source: PLACEHOLDER_SOURCE,
    hadithNumber: 'PLACEHOLDER-2',
    grade: null,
    narrator: undefined,
  },
  {
    arabicText: '[نص هذا الحديث غير متوفر بعد - يتطلب استيرادًا موثقًا من مصدر معتمد مثل sunnah.com]',
    category: 'manners',
    source: PLACEHOLDER_SOURCE,
    hadithNumber: 'PLACEHOLDER-3',
    grade: null,
    narrator: undefined,
  },
  {
    arabicText: '[نص هذا الحديث غير متوفر بعد - يتطلب استيرادًا موثقًا من مصدر معتمد مثل sunnah.com]',
    category: 'dealings',
    source: PLACEHOLDER_SOURCE,
    hadithNumber: 'PLACEHOLDER-4',
    grade: null,
    narrator: undefined,
  },
];

async function main(): Promise<void> {
  await connectDB();

  try {
    console.log('[seed-hadith] clearing existing PLACEHOLDER hadith entries...');
    await Hadith.deleteMany({ source: PLACEHOLDER_SOURCE });

    console.log(`[seed-hadith] inserting ${placeholders.length} placeholder hadith entries...`);
    await Hadith.insertMany(placeholders);

    console.log('[seed-hadith] done. Reminder: these are PLACEHOLDERS ONLY, not verified hadith text.');
    console.log('[seed-hadith] implement scripts/import-hadith.ts against a licensed source for real content.');
  } finally {
    await disconnectDB();
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[seed-hadith] failed:', err);
    process.exit(1);
  });
