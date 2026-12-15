import React, { memo, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Image } from "expo-image";
import { RefreshCw } from "lucide-react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { pageSource, useMushafOfflineStore } from "@/services/mushafOffline";

/** Width/height of the scanned page (501.12 × 697.92 pt in the source PDF). */
export const PAGE_ASPECT = 501.12 / 697.92;

interface Props {
  page: number;
  width: number;
  height: number;
  onPress?: () => void;
  onLoaded?: (page: number) => void;
}

/**
 * One scanned page of the Qaloun Mushaf, fitted inside (width × height)
 * without cropping. Shows a spinner while loading and a retry control on
 * failure — never a fake or placeholder page.
 */
function MushafPageBase({ page, width, height, onPress, onLoaded }: Props) {
  const colors = useThemeColors();
  const downloaded = useMushafOfflineStore((s) => s.downloaded.includes(page));
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  const fitWidth = Math.min(width, height * PAGE_ASPECT);
  const fitHeight = fitWidth / PAGE_ASPECT;
  const source = pageSource(page, downloaded ? [page] : []);

  return (
    <View style={{ width, height, alignItems: "center", justifyContent: "center" }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="image"
        accessibilityLabel={`صفحة ${page} من مصحف قالون`}
        accessibilityHint="اضغط لإظهار أو إخفاء أدوات القراءة"
        style={{ width: fitWidth, height: fitHeight, backgroundColor: colors.mushafBackground }}
      >
        {status !== "error" ? (
          <Image
            key={`${page}-${attempt}-${downloaded ? "local" : "remote"}`}
            source={source}
            style={{ width: fitWidth, height: fitHeight }}
            contentFit="contain"
            cachePolicy="memory-disk"
            transition={120}
            recyclingKey={String(page)}
            onLoad={() => {
              setStatus("ready");
              onLoaded?.(page);
            }}
            onError={() => setStatus("error")}
          />
        ) : null}
        {status === "loading" ? (
          <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }} pointerEvents="none">
            <ActivityIndicator color={colors.primary} />
            <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 8 }}>صفحة {page}</Text>
          </View>
        ) : null}
        {status === "error" ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
            <Text style={{ color: colors.textPrimary, fontSize: 15, fontWeight: "700", textAlign: "center" }}>تعذر تحميل الصفحة {page}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "center", marginTop: 6, lineHeight: 20 }}>
              تحقق من اتصالك بالإنترنت أو من تشغيل خادم نور. الصفحات التي قرأتها سابقًا تبقى متاحة دون اتصال.
            </Text>
            <Pressable
              onPress={() => {
                setStatus("loading");
                setAttempt((a) => a + 1);
              }}
              accessibilityRole="button"
              style={({ pressed }) => ({
                marginTop: 14,
                minHeight: 44,
                paddingHorizontal: 18,
                borderRadius: 12,
                flexDirection: "row-reverse",
                alignItems: "center",
                gap: 8,
                backgroundColor: colors.surfaceAlt,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <RefreshCw size={16} color={colors.textPrimary} />
              <Text style={{ color: colors.textPrimary, fontWeight: "600" }}>إعادة المحاولة</Text>
            </Pressable>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

export const MushafPage = memo(MushafPageBase);
export default MushafPage;
