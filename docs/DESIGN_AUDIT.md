# Design Audit: before the "Tunis tiles" redesign (15 Dec 2026)

This audit covers the Expo app on web at a 375×812 viewport, in all three themes, plus a source review of `app/` and `components/`.

## What worked and was kept
- Explicit RTL layout. It gives the same result on Android, iOS and web.
- Token-driven colours. Nearly every screen already used `useThemeColors()`.
- Honest states: loading, empty, error, offline.
- The Mushaf reader's gesture model and toolbar order. The user asked for these to stay.
- The five-tab order. Also kept at the user's request.

## Problems found

| # | Area | Problem | Severity |
|---|---|---|---|
| 1 | Colour | Brief's secondary text #788078 on ivory is 3.77:1 (fails AA), and brand gold was used as small text on light backgrounds (2.19:1) | High |
| 2 | Identity | Generic "green cards" look with nothing Tunisian or Qaloun-specific; progress was a plain bar | High |
| 3 | Home | Content-dense; prayer, reading and progress competed. The emoji greeting (🌿🌙) worked as icons | Medium |
| 4 | Touch | Icon buttons were 40dp and chips about 36dp, under the 48dp Android target | High |
| 5 | Reader | 8 toolbar buttons at 48dp overflow a 360dp phone | High |
| 6 | Feedback | No transient feedback or undo for bookmarking | Medium |
| 7 | Loading | Spinners only; no skeletons | Low |
| 8 | Tab bar | 11px labels (too small for older readers); weak active state | Medium |
| 9 | Copy | Wrong Arabic plurals ("1 أيام", "2 أيام"); mixed Arabic-Indic and Western digits in one label | Medium |
| 10 | Prayer | Current prayer marked with a 4px side stripe | Low |
| 11 | Bug | Bookmarking crashed the reader: a dead `isBookmarked` selector referenced `currentPageRef` before its initialisation | Critical |
| 12 | Hex literals | `#fff` and `rgba(255,255,255,…)` on hero cards broke in sepia mode | Medium |
