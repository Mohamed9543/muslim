import React from "react";
import { View, Text } from "react-native";
import { useThemeColors } from "@/hooks/useThemeColors";

interface MushafFrameProps {
  surahName: string;
  revelationType: "Meccan" | "Medinan";
  numberOfAyahs: number;
  children: React.ReactNode;
}

/**
 * Ornamental page frame for the Quran reader: a double border, a cartouche
 * header for the surah name (flanked by small dot ornaments instead of any
 * icon/emoji, per the no-emoji-as-icon rule), and explicit riwaya disclosure.
 *
 * IMPORTANT: the underlying verse text (rendered as `children`, via
 * MushafText) comes from api.alquran.cloud's Hafs 'an 'Asim ("quran-uthmani")
 * edition — the only Quran text source this app has been able to verify
 * against a real API. Neither api.alquran.cloud nor quran.com's public APIs
 * offer a Qaloon riwaya edition (checked directly against both). The riwaya
 * label below must stay honest about that — never relabel this text as
 * Qaloon or any other riwaya without actually sourcing that text.
 */
export function MushafFrame({ surahName, revelationType, numberOfAyahs, children }: MushafFrameProps) {
  const colors = useThemeColors();

  return (
    <View
      style={{ borderColor: colors.gold }}
      className="rounded-3xl border-2 p-2"
    >
      <View
        style={{ borderColor: colors.border, backgroundColor: colors.surface }}
        className="rounded-2xl border p-5"
      >
        <View className="mb-1 flex-row items-center justify-center gap-3">
          <View style={{ backgroundColor: colors.gold }} className="h-1.5 w-1.5 rounded-full" />
          <View
            style={{ borderColor: colors.gold, backgroundColor: colors.surfaceAlt }}
            className="rounded-full border px-6 py-2"
          >
            <Text style={{ color: colors.primary }} className="text-lg font-bold">
              {surahName}
            </Text>
          </View>
          <View style={{ backgroundColor: colors.gold }} className="h-1.5 w-1.5 rounded-full" />
        </View>

        <Text style={{ color: colors.textMuted, textAlign: "center" }} className="mb-6 text-xs">
          {revelationType === "Meccan" ? "مكية" : "مدنية"} · {numberOfAyahs} آية · برواية حفص عن عاصم
        </Text>

        {children}
      </View>
    </View>
  );
}

export default MushafFrame;
