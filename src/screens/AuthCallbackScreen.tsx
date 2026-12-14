import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import AppText from "@/components/ui/AppText";
import Button from "@/components/ui/Button";
import Screen from "@/components/ui/Screen";
import { colors, radii, spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

/**
 * 소셜 로그인 딥링크(/auth/callback) (웹 OAuthCallbackPage).
 * Supabase 로그인은 authStore.signInWithProvider 안의 openAuthSessionAsync 에서 끝나므로,
 * 이 화면은 딥링크로 들어온 경우 마이 탭으로 넘기기만 한다. ?error= 가 있으면 실패 안내를 보인다.
 */
export default function AuthCallbackScreen() {
  const accent = useAccent();
  const params = useLocalSearchParams<{ error?: string; error_description?: string; error_detail?: string }>();
  const error = params.error;
  const detail = params.error_description ?? params.error_detail ?? "";

  useEffect(() => {
    if (error) return;
    router.replace("/profile");
  }, [error]);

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
