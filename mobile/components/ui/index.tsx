import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  Text,
  View,
  ViewStyle,
  useWindowDimensions,
} from "react-native";
import Svg, { Circle } from "react-native-svg";
import { ChevronDown, ChevronLeft, CloudOff, Inbox, LucideIcon, TriangleAlert, X } from "lucide-react-native";
import { create } from "zustand";
import { useThemeColors } from "@/hooks/useThemeColors";

/* ------------------------------------------------------------------ */
/* Hooks                                                               */
/* ------------------------------------------------------------------ */

/** Mirrors the OS "Reduce Motion" setting so animations can be skipped. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => mounted && setReduced(v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", (v) => setReduced(v));
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);
  return reduced;
}

/** Horizontal gutter + max content width that adapt to phone / tablet / web. */
export function useLayout() {
  const { width } = useWindowDimensions();
  const isWide = width >= 600;
  return { width, isWide, gutter: isWide ? 24 : 16, maxWidth: 720 };
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

/** Scrollable page body constrained to a readable width on large screens. */
export function ScreenScroll({
  children,
  contentStyle,
  bottomInset = 32,
}: {
  children: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  bottomInset?: number;
}) {
  const colors = useThemeColors();
  const { gutter, maxWidth } = useLayout();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={[{ padding: gutter, paddingBottom: bottomInset, width: "100%", maxWidth, alignSelf: "center" }, contentStyle]}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
  tone = "surface",
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** "primary" is the committed emerald field (one per screen, for the screen's main job). */
  tone?: "surface" | "alt" | "primary";
}) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const bg = tone === "primary" ? colors.deep : tone === "alt" ? colors.surfaceAlt : colors.surface;
  const base: ViewStyle = {
    backgroundColor: bg,
    borderColor: tone === "surface" ? colors.border : bg,
    borderWidth: 1,
    borderRadius: tone === "primary" ? 24 : 16,
    padding: tone === "primary" ? 20 : 16,
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [base, { opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed && !reduced ? 0.985 : 1 }] }, style]}
    >
      {children}
    </Pressable>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  const colors = useThemeColors();
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginTop: 24, marginBottom: 10 }}>
      <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700", textAlign: "right" }}>
        {title}
      </Text>
      {action ? (
        <Pressable onPress={action.onPress} hitSlop={12} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, minHeight: 32, justifyContent: "center" })}>
          <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "600" }}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Standard tappable row: icon well (right), title + subtitle, trailing slot / chevron (left). */
export function ListRow({
  title,
  subtitle,
  icon: Icon,
  iconColor,
  trailing,
  onPress,
  showChevron = true,
  accessibilityLabel,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  iconColor?: string;
  trailing?: React.ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  accessibilityLabel?: string;
}) {
  const colors = useThemeColors();
  const content = (
    <>
      {Icon ? (
        <View style={{ width: 44, height: 44, borderRadius: 6, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft, marginLeft: 14 }}>
          <Icon size={22} color={iconColor ?? colors.primary} strokeWidth={1.75} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "600", textAlign: "right", lineHeight: 26 }}>{title}</Text>
        {subtitle ? (
          <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "right", marginTop: 2, lineHeight: 20 }}>{subtitle}</Text>
        ) : null}
      </View>
      {trailing}
      {onPress && showChevron ? <ChevronLeft size={18} color={colors.textMuted} style={{ marginRight: 8 }} /> : null}
    </>
  );
  const style: ViewStyle = {
    flexDirection: "row-reverse",
    alignItems: "center",
    minHeight: 68,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    marginBottom: 8,
  };
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [style, pressed ? { backgroundColor: colors.primarySoft } : null]}
    >
      {content}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Controls                                                            */
/* ------------------------------------------------------------------ */

