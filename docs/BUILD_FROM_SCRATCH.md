# Noor (نور) — Build-From-Scratch Script

> A complete, self-contained description of the Noor app. Hand this document to a developer (or an AI coding agent) and it should be enough to rebuild the app from an empty folder, with the same features, architecture, design and content rules.

---

## 1. Product in one paragraph

**Noor (نور)** — tagline *«رفيقك اليومي للقرآن والذكر والصلاة»* ("Your daily companion for Quran, remembrance and prayer") — is an **Arabic-first, fully right-to-left (RTL)** Islamic companion app for iOS, Android and web. It brings together: reading the Quran (a scanned **Qaloon Mushaf** as the default reader, plus a text reader with audio), **9 reciters** with a persistent mini-player, **prayer times** calculated on-device with countdown and notifications, a **Qibla compass**, **nearby mosques**, **Adhkar** (remembrances) and **Duas** (supplications) by category, an electronic **Tasbeeh** counter, a **Hadith** section, favorites, bookmarks, reading progress, Khatma (full-Quran completion) plans, daily goals and user statistics. It works offline wherever possible and has a demo mode that needs no backend.

The tone is **calm, minimal and premium**: deep greens and muted gold on off-white or near-black. No neon, no gradients, no heavy effects.

---

## 2. Tech stack

| Layer | Choice |
|---|---|
| Monorepo | npm workspaces: `backend/`, `mobile/`, `shared/` (reserved), `docs/` |
| Mobile | Expo SDK 51, React Native 0.74, TypeScript, **Expo Router 3** (file-based routing) |
| Mobile styling | NativeWind v2 (Tailwind 3.3) + theme tokens through a `useThemeColors()` hook |
| Mobile state | Zustand 4 with `persist` middleware → AsyncStorage |
| Mobile libs | `adhan` (prayer times), `hijri-date` (Hijri calendar), `dayjs`, `axios`, `expo-av` (audio), `expo-location`, `expo-sensors` (magnetometer), `expo-notifications`, `expo-secure-store` (tokens), `expo-haptics`, `expo-clipboard`, `expo-sharing`, `expo-file-system`, `@react-native-community/netinfo`, `lucide-react-native` icons, `react-native-svg`, `react-native-reanimated` |
| Backend | Node ≥18, Express 4, TypeScript, MongoDB + Mongoose 8 |
| Backend security | `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `express-validator`, `bcryptjs`, `jsonwebtoken` (access + refresh tokens) |
| Backend misc | `express-async-errors`, `morgan`, `lru-cache`, `node-fetch` |
| Tests | Jest + ts-jest + Supertest + `mongodb-memory-server` |
| External services | api.alquran.cloud (Quran text + page metadata + search), mp3quran.net (audio), Overpass API (mosques), poppler `pdftoppm` (renders Qaloon PDF pages) |

### Root scripts (`package.json`)

```json
{
  "workspaces": ["backend", "mobile"],
  "scripts": {
    "install:all": "npm install --prefix backend && npm install --prefix mobile",
    "dev:backend": "npm run dev --prefix backend",
    "dev:mobile": "npm run start --prefix mobile",
    "seed": "npm run seed --prefix backend",
    "test": "npm run test --prefix backend",
    "import:quran": "npm run import:quran --prefix backend"
  }
}
```

---

## 3. Design system

### 3.1 Principles
- **Arabic only, RTL everywhere.** Use `flex-row-reverse`, `textAlign: "right"`, and back arrows that point right (`ArrowRight`). Build a custom bottom tab bar so tab order is RTL-correct on every platform.
- **Calm and premium.** Flat surfaces, soft borders, generous spacing, rounded cards (`rounded-2xl`). No gradients and no neon.
- **Accessible.** Every tappable element has a **44×44 pt minimum** target and visible press feedback (opacity, plus a slight scale on the Tasbeeh button). One shared `BackButton` component, never copy-pasted per screen.

### 3.2 Color tokens (three palettes, `constants/theme.ts`)

| Token | Light | Dark | Quran (sepia reading mode) |
|---|---|---|---|
| background | `#FAF9F6` | `#12140F` | `#FBF6EC` |
| surface | `#FFFFFF` | `#1B1E17` | `#FBF6EC` |
| surfaceAlt | `#F3F1EC` | `#232620` | `#F3ECDA` |
| border | `#E5E2D9` | `#2E322A` | `#E3D8BE` |
| textPrimary | `#1B1B17` | `#F3F1EC` | `#241F14` |
| textSecondary | `#5B5B54` | `#C3C1B8` | `#4A4130` |
| textMuted | `#8A8A82` | `#8A8A82` | `#8A7F63` |
| primary | `#0F5132` | `#4E9C63` | `#0F5132` |
| primaryDark | `#0A3821` | `#2E7D46` | `#0A3821` |
| primaryLight | `#2E7D46` | `#7CB88C` | `#2E7D46` |
| gold | `#C9A24B` | `#EAD49B` | `#9C7A31` |
| goldLight | `#EAD49B` | `#F7EDD3` | `#C9A24B` |
| danger | `#B3402A` | `#E07A5F` | `#B3402A` |
| success | `#2E7D46` | `#7CB88C` | `#2E7D46` |

