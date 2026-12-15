import React, { memo } from "react";
import { Text, View } from "react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useSettingsStore } from "@/store/settingsStore";
import { QURAN_FONT } from "@/utils/fonts";
import type { Ayah } from "@/types/quran";

interface MushafTextProps {
  ayahs: Ayah[];
  surahNumber: number;
  selectedAyahNumber: number | null;
  onSelectAyah: (ayah: Ayah) => void;
}

/**
 * The API's Uthmani text prefixes the basmala to ayah 1 of every surah except
 * Al-Fatiha (where it *is* ayah 1) and At-Tawba (which has none). It is shown
 * here as a separate heading line, exactly as printed Mushafs do — the words
 * themselves are untouched. Some surahs spell it «بِّسْمِ» (with shadda), so
 * the match allows any harakat on the first letter.
 */
const BASMALA_PREFIX = /^\uFEFF?ب[\u064B-\u0652]*سْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s+/;

export function splitBasmala(surahNumber: number, ayahs: Ayah[]): { basmala: string | null; ayahs: Ayah[] } {
  if (!ayahs.length) return { basmala: null, ayahs };
  const first = ayahs[0];
  const clean = first.text.replace(/^\uFEFF/, "");
  if (surahNumber === 1 || surahNumber === 9) {
    return { basmala: null, ayahs: [{ ...first, text: clean }, ...ayahs.slice(1)] };
  }
  const m = clean.match(BASMALA_PREFIX);
  if (!m) return { basmala: null, ayahs: [{ ...first, text: clean }, ...ayahs.slice(1)] };
  return { basmala: m[0].trim(), ayahs: [{ ...first, text: clean.slice(m[0].length) }, ...ayahs.slice(1)] };
}

/**
 * Renders a surah as one continuous, justified block of Uthmani text in the
 * Amiri Quran typeface. Each ayah is a pressable inline run followed by its
 * number in an ornate verse marker; tapping selects it.
 */
function MushafTextBase({ ayahs, surahNumber, selectedAyahNumber, onSelectAyah }: MushafTextProps) {
  const colors = useThemeColors();
  const fontSize = useSettingsStore((s) => s.quranFontSize);
  const lineHeightMultiplier = useSettingsStore((s) => s.quranLineHeight);
  const { basmala, ayahs: body } = splitBasmala(surahNumber, ayahs);

  return (
    <View>
      {basmala ? (
        <Text style={{ fontFamily: QURAN_FONT, color: colors.textPrimary, fontSize: fontSize * 0.95, lineHeight: fontSize * 2.2, textAlign: "center", marginBottom: 8 }}>
          {basmala}
        </Text>
      ) : null}
      <Text
        style={{
          fontFamily: QURAN_FONT,
          color: colors.textPrimary,
          fontSize,
          lineHeight: fontSize * lineHeightMultiplier,
          textAlign: "justify",
          writingDirection: "rtl",
        }}
      >
        {body.map((ayah) => {
          const isSelected = selectedAyahNumber === ayah.number;
          return (
            <Text key={ayah.number}>
              <Text
                onPress={() => onSelectAyah(ayah)}
                accessibilityRole="button"
                accessibilityLabel={`الآية ${ayah.numberInSurah}`}
                style={isSelected ? { backgroundColor: colors.surfaceAlt, color: colors.primary } : undefined}
              >
                {ayah.text}
              </Text>
              <Text style={{ color: colors.gold, fontSize: fontSize * 0.8 }}>
                {" "}﴿{ayah.numberInSurah}﴾{" "}
              </Text>
            </Text>
          );
        })}
      </Text>
    </View>
  );
}

export const MushafText = memo(MushafTextBase);
export default MushafText;
