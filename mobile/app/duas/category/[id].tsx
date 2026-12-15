import React from "react";
import { useLocalSearchParams } from "expo-router";
import { HisnCategoryView } from "@/components/content/HisnCategoryView";

export default function DuaCategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HisnCategoryView kind="duas" categoryId={String(id)} />;
}
