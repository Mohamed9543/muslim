# Noor — Project Audit

Audit date: 2026-12-14. Scope: whole repository (`backend/`, `mobile/`, root workspace). A source backup was taken before any change: `../noor-backup-before-upgrade-2026-12-14.tar.gz`. It excludes `node_modules`, the PDF and the page cache. The project is **not a git repository**.

## 1. Stack as found

| Area | Finding |
|---|---|
| Root | npm workspaces (`backend`, `mobile`), helper scripts in `package.json`. `shared/` and `docs/` were empty. |
| Mobile | Expo SDK 51, React Native 0.74.5, React 18.2, Expo Router 3.5, TypeScript 5.3, NativeWind 2 (Tailwind 3.3), Zustand 4 + AsyncStorage persistence, axios, adhan 4.4, hijri-date 0.2, expo-av, expo-location, expo-sensors, expo-notifications, expo-secure-store, lucide icons. About 6,000 lines of source. |
| Backend | Express 4 + TypeScript, Mongoose 8, JWT (access 15m + refresh 30d), bcryptjs, helmet, cors, express-rate-limit, express-mongo-sanitize, express-validator, centralized error handler, `{success,message,data}` envelope. About 2,600 lines. |
| Tests | Backend Jest suites with mongodb-memory-server: **12/12 pass** (auth, prayer settings). No mobile tests. |
| Type checks | `tsc --noEmit` passes in both packages (baseline). |
| Builds | Web via Metro (`web.bundler: metro`). Android and iOS are configured in `app.json`. No `eas.json` exists. |
| Local environment | MongoDB is running on 27017. **Ports 4000 and 8081 are taken by other projects on this machine** (`Desktop/Chatbot` API and `Desktop/Wassalni` Expo), so Noor's backend has to run on another port (4100 used for testing). |

## 2. Qaloun Mushaf: source verification (done during this audit)

- `backend/data/qaloon-mushaf.pdf`: 467 MB, 627 PDF pages, scanned by "Canon SC1011 / MP Navigator EX" in 2014. It matches archive.org item `yusufmazouz1986_gmail`.
- PDF page 1 is the cover. PDF page 2 is the title page, which states **«برواية قالون عن نافع المدني»** and names a Tunisian publisher, and the edition was produced for جامع فاطمة الزهراء – سهلول – سوسة. PDF pages 606–627 are the edition's introduction («التعريف بهذا المصحف الشريف»), its notation guide and the back cover.
- **Printed page numbering starts at 2.** Al-Fatiha and Al-Baqara 1–5 share printed page 2, and there is no printed page 1. Printed page N is PDF page N+1, for N = 2…604.
- Pagination was checked against the standard 604-page layout by rendering the pages and reading the printed page number and content:
  - Earlier checks recorded in the README: 2, 50, 208, 293, 440, 562, 604.
  - Surah starts checked in this audit: 187 (At-Tawba), 235 (Yusuf), 305 (Maryam), 350 (An-Nur), 507 (Muhammad), 531 (Ar-Rahman), 582 (An-Naba), 599 (Az-Zalzala/Al-Adiyat).
  - Juz starts checked in this audit: 22, 242, 302, 422.
  - Page 3 (Al-Baqara 6) was also checked.
  - **All match.** The surah/juz/hizb index can therefore be derived from the standard 604-page references (api.alquran.cloud `/meta`).
- Verse count: Al-Fatiha is numbered 1–7 with the basmala as verse 1, and the edition's introduction states the Kufi count of 6236 verses. That matches the surah verse counts in the metadata.
- ⚠️ **Licence:** no redistribution licence was found for this scan. Before a public release, written permission from the publisher (or a licensed digital edition) is required. See `FEATURE_STATUS.md` → missing assets.

## 3. Bugs and risks found

