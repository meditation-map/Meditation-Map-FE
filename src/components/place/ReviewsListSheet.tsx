import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { paginateReviews, REVIEWS_PAGE_SIZE, reviewsSubtitle } from "@/components/place/placeDetailModel";
import AppText from "@/components/ui/AppText";
import { formatFiveStarRow } from "@/services/meditation/starRating";
import type { PlaceProgramReview } from "@/services/meditation/types";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  open: boolean;
  onClose: () => void;
  heading?: string;
  reviews: PlaceProgramReview[];
  pageSize?: number;
};

/** 웹 ReviewsListSheet 대응 — 후기 전체를 5건씩 페이지로 보여 주는 아래쪽 시트 */
export default function ReviewsListSheet({ open, onClose, heading = "후기", reviews, pageSize = REVIEWS_PAGE_SIZE }: Props) {
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {open ? <SheetBody onClose={onClose} heading={heading} reviews={reviews} pageSize={pageSize} /> : null}
    </Modal>
  );
}

/** 열릴 때마다 새로 마운트되어 1페이지부터 시작한다 (웹의 open 변경 시 page 초기화와 같은 동작) */
function SheetBody({
  onClose,
  heading,
  reviews,
  pageSize,
}: {
  onClose: () => void;
  heading: string;
  reviews: PlaceProgramReview[];
  pageSize: number;
}) {
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(1);
  const view = paginateReviews(reviews, page, pageSize);

  return (
    <View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]} accessibilityViewIsModal>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <AppText variant="title">{heading}</AppText>
            <AppText variant="caption" color={colors.text700}>
              {reviewsSubtitle(view.count, view.totalPages, pageSize)}
            </AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={10} onPress={onClose}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.text700} strokeWidth={2}>
              <Path d="M18 6L6 18M6 6l12 12" />
            </Svg>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.body}>
          {view.items.map((r, i) => (
            <View key={`${r.author}-${view.start + i}`} style={styles.entry}>
              <AppText variant="body2" style={styles.author}>
                {r.author}
                {r.rating != null ? ` · ${formatFiveStarRow(r.rating)}` : ""}
              </AppText>
              <AppText variant="body2" color={colors.text700}>
                {r.body}
              </AppText>
            </View>
          ))}
        </ScrollView>
        {view.totalPages > 1 ? (
          <View style={styles.pager}>
            <PageBtn label="이전" disabled={view.page <= 1} onPress={() => setPage(Math.max(1, view.page - 1))} />
            <AppText variant="body2" color={colors.text700}>
              {view.page} / {view.totalPages}
            </AppText>
            <PageBtn label="다음" disabled={view.page >= view.totalPages} onPress={() => setPage(Math.min(view.totalPages, view.page + 1))} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function PageBtn({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.pageBtn, { borderColor: accent.p200 }, disabled && { opacity: 0.4 }]}
    >
      <AppText variant="buttonMd" color={accent.p600}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    maxHeight: "82%",
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  body: { padding: spacing.lg, gap: spacing.md },
  entry: { paddingBottom: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline, gap: 4 },
  author: { fontWeight: "700" },
  pager: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.lg, paddingTop: spacing.sm },
  pageBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    borderWidth: 1,
  },
});
