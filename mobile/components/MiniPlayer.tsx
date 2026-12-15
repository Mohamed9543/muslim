import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import { Pause, Play, X, AlertCircle } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useAudioStore } from "@/store/audioStore";
import { getReciter } from "@/constants/reciters";

/**
 * Persistent mini player shown above the bottom tab bar while a recitation
 * is loaded. Tapping it opens the full player (app/player.tsx).
 */
export function MiniPlayer() {
  const colors = useThemeColors();
  const currentTrack = useAudioStore((s) => s.currentTrack);
  const isPlaying = useAudioStore((s) => s.isPlaying);
  const isBuffering = useAudioStore((s) => s.isBuffering);
  const error = useAudioStore((s) => s.error);
  const position = useAudioStore((s) => s.positionMillis);
  const duration = useAudioStore((s) => s.durationMillis);
  const togglePlayPause = useAudioStore((s) => s.togglePlayPause);
  const stopPlayback = useAudioStore((s) => s.stopPlayback);

  if (!currentTrack) return null;

  const reciter = getReciter(currentTrack.reciterId);
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;

  return (
    <Pressable
      onPress={() => router.push("/player")}
      accessibilityRole="button"
      accessibilityLabel={`${currentTrack.surahName}، ${reciter.name}. افتح المشغل`}
      style={({ pressed }) => ({
        marginHorizontal: 12,
        marginBottom: 8,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        overflow: "hidden",
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View style={{ flexDirection: "row-reverse", alignItems: "center", paddingHorizontal: 8, paddingVertical: 6, minHeight: 56 }}>
        <View style={{ flex: 1, paddingHorizontal: 6 }}>
          <Text numberOfLines={1} style={{ color: colors.textPrimary, fontSize: 14, fontWeight: "700", textAlign: "right" }}>
            {currentTrack.surahName}
          </Text>
          <Text numberOfLines={1} style={{ color: error ? colors.danger : colors.textMuted, fontSize: 12, textAlign: "right" }}>
            {error ?? `${reciter.name} · ${reciter.riwayaLabel}`}
          </Text>
        </View>
        <Pressable
          onPress={togglePlayPause}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "إيقاف مؤقت" : "تشغيل"}
          style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 })}
        >
          {isBuffering ? (
            <ActivityIndicator color={colors.onPrimary} size="small" />
          ) : error ? (
            <AlertCircle size={20} color={colors.onPrimary} />
          ) : isPlaying ? (
            <Pause size={20} color={colors.onPrimary} />
          ) : (
            <Play size={20} color={colors.onPrimary} />
          )}
        </Pressable>
        <Pressable
          onPress={stopPlayback}
          accessibilityRole="button"
          accessibilityLabel="إغلاق المشغل"
          style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}
        >
          <X size={18} color={colors.textMuted} />
        </Pressable>
      </View>
      <View style={{ height: 2, backgroundColor: colors.surfaceAlt, flexDirection: "row-reverse" }}>
        <View style={{ width: `${progress * 100}%`, backgroundColor: colors.primary }} />
      </View>
    </Pressable>
  );
}

export default MiniPlayer;
