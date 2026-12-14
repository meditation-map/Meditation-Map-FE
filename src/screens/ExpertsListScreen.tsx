import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from "react-native";
import ServerErrorBanner from "@/components/home/ServerErrorBanner";
import { expertsInRegion, lookupRegion } from "@/components/region/browseLists";
import AppText from "@/components/ui/AppText";
import Screen from "@/components/ui/Screen";
import { listExpertAvatarUrl } from "@/services/meditation/listImageUrl";
import type { MeditationExpert } from "@/services/meditation/types";
import { useCatalogStore } from "@/stores/catalogStore";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

/** 지역별 명상 전문가 목록 (웹 MeditationExpertsListPage 대응) */
export default function ExpertsListScreen() {
  const accent = useAccent();
  const { regionId } = useLocalSearchParams<{ regionId: string }>();
  const expertsAll = useCatalogStore((s) => s.experts);
  const regions = useCatalogStore((s) => s.regions);
  const catalogReady = useCatalogStore((s) => s.catalogReady);
  const experts = useMemo(() => expertsInRegion(expertsAll, regionId), [expertsAll, regionId]);
  const lookup = lookupRegion(regions, regionId, catalogReady);

  if (lookup.status === "loading") {
    return (
      <Screen scroll={false} edges={["left", "right"]} contentStyle={styles.center}>
        <ActivityIndicator color={accent.p600} />
      </Screen>
    );
  }

  if (lookup.status === "missing") {
    return (
      <Screen edges={["left", "right"]}>
        <ServerErrorBanner />
        <AppText variant="body1" color={colors.text700} style={styles.empty}>
          지역 정보를 찾을 수 없어요.
        </AppText>
      </Screen>
    );
  }

  const region = lookup.region;

  return (
    <Screen scroll={false} edges={["left", "right"]}>
      <Stack.Screen options={{ title: `${region.name} 명상 전문가` }} />
      <FlatList
        data={experts}
        keyExtractor={(e) => e.id}
        renderItem={({ item }) => <ExpertCard expert={item} />}
        ItemSeparatorComponent={ListGap}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.header}>
            <ServerErrorBanner />
            <AppText variant="body2" color={colors.text700}>
              프로필 · 전문 분야를 확인하고 상세로 이동하세요
            </AppText>
          </View>
        }
        ListEmptyComponent={
          <AppText variant="body1" color={colors.text700} style={styles.empty}>
            이 지역에 등록된 명상 전문가가 아직 없어요.
          </AppText>
        }
      />
    </Screen>
  );
}

function ExpertCard({ expert }: { expert: MeditationExpert }) {
  const accent = useAccent();
  const avatar = listExpertAvatarUrl(expert.avatarUrl);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${expert.name} 전문가 상세 보기`}
      onPress={() => router.push({ pathname: "/expert/[expertId]", params: { expertId: expert.id } })}
      style={({ pressed }) => [styles.card, { borderColor: pressed ? accent.p300 : accent.p100 }]}
    >
      <View style={[styles.avatar, { backgroundColor: accent.p50 }]}>
        {avatar ? <Image source={{ uri: avatar }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
      </View>
      <View style={styles.cardBody}>
        <AppText variant="body1" style={styles.name}>
          {expert.name}
        </AppText>
        <AppText variant="body2" color={colors.text700}>
          {expert.specialties.join(" · ")}
        </AppText>
      </View>
    </Pressable>
  );
}

function ListGap() {
  return <View style={{ height: 14 }} />;
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  listContent: { paddingTop: spacing.lg, paddingBottom: spacing.xxl },
  header: { marginBottom: 20 },
  empty: { textAlign: "center", paddingVertical: 40, paddingHorizontal: 16 },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
  },
  avatar: { width: 64, height: 64, borderRadius: 32, overflow: "hidden" },
  cardBody: { flex: 1, minWidth: 0 },
  name: { fontWeight: "700", marginBottom: 6 },
});
