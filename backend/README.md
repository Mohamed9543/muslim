# Noor (نور) — Backend

Backend API for Noor, an Arabic-first Islamic app (Quran, Hadith, prayer times, adhkar, duas, tasbeeh).

## Stack

Node.js, Express, TypeScript, MongoDB (Mongoose), JWT auth (access + refresh), bcrypt, helmet, cors,
express-rate-limit, express-validator, express-mongo-sanitize.

## Setup

```bash
cp .env.example .env
# edit .env with your MongoDB URI and JWT secrets
npm install
npm run dev
```

## Scripts

- `npm run dev` — start the API in watch mode (ts-node-dev)
- `npm run build` — compile TypeScript to `dist/`
- `npm start` — run the compiled build
- `npm run seed` — seed demo users, prayer settings, khatmas, favorites, dhikr & dua content
- `npm run seed:hadith` — seed a **tiny placeholder** hadith set (see warning below)
- `npm run import:quran` — pull the full Quran text from api.alquran.cloud into the local `QuranCache` collection
- `npm run import:hadith` — **stub, not implemented** (see warning below)
- `npm test` — run Jest tests (uses `mongodb-memory-server`, no real DB needed)

## Demo login

After running `npm run seed`:

```
email:    demo@noor.app
password: Demo123456!
```

## API shape

Every response is `{ success: boolean, message: string, data: any }`. All routes are mounted under `/api/v1`.

## IMPORTANT: religious content

- **Quran**: never hardcoded. `src/services/quranService.ts` fetches ayah/surah text at request time from
  `https://api.alquran.cloud/v1` and caches it (in-memory LRU + optional local `QuranCache` collection).
  `scripts/import-quran.ts` mirrors the full Quran into `QuranCache` for offline-first serving and validates
  114 surahs + correct ayah counts against the API's own metadata after import.
- **Hadith**: `scripts/seed-hadith.ts` seeds only 4 explicitly-marked placeholder entries
  (`source: "PLACEHOLDER - requires verified import"`, `grade: null`) — **not real hadith text**. A real
  import must come from a licensed/verified source (e.g. the sunnah.com API) via `scripts/import-hadith.ts`,
  which is currently a stub with a TODO describing the expected shape. Do not seed AI-generated hadith text.
- **Duas/Adhkar**: `scripts/seed.ts` seeds ~29 short, widely-published, standard supplications and tasbeeh
  phrases (dua before/after eating, entering/leaving home, sleeping, etc.) that the author was confident about
  verbatim. Anything uncertain was left out rather than guessed at.
