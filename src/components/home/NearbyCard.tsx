import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { countNearby, NEARBY_KM } from "@/components/home/homeModel";
import type { HomePalette } from "@/components/home/homeTheme";
import AppText from "@/components/ui/AppText";
import type { MeditationPlace } from "@/services/meditation/types";

type Props = {
  places: MeditationPlace[];
  themes: string[];
  palette: HomePalette;
  onPress: () => void;
};

/**
 * "내 주변 요가원 N곳 둘러보기" 카드 (시안 Mini Map Banner).
 * 위치 권한이 이미 있을 때만 내 위치 5km 안을 센다 — 메인에서 권한 창을 먼저 띄우지 않는다. 없으면 전체 수.
 */
export default function NearbyCard({ places, themes, palette, onPress }: Props) {
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (perm.status !== "granted") return;
        const pos = await Location.getLastKnownPositionAsync({ maxAge: 600_000 });
        if (active && pos) setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      } catch {
        // 위치를 못 받으면 전체 수로 보여 준다
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const count = me ? countNearby(places, me) : places.length;
  const subtitle = themes.slice(0, 2).join(" · ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${me ? "내 주변 " : ""}${palette.placeWord} ${count}곳 지도에서 탐색하기`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: palette.deep }, pressed && { transform: [{ scale: 0.99 }] }]}
    >
      <View style={[styles.glow, { backgroundColor: palette.accent }]} />
      <View style={styles.row}>
        <View style={styles.texts}>
          <View style={[styles.badge, { backgroundColor: palette.soft }]}>
            <Svg width={12} height={12} viewBox="0 0 24 24">
              <Path d="M21 3 3 10.53v.98l6.84 2.65L12.48 21h.98L21 3z" fill={palette.deep} />
            </Svg>
            <AppText style={styles.badgeLabel} color={palette.deep}>
              {me ? `내 위치 기준 ${NEARBY_KM}km` : "전국"}
            </AppText>
          </View>
          <AppText style={styles.title} color="#fff">
            {count > 0 ? `${me ? "내 주변 " : ""}${palette.placeWord} ${count}곳 둘러보기` : `지도에서 ${palette.placeWord} 찾아보기`}
          </AppText>
          {subtitle ? (
            <AppText style={styles.subtitle} color="rgba(255,255,255,0.8)" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        <View style={styles.mapCol}>
          <View style={styles.mapIcon}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinejoin="round">
              <Path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
            </Svg>
          </View>
          <AppText style={styles.mapLabel} color={palette.soft}>
            지도에서 탐색하기 ›
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, borderRadius: 16, padding: 20, overflow: "hidden" },
  // 시안은 blur 원 — RN 에는 blur 가 없어 옅은 원 두 겹으로 흉내 낸다
  glow: { position: "absolute", right: -40, bottom: -56, width: 176, height: 176, borderRadius: 88, opacity: 0.14 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  texts: { flex: 1, gap: 6 },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeLabel: { fontSize: 12, fontWeight: "700" },
  title: { fontSize: 18, fontWeight: "700", lineHeight: 24 },
  subtitle: { fontSize: 13 },
  mapCol: { alignItems: "center", gap: 6 },
  mapIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  mapLabel: { fontSize: 11, fontWeight: "600" },
});
