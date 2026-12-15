import React from "react";
import { Text, View } from "react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { HadithGrade, gradeLabel } from "@/services/hadithLibrary";

/** Grades exactly as the dataset gives them, each with the grader's name. Renders nothing when there are none. */
export function GradeBadges({ grades, compact }: { grades: HadithGrade[]; compact?: boolean }) {
  const colors = useThemeColors();
  if (!grades.length) return null;
  const list = compact ? grades.slice(0, 2) : grades;
  return (
    <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
      {list.map((g, i) => {
        const l = gradeLabel(g);
        const color = l.tone === "sahih" ? colors.success : l.tone === "hasan" ? colors.primary : l.tone === "daif" ? colors.danger : colors.textSecondary;
        return (
          <View key={i} style={{ flexDirection: "row-reverse", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceAlt }}>
            <Text style={{ color, fontSize: 12, fontWeight: "700" }}>{l.grade}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>— {l.grader}</Text>
          </View>
        );
      })}
      {compact && grades.length > 2 ? <Text style={{ color: colors.textMuted, fontSize: 11, alignSelf: "center" }}>+{grades.length - 2}</Text> : null}
    </View>
  );
}
