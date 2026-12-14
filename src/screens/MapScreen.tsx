import { router } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import MapPlacePeekCard from "@/components/map/MapPlacePeekCard";
import PlacesClusterMap from "@/components/map/PlacesClusterMap";
import { resolvePeekPlace } from "@/components/map/peekCardModel";
import { placesInRegion } from "@/components/map/placeClustering";
import AppText from "@/components/ui/AppText";
import { getRegionById } from "@/services/meditation/meditationService";
import { useCatalogStore } from "@/stores/catalogStore";
import { useMeditationStore } from "@/stores/meditationStore";
import { colors, radii, shadow, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

type RegionEntryKind = "place" | "center" | "expert";

/** 웹 지역 선택 팝오버와 같은 세 갈래: 명상지·센터는 필터와 함께 목록, 전문가는 별도 리스트 */
const REGION_ENTRY_TYPES: { label: string; kind: RegionEntryKind }[] = [
  { label: "명상지", kind: "place" },
  { label: "명상센터", kind: "center" },
  { label: "명상 전문가", kind: "expert" },
];

/** 피크 카드 대략 높이 — "내 위치" 버튼을 그 위로 올릴 때 쓴다 */
const PEEK_CARD_SPACE = 150;

/**
 * 지도 탭. 웹 MeditationMapPage(지역 선택) + 지역 페이지의 PlacesClusterMap·MapPlacePeekCard 를 합쳤다.
 * 위쪽 지역 칩으로 지도에 보일 장소를 고르고, 고른 지역의 명상지·센터·전문가 목록으로 바로 갈 수 있다.
 */
export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  const places = useCatalogStore((s) => s.places);
  const regions = useCatalogStore((s) => s.regions);
  const catalogReady = useCatalogStore((s) => s.catalogReady);
  const catalogError = useCatalogStore((s) => s.catalogError);
  const hydrate = useCatalogStore((s) => s.hydrate);
  const initialRegionId = useMeditationStore((s) => s.selectedRegionId);
  const setRegion = useMeditationStore((s) => s.setRegion);
  const setCategory = useMeditationStore((s) => s.setCategory);

  const [regionId, setRegionId] = useState<string>(initialRegionId ?? "all");
  const [entryOpen, setEntryOpen] = useState(true);
  const [peekId, setPeekId] = useState<string | null>(null);

  const chipRegions = useMemo(
    () => [{ id: "all", name: "전체" }, ...regions.map((r) => ({ id: r.id, name: r.name }))],
    [regions]
  );
  const visiblePlaces = useMemo(() => placesInRegion(places, regionId), [places, regionId]);
  const peekPlace = resolvePeekPlace(visiblePlaces, peekId);
  const selectedRegion = getRegionById(regionId);

  const bottomBase = insets.bottom + 12;

  const pickRegion = (id: string) => {
    setRegionId(id);
    setEntryOpen(true);
    setPeekId(null);
  };

  const pickEntryType = (kind: RegionEntryKind) => {
    setRegion(regionId);
    if (kind === "expert") {
      router.push({ pathname: "/region/[regionId]/experts", params: { regionId } });
      return;
    }
    setCategory(kind === "place" ? "템플스테이" : "명상센터");
    router.push({ pathname: "/region/[regionId]", params: { regionId } });
  };

  return (
    <View style={styles.root}>
      <PlacesClusterMap
        places={visiblePlaces}
        selectedPlaceId={peekPlace?.id ?? null}
        onSelectPlace={setPeekId}
        onTapMap={() => setPeekId(null)}
        fitKey={`${regionId}:${visiblePlaces.length}`}
        controlsBottom={peekPlace ? bottomBase + PEEK_CARD_SPACE : bottomBase + 8}
      />

      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          accessibilityLabel="지역 선택"
        >
          {chipRegions.map((r) => {
            const active = r.id === regionId;
            return (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => pickRegion(r.id)}
                style={[styles.chip, active && { backgroundColor: accent.p600, borderColor: accent.p600 }]}
              >
                <AppText variant="buttonMd" color={active ? colors.white : colors.text900}>
                  {r.name}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        {entryOpen && selectedRegion && !peekPlace ? (
          <View style={[styles.entry, { borderColor: accent.p200 }]}>
            <View style={styles.entryHead}>
              <View style={{ flex: 1 }}>
                <AppText variant="title" color={accent.p700}>
                  {selectedRegion.name}
                </AppText>
                <AppText variant="caption" color={colors.text700}>
                  찾으시는 유형을 선택해 주세요
                </AppText>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="닫기" hitSlop={10} onPress={() => setEntryOpen(false)}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.text700} strokeWidth={2}>
                  <Path d="M18 6L6 18M6 6l12 12" />
                </Svg>
              </Pressable>
            </View>
            <View style={styles.entryRow}>
              {REGION_ENTRY_TYPES.map(({ label, kind }) => (
                <Pressable
                  key={kind}
                  accessibilityRole="button"
                  onPress={() => pickEntryType(kind)}
                  style={({ pressed }) => [styles.entryBtn, { borderColor: accent.p200 }, pressed && { backgroundColor: accent.p50 }]}
                >
                  <AppText variant="buttonMd" color={colors.text900}>
                    {label}
                  </AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {!catalogReady ? (
          <View style={styles.notice}>
            <ActivityIndicator color={accent.p600} />
            <AppText variant="caption" color={colors.text700}>
              명상지를 불러오는 중…
            </AppText>
          </View>
        ) : catalogError ? (
          <Pressable accessibilityRole="button" onPress={() => void hydrate()} style={styles.notice}>
            <AppText variant="caption" color={colors.danger} style={{ flex: 1 }}>
              {catalogError}
            </AppText>
            <AppText variant="caption" color={accent.p600}>
              다시 시도
            </AppText>
          </Pressable>
        ) : visiblePlaces.length === 0 ? (
          <View style={styles.notice}>
            <AppText variant="caption" color={colors.text700}>
              이 지역에 등록된 명상지가 아직 없어요.
            </AppText>
          </View>
        ) : null}
      </View>

      {peekPlace ? (
        <MapPlacePeekCard
          place={peekPlace}
          bottom={bottomBase}
          onClose={() => setPeekId(null)}
          onOpenDetail={() => {
            setPeekId(null);
            router.push({ pathname: "/place/[placeId]", params: { placeId: peekPlace.id } });
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.warmCream },
  top: { position: "absolute", top: 0, left: 0, right: 0, gap: spacing.sm },
  chips: { gap: 8, paddingHorizontal: spacing.lg, paddingVertical: 2 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.white,
    ...shadow.soft,
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  entry: {
    marginHorizontal: spacing.lg,
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    ...shadow.soft,
  },
  entryHead: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  entryRow: { flexDirection: "row", gap: spacing.sm },
  entryBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  notice: {
    marginHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    backgroundColor: "rgba(255,255,255,0.95)",
  },
});
