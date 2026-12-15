# Product

<!-- impeccable:product-schema 1 -->

## Platform

android

## Users
Tunisian Muslim families of every age, explicitly including older readers who read the Qaloun Mushaf every day. They open the app at fixed moments of the day: before/after prayers, morning and evening adhkar, a daily portion of Quran (wird), at night before sleep. Many are not tech-savvy; some have weaker eyesight. Primary job: read the authentic Tunisian Mushaf comfortably and keep a steady daily routine of Quran, prayer and dhikr.

## Product Purpose
Noor (نور — «رفيقك اليومي للقرآن والذكر والصلاة») is a daily Islamic companion centred on the Tunisian Mushaf in the riwaya of Qaloun ʿan Nafiʿ. Success means a user can open the app, resume reading at the right page in one tap, know when the next prayer is, and complete their adhkar, without accounts, ads, clutter or doubt about the authenticity of what they read.

## Positioning
An all-in-one, calm, ad-free companion built around the authentic scanned Tunisian Qaloun Mushaf, with prayer times tuned for Tunisia, Hisn al-Muslim adhkar, sourced hadith and khatma planning in one place. Other Qaloun apps are mainly page viewers; Noor connects the Mushaf to the user's whole daily routine.

## Operating Context
- Used one-handed on Android phones (primary), also iPhones, tablets and web.
- Reading sessions are long (Mushaf) or ritual and repetitive (adhkar, tasbeeh). Prayer checks are quick glances.
- Often used at night or in dim mosques (dark and sepia reading matter), and offline.
- Arabic only, right-to-left. Tunisia is the default location (24 governorate seats).

## Capabilities and Constraints
- Existing Expo SDK 51 / React Native 0.74 / Expo Router app with an Express + MongoDB backend; keep the stack.
- Features already working and to be preserved: scanned Qaloun Mushaf reader (printed pages 2–604), Hafs text reader (always labelled Hafs), search, audio with 12 Qaloun + 9 Hafs reciters and mini player, prayer times + notifications, Qibla (live compass or honest static fallback), nearby mosques, Hisn al-Muslim adhkar/duas, tasbeeh, hadith (Nawawi, Qudsi, 7 collections), khatma plans, statistics, favorites, guest mode, optional account sync.
- Religious integrity is non-negotiable: never generate Mushaf pages, never present Hafs as Qaloun, never invent hadith, grades or references.
- Guest mode first: no feature that reads the Quran may require an account.
- Must work offline for anything already downloaded.

## Brand Commitments
- Name «نور» / Noor and tagline «رفيقك اليومي للقرآن والذكر والصلاة».
- Mushaf title «مصحف قالون» with subtitle «الطبعة التونسية — برواية قالون عن نافع المدني».
- Palette set by the owner (binding): deep emerald #123C32, primary green #176B50, soft gold #C6A45C, warm ivory #F8F6EF, white #FFFFFF, text #202923, secondary text #788078; dark: background #101B17, surface #192720, gold #D2B36D, text #F4F1E8.
- Typography set by the owner (binding): Cairo for Arabic UI, a verified Uthmanic Quran font (Amiri Quran) for Quran text, Inter or similar for Latin.
- Three themes: light (فاتح), dark (داكن), Mushaf sepia (وضع المصحف).
- Do not copy the reference app's (com.dhibi.mushaf.qaloon.tunisian) assets or branding.

## Evidence on Hand
- Mushaf scans: local PDF rendered by the backend (`backend/data/`), licence not yet confirmed.
- Content: `mobile/data/hisn-muslim.json`, `nawawi40.json`, `qudsi40.json`, `hadith-collections.json`, `quranIndex.ts`; reciters in `mobile/constants/reciters.ts`.
- No testimonials, ratings, download counts or press exist; do not invent any.

## Product Principles
1. The Mushaf comes first: reading is never more than one tap away and nothing competes with the page.
2. Authenticity over abundance: show only sourced content, labelled with its riwaya/source.
3. Calm, not gamified: progress encourages a routine; no competition, badges or noise.
4. Legible for everyone: generous text, obvious controls, forgiving touch targets.
5. Works without the network or an account.

## Accessibility & Inclusion
- Older readers: large default text, strong contrast (WCAG AA minimum), 48dp touch targets on Android, no information by colour alone.
- Respect system font scaling and reduced-motion settings.
- Screen-reader labels in Arabic on every control.
