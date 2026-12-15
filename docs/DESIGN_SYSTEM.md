# Noor Design System — "Tunis tiles"

Source of truth in code:
- `mobile/constants/theme.ts`: tokens.
- `mobile/hooks/useThemeColors.ts`: the active palette.
- `mobile/components/ui/index.tsx`: the primitive components.

Screens read semantic tokens only. The few remaining hex literals are documented in §7.

## 1. Direction

Noor's look is drawn from Tunisian Qallaline glazed tiles. The field is emerald and ivory. Progress glazes tile by tile, and a finished juz carries a gold khatam (eight-point star).

The tile vocabulary appears only where it means something:
- the 30-juz progress grid (home, Quran tab, khatma);
- the quick-access grid, where 1px gaps work as grout;
- the surah-number badges;
- the adhkar "ورد اليوم" strip, where a khatam marks a section completed today;
- the dhikr counter, which shows a khatam when a dhikr is complete;
- the Qibla hub, which shows a khatam when the phone faces the Qibla.

The khatam means one thing throughout the app: complete.

The tile grid is the app's one signature element. Everything else stays quiet:
- flat surfaces, hairline borders, no gradients and no decorative shadows;
- standard Android controls.

Who it is for: Tunisian readers of every age, including older people who read the Qaloun Mushaf daily. The design is tuned for Android first. That audience is why text is large, targets are 48dp, and screens stay sparse.

## 2. Colour

The emerald, gold and ivory come from the brief. Two tokens deliberately depart from it to meet WCAG AA:
- **Muted text is #6B736B, not the brief's #788078.** #788078 on ivory is 3.77:1 and fails AA. #6B736B is 4.53:1.
- **Gold text on light backgrounds is #8A6D2C.** Brand gold #C6A45C on ivory is only 2.19:1, so it is used for fills and on the emerald field (5.16:1), never for small text on ivory.

| Token | فاتح | داكن | وضع المصحف | Role |
|---|---|---|---|---|
| background | #F8F6EF | #101B17 | #FBF6EC | screen |
| surface | #FFFFFF | #192720 | #FFFCF5 | cards, sheets, tab bar |
| surfaceAlt | #F0EDE3 | #213129 | #F3ECDA | chips, wells |
| border | #E4DECD | #2C3D34 | #E3D8BE | hairlines, grout |
| textPrimary | #202923 | #F4F1E8 | #241F14 | titles, body |
| textSecondary | #4E574F | #C9CEC6 | #4A4130 | secondary body |
| textMuted | #6B736B | #9BA59D | #7A6F55 | captions (≥4.5:1) |
| primary | #176B50 | #5DB08F | #176B50 | actions, active states |
| primarySoft | #E6EFE9 | #1D3A30 | #EAE8D6 | pressed state, active tab pill, surah-number tiles |
| gold | #8A6D2C | #D2B36D | #8A6D2C | gold *text* |
| goldLight | #C6A45C | #D2B36D | #C6A45C | gold fills, gold on emerald |
| deep | #123C32 | #123C32 | #123C32 | the emerald field: hero cards, next-prayer row, page chip |
| onDeep / onDeepMuted | #F8F6EF / #BFD3C9 | #F4F1E8 / #B5CBBF | #FBF6EC / #C9D6C8 | text on the emerald field (11.3:1 / 7.8:1) |
| tileEmpty / tileDone | #1C4A3D / #2F8A6A | same | same | juz tiles on the emerald field |
| danger | #B3402A | #E07A5F | #B3402A | always paired with an icon or text |

Contrast was measured with a script, not estimated: every text pair above is ≥ 4.5:1.

## 3. Typography

- **Interface:** Cairo 400 / 500 / 700 / 800. Body text is 16, captions are at least 12, never smaller.
- **Quran:** Amiri Quran (`QURAN_FONT`), used only for Quran text. Mushaf pages are authentic scans, not rendered text.
- **Numbers:** Western digits everywhere. Timers, page numbers and counts use `fontVariant: ["tabular-nums"]`, so countdowns don't jitter.
- **Arabic counting:** counted nouns use `utils/arabicPlural.ts`, giving يوم واحد، يومان، 7 أيام، 15 يومًا.

## 4. Space, shape, motion

| Category | Values |
|---|---|
| Spacing (4/8 rhythm) | 4, 8, 12, 16, 20, 24, 32 |
| Radius | tile 4, sm 8, md 12, lg 16, xl 24 (emerald field), full |
| Motion tokens | `motion.press` 120 ms, `fast` 180, `base` 240, `slow` 360 |
| Touch target | `touchTarget` 48dp; the floor is 44 |

Motion:
- There is one authored motion moment: the juz tiles glaze in a stagger over 900 ms.
- Everything else is feedback: a 0.985 press scale on cards, a 220 ms expand, and the snackbar slide.
- With Reduce Motion on, all of it is skipped and screen transitions become `none`.

## 5. Components (`components/ui` + feature components)

| Component | Notes |
|---|---|
| `Card` | `tone="primary"` is the emerald field (radius 24, padding 20). Otherwise a surface card with a hairline. Press scale 0.985. |
| `IconButton` | 48×48. `stretch` variant shares a toolbar row evenly. Pressed or active shows a `primarySoft` fill. |
| `PrimaryButton` / `Button` | 52dp, `onPrimary` text |
| `Chip`, `SegmentedControl` | min-height 44 |
| `ProgressBar` (`trackColor`), `ProgressRing` | progress |
| `Skeleton`, `SkeletonCard` | Pulsing placeholders; static under Reduce Motion |
| `Expandable` | 48dp header, `accessibilityState.expanded` |
| `showSnackbar(msg, action?)` + `SnackbarHost` | Transient feedback with an optional undo. Announced to screen readers. Auto-hides after 3.5 s (5 s with an action). |
| `StateView`, `EmptyState`, `ErrorState`, `OfflineBanner`, `BottomSheet` | Existing, restyled through tokens |
| `JuzTiles` | 30 tiles. Fill rises with pages read; gold khatam when the whole juz is read; gold outline on the current juz. Exposed as a progress bar to accessibility. |
| `PrayerBoard` | Fixed rows. The next prayer is lit on the emerald field with a live countdown; past prayers are muted. |
| `ListRow` | 68dp row. 44px tile icon well (radius 6, `primarySoft`). 16px title, 13px subtitle. Pressed state shows a `primarySoft` fill. |
| `StateView` | 72px tile icon well, 18px title, primary action, 48dp secondary text action |
| `CustomTabBar` | Material 3 active pill. 64dp rows, 12px labels. RTL order is fixed: الرئيسية ← المزيد. |

## 6. Rules

- No side-stripe borders, kicker or eyebrow labels, or emoji icons. Icons are Lucide at stroke 1.75–2.
- One primary action per screen. On home it is the gold "تابع من الصفحة N".
- The Mushaf page is never shrunk by chrome. The reader toolbar keeps its original order and positions: prev, bookmark, index, listen, zoom, settings, fullscreen, next.
- Juz tiles only glaze from pages actually read, never from the reading position alone. This is enforced by a unit test.

## 7. Known literals

- The Qibla pointer triangle uses transparent borders, a geometry trick, not a colour choice.
- The Kaaba glyph on the Qibla dial is filled #111412: kiswa black is the Kaaba's own colour.
- The Mushaf scan background follows `mushafBackground`.
