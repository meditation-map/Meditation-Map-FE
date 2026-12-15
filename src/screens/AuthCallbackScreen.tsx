import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { afterLogin } from "@/components/profile/afterLogin";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Screen from "@/components/ui/Screen";
import { useAuthStore } from "@/stores/authStore";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

/**
 * 소셜 로그인 딥링크(/auth/callback) (웹 OAuthCallbackPage).
 * 앱: Supabase 로그인은 authStore.signInWithProvider 안의 openAuthSessionAsync 에서 끝나므로,
 * 이 화면은 딥링크로 들어온 경우 마이 탭으로 넘기기만 한다.
 * 웹: 페이지 전체가 로그인 화면에 다녀오므로 여기서 ?code= 를 세션으로 바꾸고 원래 있던 곳으로 보낸다.
 * ?error= 가 있거나 교환에 실패하면 실패 안내를 보인다.
 */
export default function AuthCallbackScreen() {
  const accent = useAccent();
  const params = useLocalSearchParams<{
    code?: string;
    error?: string;
    error_description?: string;
    error_detail?: string;
  }>();
  const [exchangeError, setExchangeError] = useState<string | null>(null);
  // code 는 한 번만 쓸 수 있다 — 이펙트가 다시 돌아도 교환은 한 번만
  const exchanged = useRef(false);
  const code = params.code;
  const error = params.error ?? (exchangeError ? "exchange_failed" : undefined);
  const detail = params.error_description ?? params.error_detail ?? exchangeError ?? "";

  useEffect(() => {
    if (error) return;
    if (Platform.OS !== "web" || !code) {
      router.replace("/profile");
      return;
    }
    if (exchanged.current) return;
    exchanged.current = true;
    useAuthStore
      .getState()
      .completeWebSignIn(code)
      .then((returnTo) => {
        afterLogin();
        router.replace(returnTo as Href);
      })
      .catch((e: unknown) => setExchangeError(e instanceof Error && e.message ? e.message : "로그인 응답을 처리하지 못했어요."));
  }, [error, code]);

  if (error) {
    return (
      <Screen scroll={false} contentStyle={styles.center}>
        <View style={styles.box}>
          <AppText variant="title">로그인하지 못했어요</AppText>
          <AppText variant="body2" color={colors.text700}>
            소셜 로그인 처리 중 문제가 생겼습니다. 다시 시도해 주세요.
          </AppText>
          {detail ? (
            <AppText variant="caption" color={colors.text700} style={[styles.detail, { backgroundColor: accent.p50 }]}>
              {detail}
            </AppText>
          ) : null}
          <View style={styles.actions}>
            <Button title="다시 로그인" variant="secondary" style={styles.flex} onPress={() => router.replace("/profile")} />
            <Button title="홈으로" style={styles.flex} onPress={() => router.replace("/")} />
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll={false} contentStyle={styles.center}>
      <ActivityIndicator color={accent.p600} />
      <AppText variant="body1" color={colors.text700}>
        로그인 처리 중…
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center", gap: spacing.md },
  box: { alignSelf: "stretch", gap: spacing.md, padding: spacing.xl, borderRadius: radii.lg, backgroundColor: colors.white },
  detail: { padding: spacing.sm, borderRadius: 8 },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  flex: { flex: 1 },
});