Tailwind extends the same palette as scales: `primary-50…900` (900 = `#0A3821`, 800 = `#0F5132`), `gold-100/300/500/700`, `ink-50…900`.

### 3.3 Scales
- **Spacing:** xs 4 · sm 8 · md 12 · lg 16 · xl 24 · xxl 32 · xxxl 48
- **Radius:** sm 8 · md 12 · lg 16 · xl 24 · full 999
- **Type sizes:** 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 (display)
- **Line heights:** 1.25 / 1.5 / 1.75 / 2
- **Fonts:** Cairo (400/500/700) for UI. Bundle the `.ttf` files under `mobile/assets/fonts/` and load them with `expo-font`. For Quran text, use a dedicated Uthmanic font (e.g. Amiri Quran or KFGQPC Uthman Taha).
- **Quran reader settings:** font size 16–40 px (default 24) and line height 1.25–2.5 (default 1.75), both persisted.

### 3.4 Brand
- App name «نور», slug `noor`, deep-link scheme `noor://`, bundle ID `app.noor.mobile`.
- Splash and adaptive-icon background: `#0F5132`.
- `userInterfaceStyle: "automatic"`, portrait only, tablet supported.

---

## 4. Mobile app (`mobile/`)

### 4.1 Folder layout

```
mobile/
├── app/                    Expo Router screens
│   ├── _layout.tsx         root stack, fonts, NativeWind output, auth bootstrap
│   ├── (tabs)/             bottom tabs: index, quran, prayer, hadith, more
│   ├── quran/              [surah].tsx, qaloon.tsx, search.tsx
│   ├── hadith/             [id].tsx, category/[id].tsx
│   ├── adhkar/             index.tsx, category/[id].tsx, tasbeeh.tsx
│   ├── duas/               index.tsx, category/[id].tsx
│   ├── auth/               login, register, forgot-password
│   ├── qibla/  mosques/  profile/  settings/
│   ├── about.tsx  privacy.tsx
├── components/             AppHeader, BackButton, Button, CustomTabBar, EmptyState,
│                           HadithCard, LoadingState, MiniPlayer, MushafFrame, MushafText,
│                           OfflineBanner, PrayerCountdownCard, QuickActionButton, TextField
├── constants/              theme.ts, reciters.ts
├── hooks/                  useThemeColors.ts
├── services/               apiClient, authService, quranService, qaloonMushafService,
│                           audioService, prayerService, notificationService, qiblaService,
│                           mosqueService, hadithService, adhkarService
├── store/                  authStore, settingsStore, prayerStore, quranStore, audioStore,
│                           dhikrStore, hadithStore, favoritesStore (all persisted)
├── types/  utils/          hijriDate.ts, qibla.ts, rtl.ts
├── config/env.ts           reads API_BASE_URL + DEMO_MODE (falls back to app.json "extra")
```

