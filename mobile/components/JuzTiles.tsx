import React, { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, { Polygon } from "react-native-svg";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useReducedMotion } from "@/components/ui";
import type { JuzTileState } from "@/utils/juzProgress";

/** Eight-pointed star (khatam), the glaze mark of a finished juz. */
export function Khatam({ size, color }: { size: number; color: string }) {
  const c = size / 2;
  const r1 = size * 0.5;
  const r2 = size * 0.36;
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? r1 : r2;
    const a = (Math.PI / 8) * i - Math.PI / 2;
    pts.push(`${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`);
  }
  return (
    <Svg width={size} height={size}>
      <Polygon points={pts.join(" ")} fill={color} />
    </Svg>
  );
}

/**
 * Thirty tiles, one per juz, laid out like a strip of glazed Qallaline tiles.
 * Read right-to-left, top row juz 1–15. A finished juz is glazed emerald with a
 * gold khatam; a partly read juz fills from the bottom; the juz you are in now
 * carries a gold outline. Drawn on the emerald field (`colors.deep`).
 */
export function JuzTiles({ tiles, perRow = 15, label }: { tiles: JuzTileState[]; perRow?: number; label: string }) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const glaze = useRef(new Animated.Value(reduced ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) {
      glaze.setValue(1);
      return;
    }
    // One authored moment: the finished tiles glaze in reading order, once.
    Animated.timing(glaze, { toValue: 1, duration: 900, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [reduced, glaze]);

  const rows: JuzTileState[][] = [];
  for (let i = 0; i < tiles.length; i += perRow) rows.push(tiles.slice(i, i + perRow));

  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={{ gap: 4 }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: "row-reverse", gap: 4 }}>
          {row.map((t) => {
            const i = t.juz - 1;
            const start = i / tiles.length;
            const opacity = glaze.interpolate({ inputRange: [start * 0.8, Math.min(1, start * 0.8 + 0.25)], outputRange: [0, 1], extrapolate: "clamp" });
            return (
              <View
                key={t.juz}
                style={{
                  flex: 1,
                  aspectRatio: 1,
                  borderRadius: 4,
                  backgroundColor: colors.tileEmpty,
                  borderWidth: t.current ? 1.5 : 0,
                  borderColor: colors.goldLight,
                  overflow: "hidden",
                  justifyContent: "flex-end",
                }}
              >
                {t.fraction > 0 ? (
                  <Animated.View
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: `${Math.max(12, Math.round(t.fraction * 100))}%`,
                      backgroundColor: colors.tileDone,
                      opacity,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {t.done ? <Khatam size={10} color={colors.goldLight} /> : null}
                  </Animated.View>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export default JuzTiles;
