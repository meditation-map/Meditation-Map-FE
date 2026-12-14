import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import { recommendPlaces } from "@/components/signup/signupRules";
import { SIGNUP } from "@/components/signup/StepLayout";
import AppText from "@/components/ui/AppText";
import { regionNameById } from "@/data/koreaRegions";
import { listPlaceThumbnailUrl } from "@/services/meditation/listImageUrl";
import type { MeditationPlace } from "@/services/meditation/types";
import type { MeProfile } from "@/services/profile/profileApi";
import { useCatalogStore } from "@/stores/catalogStore";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

type Props = {
  profile: MeProfile;
  /** "내 주변 공간 둘러보기" */
  onExplore: () => void;
};

/**
 * 가입 완료 (시안 stitch 루트 screen) — 환영 문구 + 고른 지역·관심사 기반 추천 장소.
 * 시안의 "첫 예약 10% 쿠폰" 카드는 쿠폰 기능이 아직 없어 넣지 않았다.
 */
export default function SignupComplete({ profile, onExplore }: Props) {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  const places = useCatalogStore((s) => s.places);
  const picks = recommendPlaces(places, profile.regionIds, profile.interests);
  const name = profile.displayName?.trim() || "마음여행자";
  const contextLabel = [profile.regionIds[0] ? regionNameById(profile.regionIds[0]) : null, profile.interests[0] ?? null]
    .filter(Boolean)
    .join(" · ");

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={[styles.emblem, { shadowColor: accent.p600 }]}>
            {profile.profileImageUrl ? (
              // 2/4 에서 고른(또는 소셜) 프로필 사진
              <View style={[styles.photo, { backgroundColor: accent.p50 }]}>
                <Image
                  source={{ uri: profile.profileImageUrl }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  accessibilityLabel={`${name} 프로필 사진`}
                />
              </View>
            ) : (
            <Svg width={44} height={44} viewBox="0 0 48 48" fill="none" stroke={accent.p600} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M24 10C24 10 20 18 20 25C20 28.5 21.8 32 24 33C26.2 32 28 28.5 28 25C28 18 24 10 24 10Z" />
              <Path d="M21 16C16 19 12 24 12 28C12 32 16 33.5 19 33C21 32.5 22.5 30 22.5 30" />
              <Path d="M27 16C32 19 36 24 36 28C36 32 32 33.5 29 33C27 32.5 25.5 30 25.5 30" />
              <Path d="M15 37C18 36 21 36 24 37C27 38 30 38 33 37" />
            </Svg>
            )}
            <View style={[styles.checkBadge, { backgroundColor: accent.p800 }]}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.white} strokeWidth={3}>
                <Path d="M5 12l5 5L20 7" />
              </Svg>
            </View>
          </View>
          <AppText style={styles.title} color={accent.p800} accessibilityRole="header">
            환영합니다, {name}님!
          </AppText>
          <AppText style={styles.subtitle} color={SIGNUP.inkSoft}>
            선택하신 관심사와 내 주변 공간을 지도에서 찾아보세요.
          </AppText>
        </View>

        {picks.length ? (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={styles.sectionTitleRow}>
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={accent.p800} strokeWidth={2}>
                  <Path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
                  <Circle cx={12} cy={9.5} r={2.5} />
                </Svg>
                <AppText style={styles.sectionTitle} color={SIGNUP.ink}>
                  {profile.interests.length ? "선택한 관심사 기반 추천" : "추천 명상 공간"}
                </AppText>
              </View>
              {contextLabel ? (
                <View style={[styles.contextPill, { backgroundColor: accent.p100 }]}>
                  <AppText style={styles.contextLabel} color={accent.p800} numberOfLines={1}>
                    {contextLabel}
                  </AppText>
                </View>
              ) : null}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.carousel}
              decelerationRate="fast"
              snapToInterval={CARD_W + 14}
            >
              {picks.map((p) => (
                <PlaceCard key={p.id} place={p} mine={profile.regionIds.includes(p.regionId)} />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
        <Pressable
          accessibilityRole="button"
          onPress={onExplore}
          style={({ pressed }) => [styles.cta, { backgroundColor: accent.p600, shadowColor: accent.p600 }, pressed && { transform: [{ scale: 0.98 }], opacity: 0.92 }]}
        >
          <AppText style={styles.ctaLabel} color={colors.white}>
            내 주변 공간 둘러보기
          </AppText>
          <Svg width={20} height={20} viewBox="0 0 24 24">
            <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" fill={colors.white} />
          </Svg>
        </Pressable>
      </View>
    </View>
  );
}

const CARD_W = 268;

function PlaceCard({ place, mine }: { place: MeditationPlace; mine: boolean }) {
  const accent = useAccent();
  const thumb = listPlaceThumbnailUrl(place.thumbnailUrl);
  const region = regionNameById(place.regionId);
  const tag = [region, place.themes[0]].filter(Boolean).join(" · ");
  const program = place.programs?.find((pr) => pr.status === "ongoing") ?? place.programs?.[0];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${place.name} 상세 보기`}
      onPress={() => router.push({ pathname: "/place/[placeId]", params: { placeId: place.id } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
    >
      <View style={styles.cardImage}>
        {thumb ? <Image source={{ uri: thumb }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        {tag ? (
          <View style={styles.cardTag}>
            <AppText style={styles.cardTagLabel} color={colors.white} numberOfLines={1}>
              {tag}
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={styles.cardBody}>
        <AppText style={styles.cardTitle} color={SIGNUP.ink} numberOfLines={1}>
          {place.name}
        </AppText>
        <View style={styles.metaRow}>
          {place.rating ? (
            <AppText style={styles.rating} color="#D97706">
              ★ {place.rating.toFixed(1)}
            </AppText>
          ) : null}
          {place.reviewCount ? (
            <AppText style={styles.meta} color={SIGNUP.inkSoft}>
              리뷰 {place.reviewCount}
            </AppText>
          ) : null}
          <AppText style={[styles.meta, styles.flex]} color={accent.p800} numberOfLines={1}>
            {place.address}
          </AppText>
        </View>
        {program || mine ? (
          <View style={styles.cardFooter}>
            {program ? (
              <View style={[styles.programRow, styles.flex]}>
                <View style={styles.programBadge}>
                  <AppText style={styles.programBadgeLabel} color={SIGNUP.inkSoft}>
                    대표
                  </AppText>
                </View>
                <AppText style={[styles.meta, styles.flex]} color={SIGNUP.ink} numberOfLines={1}>
                  {program.title}
                </AppText>
              </View>
            ) : (
              <View style={styles.flex} />
            )}
            {mine ? (
              <View style={[styles.minePill, { backgroundColor: accent.p100 }]}>
                <AppText style={styles.mineLabel} color={accent.p800}>
                  내 활동 지역
                </AppText>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SIGNUP.bg },
  flex: { flex: 1 },
  body: { paddingTop: 32, paddingBottom: 32, gap: 32 },
  hero: { alignItems: "center", gap: 10, paddingHorizontal: 20 },
  emblem: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  photo: { width: 88, height: 88, borderRadius: 44, overflow: "hidden" },
  checkBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 3,
    borderColor: SIGNUP.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 24, fontWeight: "700", letterSpacing: -0.5, textAlign: "center" },
  subtitle: { fontSize: 14, lineHeight: 21, textAlign: "center", fontWeight: "400" },
  section: { gap: 14 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingHorizontal: 20 },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  sectionTitle: { fontSize: 16, fontWeight: "700" },
  contextPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, maxWidth: 150 },
  contextLabel: { fontSize: 12, fontWeight: "600" },
  carousel: { paddingHorizontal: 20, gap: 14 },
  card: {
    width: CARD_W,
    borderRadius: 20,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: SIGNUP.divider,
    overflow: "hidden",
  },
  cardImage: { height: 140, backgroundColor: "#E4E9E4" },
  cardTag: {
    position: "absolute",
    top: 12,
    left: 12,
    maxWidth: CARD_W - 24,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  cardTagLabel: { fontSize: 12, fontWeight: "500" },
  cardBody: { padding: 16, gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: "700" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  rating: { fontSize: 14, fontWeight: "700" },
  meta: { fontSize: 13, fontWeight: "500" },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 10,
    marginTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: SIGNUP.divider,
  },
  programRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  programBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: SIGNUP.field },
  programBadgeLabel: { fontSize: 11, fontWeight: "600" },
  minePill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  mineLabel: { fontSize: 11, fontWeight: "700" },
  footer: { paddingHorizontal: 16, paddingTop: 12 },
  // 시안: rounded-2xl
  cta: {
    height: 56,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ctaLabel: { fontSize: 16, fontWeight: "500" },
});