export function IconButton({
  icon: Icon,
  label,
  onPress,
  color,
  size = 22,
  active,
  disabled,
  filled,
  stretch,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  size?: number;
  active?: boolean;
  disabled?: boolean;
  filled?: boolean;
  /** Share a toolbar's width evenly (keeps 48dp height, lets 8 tools fit a 360dp phone). */
  stretch?: boolean;
}) {
  const colors = useThemeColors();
  const tint = color ?? (active ? colors.primary : colors.textSecondary);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected: !!active }}
      style={({ pressed }) => ({
        width: stretch ? undefined : 48,
        flex: stretch ? 1 : undefined,
        minWidth: stretch ? 40 : undefined,
        height: 48,
        borderRadius: stretch ? 12 : 24,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: filled ? colors.primary : pressed ? colors.primarySoft : active && stretch ? colors.primarySoft : "transparent",
        opacity: disabled ? 0.35 : 1,
      })}
    >
      <Icon size={size} color={filled ? colors.onPrimary : tint} fill={active && !filled ? tint : "none"} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => ({
        minHeight: 44,
        paddingHorizontal: 16,
        borderRadius: 999,
        justifyContent: "center",
        backgroundColor: selected ? colors.primary : colors.surfaceAlt,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Text style={{ color: selected ? colors.onPrimary : colors.textSecondary, fontSize: 14, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  const colors = useThemeColors();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: "row-reverse", backgroundColor: colors.surfaceAlt, borderRadius: 12, padding: 4 }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 44,
              borderRadius: 9,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: selected ? colors.surface : "transparent",
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text style={{ color: selected ? colors.textPrimary : colors.textMuted, fontSize: 14, fontWeight: selected ? "700" : "500" }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon: Icon,
  loading,
  disabled,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
}) {
  const colors = useThemeColors();
  const bg = variant === "primary" ? colors.primary : variant === "danger" ? "transparent" : colors.surfaceAlt;
  const fg = variant === "primary" ? colors.onPrimary : variant === "danger" ? colors.danger : colors.textPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      style={({ pressed }) => ({
        minHeight: 48,
        borderRadius: 14,
        paddingHorizontal: 18,
        flexDirection: "row-reverse",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: bg,
        borderWidth: variant === "danger" ? 1 : 0,
        borderColor: colors.danger,
        opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      {loading ? <ActivityIndicator color={fg} /> : Icon ? <Icon size={18} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 15, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Progress                                                            */
/* ------------------------------------------------------------------ */

export function ProgressBar({
  value,
  color,
  height = 6,
  label,
  trackColor,
}: {
  value: number;
  color?: string;
  height?: number;
  label?: string;
  /** Pass colors.tileEmpty (or similar) when drawn on the emerald field. */
  trackColor?: string;
}) {
  const colors = useThemeColors();
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={{ height, borderRadius: height, backgroundColor: trackColor ?? colors.surfaceAlt, overflow: "hidden", flexDirection: "row-reverse" }}
    >
      <View style={{ width: `${pct * 100}%`, backgroundColor: color ?? colors.primary, borderRadius: height }} />
    </View>
  );
}

export function ProgressRing({
  value,
  size = 64,
  stroke = 6,
  color,
  trackColor,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  children?: React.ReactNode;
}) {
  const colors = useThemeColors();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor ?? colors.surfaceAlt} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color ?? colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - pct)}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Sheets & states                                                     */
/* ------------------------------------------------------------------ */

export function BottomSheet({
  visible,
  onClose,
  title,
  children,
  scroll = true,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  scroll?: boolean;
}) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const { height } = useWindowDimensions();
  const { maxWidth } = useLayout();
  return (
    <Modal visible={visible} transparent animationType={reduced ? "none" : "fade"} onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.45)" }} onPress={onClose} accessibilityLabel="إغلاق" />
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: height * 0.85,
            paddingBottom: 24,
            width: "100%",
            maxWidth: maxWidth + 48,
            alignSelf: "center",
          }}
        >
          <View style={{ alignItems: "center", paddingTop: 8 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
          </View>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingTop: 4 }}>
            <Text accessibilityRole="header" style={{ color: colors.textPrimary, fontSize: 17, fontWeight: "700", paddingHorizontal: 8 }}>
              {title}
            </Text>
            <IconButton icon={X} label="إغلاق" onPress={onClose} />
          </View>
          {scroll ? (
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          ) : (
            <View style={{ paddingHorizontal: 20, flexShrink: 1 }}>{children}</View>
          )}
        </View>
      </View>
    </Modal>
  );
}

type StateKind = "loading" | "empty" | "error" | "offline";

