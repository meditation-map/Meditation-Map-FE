import { useMemo } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FilterPanel from "@/components/region/FilterPanel";
import { CloseIcon } from "@/components/region/icons";
import AppText from "@/components/ui/AppText";
import { collectAvailableTags } from "@/services/meditation/meditationService";
import { useCatalogStore } from "@/stores/catalogStore";
import { useMeditationStore } from "@/stores/meditationStore";
import { colors, radii } from "@/theme";
import { useAccent } from "@/theme/accent";

/**
 * 필터 시트 (웹의 오른쪽 드로어 대응). 웹은 오른쪽에서 밀려 나왔지만 앱에서는 엄지가 닿는 아래쪽 시트로 띄운다.
 * 열림 상태는 화면마다 따로 둔다 — 웹처럼 meditationStore.isFilterOpen 하나로 열면
 * 탭 아래 깔려 있는 홈 화면의 시트까지 같이 열린다.
 */
export default function FilterSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  const places = useCatalogStore((s) => s.places);
  const availableTags = useMemo(() => collectAvailableTags(places), [places]);
  const filters = useMeditationStore((s) => s.filters);
  const setKeyword = useMeditationStore((s) => s.setKeyword);
  const setCategory = useMeditationStore((s) => s.setCategory);
  const toggleTag = useMeditationStore((s) => s.toggleTag);
  const setSortBy = useMeditationStore((s) => s.setSortBy);
  const resetFilters = useMeditationStore((s) => s.resetFilters);
  const close = onClose;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={styles.backdrop} accessibilityLabel="필터 닫기" onPress={close} />
        <View style={[styles.panel, { paddingBottom: insets.bottom + 16 }]}>
          <View style={[styles.handle, { backgroundColor: accent.p100 }]} />
          <View style={styles.header}>
            <AppText variant="title">필터</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="닫기"
              hitSlop={8}
              onPress={close}
              style={styles.close}
            >
              <CloseIcon color={colors.text900} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
            <FilterPanel
              filters={filters}
              availableTags={availableTags}
              onChangeKeyword={setKeyword}
              onChangeCategory={setCategory}
              onToggleTag={toggleTag}
              onChangeSortBy={setSortBy}
              onReset={resetFilters}
            />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.4)" },
  panel: {
    maxHeight: "85%",
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: radii.pill,
    marginBottom: 8,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  close: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.bg100,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { paddingBottom: 8 },
});
