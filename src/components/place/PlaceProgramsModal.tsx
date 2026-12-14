import { Image } from "expo-image";
import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import PhotoCarousel from "@/components/place/PhotoCarousel";
import PhotoViewerModal from "@/components/place/PhotoViewerModal";
import ReviewsListSheet from "@/components/place/ReviewsListSheet";
import {
  initialProgramSelection,
  programGalleryUrls,
  programTitlePrefix,
  reviewPreview,
  splitPrograms,
  venueLabel,
  type ProgramTab,
} from "@/components/place/placeDetailModel";
import AppText from "@/components/ui/AppText";
import Markdown from "@/components/ui/Markdown";
import { normalizePrograms } from "@/services/meditation/placeProgramStatus";
import { formatFiveStarRow } from "@/services/meditation/starRating";
import type { MeditationPlace, PlaceProgramReview } from "@/services/meditation/types";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  place: MeditationPlace;
  open: boolean;
  onClose: () => void;
  initialProgramId?: string;
};

/** 웹 PlaceProgramsModal 대응 — 진행 중/지난 프로그램 사진·업체 글·후기, 명상센터면 강사 소개 */
export default function PlaceProgramsModal({ place, open, onClose, initialProgramId }: Props) {
  const hasPrograms = (place.programs?.length ?? 0) > 0;
  return (
    <Modal visible={open && hasPrograms} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {open && hasPrograms ? <ProgramsSheet place={place} onClose={onClose} initialProgramId={initialProgramId} /> : null}
    </Modal>
  );
}

