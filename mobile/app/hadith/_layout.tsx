import React from "react";
import { Stack } from "expo-router";

export default function HadithLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="category/[id]" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
