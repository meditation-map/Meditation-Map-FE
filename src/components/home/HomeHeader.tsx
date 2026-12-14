import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import type { HomeMode } from "@/components/home/homeModel";
import { HOME_BG, HOME_INK_SOFT, HOME_PALETTE } from "@/components/home/homeTheme";
import BiumLogo from "@/components/ui/BiumLogo";

type Props = {
  mode: HomeMode;
  onModeChange: (mode: HomeMode) => void;
  avatarUrl: string | null;
  /** 읽지 않은 소식 점 */
  hasNews?: boolean;
};

/** 메인 상단 — bium 로고 · 요가/명상 전환 · 알림 · 프로필 (시안 stitch …3) */
export default function HomeHeader({ mode, onModeChange, avatarUrl, hasNews }: Props) {
  const pal = HOME_PALETTE[mode];
  return (
    <View style={styles.header}>
      <BiumLogo height={22} color={pal.deep} />
      <View style={styles.right}>
        <ModeSwitch mode={mode} onChange={onModeChange} />
        <Pressable accessibilityRole="button" accessibilityLabel="알림" hitSlop={4} onPress={() => router.push("/notice")} style={styles.iconBtn}>
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={HOME_INK_SOFT} strokeWidth={1.8} strokeLinejoin="round">
            <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
            <Path d="M10 20.5a2 2 0 0 0 4 0" strokeLinecap="round" />
          </Svg>
          {hasNews ? <View style={[styles.dot, { backgroundColor: pal.accent }]} /> : null}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="마이 페이지" onPress={() => router.push("/profile")} style={styles.iconBtn}>
          <View style={[styles.avatar, { borderColor: `${pal.accent}4D` }]}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={HOME_INK_SOFT} strokeWidth={1.8} strokeLinecap="round">
                <Circle cx={12} cy={8} r={3.6} />
                <Path d="M5 20c0-3.3 3.1-5.6 7-5.6s7 2.3 7 5.6" />
              </Svg>
            )}
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const SWITCH_W = 104;
const KNOB_W = (SWITCH_W - 4) / 2;
const SPRING = { damping: 18, stiffness: 220, mass: 0.7 };

/** 요가 / 명상 스위치 — 선택 표시가 미끄러지며 색이 초록 ↔ 보라로 바뀐다 */
function ModeSwitch({ mode, onChange }: { mode: HomeMode; onChange: (m: HomeMode) => void }) {
  const pos = useSharedValue(mode === "yoga" ? 0 : 1);

  useEffect(() => {
    pos.value = withSpring(mode === "yoga" ? 0 : 1, SPRING);
  }, [mode, pos]);

  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: pos.value * KNOB_W }, { scaleX: 1 + Math.sin(pos.value * Math.PI) * 0.12 }],
    backgroundColor: interpolateColor(pos.value, [0, 1], [HOME_PALETTE.yoga.accent, HOME_PALETTE.meditation.accent]),
  }));
  const yogaLabel = useAnimatedStyle(() => ({ color: interpolateColor(pos.value, [0, 1], ["#FFFFFF", HOME_INK_SOFT]) }));
  const meditLabel = useAnimatedStyle(() => ({ color: interpolateColor(pos.value, [0, 1], [HOME_INK_SOFT, "#FFFFFF"]) }));

  return (
    <View style={styles.toggle} accessibilityRole="radiogroup">
      <Animated.View style={[styles.knob, knob]} />
      {(["yoga", "meditation"] as const).map((m) => (
        <Pressable
          key={m}
          accessibilityRole="radio"
          accessibilityState={{ selected: m === mode }}
          accessibilityLabel={m === "yoga" ? "요가" : "명상"}
          onPress={() => onChange(m)}
          style={styles.toggleBtn}
        >
          <Animated.Text style={[styles.toggleLabel, m === "yoga" ? yogaLabel : meditLabel]}>{m === "yoga" ? "요가" : "명상"}</Animated.Text>
        </Pressable>
      ))}
    </View>
  );
}

export function YogaIcon({ color, size = 15 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={5} r={2} />
      <Path d="M4 11c3 1 5 1 8 1s5 0 8-1M12 12v4M7 20l5-4 5 4" />
    </Svg>
  );
}

export function LotusIcon({ color, size = 15 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round">
      <Path d="M12 4c2 2.5 3 5 3 7.5S13.6 17 12 18c-1.6-1-3-3.6-3-6.5S10 6.5 12 4z" />
      <Path d="M12 18c-4 0-7-2.5-8-7 3 0 5.5 1 7 3M12 18c4 0 7-2.5 8-7-3 0-5.5 1-7 3" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 60,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: HOME_BG,
  },
  right: { flexDirection: "row", alignItems: "center", gap: 2 },
  toggle: { width: SWITCH_W, height: 32, padding: 2, borderRadius: 16, backgroundColor: "#F5ECED", flexDirection: "row", marginRight: 4 },
  knob: {
    position: "absolute",
    top: 2,
    left: 2,
    width: KNOB_W,
    height: 28,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  toggleBtn: { flex: 1, height: 28, alignItems: "center", justifyContent: "center" },
  toggleLabel: { fontSize: 12, fontWeight: "700" },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", top: 11, right: 11, width: 8, height: 8, borderRadius: 4, borderWidth: 2, borderColor: HOME_BG },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    backgroundColor: "#F5ECED",
    alignItems: "center",
    justifyContent: "center",
  },
});