Path alias: `@/` → `mobile/` (`babel-plugin-module-resolver` + `tsconfig` paths).

### 4.2 Navigation: bottom tabs (RTL order)

| Tab | Arabic | Icon |
|---|---|---|
| Home | الرئيسية | Home |
| Quran | القرآن | BookOpen |
| Prayer | الصلاة | Clock |
| Hadith | الأحاديث | MessageCircleHeart |
| More | المزيد | Menu |

A global **MiniPlayer** sits directly above the custom tab bar, so audio stays controllable on every tab.

### 4.3 Screens

**Home (`(tabs)/index.tsx`)**
- Time-based greeting: «صباح الخير» before 12:00, otherwise «مساء الخير», followed by the user's name. (Never open with «مساء النور»: that phrase is only a reply.)
- Gregorian date in Arabic · Hijri date.
- `PrayerCountdownCard`: the next prayer, its time and a live countdown. After Isha it shows «انتهت صلوات اليوم، الفجر غدًا إن شاء الله». Without location it shows «فعّل الموقع لعرض مواقيت الصلاة».
- «إجراءات سريعة» grid with six quick actions: القرآن الكريم, مواقيت الصلاة, اتجاه القبلة, الأذكار, الأدعية, الأحاديث.
- «متابعة القراءة» card: last-read surah and ayah, which opens the reader.
- «حديث اليوم» and «ذكر اليوم» cards. Both picks are deterministic per day.

**Quran tab (`(tabs)/quran.tsx`)**
- List of all 114 surahs with number, Arabic name, ayah count and «مكية / مدنية».
- A filter field («ابحث عن سورة») and a link to full-text search.
- Tapping a surah opens the **Qaloon Mushaf** at that surah's starting page by default.

**Qaloon Mushaf viewer (`quran/qaloon.tsx`)**
- Title «مصحف قالون», subtitle «الطبعة التونسية · برواية قالون عن نافع المدني».
- Shows real scanned page images (604-page standard), with «السابقة / التالية» navigation and a page number.
- The surah's start page is resolved from api.alquran.cloud page metadata.
- Images come from the backend endpoint `GET /quran/qaloon-page/:page` (see §5.5).
- A header link «عرض نصي» switches to the text reader.

**Text reader (`quran/[surah].tsx`)**
- Uthmani text (`quran-uthmani` edition) in the Quran sepia palette, inside a decorative `MushafFrame`.
- Per-ayah actions: play, copy (`expo-clipboard`), share (`expo-sharing`) and favorite.
- Saves the last-read position (local, and server-side when logged in).
- States: «جارٍ تحميل الآيات...», and on error «تعذر تحميل السورة. تحقق من اتصالك بالإنترنت.»
- Font-size controls (تصغير / تكبير).

**Quran search (`quran/search.tsx`)**: full-text search. It **must use the `quran-simple` edition**, because `quran-uthmani` is not indexed by the API's search endpoint.

**Audio + MiniPlayer**
- Nine Hafs reciters (`constants/reciters.ts`), full-surah MP3 URL = `${serverBase}${surah padded to 3}.mp3`:

| id | Name | serverBase |
|---|---|---|
| abdulbasit | عبد الباسط عبد الصمد | https://server7.mp3quran.net/basit/ |
| alafasy | مشاري راشد العفاسي | https://server8.mp3quran.net/afs/ |
| maher | ماهر المعيقلي | https://server12.mp3quran.net/maher/ |
| ghamdi | سعد الغامدي | https://server7.mp3quran.net/s_gmd/ |
| dosari | ياسر الدوسري | https://server11.mp3quran.net/yasser/ |
| sudais | عبد الرحمن السديس | https://server11.mp3quran.net/sds/ |
| shuraim | سعود الشريم | https://server7.mp3quran.net/shur/ |
| abbad | فارس عباد | https://server8.mp3quran.net/frs_a/ |
| minshawi | محمد صديق المنشاوي | https://server10.mp3quran.net/minsh/ |

