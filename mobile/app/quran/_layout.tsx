import React from "react";
import { Stack } from "expo-router";

export default function QuranLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="[surah]" />
      <Stack.Screen name="search" />
    </Stack>
  );
}
