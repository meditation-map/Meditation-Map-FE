import type { ReactNode } from "react";
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { colors, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  children: ReactNode;
  /** 기본 true — 내용이 길면 스크롤. 지도처럼 꽉 찬 화면은 false */
  scroll?: boolean;
  /** 스택 헤더가 있는 화면은 top 을 빼야 이중 여백이 안 생긴다. 탭 화면 기본값은 top 포함 */
  edges?: Edge[];
  padded?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  onRefresh?: () => void;
  refreshing?: boolean;
  scrollProps?: ScrollViewProps;
};

/** 공통 화면 틀: 크림 배경 + 안전 영역 + (선택) 스크롤·당겨서 새로고침 */
export default function Screen({
  children,
  scroll = true,
  edges = ["top", "left", "right"],
  padded = true,
  contentStyle,
  onRefresh,
  refreshing = false,
  scrollProps,
}: Props) {
  const accent = useAccent();
  const inner = [padded && styles.padded, contentStyle];
  return (
    <SafeAreaView style={styles.root} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, ...inner]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent.p600} />
            ) : undefined
          }
          {...scrollProps}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, ...inner]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.warmCream },
  fill: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: spacing.xxl },
  padded: { paddingHorizontal: spacing.lg },
});