- `audioService` wraps `expo-av`. It has a pub/sub interface, and `audioStore` mirrors it. **Inside the zustand creator, use the `set`/`get` arguments rather than `useAudioStore.setState`**, because the subscribe callback fires synchronously during `create()`.
- Background audio is enabled on iOS (`UIBackgroundModes: ["audio"]`).

**Prayer tab (`(tabs)/prayer.tsx`)**
- Computed on-device with `adhan`: الفجر، الشروق، الظهر، العصر، المغرب، العشاء. The next prayer is highlighted.
- Location comes from `expo-location`. While locating it shows «جارٍ تحديد الموقع...».
- Calculation method picker: رابطة العالم الإسلامي، الهيئة المصرية العامة للمساحة، جامعة العلوم الإسلامية بكراتشي، أم القرى - مكة المكرمة (default)، دبي، لجنة رؤية الهلال، الجمعية الإسلامية لأمريكا الشمالية، الكويت، قطر، سنغافورة، تركيا (ديانت)، طهران.
- Madhab for Asr: «شافعي / مالكي / حنبلي (الظل مثل الشخص)» or «حنفي (الظل مثلي الشخص)».
- Notifications: `expo-notifications` schedules today's remaining prayers, with an optional «notify before» offset and per-prayer mute. Wrap the scheduling in `.catch()` so it never crashes on unsupported platforms.

**Qibla (`qibla/index.tsx`)**: the great-circle bearing to the Kaaba (21.4225°N, 39.8262°E) plus a live compass from the `Magnetometer`. Call `isAvailableAsync()` first and show a static bearing as the fallback. Sanity checks: Cairo ≈ 136°, New York ≈ 58°.

**Nearby mosques (`mosques/index.tsx`)**: queries the Overpass API (`amenity=place_of_worship` + `religion=muslim` around the user) and lists results sorted by distance. It handles these states: permission denied, loading («جارٍ البحث عن المساجد القريبة...»), empty («لم يتم العثور على مساجد قريبة») and error.

**Hadith tab + `hadith/category/[id]` + `hadith/[id]`**: categories → list → detail, built from `HadithCard`. Any item without a verified source shows «المصدر غير متوفر».

**Adhkar (`adhkar/…`)**: categories (morning, evening, after-prayer, tasbeeh, sleep, …) → items with Arabic text, repeat count and source. Tap an item to count it down, with haptics.

**Tasbeeh (`adhkar/tasbeeh.tsx`)**: «المسبحة الإلكترونية». One large «اضغط للتسبيح» button with haptic, opacity and scale feedback. Target presets 33 / 99 / 100 / 1000, a reset control, and the count is persisted.

**Duas (`duas/…`)**: categories (eating before/after, entering/leaving home, entering/leaving the masjid, before sleep, …) → items. Each item can be favorited.

**More tab**: links to الملف الشخصي، الإعدادات، الأدعية، الأذكار، المساجد القريبة، سياسة الخصوصية، عن التطبيق.

**Settings**: prayer notifications on/off, adhan sound, calculation method and madhab, Quran font size, theme (فاتح / داكن, plus the Quran sepia mode in the reader), and account info.

**Auth (`auth/login`, `register`, `forgot-password`)**: email + password forms. `TextField` has a show/hide password toggle with a 44 pt target. Guests are shown as «زائر» on the profile.

**Global**: an `OfflineBanner` driven by NetInfo, plus shared `LoadingState` and `EmptyState` components on every data screen.

### 4.4 Data and offline strategy
- `apiClient` (axios) attaches the `Bearer` access token and refreshes it automatically on 401 via `/auth/refresh`.
- **Token storage:** `expo-secure-store` on native. **On web, fall back to AsyncStorage**, because SecureStore has no web implementation.
- Every store is persisted under keys like `noor-settings-store`. Services cache API responses (surahs, adhkar, hadith) in AsyncStorage and serve the cache when offline.
- **DEMO_MODE=true**: login accepts the demo account without a backend, and services fall back to bundled or cached data.

