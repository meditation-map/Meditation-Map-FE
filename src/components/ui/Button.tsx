import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import AppText from "@/components/ui/AppText";
import { colors, radii } from "@/theme";
import { useAccent, type AccentScale } from "@/theme/accent";

type Variant = "primary" | "secondary" | "ghost" | "danger";

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: "md" | "lg";
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** 모드별 포인트 색에 맞춘 변형별 색 */
function paletteFor(accent: AccentScale): Record<Variant, { bg: string; fg: string; border: string }> {
  return {
    primary: { bg: accent.p600, fg: colors.white, border: accent.p600 },
    secondary: { bg: colors.white, fg: accent.p600, border: accent.p200 },
    ghost: { bg: "transparent", fg: accent.p600, border: "transparent" },
    danger: { bg: colors.white, fg: colors.danger, border: colors.danger },
  };
}

export default function Button({
  title,
  onPress,
  variant = "primary",
  size = "md",
  disabled,
  loading,
  icon,
  style,
  accessibilityLabel,
}: Props) {
  const accent = useAccent();
  const p = paletteFor(accent)[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      onPress={inactive ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        size === "lg" ? styles.lg : styles.md,
        { backgroundColor: p.bg, borderColor: p.border, opacity: inactive ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={p.fg} /> : icon}
      <AppText variant={size === "lg" ? "buttonLg" : "buttonMd"} color={p.fg}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  md: { paddingVertical: 10, paddingHorizontal: 16, minHeight: 44 },
  lg: { paddingVertical: 14, paddingHorizontal: 20, minHeight: 52 },
});
