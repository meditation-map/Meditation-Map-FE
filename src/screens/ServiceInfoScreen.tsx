import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Screen from "@/components/ui/Screen";
import { colors, radii, shadow, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

const STATS = [
  { label: "누적 명상센터", value: "1,200+" },
  { label: "지역 커버리지", value: "전국 17개" },
  { label: "누적 검색 수", value: "210만+" },
];

const ICON_BASE = { fill: "none", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
type IconProps = typeof ICON_BASE & { stroke: string };

// 아이콘 선 색은 모드 포인트 색이라 화면에서 iconProps 를 받아 그린다
const FEATURES: { title: string; desc: string; icon: (iconProps: IconProps) => React.ReactNode }[] = [
  {
    title: "지도 기반 탐색",
    desc: "대한민국 지도로 지역을 선택하고, 명상센터를 한눈에 찾아보세요.",
    icon: (iconProps) => (
      <>
        <Path d="M3 11l9-7 9 7" {...iconProps} />
        <Path d="M5 10v10h14V10" {...iconProps} />
      </>
    ),
  },
  {
    title: "맞춤형 필터",
    desc: "해시태그와 정렬 기준으로 내게 맞는 명상센터를 빠르게 추천해요.",
    icon: (iconProps) => <Path d="M4 6h16M4 12h10M4 18h6" {...iconProps} />,
  },
  {
    title: "상세 정보 제공",
    desc: "주소, 프로그램, 운영 단체 정보까지 한 페이지에서 확인하세요.",
    icon: (iconProps) => (
      <>
        <Circle cx="12" cy="8" r="3" {...iconProps} />
        <Path d="M6 20c1.5-3 4-5 6-5s4.5 2 6 5" {...iconProps} />
      </>
    ),
  },
  {
    title: "검색 경험",
    desc: "검색어 입력만으로 관련 명상센터를 부드럽게 이어 보여드립니다.",
    icon: (iconProps) => (
      <>
        <Circle cx="10" cy="10" r="6" {...iconProps} />
        <Line x1="14.5" y1="14.5" x2="21" y2="21" {...iconProps} />
      </>
    ),
  },
];

/** 서비스 안내 (웹 ServiceInfoPage) */
export default function ServiceInfoScreen() {
  const accent = useAccent();
  const iconProps: IconProps = { ...ICON_BASE, stroke: accent.p600 };
  return (
    <Screen edges={["left", "right"]}>
      <View style={styles.root}>
        <View style={[styles.hero, { backgroundColor: accent.p600 }]}>
          <AppText variant="h3" color={colors.white}>
            누구나 원하는 곳에서, 더 깊은 힐링 명상
          </AppText>
          <AppText variant="body1" color="rgba(255,255,255,0.9)">
            bium 은 내 주변 요가원과 명상 공간을 쉽고 빠르게 찾을 수 있는 플랫폼입니다.
          </AppText>
          <Button title="명상센터 찾아보기" variant="secondary" style={styles.heroBtn} onPress={() => router.navigate("/")} />
        </View>

        <View style={styles.stats}>
          {STATS.map((s) => (
            <View key={s.label} style={styles.stat}>
              <AppText variant="caption" color={colors.text700}>
                {s.label}
              </AppText>
              <AppText variant="title" color={accent.p600}>
                {s.value}
              </AppText>
            </View>
          ))}
        </View>

        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f.title} style={[styles.feature, { borderColor: accent.p100 }]}>
              <View style={[styles.featureIcon, { backgroundColor: accent.p50 }]}>
                <Svg width={22} height={22} viewBox="0 0 24 24">
                  {f.icon(iconProps)}
                </Svg>
              </View>
              <AppText variant="body1" style={{ fontWeight: "700" }}>
                {f.title}
              </AppText>
              <AppText variant="body2" color={colors.text700}>
                {f.desc}
              </AppText>
            </View>
          ))}
        </View>

        <View style={styles.band}>
          <AppText variant="title">명상센터 운영자라면 함께해요</AppText>
          <AppText variant="body2" color={colors.text700}>
            bium 과 함께 더 많은 사람에게 요가·명상 경험을 전달하세요.
          </AppText>
          {/* 웹은 아직 연결된 동작이 없는 버튼이라, 앱은 1:1 문의로 보낸다 */}
          <Button title="등록 문의하기" onPress={() => router.push("/inquiry")} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl, paddingTop: spacing.md },
  hero: { gap: spacing.md, padding: spacing.xl, borderRadius: radii.lg },
  heroBtn: { alignSelf: "flex-start", marginTop: spacing.sm },
  stats: { flexDirection: "row", gap: spacing.sm },
  stat: { flex: 1, alignItems: "center", gap: 4, paddingVertical: spacing.lg, borderRadius: radii.md, backgroundColor: colors.white, ...shadow.soft },
  features: { gap: spacing.md },
  feature: { gap: spacing.sm, padding: spacing.lg, borderRadius: radii.lg, backgroundColor: colors.white, borderWidth: 1 },
  featureIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  band: { gap: spacing.md, padding: spacing.xl, borderRadius: radii.lg, backgroundColor: colors.bg100 },
});
