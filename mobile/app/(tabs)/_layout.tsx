import React from "react";
import { Tabs } from "expo-router";
import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Home, BookOpen, Clock, BookHeart, Menu } from "lucide-react-native";
import { View } from "react-native";
import { useThemeColors } from "@/hooks/useThemeColors";
import { MiniPlayer } from "@/components/MiniPlayer";
import { CustomTabBar } from "@/components/CustomTabBar";

/**
 * Renders the global MiniPlayer directly above the (custom, RTL-correct —
 * see CustomTabBar.tsx) bottom tab bar so it stays visible across all tab
 * screens, per product spec.
 */
function TabBarWithMiniPlayer(props: BottomTabBarProps) {
  return (
    <View>
      <MiniPlayer />
      <CustomTabBar {...props} />
    </View>
  );
}

export default function TabsLayout() {
  const colors = useThemeColors();

  return (
    <Tabs
      tabBar={(props) => <TabBarWithMiniPlayer {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "الرئيسية", tabBarIcon: ({ color, size }) => <Home color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="quran"
        options={{ title: "القرآن", tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="prayer"
        options={{ title: "الصلاة", tabBarIcon: ({ color, size }) => <Clock color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="hadith"
        options={{ title: "الأحاديث", tabBarIcon: ({ color, size }) => <BookHeart color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: "المزيد", tabBarIcon: ({ color, size }) => <Menu color={color} size={size} /> }}
      />
    </Tabs>
  );
}
