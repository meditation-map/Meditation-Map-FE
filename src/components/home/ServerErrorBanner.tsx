import { Pressable, StyleSheet, View } from "react-native";
import { CloseIcon } from "@/components/region/icons";
import AppText from "@/components/ui/AppText";
import { useCatalogStore } from "@/stores/catalogStore";
import { colors, radii } from "@/theme";
import { useAccent } from "@/theme/accent";

/**
 * 카탈로그(장소·지역·전문가) 요청 실패 안내 (웹 ServerErrorBanner 대응).
 * Supabase 미연결이어도 catalogError 에 안내 문구가 들어오므로 같은 띠로 보여 준다.
 */
export default function ServerErrorBanner() {
  const catalogError = useCatalogStore((s) => s.catalogError);
  const catalogReady = useCatalogStore((s) => s.catalogReady);
  const clearCatalogError = useCatalogStore((s) => s.clearCatalogError);
  const hydrate = useCatalogStore((s) => s.hydrate);
  const accent = useAccent();

  if (!catalogError) return null;

  return (
    <View
      style={[styles.wrap, { backgroundColor: accent.p50, borderColor: accent.p200 }]}
      accessibilityRole="alert" accessibilityLiveRegion="assertive">
      <AppText variant="body2" style={styles.text}>
        {catalogError}
      </AppText>
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !catalogReady }}
          disabled={!catalogReady}
          onPress={() => void hydrate()}
          style={({ pressed }) => [styles.retry, { backgroundColor: accent.p600 }, (!catalogReady || pressed) && { opacity: 0.6 }]}
        >
          <AppText variant="buttonMd" color={colors.white}>
            다시 시도
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="오류 안내 닫기"
          hitSlop={6}
          onPress={clearCatalogError}
          style={styles.close}
        >
          <CloseIcon />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  text: { flex: 1, minWidth: 0 },
  actions: { flexDirection: "row", alignItems: "center", gap: 8 },
  retry: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.md,
  },
  close: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
});