/** 열릴 때마다 새로 마운트 → 처음 보여줄 프로그램을 props 로 다시 고른다 */
function ProgramsSheet({ place, onClose, initialProgramId }: Omit<Props, "open">) {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  const programs = useMemo(() => normalizePrograms(place.programs), [place.programs]);
  const { ongoing, past } = useMemo(() => splitPrograms(programs), [programs]);
  const initial = useMemo(() => initialProgramSelection(programs, initialProgramId), [programs, initialProgramId]);

  const [tab, setTab] = useState<ProgramTab>(initial.tab);
  const [selectedId, setSelectedId] = useState<string | null>(initial.selectedId);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [reviewsSheet, setReviewsSheet] = useState<{ heading: string; reviews: PlaceProgramReview[] } | null>(null);

  const selected = programs.find((p) => p.id === selectedId) ?? null;
  const gallery = programGalleryUrls(selected);
  const listForTab = tab === "ongoing" ? ongoing : past;
  const showTabs = ongoing.length > 0 && past.length > 0;
  const instructors = place.venueKind === "명상센터" ? (place.instructors ?? []) : [];
  const anyInstructorReviews = instructors.some((ins) => ins.reviews.length > 0);

  const selectProgram = (id: string | null) => {
    setSelectedId(id);
    setReviewsSheet(null);
  };

  return (
    <View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom }]} accessibilityViewIsModal>
        <View style={styles.header}>
          <AppText variant="body1" style={styles.headerTitle}>
            프로그램 · 행사 · 후기 <AppText variant="body1" color={colors.text700}>({venueLabel(place)})</AppText>
          </AppText>
          <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={10} onPress={onClose}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.text700} strokeWidth={2}>
              <Path d="M18 6L6 18M6 6l12 12" />
            </Svg>
          </Pressable>
        </View>

        {selected ? (
          <ScrollView contentContainerStyle={styles.scroll}>
            {gallery.length > 0 ? (
              <PhotoCarousel
                key={selected.id}
                urls={gallery}
                style={styles.hero}
                photoLabel={`${selected.title} 사진`}
                onPressPhoto={(i) => setViewerIndex(i)}
              />
            ) : (
              <View style={styles.hero} />
            )}

            {showTabs ? (
              <View style={styles.tabRow}>
                <TabButton
                  label={`진행 중 (${ongoing.length})`}
                  active={tab === "ongoing"}
                  onPress={() => {
                    setTab("ongoing");
                    selectProgram(ongoing[0]?.id ?? null);
                  }}
                />
                <TabButton
                  label={`지난 프로그램 (${past.length})`}
                  active={tab === "past"}
                  onPress={() => {
                    setTab("past");
                    selectProgram(past[0]?.id ?? null);
                  }}
                />
              </View>
            ) : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
              {listForTab.length === 0 ? (
                <AppText variant="body2" color={colors.text700}>
                  이 구간에 등록된 프로그램이 없어요.
                </AppText>
              ) : (
                listForTab.map((p) => (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityLabel={p.title}
                    accessibilityState={{ selected: p.id === selectedId }}
                    onPress={() => selectProgram(p.id)}
                    style={[styles.thumb, p.id === selectedId && { borderColor: accent.p600 }]}
                  >
                    {p.imageUrl ? <Image source={{ uri: p.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
                  </Pressable>
                ))
              )}
            </ScrollView>

            <View style={styles.body}>
              <AppText variant="title">
                {programTitlePrefix(selected)}
                {selected.title}
              </AppText>
              <Markdown>{selected.bodyFromVenue}</Markdown>

              {selected.reviews.length > 0 ? (
                <ReviewBlock
                  heading="프로그램 후기"
                  reviews={selected.reviews}
                  buttonLabel={`전체 후기 보기 · ${selected.reviews.length}건`}
                  onOpenAll={() => setReviewsSheet({ heading: "프로그램 후기", reviews: selected.reviews })}
                />
              ) : null}

              {instructors.length > 0 ? (
                <View style={styles.instructors}>
                  <AppText variant="body1" style={styles.bold}>
                    {anyInstructorReviews ? "강사 소개 · 강사 후기" : "강사 소개"}
                  </AppText>
                  {instructors.map((ins) => (
                    <View key={ins.id} style={styles.instructorCard}>
                      <View style={styles.instructorTop}>
                        <View style={styles.instructorPhoto}>
                          {ins.photoUrl ? (
                            <Image source={{ uri: ins.photoUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                          ) : null}
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <AppText variant="body1" style={styles.bold}>
                            {ins.name}
                          </AppText>
                          <AppText variant="body2" color={colors.text700}>
                            {ins.intro}
                          </AppText>
                        </View>
                      </View>
                      {ins.reviews.length > 0 ? (
                        <ReviewBlock
                          heading="강사 후기"
                          reviews={ins.reviews}
                          buttonLabel={`강사 후기 전체 보기 · ${ins.reviews.length}건`}
                          onOpenAll={() => setReviewsSheet({ heading: `강사 후기 · ${ins.name}`, reviews: ins.reviews })}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </ScrollView>
        ) : null}
      </View>

      {/* iOS 는 모달 위 모달을 같은 트리 안에서 띄워야 겹쳐 보인다 */}
      <ReviewsListSheet
        open={reviewsSheet != null}
        onClose={() => setReviewsSheet(null)}
        heading={reviewsSheet?.heading}
        reviews={reviewsSheet?.reviews ?? []}
      />
      {viewerIndex != null && gallery.length > 0 ? (
        <PhotoViewerModal urls={gallery} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
      ) : null}
    </View>
  );
}

function TabButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const accent = useAccent();
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        styles.tab,
        active ? { backgroundColor: accent.p600, borderColor: accent.p600 } : { borderColor: accent.p200 },
      ]}
    >
      <AppText variant="buttonMd" color={active ? colors.white : accent.p600}>
        {label}
      </AppText>
    </Pressable>
  );
}

function ReviewBlock({
  heading,
  reviews,
  buttonLabel,
  onOpenAll,
}: {
  heading: string;
  reviews: PlaceProgramReview[];
  buttonLabel: string;
  onOpenAll: () => void;
}) {
  const accent = useAccent();
  const { shown, more } = reviewPreview(reviews);
  return (
    <View style={styles.reviewBlock}>
      <AppText variant="body1" style={styles.bold}>
        {heading}
      </AppText>
      {shown.map((r, i) => (
        <View key={`${r.author}-${i}`} style={[styles.snippet, { backgroundColor: accent.p50 }]}>
          <AppText variant="caption" style={styles.bold}>
            {r.author}
            {r.rating != null ? ` · ${formatFiveStarRow(r.rating)}` : ""}
          </AppText>
          <AppText variant="body2" color={colors.text700} numberOfLines={3}>
            {r.body}
          </AppText>
        </View>
      ))}
      {more > 0 ? (
        <AppText variant="caption" color={colors.text700}>
          외 {more}건의 후기가 더 있어요.
        </AppText>
      ) : null}
      <Pressable accessibilityRole="button" onPress={onOpenAll} style={[styles.openAll, { borderColor: accent.p200 }]}>
        <AppText variant="buttonMd" color={accent.p600}>
          {buttonLabel}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    height: "92%",
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  headerTitle: { flex: 1, fontWeight: "700" },
  scroll: { paddingBottom: spacing.xxl },
  hero: { width: "100%", aspectRatio: 16 / 10, backgroundColor: colors.bg100 },
  tabRow: { flexDirection: "row", gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  thumbRow: { gap: 8, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, alignItems: "center" },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: colors.bg100,
  },
  body: { paddingHorizontal: spacing.lg, gap: spacing.md },
  bold: { fontWeight: "700" },
  reviewBlock: { gap: 8, paddingTop: spacing.sm },
  snippet: { padding: 12, borderRadius: radii.md, gap: 4 },
  openAll: {
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  instructors: { gap: spacing.md, paddingTop: spacing.md },
  instructorCard: { gap: spacing.sm, paddingBottom: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
  instructorTop: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  instructorPhoto: { width: 56, height: 56, borderRadius: 28, overflow: "hidden", backgroundColor: colors.bg100 },
});
