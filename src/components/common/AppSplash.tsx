import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import AppText from "@/components/ui/AppText";
import BiumLogo, { BIUM_NAVY } from "@/components/ui/BiumLogo";
import { useSplashStore } from "@/stores/splashStore";

/** 앱 시작 문구 — 한 줄씩 차례로 떠오른다 (여기만 바꾸면 된다). 마지막 줄은 서명처럼 조금 진하게 */
export const SPLASH_LINES = [
  "바깥을 향하던 시선을 거두고,\n나에게로 걸어가는 시간.",
  "호흡이 닿는 곳마다 고요가 피어납니다.",
  "당신만의 내면의 길, InnerRoad",
];
const LINE_START = 450; // 로고가 자리 잡은 뒤 첫 줄
const LINE_GAP = 650; // 줄 사이 간격
const LINE_FADE = 600;
const HOLD_AFTER_LAST = 900; // 마지막 줄이 다 뜬 뒤 읽을 시간

const BG = "#FFFAF8"; // 기본 시작 화면(app.config expo-splash-screen) 배경과 같게 — 넘어갈 때 깜빡이지 않는다
const EASE = Easing.out(Easing.cubic);
// 기본 시작 화면 로고(남색 bium)와 같은 색 — 모드 색이면 넘어가는 순간 색이 바뀌어 보인다
const TAGLINE = "#5A7391";

/**
 * 앱 안 시작 화면 — 기본 시작 화면(로고만)에 이어 로고가 살짝 커지며 자리 잡고, 문구가 떠오른 뒤 전체가 사라진다.
 * ready(로그인 확인 끝)가 되고 최소 보여 줄 시간이 지나야 사라진다.
 */
export default function AppSplash({ ready }: { ready: boolean }) {
  const [gone, setGone] = useState(false);
  const [minShown, setMinShown] = useState(false);

  const logo = useSharedValue(0);
  const cover = useSharedValue(1);

  useEffect(() => {
    logo.value = withTiming(1, { duration: 650, easing: EASE });
    const minMs = LINE_START + LINE_GAP * (SPLASH_LINES.length - 1) + LINE_FADE + HOLD_AFTER_LAST;
    const t = setTimeout(() => setMinShown(true), minMs);
    return () => clearTimeout(t);
  }, [logo]);

  useEffect(() => {
    if (!ready || !minShown) return;
    cover.value = withSequence(
      withTiming(1, { duration: 0 }),
      withTiming(0, { duration: 450, easing: EASE }, (done) => {
        if (done) runOnJS(setGone)(true);
      })
    );
  }, [ready, minShown, cover]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.value }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: 0.4 + logo.value * 0.6,
    transform: [{ scale: 0.92 + logo.value * 0.08 }],
  }));

  useEffect(() => {
    if (gone) useSplashStore.getState().finish();
  }, [gone]);

  if (gone) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, coverStyle]} pointerEvents={ready && minShown ? "none" : "auto"}>
      <View style={styles.center}>
        <Animated.View style={logoStyle}>
          <BiumLogo height={56} color={BIUM_NAVY} />
        </Animated.View>
        <View style={styles.lines}>
          {SPLASH_LINES.map((text, i) => (
            <SplashLine key={i} text={text} delay={LINE_START + LINE_GAP * i} signature={i === SPLASH_LINES.length - 1} />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

function SplashLine({ text, delay, signature }: { text: string; delay: number; signature: boolean }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withTiming(1, { duration: LINE_FADE, easing: EASE }));
  }, [v, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateY: (1 - v.value) * 10 }],
  }));
  return (
    <Animated.View style={style}>
      <AppText style={[styles.line, signature && styles.signature]} color={signature ? BIUM_NAVY : TAGLINE}>
        {text}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: BG, zIndex: 1000, elevation: 1000 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 28, paddingHorizontal: 32, paddingBottom: 40 },
  lines: { alignItems: "center", gap: 14 },
  line: { fontSize: 15, fontWeight: "500", letterSpacing: 0.3, lineHeight: 24, textAlign: "center" },
  signature: { marginTop: 10, fontSize: 16, fontWeight: "700" },
});
