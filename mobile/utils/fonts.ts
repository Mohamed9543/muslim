import { Text, TextInput, StyleSheet, TextStyle } from "react-native";
import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from "@expo-google-fonts/cairo";
import { AmiriQuran_400Regular } from "@expo-google-fonts/amiri-quran";

/** Font assets loaded once at startup (app/_layout.tsx). */
export const FONT_ASSETS = {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
  AmiriQuran_400Regular,
};

export const QURAN_FONT = "AmiriQuran_400Regular";

function cairoFor(weight: TextStyle["fontWeight"]): string {
  const w = typeof weight === "number" ? weight : weight === "bold" ? 700 : parseInt(String(weight ?? "400"), 10) || 400;
  if (w >= 700) return "Cairo_700Bold";
  if (w >= 600) return "Cairo_600SemiBold";
  if (w >= 500) return "Cairo_500Medium";
  return "Cairo_400Regular";
}

let installed = false;

/**
 * Makes every <Text>/<TextInput> render in Cairo without touching every
 * screen. Custom fonts are registered one family per weight file, so a
 * `fontWeight: "bold"` must be translated into the "Cairo_700Bold" family —
 * otherwise Android falls back to the system font and web synthesizes a fake
 * bold. Any explicit fontFamily (e.g. the Quran font) is left untouched.
 */
export function installGlobalFont(): void {
  if (installed) return;
  installed = true;

  for (const Component of [Text, TextInput] as any[]) {
    const originalRender = Component.render;
    if (typeof originalRender !== "function") continue;
    Component.render = function patchedRender(props: any, ref: any) {
      const flat = (StyleSheet.flatten(props.style) ?? {}) as TextStyle;
      if (flat.fontFamily) return originalRender.call(this, props, ref);
      const fontFamily = cairoFor(flat.fontWeight);
      return originalRender.call(this, { ...props, style: [props.style, { fontFamily, fontWeight: "normal" }] }, ref);
    };
  }
}