### 4.5 Platform gotchas you must handle
1. **NativeWind v2 on web:** call `NativeWindStyleSheet.setOutput({ default: "native" })` in `app/_layout.tsx`. Without it, every `className` silently does nothing on web.
2. **Babel:** `nativewind/babel` is a **plugin** in v2, not a preset, and there is no `jsxImportSource`.
3. For web, install `react-native-web` and `@expo/metro-runtime`. Set `web.bundler = "metro"`.
4. **Hijri:** use the `hijri-date` package's `toHijri()` converter (v0.2.2). Do not pass a Gregorian `Date` to its constructor, which gives wrong output, and mind its month indexing.

### 4.6 `app.json` essentials
- iOS: `NSLocationWhenInUseUsageDescription` = «يستخدم التطبيق موقعك لحساب مواقيت الصلاة واتجاه القبلة والمساجد القريبة.»
- Android permissions: coarse and fine location, `FOREGROUND_SERVICE`, `RECEIVE_BOOT_COMPLETED`, `SCHEDULE_EXACT_ALARM`.
- Plugins: `expo-router`, `expo-font`, `expo-secure-store`, `expo-location`, and `expo-notifications` (color `#0F5132`).

---

## 5. Backend (`backend/`)

### 5.1 Structure

```
backend/
├── src/
│   ├── server.ts           connects DB, starts app on PORT
│   ├── app.ts              createApp(): middleware + routes + error handlers
│   ├── config/             env.ts (typed env), db.ts (mongoose connect)
│   ├── routes/             one router per module, mounted in routes/index.ts
│   ├── controllers/        thin handlers
│   ├── services/           quranService, hadithService, qaloonPdfService
│   ├── models/             Mongoose schemas (see 5.4)
│   ├── middleware/         auth (requireAuth / optionalAuth), validate, rateLimiter, errorHandler
│   ├── validators/         express-validator chains per module
│   └── utils/              AppError (+ subclasses), catchAsync, jwt, response, dailyPick
├── scripts/                seed.ts, seed-hadith.ts, import-quran.ts, import-hadith.ts
├── tests/                  setup.ts (mongodb-memory-server), auth.test.ts, prayerSettings.test.ts
├── data/qaloon-mushaf.pdf  (large binary; never commit)
└── cache/qaloon-pages/     rendered page JPEGs
```

### 5.2 Middleware order (`app.ts`)
1. `helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })`. Cross-origin is needed so the web app can load Mushaf images.
2. `cors` (`CORS_ORIGIN`, comma-separated or `*`)
3. `express.json({ limit: "1mb" })` and `urlencoded`
4. `express-mongo-sanitize`
5. `morgan` (except in tests)
6. global rate limiter, plus a stricter `authRateLimiter` on auth routes
7. routes at **`/api/v1`**
8. `notFoundHandler` → centralized `errorHandler`

**Response envelope (every endpoint):** `{ success: boolean, message: string, data: any }`. Messages are in Arabic, e.g. «يجب تسجيل الدخول للوصول إلى هذا المحتوى».

### 5.3 API (`/api/v1`). 🔒 = requires `Authorization: Bearer <access>`

| Module | Endpoints |
|---|---|
| Health | `GET /health` |
| Auth | `POST /auth/register` · `POST /auth/login` · `POST /auth/refresh` · `POST /auth/logout` 🔒 · `POST /auth/forgot-password` · `GET /auth/me` 🔒 |
| Quran | `GET /quran/surahs` · `GET /quran/surahs/:surahNumber` · `GET /quran/surahs/:surahNumber/ayahs/:ayahNumber` · `GET /quran/search?q=` · `GET /quran/qaloon-page/:page` · favorites `GET/POST /quran/favorites`, `DELETE /quran/favorites/:id` 🔒 · bookmarks `GET/POST /quran/bookmarks`, `DELETE /quran/bookmarks/:id` 🔒 |
| Hadith | `GET /hadith` · `/hadith/categories` · `/hadith/daily` · `/hadith/search` · `/hadith/:id` · favorites `GET /hadith/favorites/mine`, `POST /hadith/favorites`, `DELETE /hadith/favorites/:id` 🔒 |
| Duas | `GET /duas` · `/duas/categories` · `/duas/:id` · favorites `GET /duas/favorites/mine`, `POST /duas/favorites`, `DELETE /duas/favorites/:id` 🔒 |
| Dhikr | `GET /dhikr` · `/dhikr/categories` · `/dhikr/daily` · `/dhikr/:id` · `GET/POST /dhikr/progress` 🔒 |
| Prayer settings 🔒 | `GET` · `PUT` (upsert) · `DELETE` on `/prayer-settings` |
| Reading progress 🔒 | `GET` · `PUT /reading-progress` |
| Khatmas 🔒 | `GET/POST /khatmas` · `GET/PUT/DELETE /khatmas/:id` · `POST /khatmas/:id/progress` |
| Daily goals 🔒 | `GET /daily-goals` · `GET /daily-goals/history` · `PUT /daily-goals` |
| Statistics 🔒 | `GET /statistics` |

