import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import HeroCarousel, { type HeroSlide } from "@/components/home/HeroCarousel";
import HomeHeader from "@/components/home/HomeHeader";
import { hasTheme, pickProgramHighlights, placesForMode, topThemes, type ProgramHighlight } from "@/components/home/homeModel";
import { HOME_BG, HOME_INK, HOME_INK_SOFT, HOME_PALETTE } from "@/components/home/homeTheme";
import { decideGate, isLandingDismissed, markLandingDismissed } from "@/components/home/landingGate";
import NearbyCard from "@/components/home/NearbyCard";
import { openPromoLink } from "@/components/home/openLink";
import ProgramCard from "@/components/home/ProgramCard";
import { hideToday, isHiddenToday, shownThisSession } from "@/components/home/promoDismiss";
import PromoModal from "@/components/home/PromoModal";
import ServerErrorBanner from "@/components/home/ServerErrorBanner";
import StudioCard from "@/components/home/StudioCard";
import ThemeChips from "@/components/home/ThemeChips";
import AppText from "@/components/ui/AppText";
import Screen from "@/components/ui/Screen";
import { regionNameById } from "@/data/koreaRegions";
import { fetchProgramHighlights, fetchPromotions, forMode, type Promotion } from "@/services/home/homeApi";
import { listPlaceThumbnailUrl } from "@/services/meditation/listImageUrl";
import { computePopularPlaces } from "@/services/meditation/meditationService";
import { fetchMyProfile } from "@/services/profile/profileApi";
import { useAuthStore } from "@/stores/authStore";
import { useCatalogStore } from "@/stores/catalogStore";
import { useHomeModeStore } from "@/stores/homeModeStore";
import { useSplashStore } from "@/stores/splashStore";

/**
 * 홈("/") 진입 게이트 (웹 GuestLandingGate 대응).
 * 로그인하지 않았고 랜딩을 지나친 적도 없다면 랜딩(/welcome)을 먼저 보여 준다.
 * 판단이 끝나기 전에는 아무것도 그리지 않는다.
 */
export default function HomeScreen() {
  const authReady = useAuthStore((s) => s.authReady);
  const isAuthed = useAuthStore((s) => !!s.accessToken);
  const [dismissed, setDismissed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!authReady) return;
    // 로그인한 적이 있는 기기라면 나중에 세션이 만료돼도 랜딩을 다시 띄우지 않는다
    if (isAuthed) markLandingDismissed();
    let cancelled = false;
    void isLandingDismissed().then((value) => {
      if (!cancelled) setDismissed(value);
    });
    return () => {
      cancelled = true;
    };
  }, [authReady, isAuthed]);

  const decision = decideGate(authReady, isAuthed, dismissed);
  if (decision === "pending") return null;
  if (decision === "welcome") return <Redirect href="/welcome" />;
  return <MainHome />;
}

const POPULAR_LIMIT = 8;

/** 섹션이 위에서부터 차례로 살짝 떠오르며 나타난다 */
const enter = (order: number) => FadeInDown.delay(order * 70).duration(380).springify().damping(18);

/**
 * 메인 화면 (stitch_healingmedit_yoga_ux_design 3).
 * 요가 / 명상 모드 전환 · 관리자 배너 캐러셀 · 내 주변 카드 · 테마 칩 · 인기 장소 · 추천 프로그램 · 광고 모달.
 * 배너·광고 모달은 관리자가 promotions 에 등록·활성화했을 때만 뜬다 (배너가 없으면 인기 장소로 채운다).
 */
