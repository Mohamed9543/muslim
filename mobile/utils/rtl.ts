import { I18nManager, Platform } from "react-native";

/**
 * RTL strategy: every screen in this app lays itself out explicitly RTL
 * (`flexDirection: "row-reverse"`, `textAlign: "right"`, reversed tab order).
 * react-native-web ignores I18nManager entirely, so that explicit approach is
 * the only one that works on web. On iOS/Android, letting I18nManager mirror
 * layouts as well would flip those explicit rows *back* to LTR (this was a
 * real bug: after the first restart with forceRTL(true), native rows and the
 * tab bar rendered left-to-right). So native auto-mirroring is disabled and
 * all three platforms render the same explicit RTL layout.
 *
 * Changing these flags only takes effect after an app restart on native; the
 * first launch on a device whose locale is Arabic will already be correct
 * because allowRTL(false) is applied before the first layout.
 */
export function configureLayoutDirection(): void {
  if (Platform.OS === "web") return;
  I18nManager.allowRTL(false);
  I18nManager.forceRTL(false);
}

/** @deprecated kept for backwards compatibility — use configureLayoutDirection(). */
export const enforceRTL = configureLayoutDirection;

export function isRTL(): boolean {
  return true; // the UI is always RTL by construction
}
