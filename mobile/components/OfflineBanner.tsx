import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { WifiOff } from "lucide-react-native";

/** Shows a small banner whenever the device has no internet connectivity. */
export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOffline(state.isConnected === false || state.isInternetReachable === false);
    });
    return () => unsubscribe();
  }, []);

  if (!isOffline) return null;

  return (
    <View className="flex-row-reverse items-center justify-center gap-2 bg-ink-800 px-4 py-2">
      <WifiOff size={16} color="#F3F1EC" />
      <Text className="text-xs text-ink-50">لا يوجد اتصال بالإنترنت، سيتم عرض المحتوى المخزن مسبقًا</Text>
    </View>
  );
}

export default OfflineBanner;
