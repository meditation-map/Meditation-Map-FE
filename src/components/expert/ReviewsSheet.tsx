import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import { reviewPage } from "@/components/expert/expertPrograms";
import { formatFiveStarRow } from "@/services/meditation/starRating";
import { colors, radii, spacing } from "@/theme";

export type ReviewListItem = { author: string; body: string; rating?: number };

type Props = {
  open: boolean;
  onClose: () => void;
  heading?: string;
  reviews: ReviewListItem[];
  pageSize?: number;
};

/** 전체 후기 시트 (웹 ReviewsListSheet 대응) — 5건씩 페이지로 본다 */
export default function ReviewsSheet({ open, onClose, heading = "후기", reviews, pageSize = 5 }: Props) {
  return (
    <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {open ? <SheetBody onClose={onClose} heading={heading} reviews={reviews} pageSize={pageSize} /> : null}
    </Modal>
  );
}

function SheetBody({ onClose, heading, reviews, pageSize }: Required<Omit<Props, "open">>) {
  const [page, setPage] = useState(1);
  const view = reviewPage(reviews, page, pageSize);

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="title">{heading}</AppText>
          <AppText variant="caption" color={colors.text700}>
            {view.subtitle}
          </AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={10} onPress={onClose}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.text900} strokeWidth={2}>
            <Path d="M18 6L6 18M6 6l12 12" />
          </Svg>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {view.items.map((r, i) => (
          <View key={`${r.author}-${(view.page - 1) * pageSize + i}`} style={styles.entry}>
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
        <View style={styles.pagination}>
          <Button title="이전" variant="secondary" disabled={view.page <= 1} onPress={() => setPage(view.page - 1)} />
          <AppText variant="body2" color={colors.text700}>
            {view.page} / {view.totalPages}
          </AppText>
          <Button title="다음" variant="secondary" disabled={view.page >= view.totalPages} onPress={() => setPage(view.page + 1)} />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.white },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  flex: { flex: 1 },
  body: { padding: spacing.lg, gap: spacing.md },
  entry: { padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.warmCream, gap: 6 },
  author: { fontWeight: "700" },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
  },
});
