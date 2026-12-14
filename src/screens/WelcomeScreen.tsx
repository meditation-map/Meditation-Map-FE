import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { markLandingDismissed } from "@/components/home/landingGate";
import { TERMS_DETAIL_TEXT, type TermsDetailId } from "@/components/profile/terms";
import AppText from "@/components/ui/AppText";
import {
  AUTO_ADVANCE_MS,
  WELCOME_SLIDES,
  coverFrame,
  nextSlideIndex,
  slideIndexFromOffset,
  type WelcomeSlide,
} from "@/components/welcome/welcomeSlides";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuthStore, type SocialProvider } from "@/stores/authStore";
import { useFavoritesStore } from "@/stores/favoritesStore";
import { toast } from "@/stores/toastStore";

const UNAVAILABLE = "지금은 이용할 수 없어요. 잠시 후 다시 시도해 주세요.";
const AMBER = "#fde68a"; // 시안 text-amber-200
const KAKAO_YELLOW = "#FEE500";
const KAKAO_TEXT = "#191919";
const NAVER_GREEN = "#03C75A";

/**
 * 첫 화면 (stitch_healingmedit_yoga_ux_design 시안).
 * 사진·문구가 한 장씩 자동으로 넘어가는 슬라이드 위에, 카카오(주)·네이버·Google·둘러보기 버튼을 아래쪽에 고정한다 (온보딩 페이지 시안).
 * 시안대로 이메일 로그인·가입은 없다 — 소셜로 로그인하면 가입 마무리(/signup)로 이어진다.
 */
