import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import ServerErrorBanner from "@/components/home/ServerErrorBanner";
import { lookupRegion, placesInRegion, visibleSlice } from "@/components/region/browseLists";
import FilterSheet from "@/components/region/FilterSheet";
import { FilterIcon } from "@/components/region/icons";
import KeywordSearchBar from "@/components/region/KeywordSearchBar";
import PlaceListItem from "@/components/meditation/PlaceListItem";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Screen from "@/components/ui/Screen";
import { applyFilters, sortPlaces } from "@/services/meditation/meditationService";
import { useCatalogStore } from "@/stores/catalogStore";
import { useMeditationStore } from "@/stores/meditationStore";
import { colors, radii, shadow, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

/**
 * 지역별 명상지 목록 (웹 MeditationRegionPage 대응).
 *
 * 웹 모바일 폭은 네이버 지도 + 끌어올리는 목록 시트였지만, 앱의 네이버 지도는 지도 탭이 맡는다.
 * 그래서 이 화면은 웹의 "목록" 보기(검색 · 필터 · 무한 스크롤)를 옮기고,
 * 아래 "지도" 버튼은 이 지역을 고른 채로 지도 탭을 연다.
 */
export default function RegionScreen() {
  const { regionId } = useLocalSearchParams<{ regionId: string }>();
  const insets = useSafeAreaInsets();
  const accent = useAccent();

  const filters = useMeditationStore((s) => s.filters);
  const page = useMeditationStore((s) => s.page);
  const pageSize = useMeditationStore((s) => s.pageSize);
  const setPage = useMeditationStore((s) => s.setPage);
  const setRegion = useMeditationStore((s) => s.setRegion);
  const setKeyword = useMeditationStore((s) => s.setKeyword);

  const placesAll = useCatalogStore((s) => s.places);
  const regions = useCatalogStore((s) => s.regions);
  const catalogReady = useCatalogStore((s) => s.catalogReady);

  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    if (regionId) setRegion(regionId);
  }, [regionId, setRegion]);

  const lookup = lookupRegion(regions, regionId, catalogReady);
  const places = useMemo(() => placesInRegion(placesAll, regionId), [placesAll, regionId]);
  const sortedPlaces = useMemo(() => sortPlaces(applyFilters(places, filters), filters.sortBy), [places, filters]);
  const { visible, hasMore } = useMemo(() => visibleSlice(sortedPlaces, page, pageSize), [sortedPlaces, page, pageSize]);

  if (lookup.status === "loading") {
    return (
      <Screen scroll={false} edges={["left", "right"]} contentStyle={styles.center}>
        <ActivityIndicator color={accent.p600} />
      </Screen>
    );
  }

  if (lookup.status === "missing") {
    return (
      <Screen edges={["left", "right"]} contentStyle={styles.missing}>
        <Stack.Screen options={{ title: "지역" }} />
        <ServerErrorBanner />
        <AppText variant="body1" color={colors.text700}>
          해당 지역 정보를 찾지 못했어요.
        </AppText>
        <Button title="메인으로 돌아가기" onPress={() => router.replace("/")} style={styles.missingButton} />
      </Screen>
    );
  }

  const region = lookup.region;

  const openMap = () => {
    setRegion(region.id);
    router.push("/map");
  };

  return (
    <Screen scroll={false} edges={["left", "right"]}>
      <Stack.Screen
        options={{
          title: region.name,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="필터"
              hitSlop={8}
              onPress={() => setFilterOpen(true)}
              style={styles.headerButton}
            >
              <FilterIcon />
            </Pressable>
          ),
        }}
      />
      {/* 검색창은 목록 밖에 둔다 — FlatList 헤더 안에 두면 목록이 다시 그려질 때 입력 포커스를 잃는다 */}
      <View style={styles.search}>
        <KeywordSearchBar
          layout="region"
          value={filters.keyword}
          onChange={setKeyword}
          placeholder="장소, 이름, 주소, 기관명, 태그로 검색"
        />
      </View>
      <FlatList
        style={styles.fill}
        data={visible}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PlaceListItem place={item} />}
        ItemSeparatorComponent={ListGap}
        contentContainerStyle={{ paddingBottom: insets.bottom + 96 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (hasMore) setPage(page + 1);
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <ServerErrorBanner />
            <AppText variant="title" style={styles.title}>
              명상지 리스트
            </AppText>
            <AppText variant="caption" color={colors.text700}>
              총 {sortedPlaces.length}곳
            </AppText>
          </View>
        }
        ListEmptyComponent={
          <AppText variant="body1" color={colors.text700}>
            {places.length === 0 ? "등록된 공간이 없습니다." : "조건에 맞는 명상센터가 없어요."}
          </AppText>
        }
      />

      <View style={[styles.viewModeBar, { bottom: insets.bottom + 20 }]} pointerEvents="box-none">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="지도로 보기"
          onPress={openMap}
          style={({ pressed }) => [styles.switchToMap, { backgroundColor: accent.p600 }, pressed && { opacity: 0.9 }]}
        >
          <MapIcon />
          <AppText variant="buttonMd" color={colors.white}>
            지도
          </AppText>
        </Pressable>
      </View>

      <FilterSheet visible={filterOpen} onClose={() => setFilterOpen(false)} />
    </Screen>
  );
}

function ListGap() {
  return <View style={{ height: spacing.lg }} />;
}

function MapIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={2}>
      <Path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z" />
      <Path d="M8 2v16M16 6v16" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  missing: { gap: 16, paddingTop: spacing.xl },
  missingButton: { alignSelf: "flex-start" },
  headerButton: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  search: { paddingTop: spacing.sm },
  header: { marginBottom: 12 },
  title: { marginBottom: 4 },
  viewModeBar: { position: "absolute", left: 0, right: 0, alignItems: "center" },
  switchToMap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: radii.pill,
    ...shadow.soft,
    shadowOpacity: 0.25,
  },
});
