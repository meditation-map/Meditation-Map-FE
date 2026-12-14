import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AppText from "@/components/ui/AppText";
import { useToastStore, type ToastVariant } from "@/stores/toastStore";
import { colors, radii, shadow } from "@/theme";
import { useAccent, type AccentScale } from "@/theme/accent";

/** 성공 토스트는 모드 포인트 색을 따른다 */
function bgFor(accent: AccentScale): Record<ToastVariant, string> {
  return {
    error: colors.danger,
    success: accent.p600,
    info: colors.charcoal,
  };
}

/** 화면 위쪽에 겹쳐 뜨는 토스트. 누르면 닫힌다. (웹 Toaster 대응) */
export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  if (toasts.length === 0) return null;
  const bg = bgFor(accent);
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: insets.top + 8 }]}>
      {toasts.map((t) => (
        <Pressable
          key={t.id}
          accessibilityRole="alert"
          onPress={() => dismiss(t.id)}
          style={[styles.toast, { backgroundColor: bg[t.variant] }]}
        >
          <AppText variant="body2" color={colors.white}>
            {t.message}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 16, right: 16, gap: 8, zIndex: 1000 },
  toast: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: radii.md, ...shadow.soft },
});