Prayer *times* are computed on the device on purpose. The server only stores the user's prayer *settings*.

### 5.4 Data models (Mongoose, all with timestamps)

| Model | Key fields / indexes |
|---|---|
| **User** | name (≤100), email (unique, lowercase), passwordHash (`select:false`, bcrypt), locale `"ar"` |
| **QuranCache** | surah 1–114, ayah, surahName, surahNameEn, text, edition (default `quran-uthmani`), juz, page, numberInQuran, fetchedAt. Unique on (surah, ayah, edition) |
| QuranFavorite | userId, surah, ayah. Unique on (user, surah, ayah) |
| QuranBookmark | userId, surah, ayah, note ≤1000. Unique on (user, surah, ayah) |
| ReadingProgress | userId (unique), surah, ayah, page, juz |
| **Hadith** | arabicText, category, source, hadithNumber, grade, narrator. Text index on arabicText + narrator |
| HadithFavorite | userId, hadithId. Unique |
| **Dua** | arabicText, transliteration, translation, category, source |
| DuaFavorite | userId, duaId. Unique |
| **Dhikr** | arabicText, transliteration, translation, category, repeatCount, source |
| DhikrProgress | userId, dhikrId, date (YYYY-MM-DD), count, targetCount (33). Unique on (user, dhikr, date) |
| **PrayerSettings** | userId (unique), city, country, lat, lng, calcMethod (default 4 = Umm al-Qura), madhab `shafi`/`hanafi`, notificationsEnabled, notifyBefore (10 min), mutedPrayers[] |
| **Khatma** | userId, title, targetDays, startDate, targetEndDate, status `active`/`completed`/`abandoned` |
| KhatmaProgress | khatmaId, userId, date, juzCompleted[], pagesRead. Unique on (khatma, date) |
| DailyGoal | userId, date, quranPagesTarget (1), quranPagesRead, dhikrTarget, dhikrCompleted, completed. Unique on (user, date) |
| UserStatistics | userId (unique), totalAyahsRead, totalPagesRead, totalKhatmasCompleted, totalDhikrCount, currentStreakDays, longestStreakDays, lastActiveDate |
| DownloadedAudio | userId, surah, reciterId, audioUrl, downloadedAt. Unique on (user, surah, reciter) |
| Mosque | name, address, city, country, latitude, longitude |

### 5.5 Services
- **quranService:** proxies api.alquran.cloud, caches results in `QuranCache` (Mongo) plus an in-memory `lru-cache`, and uses `quran-simple` for search.
- **qaloonPdfService:** when `QALOON_PDF_PATH` is set, it renders page *N* of the local Qaloon PDF to JPEG with poppler's `pdftoppm` (`PDFTOPPM_PATH`), caches the file in `cache/qaloon-pages/page-N.jpg`, and streams it. The PDF path must be ASCII-only, because `pdftoppm` on Windows fails on Arabic paths.
- **dailyPick util:** a deterministic "item of the day", seeded by the date. It powers `/hadith/daily` and `/dhikr/daily`.
- **Auth:** short-lived access JWT (15m) plus refresh JWT (30d). Logout is stateless. Forgot-password is a stub that does not send email yet.

### 5.6 Environment (`backend/.env.example`)

