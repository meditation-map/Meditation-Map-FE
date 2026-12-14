import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import OnboardingFlow from "@/components/profile/OnboardingFlow";
import { SIGNUP } from "@/components/signup/StepLayout";
import AppText from "@/components/ui/AppText";
import { fetchMyProfile, type MeProfile } from "@/services/profile/profileApi";
import { useAuthStore } from "@/stores/authStore";
import { useOnboardingSession } from "@/stores/onboardingSession";
import { colors } from "@/theme";
import { useAccent } from "@/theme/accent";

/**
 * 가입 마무리 (탭 위에 전체 화면으로 뜬다, stitch_healingmedit_yoga_ux_design 시안).
 * 시안대로 가입은 소셜 로그인으로만 한다 — 로그인한 뒤 약관 1/4(기록 없을 때) → 프로필 2/4 → 관심사 3/4 → 지역 4/4 → 환영.
 * 로그인 전에 들어오면 첫 화면으로 보낸다.
 */
export default function SignupScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.userId);

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/profile"));

  if (!accessToken) return <Redirect href="/welcome" />;
  return <SignedInSignup key={userId ?? "me"} userId={userId} onLeave={leave} />;
}

function SignedInSignup({ userId, onLeave }: { userId: string | null; onLeave: () => void }) {
  const accent = useAccent();
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetchMyProfile()
      .then((p) => active && setProfile(p))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  const cancel = () => {
    useOnboardingSession.getState().markDone(userId);
    // 약관에 동의하지 않았으면 가입을 마치지 않은 것 — 로그아웃하고 첫 화면으로
    if (profile && !profile.termsAgreed) {
      router.replace("/welcome");
      void useAuthStore.getState().logout();
      return;
    }
    onLeave();
  };

  if (!profile) {
    return (
      <View style={styles.center}>
        {failed ? (
          <>
            <AppText variant="body2" color={colors.text700}>
              프로필 정보를 불러오지 못했어요.
            </AppText>
            <Pressable accessibilityRole="button" hitSlop={10} onPress={onLeave}>
              <AppText variant="body2" color={accent.p600} style={styles.link}>
                돌아가기
              </AppText>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={accent.p600} />
        )}
      </View>
    );
  }

  return (
    <OnboardingFlow
      profile={profile}
      onCancel={cancel}
      onDone={() => {
        useOnboardingSession.getState().markDone(userId);
        router.dismissAll();
        router.navigate("/map");
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: SIGNUP.bg },
  link: { fontWeight: "700", textDecorationLine: "underline" },
});
