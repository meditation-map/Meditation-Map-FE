import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo, useState, type ReactNode } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path, Polyline, Rect } from "react-native-svg";
import FavoriteButton from "@/components/meditation/FavoriteButton";
import FacilityList from "@/components/place/FacilityList";
import PhotoCarousel from "@/components/place/PhotoCarousel";
import PhotoViewerModal from "@/components/place/PhotoViewerModal";
import PlaceLocationMap from "@/components/place/PlaceLocationMap";
import PlaceProgramsModal from "@/components/place/PlaceProgramsModal";
import {
  exactPlaceCoord,
  findNoticeSection,
  naverMapSearchUrl,
  programCountSubline,
  splitPrograms,
  venueLabel,
} from "@/components/place/placeDetailModel";
import { usePlaceDetail } from "@/components/place/usePlaceDetail";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Markdown from "@/components/ui/Markdown";
import { buildPlaceHeroGalleryUrls } from "@/services/meditation/placeGallery";
import type { MeditationPlace } from "@/services/meditation/types";
import { NOT_CONFIGURED_MESSAGE } from "@/stores/catalogStore";
import { toast } from "@/stores/toastStore";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/");
};

/** 웹 MeditationDetailPage 대응 — 히어로 사진 · 소개 · 프로그램/후기 · 요금/유의사항 · 시설 · 위치 */
export default function PlaceDetailScreen() {
  const { placeId } = useLocalSearchParams<{ placeId: string }>();
  const { state, reload } = usePlaceDetail(typeof placeId === "string" ? placeId : undefined);
  const accent = useAccent();

  if (state.status === "ready") return <PlaceDetailBody place={state.place} />;

  return (
    <View style={styles.center}>
      <Stack.Screen options={{ headerTransparent: false, headerShown: true, title: "상세 페이지" }} />
      {state.status === "loading" ? (
        <>
          <ActivityIndicator color={accent.p600} />
          <AppText color={colors.text700}>불러오는 중…</AppText>
        </>
      ) : (
        <>
          <AppText variant="h1" color={accent.p300}>
            404
          </AppText>
          <AppText variant="body1" color={colors.text700} style={styles.centerText}>
            {state.reason === "not_found"
              ? "해당 명상센터를 찾지 못했어요."
              : state.reason === "not_configured"
                ? NOT_CONFIGURED_MESSAGE
                : "장소 정보를 불러올 수 없어요."}
            {"\n"}메인에서 다시 찾아 주세요.
          </AppText>
          {state.reason === "network" ? <Button title="다시 시도" variant="secondary" onPress={reload} /> : null}
          <Button
            title="메인으로 돌아가기"
            onPress={() => router.replace("/")}
            icon={
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={2}>
                <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <Polyline points="9 22 9 12 15 12 15 22" />
              </Svg>
            }
          />
        </>
      )}
    </View>
  );
}

