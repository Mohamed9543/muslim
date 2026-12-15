/**
 * Imports the full Quran text from the public API https://api.alquran.cloud/v1
 * into the local QuranCache collection, for offline-first serving.
 *
 * This script NEVER writes hardcoded ayah text — every ayah comes directly
 * from the API response at import time. After import, it validates that:
 *   - exactly 114 surahs were imported
 *   - each surah's imported ayah count matches the count reported by the
 *     API's own /surah metadata endpoint
 *
 * Usage: npm run import:quran
 */
import fetch from 'node-fetch';
import mongoose from 'mongoose';
import { env } from '../src/config/env';
import { connectDB, disconnectDB } from '../src/config/db';
import { QuranCache } from '../src/models/QuranCache';

const EDITION = 'quran-uthmani';
const EXPECTED_SURAH_COUNT = 114;

interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Request failed (${res.status}): ${url}`);
  }
  const json: any = await res.json();
  if (json?.code && json.code !== 200) {
    throw new Error(`API error for ${url}: ${json.status || json.code}`);
  }
  return json.data as T;
}

async function fetchSurahMetaList(): Promise<SurahMeta[]> {
  const data = await fetchJson<any[]>(`${env.quranApiUrl}/surah`);
  return data.map((s) => ({
    number: s.number,
    name: s.name,
    englishName: s.englishName,
    numberOfAyahs: s.numberOfAyahs,
  }));
}

async function importSurah(meta: SurahMeta): Promise<number> {
  const data = await fetchJson<any>(`${env.quranApiUrl}/surah/${meta.number}/${EDITION}`);

  const ops = data.ayahs.map((a: any) => ({
    updateOne: {
      filter: { surah: meta.number, ayah: a.numberInSurah, edition: EDITION },
      update: {
        $set: {
          surah: meta.number,
          ayah: a.numberInSurah,
          surahName: data.name,
          surahNameEn: data.englishName,
          text: a.text,
          edition: EDITION,
          juz: a.juz,
          page: a.page,
          numberInQuran: a.number,
          fetchedAt: new Date(),
        },
      },
      upsert: true,
    },
  }));

  if (ops.length > 0) {
    await QuranCache.bulkWrite(ops);
  }

  return data.ayahs.length;
}

async function main(): Promise<void> {
  console.log('[import-quran] connecting to database...');
  await connectDB();

  try {
    console.log('[import-quran] fetching surah metadata list...');
    const surahList = await fetchSurahMetaList();

    if (surahList.length !== EXPECTED_SURAH_COUNT) {
      throw new Error(
        `Expected ${EXPECTED_SURAH_COUNT} surahs from API metadata, got ${surahList.length}. Aborting import.`
      );
    }

    console.log(`[import-quran] importing ${surahList.length} surahs (edition: ${EDITION})...`);

    const mismatches: string[] = [];

    for (const meta of surahList) {
      const importedCount = await importSurah(meta);
      if (importedCount !== meta.numberOfAyahs) {
        mismatches.push(
          `Surah ${meta.number} (${meta.englishName}): expected ${meta.numberOfAyahs} ayahs, imported ${importedCount}`
        );
      } else {
        console.log(`[import-quran] surah ${meta.number} (${meta.englishName}): ${importedCount} ayahs OK`);
      }
    }

    const totalCached = await QuranCache.countDocuments({ edition: EDITION });
    console.log(`[import-quran] total cached ayahs for edition ${EDITION}: ${totalCached}`);

    if (mismatches.length > 0) {
      console.error('[import-quran] VALIDATION FAILURES:');
      mismatches.forEach((m) => console.error(`  - ${m}`));
      throw new Error(`${mismatches.length} surah(s) failed ayah-count validation.`);
    }

    console.log('[import-quran] validation passed: 114 surahs, ayah counts match API metadata.');
  } finally {
    await disconnectDB();
  }
}

main()
  .then(() => {
    console.log('[import-quran] done.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('[import-quran] failed:', err);
    mongoose.connection.close().finally(() => process.exit(1));
  });