export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenW, height: screenH } = useWindowDimensions();
  const authReady = useAuthStore((s) => s.authReady);
  const isAuthed = useAuthStore((s) => !!s.accessToken);

  const [busy, setBusy] = useState<SocialProvider | null>(null);
  // 로그인 직후 프로필로 보내는 중 — 이때는 "이미 로그인함 → 홈" 리다이렉트를 하지 않는다
  const [leaving, setLeaving] = useState(false);

  const [slide, setSlide] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [controlsH, setControlsH] = useState(0); // 아래 버튼 묶음 높이 — 문구를 그 위에 둔다
  const scrollRef = useRef<ScrollViewInstance>(null);
  // 점 표시용 위치 — 슬라이드 번호를 스프링으로 따라가며 살짝 튕긴다
  const dotPos = useSharedValue(0);

  useEffect(() => {
    dotPos.value = withSpring(slide, DOT_SPRING);
  }, [slide, dotPos]);

  // 자동 넘김: 슬라이드가 바뀔 때마다 타이머를 새로 건다 (손으로 넘겨도 그 자리부터 다시 센다)
  useEffect(() => {
    if (dragging) return;
    const t = setTimeout(() => {
      const next = nextSlideIndex(slide, WELCOME_SLIDES.length);
      scrollRef.current?.scrollTo({ x: next * screenW, animated: true });
      setSlide(next);
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(t);
  }, [slide, dragging, screenW]);

  if (authReady && isAuthed && !busy && !leaving) {
    return <Redirect href="/" />;
  }

  const browseAsGuest = () => {
    markLandingDismissed();
    router.replace("/");
  };

  // 로그인까지 마친 사용자에게는 이 기기에서 첫 화면을 다시 띄우지 않는다
  const finishLogin = async () => {
    setLeaving(true);
    markLandingDismissed();
    await useFavoritesStore.getState().pullFromServer();
    router.replace("/profile");
  };

  const handleSocialLogin = async (provider: SocialProvider) => {
    if (busy) return;
    if (!isSupabaseConfigured) {
      toast.error(UNAVAILABLE);
      return;
    }
    setBusy(provider);
    try {
      const result = await useAuthStore.getState().signInWithProvider(provider);
      if (result === "ok") await finishLogin();
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "로그인에 실패했습니다.");
    } finally {
      setBusy(null);
    }
  };

  const showTerms = (id: TermsDetailId) => {
    const t = TERMS_DETAIL_TEXT[id];
    Alert.alert(t.title, t.body);
  };

  const goToSlide = (i: number) => {
    scrollRef.current?.scrollTo({ x: i * screenW, animated: true });
    setSlide(i);
  };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => setDragging(true)}
        onScroll={(e) => {
          // 손으로 넘기는 도중에도 절반을 넘으면 점이 먼저 따라간다
          const i = slideIndexFromOffset(e.nativeEvent.contentOffset.x, screenW, WELCOME_SLIDES.length);
          if (i !== slide) setSlide(i);
        }}
        onMomentumScrollEnd={(e) => {
          setDragging(false);
          setSlide(slideIndexFromOffset(e.nativeEvent.contentOffset.x, screenW, WELCOME_SLIDES.length));
        }}
        style={StyleSheet.absoluteFill}
      >
        {WELCOME_SLIDES.map((s) => (
          <SlidePage key={s.key} slide={s} width={screenW} height={screenH} copyBottom={controlsH} />
        ))}
      </ScrollView>

      <View
        style={[styles.controls, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}
        onLayout={(e) => setControlsH(e.nativeEvent.layout.height)}
      >
        <View style={styles.dots}>
          {WELCOME_SLIDES.map((s, i) => (
            <Dot key={s.key} index={i} pos={dotPos} selected={i === slide} onPress={() => goToSlide(i)} />
          ))}
        </View>

        <View style={styles.buttons}>
          {/* 온보딩 페이지 시안: 카카오가 주 버튼 */}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: busy === "kakao" }}
            onPress={() => void handleSocialLogin("kakao")}
            style={({ pressed }) => [styles.kakaoPrimary, pressed && styles.pressed]}
          >
            {busy === "kakao" ? (
              <ActivityIndicator color={KAKAO_TEXT} />
            ) : (
              <>
                <Svg width={20} height={20} viewBox="0 0 24 24">
                  <Path
                    d="M12 3C6.477 3 2 6.477 2 10.767c0 2.76 1.83 5.176 4.606 6.505l-1.173 4.295c-.105.385.334.686.666.455l5.132-3.41c.253.024.509.037.769.037 5.523 0 10-3.477 10-7.767C22 6.477 17.523 3 12 3z"
                    fill={KAKAO_TEXT}
                  />
                </Svg>
                <AppText style={styles.kakaoLabel} color={KAKAO_TEXT}>
                  카카오로 시작하기
                </AppText>
              </>
            )}
          </Pressable>

          <View style={styles.socialRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="네이버로 계속하기"
              accessibilityState={{ busy: busy === "naver" }}
              onPress={() => void handleSocialLogin("naver")}
              style={({ pressed }) => [styles.socialBtn, styles.naverBtn, pressed && styles.pressed]}
            >
              {busy === "naver" ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Svg width={14} height={14} viewBox="0 0 24 24">
                    <Path d="M16.27 12.84 7.46 0H0v24h7.73V11.16L16.54 24H24V0h-7.73z" fill="#fff" />
                  </Svg>
                  <AppText style={styles.socialLabel} color="#fff" numberOfLines={1}>
                    네이버로 계속하기
                  </AppText>
                </>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: busy === "google" }}
              onPress={() => void handleSocialLogin("google")}
              style={({ pressed }) => [styles.socialBtn, styles.glassBtn, pressed && styles.pressed]}
            >
              {busy === "google" ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Svg width={16} height={16} viewBox="0 0 24 24">
                    <Path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z" />
                    <Path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.9z" />
                    <Path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12 0 12s.7 2.3 1.9 4.7l3.7-1.9z" />
                    <Path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16c1.8 3.7 5.6 7 10.1 7z" />
                  </Svg>
                  <AppText style={styles.socialLabel} color="#fff" numberOfLines={1}>
                    Google로 계속하기
                  </AppText>
                </>
              )}
            </Pressable>
          </View>

          <Pressable accessibilityRole="button" onPress={browseAsGuest} hitSlop={8} style={styles.guestBtn}>
            <AppText style={styles.guestLabel} color="rgba(255,255,255,0.8)">
              먼저 둘러볼게요
            </AppText>
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill="rgba(255,255,255,0.8)" />
            </Svg>
          </Pressable>

          <AppText style={styles.legal} color="rgba(255,255,255,0.5)">
            가입 시 힐링메디트의{" "}
            <AppText style={[styles.legal, styles.link]} color="rgba(255,255,255,0.5)" onPress={() => showTerms("service")}>
              이용약관
            </AppText>{" "}
            및{" "}
            <AppText style={[styles.legal, styles.link]} color="rgba(255,255,255,0.5)" onPress={() => showTerms("privacy")}>
              개인정보 처리방침
            </AppText>
            에 동의하게 됩니다.
          </AppText>
        </View>
      </View>
    </View>
  );
}