export function StateView({
  kind,
  title,
  description,
  icon,
  action,
  secondaryAction,
}: {
  kind: StateKind;
  title?: string;
  description?: string;
  icon?: LucideIcon;
  action?: { label: string; onPress: () => void };
  /** A quieter alternative, e.g. "use my chosen city" when location is refused. */
  secondaryAction?: { label: string; onPress: () => void };
}) {
  const colors = useThemeColors();
  if (kind === "loading") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 48 }} accessibilityLiveRegion="polite">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.textMuted, marginTop: 12, fontSize: 14 }}>{title ?? "جارٍ التحميل..."}</Text>
      </View>
    );
  }
  const Icon = icon ?? (kind === "error" ? TriangleAlert : kind === "offline" ? CloudOff : Inbox);
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingVertical: 48 }}>
      <View style={{ width: 72, height: 72, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: kind === "error" ? colors.surfaceAlt : colors.primarySoft }}>
        <Icon size={30} color={kind === "error" ? colors.danger : colors.primary} strokeWidth={1.75} />
      </View>
      <Text style={{ color: colors.textPrimary, marginTop: 18, fontSize: 18, fontWeight: "700", textAlign: "center" }}>
        {title ?? (kind === "offline" ? "لا يوجد اتصال بالإنترنت" : kind === "error" ? "حدث خطأ" : "لا يوجد محتوى بعد")}
      </Text>
      {description ? (
        <Text style={{ color: colors.textSecondary, marginTop: 6, fontSize: 15, textAlign: "center", lineHeight: 24, maxWidth: 320 }}>{description}</Text>
      ) : null}
      {action ? (
        <View style={{ marginTop: 20, minWidth: 200 }}>
          <PrimaryButton label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
      {secondaryAction ? (
        <Pressable onPress={secondaryAction.onPress} accessibilityRole="button" style={{ marginTop: 8, minHeight: 48, paddingHorizontal: 16, justifyContent: "center" }}>
          <Text style={{ color: colors.primary, fontSize: 15, fontWeight: "600", textAlign: "center" }}>{secondaryAction.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Small "source / riwaya" attribution line used under religious content. */
export function SourceNote({ children }: { children: string }) {
  const colors = useThemeColors();
  return <Text style={{ color: colors.textMuted, fontSize: 12, textAlign: "right", lineHeight: 18 }}>{children}</Text>;
}

/* ------------------------------------------------------------------ */
/* Skeletons, expandable sections, snackbar                            */
/* ------------------------------------------------------------------ */

/** Placeholder block that breathes gently while content loads (static under Reduce Motion). */
export function Skeleton({ width = "100%", height = 14, radius = 6, style }: { width?: number | `${number}%`; height?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);
  return <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ width, height, borderRadius: radius, backgroundColor: colors.surfaceAlt, opacity: reduced ? 0.8 : pulse }, style]} />;
}

/** A card-shaped skeleton: title line + a few text lines, right-aligned like Arabic copy. */
export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  const colors = useThemeColors();
  return (
    <View accessibilityLabel="جارٍ التحميل" style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 16, gap: 10, alignItems: "flex-end" }}>
      <Skeleton width="40%" height={16} />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? "60%" : "100%"} />
      ))}
    </View>
  );
}

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** Section that folds open in place. Header is a 48dp button announcing expanded state. */
export function Expandable({ title, subtitle, children, initiallyOpen = false }: { title: string; subtitle?: string; children: React.ReactNode; initiallyOpen?: boolean }) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(initiallyOpen);
  const toggle = () => {
    if (!reduced) LayoutAnimation.configureNext(LayoutAnimation.create(220, "easeInEaseOut", "opacity"));
    setOpen((v) => !v);
  };
  return (
    <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, overflow: "hidden" }}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        style={({ pressed }) => ({ flexDirection: "row-reverse", alignItems: "center", minHeight: 56, paddingHorizontal: 16, gap: 8, opacity: pressed ? 0.7 : 1 })}
      >
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.textPrimary, fontSize: 16, fontWeight: "700", textAlign: "right" }}>{title}</Text>
          {subtitle ? <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: "right" }}>{subtitle}</Text> : null}
        </View>
        <ChevronDown size={20} color={colors.textMuted} style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }} />
      </Pressable>
      {open ? <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>{children}</View> : null}
    </View>
  );
}

interface SnackbarState {
  message: string | null;
  action?: { label: string; onPress: () => void };
  key: number;
  show: (message: string, action?: { label: string; onPress: () => void }) => void;
  hide: () => void;
}

const useSnackbarStore = create<SnackbarState>((set) => ({
  message: null,
  key: 0,
  show: (message, action) => set((s) => ({ message, action, key: s.key + 1 })),
  hide: () => set({ message: null, action: undefined }),
}));

/** Transient feedback (Material snackbar): "تمت إضافة العلامة" with an optional undo. */
export function showSnackbar(message: string, action?: { label: string; onPress: () => void }) {
  useSnackbarStore.getState().show(message, action);
}

/** Mount once near the root, above the tab bar. Announces politely, never steals focus. */
export function SnackbarHost({ bottomOffset = 96 }: { bottomOffset?: number }) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const { message, action, key, hide } = useSnackbarStore();
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!message) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: reduced ? 0 : 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    AccessibilityInfo.announceForAccessibility?.(message);
    const t = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: reduced ? 0 : 160, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => hide());
    }, action ? 5000 : 3500);
    return () => clearTimeout(t);
  }, [key]);
  if (!message) return null;
  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 16,
        right: 16,
        bottom: bottomOffset,
        alignItems: "center",
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
      }}
    >
      <View
        accessibilityLiveRegion="polite"
        style={{ flexDirection: "row-reverse", alignItems: "center", gap: 12, minHeight: 48, maxWidth: 560, width: "100%", paddingHorizontal: 16, borderRadius: 12, backgroundColor: colors.deep }}
      >
        <Text style={{ flex: 1, color: colors.onDeep, fontSize: 14, textAlign: "right" }}>{message}</Text>
        {action ? (
          <Pressable
            onPress={() => {
              action.onPress();
              hide();
            }}
            accessibilityRole="button"
            style={{ minHeight: 48, justifyContent: "center", paddingHorizontal: 4 }}
          >
            <Text style={{ color: colors.goldLight, fontSize: 14, fontWeight: "700" }}>{action.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </Animated.View>
  );
}