function MainHome() {
  const mode = useHomeModeStore((s) => s.mode);
  const setMode = useHomeModeStore((s) => s.setMode);
  const pal = HOME_PALETTE[mode];

  const places = useCatalogStore((s) => s.places);
  const catalogReady = useCatalogStore((s) => s.catalogReady);
  const isAuthed = useAuthStore((s) => !!s.accessToken);

  const [theme, setTheme] = useState<{ mode: string; value: string | null }>({ mode, value: null });
  const selectedTheme = theme.mode === mode ? theme.value : null; // 모드를 바꾸면 테마 선택은 풀린다
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [programs, setPrograms] = useState<ProgramHighlight[]>([]);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [popup, setPopup] = useState<Promotion | null>(null);
  const splashDone = useSplashStore((s) => s.done);

  // 메인에 들어올 때마다 배너·프로그램을 새로 받는다 (관리자가 방금 켠 광고도 바로 보이게)
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void fetchPromotions().then((list) => active && setPromotions(list));
      void fetchProgramHighlights().then((list) => active && setPrograms(list));
      return () => {
        active = false;
      };
    }, [])
  );

  useEffect(() => {
    if (!isAuthed) return;
    let active = true;
    fetchMyProfile()
      .then((p) => active && setAvatarUrl(p.profileImageUrl))
      .catch(() => undefined);
    return () => {
      active = false;
      setAvatarUrl(null);
    };
  }, [isAuthed]);

  // 광고 모달: 이 모드(또는 전체) 팝업 중 오늘 숨기지 않았고 이번 실행에 아직 안 본 첫 번째.
  // 시작 화면이 다 사라진 뒤에 띄운다 (모달은 별도 창이라 시작 화면 위로 올라온다)
  useEffect(() => {
    if (!splashDone) return;
    let active = true;
    void (async () => {
      for (const p of forMode(promotions, mode).filter((x) => x.kind === "popup")) {
        if (shownThisSession.has(p.id) || (await isHiddenToday(p.id))) continue;
        if (active) {
          shownThisSession.add(p.id);
          setPopup(p);
        }
        return;
      }
    })();
    return () => {
      active = false;
    };
  }, [promotions, mode, splashDone]);

  const modePlaces = useMemo(() => placesForMode(places, mode), [places, mode]);
  const themes = useMemo(() => topThemes(modePlaces), [modePlaces]);
  const popular = useMemo(
    () => computePopularPlaces(modePlaces.filter((p) => hasTheme(p, selectedTheme)), POPULAR_LIMIT),
    [modePlaces, selectedTheme]
  );
  const recommended = useMemo(() => {
    const ids = new Set(modePlaces.filter((p) => hasTheme(p, selectedTheme)).map((p) => p.id));
    return pickProgramHighlights(programs.filter((p) => ids.has(p.placeId)));
  }, [programs, modePlaces, selectedTheme]);

  const slides: HeroSlide[] = useMemo(() => {
    const banners = forMode(promotions, mode).filter((p) => p.kind === "banner");
    if (banners.length) {
      return banners.map((b) => ({
        key: b.id,
        imageUrl: b.imageUrl,
        title: b.highlight ? `${b.title} ${b.highlight}` : b.title,
        subtitle: b.body,
        badge: b.badge,
        subBadge: b.subBadge,
        onPress: () => openPromoLink(b.linkUrl),
      }));
    }
    // 관리자 배너가 없으면 사진 있는 인기 장소로 채운다
    return computePopularPlaces(modePlaces, 6)
      .filter((p) => listPlaceThumbnailUrl(p.thumbnailUrl))
      .slice(0, 3)
      .map((p) => ({
        key: p.id,
        imageUrl: listPlaceThumbnailUrl(p.thumbnailUrl),
        title: p.name,
        subtitle: p.shortDescription.replace(/[#*_>`]/g, "").trim() || null,
        badge: p.themes[0]?.replace(/^#/, "") ?? null,
        subBadge: regionNameById(p.regionId),
        onPress: () => router.push({ pathname: "/place/[placeId]", params: { placeId: p.id } }),
      }));
  }, [promotions, modePlaces, mode]);

  return (
    <Screen scroll={false} padded={false} contentStyle={styles.screen}>
      <HomeHeader mode={mode} onModeChange={setMode} avatarUrl={avatarUrl} />
      <ServerErrorBanner />
      <ScrollView style={styles.fill} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* 모드를 바꾸면 key 가 바뀌어 위에서부터 차례로 부드럽게 다시 나타난다 */}
        {slides.length ? (
          <Animated.View key={`hero-${mode}`} entering={FadeIn.duration(350)}>
            <HeroCarousel slides={slides} palette={pal} />
          </Animated.View>
        ) : null}

        <Animated.View key={`near-${mode}`} entering={enter(1)}>
          <NearbyCard places={modePlaces} themes={themes} palette={pal} onPress={() => router.push("/map")} />
        </Animated.View>

        {themes.length ? (
          <Animated.View key={`theme-${mode}`} entering={enter(2)}>
            <ThemeChips mode={mode} themes={themes} selected={selectedTheme} onSelect={(value) => setTheme({ mode, value })} palette={pal} />
          </Animated.View>
        ) : null}

        <Animated.View key={`popular-${mode}`} entering={enter(3)} style={styles.section}>
          <View style={styles.sectionHead}>
            <AppText style={styles.sectionTitle} color={HOME_INK}>
              인기 {pal.label}
            </AppText>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.push("/map")}>
              <AppText style={styles.more} color={pal.accent}>
                전체보기 ›
              </AppText>
            </Pressable>
          </View>
          {!catalogReady ? (
            <ActivityIndicator color={pal.deep} style={styles.loading} />
          ) : popular.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cards}>
              {popular.map((p) => (
                <StudioCard key={p.id} place={p} regionName={regionNameById(p.regionId)} palette={pal} />
              ))}
            </ScrollView>
          ) : (
            <AppText style={styles.empty} color={HOME_INK_SOFT}>
              {selectedTheme ? `'${selectedTheme}' 테마의 ${pal.label}이 아직 없어요.` : `등록된 ${pal.label}이 아직 없어요.`}
            </AppText>
          )}
        </Animated.View>

        <Animated.View key={`program-${mode}`} entering={enter(4)} style={styles.section}>
          <View style={styles.programHead}>
            <AppText style={styles.sectionTitle} color={HOME_INK}>
              {pal.programTitle}
            </AppText>
            <AppText style={styles.programSub} color={HOME_INK_SOFT}>
              {pal.programSubtitle}
            </AppText>
          </View>
          {recommended.length ? (
            <View style={styles.programList}>
              {recommended.map((item) => (
                <ProgramCard key={`${item.placeId}-${item.program.id}`} item={item} palette={pal} />
              ))}
            </View>
          ) : (
            <View style={[styles.emptyCard, { borderColor: pal.border, backgroundColor: pal.soft }]}>
              <AppText style={styles.emptyTitle} color={pal.deep}>
                {selectedTheme ? `'${selectedTheme}' 테마의 프로그램이 아직 없어요` : "진행 중인 프로그램이 아직 없어요"}
              </AppText>
              <AppText style={styles.emptyBody} color={HOME_INK_SOFT}>
                {pal.label}에서 새 클래스를 열면 여기에 소개돼요.
              </AppText>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      <PromoModal
        promo={popup}
        palette={pal}
        onClose={(hide) => {
          if (popup && hide) void hideToday(popup.id);
          setPopup(null);
        }}
        onAction={(p) => {
          setPopup(null);
          openPromoLink(p.linkUrl);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: HOME_BG },
  fill: { flex: 1, backgroundColor: HOME_BG },
  content: { paddingTop: 4, paddingBottom: 40, gap: 24 },
  section: { gap: 12 },
  sectionHead: { paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 22, fontWeight: "700", letterSpacing: -0.3 },
  more: { fontSize: 13, fontWeight: "600" },
  cards: { gap: 16, paddingHorizontal: 20, paddingVertical: 8 },
  loading: { marginVertical: 24 },
  empty: { paddingHorizontal: 20, paddingVertical: 16, fontSize: 14 },
  programHead: { paddingHorizontal: 20, gap: 2, marginTop: 8 },
  programSub: { fontSize: 13 },
  programList: { gap: 20 },
  emptyCard: { marginHorizontal: 20, padding: 20, borderRadius: 20, borderWidth: 1, gap: 4 },
  emptyTitle: { fontSize: 15, fontWeight: "700" },
  emptyBody: { fontSize: 13 },
});
