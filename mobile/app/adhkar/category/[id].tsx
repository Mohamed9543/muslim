import React from "react";
import { useLocalSearchParams } from "expo-router";
import { HisnCategoryView } from "@/components/content/HisnCategoryView";

export default function AdhkarCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HisnCategoryView kind="adhkar" categoryId={String(id)} />;
}
