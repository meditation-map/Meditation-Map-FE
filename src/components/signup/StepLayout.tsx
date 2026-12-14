import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import AppText from "@/components/ui/AppText";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

/** 가입 시안(stitch_healingmedit_yoga_ux_design) 색 — accent·track 은 명상 모드 값 (화면에서는 useAccent() 의 vivid·tint) */
export const SIGNUP = {
  bg: "#FFF8F8",
  ink: "#1E1B1C",
  inkSoft: "#4C4451",
  accent: "#712AE2",
  track: "#EADDFF",
  field: "#FBF1F2",
  outline: "#CEC3D3",
  divider: "#E9E0E1",
  disabledBg: "#EFE6E7",
  outlineText: "#7D7483",
} as const;

export const SIGNUP_TOTAL_STEPS = 4;

type Cta = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** 제목 오른쪽 화살표 */
  arrow?: boolean;
  /** deep: 시안 2/4 의 더 짙은 포인트 색(accent.p800). 기본은 accent.p600 */
  tone?: "deep";
};

type Props = {
  /** 1부터 — 없으면 진행 막대를 그리지 않는다 */
  step?: number;
  onBack?: () => void;
  right?: { label: string; onPress: () => void };
  title: string;
  subtitle?: string;
  children: ReactNode;
  cta: Cta;
  /** 진행 막대 색 (시안 2/4 는 밝은 보라) */
  progressColor?: string;
  /** "n / 4" 글자 색 */
  counterColor?: string;
};

/** 가입 단계 공통 틀 — 뒤로가기 · 진행 막대(n / 4) · 제목 · 스크롤 본문 · 아래 고정 버튼 */
export default function StepLayout({ step, onBack, right, title, subtitle, children, cta, progressColor, counterColor }: Props) {
  const insets = useSafeAreaInsets();
  const accent = useAccent();
  const progress = step ? Math.min(step / SIGNUP_TOTAL_STEPS, 1) : 0;
  const inactive = cta.disabled || cta.loading;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          {onBack ? (
            <Pressable accessibilityRole="button" accessibilityLabel="뒤로 가기" hitSlop={10} onPress={onBack} style={styles.back}>
              <Svg width={24} height={24} viewBox="0 0 24 24">
                <Path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" fill={SIGNUP.ink} />
              </Svg>
            </Pressable>
          ) : (
            <View style={styles.back} />
          )}
          {right ? (
            <Pressable accessibilityRole="button" hitSlop={10} onPress={right.onPress}>
              <AppText style={styles.rightLabel} color={accent.vivid}>
                {right.label}
              </AppText>
            </Pressable>
          ) : null}
        </View>
        {step ? (
          <View style={styles.progressRow}>
            <View
              style={styles.track}
              accessibilityRole="progressbar"
              accessibilityLabel={`가입 ${step}단계, 전체 ${SIGNUP_TOTAL_STEPS}단계`}
              accessibilityValue={{ min: 0, max: SIGNUP_TOTAL_STEPS, now: step }}
            >
              <View style={[styles.fill, { width: `${progress * 100}%`, backgroundColor: accent.p600 }, progressColor ? { backgroundColor: progressColor } : null]} />
            </View>
            <AppText style={styles.counter} color={counterColor ?? accent.vivid}>
              {step}/{SIGNUP_TOTAL_STEPS}
            </AppText>
          </View>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.titles}>
          <AppText style={styles.title} color={SIGNUP.ink} accessibilityRole="header">
            {title}
          </AppText>
          {subtitle ? (
            <AppText style={styles.subtitle} color={SIGNUP.inkSoft}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {children}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={cta.title}
          accessibilityState={{ disabled: !!inactive, busy: !!cta.loading }}
          onPress={inactive ? undefined : cta.onPress}
          style={({ pressed }) => [
            styles.cta,
            inactive
              ? styles.ctaDisabled
              : [
                  styles.ctaActive,
                  { backgroundColor: accent.p600, shadowColor: accent.p600 },
                  cta.tone === "deep" && { backgroundColor: accent.p800, shadowColor: accent.p800 },
                ],
            pressed && !inactive && styles.pressed,
          ]}
        >
          {cta.loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <AppText style={styles.ctaLabel} color={inactive ? SIGNUP.outlineText : colors.white}>
                {cta.title}
              </AppText>
              {cta.arrow ? (
                <Svg width={20} height={20} viewBox="0 0 24 24">
                  <Path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" fill={inactive ? SIGNUP.outlineText : colors.white} />
                </Svg>
              ) : null}
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SIGNUP.bg },
  header: { paddingHorizontal: 20, paddingBottom: 8, gap: 16 },
  headerRow: { height: 48, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { width: 40, height: 40, justifyContent: "center" },
  rightLabel: { fontSize: 15, fontWeight: "600" },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "#EFE6E7", overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  counter: { fontSize: 13, fontWeight: "600", minWidth: 36, textAlign: "right" },
  body: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, gap: 24 },
  titles: { gap: 8 },
  title: { fontSize: 24, fontWeight: "700", lineHeight: 32, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, lineHeight: 21, fontWeight: "400" },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: "rgba(255,255,255,0.95)",
    borderTopWidth: 1,
    borderTopColor: "#F0E6F2",
  },
  // 시안: 알약이 아니라 둥근 사각 버튼 (rounded-xl ~ 2xl)
  cta: { height: 56, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  ctaActive: {
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ctaDisabled: { backgroundColor: SIGNUP.disabledBg },
  ctaLabel: { fontSize: 16, fontWeight: "600" },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.92 },
});