function PlaceDetailBody({ place }: { place: MeditationPlace }) {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  const [openTab, setOpenTab] = useState<"fee" | "notice" | null>(null);
  const [programsOpen, setProgramsOpen] = useState(false);
  const [initialProgramId, setInitialProgramId] = useState<string | undefined>();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const heroUrls = useMemo(() => {
    const urls = buildPlaceHeroGalleryUrls(place);
    return urls.length > 0 ? urls : place.thumbnailUrl ? [place.thumbnailUrl] : [];
  }, [place]);
  const { ongoing, past } = splitPrograms(place.programs);
  const hasPrograms = ongoing.length + past.length > 0;
  const subline = programCountSubline(place.programs);
  const notice = findNoticeSection(place);
  const coord = exactPlaceCoord(place);
  const facilities = place.facilities ?? [];

  const openPrograms = (programId?: string) => {
    setInitialProgramId(programId);
    setProgramsOpen(true);
  };

  const shareAddress = async () => {
    try {
      await Share.share({ message: `${place.name}\n${place.address}` });
    } catch {
      toast.error("주소를 공유하지 못했어요.");
    }
  };

  const openNaverMap = async () => {
    try {
      await Linking.openURL(naverMapSearchUrl(place.address));
    } catch {
      toast.error("지도를 열지 못했어요.");
    }
  };

  return (
    <View style={styles.root}>
      {/* 히어로 사진 위에 직접 뒤로 가기 버튼을 올리므로 스택 헤더는 숨긴다 (스와이프 뒤로 가기는 그대로) */}
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}>
        <View>
          {heroUrls.length > 0 ? (
            <PhotoCarousel
              urls={heroUrls}
              style={styles.hero}
              photoLabel={`${place.name} 사진`}
              onPressPhoto={(i) => setViewerIndex(i)}
            />
          ) : (
            <View style={styles.hero} />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
            onPress={goBack}
            hitSlop={8}
            style={[styles.backBtn, { top: insets.top + 8 }]}
          >
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.text900} strokeWidth={2}>
              <Path d="M19 12H5M12 19l-7-7 7-7" />
            </Svg>
          </Pressable>
        </View>

        <View style={styles.content}>
          <View style={styles.titleRow}>
            <AppText variant="h3" style={{ flex: 1 }}>
              {place.name}
            </AppText>
            <FavoriteButton placeId={place.id} size={26} />
          </View>
          <View style={styles.locationRow}>
            <PinIcon />
            <AppText variant="body2" color={colors.text700} style={{ flex: 1 }}>
              {place.address}
            </AppText>
          </View>
          <Markdown>{place.shortDescription}</Markdown>

          {hasPrograms ? (
            <View style={styles.programs}>
              <View style={styles.programsHead}>
                <View style={{ flex: 1 }}>
                  <AppText variant="title">프로그램 · 후기</AppText>
                  {subline ? (
                    <AppText variant="caption" color={colors.text700}>
                      {subline}
                    </AppText>
                  ) : null}
                </View>
                <View style={[styles.venueTag, { backgroundColor: accent.p50 }]}>
                  <AppText variant="caption" color={accent.p600}>
                    {venueLabel(place)}
                  </AppText>
                </View>
              </View>
              {ongoing.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.programStrip}
                  accessibilityLabel="진행 중인 프로그램 사진"
                >
                  {ongoing.map((p) => (
                    <Pressable
                      key={p.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${p.title} 프로그램 보기`}
                      onPress={() => openPrograms(p.id)}
                      style={styles.programThumb}
                    >
                      {p.imageUrl ? <Image source={{ uri: p.imageUrl }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
                      <View style={styles.programCaption}>
                        <AppText variant="caption" color={colors.white} numberOfLines={2}>
                          {p.title}
                        </AppText>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : (
                <Button title={`지난 프로그램·후기 보기 (${past.length})`} variant="secondary" onPress={() => openPrograms(undefined)} />
              )}
            </View>
          ) : null}

          <View style={styles.accordion}>
            <AccordionItem title="입장료·이용 요금" open={openTab === "fee"} onToggle={() => setOpenTab(openTab === "fee" ? null : "fee")}>
              {place.admissionFee?.trim() ? <Markdown>{place.admissionFee}</Markdown> : <AppText color={colors.text700}>현장·예약 시 안내</AppText>}
            </AccordionItem>
            <AccordionItem title="유의사항" open={openTab === "notice"} onToggle={() => setOpenTab(openTab === "notice" ? null : "notice")}>
              {notice?.body ? <Markdown>{notice.body}</Markdown> : <AppText color={colors.text700}>등록된 유의사항이 없습니다.</AppText>}
            </AccordionItem>
          </View>

          {facilities.length > 0 ? (
            <View style={styles.section}>
              <AppText variant="title">시설 정보</AppText>
              <FacilityList facilities={facilities} />
            </View>
          ) : null}

          <View style={styles.section}>
            <AppText variant="title">위치</AppText>
            <View style={styles.addressRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="주소 공유"
                onPress={() => void shareAddress()}
                style={({ pressed }) => [styles.addressBtn, pressed && { opacity: 0.8 }]}
              >
                <AppText variant="body2" style={{ flex: 1 }}>
                  {place.address}
                </AppText>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.text700} strokeWidth={2}>
                  <Rect x={9} y={9} width={13} height={13} rx={2} ry={2} />
                  <Path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </Svg>
              </Pressable>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="네이버 지도에서 길 안내"
                onPress={() => void openNaverMap()}
                style={({ pressed }) => [styles.navBtn, { backgroundColor: accent.p600 }, pressed && { opacity: 0.85 }]}
              >
                <PinIcon color={colors.white} size={18} />
                <AppText variant="buttonMd" color={colors.white}>
                  안내
                </AppText>
              </Pressable>
            </View>
            {coord ? (
              <PlaceLocationMap latitude={coord.latitude} longitude={coord.longitude} name={place.name} />
            ) : (
              <AppText variant="caption" color={colors.text700}>
                정확한 위치는 &apos;안내&apos; 버튼으로 네이버 지도에서 확인해 주세요.
              </AppText>
            )}
          </View>
        </View>
      </ScrollView>

      {hasPrograms ? (
        <PlaceProgramsModal
          place={place}
          open={programsOpen}
          onClose={() => setProgramsOpen(false)}
          initialProgramId={initialProgramId}
        />
      ) : null}
      {viewerIndex != null && heroUrls.length > 0 ? (
        <PhotoViewerModal urls={heroUrls} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
      ) : null}
    </View>
  );
}

function AccordionItem({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <View style={styles.accItem}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={styles.accHeader}>
        <AppText variant="body1" style={{ fontWeight: "700" }}>
          {title}
        </AppText>
        <Svg
          width={20}
          height={20}
          viewBox="0 0 24 24"
          fill="none"
          stroke={colors.text700}
          strokeWidth={2}
          style={{ transform: [{ rotate: open ? "90deg" : "0deg" }] }}
        >
          <Path d="M9 18l6-6-6-6" />
        </Svg>
      </Pressable>
      {open ? <View style={styles.accBody}>{children}</View> : null}
    </View>
  );
}

function PinIcon({ color = colors.warmGray, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2}>
      <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <Circle cx={12} cy={10} r={3} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.warmCream },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.warmCream,
  },
  centerText: { textAlign: "center" },
  hero: { width: "100%", aspectRatio: 4 / 3, backgroundColor: colors.bg100 },
  backBtn: {
    position: "absolute",
    left: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  content: { padding: spacing.lg, gap: spacing.md },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  programs: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  programsHead: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  venueTag: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: radii.pill,
  },
  programStrip: { gap: 10 },
  programThumb: { width: 140, height: 104, borderRadius: radii.md, overflow: "hidden", backgroundColor: colors.bg100 },
  programCaption: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  accordion: {
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.hairline,
    overflow: "hidden",
  },
  accItem: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.hairline },
  accHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
    paddingHorizontal: spacing.lg,
  },
  accBody: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  section: { gap: spacing.md, paddingTop: spacing.sm },
  addressRow: { flexDirection: "row", alignItems: "stretch", gap: spacing.sm },
  addressBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: radii.md,
  },
});
