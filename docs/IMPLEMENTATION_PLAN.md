# Noor — Implementation Plan

Ordered by user impact. Each step keeps the existing APIs and data working. Statuses are tracked in `FEATURE_STATUS.md`.

## Phase 1 — Audit and stabilization
- Write the audit documents and back up the source. ✅
- Remove the forced-login gate so guest mode is the default, with login optional from More and Profile.
- Make RTL consistent: disable native RTL mirroring and keep the explicit RTL layout on every platform.
- Fix `StatusBar` per theme. Make audio downloads native-only so web playback works.

## Phase 2 — Design system
- Bundle the Cairo and Amiri Quran fonts.
- Tighten tokens: muted-text contrast and `onPrimary`.
- Add shared primitives in `components/ui/*`.
- Add a three-mode theme picker in Settings.

## Phase 3 — Navigation and home
- Tab bar: active indicator, 56 pt minimum height, «الأحاديث» icon set to BookHeart.
- Home: brand header with the Gregorian and Hijri dates, the next-prayer card with a progress bar and location, the quick-action grid, continue reading (page, surah and khatma progress), and daily hadith, dhikr and ayah. All three daily items are deterministic, and the ayah comes from a verified source with its riwaya labelled.

## Phase 4 — Quran (the core)
- `data/quranIndex.ts`: an offline index of 114 surahs, 30 juz, 60 hizb and 604 page references. It is derived from api.alquran.cloud `/meta` and checked against 21 pages of the Qaloun scan.
- Mushaf reader rewrite:
  - horizontal RTL paging and prev/next controls
  - go to page, surah or juz through an index sheet
  - a current surah/juz header
  - tap the page to go full screen, and a zoom view
  - page bookmarks with notes
  - last position saved and resumed
  - sharing a page (native shares the image; web shares a reference)
  - `expo-image` memory-and-disk cache, preloading of neighbouring pages, and "download all pages" on native
- Mushaf source configuration: the page URL template can be changed in config, so pages can be served from the backend renderer or from static hosting (`npm run render:qaloon`).
- Quran tab:
  - surah and juz lists showing each start page
  - search by name or number
  - jump to page
  - a continue-reading card and the bookmarks screen
- Text reader:
  - a clear label «رواية حفص عن عاصم — المصدر: alquran.cloud»
  - Amiri Quran font, font size and line height
  - per-ayah copy, share, favorite and bookmark
  - a correctly labelled “play surah” button
  - an «افتح في مصحف قالون» link to the same page
- Search: text (labelled as the Hafs simple-script edition), surah, page and juz. Each result links to its Mushaf page.
- Reading progress store: last page, surah, ayah and juz; pages read per day; streak. Synced when the user is logged in.

## Phase 5 — Audio
- Recitation catalogue with fields `riwaya`, `source`, `serverBase` and `verifiedAt`:
  - 12 Qaloun reciters from mp3quran.net, shown first
  - 9 Hafs reciters, labelled Hafs
- Full player: seek, prev/next surah, speed, repeat, reciter picker grouped by riwaya, download and offline playback on native, error state for an unreachable URL.
- Persist the last track and position.

## Phase 6 — Prayer and Qibla
- Tunisia:
  - 24 governorate capitals with coordinates
  - a "Tunisia (18°/18°)" calculation method
  - Tunis as the labelled default when location permission is denied
- Manual city picker, plus a search-free GPS option.
- Notifications:
  - per-prayer mute
  - a reminder X minutes before each prayer
  - rescheduling on each app open, so tomorrow's prayers are covered
  - web skipped gracefully
- Use local dates instead of UTC.
- Qibla:
  - true heading on native from `Location.watchHeadingAsync`
  - accuracy indicator and calibration instructions
  - needle turns the shortest way
  - honest static bearing on web and on devices without the sensor

## Phase 7 — Adhkar, Duas and Hadith
- Bundle the verified adhkar and duas content in the app, so it works offline and for guests. The backend seed reuses the same file.
- Add a small number of additions, each with its source.
- Adhkar: persistent daily counters, automatic progression to the next item, favorites, share, daily completion.
- Hadith:
  - the 7 major collections plus Muwatta Malik (relevant to Tunisian Maliki practice), Nawawi 40 and Qudsi 40
  - from the public-domain hadith-api dataset, by book, with the real hadith number and grades with their graders
  - daily hadith deterministic from Nawawi 40
  - search over the downloaded books
  - favorites

## Phase 8 — Khatma and statistics
- Khatma plans (7, 15, 30 days or custom) and the daily pages needed. Pages read in the Mushaf count toward the plan automatically. Pause, resume and complete. Synced to the backend when logged in.
- Statistics: pages per day for the last 7 days, streak, dhikr count, khatma progress and the daily goal. Encouraging rather than competitive.

## Phase 9 — Backend and offline
- Khatma: `paused` status, validated status, `runValidators`.
- `POST /statistics/sync` merges the daily reading history, taking the maximum value per day.
- Arabic rate-limit messages.
- `npm run render:qaloon` pre-renders all pages for static hosting.
- Mobile `syncService`: push on login and when the connection comes back; the server copy is merged rather than overwritten.
- Tests: khatma ownership and validation, reading progress, statistics sync.

## Phase 10 — QA
- `tsc` in both packages, backend Jest, and the mobile pure-logic tests (index, prayer, khatma math).
- `expo export --platform web`, then a browser check of the main flows in all three themes.
- Document the Android and iOS build steps (EAS).
