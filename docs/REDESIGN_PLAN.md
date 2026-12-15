# Redesign Plan and Outcome

Decisions taken with the user:
- Audience: everyone, including elderly readers.
- Platform: Android first.
- Positioning: an all-in-one companion.
- Home leads with continue-reading.
- Avoid: too much ornament, a generic look, density, and a shrunk Mushaf page.
- Keep: the reader controls and the tab order.

Direction: "Tunis tiles", see `DESIGN_SYSTEM.md`.

| Step | Work | Status |
|---|---|---|
| 1 | Palette and tokens rebuilt: user palette with AA fixes, `deep`/`onDeep`, tile tokens, motion and touch tokens | Done |
| 2 | UI kit: 48dp IconButton plus `stretch`, 44dp chips, Card press scale, Skeleton, Expandable, Snackbar | Done |
| 3 | Home: greeting, emerald continue-reading field with juz tiles and gold CTA, PrayerBoard, tiled quick grid, daily ayah (labelled Hafs), dhikr, hadith | Done |
| 4 | Mushaf reader: restyled in place (deep page chip, 2px progress line, stretched toolbar, bookmark snackbar with undo); crash fixed | Done |
| 5 | Quran tab: emerald continue card with juz tiles; surah numbers as tiles | Done |
| 6 | Khatma: emerald hero with juz tiles, correct Arabic plurals | Done |
| 7 | Tab bar: Material 3 active pill, 64dp rows, 12px labels | Done |
| 8 | Prayer tab: side stripe removed; current row uses a tinted background | Done |
| 9 | Hero-card literals replaced with tokens (hadith, Hisn index, countdown card) | Done |
| 10 | Audio player repeat (off, one, all) | Already present; kept |
| 11 | Unit tests for plurals and juz-tile logic | Done (5 tests) |

| 12 | Qibla: compass on the emerald field; gold north, needle and Kaaba band; khatam at the hub when the phone faces the Qibla; 44px bearing readout | Done |
| 13 | Adhkar: "ورد اليوم" tile strip (one tile per section, khatam when completed today) merged with the Tasbeeh entry | Done |
| 14 | Dhikr cards: 56dp counter ring, khatam on completion, readable done state (no opacity fade), correct counts ("مرتين"، "33 مرة"), shared snackbar | Done |
| 15 | Duas: same list and cards via the shared views | Done |
| 16 | Mosques: distance shown in a tile, 48dp directions button, gold north on the plot, loading skeleton rows | Done |
| 17 | Profile: emerald header with juz tiles and a three-figure stat strip | Done |
| 18 | Shared `ListRow` and `StateView`: tile icon wells, 16px titles, primary action in empty and error states (applies to settings, favorites, stats and more) | Done |

Not individually redesigned: the sign-in, register and forgot-password forms. They inherit the palette and controls but keep their layout.