| # | Severity | Finding |
|---|---|---|
| 1 | **High** | `app/_layout.tsx` forces login (`useAuthGate` redirects every unauthenticated user to `/auth/login`). The Quran cannot be read without an account, which contradicts the product rules. |
| 2 | **High** | RTL is inconsistent. `enforceRTL()` calls `I18nManager.forceRTL(true)`, while every screen hand-codes RTL with `flex-row-reverse` and `CustomTabBar` reverses the route order. On native, once `isRTL` becomes true (after the first restart), every row and the tab bar flip back to left-to-right. Web works only because react-native-web ignores `forceRTL`. |
| 3 | **High** | Adhkar, Duas and the daily dhikr come **only** from the backend. In guest or demo mode, or with no server, those screens are empty. |
| 4 | High | `audioService.play()` calls `expo-file-system` on web (`documentDirectory` is null there), so audio playback can fail in the browser. |
| 5 | High | The Mushaf viewer duplicates page 1 and page 2 (both map to printed page 2). It also has no swipe, jump-to-page, surah/juz index, bookmarks, zoom or offline cache. |
| 6 | High | The text reader does not say which riwaya it shows (it is Hafs, `quran-uthmani`). A “play ayah” button actually plays the whole surah. Bookmarks are local only and cannot be viewed anywhere. |
| 7 | Medium | Fonts are not bundled (Cairo and the Quran font are TODOs). Quran text renders in the system UI font. |
| 8 | Medium | `StatusBar style="dark"` is hard-coded, so the status bar is invisible in dark mode. The “quran” sepia theme exists but cannot be selected. |
| 9 | Medium | The surah list needs the network (no bundled index). Opening a surah does an extra network round-trip to find its page. |
| 10 | Medium | Prayer: no manual city selection (the error message points to a setting that does not exist), no Tunisia support, no per-prayer mute or pre-prayer reminder, `adhanSoundEnabled` does nothing, and the date key uses UTC (`toISOString`). |
| 11 | Medium | Qibla: magnetometer heading math is uncalibrated and ignores magnetic declination. The needle spins the long way at the 359°→0° wrap. There are no calibration instructions. |
| 12 | Medium | Mosques: no caching (one Overpass request per visit), no directions link, no address. |
| 13 | Medium | Hadith: the backend has only 4 placeholder rows, which the UI correctly marks «المصدر غير متوفر». No real content source. |
| 14 | Medium | No Khatma, statistics, daily-goal or bookmarks UI on mobile, although the backend has endpoints for them. |
| 15 | Medium | Backend `PUT /khatmas/:id` does not validate `status` and uses `findOneAndUpdate` without `runValidators`, so any status string is accepted. There is no `paused` status. |
| 16 | Low | Rate-limit messages are in English in an Arabic-only API. |
| 17 | Low | Tasbeeh: a target reset clears the count but there is no progress ring. Adhkar counters reset when you leave the screen. |
| 18 | Low | The seeded morning/evening dhikr are the opening phrase of a longer Muslim hadith but are shown as if complete. |
| 19 | Info | `backend/.env` contains real local secrets. No `.gitignore` exists, so it and the 467 MB PDF would be committed if `git init` were run. |

## 4. What works and was preserved

JWT auth with refresh and rotation on the client, centralized errors, ownership-scoped queries on every user resource (verified for khatma, favorites, bookmarks, reading progress, statistics and prayer settings), the Quran proxy with Mongo + LRU cache, the Qaloun page rasterizer with disk cache, on-device prayer calculation (adhan), Hijri conversion, the Overpass mosque lookup, the nine verified Hafs reciters (re-checked: 18/18 URLs return HTTP 200), the shared `BackButton` and `AppHeader`, and the RTL-safe custom tab bar on web.

## 5. External sources verified during the audit

| Source | Use | Verification |
|---|---|---|
| api.alquran.cloud `/meta` | 604-page, juz and hizb references; surah metadata | Cross-checked against 21 rendered pages of the Qaloun scan (§2) |
| mp3quran.net `/api/v3/reciters` | Reciter list with riwaya labels | 14 Qaloun reciters with 114 surahs listed. The 12 used were HEAD-checked for surahs 001 and 114 (all 200, audio/mpeg). |
| fawazahmed0/hadith-api (jsDelivr) | Arabic hadith of the 9 major collections + Nawawi 40 + Qudsi 40, with grades for the Sunan | Public-domain (Unlicense). Structure and grade fields confirmed live. |
