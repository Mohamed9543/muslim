/**
 * Design tokens for Noor — "Tunis tiles" world.
 *
 * Deep emerald and warm ivory, with gold kept for one job each: the glaze of
 * finished progress tiles and the primary action on an emerald field. Colour
 * is committed at region scale (the emerald reading card, the lit prayer row)
 * instead of scattered accents. No gradients, no glass, no decorative shadow.
 *
 * Brand palette (from the product brief): emerald #123C32, green #176B50,
 * gold #C6A45C, ivory #F8F6EF, text #202923, secondary #788078.
 * Two deliberate deviations, both for WCAG AA with older readers in mind:
 * - small secondary text uses #6B736B (4.5:1 on ivory) instead of #788078 (3.8:1);
 * - gold used as *text or icon on a light ground* is the deeper #8A6D2C
 *   (4.5:1); the brand gold #C6A45C stays for fills and for gold on emerald.
 */

export type ThemeMode = "light" | "dark" | "quran";

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  /** Gold for text/icons on the screen's own ground (AA-safe per theme). */
  gold: string;
  /** Brand gold for fills, and for gold drawn on the `deep` emerald field. */
  goldLight: string;
  danger: string;
  success: string;
  /** Foreground for content drawn on a `primary` fill. */
  onPrimary: string;
  /** Background behind Mushaf page scans. */
  mushafBackground: string;
  /** The committed emerald field: reading card, lit prayer row, headers. */
  deep: string;
  /** Text on `deep`. */
  onDeep: string;
  /** Secondary text on `deep`. */
  onDeepMuted: string;
  /** Unglazed tile on `deep` (progress not yet reached). */
  tileEmpty: string;
  /** Glazed tile on `deep` (progress done). */
  tileDone: string;
  /** Soft tint of primary for selected / current rows on the light ground. */
  primarySoft: string;
}

export const lightColors: ThemeColors = {
  background: "#F8F6EF",
  surface: "#FFFFFF",
  surfaceAlt: "#F0EDE3",
  border: "#E4DECD",
  textPrimary: "#202923",
  textSecondary: "#4E574F",
  textMuted: "#6B736B",
  primary: "#176B50",
  primaryDark: "#123C32",
  primaryLight: "#2F8A6A",
  gold: "#8A6D2C",
  goldLight: "#C6A45C",
  danger: "#B3402A",
  success: "#176B50",
  onPrimary: "#FFFFFF",
  mushafBackground: "#FFFFFF",
  deep: "#123C32",
  onDeep: "#F8F6EF",
  onDeepMuted: "#BFD3C9",
  tileEmpty: "#1C4A3D",
  tileDone: "#2F8A6A",
  primarySoft: "#E6EFE9",
};

export const darkColors: ThemeColors = {
  background: "#101B17",
  surface: "#192720",
  surfaceAlt: "#213129",
  border: "#2C3D34",
  textPrimary: "#F4F1E8",
  textSecondary: "#C9CEC6",
  textMuted: "#9BA59D",
  primary: "#5DB08F",
  primaryDark: "#2F7A5E",
  primaryLight: "#8CCBB0",
  gold: "#D2B36D",
  goldLight: "#D2B36D",
  danger: "#E07A5F",
  success: "#8CCBB0",
  onPrimary: "#0C1612",
  mushafBackground: "#192720",
  deep: "#123C32",
  onDeep: "#F4F1E8",
  onDeepMuted: "#B5CBBF",
  tileEmpty: "#1C4A3D",
  tileDone: "#2F8A6A",
  primarySoft: "#1D3A30",
};

/** Reading mode: sepia page, low glare, same emerald identity. */
export const quranColors: ThemeColors = {
  background: "#FBF6EC",
  surface: "#FFFCF5",
  surfaceAlt: "#F3ECDA",
  border: "#E3D8BE",
  textPrimary: "#241F14",
  textSecondary: "#4A4130",
  textMuted: "#7A6F55",
  primary: "#176B50",
  primaryDark: "#123C32",
  primaryLight: "#2F8A6A",
  gold: "#8A6D2C",
  goldLight: "#C6A45C",
  danger: "#B3402A",
  success: "#176B50",
  onPrimary: "#FFFFFF",
  mushafBackground: "#FBF6EC",
  deep: "#123C32",
  onDeep: "#FBF6EC",
  onDeepMuted: "#C9D6C8",
  tileEmpty: "#1C4A3D",
  tileDone: "#2F8A6A",
  primarySoft: "#EAE8D6",
};

export const palettesByMode: Record<ThemeMode, ThemeColors> = {
  light: lightColors,
  dark: darkColors,
  quran: quranColors,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  /** Tile corners: progress tiles, chips' inner marks. */
  tile: 4,
  sm: 8,
  md: 12,
  lg: 16,
  /** Large fields: the emerald reading card, sheets. */
  xl: 24,
  full: 999,
};

/** Motion tokens: one rhythm for the whole app (ms). */
export const motion = {
  press: 120,
  fast: 180,
  base: 240,
  slow: 360,
};

/** Minimum touch target (Android-first: 48dp). */
export const touchTarget = 48;

/**
 * Typography. Cairo (UI) and Amiri Quran (Quran text) are bundled through
 * @expo-google-fonts (SIL Open Font License) and loaded in app/_layout.tsx.
 * UI Text picks the Cairo weight file from `fontWeight` automatically — see
 * utils/fonts.ts — so screens keep using className="font-bold" etc.
 */
export const typography = {
  fontFamily: {
    regular: "Cairo_400Regular",
    medium: "Cairo_500Medium",
    semibold: "Cairo_600SemiBold",
    bold: "Cairo_700Bold",
    quran: "AmiriQuran_400Regular",
  },
  size: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 30,
    display: 36,
  },
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
    loose: 2,
  },
};

export const theme = {
  palettesByMode,
  spacing,
  radius,
  typography,
  motion,
  touchTarget,
};

export default theme;
