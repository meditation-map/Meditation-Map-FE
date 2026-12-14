import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import Screen from "@/components/ui/Screen";
import AuthPanel from "@/components/profile/AuthPanel";
import ProfileDashboard from "@/components/profile/ProfileDashboard";
import { isSupabaseConfigured } from "@/lib/supabase";
import { fetchMyProfile, type MeProfile } from "@/services/profile/profileApi";
import { useAuthStore } from "@/stores/authStore";
import { spacing } from "@/theme";
import { useAccent } from "@/theme/accent";

type Message = { text: string; error?: boolean } | null;

/**
 * 마이 탭 (웹 ProfilePage).
 * - 로그아웃: 로그인 / 약관 / 이메일 가입
 * - 가입(약관·이름·관심사)이 덜 끝난 계정은 루트의 useSignupGate 가 /signup 을 띄운다
 * - 로그인: 대시보드 (사진 변경·프로필 수정·전문가 활동·서비스 메뉴·로그아웃)
 */
export default function ProfileScreen() {
  const accent = useAccent();
  const accessToken = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.userId);
  const authReady = useAuthStore((s) => s.authReady);
  const [profile, setProfile] = useState<MeProfile | null>(null);
  const [profileOwner, setProfileOwner] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  // 탭에 들어올 때마다 새로 받는다 — 전문가 프로필 저장 뒤 돌아오면 메뉴 문구가 바뀌어야 한다
  useFocusEffect(
    useCallback(() => {
      if (!accessToken || !isSupabaseConfigured) return;
      let active = true;
      setLoading(true);
      void fetchMyProfile()
        .then((next) => {
          if (!active) return;
          setProfile(next);
          setProfileOwner(userId);
          setMessage((m) => (m?.error ? null : m));
        })
        .catch((e: unknown) => {
          if (active) setMessage({ text: e instanceof Error && e.message ? e.message : "프로필 정보를 불러오지 못했어요.", error: true });
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [accessToken, userId])
  );

  // 다른 계정의 프로필이 남아 있으면 쓰지 않는다 (로그아웃·계정 전환 직후)
  const currentProfile = accessToken && profileOwner === userId ? profile : null;

  const handleLogout = () => {
    void useAuthStore.getState().logout();
    setProfile(null);
    setProfileOwner(null);
    setMessage(null);
  };

  // 첫 로딩 중에는 빈 대시보드가 잠깐 보이지 않게 한다
  if (!authReady || (accessToken && !currentProfile && loading)) {
    return (
      <Screen scroll={false} contentStyle={styles.center}>
        <ActivityIndicator color={accent.p600} />
      </Screen>
    );
  }

  if (!accessToken) {
    return (
      <Screen>
        <AuthPanel />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.body}>
        <ProfileDashboard
          profile={currentProfile}
          loading={loading}
          message={message}
          onMessage={setMessage}
          onProfileChange={(next) => {
            setProfile(next);
            setProfileOwner(userId);
          }}
          onLogout={handleLogout}
          onDeleted={handleLogout}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  body: { paddingBottom: spacing.xl },
});
