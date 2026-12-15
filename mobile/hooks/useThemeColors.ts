import { useColorScheme } from "react-native";
import { palettesByMode, ThemeColors } from "@/constants/theme";
import { useSettingsStore } from "@/store/settingsStore";

/**
 * Resolves the active color palette: an explicit "quran" reading-mode
 * override always wins, otherwise the user's stored themeMode ("light" |
 * "dark") is used; a future "system" option could fall back to the OS
 * color scheme via useColorScheme(), left wired below for that purpose.
 */
export function useThemeColors(): ThemeColors {
  const themeMode = useSettingsStore((s) => s.themeMode);
  const systemScheme = useColorScheme();

  if (themeMode === "quran") return palettesByMode.quran;
  if (themeMode === "dark") return palettesByMode.dark;
  if (themeMode === "light") return palettesByMode.light;

  return palettesByMode[systemScheme === "dark" ? "dark" : "light"];
}

export default useThemeColors;
