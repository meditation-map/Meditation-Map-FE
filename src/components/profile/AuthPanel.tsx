import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { afterLogin } from "@/components/profile/afterLogin";
import AppText from "@/components/ui/AppText";
import BiumLogo from "@/components/ui/BiumLogo";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuthStore, type SocialProvider } from "@/stores/authStore";
import { toast } from "@/stores/toastStore";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

const UNAVAILABLE = "지금은 이용할 수 없어요. 잠시 후 다시 시도해 주세요.";
const KAKAO_YELLOW = "#FEE500";
const KAKAO_TEXT = "#191919";

/**
 * 로그아웃 상태의 마이 탭 — 첫 화면(온보딩 페이지 시안)과 같은 소셜 로그인만 둔다.
 * 시안에 이메일 로그인·가입이 없어 넣지 않는다. 처음 로그인하면 마이 탭이 가입 마무리(/signup)로 보낸다.
 */
export default function AuthPanel() {
  const accent = useAccent();
  const [busy, setBusy] = useState<SocialProvider | null>(null);

  const handleSocial = async (provider: SocialProvider) => {
    if (busy) return;
    if (!isSupabaseConfigured) {
      toast.error(UNAVAILABLE);
      return;
    }
    setBusy(provider);
    try {
      const result = await useAuthStore.getState().signInWithProvider(provider);
      if (result === "ok") afterLogin();
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "로그인하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.root}>
      {!isSupabaseConfigured ? (
        <View style={[styles.notice, { backgroundColor: accent.p50 }]}>
          <AppText variant="caption" color={colors.text700}>
            서버가 아직 연결되지 않아 로그인할 수 없어요.
          </AppText>
        </View>
      ) : null}

      <View style={styles.brand}>
        <BiumLogo height={52} />
        <AppText variant="body2" color={colors.text700}>
          로그인하고 나에게 맞는 명상 공간을 찾아보세요.
        </AppText>
      </View>

      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="카카오로 시작하기"
          accessibilityState={{ busy: busy === "kakao" }}
          onPress={() => void handleSocial("kakao")}
          style={({ pressed }) => [styles.kakao, pressed && styles.pressed]}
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

        <View style={styles.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="네이버로 계속하기"
            accessibilityState={{ busy: busy === "naver" }}
            onPress={() => void handleSocial("naver")}
            style={({ pressed }) => [styles.half, styles.naver, pressed && styles.pressed]}
          >
            {busy === "naver" ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <>
                <Svg width={14} height={14} viewBox="0 0 24 24">
                  <Path d="M16.27 12.84 7.46 0H0v24h7.73V11.16L16.54 24H24V0h-7.73z" fill={colors.white} />
                </Svg>
                <AppText style={styles.halfLabel} color={colors.white} numberOfLines={1}>
                  네이버로 계속하기
                </AppText>
              </>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Google로 계속하기"
            accessibilityState={{ busy: busy === "google" }}
            onPress={() => void handleSocial("google")}
            style={({ pressed }) => [styles.half, styles.google, pressed && styles.pressed]}
          >
            {busy === "google" ? (
              <ActivityIndicator color={accent.p600} />
            ) : (
              <>
                <Svg width={16} height={16} viewBox="0 0 24 24">
                  <Path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z" />
                  <Path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.9z" />
                  <Path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12 0 12s.7 2.3 1.9 4.7l3.7-1.9z" />
                  <Path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16c1.8 3.7 5.6 7 10.1 7z" />
                </Svg>
                <AppText style={styles.halfLabel} color={colors.text900} numberOfLines={1}>
                  Google로 계속하기
                </AppText>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.xl, paddingTop: spacing.xxl },
  notice: { padding: spacing.md, borderRadius: radii.md },
  brand: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.lg },
  buttons: { gap: spacing.md },
  kakao: {
    height: 56,
    borderRadius: radii.lg,
    backgroundColor: KAKAO_YELLOW,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  kakaoLabel: { fontSize: 16, fontWeight: "700" },
  row: { flexDirection: "row", gap: spacing.md },
  half: {
    flex: 1,
    minWidth: 0,
    height: 48,
    borderRadius: radii.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  naver: { backgroundColor: "#03C75A" },
  google: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.hairline },
  halfLabel: { fontSize: 14, fontWeight: "500" },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.92 },
});
