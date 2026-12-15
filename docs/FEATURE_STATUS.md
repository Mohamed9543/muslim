# Noor — Feature Status

Legend: ✅ Working · 🟡 Partially implemented · 🔴 Broken · ⛔ Missing · 🔧 Needs improvement

"Before" is the state found at the audit (2026-12-14). "After" is the state at the end of the upgrade (2026-12-14), as tested — see the README for what was verified how.

| Feature | Before | After |
|---|---|---|
| Guest mode (use without an account) | 🔴 login forced | ✅ every feature works signed-out; login is optional (More → تسجيل الدخول) |
| RTL layout consistency (iOS/Android/Web) | 🔴 native flips after restart | ✅ explicit row-reverse/right alignment; native RTL flip disabled |
| Fonts (Cairo + Quran font) | ⛔ | ✅ Cairo (UI) + Amiri Quran (Quran text), bundled |
| Theme modes (light / dark / Mushaf) | 🟡 light/dark only, status bar wrong in dark | ✅ three modes, persisted; checked in browser |
| Bottom navigation + MiniPlayer | ✅ / 🔧 | ✅ 5 RTL tabs; MiniPlayer above tabs while audio plays |
| Home dashboard | 🟡 | ✅ greeting, Hijri/Gregorian, countdown, quick actions, continue-reading, daily ayah (Hafs-labelled)/hadith/dhikr |
| Qaloun Mushaf viewer | 🟡 tap-to-turn only, page 1/2 duplicated | ✅ printed pages 2–604, page 1 duplication removed |
| Mushaf: swipe, go-to, surah/juz index | ⛔ | ✅ |
| Mushaf: bookmarks, zoom, full-screen, share | ⛔ | ✅ (share native-only) |
| Mushaf: offline page cache | ⛔ (HTTP cache only) | ✅ viewed-page cache + download-all in Settings (native) |
| Surah list (offline, start pages, juz filter) | 🟡 network-only | ✅ bundled index, 114 surahs, juz filter, page jump |
| Text reader (Hafs) with riwaya label | 🔧 unlabelled | ✅ labelled «رواية حفص عن عاصم» everywhere |
| Quran search | 🟡 text only | ✅ surah / page / juz / ayah ref / text (text search = Hafs, labelled) |
| Reading progress / streak / history | 🟡 last ayah only | ✅ local + synced (max-merge) |
| Audio player (seek, prev/next, speed) | 🟡 no seek UI | ✅ |
| Qaloun recitations | ⛔ | ✅ Qaloun reciters from mp3quran.net, separated from Hafs reciters |
| Audio download / offline (native) | 🟡 service only, no UI; breaks web | ✅ native; hidden on web |
| Prayer times (on-device) | ✅ | ✅ adhan; Tunis matches aladhan method 18 to the minute (unit test) |
| Manual city / Tunisia presets | ⛔ | ✅ 24 governorate seats + other cities, distinct coordinates |
| Prayer notifications (per-prayer, pre-reminder) | 🟡 today only | ✅ multi-day schedule, per-prayer mute, 5–30 min pre-reminder (device test pending) |
| Qibla compass + fallback | 🟡 | ✅ live heading on devices; honest static bearing on web/no sensor |
| Nearby mosques | 🟡 no cache, no directions | ✅ 3 Overpass mirrors + Nominatim fallback, 24 h cache, directions, city fallback when location refused |
| Adhkar (offline, counters, progression) | 🟡 backend-only, counters reset | ✅ Hisn al-Muslim bundled; tap-count, auto-advance, daily completion |
| Tasbeeh | ✅ / 🔧 no progress ring | ✅ progress ring, presets 33/99/100/1000 + custom, persisted |
| Duas (offline, share, favorite) | 🟡 backend-only | ✅ 11 categories from Hisn al-Muslim |
| Hadith with real sources | ⛔ placeholders only | ✅ Nawawi 40 + Qudsi 40 bundled; 7 books via hadith-api (online, cached); grades with grader names |
| Favorites | 🟡 local only, no screen | ✅ pages / ayat / hadith / dhikr / dua screen |
| Khatma planner | ⛔ mobile (backend ✅) | ✅ 7/15/30/60/custom, pause/resume, auto-progress from the Mushaf, synced |
| Daily goals & statistics | ⛔ mobile (backend ✅) | ✅ goals, streak, 7/30-day chart |
| Auth (register/login/refresh/logout) | ✅ | ✅ |
| Forgot password (email) | 🟡 stub | 🟡 still a stub — needs an email provider |
| Sync guest → account | ⛔ | ✅ local data pushed on sign-in; counters merge with max |
| Backend security (helmet, CORS, rate limit, validation, ownership) | ✅ / 🔧 khatma status | ✅ ownership + validation tests added; Arabic rate-limit messages |
| Backend tests | ✅ 12/12 | ✅ 22/22 |
| Web build | ✅ | ✅ `expo export --platform web` succeeds |
| Android / iOS builds | ⚪ not validated (no device or EAS here) | ⚪ eas.json added; not built here (needs an Expo account) |


## Known limits after the upgrade

- Qaloun scan licence not confirmed — see README «Religious content & licences».
- Juz/hizb labels on Mushaf pages come from the standard Madani index; Maghrebi editions can place hizb marks slightly differently. Page starts were checked against the scan; hizb boundaries were not.
- Hadith book titles from hadith-api are English only (labelled).
- Lock-screen media controls are not available with expo-av.
- Notifications, compass and background audio still need a real-device pass.