```
PORT=4000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/noor
JWT_SECRET=change_this_access_secret
JWT_REFRESH_SECRET=change_this_refresh_secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=30d
QURAN_API_URL=https://api.alquran.cloud/v1
HADITH_API_URL=
PRAYER_API_URL=https://api.aladhan.com/v1
CORS_ORIGIN=*
QALOON_PDF_PATH=
PDFTOPPM_PATH=pdftoppm
```

Mobile `.env`: `API_BASE_URL=http://localhost:4000/api/v1`, `DEMO_MODE=true`.

### 5.7 Scripts
- `seed`: creates the demo user (`demo@noor.app` / `Demo123456!`), roughly 29 duas and adhkar, and sample khatma records.
- `seed:hadith`: inserts **placeholder** hadith rows only (see §6).
- `import:quran`: pulls all 114 surahs into `QuranCache` and validates surah and ayah counts against the API metadata.
- `import:hadith`: a stub, to be wired to a licensed source such as the sunnah.com API.
- `test`: `jest --runInBand` against an in-memory MongoDB.

---

## 6. Religious content policy (non-negotiable)

1. **Never hardcode Quran text.** Always fetch it from a trusted API and cache it, and validate counts on import.
2. **The Qaloon riwaya is shown only as scanned images** of a verified printed Mushaf (Tunisian edition). No public API offers Qaloon text, and generating or guessing it is forbidden.
3. **Hadith:** show only content from a verified, licensed source with a citation. Until then, seed rows are marked `source: "PLACEHOLDER - requires verified import"` and the UI shows «المصدر غير متوفر» instead of presenting them as authentic.
4. **Duas and Adhkar:** only short, widely published supplications, each with a `source` field (e.g. صحيح مسلم، صحيح البخاري، سنن أبي داود). If the exact wording is uncertain, leave the item out.
5. Attribute every content provider in the About and Privacy screens.

---

## 7. Build order (step by step)

1. **Scaffold the monorepo:** root `package.json` with workspaces, `backend/` (Express + TS), and `mobile/` (`npx create-expo-app` with Expo Router + TS).
2. **Backend core:** env config, DB connection, `createApp()` with the security middleware, response helpers, `AppError`, error handler and a health route.
3. **Auth:** User model, bcrypt, JWT utils, validators, rate limiting, `requireAuth`, plus tests.
4. **Content modules:** Quran proxy and cache, Duas, Dhikr, Hadith (placeholder), and the seed scripts.
5. **User data modules:** favorites, bookmarks, reading progress, prayer settings, khatmas, daily goals and statistics.
6. **Qaloon page renderer:** `pdftoppm` with a disk cache.
7. **Mobile foundation:** theme tokens, NativeWind (v2 plugin, `setOutput native`), fonts, `useThemeColors`, RTL custom tab bar, shared components and `apiClient` with token refresh.
8. **Stores and services:** auth, settings, prayer (adhan + notifications), Quran, audio (expo-av + MiniPlayer), dhikr, hadith, favorites, all persisted.
9. **Screens, in this order:** Home → Quran list → Qaloon viewer → text reader → search → Prayer → Qibla → Adhkar and Tasbeeh → Duas → Hadith → Mosques → More, Settings, Profile, Auth, About and Privacy.
10. **QA:** check that every screen has loading, empty, error and offline states. Verify 44 pt targets and press feedback, test on iOS, Android and web (`npx expo export --platform web` must bundle), and check RTL layout and the dark and sepia themes.

---

## 8. Definition of done
- Both packages compile with zero TypeScript errors, and the backend Jest suite passes.
- The demo account works both online and in `DEMO_MODE`.
- Al-Fatiha loads correctly, and Qaloon pages line up with the 604-page standard (checkpoints: pages 1, 50, 208, 293, 440, 562, 604).
- Prayer times for Mecca are sane, and Qibla bearings match the references (Cairo ≈ 136°, New York ≈ 58°).
- All nine reciter URLs return audio (HTTP 200).
- No secrets are committed, and the PDF and `.env` are in `.gitignore`.
