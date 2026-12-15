# نور — Noor

رفيقك اليومي للقرآن والذكر والصلاة

An Arabic-first, right-to-left Islamic companion app built around the **Tunisian Mushaf in the riwaya of Qaloun ʿan Nafiʿ**: scanned Mushaf reader, Quran audio, prayer times, Qibla, nearby mosques, Adhkar, Duas, Tasbeeh, Hadith, Khatma plans and reading statistics. Works fully as a guest and offline for everything already downloaded; an account only adds sync.

- `mobile/` — Expo SDK 51 · React Native 0.74 · Expo Router · NativeWind v2 · Zustand (persisted)
- `backend/` — Node.js · Express · TypeScript · MongoDB/Mongoose · JWT access + refresh
- `docs/` — audit, implementation plan, design system, feature status, build-from-scratch spec

Status of every feature, before and after the upgrade: [docs/FEATURE_STATUS.md](docs/FEATURE_STATUS.md).

## Run it

```bash
npm install                          # from noor/ (npm workspaces: backend + mobile)
cp backend/.env.example backend/.env # set MONGODB_URI, JWT_SECRET, JWT_REFRESH_SECRET, QALOON_PDF_PATH, PDFTOPPM_PATH
cp mobile/.env.example mobile/.env   # set EXPO_PUBLIC_API_BASE_URL

npm run dev:backend                  # API on PORT (default 4000) under /api/v1 — needs MongoDB
npm run seed                         # optional demo data
npm run dev:mobile                   # Expo dev server (Expo Go, emulator, or press w for web)
```

The app runs without the backend: guest mode keeps everything on the device. Only sign-in/sync and the Mushaf page images (served by the backend from the PDF, unless you set a CDN — see below) need it.

## Tests

```bash
npm test --prefix backend   # 22 tests: auth, prayer settings, sync merge, khatma ownership/validation (in-memory MongoDB)
npm test --prefix mobile    # 53 tests: prayer times vs aladhan, Qibla bearings, Qaloun page map, khatma, adhkar, content integrity, mosque-source validation
```

## Builds

```bash
npx expo export --platform web       # static web build (verified)
cd mobile
npx eas-cli login                    # needs an Expo account
npx eas-cli build -p android --profile preview      # installable APK
npx eas-cli build -p android --profile production   # AAB for Google Play
npx eas-cli build -p ios --profile production       # needs an Apple Developer account
```

Before a device build, host the backend somewhere reachable and set `EXPO_PUBLIC_API_BASE_URL` (and optionally `EXPO_PUBLIC_MUSHAF_PAGE_URL_TEMPLATE`) as EAS environment variables — `localhost` does not work on a phone. Profiles are in `mobile/eas.json`.

## The Qaloun Mushaf

- Pages are scans of a printed Tunisian Qaloun Mushaf, never generated or typeset. Printed pages run 2–604 (Al-Fatiha and the start of Al-Baqara share page 2); there is no page 1. Surah start pages were checked against the scans (e.g. Al Imran 50, Al-Kahf 293, Ya-Sin 440, Al-Mulk 562, An-Nas 604) and are covered by unit tests.
- The backend renders pages from `QALOON_PDF_PATH` with poppler's `pdftoppm` and caches them in `backend/cache/qaloon-pages/`. For production, pre-render with `npm run render:qaloon --prefix backend`, upload to a CDN, and set `EXPO_PUBLIC_MUSHAF_PAGE_URL_TEMPLATE` (e.g. `https://cdn.example.com/qaloon/page-{page}.jpg`).
- Juz/hizb labels come from the standard Madani index. Maghrebi editions can place hizb marks slightly differently; those boundaries were not checked against this scan.
- The text reader, text search and the daily ayah use **Hafs** text (api.alquran.cloud, `quran-uthmani`) and are labelled «رواية حفص عن عاصم» wherever they appear — no Qaloun text source was available, so none is shown as Qaloun.

## Religious content & licences

| Content | Source | Notes |
|---|---|---|
| Qaloun Mushaf scans | Local PDF (identical to archive.org item `yusufmazouz1986_gmail`) | **No licence found.** Get the publisher's permission (or use an edition you hold rights to) before publishing the app. The PDF and rendered pages are git-ignored. |
| Quran text (Hafs) | api.alquran.cloud | Labelled Hafs. |
| Audio | mp3quran.net reciters API | 12 Qaloun + 9 Hafs reciters, each labelled with its riwaya; URLs from the API, not guessed. |
| Adhkar & Duas | Hisn al-Muslim (hisnmuslim.com API) | 132 chapters bundled with book numbers and repeat counts. Check the publisher's terms for commercial use. |
| Hadith | fawazahmed0/hadith-api (Unlicense) | Nawawi 40 and Qudsi 40 bundled; Bukhari, Muslim, Abu Dawud, Tirmidhi, Nasa'i, Ibn Majah, Malik loaded per book and cached. Grades shown with the grader's name only where the source gives them (Bukhari/Muslim carry none). Book titles are English in the source. |
| Prayer times | adhan (on-device) | Tunisia method (18°/18°) matches api.aladhan.com to the minute for Tunis (unit test). Not yet compared with the official Tunisian ministry timetable. |
| Mosques | OpenStreetMap via Overpass, Nominatim fallback | ODbL; public servers have strict usage limits — use your own or a commercial Overpass instance for real traffic. |
| Fonts | Cairo, Amiri Quran | SIL OFL. |

Nothing religious is written by hand: bundled JSON was generated from the sources above. Unverified content is labelled as such or not shown.

## Known gaps

- **Qaloun scan licence** (above) — the main blocker for a public release.
- Forgot-password needs an email provider; it is still a stub.
- Not yet tried on a real phone: prayer notifications, compass heading, background audio, downloads. Lock-screen media controls are not available with `expo-av`.
- Public Overpass mirrors were failing or blocking this network during testing; the Nominatim fallback returned correct results (≤ 50 per search).
- Logout is stateless (no refresh-token revocation list).
