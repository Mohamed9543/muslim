import React from "react";
import { Stack } from "expo-router";

export default function AdhkarLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="category/[id]" />
      <Stack.Screen name="tasbeeh" />
    </Stack>
  );
}