const DOT_SPRING = { damping: 16, stiffness: 160, mass: 0.8 }; // 감쇠비 약 0.7 — 한 번 살짝 넘쳤다 바로 자리 잡는다
const DOT = 6;
const DOT_ACTIVE = 28;

/** 슬라이드 점 — 현재 위치에 가까울수록 길어지고 밝아진다. 스프링이 살짝 넘쳤다 돌아와 말랑하게 움직인다 */
function Dot({ index, pos, selected, onPress }: { index: number; pos: SharedValue<number>; selected: boolean; onPress: () => void }) {
  const style = useAnimatedStyle(() => {
    const d = Math.min(Math.abs(pos.value - index), 1);
    return {
      width: interpolate(d, [0, 1], [DOT_ACTIVE, DOT]),
      backgroundColor: interpolateColor(d, [0, 1], ["#ffffff", "rgba(255,255,255,0.4)"]),
    };
  });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${index + 1}번째 소개 보기`}
      accessibilityState={{ selected }}
      hitSlop={8}
      onPress={onPress}
    >
      <Animated.View style={[styles.dot, style]} />
    </Pressable>
  );
}

/** 한 장: 화면을 덮는 사진 + 아래로 어두워지는 그라데이션 + 문구 (문구는 버튼 묶음 바로 위) */
function SlidePage({ slide, width, height, copyBottom }: { slide: WelcomeSlide; width: number; height: number; copyBottom: number }) {
  const frame = coverFrame(width, height, slide.aspect, slide.focusX, slide.zoom);
  return (
    <View style={{ width, height, overflow: "hidden" }}>
      <Image source={slide.image} style={{ position: "absolute", ...frame }} contentFit="cover" />
      {/* 시안 from-black/90 via-black/40 to-black/20 */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={`shade-${slide.key}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000" stopOpacity={0.2} />
            <Stop offset="0.5" stopColor="#000" stopOpacity={0.4} />
            <Stop offset="1" stopColor="#000" stopOpacity={0.9} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#shade-${slide.key})`} />
      </Svg>
      <View style={[styles.copy, { bottom: copyBottom }]}>
        <AppText style={styles.headline} color="#fff" accessibilityRole="header">
          {slide.title}
          {"\n"}
          <AppText style={styles.headline} color={AMBER}>
            {slide.highlight}
          </AppText>
        </AppText>
        <AppText style={styles.sub} color="rgba(255,255,255,0.85)">
          {slide.body}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#12081f" },
  copy: { position: "absolute", left: 24, right: 24, gap: 8 },
  headline: { fontSize: 30, fontWeight: "700", lineHeight: 39, letterSpacing: -0.4 },
  sub: { fontSize: 15, lineHeight: 24, fontWeight: "400" },
  controls: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 24 },
  dots: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16, marginBottom: 24 },
  dot: { height: DOT, borderRadius: DOT / 2 },
  buttons: { gap: 12 },
  kakaoPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 56,
    borderRadius: 16,
    backgroundColor: KAKAO_YELLOW,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  kakaoLabel: { fontSize: 16, fontWeight: "700" },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.92 },
  socialRow: { flexDirection: "row", gap: 12 },
  socialBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 16,
  },
  naverBtn: { backgroundColor: NAVER_GREEN },
  glassBtn: { backgroundColor: "rgba(255,255,255,0.15)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  socialLabel: { fontSize: 14, fontWeight: "500" },
  guestBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, paddingTop: 8, paddingBottom: 4 },
  guestLabel: { fontSize: 14, fontWeight: "500" },
  legal: { fontSize: 11, lineHeight: 18, textAlign: "center", fontWeight: "400" },
  link: { textDecorationLine: "underline" },
});
